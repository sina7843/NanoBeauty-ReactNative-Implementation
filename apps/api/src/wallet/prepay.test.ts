import { attemptSchema, errorEnvelopeSchema, handoffResponseSchema, historyResponseSchema, methodsResponseSchema, orderSchema, otpVerifyResponseSchema, prepayStatusSchema, receiptSchema, walletSchema } from '@nano/contracts';
import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from '../app';
import { openDb } from '../db';
import { createDevIntegrations } from '../integrations';
import { migrate } from '../migrate';
import { onboard, packPrepayDefaults } from '../testOnboard';
import { depositStatus } from './prepay';

let close: (() => Promise<unknown>) | undefined;
afterEach(async () => {
  await close?.();
  close = undefined;
});

const MARIA = ['6045550123', '+16045550123'] as const;
const FRESHA_URL = 'https://www.fresha.com/book-now/nano-beauty';
const HIFU = 'svc_hifu';

type Prepay = { enabled?: boolean; gate?: 'confirm' | 'none'; financingMinCAD?: number; email?: string | null };

async function setup({ bookingProvider = false }: { bookingProvider?: boolean } = {}) {
  const db = await openDb(process.env.TEST_DATABASE_URL);
  await migrate(db);
  await packPrepayDefaults(db);
  await db.exec(
    'TRUNCATE balance_help_cases, ledger_entries, wallet_instruments, refunds, provider_events, payment_attempts, orders, privacy_requests, customer_preferences, notifications, visit_requests, booking_handoffs, visits, audit_entries, staff_roles, consents, used_refresh_tokens, sessions, auth_locks, otp_challenges, support_questions, promo_redemptions, legacy_match_cases, customers CASCADE;',
  );
  await db.query(`UPDATE app_settings SET settings = jsonb_set(settings, '{paymentMethods}', $1::jsonb) WHERE id = 1`, [
    JSON.stringify({ card: true, applePay: true, googlePay: true, klarna: true, affirm: true }),
  ]);
  await db.exec(`UPDATE app_settings SET settings = jsonb_set(settings, '{bookingMode}', '"handoff"') WHERE id = 1;`);
  const clock = { t: Date.parse('2026-10-06T17:00:00Z') };
  const dev = createDevIntegrations({ now: () => clock.t, freshaBookingUrl: FRESHA_URL });
  if (bookingProvider) dev.integrations.booking = { selected: () => 'test-provider' };
  const app = buildApp({ config: { NODE_ENV: 'test', LOG_LEVEL: 'silent' }, db, integrations: dev.integrations, auth: { now: () => clock.t, devOtpSink: dev.otpSink } });
  close = () => app.close();
  const req = (method: 'GET' | 'POST', url: string, token?: string, payload?: object) =>
    app.inject({ method, url, ...(payload ? { payload } : {}), headers: token ? { authorization: `Bearer ${token}` } : {} });
  async function signIn(phone: string, e164: string) {
    clock.t += 31_000;
    const { challengeId } = (await req('POST', '/v1/auth/otp/start', undefined, { phone })).json();
    const token = otpVerifyResponseSchema.parse((await req('POST', '/v1/auth/otp/verify', undefined, { challengeId, code: dev.otpSink.get(e164)! })).json()).accessToken;
    await onboard(db, e164);
    return token;
  }
  const setPrepay = async ({ enabled = true, gate = 'confirm', financingMinCAD = 200, email = 'payments@nanobeauty.ca' }: Prepay = {}) =>
    db.query(
      `UPDATE app_settings SET settings = jsonb_set(jsonb_set(jsonb_set(jsonb_set(settings, '{prepay,enabled}', $1::jsonb), '{prepay,etransfer,gate}', $2::jsonb), '{prepay,financingMinCAD}', $3::jsonb), '{prepay,etransfer,email}', $4::jsonb) WHERE id = 1`,
      [JSON.stringify(enabled), JSON.stringify(gate), JSON.stringify(financingMinCAD), JSON.stringify(email)],
    );
  const depositOrder = (token: string, key = 'deposit-key-1', serviceId = HIFU) => req('POST', '/v1/prepay/orders', token, { serviceId, idempotencyKey: key });
  const attempt = async (token: string, orderId: string, key = 'attempt-key-1', method = 'card') =>
    attemptSchema.parse((await req('POST', `/v1/orders/${orderId}/attempts`, token, { method, idempotencyKey: key })).json());
  const confirm = (token: string, attemptId: string, paymentToken = 'tok_visa') => req('POST', `/v1/payments/attempts/${attemptId}/confirm`, token, { paymentToken });
  const status = async (token: string) => prepayStatusSchema.parse((await req('GET', '/v1/prepay/status', token)).json());
  const handoff = (token: string, key = 'handoff-key-1') => req('POST', '/v1/bookings/handoffs', token, { items: [{ serviceId: HIFU }], idempotencyKey: key });
  const providerRef = async (attemptId: string) => (await db.query<{ provider_ref: string }>('SELECT provider_ref FROM payment_attempts WHERE id = $1', [attemptId]))[0]!.provider_ref;
  const webhook = (ref: string, eventId?: string) => {
    const { body, signature } = dev.paymentControl.webhook(ref, eventId);
    return app.inject({ method: 'POST', url: '/v1/payments/webhook', payload: body, headers: { 'content-type': 'application/json', 'x-provider-signature': signature } });
  };
  const count = async (sql: string) => Number((await db.query<{ n: string }>(sql))[0]!.n);
  const deposits = () => count(`SELECT count(*)::text AS n FROM wallet_instruments WHERE kind = 'deposit'`);
  const receipts = () => count(`SELECT count(*)::text AS n FROM notifications WHERE template = 'payment_receipt'`);
  /** Pays a fresh deposit order by card and returns the order id. */
  async function payDeposit(token: string) {
    const o = orderSchema.parse((await depositOrder(token)).json());
    const a = await attempt(token, o.id);
    expect((await confirm(token, a.id)).json()).toMatchObject({ status: 'succeeded' });
    return o.id;
  }
  async function giveCredit(e164: string, cents: number) {
    const [i] = await db.query<{ id: string }>(
      `INSERT INTO wallet_instruments (customer_id, kind, label, source, status, created_at) SELECT id, 'credit', 'Clinic credit', 'clinic', 'active', now() FROM customers WHERE phone_e164 = $1 RETURNING id`,
      [e164],
    );
    await db.query(`INSERT INTO ledger_entries (instrument_id, kind, amount_cents, label, idempotency_key, created_at) VALUES ($1, 'issue', $2, 'Added by the clinic', 'seed', now())`, [i!.id, cents]);
    return i!.id;
  }
  return { app, db, dev, clock, req, signIn, setPrepay, depositOrder, attempt, confirm, status, handoff, providerRef, webhook, count, deposits, receipts, payDeposit, giveCredit };
}

describe('deposit status from the ledger (PREPAY 07)', () => {
  it('purchase only = unused; redeem = applied; refund = refunded; reverse undoes the latest', () => {
    const at = (m: number) => new Date(Date.parse('2026-10-06T17:00:00Z') + m * 60_000);
    expect(depositStatus([{ kind: 'purchase', createdAt: at(0) }])).toEqual({ status: 'unused', at: null });
    expect(depositStatus([{ kind: 'purchase', createdAt: at(0) }, { kind: 'redeem', createdAt: at(1) }])).toEqual({ status: 'applied', at: at(1) });
    expect(depositStatus([{ kind: 'purchase', createdAt: at(0) }, { kind: 'refund', createdAt: at(2) }]).status).toBe('refunded');
    // Apply undone within 10 minutes / failed refund: back to unused.
    expect(depositStatus([{ kind: 'purchase', createdAt: at(0) }, { kind: 'redeem', createdAt: at(1) }, { kind: 'reverse', createdAt: at(3) }]).status).toBe('unused');
    expect(depositStatus([{ kind: 'purchase', createdAt: at(0) }, { kind: 'refund', createdAt: at(1) }, { kind: 'reverse', createdAt: at(2) }]).status).toBe('unused');
  });
});

describe('deposit order (POST /v1/prepay/orders)', () => {
  it('is refused with PREPAY_OFF while prepay is off; on, it is idempotent per key and priced from settings', async () => {
    const t = await setup();
    const token = await t.signIn(...MARIA);
    const off = await t.depositOrder(token);
    expect(off.statusCode).toBe(409);
    expect(errorEnvelopeSchema.parse(off.json()).error.code).toBe('PREPAY_OFF');
    await t.setPrepay();
    const first = await t.depositOrder(token);
    expect(first.statusCode).toBe(200);
    const o = orderSchema.parse(first.json());
    expect(o).toMatchObject({ kind: 'deposit', title: 'Booking deposit', detail: '12D HIFU', amountCents: 5000, status: 'pending' });
    // Retry and a parallel double tap with the same key: one order.
    const [a, b] = await Promise.all([t.depositOrder(token), t.depositOrder(token)]);
    expect([a.json().id, b.json().id]).toEqual([o.id, o.id]);
    expect(await t.count(`SELECT count(*)::text AS n FROM orders WHERE kind = 'deposit'`)).toBe(1);
    // Same key, other treatment: a mistake, not a retry.
    expect((await t.depositOrder(token, 'deposit-key-1', 'svc_laser')).json().error.code).toBe('idempotency_mismatch');
    expect((await t.depositOrder(token, 'deposit-key-2', 'svc_nope')).statusCode).toBe(404);
    await t.db.exec(`UPDATE services SET status = 'unavailable' WHERE id = 'svc_laser';`);
    expect((await t.depositOrder(token, 'deposit-key-3', 'svc_laser')).statusCode).toBe(409);
  });

  it('PAY-01 for a deposit: Klarna/Affirm disabled with the note below financingMinCAD, enabled at or above it (D-QA-52)', async () => {
    const t = await setup();
    const token = await t.signIn(...MARIA);
    await t.setPrepay();
    const o = orderSchema.parse((await t.depositOrder(token)).json());
    const m = methodsResponseSchema.parse((await t.req('GET', `/v1/orders/${o.id}/methods?platform=ios`, token)).json()).methods;
    expect(m.map((x) => x.method)).toEqual(['apple_pay', 'card', 'klarna', 'affirm', 'etransfer']);
    expect(m.find((x) => x.method === 'klarna')).toEqual({ method: 'klarna', available: false, note: 'Klarna and Affirm are available for payments over $200' });
    expect((await t.req('POST', `/v1/orders/${o.id}/attempts`, token, { method: 'affirm', idempotencyKey: 'affirm-small' })).statusCode).toBe(409);
    await t.setPrepay({ financingMinCAD: 50 });
    const m2 = methodsResponseSchema.parse((await t.req('GET', `/v1/orders/${o.id}/methods`, token)).json()).methods;
    expect(m2.find((x) => x.method === 'affirm')).toMatchObject({ available: true });
    // The STF-46 deposit switch narrows the list for deposits only.
    await t.db.exec(`UPDATE app_settings SET settings = jsonb_set(settings, '{prepay,methods,wallets}', 'false') WHERE id = 1;`);
    const m3 = methodsResponseSchema.parse((await t.req('GET', `/v1/orders/${o.id}/methods`, token)).json()).methods;
    expect(m3.map((x) => x.method)).toEqual(['card', 'klarna', 'affirm', 'etransfer']);
    expect((await t.req('POST', `/v1/orders/${o.id}/attempts`, token, { method: 'apple_pay', idempotencyKey: 'apple-off' })).statusCode).toBe(409);
  });
});

describe('paying a deposit: exactly one instrument, NTF-05 once', () => {
  it('card success creates one unused deposit + ledger purchase; webhook replay and a repeat confirm change nothing', async () => {
    const t = await setup();
    const token = await t.signIn(...MARIA);
    await t.setPrepay();
    const o = orderSchema.parse((await t.depositOrder(token)).json());
    const a = await t.attempt(token, o.id);
    expect((await t.confirm(token, a.id)).json()).toMatchObject({ status: 'succeeded' });
    const ref = await t.providerRef(a.id);
    await t.webhook(ref, 'evt_d1');
    expect((await t.webhook(ref, 'evt_d1')).json()).toEqual({ received: true, duplicate: true });
    await t.webhook(ref, 'evt_d2'); // a new event for the same payment
    await t.confirm(token, a.id);
    expect(await t.deposits()).toBe(1);
    expect(await t.count(`SELECT count(*)::text AS n FROM ledger_entries l JOIN wallet_instruments w ON w.id = l.instrument_id WHERE w.kind = 'deposit' AND l.kind = 'purchase' AND l.amount_cents = 5000`)).toBe(1);
    expect(await t.receipts()).toBe(1);
    const [ntf] = await t.db.query<{ data: Record<string, string> }>(`SELECT data FROM notifications WHERE template = 'payment_receipt'`);
    expect(ntf!.data).toMatchObject({ ctx: 'deposit', amount: '$50', item: '12D HIFU', orderId: o.id });
    const s = await t.status(token);
    expect(s).toMatchObject({ required: true, state: 'paid', amountCAD: 50, deposit: { amountCAD: 50, status: 'unused', serviceLabel: '12D HIFU', method: 'card', reference: a.reference } });
    // A second deposit can't be started while one is unused.
    expect((await t.depositOrder(token, 'deposit-key-2')).statusCode).toBe(409);
    // Wallet and history keep working with a deposit in them.
    expect(walletSchema.parse((await t.req('GET', '/v1/wallet', token)).json()).instruments.map((i) => i.kind)).toEqual(['deposit']);
    const history = historyResponseSchema.parse((await t.req('GET', '/v1/wallet/history', token)).json());
    // WAL-06 board (phase 5b): the history row reads "Deposit · 12D HIFU"; the receipt keeps "Booking deposit · …".
    expect(history[0]).toMatchObject({ title: 'Deposit · 12D HIFU', amountCents: -5000, itemKind: 'deposit', orderId: o.id });
    // PAY-09 ctx=deposit: the line names the treatment and the receipt carries the deposit's ledger status.
    const receipt = receiptSchema.parse((await t.req('GET', `/v1/receipts/${o.id}`, token)).json());
    expect(receipt.lines).toEqual([{ label: 'Booking deposit · 12D HIFU', amountCents: 5000 }]);
    expect(receipt.deposit).toEqual({ status: 'unused' });
    // Applied at the visit (ledger redeem) → Applied with its date.
    const [dep] = await t.db.query<{ id: string }>(`SELECT id FROM wallet_instruments WHERE kind = 'deposit'`);
    await t.db.query(`INSERT INTO ledger_entries (instrument_id, kind, amount_cents, label, idempotency_key, created_at) VALUES ($1, 'redeem', -5000, 'Deposit applied at visit', 'apply-test', '2026-12-18T19:00:00Z')`, [dep!.id]);
    const applied = receiptSchema.parse((await t.req('GET', `/v1/receipts/${o.id}`, token)).json());
    expect(applied.deposit).toEqual({ status: 'applied', appliedAt: '2026-12-18T19:00:00.000Z' });
  });

  it('double tap: two parallel confirms pay once and create one deposit', async () => {
    const t = await setup();
    const token = await t.signIn(...MARIA);
    await t.setPrepay();
    const o = orderSchema.parse((await t.depositOrder(token)).json());
    const a = await t.attempt(token, o.id);
    const results = await Promise.all([t.confirm(token, a.id), t.confirm(token, a.id)]);
    expect(results.map((r) => r.json().status)).toEqual(['succeeded', 'succeeded']);
    expect(await t.deposits()).toBe(1);
    expect(await t.receipts()).toBe(1);
  });

  it('status poll and webhook racing on the same success create one deposit', async () => {
    const t = await setup();
    const token = await t.signIn(...MARIA);
    await t.setPrepay();
    const o = orderSchema.parse((await t.depositOrder(token)).json());
    const a = await t.attempt(token, o.id);
    expect((await t.confirm(token, a.id, 'tok_timeout')).json()).toMatchObject({ status: 'processing' });
    expect(await t.deposits()).toBe(0);
    const ref = await t.providerRef(a.id);
    t.dev.paymentControl.settle(ref, 'succeeded');
    const [poll] = await Promise.all([t.req('GET', `/v1/payments/attempts/${a.id}`, token), t.webhook(ref, 'evt_race'), t.req('GET', `/v1/payments/attempts/${a.id}`, token)]);
    expect(poll.json().status).toBe('succeeded');
    expect(await t.deposits()).toBe(1);
    expect(await t.receipts()).toBe(1);
    expect((await t.status(token)).state).toBe('paid');
  });

  it('a declined card leaves the deposit unpaid (no instrument, gate closed)', async () => {
    const t = await setup();
    const token = await t.signIn(...MARIA);
    await t.setPrepay();
    const o = orderSchema.parse((await t.depositOrder(token)).json());
    const a = await t.attempt(token, o.id);
    expect((await t.confirm(token, a.id, 'tok_insufficient')).json()).toMatchObject({ status: 'declined' });
    expect(await t.deposits()).toBe(0);
    expect((await t.status(token)).state).toBe('needs_payment');
    expect((await t.handoff(token)).statusCode).toBe(409);
  });
});

describe('clinic credit covers the deposit (D-QA-51)', () => {
  it('credit equal to the deposit moves atomically into a deposit instrument; a retry moves nothing more', async () => {
    const t = await setup();
    const token = await t.signIn(...MARIA);
    await t.setPrepay();
    const creditId = await t.giveCredit(MARIA[1], 5000);
    const body = { serviceId: HIFU, idempotencyKey: 'credit-key-1' };
    const [r1, r2] = await Promise.all([t.req('POST', '/v1/prepay/use-credit', token, body), t.req('POST', '/v1/prepay/use-credit', token, body)]);
    expect([r1.statusCode, r2.statusCode]).toEqual([200, 200]);
    const s = prepayStatusSchema.parse(r1.json());
    expect(s).toMatchObject({ state: 'paid', deposit: { amountCAD: 50, status: 'unused', method: 'credit', serviceLabel: '12D HIFU' } });
    expect(await t.deposits()).toBe(1);
    expect(await t.count(`SELECT COALESCE(SUM(amount_cents), 0)::text AS n FROM ledger_entries WHERE instrument_id = '${creditId}'`)).toBe(0);
    const [line] = await t.db.query<{ label: string; amount_cents: number }>(`SELECT l.label, l.amount_cents FROM ledger_entries l JOIN wallet_instruments w ON w.id = l.instrument_id WHERE w.kind = 'deposit'`);
    expect(line).toEqual({ label: 'Deposit from clinic credit', amount_cents: 5000 });
    expect(await t.count(`SELECT count(*)::text AS n FROM payment_attempts`)).toBe(0);
    expect((await t.handoff(token)).statusCode).toBe(200);
  });

  it('credit below the deposit is refused with NOT_ENOUGH_CREDIT and nothing moves; prepay off is PREPAY_OFF', async () => {
    const t = await setup();
    const token = await t.signIn(...MARIA);
    const creditId = await t.giveCredit(MARIA[1], 4000);
    const body = { serviceId: HIFU, idempotencyKey: 'credit-key-2' };
    expect((await t.req('POST', '/v1/prepay/use-credit', token, body)).json().error.code).toBe('PREPAY_OFF');
    await t.setPrepay();
    const r = await t.req('POST', '/v1/prepay/use-credit', token, body);
    expect(r.statusCode).toBe(409);
    expect(r.json().error.code).toBe('NOT_ENOUGH_CREDIT');
    expect(await t.deposits()).toBe(0);
    expect(await t.count(`SELECT COALESCE(SUM(amount_cents), 0)::text AS n FROM ledger_entries WHERE instrument_id = '${creditId}'`)).toBe(4000);
  });
});

describe('booking gate on the Fresha hand-off (D-QA-44)', () => {
  it('prepay off: the hand-off answers exactly as before (id, url, expiresAt only)', async () => {
    const t = await setup();
    const token = await t.signIn(...MARIA);
    const r = await t.handoff(token);
    expect(r.statusCode).toBe(200);
    const body = r.json();
    expect(Object.keys(body).sort()).toEqual(['expiresAt', 'id', 'url']);
    expect(handoffResponseSchema.strict().parse(body)).toMatchObject({ url: FRESHA_URL, expiresAt: '2026-10-07T17:00:31.000Z' });
    expect(await t.status(token)).toEqual({ required: false, state: 'not_required', amountCAD: 50 });
  });

  it('on + nothing paid: 409 PREPAY_REQUIRED with the status; an unused deposit opens it', async () => {
    const t = await setup();
    const token = await t.signIn(...MARIA);
    await t.setPrepay();
    const closed = await t.handoff(token);
    expect(closed.statusCode).toBe(409);
    const err = errorEnvelopeSchema.parse(closed.json()).error;
    expect(err).toMatchObject({ code: 'PREPAY_REQUIRED', prepay: { required: true, state: 'needs_payment', amountCAD: 50 } });
    expect(await t.count('SELECT count(*)::text AS n FROM booking_handoffs')).toBe(0);
    await t.payDeposit(token);
    const open = await t.handoff(token, 'handoff-key-2');
    expect(open.statusCode).toBe(200);
    expect(open.json().url).toBe(FRESHA_URL);
    // Applied at the visit (phase 5 writes the redeem): the next booking needs a new deposit.
    await t.db.exec(`INSERT INTO ledger_entries (instrument_id, kind, amount_cents, label, idempotency_key, created_at) SELECT id, 'redeem', -5000, 'Deposit applied at visit', 'apply-1', now() FROM wallet_instruments WHERE kind = 'deposit';`);
    expect((await t.status(token)).state).toBe('needs_payment');
    expect((await t.handoff(token, 'handoff-key-3')).statusCode).toBe(409);
  });

  it('e-Transfer sent: gate confirm keeps it closed, gate none opens it; not received stays closed', async () => {
    const t = await setup();
    const token = await t.signIn(...MARIA);
    await t.setPrepay();
    const o = orderSchema.parse((await t.depositOrder(token)).json());
    // Phase 3 creates these; inserted directly here.
    await t.db.query(
      `INSERT INTO payment_attempts (reference, order_id, method, provider_ref, status, amount_cents, idempotency_key, customer_sent_at, created_at, updated_at)
       VALUES ('PAY-ET1', $1, 'etransfer', 'NB-7K4Q', 'processing', 5000, 'et-1', now(), now(), now())`,
      [o.id],
    );
    const s = await t.status(token);
    expect(s).toMatchObject({ state: 'etransfer_pending', etransfer: { reference: 'NB-7K4Q', amountCAD: 50, email: 'payments@nanobeauty.ca', status: 'sent' } });
    const confirmGate = await t.handoff(token);
    expect(confirmGate.statusCode).toBe(409);
    expect(confirmGate.json().error).toMatchObject({ code: 'PREPAY_REQUIRED', prepay: { state: 'etransfer_pending' } });
    await t.setPrepay({ gate: 'none' });
    expect((await t.handoff(token, 'handoff-key-2')).statusCode).toBe(200);
    await t.db.exec(`UPDATE payment_attempts SET status = 'declined' WHERE provider_ref = 'NB-7K4Q';`);
    expect((await t.status(token)).state).toBe('etransfer_not_received');
    expect((await t.handoff(token, 'handoff-key-3')).statusCode).toBe(409);
  });

  it('in-app booking mode is unaffected: prepay not required, no deposit orders, hand-off stays "not in use"', async () => {
    const t = await setup({ bookingProvider: true });
    const token = await t.signIn(...MARIA);
    await t.setPrepay();
    await t.db.exec(`UPDATE app_settings SET settings = jsonb_set(settings, '{bookingMode}', '"inapp"') WHERE id = 1;`);
    expect(await t.status(token)).toEqual({ required: false, state: 'not_required', amountCAD: 50 });
    expect((await t.depositOrder(token)).json().error.code).toBe('PREPAY_OFF');
    const r = await t.handoff(token);
    expect(r.statusCode).toBe(409);
    expect(r.json().error.code).toBe('conflict');
  });
});
