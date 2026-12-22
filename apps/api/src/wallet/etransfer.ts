import { randomInt } from 'node:crypto';
import {
  ETRANSFER_REFERENCE,
  etransferConfirmSchema,
  formatPhone,
  staffEtransferViewSchema,
  type EtransferAttempt,
  type EtransferStart,
  type PrepayPlan,
  type PrepayStatus,
  type StaffEtransfer,
  type StaffEtransferList,
} from '@nano/contracts';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { AuthKit } from '../auth/routes';
import type { AuthContext } from '../auth/session';
import type { Db, Queryable } from '../db';
import { HttpError } from '../errors';
import { moneyExact } from '../money';
import { etransferReady } from '../prepay';
import { notify } from '../visits/routes';
import { depositsOf, prepayOf, prepayStatus, readPrepay, toCents } from './prepay';
import type { AttemptRow, OrderRow } from './routes';

// NANO-16 phase 3: Interac e-Transfer, a manual method inside the wallet module (D-QA-47), not a PaymentProvider.
// The customer gets the email, amount and a reference code (PAY-10) and marks it sent (PAY-11); only staff
// confirmation pays (STF-43/44). A short amount leaves the deposit unpaid (D-QA-48). Unconfirmed ones expire.

const iso = (ms: number) => new Date(ms).toISOString();
const cad = (cents: number) => cents / 100;
const DAY = 24 * 3600_000;
/** STF-43 "Over 1 day" (PREPAY 14). */
const OVERDUE_MS = DAY;

/** No 0/O, 1/I/L: readable over the phone and in a bank app's message field (matches the 0018 CHECK). */
export const ETRANSFER_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
/** `NB-` + 4 crypto-random characters (31^4 ≈ 923k codes). Behind an object so tests can force a collision. */
export const etransferRefs = { next: () => `NB-${Array.from({ length: 4 }, () => ETRANSFER_ALPHABET[randomInt(ETRANSFER_ALPHABET.length)]).join('')}` };
const MAX_TRIES = 8;

type EtRow = {
  provider_ref: string;
  order_id: string;
  status: AttemptRow['status'];
  amount_cents: number;
  amount_received_cents: number | null;
  created_at: Date;
  customer_sent_at: Date | null;
  confirmed_at: Date | null;
  confirmed_by_name: string | null;
  service_label: string | null;
  customer_id: string;
  first_name: string | null;
  last_name: string | null;
  phone_e164: string;
  plan: PrepayPlan | null;
  marked_at: Date | null;
  marked_by_name: string | null;
  closed_by_expiry: boolean;
};
// NF-66: "Not received" is marked by a person; who and when come from its audit entry (the expiry job leaves none).
// NF-89: `cancelled` is also a code dropped for another method or code; the expiry job's NTF-14 (same transaction) tells them apart.
const ROW_SQL = `SELECT a.provider_ref, a.order_id, a.status, a.amount_cents, a.amount_received_cents, a.created_at, a.customer_sent_at, a.confirmed_at,
       NULLIF(TRIM(s.first_name), '') AS confirmed_by_name, o.service_label, c.id AS customer_id, c.first_name, c.last_name, c.phone_e164, o.plan,
       nr.marked_at, nr.marked_by_name,
       (a.status = 'cancelled' AND EXISTS (SELECT 1 FROM notifications n WHERE n.customer_id = o.customer_id AND n.template = 'NTF-14.etransfer_not_received'
                                              AND n.data->>'reference' = a.provider_ref AND n.data->>'expired' = '1')) AS closed_by_expiry
  FROM payment_attempts a JOIN orders o ON o.id = a.order_id JOIN customers c ON c.id = o.customer_id LEFT JOIN customers s ON s.id = a.confirmed_by
  LEFT JOIN LATERAL (SELECT e.at AS marked_at, NULLIF(TRIM(m.first_name), '') AS marked_by_name FROM audit_entries e LEFT JOIN customers m ON m.id = e.actor_id
                      WHERE a.status = 'declined' AND e.item = 'etransfer:' || a.provider_ref AND e.field = 'status' AND e.new_value = 'declined'
                      ORDER BY e.id DESC LIMIT 1) nr ON true
 WHERE a.method = 'etransfer'`;

const STATUS: Record<AttemptRow['status'], EtransferAttempt['status']> = {
  requires_action: 'awaiting',
  processing: 'sent',
  succeeded: 'received',
  declined: 'not_received',
  cancelled: 'expired',
};

export function toStaffEtransfer(r: EtRow, now: number): StaffEtransfer {
  const waiting = r.status === 'processing';
  const short = r.amount_received_cents !== null && r.amount_received_cents < r.amount_cents;
  return {
    reference: r.provider_ref,
    customer: { id: r.customer_id, name: [r.first_name, r.last_name].filter(Boolean).join(' ') || null, phone: formatPhone(r.phone_e164), phoneE164: r.phone_e164 },
    amountCAD: cad(r.amount_cents),
    amountReceivedCAD: r.amount_received_cents === null ? null : cad(r.amount_received_cents),
    serviceLabel: r.service_label,
    status: STATUS[r.status],
    state:
      r.status === 'succeeded' ? 'confirmed' : r.status === 'declined' || r.status === 'cancelled' ? 'notreceived' : r.status === 'requires_action' ? 'awaiting' : short ? 'mismatch' : 'pending',
    createdAt: r.created_at.toISOString(),
    sentAt: r.customer_sent_at?.toISOString() ?? null,
    overdue: waiting && !!r.customer_sent_at && now - r.customer_sent_at.getTime() > OVERDUE_MS,
    confirmedAt: r.confirmed_at?.toISOString() ?? null,
    confirmedBy: r.status === 'succeeded' ? r.confirmed_by_name : null,
    plan: r.plan ?? 'deposit',
    markedAt: r.marked_at?.toISOString() ?? null,
    markedBy: r.marked_by_name,
    closedByExpiry: r.closed_by_expiry,
  };
}

/** STF-01 tile and the STF-43 SegmentedControl counts. Pending = sent and waiting (a code never sent isn't counted). */
export async function etransferCounts(db: Queryable, now: number): Promise<StaffEtransferList['counts']> {
  const [c] = await db.query<{ pending: string; confirmed: string; notreceived: string; overdue: string }>(
    `SELECT COUNT(*) FILTER (WHERE status = 'processing')::text AS pending,
            COUNT(*) FILTER (WHERE status = 'succeeded')::text AS confirmed,
            COUNT(*) FILTER (WHERE status IN ('declined', 'cancelled'))::text AS notreceived,
            COUNT(*) FILTER (WHERE status = 'processing' AND customer_sent_at < $1)::text AS overdue
       FROM payment_attempts WHERE method = 'etransfer'`,
    [iso(now - OVERDUE_MS)],
  );
  return { pending: Number(c!.pending), confirmed: Number(c!.confirmed), notreceived: Number(c!.notreceived), overdue: Number(c!.overdue) };
}

const VIEW_SQL: Record<z.infer<typeof staffEtransferViewSchema>, string> = {
  // The queue: oldest sent first, so the one waiting longest is on top (STF-43).
  pending: `AND a.status = 'processing' ORDER BY a.customer_sent_at ASC NULLS LAST, a.created_at ASC`,
  confirmed: `AND a.status = 'succeeded' ORDER BY a.confirmed_at DESC`,
  notreceived: `AND a.status IN ('declined', 'cancelled') ORDER BY a.updated_at DESC`,
};

/**
 * The expiry job (D-QA-47): an e-Transfer still open (`requires_action` / `processing`) `prepay.etransfer.expireDays`
 * after it was sent (or, never sent, after the code was given) is cancelled and the customer gets NTF-14, once: the
 * status change and the notification are one transaction, and only a row still open changes.
 * Runs from the API's wallet job timer (server.ts); tests call it with their own clock. Returns the codes expired.
 */
export async function expireEtransfers(db: Db, now: number): Promise<string[]> {
  const [s] = await db.query<{ settings: { prepay?: unknown } }>('SELECT settings FROM app_settings WHERE id = 1');
  const cutoff = iso(now - prepayOf(s?.settings).etransfer.expireDays * DAY);
  return db.transaction(async (tx) => {
    const rows = await tx.query<{ provider_ref: string; customer_id: string }>(
      `UPDATE payment_attempts a SET status = 'cancelled', updated_at = $2 FROM orders o
        WHERE o.id = a.order_id AND a.method = 'etransfer' AND a.status IN ('requires_action', 'processing') AND COALESCE(a.customer_sent_at, a.created_at) <= $1
        RETURNING a.provider_ref, o.customer_id`,
      [cutoff, iso(now)],
    );
    // PAYMENT-RULES §4: sent by the expiry job, NTF-14 says "We haven’t matched your e-Transfer yet" (Autodeposit is on,
    // so the money may already be in the bank): a customer who sent it does nothing, so nobody pays twice.
    for (const r of rows) await notify(tx, { audience: 'customer', customerId: r.customer_id, template: 'NTF-14.etransfer_not_received', data: { reference: r.provider_ref, expired: '1' }, now });
    return rows.map((r) => r.provider_ref);
  });
}

export function registerEtransferRoutes(
  app: FastifyInstance,
  deps: {
    now: () => number;
    kit: AuthKit;
    staffOnly: (...allowed: AuthContext['permissions']) => (request: FastifyRequest) => Promise<void>;
    audit: (tx: Queryable, request: FastifyRequest, item: string, field: string, oldValue: string | null, newValue: string, reason: string) => Promise<unknown>;
    fulfil: (tx: Queryable, o: OrderRow, t: number) => Promise<unknown>;
    closeOpen: (o: OrderRow) => Promise<AttemptRow | null>;
  },
) {
  const { db, integrations } = app;
  const { now, kit, staffOnly, audit, fulfil, closeOpen } = deps;
  const auth = (request: FastifyRequest) => request.auth as AuthContext;
  const throttled = { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } };
  const confirmer = { preHandler: staffOnly('prepay.etransfer.confirm') };
  const referenceParam = z.object({ reference: z.string().trim().toUpperCase().regex(ETRANSFER_REFERENCE) });
  const notFound = () => new HttpError(404, 'not_found', 'e-Transfer not found.');

  const byReference = async (tx: Queryable, reference: string): Promise<EtRow | undefined> => (await tx.query<EtRow>(`${ROW_SQL} AND a.provider_ref = $1`, [reference]))[0];
  async function staffView(tx: Queryable, reference: string): Promise<StaffEtransfer> {
    const r = await byReference(tx, reference);
    if (!r) throw notFound();
    return toStaffEtransfer(r, now());
  }

  // PAY-01 → PAY-10: the e-Transfer details. Idempotent: an open attempt on the order is returned as it is.
  app.post('/v1/prepay/orders/:id/etransfer', { preHandler: kit.requireOnboarded, ...throttled }, async (request): Promise<EtransferStart> => {
    const { id } = z.object({ id: z.uuid() }).parse(request.params);
    const customerId = auth(request).customerId;
    const { prepay, required } = await readPrepay(db, integrations);
    if (!required) throw new HttpError(409, 'PREPAY_OFF', 'Paying a deposit in the app isn’t in use.');
    if (!etransferReady(prepay)) throw new HttpError(409, 'ETRANSFER_OFF', 'Interac e-Transfer isn’t available. Choose another way to pay.');
    const email = prepay.etransfer.email!.trim();
    const [o] = await db.query<OrderRow>(`SELECT * FROM orders WHERE id = $1 AND customer_id = $2 AND kind = 'deposit'`, [id, customerId]);
    if (!o) throw new HttpError(404, 'not_found', 'Order not found.');
    const plan = o.plan ?? 'deposit';
    // NANO-17: e-Transfer pays a deposit or the full exact total (D-QA-63); Pay over time is Klarna / Affirm only.
    if (plan === 'financed' || (plan === 'full' && !(prepay.payInFull.enabled && prepay.payInFull.etransfer)))
      throw new HttpError(409, 'ETRANSFER_OFF', 'Interac e-Transfer isn’t available for this payment. Choose another way to pay.');
    const answer = (a: { provider_ref: string; amount_cents: number }): EtransferStart => ({ reference: a.provider_ref, amountCAD: cad(a.amount_cents), email, autodeposit: true, plan });
    const openOne = async () =>
      (await db.query<{ provider_ref: string; amount_cents: number }>(`SELECT provider_ref, amount_cents FROM payment_attempts WHERE order_id = $1 AND method = 'etransfer' AND status IN ('requires_action', 'processing')`, [o.id]))[0];
    const open = await openOne();
    if (open) return answer(open);
    const alreadyPaid = new HttpError(409, 'conflict', 'Your payment is already made. You can book in Fresha now.');
    if (o.status !== 'pending' || (await depositsOf(db, customerId)).some((d) => d.status === 'unused')) throw alreadyPaid;
    // A card / wallet / Klarna attempt left open is settled or cancelled first (one open attempt per order).
    if (await closeOpen(o)) throw alreadyPaid;
    for (let i = 0; i < MAX_TRIES; i++) {
      const code = etransferRefs.next();
      try {
        await db.query(
          `INSERT INTO payment_attempts (reference, order_id, method, provider_ref, status, amount_cents, idempotency_key, created_at, updated_at)
           VALUES ($1, $2, 'etransfer', $3, 'requires_action', $4, $5, $6, $6)`,
          [`PAY-ET-${code.slice(3)}`, o.id, code, o.amount_cents, `etransfer:${code}`, iso(now())],
        );
        return answer({ provider_ref: code, amount_cents: o.amount_cents });
      } catch (err) {
        if ((err as { code?: string }).code !== '23505') throw err;
        // A parallel tap opened one first (one-open index): that one is the answer. Otherwise the code was taken: retry.
        const raced = await openOne();
        if (raced) return answer(raced);
      }
    }
    throw new HttpError(503, 'service_unavailable', 'We couldn’t make a reference code. Try again.');
  });

  // PAY-10 "I've sent it" → PAY-11. Never payment (D-QA-47): it only tells the clinic to look (NTF-16).
  app.post('/v1/prepay/etransfer/:reference/sent', { preHandler: kit.requireOnboarded, ...throttled }, async (request): Promise<PrepayStatus> => {
    const { reference } = referenceParam.parse(request.params);
    const customerId = auth(request).customerId;
    const t = now();
    await db.transaction(async (tx) => {
      const [a] = await tx.query<{ id: string; status: AttemptRow['status']; amount_cents: number; first_name: string | null; last_name: string | null }>(
        `SELECT a.id, a.status, a.amount_cents, c.first_name, c.last_name FROM payment_attempts a JOIN orders o ON o.id = a.order_id JOIN customers c ON c.id = o.customer_id
          WHERE a.method = 'etransfer' AND a.provider_ref = $1 AND o.customer_id = $2 FOR UPDATE OF a`,
        [reference, customerId],
      );
      if (!a) throw notFound();
      if (a.status === 'declined' || a.status === 'cancelled') throw new HttpError(409, 'conflict', 'This e-Transfer was closed. Pay another way in the app.');
      if (a.status !== 'requires_action') return; // already sent (or confirmed): a repeat tap changes nothing
      await tx.query(`UPDATE payment_attempts SET status = 'processing', customer_sent_at = $2, updated_at = $2 WHERE id = $1`, [a.id, iso(t)]);
      const name = [a.first_name, a.last_name].filter(Boolean).join(' ');
      await notify(tx, { audience: 'staff', permission: 'prepay.etransfer.confirm', template: 'NTF-16.etransfer_to_confirm', data: { name, amount: moneyExact(a.amount_cents), reference }, now: t });
    });
    return prepayStatus(db, integrations, customerId);
  });

  // ---------- Staff (Front desk, Owner): STF-43 queue, STF-44 detail ----------

  app.get('/v1/staff/etransfers', confirmer, async (request): Promise<StaffEtransferList> => {
    const { view } = z.object({ view: staffEtransferViewSchema.default('pending') }).parse(request.query);
    const t = now();
    // ponytail: capped at 200 rows, no paging; add a cursor if a clinic ever has more open at once.
    const rows = await db.query<EtRow>(`${ROW_SQL} ${VIEW_SQL[view]} LIMIT 200`);
    return { view, rows: rows.map((r) => toStaffEtransfer(r, t)), counts: await etransferCounts(db, t) };
  });

  app.get('/v1/staff/etransfers/:reference', confirmer, async (request): Promise<StaffEtransfer> => staffView(db, referenceParam.parse(request.params).reference));

  // STF-44 "Mark as received". ≥ deposit pays (deposit instrument once, NTF-13); less is a mismatch and pays nothing.
  app.post('/v1/staff/etransfers/:reference/confirm', confirmer, async (request): Promise<StaffEtransfer> => {
    const { reference } = referenceParam.parse(request.params);
    const cents = toCents(etransferConfirmSchema.parse(request.body).amountReceivedCAD);
    const t = now();
    return db.transaction(async (tx) => {
      const [a] = await tx.query<{ id: string; order_id: string; status: AttemptRow['status']; amount_cents: number; amount_received_cents: number | null }>(
        `SELECT id, order_id, status, amount_cents, amount_received_cents FROM payment_attempts WHERE method = 'etransfer' AND provider_ref = $1 FOR UPDATE`,
        [reference],
      );
      if (!a) throw notFound();
      if (a.status === 'succeeded') return staffView(tx, reference); // a repeat: no second deposit or notification
      const [o] = await tx.query<OrderRow>('SELECT * FROM orders WHERE id = $1 FOR UPDATE', [a.order_id]);
      // Paid another way meanwhile: this money goes back by hand (D-QA-49), it never becomes a second deposit.
      if (o!.status !== 'pending') throw new HttpError(409, 'conflict', 'This payment was already made another way. Return this e-Transfer from the clinic’s bank.');
      const was = a.amount_received_cents === null ? null : moneyExact(a.amount_received_cents);
      if (cents < a.amount_cents) {
        // D-QA-48: recorded, but the deposit stays unpaid and the gate closed until the rest arrives.
        await tx.query('UPDATE payment_attempts SET amount_received_cents = $2, updated_at = $3 WHERE id = $1', [a.id, cents, iso(t)]);
        await audit(tx, request, `etransfer:${reference}`, 'amount_received', was, moneyExact(cents), `Less than the ${moneyExact(a.amount_cents)} deposit; deposit stays unpaid`);
        return staffView(tx, reference);
      }
      // A late arrival after "not received" or expiry still counts while the order is unpaid.
      await tx.query(
        `UPDATE payment_attempts SET status = 'succeeded', amount_received_cents = $2, confirmed_by = $3, confirmed_at = $4, failure_reason = NULL, updated_at = $4 WHERE id = $1`,
        [a.id, cents, auth(request).customerId, iso(t)],
      );
      // A newer e-Transfer code on the same order is no longer needed.
      await tx.query(`UPDATE payment_attempts SET status = 'cancelled', updated_at = $3 WHERE order_id = $1 AND id <> $2 AND method = 'etransfer' AND status IN ('requires_action', 'processing')`, [o!.id, a.id, iso(t)]);
      await tx.query(`UPDATE orders SET status = 'paid', paid_attempt_id = $2, paid_at = $3 WHERE id = $1`, [o!.id, a.id, iso(t)]);
      await fulfil(tx, o!, t);
      await notify(tx, { audience: 'customer', customerId: o!.customer_id, template: 'NTF-13.etransfer_received', data: { amount: moneyExact(a.amount_cents), reference, orderId: o!.id, plan: o!.plan ?? 'deposit' }, now: t });
      await audit(tx, request, `etransfer:${reference}`, 'status', a.status, 'succeeded', `Received ${moneyExact(cents)} for the ${moneyExact(a.amount_cents)} deposit`);
      return staffView(tx, reference);
    });
  });

  // STF-44 "Not received" → declined + NTF-14. A repeat changes nothing; a confirmed one can't be undone here.
  app.post('/v1/staff/etransfers/:reference/not-received', confirmer, async (request): Promise<StaffEtransfer> => {
    const { reference } = referenceParam.parse(request.params);
    const t = now();
    return db.transaction(async (tx) => {
      const [a] = await tx.query<{ id: string; status: AttemptRow['status']; amount_cents: number; customer_id: string }>(
        `SELECT a.id, a.status, a.amount_cents, o.customer_id FROM payment_attempts a JOIN orders o ON o.id = a.order_id WHERE a.method = 'etransfer' AND a.provider_ref = $1 FOR UPDATE OF a`,
        [reference],
      );
      if (!a) throw notFound();
      if (a.status === 'succeeded') throw new HttpError(409, 'conflict', 'This e-Transfer is already confirmed.');
      if (a.status === 'declined' || a.status === 'cancelled') return staffView(tx, reference);
      await tx.query(`UPDATE payment_attempts SET status = 'declined', failure_reason = 'declined', updated_at = $2 WHERE id = $1`, [a.id, iso(t)]);
      await notify(tx, { audience: 'customer', customerId: a.customer_id, template: 'NTF-14.etransfer_not_received', data: { reference }, now: t });
      await audit(tx, request, `etransfer:${reference}`, 'status', a.status, 'declined', `Not received (${moneyExact(a.amount_cents)} deposit)`);
      return staffView(tx, reference);
    });
  });
}
