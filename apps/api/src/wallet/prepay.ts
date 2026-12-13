import { randomBytes } from 'node:crypto';
import {
  PREPAY_DEFAULTS,
  prepayChoicesRequestSchema,
  prepayRequestSchema,
  prepaySchema,
  type BasketItem,
  type BookingMode,
  type DepositInstrument,
  type DepositMethod,
  type EtransferAttempt,
  type LedgerLine,
  type Order,
  type Prepay,
  type PrepayChoices,
  type PrepayPlan,
  type PrepayState,
  type PrepayStatus,
  type Settings,
} from '@nano/contracts';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { AuthKit } from '../auth/routes';
import type { AuthContext } from '../auth/session';
import { effectiveBookingMode } from '../bookingGate';
import type { Config } from '../config';
import { toAreas } from '../content/routes';
import type { Queryable } from '../db';
import { HttpError } from '../errors';
import type { Integrations, PaymentProvider } from '../integrations';
import { priceBasket, prepayChoices, toCents, type PricedLine, type ProviderCaps, type ServicePriceRow } from '../prepay';
import type { ledger as appendLedger, OrderRow } from './routes';

// NANO-16 phase 2: deposit orders, clinic-credit cover and the booking gate (D-QA-43, D-QA-44, D-QA-49, D-QA-51).
// NANO-17 phase 2: the same order and instrument carry a plan (deposit / full / financed) chosen on PAY-12.

const iso = (ms: number) => new Date(ms).toISOString();
const cad = (cents: number) => cents / 100;
export { toCents };

/** `prepay` from the settings row; an older row without it reads as the defaults (off). */
export const prepayOf = (settings: { prepay?: unknown } | undefined): Prepay => prepaySchema.default(PREPAY_DEFAULTS).parse(settings?.prepay);

/** The provider as the prepay rules see it: methods, real money or not, and its own Klarna / Affirm range. */
export const providerCaps = (pay: PaymentProvider): ProviderCaps => ({ methods: pay.capabilities(), live: pay.live === true, financingOffered: (m, cents) => pay.financingOffered(m, cents) });

/** The two settings slices the payment rules read. */
export async function paySettings(db: Queryable): Promise<Pick<Settings, 'paymentMethods' | 'prepay'>> {
  const [row] = await db.query<{ settings: { paymentMethods: Settings['paymentMethods']; prepay?: unknown } }>('SELECT settings FROM app_settings WHERE id = 1');
  return { paymentMethods: row!.settings.paymentMethods, prepay: prepayOf(row!.settings) };
}

/** Prices the basket from the live catalogue (PAYMENT-RULES §1); a line that can't be part of a visit is refused here. */
export async function loadBasket(db: Queryable, items: readonly BasketItem[]): Promise<PricedLine[]> {
  const ids = [...new Set(items.map((i) => i.serviceId))];
  const rows = ids.length
    ? await db.query<Omit<ServicePriceRow, 'areas'> & { areas: unknown }>('SELECT id, name, status, book_via, price, per_area, areas FROM services WHERE id = ANY($1)', [ids])
    : [];
  if (rows.length < ids.length) throw new HttpError(404, 'not_found', 'Treatment not found.');
  const priced = priceBasket(items, rows.map((r) => ({ ...r, areas: toAreas(r.areas) })));
  if (Array.isArray(priced)) return priced;
  // D-QA-71: a Call-or-text service is never part of a visit, so it never takes a prepayment.
  if (priced.refused === 'contact') throw new HttpError(400, 'bad_request', 'Call or text the clinic to arrange this one. It can’t be part of a visit.');
  if (priced.refused === 'areas') throw new HttpError(400, 'validation_failed', 'Those areas are not offered for this treatment.');
  throw new HttpError(409, 'conflict', 'This treatment is not bookable right now.');
}

/** PAY-12 for a basket, from the live catalogue and settings. */
export async function choicesFor(db: Queryable, pay: PaymentProvider, appEnv: Config['APP_ENV'], items: readonly BasketItem[]): Promise<{ lines: PricedLine[]; choices: PrepayChoices }> {
  const lines = await loadBasket(db, items);
  return { lines, choices: prepayChoices(lines, await paySettings(db), providerCaps(pay), appEnv) };
}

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
    plan: PrepayPlan | null;
    order_cents: number | null;
    charged_cents: number | null;
    refunded_cents: number | null;
  }>(
    `SELECT w.id, w.label, a.method, a.reference AS attempt_ref, a.provider_ref, a.card_brand, a.card_last4, o.id AS order_id, o.plan,
            o.amount_cents AS order_cents, a.amount_cents AS charged_cents,
            (SELECT SUM(r.amount_cents)::int FROM refunds r WHERE r.attempt_id = a.id AND r.status = 'succeeded') AS refunded_cents
       FROM wallet_instruments w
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
    // D-QA-60: the value is the purchase; a Klarna / Affirm charge above it is the processing fee (never value).
    const fee = r.charged_cents !== null && r.order_cents !== null ? Math.max(0, r.charged_cents - r.order_cents) : 0;
    const credited = status === 'refunded' && method === 'credit' ? (purchase.amount_cents ?? 0) : 0;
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
        // Klarna / Affirm read as the provider, never a card (WAL-14 "Paying over time · Klarna").
        methodLabel: r.card_last4 && method !== 'klarna' && method !== 'affirm' ? `${r.card_brand ?? 'Card'} •••• ${r.card_last4}` : METHOD_LABEL[method],
        ...(r.order_id ? { orderId: r.order_id } : {}),
        plan: r.plan ?? 'deposit',
        ...(fee > 0 ? { feeCAD: cad(fee), chargedCAD: cad(r.charged_cents!) } : {}),
        ...(status === 'refunded' ? { refundedCAD: cad(r.refunded_cents ?? credited) } : {}),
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
  const [a] = await db.query<{ status: string; provider_ref: string; amount_cents: number; customer_sent_at: Date | null; confirmed_at: Date | null; plan: PrepayPlan | null }>(
    `SELECT a.status, a.provider_ref, a.amount_cents, a.customer_sent_at, a.confirmed_at, o.plan FROM payment_attempts a JOIN orders o ON o.id = a.order_id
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
        plan: a.plan ?? 'deposit',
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
  { now, kit, ledger, toOrder, appEnv }: { now: () => number; kit: AuthKit; ledger: typeof appendLedger; toOrder: (o: OrderRow) => Promise<Order>; appEnv: Config['APP_ENV'] },
) {
  const { db, integrations } = app;
  const auth = (request: FastifyRequest) => request.auth as AuthContext;
  const throttled = { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } };

  /**
   * Every prepay write: prepay on, a basket that can be booked now (same rule as the hand-off) and a plan PAY-12
   * offers for it. An older app sends only `serviceId` and always gets the NANO-16 deposit for that treatment.
   */
  async function guard(body: { serviceId?: string; items?: BasketItem[]; plan: PrepayPlan }) {
    const { prepay, required } = await readPrepay(db, integrations);
    if (!required) throw new HttpError(409, 'PREPAY_OFF', 'Paying a deposit in the app isn’t in use.');
    const legacy = body.items === undefined;
    const { lines, choices } = await choicesFor(db, integrations.payments, appEnv, body.items ?? [{ serviceId: body.serviceId! }]);
    const choice = legacy && body.plan === 'deposit' ? { valueCAD: prepay.amountCAD } : choices.choices.find((c) => c.plan === body.plan);
    if (!choice) throw new HttpError(409, 'CHOICE_NOT_OFFERED', 'That way to pay isn’t offered for this visit. Choose another.');
    return { amountCents: toCents(choice.valueCAD), lines, label: lines.map((l) => l.label).join(', ') || null, serviceId: lines[0]?.serviceId ?? null };
  }
  const alreadyPaid = () => new HttpError(409, 'conflict', 'Your payment is already made. You can book in Fresha now.');

  // PAY-12: the ways to pay for this basket. Signed in, like PAY-01 (the customer signs in before choosing).
  app.post('/v1/prepay/choices', { preHandler: kit.requireAuth, ...throttled }, async (request): Promise<PrepayChoices> => {
    const { items } = prepayChoicesRequestSchema.parse(request.body);
    if (!(await readPrepay(db, integrations)).required) throw new HttpError(409, 'PREPAY_OFF', 'Paying a deposit in the app isn’t in use.');
    return (await choicesFor(db, integrations.payments, appEnv, items)).choices;
  });

  // PAY-12 → PAY-01 / PAY-10: a pending prepayment order; paying it is the normal attempt flow (/v1/orders/:id/methods, attempts).
  app.post('/v1/prepay/orders', { preHandler: kit.requireOnboarded, ...throttled }, async (request) => {
    const body = prepayRequestSchema.parse(request.body);
    const customerId = auth(request).customerId;
    const find = async () => (await db.query<OrderRow>('SELECT * FROM orders WHERE customer_id = $1 AND idempotency_key = $2', [customerId, body.idempotencyKey]))[0];
    const { amountCents, lines, label, serviceId } = await guard(body);
    const same = (o: OrderRow) => {
      // The same key must mean the same prepayment, not a different basket, plan or purchase.
      if (o.kind !== 'deposit' || o.service_id !== serviceId || (o.plan ?? 'deposit') !== body.plan || o.amount_cents !== amountCents)
        throw new HttpError(409, 'idempotency_mismatch', 'That request key was already used for a different order. Start again.');
      return toOrder(o);
    };
    const existing = await find();
    if (existing) return same(existing);
    if ((await depositsOf(db, customerId)).some((d) => d.status === 'unused')) throw alreadyPaid();
    await db.query(
      `INSERT INTO orders (reference, customer_id, kind, service_id, service_label, amount_cents, status, idempotency_key, created_at, plan, items)
       VALUES ($1, $2, 'deposit', $3, $4, $5, 'pending', $6, $7, $8, $9) ON CONFLICT (customer_id, idempotency_key) DO NOTHING`,
      [`NB-O-${randomBytes(3).toString('hex').toUpperCase()}`, customerId, serviceId, label, amountCents, body.idempotencyKey, iso(now()), body.plan, JSON.stringify(lines)],
    );
    return same((await find())!);
  });

  // BKG-01 prepay=credit (D-QA-51): clinic credit ≥ deposit moves into a deposit instrument in one transaction.
  app.post('/v1/prepay/use-credit', { preHandler: kit.requireOnboarded, ...throttled }, async (request): Promise<PrepayStatus> => {
    const body = prepayRequestSchema.parse(request.body);
    if (body.plan !== 'deposit') throw new HttpError(409, 'CHOICE_NOT_OFFERED', 'Clinic credit pays the deposit only.');
    const customerId = auth(request).customerId;
    const { amountCents, label: basketLabel } = await guard(body);
    const label = basketLabel ?? 'Booking deposit';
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
