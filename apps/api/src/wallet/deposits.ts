import { randomBytes } from 'node:crypto';
import {
  ETRANSFER_REFERENCE,
  depositApplySchema,
  depositRefundSchema,
  type DepositApplyResult,
  type DepositInstrument,
  type DepositRefundResult,
  type LedgerLine,
  type PrepayPlan,
  type WalletDeposits,
} from '@nano/contracts';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { AuthKit } from '../auth/routes';
import type { AuthContext } from '../auth/session';
import type { Queryable } from '../db';
import { HttpError } from '../errors';
import { moneyExact } from '../money';
import { notify } from '../visits/routes';
import { depositsOf, depositStatus, prepayOf } from './prepay';
import type { ledger as appendLedger } from './routes';

// NANO-16 phase 5: the deposit at the visit (STF-27 → STF-25 kind=deposit, D-QA-49) and deposit refunds (D-QA-53).
// Apply = ledger `redeem` of the whole deposit; Undo within 10 minutes = `reverse`; refund = `refund` (the provider
// for card / wallets / Klarna / Affirm, recorded by hand for e-Transfer, back to clinic credit for credit).

const iso = (ms: number) => new Date(ms).toISOString();
const cad = (cents: number) => cents / 100;
/** STF-25 "You can undo this for 10 minutes." */
export const UNDO_MS = 10 * 60_000;
/** STF-25 done "Reference RED-2042": the redemption's ledger line, like counter redemptions. */
const red = (lineId: string) => `RED-${lineId.padStart(4, '0')}`;

type Line = { id: string; kind: LedgerLine['kind']; amount_cents: number | null; idempotency_key: string; created_at: Date };
type DepositRow = { id: string; customer_id: string; label: string; order_id: string | null };

/** The clinic-credit line's key for one apply of one prepayment (found again by Undo and by a partial refund). */
const settleKey = (depositId: string, applyKey: string) => `settle:${depositId}:${applyKey}`;
/** "12D HIFU" from "12D HIFU · Full face" (NTF-17 "From your 12D HIFU payment"). */
const shortLabel = (label: string) => (label === 'Booking deposit' ? '' : (label.split(' · ')[0] ?? label));
const planOf = async (tx: Queryable, w: DepositRow): Promise<PrepayPlan> =>
  w.order_id ? ((await tx.query<{ plan: PrepayPlan | null }>('SELECT plan FROM orders WHERE id = $1', [w.order_id]))[0]?.plan ?? 'deposit') : 'deposit';

/**
 * D-QA-61 (PAYMENT-RULES §3): THE rule for a price on the day that differs from what was paid ahead, for every plan
 * (deposit, full, financed). "Paid" is always the value, never the Klarna / Affirm processing fee.
 * - bill < paid: `redeem` the bill, then the rest leaves the prepayment (`redeem`, key `<apply>:credit`) and is issued
 *   as clinic credit (`issue` on the customer's credit, referencing the prepayment); the caller sends NTF-17.
 * - bill = paid: `redeem` it all.
 * - bill > paid: `redeem` it all; the desk collects the rest at the POS (no extra notice).
 * Klarna / Affirm differences go to clinic credit by default too (CLIENT-OPEN-ITEMS #7); a refund to the provider
 * instead is the partial refund in the refund route. Returns the credit issued, or null.
 */
export async function settlePrepayment(
  tx: Queryable,
  { ledger, w, paidCents, billCents, actorId, key, t }: { ledger: typeof appendLedger; w: DepositRow; paidCents: number; billCents: number; actorId: string; key: string; t: number },
): Promise<{ id: string; cents: number } | null> {
  const applied = Math.min(paidCents, billCents);
  const rest = paidCents - applied;
  const label = (await planOf(tx, w)) === 'deposit' ? 'Deposit applied' : 'Payment applied';
  if (applied > 0) await ledger(tx, w.id, 'redeem', { amount: -applied }, label, null, w.order_id, actorId, key, t);
  if (rest <= 0) return null;
  await ledger(tx, w.id, 'redeem', { amount: -rest }, 'Moved to clinic credit', null, w.order_id, actorId, `${key}:credit`, t);
  await tx.query(
    `INSERT INTO wallet_instruments (customer_id, kind, label, source, status, created_at) VALUES ($1, 'credit', 'Clinic credit', 'clinic', 'active', $2)
     ON CONFLICT (customer_id) WHERE kind = 'credit' DO NOTHING`,
    [w.customer_id, iso(t)],
  );
  const [credit] = await tx.query<{ id: string }>(`SELECT id FROM wallet_instruments WHERE customer_id = $1 AND kind = 'credit'`, [w.customer_id]);
  const what = shortLabel(w.label);
  const noun = label === 'Deposit applied' ? 'deposit' : 'payment';
  await ledger(tx, credit!.id, 'issue', { amount: rest }, what ? `From your ${what} ${noun}` : `From your ${noun}`, null, null, actorId, settleKey(w.id, key), t);
  return { id: credit!.id, cents: rest };
}
type RefundFn = (
  attemptId: string,
  amountCents: number,
  reason: string,
  actorId: string | null,
  key: string,
  hold: boolean,
  holdFrom?: string,
) => Promise<{ id: string; reference: string; status: string }>;

const DAY = 24 * 3600_000;
/** Visit statuses that show the deposit led to a booking (the Fresha read-back; cancelled / no-show don't count). */
const BOOKED = ['confirmed', 'pending', 'changed', 'completed'];

/**
 * NTF-15 job (D-QA-50, PREPAY 10): a deposit still Unused `prepay.remindUnbookedDays` after it was paid, with nothing
 * booked since, gets one reminder. The server can't see Fresha, so "not booked" = no visit in the read-back first seen
 * at or after the deposit was paid (a matched hand-off always has such a visit). Once per deposit: the outbox dedupe key
 * `NTF-15:<deposit id>` (a repeat run, or two servers, queue it once). Only while prepay is on. Never expires anything.
 * Runs from the API's wallet job timer (server.ts); tests call it with their own clock. Returns the deposit ids reminded.
 */
export async function remindUnbookedDeposits(db: Queryable, now: number): Promise<string[]> {
  const [s] = await db.query<{ settings: { prepay?: unknown } }>('SELECT settings FROM app_settings WHERE id = 1');
  const prepay = prepayOf(s?.settings);
  if (!prepay.enabled) return [];
  const due = await db.query<{ id: string; customer_id: string; label: string; amount_cents: number; plan: PrepayPlan | null }>(
    `SELECT w.id, w.customer_id, w.label, l.amount_cents, (SELECT o.plan FROM orders o WHERE o.id = w.order_id) AS plan FROM wallet_instruments w
       JOIN ledger_entries l ON l.instrument_id = w.id AND l.kind = 'purchase' JOIN customers c ON c.id = w.customer_id
      WHERE w.kind = 'deposit' AND w.status <> 'voided' AND c.deleted_at IS NULL AND l.created_at <= $1
        AND NOT EXISTS (SELECT 1 FROM notifications n WHERE n.dedupe_key = 'NTF-15:' || w.id::text)
        AND NOT EXISTS (SELECT 1 FROM visits v WHERE v.customer_id = w.customer_id AND v.first_seen_at >= l.created_at AND v.status = ANY($2))`,
    [iso(now - prepay.remindUnbookedDays * DAY), BOOKED],
  );
  const reminded: string[] = [];
  for (const d of due) {
    const lines = await db.query<{ kind: LedgerLine['kind']; created_at: Date }>('SELECT kind, created_at FROM ledger_entries WHERE instrument_id = $1 ORDER BY created_at, id', [d.id]);
    if (depositStatus(lines.map((l) => ({ kind: l.kind, createdAt: l.created_at }))).status !== 'unused') continue;
    const rows = await db.query(
      `INSERT INTO notifications (audience, customer_id, template, data, created_at, dedupe_key) VALUES ('customer', $1, 'NTF-15.deposit_unbooked', $2, $3, $4)
       ON CONFLICT (dedupe_key) DO NOTHING RETURNING id`,
      [d.customer_id, JSON.stringify({ instrumentId: d.id, amount: moneyExact(d.amount_cents), label: d.label, plan: d.plan ?? 'deposit' }), iso(now), `NTF-15:${d.id}`],
    );
    if (rows.length) reminded.push(d.id);
  }
  return reminded;
}

export function registerDepositRoutes(
  app: FastifyInstance,
  deps: {
    now: () => number;
    kit: AuthKit;
    staffOnly: (...allowed: AuthContext['permissions']) => (request: FastifyRequest) => Promise<void>;
    audit: (tx: Queryable, request: FastifyRequest, item: string, field: string, oldValue: string | null, newValue: string, reason: string) => Promise<unknown>;
    ledger: typeof appendLedger;
    refund: RefundFn;
  },
) {
  const { db } = app;
  const { now, kit, staffOnly, audit, ledger, refund } = deps;
  const auth = (request: FastifyRequest) => request.auth as AuthContext;
  const idParam = z.object({ id: z.uuid() });

  const linesOf = (tx: Queryable, id: string) =>
    tx.query<Line>('SELECT id::text AS id, kind, amount_cents, idempotency_key, created_at FROM ledger_entries WHERE instrument_id = $1 ORDER BY created_at, id', [id]);
  const statusOf = (lines: Line[]) => depositStatus(lines.map((l) => ({ kind: l.kind, createdAt: l.created_at }))).status;
  const viewOf = async (tx: Queryable, w: DepositRow): Promise<DepositInstrument> => (await depositsOf(tx, w.customer_id)).find((d) => d.id === w.id)!;

  /** The deposit, locked for this change. Never one's own (same rule as counter redemption and refunds). */
  async function lockDeposit(tx: Queryable, id: string, request: FastifyRequest): Promise<DepositRow> {
    const [w] = await tx.query<DepositRow>(`SELECT id, customer_id, label, order_id FROM wallet_instruments WHERE id = $1 AND kind = 'deposit' AND status <> 'voided' FOR UPDATE`, [id]);
    if (!w?.customer_id) throw new HttpError(404, 'not_found', 'Deposit not found.');
    if (w.customer_id === auth(request).customerId) throw new HttpError(403, 'forbidden', 'Another staff member must handle your own deposit.');
    return w;
  }

  // ---------- Customer: WAL-01 deposit row, WAL-14 ----------

  app.get('/v1/wallet/deposits', { preHandler: kit.requireAuth }, async (request): Promise<WalletDeposits> => {
    const customerId = auth(request).customerId;
    // "Waiting for the clinic": the customer said "I've sent it" on a deposit not paid yet (D-QA-47).
    const [p] = await db.query<{ provider_ref: string; amount_cents: number; service_label: string | null; customer_sent_at: Date | null; plan: PrepayPlan | null }>(
      `SELECT a.provider_ref, a.amount_cents, o.service_label, a.customer_sent_at, o.plan FROM payment_attempts a JOIN orders o ON o.id = a.order_id
        WHERE a.method = 'etransfer' AND a.status = 'processing' AND o.customer_id = $1 AND o.kind = 'deposit' AND o.status = 'pending'
        ORDER BY a.created_at DESC LIMIT 1`,
      [customerId],
    );
    return {
      deposits: await depositsOf(db, customerId),
      pending: p ? { reference: p.provider_ref, amountCAD: cad(p.amount_cents), serviceLabel: p.service_label, sentAt: p.customer_sent_at?.toISOString() ?? null, plan: p.plan ?? 'deposit' } : null,
    };
  });

  // ---------- Staff: apply at the visit (Bill today), undo (Front desk, Owner) ----------

  const applier = { preHandler: staffOnly('prepay.deposit.apply') };

  /** STF-25 Apply: `settlePrepayment` with the desk's "Bill today" (absent = the value paid, the NANO-16 behaviour). */
  async function apply(request: FastifyRequest, id: string): Promise<DepositApplyResult> {
    const body = depositApplySchema.parse(request.body);
    const t = now();
    const key = `apply:${body.idempotencyKey}`;
    return db.transaction(async (tx) => {
      const w = await lockDeposit(tx, id, request);
      const lines = await linesOf(tx, id);
      const paid = lines.find((l) => l.kind === 'purchase')!.amount_cents!;
      const billCents = body.billCAD === undefined ? paid : Math.round(body.billCAD * 100);
      let written = lines.filter((l) => l.idempotency_key === key || l.idempotency_key === `${key}:credit`);
      let credit: { id: string; cents: number } | null = null;
      if (!written.length) {
        const status = statusOf(lines);
        if (status !== 'unused') throw new HttpError(409, 'conflict', status === 'applied' ? 'This payment is already applied.' : 'This payment was refunded.');
        credit = await settlePrepayment(tx, { ledger, w, paidCents: paid, billCents, actorId: auth(request).customerId, key, t });
        written = (await linesOf(tx, id)).filter((l) => l.idempotency_key === key || l.idempotency_key === `${key}:credit`);
        const reference = red(written[0]!.id);
        const plan = await planOf(tx, w);
        const appliedCents = Math.min(paid, billCents);
        // NTF-09 style "Deposit applied" / "Payment applied"; NTF-17 when the rest went to clinic credit.
        if (appliedCents > 0)
          await notify(tx, { audience: 'customer', customerId: w.customer_id, template: 'NTF-09.deposit_applied', data: { instrumentId: id, amount: moneyExact(appliedCents), label: w.label, reference, plan }, now: t });
        if (credit)
          await notify(tx, {
            audience: 'customer',
            customerId: w.customer_id,
            template: 'NTF-17.credit_from_prepayment',
            data: { instrumentId: credit.id, amount: moneyExact(credit.cents), label: shortLabel(w.label), plan, reference },
            now: t,
          });
        await audit(tx, request, `wallet_instrument:${id}`, 'deposit', 'unused', 'applied', `Applied at the visit (${reference}): bill ${moneyExact(billCents)}, paid ${moneyExact(paid)}${credit ? `, ${moneyExact(credit.cents)} to clinic credit` : ''}`);
      }
      const first = written[0]!;
      const reference = red(first.id);
      const moved = written.find((l) => l.idempotency_key === `${key}:credit`);
      const creditCents = moved ? -moved.amount_cents! : 0;
      const appliedCents = written.filter((l) => l !== moved).reduce((sum, l) => sum - l.amount_cents!, 0);
      // "Maria was notified" only when the notification really is in the outbox (a replay finds the same row).
      const [n] = await tx.query(
        `SELECT 1 FROM notifications WHERE template IN ('NTF-09.deposit_applied', 'NTF-17.credit_from_prepayment') AND customer_id = $1 AND data->>'reference' = $2`,
        [w.customer_id, reference],
      );
      const bill = creditCents ? appliedCents : Math.max(billCents, appliedCents);
      return {
        deposit: await viewOf(tx, w),
        reference,
        notified: !!n,
        undoUntil: iso(first.created_at.getTime() + UNDO_MS),
        asOf: iso(t),
        settlement: { paidCAD: cad(paid), billCAD: cad(bill), appliedCAD: cad(appliedCents), creditCAD: cad(creditCents), collectCAD: cad(Math.max(0, bill - paid)) },
      };
    });
  }

  app.post('/v1/staff/deposits/:id/apply', applier, async (request): Promise<DepositApplyResult> => apply(request, idParam.parse(request.params).id));

  // STF-25 paid=pending (D-QA-63): an e-Transfer becomes value only once staff mark it received (STF-44). Until then
  // the API refuses to apply it, whatever the app shows.
  app.post('/v1/staff/etransfers/:reference/apply', applier, async (request): Promise<DepositApplyResult> => {
    const { reference } = z.object({ reference: z.string().trim().toUpperCase().regex(ETRANSFER_REFERENCE) }).parse(request.params);
    const [a] = await db.query<{ status: string; order_id: string }>(`SELECT status, order_id FROM payment_attempts WHERE method = 'etransfer' AND provider_ref = $1`, [reference]);
    if (!a) throw new HttpError(404, 'not_found', 'e-Transfer not found.');
    if (a.status !== 'succeeded') throw new HttpError(409, 'ETRANSFER_PENDING', 'This e-Transfer isn’t marked received yet. Check the bank, then mark it received in e-Transfers.');
    const [w] = await db.query<{ id: string }>(`SELECT w.id FROM wallet_instruments w JOIN orders o ON o.id = w.order_id WHERE o.id = $1 AND o.paid_attempt_id IS NOT NULL AND w.kind = 'deposit'`, [a.order_id]);
    // Received, but it paid nothing (the order was paid another way): there is nothing of this e-Transfer to apply.
    if (!w) throw new HttpError(409, 'conflict', 'This e-Transfer didn’t pay a prepayment. Check the customer’s Wallet.');
    return apply(request, w.id);
  });

  // STF-25 "Undo": within 10 minutes of the apply, every line it wrote is reversed (the clinic credit too); after that
  // 409 UNDO_EXPIRED (the app hides Undo). Refused once part of that credit is spent (D-QA-61).
  app.post('/v1/staff/deposits/:id/undo', applier, async (request): Promise<{ deposit: DepositInstrument }> => {
    const { id } = idParam.parse(request.params);
    const t = now();
    return db.transaction(async (tx) => {
      const w = await lockDeposit(tx, id, request);
      const lines = await linesOf(tx, id);
      const status = statusOf(lines);
      if (status === 'unused' && lines.some((l) => l.idempotency_key.startsWith('undo:'))) return { deposit: await viewOf(tx, w) }; // a repeat tap
      if (status !== 'applied') throw new HttpError(409, 'conflict', status === 'refunded' ? 'This payment was refunded.' : 'This payment isn’t applied.');
      const last = lines.filter((l) => l.kind === 'redeem').at(-1)!;
      const key = last.idempotency_key.replace(/:credit$/, '');
      const applied = lines.filter((l) => l.kind === 'redeem' && (l.idempotency_key === key || l.idempotency_key === `${key}:credit`));
      const first = applied[0]!;
      if (t - first.created_at.getTime() >= UNDO_MS) throw new HttpError(409, 'UNDO_EXPIRED', 'The 10 minutes to undo this have passed.');
      const credit = await creditLineOf(tx, w, key);
      if (credit) {
        // Spent since (a redemption, a refund of it, an adjustment): the money left, so Undo can't take it back.
        const [spent] = await tx.query(`SELECT 1 FROM ledger_entries WHERE instrument_id = $1 AND id > $2 AND amount_cents < 0 AND kind <> 'reverse'`, [credit.instrument_id, credit.id]);
        if (spent) throw new HttpError(409, 'CREDIT_USED', 'Some of this credit is already used. Ask the Owner.');
        await ledger(tx, credit.instrument_id, 'reverse', { amount: -credit.amount_cents }, 'Apply undone', null, null, auth(request).customerId, `undo:${credit.id}`, t);
      }
      for (const l of applied.reverse()) await ledger(tx, id, 'reverse', { amount: -l.amount_cents! }, 'Apply undone', null, w.order_id, auth(request).customerId, `undo:${l.id}`, t);
      await audit(tx, request, `wallet_instrument:${id}`, 'deposit', 'applied', 'unused', `Undo of ${red(first.id)}`);
      // D-QA-81 (NF-54): one "Payment undone · RED-…" on the apply message's channels; the earlier messages stay.
      await notify(tx, { audience: 'customer', customerId: w.customer_id, template: 'NTF-09.deposit_undone', data: { instrumentId: id, reference: red(first.id) }, now: t });
      return { deposit: await viewOf(tx, w) };
    });
  });

  /** The clinic-credit line `settlePrepayment` wrote for an apply, if any and not undone. */
  async function creditLineOf(tx: Queryable, w: DepositRow, applyKey: string) {
    const [c] = await tx.query<{ id: string; instrument_id: string; amount_cents: number }>(
      `SELECT l.id::text AS id, l.instrument_id, l.amount_cents FROM ledger_entries l JOIN wallet_instruments c ON c.id = l.instrument_id
        WHERE c.customer_id = $1 AND c.kind = 'credit' AND l.idempotency_key = $2
          AND NOT EXISTS (SELECT 1 FROM ledger_entries u WHERE u.instrument_id = l.instrument_id AND u.idempotency_key = 'undo:' || l.id::text)`,
      [w.customer_id, settleKey(w.id, applyKey)],
    );
    return c ?? null;
  }

  // ---------- Staff: refund an unused deposit (Owner and Front desk, D-QA-53) ----------

  app.post('/v1/staff/deposits/:id/refund', { preHandler: staffOnly('prepay.deposit.refund') }, async (request): Promise<DepositRefundResult> => {
    const { id } = idParam.parse(request.params);
    const body = depositRefundSchema.parse(request.body);
    const ctx = auth(request);
    const t = now();
    const key = `deposit:${id}:${body.idempotencyKey}`;
    if (body.amountCAD !== undefined) return partialRefund(request, id, Math.round(body.amountCAD * 100), body.note, key);
    const plan = await db.transaction(async (tx) => {
      const w = await lockDeposit(tx, id, request);
      const lines = await linesOf(tx, id);
      const [a] = w.order_id
        ? await tx.query<{ id: string; method: string; amount_cents: number }>('SELECT a.id, a.method, a.amount_cents FROM orders o JOIN payment_attempts a ON a.id = o.paid_attempt_id WHERE o.id = $1', [w.order_id])
        : [];
      const method = a?.method ?? 'credit';
      // NF-93: "Deposit …" for a deposit; "Payment …" for a payment in full or over time.
      const noun = (await planOf(tx, w)) === 'deposit' ? 'Deposit' : 'Payment';
      // A full refund returns everything charged, the Klarna / Affirm processing fee included (D-QA-62); the value
      // (the price) is what leaves the Wallet.
      const amount = a && method !== 'credit' ? a.amount_cents : lines.find((l) => l.kind === 'purchase')!.amount_cents!;
      const [prior] = await tx.query('SELECT 1 FROM refunds WHERE idempotency_key = $1', [key]);
      const replay = !!prior || lines.some((l) => l.idempotency_key === key);
      if (method === 'etransfer' && !body.note) throw new HttpError(400, 'validation_failed', 'Add a note: an e-Transfer is refunded by hand from the clinic’s bank.', { field: 'note' });
      if (!replay) {
        const status = statusOf(lines);
        if (status === 'applied') throw new HttpError(409, 'conflict', 'This deposit was applied at a visit, so it can’t be refunded.');
        if (status === 'refunded') throw new HttpError(409, 'conflict', 'This deposit was already refunded.');
      }
      if (!replay && method === 'etransfer') {
        // Recorded only: the money went back by hand, so the refund is already done (no provider call). The refunds row
        // puts it on the receipt (PAY-09) and in history (WAL-06) like any other refund.
        const reference = `RF-${randomBytes(3).toString('hex').toUpperCase()}`;
        const [r] = await tx.query<{ id: string }>(
          `INSERT INTO refunds (reference, attempt_id, amount_cents, status, reason, requested_by, idempotency_key, created_at, updated_at)
           VALUES ($1, $2, $3, 'succeeded', $4, $5, $6, $7, $7) RETURNING id`,
          [reference, a!.id, amount, body.note, ctx.customerId, key, iso(t)],
        );
        await ledger(tx, id, 'refund', { amount: -amount }, 'Refunded', reference, w.order_id, ctx.customerId, `refund:${r!.id}`, t);
        await tx.query(`UPDATE orders SET status = 'refunded' WHERE id = $1`, [w.order_id]);
        await notify(tx, { audience: 'customer', customerId: w.customer_id, template: 'refund_status', data: { reference, status: 'succeeded', orderId: w.order_id, amount: moneyExact(amount) }, now: t });
        await audit(tx, request, `wallet_instrument:${id}`, 'deposit', 'unused', 'refunded', `Refunded by e-Transfer, done by hand: ${body.note}`);
      }
      if (!replay && method === 'credit') {
        // Paid with clinic credit (D-QA-51): it goes back to that credit in the same transaction; no money moves.
        await tx.query(
          `INSERT INTO wallet_instruments (customer_id, kind, label, source, status, created_at) VALUES ($1, 'credit', 'Clinic credit', 'clinic', 'active', $2)
           ON CONFLICT (customer_id) WHERE kind = 'credit' DO NOTHING`,
          [w.customer_id, iso(t)],
        );
        const [credit] = await tx.query<{ id: string }>(`SELECT id FROM wallet_instruments WHERE customer_id = $1 AND kind = 'credit'`, [w.customer_id]);
        await ledger(tx, id, 'refund', { amount: -amount }, 'Returned to clinic credit', null, null, ctx.customerId, key, t);
        await ledger(tx, credit!.id, 'issue', { amount }, `${noun} returned to credit`, null, null, ctx.customerId, key, t);
        await audit(tx, request, `wallet_instrument:${id}`, 'deposit', 'unused', 'refunded', `Returned to clinic credit${body.note ? `: ${body.note}` : ''}`);
      }
      return { w, method, attemptId: a?.id ?? null, amount, replay, noun };
    });
    if (plan.method === 'etransfer' || plan.method === 'credit')
      return { deposit: await viewOf(db, plan.w), refund: plan.method === 'etransfer' ? 'recorded' : 'to_credit', amountCAD: cad(plan.amount) };
    // Card / Apple Pay / Google Pay / Klarna / Affirm: the existing refund path (holds the value first, provider call,
    // a failure puts it back with `reverse`). ponytail: an apply landing between the check above and this call is
    // refused inside `refund` (value no longer there) with its generic sentence; a shared lock would make it exact.
    const r = await refund(plan.attemptId!, plan.amount, body.note ?? `${plan.noun} refunded by the clinic`, ctx.customerId, key, true);
    if (!plan.replay) await db.transaction((tx) => audit(tx, request, `wallet_instrument:${id}`, 'deposit', 'unused', `refund ${r.status}`, `${r.reference}${body.note ? `: ${body.note}` : ''}`));
    return { deposit: await viewOf(db, plan.w), refund: r.status === 'succeeded' ? 'provider_succeeded' : r.status === 'failed' ? 'provider_failed' : 'provider_pending', amountCAD: cad(plan.amount) };
  });

  /**
   * Partial refund on request (D-QA-53, PAYMENT-RULES §2/§3): the price difference `settlePrepayment` put into clinic
   * credit goes back to how it was paid instead (Klarna / Affirm adjust the plan; the processing fee stays). The credit
   * goes down by the same amount first, so it can't also be spent. e-Transfer: returned by hand and recorded.
   */
  async function partialRefund(request: FastifyRequest, id: string, cents: number, note: string | undefined, key: string): Promise<DepositRefundResult> {
    const ctx = auth(request);
    const t = now();
    const prep = await db.transaction(async (tx) => {
      const w = await lockDeposit(tx, id, request);
      const [a] = w.order_id
        ? await tx.query<{ id: string; method: string }>('SELECT a.id, a.method FROM orders o JOIN payment_attempts a ON a.id = o.paid_attempt_id WHERE o.id = $1', [w.order_id])
        : [];
      if (!a) throw new HttpError(409, 'conflict', 'This was paid with clinic credit: the difference is already clinic credit.');
      const [prior] = await tx.query<{ status: string }>('SELECT status FROM refunds WHERE idempotency_key = $1', [key]);
      const lines = await linesOf(tx, id);
      const last = lines.filter((l) => l.kind === 'redeem').at(-1);
      const credit = last && statusOf(lines) === 'applied' ? await creditLineOf(tx, w, last.idempotency_key.replace(/:credit$/, '')) : null;
      if (!credit) throw new HttpError(409, 'conflict', 'Only the difference that went to clinic credit at the visit can be refunded.');
      if (!prior) {
        const [done] = await tx.query<{ n: string }>(`SELECT COALESCE(SUM(amount_cents), 0)::text AS n FROM refunds WHERE attempt_id = $1 AND status <> 'failed' AND idempotency_key LIKE $2`, [a.id, `deposit:${id}:%`]);
        if (Number(done!.n) + cents > credit.amount_cents) throw new HttpError(409, 'conflict', `Up to ${moneyExact(credit.amount_cents - Number(done!.n))} can be refunded: the difference that went to clinic credit.`);
      }
      if (a.method === 'etransfer' && !prior) {
        if (!note) throw new HttpError(400, 'validation_failed', 'Add a note: an e-Transfer is refunded by hand from the clinic’s bank.', { field: 'note' });
        const sums = await tx.query<{ n: string }>('SELECT COALESCE(SUM(amount_cents), 0)::text AS n FROM ledger_entries WHERE instrument_id = $1', [credit.instrument_id]);
        if (Number(sums[0]!.n) < cents) throw new HttpError(409, 'conflict', 'Some of this credit is already used.');
        const reference = `RF-${randomBytes(3).toString('hex').toUpperCase()}`;
        const [r] = await tx.query<{ id: string }>(
          `INSERT INTO refunds (reference, attempt_id, amount_cents, status, reason, requested_by, idempotency_key, created_at, updated_at)
           VALUES ($1, $2, $3, 'succeeded', $4, $5, $6, $7, $7) RETURNING id`,
          [reference, a.id, cents, note, ctx.customerId, key, iso(t)],
        );
        await ledger(tx, credit.instrument_id, 'refund', { amount: -cents }, 'Refunded by Interac e-Transfer', reference, null, ctx.customerId, `refund:${r!.id}`, t);
        await notify(tx, { audience: 'customer', customerId: w.customer_id, template: 'refund_status', data: { reference, status: 'succeeded', orderId: w.order_id, amount: moneyExact(cents) }, now: t });
        await audit(tx, request, `wallet_instrument:${id}`, 'refund', null, moneyExact(cents), `Difference refunded by e-Transfer, done by hand: ${note}`);
      }
      return { w, a, credit };
    });
    if (prep.a.method === 'etransfer') return { deposit: await viewOf(db, prep.w), refund: 'recorded', amountCAD: cad(cents) };
    // Klarna / Affirm / card: the provider path, holding the value from the clinic credit (a failure puts it back).
    const r = await refund(prep.a.id, cents, note ?? 'Difference refunded on request', ctx.customerId, key, true, prep.credit.instrument_id);
    await db.transaction((tx) => audit(tx, request, `wallet_instrument:${id}`, 'refund', null, `refund ${r.status}`, `${r.reference}: difference ${moneyExact(cents)}${note ? `: ${note}` : ''}`));
    return { deposit: await viewOf(db, prep.w), refund: r.status === 'succeeded' ? 'provider_succeeded' : r.status === 'failed' ? 'provider_failed' : 'provider_pending', amountCAD: cad(cents) };
  }
}
