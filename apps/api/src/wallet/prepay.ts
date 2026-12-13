import { randomBytes } from 'node:crypto';
import {
  PREPAY_DEFAULTS,
  prepayRequestSchema,
  prepaySchema,
  type BookingMode,
  type DepositInstrument,
  type DepositMethod,
  type EtransferAttempt,
  type LedgerLine,
  type Order,
  type Prepay,
  type PrepayState,
  type PrepayStatus,
} from '@nano/contracts';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { AuthKit } from '../auth/routes';
import type { AuthContext } from '../auth/session';
import { effectiveBookingMode } from '../bookingGate';
import type { Queryable } from '../db';
import { HttpError } from '../errors';
import type { Integrations } from '../integrations';
import type { ledger as appendLedger, OrderRow } from './routes';

// NANO-16 phase 2: deposit orders, clinic-credit cover and the booking gate (D-QA-43, D-QA-44, D-QA-49, D-QA-51).

const iso = (ms: number) => new Date(ms).toISOString();
const cad = (cents: number) => cents / 100;
export const toCents = (amountCAD: number) => Math.round(amountCAD * 100);

/** `prepay` from the settings row; an older row without it reads as the 0018 defaults (off). */
export const prepayOf = (settings: { prepay?: unknown } | undefined): Prepay => prepaySchema.default(PREPAY_DEFAULTS).parse(settings?.prepay);

/** Prepay applies only to the Fresha hand-off (`inapp` is unchanged, D-QA-43). */
export async function readPrepay(db: Queryable, integrations: Pick<Integrations, 'booking'>): Promise<{ prepay: Prepay; required: boolean }> {
  const [row] = await db.query<{ settings: { prepay?: unknown; bookingMode: BookingMode } }>('SELECT settings FROM app_settings WHERE id = 1');
  const prepay = prepayOf(row?.settings);
  return { prepay, required: prepay.enabled && !!row && effectiveBookingMode(row.settings.bookingMode, integrations) === 'handoff' };
}

/**
 * Deposit status from its ledger lines (WAL-14, PAY-09, PREPAY 07): purchase only = unused; redeem = applied;
 * refund = refunded. A `reverse` line undoes the latest redeem/refund (a failed refund, or the 10-minute undo of
 * "Apply deposit" in phase 5), so the status falls back to what it was before. Lines in ledger order.
 */
export function depositStatus(lines: readonly { kind: LedgerLine['kind']; createdAt: Date }[]): { status: DepositInstrument['status']; at: Date | null } {
  const moves: { kind: LedgerLine['kind']; createdAt: Date }[] = [];
  for (const l of lines) {
    if (l.kind === 'redeem' || l.kind === 'refund') moves.push(l);
    else if (l.kind === 'reverse') moves.pop();
  }
  const top = moves.at(-1);
  return top ? { status: top.kind === 'redeem' ? 'applied' : 'refunded', at: top.createdAt } : { status: 'unused', at: null };
}

const METHOD_LABEL: Record<DepositMethod, string> = {
  card: 'Card',
  apple_pay: 'Apple Pay',
  google_pay: 'Google Pay',
  klarna: 'Klarna',
  affirm: 'Affirm',
  etransfer: 'Interac e-Transfer',
  credit: 'Clinic credit',
};

/** The customer's deposit instruments, newest first, with their ledger-derived status. */
export async function depositsOf(db: Queryable, customerId: string): Promise<DepositInstrument[]> {
  const rows = await db.query<{
    id: string;
    label: string;
    method: DepositMethod | null;
    attempt_ref: string | null;
    provider_ref: string | null;
    card_brand: string | null;
    card_last4: string | null;
    order_id: string | null;
  }>(
    `SELECT w.id, w.label, a.method, a.reference AS attempt_ref, a.provider_ref, a.card_brand, a.card_last4, o.id AS order_id FROM wallet_instruments w
       LEFT JOIN orders o ON o.id = w.order_id LEFT JOIN payment_attempts a ON a.id = o.paid_attempt_id
      WHERE w.customer_id = $1 AND w.kind = 'deposit' AND w.status <> 'voided' ORDER BY w.created_at DESC`,
    [customerId],
  );
  if (!rows.length) return [];
  const lines = await db.query<{ instrument_id: string; kind: LedgerLine['kind']; amount_cents: number | null; reference: string | null; created_at: Date }>(
    'SELECT instrument_id, kind, amount_cents, reference, created_at FROM ledger_entries WHERE instrument_id = ANY($1) ORDER BY created_at, id',
    [rows.map((r) => r.id)],
  );
  return rows.flatMap((r) => {
    const own = lines.filter((l) => l.instrument_id === r.id);
    const purchase = own.find((l) => l.kind === 'purchase');
    if (!purchase) return [];
    const { status, at } = depositStatus(own.map((l) => ({ kind: l.kind, createdAt: l.created_at })));
    // Paid through an order: its payment's method and receipt reference (the e-Transfer code for e-Transfer).
    // No order: moved from clinic credit (D-QA-51), referenced by the ledger line.
    const method: DepositMethod = r.method ?? 'credit';
    return [
      {
        id: r.id,
        amountCAD: cad(purchase.amount_cents ?? 0),
        status,
        serviceLabel: r.label,
        paidAt: purchase.created_at.toISOString(),
        method,
        reference: (method === 'etransfer' ? r.provider_ref : r.attempt_ref) ?? purchase.reference ?? '',
        ...(status === 'applied' && at ? { appliedAt: at.toISOString() } : {}),
        ...(status === 'refunded' && at ? { refundedAt: at.toISOString() } : {}),
        // WAL-14 "Paid with" "Visa •••• 4242" (brand and last four only, as the provider reported them).
        methodLabel: r.card_last4 ? `${r.card_brand ?? 'Card'} •••• ${r.card_last4}` : METHOD_LABEL[method],
        ...(r.order_id ? { orderId: r.order_id } : {}),
      },
    ];
  });
}

const ETRANSFER_STATUS: Record<string, EtransferAttempt['status']> = {
  requires_action: 'awaiting',
  processing: 'sent',
  succeeded: 'received',
  declined: 'not_received',
  cancelled: 'expired',
};

/**
 * The e-Transfer on the customer's latest unpaid deposit order, if any (phase 3 creates these attempts).
 * `processing` (customer said "I've sent it") = pending; declined / cancelled (not received, expired) = not received;
 * `requires_action` (code shown, not sent yet) leaves the state at needs_payment but returns the details for PAY-10.
 */
export async function etransferOf(db: Queryable, customerId: string, prepay: Prepay): Promise<{ state: PrepayState | null; etransfer: EtransferAttempt | null } | null> {
  const [a] = await db.query<{ status: string; provider_ref: string; amount_cents: number; customer_sent_at: Date | null; confirmed_at: Date | null }>(
    `SELECT a.status, a.provider_ref, a.amount_cents, a.customer_sent_at, a.confirmed_at FROM payment_attempts a
      WHERE a.method = 'etransfer'
        AND a.order_id = (SELECT id FROM orders WHERE customer_id = $1 AND kind = 'deposit' AND status = 'pending' ORDER BY created_at DESC LIMIT 1)
      ORDER BY a.created_at DESC LIMIT 1`,
    [customerId],
  );
  if (!a) return null;
  const state: PrepayState | null = a.status === 'processing' ? 'etransfer_pending' : a.status === 'declined' || a.status === 'cancelled' ? 'etransfer_not_received' : null;
  const email = prepay.etransfer.email;
  const etransfer: EtransferAttempt | null = email
    ? {
        reference: a.provider_ref,
        amountCAD: cad(a.amount_cents),
        email,
        status: ETRANSFER_STATUS[a.status] ?? 'awaiting',
        ...(a.customer_sent_at ? { sentAt: a.customer_sent_at.toISOString() } : {}),
        ...(a.confirmed_at ? { confirmedAt: a.confirmed_at.toISOString() } : {}),
      }
    : null;
  return { state, etransfer };
}

/** GET /v1/prepay/status. `paid` = an unused deposit instrument; it wins over any e-Transfer state. */
export async function prepayStatus(db: Queryable, integrations: Pick<Integrations, 'booking'>, customerId: string): Promise<PrepayStatus> {
  const { prepay, required } = await readPrepay(db, integrations);
  if (!required) return { required: false, state: 'not_required', amountCAD: prepay.amountCAD };
  const deposit = (await depositsOf(db, customerId)).find((d) => d.status === 'unused');
  const et = deposit ? null : await etransferOf(db, customerId, prepay);
  return {
    required: true,
    state: deposit ? 'paid' : (et?.state ?? 'needs_payment'),
    amountCAD: prepay.amountCAD,
    ...(deposit ? { deposit } : {}),
    ...(et?.etransfer ? { etransfer: et.etransfer } : {}),
  };
}

/**
 * D-QA-44 gate for the Fresha hand-off: open when not required, when paid, or when an e-Transfer is sent and the
 * clinic chose gate `none`. A UX gate only: the Fresha link is public and the app can't block a Fresha booking.
 * Returns the status when closed (the 409 PREPAY_REQUIRED body), null when open.
 */
export async function closedGate(db: Queryable, integrations: Pick<Integrations, 'booking'>, customerId: string): Promise<PrepayStatus | null> {
  const status = await prepayStatus(db, integrations, customerId);
  if (!status.required || status.state === 'paid') return null;
  if (status.state === 'etransfer_pending' && (await readPrepay(db, integrations)).prepay.etransfer.gate === 'none') return null;
  return status;
}

export function registerPrepayRoutes(
  app: FastifyInstance,
  { now, kit, ledger, toOrder }: { now: () => number; kit: AuthKit; ledger: typeof appendLedger; toOrder: (o: OrderRow) => Promise<Order> },
) {
  const { db, integrations } = app;
  const auth = (request: FastifyRequest) => request.auth as AuthContext;
  const throttled = { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } };

  /** Both writes need prepay on and a treatment that can be booked now (same rule as the hand-off). */
  async function guard(serviceId: string) {
    const { prepay, required } = await readPrepay(db, integrations);
    if (!required) throw new HttpError(409, 'PREPAY_OFF', 'Paying a deposit in the app isn’t in use.');
    const [s] = await db.query<{ name: string; status: string; book_via: string }>('SELECT name, status, book_via FROM services WHERE id = $1', [serviceId]);
    if (!s) throw new HttpError(404, 'not_found', 'Treatment not found.');
    // D-QA-71: a Call-or-text service is never part of a visit, so it never takes a prepayment.
    if (s.book_via === 'contact') throw new HttpError(400, 'bad_request', 'Call or text the clinic to arrange this one. It can’t be part of a visit.');
    if (s.status !== 'live') throw new HttpError(409, 'conflict', 'This treatment is not bookable right now.');
    return { amountCents: toCents(prepay.amountCAD), label: s.name };
  }
  const alreadyPaid = () => new HttpError(409, 'conflict', 'Your deposit is already paid. You can book in Fresha now.');

  // BKG-01 → PAY-01: a pending deposit order; paying it is the normal attempt flow (/v1/orders/:id/methods, attempts).
  app.post('/v1/prepay/orders', { preHandler: kit.requireOnboarded, ...throttled }, async (request) => {
    const body = prepayRequestSchema.parse(request.body);
    const customerId = auth(request).customerId;
    const { amountCents, label } = await guard(body.serviceId);
    const same = (o: OrderRow) => {
      // The same key must mean the same deposit, not a different treatment or purchase.
      if (o.kind !== 'deposit' || o.service_id !== body.serviceId) throw new HttpError(409, 'idempotency_mismatch', 'That request key was already used for a different order. Start again.');
      return toOrder(o);
    };
    const find = async () => (await db.query<OrderRow>('SELECT * FROM orders WHERE customer_id = $1 AND idempotency_key = $2', [customerId, body.idempotencyKey]))[0];
    const existing = await find();
    if (existing) return same(existing);
    if ((await depositsOf(db, customerId)).some((d) => d.status === 'unused')) throw alreadyPaid();
    await db.query(
      `INSERT INTO orders (reference, customer_id, kind, service_id, service_label, amount_cents, status, idempotency_key, created_at)
       VALUES ($1, $2, 'deposit', $3, $4, $5, 'pending', $6, $7) ON CONFLICT (customer_id, idempotency_key) DO NOTHING`,
      [`NB-O-${randomBytes(3).toString('hex').toUpperCase()}`, customerId, body.serviceId, label, amountCents, body.idempotencyKey, iso(now())],
    );
    return same((await find())!);
  });

  // BKG-01 prepay=credit (D-QA-51): clinic credit ≥ deposit moves into a deposit instrument in one transaction.
  app.post('/v1/prepay/use-credit', { preHandler: kit.requireOnboarded, ...throttled }, async (request): Promise<PrepayStatus> => {
    const body = prepayRequestSchema.parse(request.body);
    const customerId = auth(request).customerId;
    const { amountCents, label } = await guard(body.serviceId);
    const key = `deposit-credit:${body.idempotencyKey}`;
    const t = now();
    await db.transaction(async (tx) => {
      // The credit row lock serialises double taps and parallel requests for this customer's credit.
      const [credit] = await tx.query<{ id: string }>(
        `SELECT id FROM wallet_instruments WHERE customer_id = $1 AND kind = 'credit' AND status = 'active' AND (expires_at IS NULL OR expires_at > $2) FOR UPDATE`,
        [customerId, iso(t)],
      );
      const [done] = await tx.query(
        `SELECT 1 FROM ledger_entries l JOIN wallet_instruments w ON w.id = l.instrument_id WHERE w.customer_id = $1 AND w.kind = 'deposit' AND l.idempotency_key = $2`,
        [customerId, key],
      );
      if (done) return; // a retry: already moved
      if ((await depositsOf(tx, customerId)).some((d) => d.status === 'unused')) throw alreadyPaid();
      const [sum] = credit ? await tx.query<{ n: string }>('SELECT COALESCE(SUM(amount_cents), 0)::text AS n FROM ledger_entries WHERE instrument_id = $1', [credit.id]) : [];
      if (!credit || Number(sum!.n) < amountCents) throw new HttpError(409, 'NOT_ENOUGH_CREDIT', 'Your clinic credit doesn’t cover the deposit.');
      const reference = `DEP-${randomBytes(3).toString('hex').toUpperCase()}`;
      await ledger(tx, credit.id, 'redeem', { amount: -amountCents }, 'Used for a booking deposit', reference, null, null, key, t);
      const [dep] = await tx.query<{ id: string }>(
        `INSERT INTO wallet_instruments (customer_id, kind, label, source, status, created_at) VALUES ($1, 'deposit', $2, 'purchase', 'active', $3) RETURNING id`,
        [customerId, label, iso(t)],
      );
      await ledger(tx, dep!.id, 'purchase', { amount: amountCents }, 'Deposit from clinic credit', reference, null, null, key, t);
    });
    return prepayStatus(db, integrations, customerId);
  });

  // BKG-08, HOM-02, PAY-11 read this; the hand-off endpoint applies the same gate.
  app.get('/v1/prepay/status', { preHandler: kit.requireAuth }, async (request): Promise<PrepayStatus> => prepayStatus(db, integrations, auth(request).customerId));
}
