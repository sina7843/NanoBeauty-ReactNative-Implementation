import {
  attemptSchema,
  giftLookupSchema,
  lookupResponseSchema,
  historyResponseSchema,
  instrumentDetailSchema,
  methodsResponseSchema,
  orderSchema,
  otpVerifyResponseSchema,
  receiptSchema,
  walletSchema,
} from '@nano/contracts';
import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from '../app';
import { openDb } from '../db';
import { createDevIntegrations, createDevPayments } from '../integrations';
import { migrate } from '../migrate';
import { onboard } from '../testOnboard';
import { reconcile } from '../reconcile';
import { dueGiftIds } from './routes';

let close: (() => Promise<unknown>) | undefined;
afterEach(async () => {
  await close?.();
  close = undefined;
});

const MARIA = ['6045550123', '+16045550123'] as const;
const SARA = ['6045550157', '+16045550157'] as const;
const DESK = ['7785550100', '+17785550100'] as const;
const OWNER = ['7785550111', '+17785550111'] as const;

async function setup(methods: Record<string, boolean> = { card: true, applePay: false, googlePay: false, klarna: false, affirm: false }) {
  const db = await openDb(process.env.TEST_DATABASE_URL);
  await migrate(db);
  await db.exec(
    'TRUNCATE balance_help_cases, ledger_entries, wallet_instruments, refunds, provider_events, payment_attempts, orders, privacy_requests, customer_preferences, notifications, visit_requests, booking_handoffs, visits, audit_entries, staff_roles, consents, used_refresh_tokens, sessions, auth_locks, otp_challenges, support_questions, promo_redemptions, legacy_match_cases, customers CASCADE;',
  );
  await db.query(`UPDATE app_settings SET settings = jsonb_set(settings, '{paymentMethods}', $1::jsonb) WHERE id = 1`, [JSON.stringify(methods)]);
  await db.exec(`UPDATE packages SET status = 'live' WHERE id <> 'pkg_laser_fullleg_6';`);
  const clock = { t: Date.parse('2026-10-06T17:00:00Z') };
  const dev = createDevIntegrations({ now: () => clock.t });
  const app = buildApp({ config: { NODE_ENV: 'test', LOG_LEVEL: 'silent' }, db, integrations: dev.integrations, auth: { now: () => clock.t, devOtpSink: dev.otpSink } });
  close = () => app.close();
  const req = (method: 'GET' | 'POST', url: string, token?: string, payload?: object) =>
    app.inject({ method, url, ...(payload ? { payload } : {}), headers: token ? { authorization: `Bearer ${token}` } : {} });
  async function signIn(phone: string, e164: string, role?: string) {
    clock.t += 31_000;
    const { challengeId } = (await req('POST', '/v1/auth/otp/start', undefined, { phone })).json();
    const token = otpVerifyResponseSchema.parse((await req('POST', '/v1/auth/otp/verify', undefined, { challengeId, code: dev.otpSink.get(e164)! })).json()).accessToken;
    await onboard(db, e164);
    if (role) await db.query(`INSERT INTO staff_roles (customer_id, role) SELECT id, $2 FROM customers WHERE phone_e164 = $1 ON CONFLICT DO NOTHING`, [e164, role]);
    return token;
  }
  const order = async (token: string, body: object, key = 'order-key-1') => orderSchema.parse((await req('POST', '/v1/orders', token, { ...body, idempotencyKey: key })).json());
  const attempt = async (token: string, orderId: string, method = 'card', key = 'attempt-key-1') =>
    attemptSchema.parse((await req('POST', `/v1/orders/${orderId}/attempts`, token, { method, idempotencyKey: key })).json());
  const confirm = async (token: string, attemptId: string, paymentToken: string) =>
    attemptSchema.parse((await req('POST', `/v1/payments/attempts/${attemptId}/confirm`, token, { paymentToken })).json());
  const wallet = async (token: string) => walletSchema.parse((await req('GET', '/v1/wallet', token)).json());
  const providerRef = async (attemptId: string) => (await db.query<{ provider_ref: string }>('SELECT provider_ref FROM payment_attempts WHERE id = $1', [attemptId]))[0]!.provider_ref;
  const webhook = (ref: string, eventId?: string) => {
    const { body, signature } = dev.paymentControl.webhook(ref, eventId);
    return app.inject({ method: 'POST', url: '/v1/payments/webhook', payload: body, headers: { 'content-type': 'application/json', 'x-provider-signature': signature } });
  };
  const ledgerCount = async () => Number((await db.query<{ n: string }>('SELECT count(*)::text AS n FROM ledger_entries'))[0]!.n);
  return { app, db, dev, clock, req, signIn, order, attempt, confirm, wallet, providerRef, webhook, ledgerCount };
}

const PACKAGE = { kind: 'package', packageId: 'pkg_sqt_4' };
const gift = (over: object = {}) => ({
  kind: 'gift',
  gift: { design: 'birthday', amountCents: 10000, recipientName: 'Sara', recipientPhone: SARA[0], message: 'Happy birthday!', sendAt: null, ...over },
});

describe('orders and methods (PAY 05, PAY 12–14)', () => {
  it('orders are idempotent; only live packages and allowed gift values can be bought', async () => {
    const t = await setup();
    const token = await t.signIn(...MARIA);
    const a = await t.order(token, PACKAGE);
    expect(a).toMatchObject({ kind: 'package', amountCents: 120000, status: 'pending', title: 'SQT Bio-Microneedling · 4 sessions' });
    expect((await t.order(token, PACKAGE)).id).toBe(a.id);
    const bad = (body: object, key: string) => t.req('POST', '/v1/orders', token, { ...body, idempotencyKey: key });
    expect((await bad({ kind: 'package', packageId: 'pkg_laser_fullleg_6' }, 'k-unavailable')).statusCode).toBe(409);
    expect((await bad(gift({ amountCents: 60000 }), 'k-too-much')).statusCode).toBe(400); // over $500
    expect((await bad(gift({ amountCents: 3000 }), 'k-custom-ok')).statusCode).toBe(200); // $30 custom is fine
    expect((await bad(gift({ design: 'halloween' }), 'k-design')).statusCode).toBe(400);
    expect((await t.req('GET', '/v1/packages')).json().map((p: { id: string }) => p.id)).toContain('pkg_laser_fullleg_6'); // "Back soon"
  });

  it('lists only methods switched on AND supported, wallets first; financing never promises approval', async () => {
    const t = await setup({ card: true, applePay: true, googlePay: false, klarna: true, affirm: true });
    const token = await t.signIn(...MARIA);
    const big = await t.order(token, PACKAGE);
    const m = methodsResponseSchema.parse((await t.req('GET', `/v1/orders/${big.id}/methods`, token)).json()).methods;
    expect(m.map((x) => x.method)).toEqual(['apple_pay', 'card', 'klarna', 'affirm']);
    // NANO-17 (PAYMENT-RULES §1): no instalment notes; the app never works out instalments. Each row says what it
    // charges (0% fee by default after 0023, so the price).
    expect(m.find((x) => x.method === 'klarna')).toEqual({ method: 'klarna', available: true, note: null, amountCents: big.amountCents });
    // Below offerFromCAD ($500) Klarna and Affirm aren't listed at all (one gate for packages and gift cards too).
    const small = await t.order(token, gift({ amountCents: 3000 }), 'small-gift');
    const sm = methodsResponseSchema.parse((await t.req('GET', `/v1/orders/${small.id}/methods`, token)).json()).methods;
    expect(sm.map((x) => x.method)).toEqual(['apple_pay', 'card']);
    expect((await t.req('POST', `/v1/orders/${small.id}/attempts`, token, { method: 'klarna', idempotencyKey: 'klarna-small' })).statusCode).toBe(409);
    expect((await t.req('POST', `/v1/orders/${small.id}/attempts`, token, { method: 'google_pay', idempotencyKey: 'gpay-off' })).statusCode).toBe(409);
  });
});

describe('payment lifecycle (PAY 06, PAY 07) with the deterministic provider', () => {
  it('success: paid once, value lands once, receipt itemised; repeats and duplicate webhooks change nothing', async () => {
    const t = await setup();
    const token = await t.signIn(...MARIA);
    const o = await t.order(token, PACKAGE);
    const a = await t.attempt(token, o.id);
    expect(a.status).toBe('requires_action');
    const paid = await t.confirm(token, a.id, 'tok_visa');
    expect(paid).toMatchObject({ status: 'succeeded', methodLabel: 'Visa •••• 4242' });
    // NG-WP-6: NTF-05 "Receipt: $321.00 package for <name>." with cents.
    const [ntf05] = await t.db.query<{ data: Record<string, string> }>(`SELECT data FROM notifications WHERE template = 'payment_receipt'`);
    expect(ntf05!.data).toMatchObject({ business: 'Nano Beauty', gst: '', kind: 'package', amount: expect.stringMatching(/^\$[\d,]+\.\d{2}$/), item: expect.not.stringMatching(/^gift card/) });
    expect(await t.confirm(token, a.id, 'tok_visa')).toMatchObject({ status: 'succeeded' });
    const ref = await t.providerRef(a.id);
    expect((await t.webhook(ref, 'evt_1')).json()).toEqual({ received: true, duplicate: false });
    expect((await t.webhook(ref, 'evt_1')).json()).toEqual({ received: true, duplicate: true });
    expect(await t.ledgerCount()).toBe(1);
    const w = await t.wallet(token);
    expect(w.instruments).toHaveLength(1);
    expect(w.instruments[0]).toMatchObject({ kind: 'package', status: 'active', sessions: { total: 4, used: 0, remaining: 4 } });
    expect(w.instruments[0]!.expiresAt!.startsWith('2027-10-06')).toBe(true); // 12 months
    const receipt = receiptSchema.parse((await t.req('GET', `/v1/receipts/${o.id}`, token)).json());
    expect(receipt).toMatchObject({ status: 'paid', totalCents: 120000, taxIncludedCents: 5714, methodLabel: 'Visa •••• 4242', reference: paid.reference });
    expect((await t.req('POST', `/v1/orders/${o.id}/attempts`, token, { method: 'card', idempotencyKey: 'after-paid' })).statusCode).toBe(409);
    // A forged webhook is refused.
    expect((await t.app.inject({ method: 'POST', url: '/v1/payments/webhook', payload: '{"eventId":"x","providerRef":"y","type":"payment.updated"}', headers: { 'content-type': 'application/json', 'x-provider-signature': 'nope' } })).statusCode).toBe(400);
  });

  it('decline keeps the order open; a retry with another card pays once', async () => {
    const t = await setup();
    const token = await t.signIn(...MARIA);
    const o = await t.order(token, PACKAGE);
    const a = await t.attempt(token, o.id);
    expect(await t.confirm(token, a.id, 'tok_insufficient')).toMatchObject({ status: 'declined', failureReason: 'insufficient_funds' });
    expect((await t.req('GET', `/v1/orders/${o.id}`, token)).json().status).toBe('pending');
    expect(await t.ledgerCount()).toBe(0);
    const b = await t.attempt(token, o.id, 'card', 'attempt-key-2');
    expect(await t.confirm(token, b.id, 'tok_visa')).toMatchObject({ status: 'succeeded' });
    expect(await t.ledgerCount()).toBe(1);
  });

  it('timeout: stays "checking" (never failed or paid on a guess) until the provider answers, by webhook or by polling', async () => {
    const t = await setup();
    const token = await t.signIn(...MARIA);
    const o = await t.order(token, PACKAGE);
    const a = await t.attempt(token, o.id);
    expect(await t.confirm(token, a.id, 'tok_timeout')).toMatchObject({ status: 'processing' });
    expect((await t.req('GET', `/v1/payments/attempts/${a.id}`, token)).json().status).toBe('processing');
    expect(await t.ledgerCount()).toBe(0);
    const ref = await t.providerRef(a.id);
    t.dev.paymentControl.settle(ref, 'succeeded');
    await t.webhook(ref);
    expect((await t.req('GET', `/v1/payments/attempts/${a.id}`, token)).json().status).toBe('succeeded');
    expect((await t.wallet(token)).instruments).toHaveLength(1);
  });

  it('Klarna: hosted page; leaving it cancels with nothing charged; the order stays payable', async () => {
    const t = await setup({ card: true, applePay: false, googlePay: false, klarna: true, affirm: false });
    const token = await t.signIn(...MARIA);
    const o = await t.order(token, PACKAGE);
    const a = await t.attempt(token, o.id, 'klarna');
    // NF-07: in local development the hosted page is the API's test page.
    expect(a.redirectUrl).toBe(`http://localhost:80/v1/dev/payments/${await t.providerRef(a.id)}`);
    expect((await t.req('POST', `/v1/payments/attempts/${a.id}/cancel`, token)).json()).toMatchObject({ status: 'cancelled', failureReason: 'cancelled' });
    expect((await t.req('GET', `/v1/orders/${o.id}`, token)).json().status).toBe('pending');
  });

  it('NF-07: the dev Klarna page approves or declines through the normal path; NF-58: a pending refund can be answered', async () => {
    const t = await setup({ card: true, applePay: false, googlePay: false, klarna: true, affirm: false });
    const token = await t.signIn(...MARIA);
    const owner = await t.signIn(...OWNER, 'Owner');
    const o = await t.order(token, PACKAGE);
    const a = await t.attempt(token, o.id, 'klarna');
    const ref = await t.providerRef(a.id);
    const html = await t.req('GET', `/v1/dev/payments/${ref}`);
    expect(html.headers['content-type']).toMatch(/^text\/html/);
    expect(html.body).toContain('Approve (test)');
    expect(html.body).toContain('Decline (test)');
    expect((await t.req('POST', `/v1/dev/payments/${ref}/settle`, undefined, { outcome: 'succeeded' })).json()).toMatchObject({ id: a.id, status: 'succeeded' });
    expect((await t.req('GET', `/v1/orders/${o.id}`, token)).json().status).toBe('paid');
    expect(await t.ledgerCount()).toBe(1);
    // Unknown payment / bad outcome are refused.
    expect((await t.req('POST', '/v1/dev/payments/dev_pay_nope/settle', undefined, { outcome: 'succeeded' })).statusCode).toBe(404);
    expect((await t.req('POST', `/v1/dev/payments/${ref}/settle`, undefined, { outcome: 'maybe' })).statusCode).toBe(400);
    // A refund the provider didn't answer stays pending ("Refund in progress") until the test page settles it.
    const realRefund = t.dev.integrations.payments.refund;
    t.dev.integrations.payments.refund = async () => {
      throw new Error('provider timeout');
    };
    const pending = await t.req('POST', `/v1/staff/payments/${a.id}/refunds`, owner, { amountCents: 30000, reason: 'Customer asked', idempotencyKey: 'refund-dev-1' });
    expect(pending.json().status).toBe('pending');
    t.dev.integrations.payments.refund = realRefund;
    const reference = pending.json().reference as string;
    expect((await t.req('GET', '/v1/dev/refunds')).body).toContain(reference);
    expect((await t.req('POST', `/v1/dev/refunds/${reference}/settle`, undefined, { status: 'succeeded' })).json()).toEqual({ reference, status: 'succeeded' });
    expect((await t.req('POST', `/v1/dev/refunds/${reference}/settle`, undefined, { status: 'succeeded' })).statusCode).toBe(409);
    const ntf = await t.db.query<{ data: Record<string, string> }>(`SELECT data FROM notifications WHERE template = 'refund_status'`);
    expect(ntf.map((n) => n.data)).toEqual([expect.objectContaining({ reference, status: 'succeeded', amount: '$300.00' })]);
  });

  it('NF-07: the dev payment controls are not served outside local development', async () => {
    const db = await openDb(process.env.TEST_DATABASE_URL);
    await migrate(db);
    const dev = createDevIntegrations({});
    const app = buildApp({ config: { NODE_ENV: 'production', APP_ENV: 'staging', LOG_LEVEL: 'silent' }, db, integrations: dev.integrations, auth: {} });
    close = () => app.close();
    for (const url of ['/v1/dev/payments/dev_pay_x', '/v1/dev/refunds']) expect((await app.inject({ method: 'GET', url })).statusCode).toBe(404);
    expect((await app.inject({ method: 'POST', url: '/v1/dev/refunds/RF-1/settle', payload: { status: 'succeeded' } })).statusCode).toBe(404);
  });

  it('a second successful charge for an already-paid order is refunded automatically, and value lands once', async () => {
    const t = await setup();
    const token = await t.signIn(...MARIA);
    const o = await t.order(token, PACKAGE);
    const a = await t.attempt(token, o.id);
    await t.confirm(token, a.id, 'tok_visa');
    // A stray second intent the provider also charged (e.g. a lost cancel): simulate it directly.
    const intent = await t.dev.integrations.payments.createIntent({ idempotencyKey: 'stray', amountCents: 120000, context: 'package', method: 'card' });
    await t.db.query(
      `INSERT INTO payment_attempts (reference, order_id, method, provider_ref, status, amount_cents, idempotency_key, created_at, updated_at)
       VALUES ('PAY-STRAY1', $1, 'card', $2, 'processing', 120000, 'stray-key', now(), now())`,
      [o.id, intent.providerRef],
    );
    t.dev.paymentControl.settle(intent.providerRef, 'succeeded');
    await t.webhook(intent.providerRef);
    const refunds = await t.db.query<{ amount_cents: number; status: string; reason: string }>('SELECT amount_cents, status, reason FROM refunds');
    expect(refunds).toEqual([{ amount_cents: 120000, status: 'succeeded', reason: 'Duplicate payment, returned automatically' }]);
    expect(await t.ledgerCount()).toBe(1);
    expect((await t.wallet(token)).instruments[0]!.sessions!.remaining).toBe(4);
  });
});

describe('refunds (PAY 09)', () => {
  it('partial and full refunds take unused value first, show on the receipt, never exceed what was paid, and a failed refund puts value back', async () => {
    const t = await setup();
    const token = await t.signIn(...MARIA);
    const owner = await t.signIn(...OWNER, 'Owner');
    const desk = await t.signIn(...DESK, 'Front desk');
    const o = await t.order(token, gift({ recipientPhone: MARIA[0], recipientName: 'Me' }));
    const a = await t.attempt(token, o.id);
    await t.confirm(token, a.id, 'tok_visa');
    const refund = (who: string, amountCents: number, key: string) => t.req('POST', `/v1/staff/payments/${a.id}/refunds`, who, { amountCents, reason: 'Customer asked', idempotencyKey: key });
    expect((await refund(desk, 1000, 'refund-desk')).statusCode).toBe(403);
    expect((await refund(owner, 4000, 'refund-key-1')).json()).toMatchObject({ status: 'succeeded' });
    expect((await refund(owner, 4000, 'refund-key-1')).json().status).toBe('succeeded'); // same key, same refund
    expect((await refund(owner, 7000, 'refund-key-2')).statusCode).toBe(409); // only 60.00 left to refund
    const receipt = receiptSchema.parse((await t.req('GET', `/v1/receipts/${o.id}`, token)).json());
    expect(receipt.status).toBe('partially_refunded');
    expect(receipt.refunds).toEqual([expect.objectContaining({ amountCents: 4000, status: 'succeeded' })]);
    // R4-PAY-7: WAL-06 refund rows say what was refunded and to which method.
    const history = (await t.req('GET', '/v1/wallet/history', token)).json() as { id: string; title: string; subtitle: string }[];
    expect(history.find((h) => h.id.startsWith('refund:'))).toMatchObject({ title: 'Refund · Gift card for Me', subtitle: 'to Visa •••• 4242' });
    // A provider failure returns the held value.
    t.dev.integrations.payments.refund = async () => ({ refundRef: 'dev_re_fail', status: 'failed' });
    expect((await refund(owner, 1000, 'refund-key-3')).json().status).toBe('failed');
    const sums = await t.db.query<{ total: string }>('SELECT SUM(amount_cents)::text AS total FROM ledger_entries');
    expect(Number(sums[0]!.total)).toBe(6000); // 100 − 40 refunded; the failed 10 came back
  });
});

describe('review hardening', () => {
  it('a webhook that fails mid-processing is not swallowed: the provider retry is processed', async () => {
    const t = await setup();
    const token = await t.signIn(...MARIA);
    const o = await t.order(token, PACKAGE);
    const a = await t.attempt(token, o.id);
    await t.confirm(token, a.id, 'tok_timeout');
    const ref = await t.providerRef(a.id);
    t.dev.paymentControl.settle(ref, 'succeeded');
    const real = t.dev.integrations.payments.getStatus;
    t.dev.integrations.payments.getStatus = async () => {
      throw new Error('provider down');
    };
    expect((await t.webhook(ref, 'evt_retry')).statusCode).toBe(500);
    t.dev.integrations.payments.getStatus = real;
    expect((await t.webhook(ref, 'evt_retry')).json()).toEqual({ received: true, duplicate: false });
    expect((await t.wallet(token)).instruments).toHaveLength(1);
  });

  it('package refunds are whole sessions at the price paid; a refund the provider never answered is retried', async () => {
    const t = await setup();
    const token = await t.signIn(...MARIA);
    const owner = await t.signIn(...OWNER, 'Owner');
    const o = await t.order(token, PACKAGE); // $1,200 for 4 sessions = $300 each
    const a = await t.attempt(token, o.id);
    await t.confirm(token, a.id, 'tok_visa');
    await t.db.exec(`UPDATE packages SET price_cents = 100000 WHERE id = 'pkg_sqt_4';`); // price changes later
    const refund = (amountCents: number, key: string) => t.req('POST', `/v1/staff/payments/${a.id}/refunds`, owner, { amountCents, reason: 'Moving away', idempotencyKey: key });
    expect((await refund(100, 'refund-part-cents')).statusCode).toBe(409); // not a whole session
    const realRefund = t.dev.integrations.payments.refund;
    t.dev.integrations.payments.refund = async () => {
      throw new Error('provider timeout');
    };
    expect((await refund(30000, 'refund-one-session')).json().status).toBe('pending');
    expect((await t.wallet(token)).instruments[0]!.sessions!.remaining).toBe(3); // held while pending
    t.dev.integrations.payments.refund = realRefund;
    const [pending] = await t.db.query<{ id: string }>(`SELECT id FROM refunds WHERE status = 'pending'`);
    await t.app.jobs.wallet!.retryRefund(pending!.id);
    expect((await t.db.query(`SELECT status FROM refunds`))[0]).toEqual({ status: 'succeeded' });
    expect(receiptSchema.parse((await t.req('GET', `/v1/receipts/${o.id}`, token)).json()).status).toBe('partially_refunded');
  });

  it('a replayed adjustment returns the first result; customers see the label, never the staff reason', async () => {
    const t = await setup();
    const maria = await t.signIn(...MARIA);
    const owner = await t.signIn(...OWNER, 'Owner');
    const [{ id }] = (await t.db.query<{ id: string }>('SELECT id FROM customers WHERE phone_e164 = $1', [MARIA[1]])) as [{ id: string }];
    const adjust = (amountCents: number, key: string) =>
      t.req('POST', '/v1/staff/adjustments', owner, { customerId: id, amountCents, label: 'Late cancellation credit', reason: 'Fresha NB-20418 cancelled at 2 h, policy says credit', idempotencyKey: key });
    await adjust(4000, 'adjust-key-a');
    expect((await adjust(-4000, 'adjust-key-b')).json().balanceCents).toBe(0);
    expect((await adjust(-4000, 'adjust-key-b')).json().balanceCents).toBe(0); // replay, not a 409
    expect(await t.db.query('SELECT 1 FROM audit_entries')).toHaveLength(2);
    const credit = (await t.wallet(maria)).instruments[0]!;
    const lines = instrumentDetailSchema.parse((await t.req('GET', `/v1/wallet/instruments/${credit.id}`, maria)).json()).lines;
    expect(lines.map((l) => l.label)).toEqual(['Late cancellation credit', 'Late cancellation credit']);
    expect(JSON.stringify(lines)).not.toContain('policy says');
    expect((await t.req('POST', '/v1/staff/adjustments', owner, { instrumentId: 'not-a-uuid', amountCents: 100, reason: 'x x x', idempotencyKey: 'adjust-key-c' })).statusCode).toBe(400);
  });

  it('the scheduled-send job and "send now" can’t double-send a gift', async () => {
    const t = await setup();
    const maria = await t.signIn(...MARIA);
    const o = await t.order(maria, gift({ sendAt: '2026-10-06T18:00:00.000Z' }));
    await t.confirm(maria, (await t.attempt(maria, o.id)).id, 'tok_visa');
    const id = (await t.wallet(maria)).instruments[0]!.id;
    t.clock.t = Date.parse('2026-10-06T18:01:00Z');
    await Promise.all([t.app.jobs.wallet!.deliverGift(id), t.app.jobs.wallet!.deliverGift(id)]);
    expect(t.dev.outbox.filter((m) => m.template === 'NTF-07.gift_received')).toHaveLength(1);
  });
});

describe('gift cards (WALT 01–04, 13, 14)', () => {
  it('pay → text with a code → recipient claims; sender sees delivery, not spending; codes are single-owner', async () => {
    const t = await setup();
    const maria = await t.signIn(...MARIA);
    const o = await t.order(maria, gift());
    await t.confirm(maria, (await t.attempt(maria, o.id)).id, 'tok_visa');
    const sms = t.dev.outbox.find((m) => m.template === 'NTF-07.gift_received')!;
    expect(sms).toMatchObject({ channel: 'sms', to: SARA[1] });
    const code = sms.data.code!;
    expect(sms.data.link).toBe(`https://app.nanobeautystar.com/gift/${code}`);
    expect(await t.db.query('SELECT 1 FROM wallet_instruments WHERE code_hash = $1', [code])).toEqual([]); // only a hash is stored

    expect(giftLookupSchema.parse((await t.req('POST', '/v1/gifts/lookup', undefined, { code })).json())).toMatchObject({
      state: 'valid',
      amountCents: 10000,
      recipientName: 'Sara',
      fromName: 'Client', // the buyer's first name (sign-up is finished before buying, API-14)
      message: 'Happy birthday!',
    });
    const sara = await t.signIn(...SARA);
    expect((await t.req('POST', '/v1/gifts/claim', sara, { code: code.toLowerCase() })).json().state).toBe('claimed');
    expect((await t.wallet(sara)).instruments[0]).toMatchObject({ kind: 'gift_card', role: 'owner', balanceCents: 10000, last4: code.slice(-4) });
    const sent = (await t.wallet(maria)).instruments[0]!;
    expect(sent).toMatchObject({ role: 'sender', balanceCents: null });
    expect(sent.gift).toMatchObject({ delivery: 'sent', recipientName: 'Sara' });
    expect(instrumentDetailSchema.parse((await t.req('GET', `/v1/wallet/instruments/${sent.id}`, maria)).json()).lines).toEqual([]);
    const desk = await t.signIn(...DESK);
    expect((await t.req('POST', '/v1/gifts/claim', desk, { code })).statusCode).toBe(409);
    expect((await t.req('POST', '/v1/gifts/lookup', undefined, { code })).json()).toMatchObject({ state: 'claimed', amountCents: null });
    expect((await t.req('POST', '/v1/gifts/lookup', undefined, { code: 'ZZZZZZZZZZZZ' })).json().state).toBe('notfound');
  });

  it('scheduled send waits for its time; the buyer can move it; web claim works after a code to the recipient', async () => {
    const t = await setup();
    const maria = await t.signIn(...MARIA);
    const o = await t.order(maria, gift({ sendAt: '2026-12-24T17:00:00.000Z' }));
    await t.confirm(maria, (await t.attempt(maria, o.id)).id, 'tok_visa');
    expect(t.dev.outbox.some((m) => m.template === 'NTF-07.gift_received')).toBe(false);
    const id = (await t.wallet(maria)).instruments[0]!.id;
    expect(await dueGiftIds(t.db, t.clock.t)).toEqual([]);
    expect((await t.req('POST', `/v1/wallet/gifts/${id}/send-time`, maria, { sendAt: null })).statusCode).toBe(200); // send now
    const code = t.dev.outbox.find((m) => m.template === 'NTF-07.gift_received')!.data.code!;
    t.clock.t += 31_000;
    const start = (await t.req('POST', '/v1/gifts/claim/start', undefined, { code, phone: SARA[0] })).json();
    expect(start.state).toBe('valid');
    const claimed = (await t.req('POST', '/v1/gifts/claim/confirm', undefined, { code, challengeId: start.challenge.challengeId, otp: t.dev.otpSink.get(SARA[1]) })).json();
    expect(claimed).toMatchObject({ state: 'claimed' });
    // Resend after a claim is refused (the card is someone's now).
    expect((await t.req('POST', `/v1/wallet/gifts/${id}/resend`, maria)).statusCode).toBe(409);
  });
});

describe('counter redemption and adjustments (WALT 07, 10, 15)', () => {
  it('front desk uses a session once per confirm; never more than remains; never their own', async () => {
    const t = await setup();
    const maria = await t.signIn(...MARIA);
    const o = await t.order(maria, PACKAGE);
    await t.confirm(maria, (await t.attempt(maria, o.id)).id, 'tok_visa');
    const pkg = (await t.wallet(maria)).instruments[0]!;
    const desk = await t.signIn(...DESK, 'Front desk');
    // Q-5-2: the visit with that reference names the treatment and professional on the ledger line.
    await t.db.query(
      `INSERT INTO visits (customer_id, external_ref, source, service_name, professional_name, starts_at, status, synced_at, first_seen_at)
       SELECT id, 'NB-20418', 'fresha_sync', 'SQT Bio-Microneedling', 'Anna', $2, 'completed', $2, $2 FROM customers WHERE phone_e164 = $1`,
      [MARIA[1], new Date(t.clock.t).toISOString()],
    );
    const redeem = (sessions: number, key: string, who = desk) => t.req('POST', '/v1/staff/redemptions', who, { instrumentId: pkg.id, sessions, reference: 'NB-20418', idempotencyKey: key });
    expect((await redeem(1, 'redeem-key-1')).json().sessions).toEqual({ total: 4, used: 1, remaining: 3 });
    expect((await t.req('GET', `/v1/wallet/instruments/${pkg.id}`, maria)).json().lines[0]).toMatchObject({ kind: 'redeem', treatment: 'SQT Bio-Microneedling', professional: 'Anna' });
    expect((await redeem(1, 'redeem-key-1')).json().sessions.remaining).toBe(3); // retried confirm
    expect((await redeem(5, 'redeem-key-2')).statusCode).toBe(409);
    expect((await t.req('GET', `/v1/staff/lookup?phone=${MARIA[0]}`, desk)).json().instruments[0].sessions.remaining).toBe(3);
    const history = historyResponseSchema.parse((await t.req('GET', '/v1/wallet/history', maria)).json());
    expect(history.map((h) => h.title)).toEqual(['Used at your visit', 'SQT Bio-Microneedling · 4 sessions']);
    // NG-WP-10: each line says what it is about (WAL-06 icon).
    expect(history.map((h) => h.itemKind)).toEqual(['package', 'package']);
    // Expired packages can't be used.
    t.clock.t += 400 * 24 * 3600_000;
    const desk2 = await t.signIn(...DESK);
    expect((await redeem(1, 'redeem-key-3', desk2)).statusCode).toBe(409);
  });

  it('only the Owner issues credit; balances never go below zero; every change is audited', async () => {
    const t = await setup();
    const maria = await t.signIn(...MARIA);
    const desk = await t.signIn(...DESK, 'Front desk');
    const owner = await t.signIn(...OWNER, 'Owner');
    const [{ id }] = (await t.db.query<{ id: string }>('SELECT id FROM customers WHERE phone_e164 = $1', [MARIA[1]])) as [{ id: string }];
    const issue = (who: string, amountCents: number, key: string) => t.req('POST', '/v1/staff/adjustments', who, { customerId: id, amountCents, reason: 'Late cancellation credit', idempotencyKey: key });
    expect((await issue(desk, 4000, 'adjust-key-1')).statusCode).toBe(403);
    expect((await issue(owner, 4000, 'adjust-key-2')).json()).toMatchObject({ kind: 'credit', balanceCents: 4000 });
    expect((await issue(owner, -5000, 'adjust-key-3')).statusCode).toBe(409);
    expect((await t.wallet(maria)).instruments[0]).toMatchObject({ kind: 'credit', balanceCents: 4000 });
    expect(await t.db.query('SELECT field, old_value, new_value FROM audit_entries')).toEqual([{ field: 'balance', old_value: '0', new_value: '4000' }]);
    // The ledger is append-only.
    await expect(t.db.exec('UPDATE ledger_entries SET amount_cents = 999999')).rejects.toThrow();
  });

  it('balance help gets a reference and changes nothing', async () => {
    const t = await setup();
    const maria = await t.signIn(...MARIA);
    const o = await t.order(maria, PACKAGE);
    await t.confirm(maria, (await t.attempt(maria, o.id)).id, 'tok_visa');
    const id = (await t.wallet(maria)).instruments[0]!.id;
    const ask = () => t.req('POST', '/v1/wallet/help', maria, { instrumentId: id, expected: 'I thought it had 5 left', idempotencyKey: 'help-key-1' });
    const first = (await ask()).json().reference;
    expect(first).toMatch(/^BH-/);
    expect((await ask()).json().reference).toBe(first);
    expect(await t.ledgerCount()).toBe(1);
  });
});

describe('reconciliation (NFR 03, LEG 03)', () => {
  it('purchases, a redemption and a partial refund reconcile; a broken entry is reported', async () => {
    const t = await setup();
    const maria = await t.signIn(...MARIA);
    const o = await t.order(maria, PACKAGE);
    const paid = await t.confirm(maria, (await t.attempt(maria, o.id)).id, 'tok_visa');
    const g = await t.order(maria, gift(), 'order-key-2');
    await t.confirm(maria, (await t.attempt(maria, g.id, 'card', 'attempt-key-2')).id, 'tok_visa');
    const pkg = (await t.wallet(maria)).instruments.find((i) => i.kind === 'package')!;
    // BOOK 14: the package names its treatment, so "Book and use it" opens that booking.
    const [p] = await t.db.query<{ service_id: string | null }>(`SELECT service_id FROM packages WHERE id = 'pkg_sqt_4'`);
    expect(pkg.serviceId).toBe(p!.service_id);
    expect(pkg.serviceId).toBeTruthy();
    const desk = await t.signIn(...DESK, 'Front desk');
    await t.req('POST', '/v1/staff/redemptions', desk, { instrumentId: pkg.id, sessions: 1, idempotencyKey: 'redeem-key-9' });
    const owner = await t.signIn(...OWNER, 'Owner');
    expect((await t.req('POST', `/v1/staff/payments/${paid.id}/refunds`, owner, { amountCents: 30000, reason: 'One session back', idempotencyKey: 'refund-key-9' })).statusCode).toBe(200);
    expect(await reconcile(t.db)).toEqual([]);
    // A hand-made entry that pushes a balance below zero is caught.
    await t.db.query(`INSERT INTO ledger_entries (instrument_id, kind, sessions, label, idempotency_key, created_at) VALUES ($1, 'adjust', -10, 'bad', 'bad-1', now())`, [pkg.id]);
    expect((await reconcile(t.db)).map((d) => d.check)).toEqual(['negative_balance']);
  });
});

describe('NANO-12 QA fixes', () => {
  it('API-14: customer writes wait for sign-up to finish (onboarding_required + nextStep)', async () => {
    const t = await setup();
    t.clock.t += 31_000;
    const { challengeId } = (await t.req('POST', '/v1/auth/otp/start', undefined, { phone: SARA[0] })).json();
    const token = otpVerifyResponseSchema.parse((await t.req('POST', '/v1/auth/otp/verify', undefined, { challengeId, code: t.dev.otpSink.get(SARA[1])! })).json()).accessToken;
    const early = () => t.req('POST', '/v1/orders', token, { ...PACKAGE, idempotencyKey: 'early-order' });
    const refused = await early();
    expect(refused.statusCode).toBe(403);
    expect(refused.json().error).toMatchObject({ code: 'onboarding_required', nextStep: 'consents' });
    expect((await t.req('POST', '/v1/gifts/claim', token, { code: 'ABCDEFGHJKLM' })).json().error.code).toBe('onboarding_required');
    await t.req('POST', '/v1/me/consents', token, { terms: true, transactional: true, marketing: false });
    expect((await early()).json().error).toMatchObject({ code: 'onboarding_required', nextStep: 'profile' });
    await t.app.inject({ method: 'PUT', url: '/v1/me/profile', payload: { firstName: 'Sara', lastName: 'Kim', email: null }, headers: { authorization: `Bearer ${token}` } });
    expect((await early()).statusCode).toBe(200);
  });

  it('API-12: the same key for a different order is a mismatch, not the first order', async () => {
    const t = await setup();
    const maria = await t.signIn(...MARIA);
    await t.order(maria, PACKAGE, 'order-key-x');
    const other = await t.req('POST', '/v1/orders', maria, { kind: 'package', packageId: 'pkg_rf_3', idempotencyKey: 'order-key-x' });
    expect(other.statusCode).toBe(409);
    expect(other.json().error.code).toBe('idempotency_mismatch');
    expect((await t.req('POST', '/v1/orders', maria, { ...gift(), idempotencyKey: 'order-key-x' })).json().error.code).toBe('idempotency_mismatch');
  });

  it('WP-18 / WP-21: wallet buttons follow the platform; the receipt carries the order reference', async () => {
    const t = await setup({ card: true, applePay: true, googlePay: true, klarna: false, affirm: false });
    const maria = await t.signIn(...MARIA);
    const o = await t.order(maria, PACKAGE);
    const on = async (q: string) => methodsResponseSchema.parse((await t.req('GET', `/v1/orders/${o.id}/methods${q}`, maria)).json()).methods.map((m) => m.method);
    expect(await on('?platform=ios')).toEqual(['apple_pay', 'card']);
    expect(await on('?platform=android')).toEqual(['google_pay', 'card']);
    expect(await on('')).toEqual(['apple_pay', 'google_pay', 'card']);
    await t.confirm(maria, (await t.attempt(maria, o.id)).id, 'tok_visa');
    const receipt = receiptSchema.parse((await t.req('GET', `/v1/receipts/${o.id}`, maria)).json());
    expect(receipt.orderReference).toBe(o.reference);
  });

  it('API-7 / API-18: package totals add up after a refund; redemption names the treatment', async () => {
    const t = await setup();
    const maria = await t.signIn(...MARIA);
    const o = await t.order(maria, PACKAGE);
    const paid = await t.confirm(maria, (await t.attempt(maria, o.id)).id, 'tok_visa');
    const pkg = (await t.wallet(maria)).instruments[0]!;
    const desk = await t.signIn(...DESK, 'Front desk');
    const redeemed = (await t.req('POST', '/v1/staff/redemptions', desk, { instrumentId: pkg.id, sessions: 1, idempotencyKey: 'redeem-key-api7' })).json();
    expect(redeemed.serviceId).toBeTruthy();
    expect(redeemed.serviceId).toBe(pkg.serviceId);
    const owner = await t.signIn(...OWNER, 'Owner');
    await t.req('POST', `/v1/staff/payments/${paid.id}/refunds`, owner, { amountCents: 30000, reason: 'One session back', idempotencyKey: 'refund-key-api7' });
    expect((await t.wallet(maria)).instruments[0]!.sessions).toEqual({ total: 3, used: 1, remaining: 2 });
    // WP-24: the deletion preview names the package once, with what's left.
    const preview = (await t.req('GET', '/v1/me/deletion/preview', maria)).json();
    expect(preview.balances).toEqual([{ label: 'SQT Bio-Microneedling (2 sessions)', amountCAD: 0 }]);
  });

  it('ST-23: whoever may redeem may look value up', async () => {
    const t = await setup();
    const desk = await t.signIn(...DESK, 'Front desk');
    await t.db.query(`DELETE FROM role_permissions WHERE role = 'Front desk' AND permission = 'value.lookup'`);
    try {
      expect((await t.req('GET', `/v1/staff/lookup?phone=${MARIA[0]}`, desk)).statusCode).toBe(200);
    } finally {
      await t.db.query(`INSERT INTO role_permissions (role, permission) VALUES ('Front desk', 'value.lookup') ON CONFLICT DO NOTHING`);
    }
  });

  it('API-1 / API-13: an unknown customer or instrument is a 404, never a 500 or 409', async () => {
    const t = await setup();
    const owner = await t.signIn(...OWNER, 'Owner');
    const ghost = '00000000-0000-4000-8000-000000000000';
    const issue = await t.req('POST', '/v1/staff/adjustments', owner, { customerId: ghost, amountCents: 1000, reason: 'Goodwill credit', idempotencyKey: 'adjust-ghost-1' });
    expect(issue.statusCode).toBe(404);
    expect(issue.json().error.code).toBe('not_found');
    expect((await t.req('POST', '/v1/staff/adjustments', owner, { instrumentId: ghost, amountCents: 1000, reason: 'Goodwill credit', idempotencyKey: 'adjust-ghost-2' })).statusCode).toBe(404);
  });

  it('WP-4 / API-2 / API-3 / API-4: send-now gifts get no "scheduled" notice; a voided gift stays visible and refuses changes', async () => {
    const t = await setup();
    const maria = await t.signIn(...MARIA);
    const o = await t.order(maria, gift());
    await t.confirm(maria, (await t.attempt(maria, o.id)).id, 'tok_visa');
    expect(await t.db.query(`SELECT 1 FROM notifications WHERE template = 'gift_scheduled'`)).toHaveLength(0);
    const later = await t.order(maria, gift({ sendAt: '2027-06-24T16:00:00.000Z' }), 'order-key-later');
    // R4-PAY-6: a scheduled gift's PAY-01 caption names its day (summer instant, D-QA-13).
    expect(later.detail).toBe('For Sara · sends Thu 24 Jun, by text');
    await t.confirm(maria, (await t.attempt(maria, later.id, 'card', 'attempt-key-later')).id, 'tok_visa');
    const [scheduled] = await t.db.query<{ data: { when: string } }>(`SELECT data FROM notifications WHERE template = 'gift_scheduled'`);
    // WP-28 house style, clinic time; summer instant so the result does not depend on BC tz data (D-QA-13). Q-3b-4: with the zone, like the app.
    expect(scheduled!.data.when).toBe('Thu 24 Jun, 9:00 am PT');
    // NG-WP-10: a gift purchase is a gift-card line in WAL-06.
    const giftLines = historyResponseSchema.parse((await t.req('GET', '/v1/wallet/history', maria)).json()).filter((h) => h.id.startsWith('order:'));
    expect(giftLines.length).toBeGreaterThan(0);
    expect(giftLines.every((h) => h.itemKind === 'gift_card')).toBe(true);

    const id = (await t.wallet(maria)).instruments.find((i) => i.gift?.delivery === 'sent')!.id;
    const owner = await t.signIn(...OWNER, 'Owner');
    expect((await t.req('POST', `/v1/staff/gifts/${id}/void`, owner, { idempotencyKey: 'void-key-qa1', reason: 'Bought by mistake' })).statusCode).toBe(200);
    expect((await t.wallet(maria)).instruments.find((i) => i.id === id)).toMatchObject({ status: 'voided', role: 'sender' });
    const resend = await t.req('POST', `/v1/wallet/gifts/${id}/resend`, maria);
    expect(resend.statusCode).toBe(409);
    expect(resend.json().error.message).toBe('This gift was cancelled.');
    expect((await t.req('POST', `/v1/wallet/gifts/${id}/send-time`, maria, { sendAt: null })).json().error.message).toBe('This gift was cancelled.');
    expect((await t.req('POST', '/v1/staff/adjustments', owner, { instrumentId: id, amountCents: 500, reason: 'Goodwill top-up', idempotencyKey: 'adjust-voided-1' })).statusCode).toBe(409);
  });

  it('API-5: an unclaimed gift can be used at the desk by its code; never by its own buyer', async () => {
    const t = await setup();
    const maria = await t.signIn(...MARIA);
    const o = await t.order(maria, gift());
    await t.confirm(maria, (await t.attempt(maria, o.id)).id, 'tok_visa');
    const code = t.dev.outbox.find((m) => m.template === 'NTF-07.gift_received')!.data.code!;
    const desk = await t.signIn(...DESK, 'Front desk');
    const looked = lookupResponseSchema.parse((await t.req('GET', `/v1/staff/lookup?code=${code}`, desk)).json());
    const found = looked.instruments[0]!;
    expect(found).toMatchObject({ kind: 'gift_card', balanceCents: 10000 });
    // NG-API-5: staff never get the buyer's order id or the gift message.
    expect(found.gift).toMatchObject({ orderId: null, message: null });
    // NG-ST-15: an unclaimed gift found by its code shows who bought it.
    expect(looked.customer).toMatchObject({ relation: 'buyer', phone: expect.stringMatching(/^\(\d{3}\) \d{3}-\d{2}23$/), phoneE164: expect.stringMatching(/23$/) });
    // NG-API-1 (D-N12-A1): the id alone (listable in the staff gift list) is not enough; the code must match.
    const use = (body: object, key: string) => t.req('POST', '/v1/staff/redemptions', desk, { instrumentId: found.id, amountCents: 2500, idempotencyKey: key, ...body });
    const noCode = await use({}, 'redeem-unclaimed-0');
    expect(noCode.statusCode).toBe(403);
    expect(noCode.json().error.message).toBe('Enter the gift card code to use an unclaimed card.');
    const wrong = await use({ code: 'ZZZZZZZZZZZZ' }, 'redeem-unclaimed-w');
    expect(wrong.statusCode).toBe(409);
    expect(wrong.json().error.message).toBe('That code doesn’t match this gift card.');
    const used = await use({ code: code.toLowerCase() }, 'redeem-unclaimed-1');
    expect(used.json()).toMatchObject({ balanceCents: 7500, gift: { orderId: null, message: null } });
    expect(await t.db.query(`SELECT amount_cents FROM ledger_entries WHERE kind = 'redeem'`)).toEqual([{ amount_cents: -2500 }]);
    // NG-WP-12: the buyer never sees the spend, claimed or not; they see the value they bought.
    const sent = (await t.wallet(maria)).instruments.find((i) => i.id === found.id)!;
    expect(sent).toMatchObject({ role: 'sender', balanceCents: null, gift: { amountCents: 10000, orderId: o.id } });
    // The recipient can still claim what's left.
    const sara = await t.signIn(...SARA);
    expect((await t.req('POST', '/v1/gifts/claim', sara, { code })).json().state).toBe('claimed');
    expect((await t.wallet(sara)).instruments[0]).toMatchObject({ balanceCents: 7500 });
    // NG-ST-15: once claimed, the code finds the holder.
    expect((await t.req('GET', `/v1/staff/lookup?code=${code}`, desk)).json().customer).toMatchObject({ relation: 'holder', phone: expect.stringMatching(/^\(\d{3}\) \d{3}-\d{2}57$/), phoneE164: expect.stringMatching(/57$/) });
    // A buyer who is also staff can't use their own unclaimed gift.
    await t.db.query(`INSERT INTO staff_roles (customer_id, role) SELECT id, 'Front desk' FROM customers WHERE phone_e164 = $1`, [MARIA[1]]);
    const o2 = await t.order(maria, gift(), 'order-key-own');
    await t.confirm(maria, (await t.attempt(maria, o2.id, 'card', 'attempt-key-own')).id, 'tok_visa');
    const own = (await t.wallet(maria)).instruments.find((i) => i.role === 'sender' && i.id !== found.id)!;
    expect((await t.req('POST', '/v1/staff/redemptions', maria, { instrumentId: own.id, amountCents: 100, idempotencyKey: 'redeem-own-1' })).statusCode).toBe(403);
  });
});

describe('NANO-13 QA round 3', () => {
  it('NG-API-8: staff can never redeem an unclaimed gift sent to their own number', async () => {
    const t = await setup();
    const maria = await t.signIn(...MARIA);
    const o = await t.order(maria, gift({ recipientName: 'Desk', recipientPhone: DESK[0] }));
    await t.confirm(maria, (await t.attempt(maria, o.id)).id, 'tok_visa');
    const code = t.dev.outbox.find((m) => m.template === 'NTF-07.gift_received')!.data.code!;
    const desk = await t.signIn(...DESK, 'Front desk');
    const id = (await t.wallet(maria)).instruments[0]!.id;
    const own = await t.req('POST', '/v1/staff/redemptions', desk, { instrumentId: id, amountCents: 1000, code, idempotencyKey: 'redeem-self-1' });
    expect(own.statusCode).toBe(403);
    expect(own.json().error.message).toBe('Another staff member must redeem your own value.');
    const owner = await t.signIn(...OWNER, 'Owner');
    expect((await t.req('POST', '/v1/staff/redemptions', owner, { instrumentId: id, amountCents: 1000, code, idempotencyKey: 'redeem-other-1' })).statusCode).toBe(200);
  });

  it('NG-WP-5: the recipient’s text says who sent it and how much', async () => {
    const t = await setup();
    const maria = await t.signIn(...MARIA);
    await t.db.query(`UPDATE customers SET first_name = 'Leila' WHERE phone_e164 = $1`, [MARIA[1]]);
    const o = await t.order(maria, gift());
    await t.confirm(maria, (await t.attempt(maria, o.id)).id, 'tok_visa');
    const sms = t.dev.outbox.find((m) => m.template === 'NTF-07.gift_received')!;
    expect(sms.data.text).toBe(`Nano Beauty: Leila sent you a $100 gift card. Open it: https://app.nanobeautystar.com/gift/${sms.data.code}`);
    expect(sms.data).toMatchObject({ sender: 'Leila', amount: '$100', recipient: 'Sara', subject: 'Leila sent you a Nano Beauty gift card', cta: 'Open your gift' });
  });

  it('NG-WP-9: the recipient’s history shows their card, never the buyer’s purchase line', async () => {
    const t = await setup();
    const leila = await t.signIn(...MARIA);
    await t.db.query(`UPDATE customers SET first_name = 'Leila' WHERE phone_e164 = $1`, [MARIA[1]]);
    const o = await t.order(leila, gift());
    await t.confirm(leila, (await t.attempt(leila, o.id)).id, 'tok_visa');
    const code = t.dev.outbox.find((m) => m.template === 'NTF-07.gift_received')!.data.code!;
    const sara = await t.signIn(...SARA);
    await t.req('POST', '/v1/gifts/claim', sara, { code });
    const id = (await t.wallet(sara)).instruments[0]!.id;
    const lines = instrumentDetailSchema.parse((await t.req('GET', `/v1/wallet/instruments/${id}`, sara)).json()).lines;
    expect(lines.some((l) => l.kind === 'purchase' || l.reference?.startsWith('NB-O'))).toBe(false);
    expect(lines).toEqual([expect.objectContaining({ kind: 'issue', label: 'Gift from Leila', amountCents: 10000, reference: null })]);
    // The buyer's view is unchanged: delivery, not spending.
    expect(instrumentDetailSchema.parse((await t.req('GET', `/v1/wallet/instruments/${id}`, leila)).json()).lines).toEqual([]);
  });

  it('NG-WP-2: a voided gift reads "cancelled" to the buyer unless money went back, and the buyer is told', async () => {
    const t = await setup();
    const maria = await t.signIn(...MARIA);
    const a = await t.order(maria, gift());
    await t.confirm(maria, (await t.attempt(maria, a.id)).id, 'tok_visa');
    const b = await t.order(maria, gift(), 'order-key-b');
    await t.confirm(maria, (await t.attempt(maria, b.id, 'card', 'attempt-key-b')).id, 'tok_visa');
    const [ga, gb] = (await t.wallet(maria)).instruments;
    const owner = await t.signIn(...OWNER, 'Owner');
    expect((await t.req('POST', `/v1/staff/gifts/${ga!.id}/void`, owner, { idempotencyKey: 'void-key-a1', reason: 'Bought by mistake' })).statusCode).toBe(200);
    expect((await t.req('POST', `/v1/staff/gifts/${gb!.id}/void`, owner, { idempotencyKey: 'void-key-b1', reason: 'Refund asked', refund: true })).statusCode).toBe(200);
    const w = await t.wallet(maria);
    expect(w.instruments.find((i) => i.id === ga!.id)!.gift!.outcome).toBe('cancelled');
    expect(w.instruments.find((i) => i.id === gb!.id)!.gift!.outcome).toBe('refunded');
    const told = await t.db.query<{ data: Record<string, string> }>(`SELECT data FROM notifications WHERE template = 'gift_voided' AND customer_id = (SELECT id FROM customers WHERE phone_e164 = $1) ORDER BY id`, [MARIA[1]]);
    expect(told.map((n) => [n.data.instrumentId, n.data.refunded])).toEqual([
      [ga!.id, ''],
      [gb!.id, '1'],
    ]);
  });
});

describe('NF-100: DEV_HOLD_REFUNDS', () => {
  const refundOf = async (hold: boolean) => {
    const { provider } = createDevPayments(undefined, hold);
    const { providerRef } = await provider.createIntent({ idempotencyKey: 'k', amountCents: 5000, method: 'card', context: 'package' });
    await provider.confirm(providerRef, 'tok_visa');
    return { provider, refund: await provider.refund({ providerRef, amountCents: 5000, idempotencyKey: 'r1' }) };
  };
  it('on: a valid refund stays pending until the test page settles it', async () => {
    const { provider, refund } = await refundOf(true);
    expect(refund.status).toBe('pending');
    provider.dev!.settleRefund(refund.refundRef, 'r1', 'succeeded');
    expect(await provider.getRefundStatus(refund.refundRef)).toBe('succeeded');
  });
  it('off (default): the refund succeeds at once', async () => {
    expect((await refundOf(false)).refund.status).toBe('succeeded');
  });
});
