import { PREPAY_DEFAULTS, attemptSchema, methodsResponseSchema, orderSchema, otpVerifyResponseSchema, type Prepay, type Settings } from '@nano/contracts';
import Stripe from 'stripe';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from '../app';
import { loadConfig } from '../config';
import { openDb } from '../db';
import { createDevIntegrations } from '../integrations';
import { migrate } from '../migrate';
import { depositMethods, hasRealPaymentMethod } from '../prepay';
import { onboard } from '../testOnboard';
import { createStripePayments, FINANCING_RANGES_CENTS, mapStatus, selectPayments, type StripeClient } from './stripe';

// NANO-16 phase 7 (D-QA-46). Mocked Stripe client only: no network, no real keys. Fake values are short on purpose.
const WEBHOOK_SECRET = 'whsec_test_fake';
const PUBLISHABLE = 'pk_test_fake';
/** The real SDK's webhook helpers (pure crypto, no network) so signatures are built and checked exactly like Stripe. */
const realWebhooks = new Stripe('sk_test_fake').webhooks;

type Intent = Stripe.PaymentIntent;
const intent = (fields: Partial<Record<keyof Intent, unknown>>) => ({ object: 'payment_intent', last_payment_error: null, payment_method: null, next_action: null, ...fields }) as unknown as Intent;

function mockStripe() {
  const intents = new Map<string, Intent>();
  const refunds = new Map<string, Stripe.Refund>();
  let n = 0;
  const client = {
    paymentIntents: {
      create: vi.fn<StripeClient['paymentIntents']['create']>(async (params) => {
        const id = `pi_${++n}`;
        const bnpl = params.confirm === true;
        const pi = intent({
          id,
          amount: params.amount,
          currency: params.currency,
          client_secret: `${id}_secret_fake`,
          status: bnpl ? 'requires_action' : 'requires_payment_method',
          next_action: bnpl ? { type: 'redirect_to_url', redirect_to_url: { url: `https://hooks.stripe.example/redirect/${id}`, return_url: params.return_url } } : null,
        });
        intents.set(id, pi);
        return pi;
      }),
      retrieve: vi.fn(async (id: string) => intents.get(id)!),
      cancel: vi.fn(async (id: string) => {
        const pi = intents.get(id)!;
        if (pi.status === 'succeeded') throw new Error('You cannot cancel this PaymentIntent because it has a status of succeeded.');
        Object.assign(pi, { status: 'canceled' });
        return pi;
      }),
    },
    refunds: {
      create: vi.fn<StripeClient['refunds']['create']>(async (params) => {
        const r = { id: `re_${++n}`, object: 'refund', amount: params.amount, status: 'succeeded' } as unknown as Stripe.Refund;
        refunds.set(r.id, r);
        return r;
      }),
      retrieve: vi.fn(async (id: string) => refunds.get(id)!),
    },
    webhooks: realWebhooks,
  } satisfies StripeClient;
  /** What the device's Stripe SDK would do: the customer paid with a Visa ending 4242. */
  const devicePays = (id: string) => Object.assign(intents.get(id)!, { status: 'succeeded', payment_method: { id: 'pm_1', card: { brand: 'visa', last4: '4242' } } });
  return { client, intents, refunds, devicePays };
}

const provider = (m = mockStripe()) => ({ m, pay: createStripePayments({ client: m.client, webhookSecret: WEBHOOK_SECRET, publishableKey: PUBLISHABLE, appScheme: 'nanobeauty-dev' }) });

const signed = (payload: string, secret = WEBHOOK_SECRET) => realWebhooks.generateTestHeaderString({ payload, secret });
const piEvent = (eventId: string, piId: string, type = 'payment_intent.succeeded') => JSON.stringify({ id: eventId, object: 'event', type, data: { object: { id: piId, object: 'payment_intent' } } });

describe('selection (D-QA-46): Stripe only with keys', () => {
  const fallback = createDevIntegrations().integrations.payments;
  it('keeps the dev provider (live false) without STRIPE_SECRET_KEY', () => {
    const make = vi.fn();
    const chosen = selectPayments({ APP_ENV: 'development' }, fallback, make);
    expect(chosen).toBe(fallback);
    expect(chosen.live).not.toBe(true);
    expect(chosen.publishableKey).toBeUndefined();
    expect(make).not.toHaveBeenCalled();
  });
  it('selects the Stripe adapter (live true) when the keys are set', () => {
    const m = mockStripe();
    const make = vi.fn(() => m.client);
    const chosen = selectPayments({ APP_ENV: 'staging', STRIPE_SECRET_KEY: 'sk_test_fake', STRIPE_PUBLISHABLE_KEY: PUBLISHABLE, STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET }, fallback, make);
    expect(make).toHaveBeenCalledWith('sk_test_fake');
    expect(chosen.live).toBe(true);
    expect(chosen.publishableKey).toBe(PUBLISHABLE);
  });
  it('config: all three keys together, same mode, no live keys outside production; errors never echo values', () => {
    expect(() => loadConfig({ STRIPE_SECRET_KEY: 'sk_test_fake' })).toThrow(/STRIPE_PUBLISHABLE_KEY.*STRIPE_WEBHOOK_SECRET/s);
    expect(() => loadConfig({ STRIPE_SECRET_KEY: 'sk_test_fake', STRIPE_PUBLISHABLE_KEY: 'pk_live_fake', STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET })).toThrow(/same Stripe mode/);
    expect(() => loadConfig({ STRIPE_SECRET_KEY: 'sk_live_fake', STRIPE_PUBLISHABLE_KEY: 'pk_live_fake', STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET })).toThrow(/refused outside APP_ENV=production/);
    try {
      loadConfig({ STRIPE_SECRET_KEY: 'sk_test_fake' });
    } catch (err) {
      expect(String(err)).not.toContain('sk_test_fake');
    }
    expect(loadConfig({ STRIPE_SECRET_KEY: 'sk_test_fake', STRIPE_PUBLISHABLE_KEY: PUBLISHABLE, STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET }).STRIPE_SECRET_KEY).toBe('sk_test_fake');
    // `.env.example` ships the three keys empty: that is "not set", and the dev provider stays.
    const empty = loadConfig({ STRIPE_SECRET_KEY: '', STRIPE_PUBLISHABLE_KEY: '', STRIPE_WEBHOOK_SECRET: '' });
    expect(empty.STRIPE_SECRET_KEY).toBeUndefined();
    expect(selectPayments(empty, fallback)).toBe(fallback);
  });
});

describe('createIntent per method', () => {
  it('card / Apple Pay / Google Pay: one card intent in CAD cents, metadata and idempotency key; client secret for the device', async () => {
    const { m, pay } = provider();
    for (const method of ['card', 'apple_pay', 'google_pay'] as const) {
      const out = await pay.createIntent({ idempotencyKey: `order-1:key-${method}`, amountCents: 5000, context: 'deposit', method, orderId: 'order-1', attemptId: `att-${method}` });
      expect(out).toMatchObject({ status: 'requires_action', redirectUrl: null, clientSecret: expect.stringMatching(/_secret_/) });
      const [params, options] = m.client.paymentIntents.create.mock.calls.at(-1)!;
      expect(params).toEqual({ amount: 5000, currency: 'cad', allowed_payment_method_types: ['card'], metadata: { context: 'deposit', method, orderId: 'order-1', attemptId: `att-${method}` } });
      expect(options).toEqual({ idempotencyKey: `order-1:key-${method}` });
    }
  });
  it('Klarna / Affirm: confirmed here, return_url back to /pay/status, billing country CA (+ email), hosted page URL', async () => {
    const { m, pay } = provider();
    for (const method of ['klarna', 'affirm'] as const) {
      const out = await pay.createIntent({ idempotencyKey: `k-${method}`, amountCents: 25000, context: 'package', method, orderId: 'o-9', attemptId: 'a-9', customerEmail: method === 'klarna' ? 'maria@example.com' : null });
      expect(out.status).toBe('requires_action');
      expect(out.redirectUrl).toMatch(/^https:\/\//);
      expect(out.clientSecret).toBeNull();
      const [params, options] = m.client.paymentIntents.create.mock.calls.at(-1)!;
      expect(params).toMatchObject({
        amount: 25000,
        currency: 'cad',
        allowed_payment_method_types: [method],
        confirm: true,
        return_url: 'nanobeauty-dev://pay/status?attempt=a-9&order=o-9',
        payment_method_data: { type: method, billing_details: { address: { country: 'CA' }, ...(method === 'klarna' ? { email: 'maria@example.com' } : {}) } },
      });
      if (method === 'affirm') expect(params.payment_method_data?.billing_details).not.toHaveProperty('email');
      expect(options).toEqual({ idempotencyKey: `k-${method}` });
    }
  });
});

describe('status mapping', () => {
  it.each([
    ['succeeded', null, { status: 'succeeded' }],
    ['processing', null, { status: 'processing' }],
    ['requires_action', null, { status: 'requires_action' }],
    ['requires_confirmation', null, { status: 'requires_action' }],
    ['canceled', null, { status: 'cancelled', failureReason: 'cancelled' }],
    // Never tried yet (sheet not used): still waiting for the customer, not a decline.
    ['requires_payment_method', null, { status: 'requires_action' }],
    ['requires_payment_method', { type: 'card_error', code: 'card_declined', decline_code: 'generic_decline' }, { status: 'declined', failureReason: 'declined' }],
    ['requires_payment_method', { type: 'card_error', code: 'card_declined', decline_code: 'insufficient_funds' }, { status: 'declined', failureReason: 'insufficient_funds' }],
    ['requires_payment_method', { type: 'card_error', code: 'expired_card' }, { status: 'declined', failureReason: 'expired_card' }],
    ['requires_payment_method', { type: 'api_error' }, { status: 'declined', failureReason: 'provider_error' }],
  ] as const)('%s (%j) → %j', (status, error, expected) => {
    expect(mapStatus(intent({ status, last_payment_error: error }))).toEqual(expected);
  });
  it('getStatus reads the card brand and last four from the expanded payment method', async () => {
    const { m, pay } = provider();
    const { providerRef } = await pay.createIntent({ idempotencyKey: 'k', amountCents: 5000, context: 'gift', method: 'card' });
    m.devicePays(providerRef);
    expect(await pay.getStatus(providerRef)).toEqual({ status: 'succeeded', card: { brand: 'Visa', last4: '4242' } });
    expect(m.client.paymentIntents.retrieve).toHaveBeenLastCalledWith(providerRef, { expand: ['payment_method'] });
    // confirm() never trusts the device: it only reads back what Stripe says.
    expect((await pay.confirm(providerRef, 'ignored')).status).toBe('succeeded');
  });
  it('cancel of a finished intent is swallowed; the status read after it is the answer', async () => {
    const { m, pay } = provider();
    const { providerRef } = await pay.createIntent({ idempotencyKey: 'k2', amountCents: 5000, context: 'gift', method: 'card' });
    m.devicePays(providerRef);
    await expect(pay.cancel(providerRef)).resolves.toBeUndefined();
    expect((await pay.getStatus(providerRef)).status).toBe('succeeded');
  });
});

describe('webhook parsing', () => {
  it('verifies the Stripe-Signature over the raw body; maps payment intents and refunds; refuses anything else', () => {
    const { pay } = provider();
    const body = piEvent('evt_a', 'pi_7');
    expect(pay.parseWebhook(body, signed(body))).toEqual({ eventId: 'evt_a', providerRef: 'pi_7', type: 'payment.updated' });
    const refund = JSON.stringify({ id: 'evt_r', object: 'event', type: 'refund.updated', data: { object: { id: 're_3', object: 'refund' } } });
    expect(pay.parseWebhook(refund, signed(refund))).toEqual({ eventId: 'evt_r', providerRef: 're_3', type: 'refund.updated' });
    expect(pay.parseWebhook(body, signed(body, 'whsec_other_fake'))).toBeNull();
    expect(pay.parseWebhook(`${body} `, signed(body))).toBeNull(); // one byte changed
    expect(pay.parseWebhook(body, undefined)).toBeNull();
  });
});

describe('refunds', () => {
  it('refunds.create with the payment intent, amount and idempotency key; statuses mapped', async () => {
    const { m, pay } = provider();
    const out = await pay.refund({ providerRef: 'pi_9', amountCents: 2500, idempotencyKey: 'refund-key-1' });
    expect(m.client.refunds.create).toHaveBeenCalledWith({ payment_intent: 'pi_9', amount: 2500 }, { idempotencyKey: 'refund-key-1' });
    expect(out).toEqual({ refundRef: expect.stringMatching(/^re_/), status: 'succeeded' });
    for (const [stripeStatus, ours] of [['pending', 'pending'], ['requires_action', 'pending'], ['failed', 'failed'], ['canceled', 'failed'], ['succeeded', 'succeeded']] as const) {
      Object.assign(m.refunds.get(out.refundRef)!, { status: stripeStatus });
      expect(await pay.getRefundStatus(out.refundRef)).toBe(ours);
    }
  });
});

describe('financing (D-QA-52)', () => {
  it('Affirm from $50 CAD: $49.99 no, $50 yes; ranges come from the constants', () => {
    const { pay } = provider();
    expect(pay.financingOffered('affirm', 4999)).toBe(false);
    expect(pay.financingOffered('affirm', 5000)).toBe(true);
    expect(pay.financingOffered('affirm', FINANCING_RANGES_CENTS.affirm.max + 1)).toBe(false);
    expect(pay.financingMinimumCents?.('affirm')).toBe(5000);
    expect(pay.financingOffered('klarna', FINANCING_RANGES_CENTS.klarna.min - 1)).toBe(false);
  });
});

describe('deposit methods with a live provider (production)', () => {
  const prepay: Prepay = {
    ...PREPAY_DEFAULTS,
    enabled: true,
    amountCAD: 50,
    methods: { card: true, wallets: true, klarna: true, affirm: false },
    etransfer: { enabled: false, email: null, gate: 'confirm', expireDays: 3 },
    remindUnbookedDays: 2,
  };
  const paymentMethods: Settings['paymentMethods'] = { card: true, applePay: true, googlePay: true, klarna: true, affirm: true };
  it('offers card and wallets, never Klarna / Affirm for a deposit (D-QA-68); e-Transfer not needed to turn prepay on', () => {
    const { pay } = provider();
    expect(depositMethods({ paymentMethods, prepay }, { methods: pay.capabilities(), live: pay.live === true }, 'production')).toEqual(['card', 'apple_pay', 'google_pay']);
    expect(hasRealPaymentMethod(prepay, { live: pay.live === true })).toBe(true);
    // The dev provider in production offers nothing and can't turn prepay on.
    const dev = createDevIntegrations().integrations.payments;
    expect(depositMethods({ paymentMethods, prepay }, { methods: dev.capabilities(), live: dev.live === true }, 'production')).toEqual([]);
    expect(hasRealPaymentMethod(prepay, { live: dev.live === true })).toBe(false);
  });
});

// ---------- Through the API: attempt, webhook signature, replay ----------

let close: (() => Promise<unknown>) | undefined;
afterEach(async () => {
  await close?.();
  close = undefined;
});

async function setup() {
  const db = await openDb(process.env.TEST_DATABASE_URL);
  await migrate(db);
  await db.exec(
    'TRUNCATE balance_help_cases, ledger_entries, wallet_instruments, refunds, provider_events, payment_attempts, orders, privacy_requests, customer_preferences, notifications, visit_requests, booking_handoffs, visits, audit_entries, staff_roles, consents, used_refresh_tokens, sessions, auth_locks, otp_challenges, support_questions, promo_redemptions, legacy_match_cases, customers CASCADE;',
  );
  await db.query(`UPDATE app_settings SET settings = jsonb_set(settings, '{paymentMethods}', $1::jsonb) WHERE id = 1`, [JSON.stringify({ card: true, applePay: true, googlePay: true, klarna: true, affirm: true })]);
  await db.exec(`UPDATE packages SET status = 'live' WHERE id = 'pkg_sqt_4';`);
  const clock = { t: Date.parse('2026-12-11T17:00:00Z') };
  const dev = createDevIntegrations({ now: () => clock.t });
  const { m, pay } = provider();
  dev.integrations.payments = pay;
  const app = buildApp({ config: { NODE_ENV: 'test', LOG_LEVEL: 'silent' }, db, integrations: dev.integrations, auth: { now: () => clock.t, devOtpSink: dev.otpSink } });
  close = () => app.close();
  const req = (method: 'GET' | 'POST', url: string, token?: string, payload?: object) =>
    app.inject({ method, url, ...(payload ? { payload } : {}), headers: token ? { authorization: `Bearer ${token}` } : {} });
  clock.t += 31_000;
  const { challengeId } = (await req('POST', '/v1/auth/otp/start', undefined, { phone: '6045550123' })).json();
  const token = otpVerifyResponseSchema.parse((await req('POST', '/v1/auth/otp/verify', undefined, { challengeId, code: dev.otpSink.get('+16045550123')! })).json()).accessToken;
  await onboard(db, '+16045550123');
  const webhook = (payload: string, signature: string) =>
    app.inject({ method: 'POST', url: '/v1/payments/webhook', payload, headers: { 'content-type': 'application/json; charset=utf-8', 'stripe-signature': signature } });
  const count = async (sql: string) => Number((await db.query<{ n: string }>(sql))[0]!.n);
  return { db, m, req, token, webhook, count };
}

describe('Stripe through the API (mocked client)', () => {
  it('card attempt returns the client secret once; a signed webhook settles it once; replay ignored; bad signature 400 and nothing processed', async () => {
    const t = await setup();
    const o = orderSchema.parse((await t.req('POST', '/v1/orders', t.token, { kind: 'package', packageId: 'pkg_sqt_4', idempotencyKey: 'order-key-1' })).json());
    const methods = methodsResponseSchema.parse((await t.req('GET', `/v1/orders/${o.id}/methods`, t.token)).json());
    expect(methods.stripePublishableKey).toBe(PUBLISHABLE);

    const created = attemptSchema.parse((await t.req('POST', `/v1/orders/${o.id}/attempts`, t.token, { method: 'card', idempotencyKey: 'attempt-key-1' })).json());
    expect(created).toMatchObject({ status: 'requires_action', clientSecret: 'pi_1_secret_fake' });
    const [params, options] = t.m.client.paymentIntents.create.mock.calls[0]!;
    expect(params).toMatchObject({ amount: o.amountCents, currency: 'cad', metadata: { orderId: o.id, attemptId: created.id, context: 'package', method: 'card' } });
    expect(options).toEqual({ idempotencyKey: `${o.id}:attempt-key-1` });
    // Polls never carry the secret.
    expect((await t.req('GET', `/v1/payments/attempts/${created.id}`, t.token)).json()).not.toHaveProperty('clientSecret');

    // A forged delivery (wrong secret) is refused and leaves no trace.
    t.m.devicePays('pi_1');
    const forged = piEvent('evt_forged', 'pi_1');
    const retrievesBefore = t.m.client.paymentIntents.retrieve.mock.calls.length;
    expect((await t.webhook(forged, signed(forged, 'whsec_other_fake'))).statusCode).toBe(400);
    expect((await t.webhook(forged, 'garbage')).statusCode).toBe(400);
    expect(await t.count(`SELECT count(*)::text AS n FROM provider_events`)).toBe(0);
    expect(t.m.client.paymentIntents.retrieve.mock.calls.length).toBe(retrievesBefore);
    expect(await t.count(`SELECT count(*)::text AS n FROM orders WHERE status = 'paid'`)).toBe(0);

    const body = piEvent('evt_1', 'pi_1');
    expect((await t.webhook(body, signed(body))).json()).toEqual({ received: true, duplicate: false });
    expect(await t.count(`SELECT count(*)::text AS n FROM orders WHERE status = 'paid'`)).toBe(1);
    expect(await t.count(`SELECT count(*)::text AS n FROM ledger_entries`)).toBe(1);
    const after = attemptSchema.parse((await t.req('GET', `/v1/payments/attempts/${created.id}`, t.token)).json());
    expect(after).toMatchObject({ status: 'succeeded', methodLabel: 'Visa •••• 4242' });

    // Stripe retries the same event: acknowledged as a duplicate, nothing re-read or re-created.
    const retrieves = t.m.client.paymentIntents.retrieve.mock.calls.length;
    expect((await t.webhook(body, signed(body))).json()).toEqual({ received: true, duplicate: true });
    expect(t.m.client.paymentIntents.retrieve.mock.calls.length).toBe(retrieves);
    expect(await t.count(`SELECT count(*)::text AS n FROM ledger_entries`)).toBe(1);

    // Event kinds we don't act on are acknowledged (so Stripe stops retrying) and not stored.
    const other = JSON.stringify({ id: 'evt_cust', object: 'event', type: 'customer.created', data: { object: { id: 'cus_1', object: 'customer' } } });
    expect((await t.webhook(other, signed(other))).statusCode).toBe(200);
    expect(await t.count(`SELECT count(*)::text AS n FROM provider_events WHERE event_id = 'evt_cust'`)).toBe(0);
  });
});
