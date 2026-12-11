import { randomBytes } from 'node:crypto';
import {
  depositApplySchema,
  depositRefundSchema,
  type DepositApplyResult,
  type DepositInstrument,
  type DepositRefundResult,
  type LedgerLine,
  type WalletDeposits,
} from '@nano/contracts';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { AuthKit } from '../auth/routes';
import type { AuthContext } from '../auth/session';
import type { Queryable } from '../db';
import { HttpError } from '../errors';
import { money, moneyExact } from '../money';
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
type RefundFn = (attemptId: string, amountCents: number, reason: string, actorId: string | null, key: string, hold: boolean) => Promise<{ id: string; reference: string; status: string }>;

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
  const due = await db.query<{ id: string; customer_id: string; label: string; amount_cents: number }>(
    `SELECT w.id, w.customer_id, w.label, l.amount_cents FROM wallet_instruments w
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
      [d.customer_id, JSON.stringify({ instrumentId: d.id, amount: money(d.amount_cents), label: d.label }), iso(now), `NTF-15:${d.id}`],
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
    const [p] = await db.query<{ provider_ref: string; amount_cents: number; service_label: string | null; customer_sent_at: Date | null }>(
      `SELECT a.provider_ref, a.amount_cents, o.service_label, a.customer_sent_at FROM payment_attempts a JOIN orders o ON o.id = a.order_id
        WHERE a.method = 'etransfer' AND a.status = 'processing' AND o.customer_id = $1 AND o.kind = 'deposit' AND o.status = 'pending'
        ORDER BY a.created_at DESC LIMIT 1`,
      [customerId],
    );
    return {
      deposits: await depositsOf(db, customerId),
      pending: p ? { reference: p.provider_ref, amountCAD: cad(p.amount_cents), serviceLabel: p.service_label, sentAt: p.customer_sent_at?.toISOString() ?? null } : null,
    };
  });

  // ---------- Staff: apply at the visit, undo (Front desk, Owner) ----------

  const applier = { preHandler: staffOnly('prepay.deposit.apply') };

  app.post('/v1/staff/deposits/:id/apply', applier, async (request): Promise<DepositApplyResult> => {
    const { id } = idParam.parse(request.params);
    const body = depositApplySchema.parse(request.body);
    const t = now();
    const key = `apply:${body.idempotencyKey}`;
    return db.transaction(async (tx) => {
      const w = await lockDeposit(tx, id, request);
      const lines = await linesOf(tx, id);
      let line = lines.find((l) => l.idempotency_key === key);
      if (!line) {
        const status = statusOf(lines);
        if (status !== 'unused') throw new HttpError(409, 'conflict', status === 'applied' ? 'This deposit is already applied.' : 'This deposit was refunded.');
        const amount = lines.find((l) => l.kind === 'purchase')!.amount_cents!;
        await ledger(tx, id, 'redeem', { amount: -amount }, 'Deposit applied', null, w.order_id, auth(request).customerId, key, t);
        line = (await linesOf(tx, id)).find((l) => l.idempotency_key === key)!;
        // NTF-09 style "Deposit applied"; delivery follows the customer's preferences like every outbox template.
        await notify(tx, {
          audience: 'customer',
          customerId: w.customer_id,
          template: 'NTF-09.deposit_applied',
          data: { instrumentId: id, amount: moneyExact(amount), label: w.label, reference: red(line.id) },
          now: t,
        });
        await audit(tx, request, `wallet_instrument:${id}`, 'deposit', 'unused', 'applied', `Applied at the visit (${red(line.id)})`);
      }
      const reference = red(line.id);
      // "Maria was notified" only when the notification really is in the outbox (a replay finds the same row).
      const [n] = await tx.query(`SELECT 1 FROM notifications WHERE template = 'NTF-09.deposit_applied' AND customer_id = $1 AND data->>'reference' = $2`, [w.customer_id, reference]);
      return { deposit: await viewOf(tx, w), reference, notified: !!n, undoUntil: iso(line.created_at.getTime() + UNDO_MS), asOf: iso(t) };
    });
  });

  // STF-25 "Undo": a `reverse` line within 10 minutes of the apply; after that 409 UNDO_EXPIRED (the app hides Undo).
  app.post('/v1/staff/deposits/:id/undo', applier, async (request): Promise<{ deposit: DepositInstrument }> => {
    const { id } = idParam.parse(request.params);
    const t = now();
    return db.transaction(async (tx) => {
      const w = await lockDeposit(tx, id, request);
      const lines = await linesOf(tx, id);
      const status = statusOf(lines);
      if (status === 'unused' && lines.some((l) => l.idempotency_key.startsWith('undo:'))) return { deposit: await viewOf(tx, w) }; // a repeat tap
      if (status !== 'applied') throw new HttpError(409, 'conflict', status === 'refunded' ? 'This deposit was refunded.' : 'This deposit isn’t applied.');
      const applied = lines.filter((l) => l.kind === 'redeem').at(-1)!;
      if (t - applied.created_at.getTime() >= UNDO_MS) throw new HttpError(409, 'UNDO_EXPIRED', 'The 10 minutes to undo this have passed.');
      await ledger(tx, id, 'reverse', { amount: -applied.amount_cents! }, 'Apply undone', null, w.order_id, auth(request).customerId, `undo:${applied.id}`, t);
      await audit(tx, request, `wallet_instrument:${id}`, 'deposit', 'applied', 'unused', `Undo of ${red(applied.id)}`);
      return { deposit: await viewOf(tx, w) };
    });
  });

  // ---------- Staff: refund an unused deposit (Owner and Front desk, D-QA-53) ----------

  app.post('/v1/staff/deposits/:id/refund', { preHandler: staffOnly('prepay.deposit.refund') }, async (request): Promise<DepositRefundResult> => {
    const { id } = idParam.parse(request.params);
    const body = depositRefundSchema.parse(request.body);
    const ctx = auth(request);
    const t = now();
    const key = `deposit:${id}:${body.idempotencyKey}`;
    const plan = await db.transaction(async (tx) => {
      const w = await lockDeposit(tx, id, request);
      const lines = await linesOf(tx, id);
      const [a] = w.order_id
        ? await tx.query<{ id: string; method: string }>('SELECT a.id, a.method FROM orders o JOIN payment_attempts a ON a.id = o.paid_attempt_id WHERE o.id = $1', [w.order_id])
        : [];
      const method = a?.method ?? 'credit';
      const amount = lines.find((l) => l.kind === 'purchase')!.amount_cents!;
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
        await notify(tx, { audience: 'customer', customerId: w.customer_id, template: 'refund_status', data: { reference, status: 'succeeded', orderId: w.order_id, amount: money(amount) }, now: t });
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
        await ledger(tx, credit!.id, 'issue', { amount }, 'Deposit returned to credit', null, null, ctx.customerId, key, t);
        await audit(tx, request, `wallet_instrument:${id}`, 'deposit', 'unused', 'refunded', `Returned to clinic credit${body.note ? `: ${body.note}` : ''}`);
      }
      return { w, method, attemptId: a?.id ?? null, amount, replay };
    });
    if (plan.method === 'etransfer' || plan.method === 'credit') return { deposit: await viewOf(db, plan.w), refund: plan.method === 'etransfer' ? 'recorded' : 'to_credit' };
    // Card / Apple Pay / Google Pay / Klarna / Affirm: the existing refund path (holds the value first, provider call,
    // a failure puts it back with `reverse`). ponytail: an apply landing between the check above and this call is
    // refused inside `refund` (value no longer there) with its generic sentence; a shared lock would make it exact.
    const r = await refund(plan.attemptId!, plan.amount, body.note ?? 'Deposit refunded by the clinic', ctx.customerId, key, true);
    if (!plan.replay) await db.transaction((tx) => audit(tx, request, `wallet_instrument:${id}`, 'deposit', 'unused', `refund ${r.status}`, `${r.reference}${body.note ? `: ${body.note}` : ''}`));
    return { deposit: await viewOf(db, plan.w), refund: r.status === 'succeeded' ? 'provider_succeeded' : r.status === 'failed' ? 'provider_failed' : 'provider_pending' };
  });
}
