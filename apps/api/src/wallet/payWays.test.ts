import {
  FINANCING_DEFAULTS,
  PAY_IN_FULL_DEFAULTS,
  attemptSchema,
  customerProfileSchema,
  depositApplyResultSchema,
  depositRefundResultSchema,
  errorEnvelopeSchema,
  etransferStartSchema,
  historyResponseSchema,
  methodsResponseSchema,
  orderSchema,
  otpVerifyResponseSchema,
  prepayChoicesSchema,
  prepayStatusSchema,
  receiptSchema,
  settingsBootstrapSchema,
  staffEtransferSchema,
  walletDepositsSchema,
  walletSchema,
  type BasketItem,
  type Prepay,
  type Settings,
} from '@nano/contracts';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { buildApp } from '../app';
import { importClinic } from '../content/importClinic';
import { openDb } from '../db';
import { createDevIntegrations } from '../integrations';
import { migrate } from '../migrate';
import { INBOX, renderChannels } from '../notifications/templates';
import { exactTotal, orderTotal, prepayChoices, priceBasket, type ProviderCaps, type ServicePriceRow } from '../prepay';
import { onboard } from '../testOnboard';
import { expireEtransfers } from './etransfer';

// NANO-17 phase 2 (PAYMENT-RULES.md, D-QA-59..63, 68): three ways to pay before Fresha. Prices are the clinic's own,
// from the phase-1 import of content/clinic-2026-12 (svc_hifu "from $150" with its fixed areas, svc_rf, svc_hydrafacial…).

const DIR = fileURLToPath(new URL('../../../../content/clinic-2026-12/', import.meta.url));
const SAMPLE_FEE = { enabled: true, percent: 6, fixedCAD: 0.3 };

// ---------- Seed rows for the pure functions (the same rows the import writes) ----------

type SeedService = { id: string; name: string; status: string; book_via: string; price: ServicePriceRow['price']; per_area: boolean; areas: { women: [string, number, 'fixed' | 'from'][]; men: [string, number, 'fixed' | 'from'][]; maxAreasPerVisit: number } | null };
const SEED: ServicePriceRow[] = (JSON.parse(readFileSync(`${DIR}seed/services.json`, 'utf8')) as SeedService[]).map((s) => ({
  ...s,
  areas: s.areas ? { women: s.areas.women.map(([name, price, kind]) => ({ name, price, kind })), men: s.areas.men.map(([name, price, kind]) => ({ name, price, kind })), maxAreasPerVisit: s.areas.maxAreasPerVisit } : null,
}));
const lines = (items: BasketItem[]) => {
  const p = priceBasket(items, SEED);
  if (!Array.isArray(p)) throw new Error(`refused: ${p.refused}`);
  return p;
};
const area = (serviceId: string, ...names: string[]): BasketItem => ({ serviceId, areas: { set: 'women', names } });

const HIFU_FULL_FACE = area('svc_hifu', 'Full face'); // $550, fixed area of a "from $150" service
const RF_EXOSOMES = area('svc_rf', 'With exosomes'); // $450
const BIG = [HIFU_FULL_FACE, RF_EXOSOMES]; // $1,000.00 (PAY-12 board cart=big)

const CLINIC_PREPAY: Prepay = {
  enabled: true,
  amountCAD: 25,
  methods: { card: false, wallets: false, klarna: false, affirm: false },
  payInFull: PAY_IN_FULL_DEFAULTS,
  financing: { ...FINANCING_DEFAULTS, fee: SAMPLE_FEE },
  etransfer: { enabled: true, email: 'nanobeauty7@gmail.com', gate: 'none', expireDays: 1 },
  financingMinCAD: 500,
  remindUnbookedDays: 1,
};
const ALL_ON: Settings['paymentMethods'] = { card: true, applePay: true, googlePay: true, klarna: true, affirm: true };
// The dev provider's Klarna / Affirm range ($50–$10,000), as the Stripe adapter's FINANCING_RANGES_CENTS would.
const DEV: ProviderCaps = { methods: ['card', 'apple_pay', 'google_pay', 'klarna', 'affirm'], live: false, financingOffered: (_m, c) => c >= 5000 && c <= 1_000_000 };
const choose = (items: BasketItem[], prepay: Partial<Prepay> = {}) => prepayChoices(lines(items), { paymentMethods: ALL_ON, prepay: { ...CLINIC_PREPAY, ...prepay } }, DEV, 'development');

describe('orderTotal(): the only place a total and the processing fee are computed (PAYMENT-RULES §2, D-QA-60)', () => {
  const at = (dollars: number, method: Parameters<typeof orderTotal>[1], fee = SAMPLE_FEE) => orderTotal([{ cents: Math.round(dollars * 100) }], method, fee);

  it('6% + $0.30 with Klarna or Affirm: $1,000.00 → $1,064.15, $550.00 → $585.43, $750.00 → $798.20, $1,299.00 → $1,382.24 (integer cents, rounded up)', () => {
    for (const m of ['klarna', 'affirm'] as const) {
      expect(at(1000, m)).toEqual({ priceCents: 100_000, feeCents: 6_415, chargedCents: 106_415 });
      expect(at(550, m)).toEqual({ priceCents: 55_000, feeCents: 3_543, chargedCents: 58_543 });
      expect(at(750, m)).toEqual({ priceCents: 75_000, feeCents: 4_820, chargedCents: 79_820 });
      expect(at(1299, m)).toEqual({ priceCents: 129_900, feeCents: 8_324, chargedCents: 138_224 });
    }
    // The basket's lines add up first: $550 + $450.
    expect(orderTotal(lines(BIG), 'klarna', SAMPLE_FEE).chargedCents).toBe(106_415);
  });

  it('card, Apple Pay, Google Pay, e-Transfer and clinic credit never carry a fee', () => {
    for (const m of ['card', 'apple_pay', 'google_pay', 'etransfer', 'credit'] as const) expect(at(1000, m)).toEqual({ priceCents: 100_000, feeCents: 0, chargedCents: 100_000 });
  });

  it('the fee switched off, or 0% + $0 (the 0023 default): charged = price, no fee (so no fee row anywhere)', () => {
    expect(at(1000, 'klarna', { enabled: false, percent: 6, fixedCAD: 0.3 })).toEqual({ priceCents: 100_000, feeCents: 0, chargedCents: 100_000 });
    expect(at(1000, 'affirm', FINANCING_DEFAULTS.fee)).toEqual({ priceCents: 100_000, feeCents: 0, chargedCents: 100_000 });
    // Percent only and fixed only each still work.
    expect(at(1000, 'klarna', { enabled: true, percent: 0, fixedCAD: 0.3 }).chargedCents).toBe(100_030);
    expect(at(1000, 'klarna', { enabled: true, percent: 2.5, fixedCAD: 0 }).chargedCents).toBe(102_565);
  });
});

describe('exactness per basket line (PAYMENT-RULES §1 "Exact total")', () => {
  it('12D HIFU · Full face is exact ($550) although the service price is "from $150"; Mesotherapy and Permanent eyeliner are not', () => {
    expect(lines([HIFU_FULL_FACE])).toEqual([{ serviceId: 'svc_hifu', label: '12D HIFU · Full face', cents: 55_000, exact: true }]);
    expect(lines([{ serviceId: 'svc_mesotherapy' }])).toEqual([{ serviceId: 'svc_mesotherapy', label: 'Mesotherapy', cents: null, exact: false }]);
    expect(lines([{ serviceId: 'svc_eyeliner' }])[0]!.exact).toBe(false);
    // A per-area treatment with nothing chosen yet is not exact either.
    expect(lines([{ serviceId: 'svc_hifu' }])[0]).toMatchObject({ cents: null, exact: false });
  });

  it('a fixed option or unit pack, and several fixed areas, are exact: Anti-wrinkle · 20 units $159, Laser · Upper lip + Chin $100, Hydrafacial $175', () => {
    expect(lines([area('svc_antiwrinkle', '20 units')])[0]).toMatchObject({ cents: 15_900, exact: true });
    expect(lines([area('svc_laser', 'Upper lip', 'Chin')])[0]).toMatchObject({ label: 'Laser hair removal · Upper lip, Chin', cents: 10_000, exact: true });
    expect(lines([{ serviceId: 'svc_hydrafacial' }])[0]).toMatchObject({ cents: 17_500, exact: true });
  });

  it('the basket is exact only when every line is: exactTotal() is the sum, or null', () => {
    expect(exactTotal(lines(BIG))).toBe(100_000);
    expect(exactTotal(lines([HIFU_FULL_FACE, { serviceId: 'svc_mesotherapy' }]))).toBeNull();
    expect(exactTotal([])).toBeNull(); // "Not sure yet"
  });

  it('refuses a Call-or-text service, an unknown one and an area the treatment does not offer (or too many)', () => {
    expect(priceBasket([{ serviceId: 'svc_phone_consult' }], SEED)).toEqual({ refused: 'contact' });
    expect(priceBasket([{ serviceId: 'svc_nope' }], SEED)).toEqual({ refused: 'unavailable' });
    expect(priceBasket([area('svc_hifu', 'Elbows')], SEED)).toEqual({ refused: 'areas' });
    expect(priceBasket([area('svc_hifu', 'Full face', 'Neck', 'Forehead', 'Double chin')], SEED)).toEqual({ refused: 'areas' }); // max 3
  });
});

describe('prepayChoices(): every row of PAYMENT-RULES §1 (PAY-12)', () => {
  const plans = (c: ReturnType<typeof choose>) => c.choices.map((x) => x.plan);

  it('$1,000.00 exact basket: Pay over time first and highlighted at $1,064.15 (fee included), then Pay in full $1,000.00, then the $25 deposit', () => {
    const c = choose(BIG);
    expect(c).toMatchObject({ exactCAD: 1000, skipPayment: false, reason: null });
    expect(c.choices).toEqual([
      { plan: 'financed', amountCAD: 1064.15, valueCAD: 1000, highlighted: true, methods: ['klarna', 'affirm'] },
      { plan: 'full', amountCAD: 1000, valueCAD: 1000, highlighted: false, methods: ['apple_pay', 'google_pay', 'card', 'etransfer'] },
      // D-QA-68: the deposit is e-Transfer only for this clinic (card / wallets off, never Klarna / Affirm).
      { plan: 'deposit', amountCAD: 25, valueCAD: 25, highlighted: false, methods: ['etransfer'] },
    ]);
  });

  it('Hydrafacial $175: the deposit and Pay in full only, no Pay over time (below offerFromCAD $500)', () => {
    expect(plans(choose([{ serviceId: 'svc_hydrafacial' }]))).toEqual(['deposit', 'full']);
    // Lip blushing $450 is still below $500.
    expect(plans(choose([{ serviceId: 'svc_lip_blush' }]))).toEqual(['deposit', 'full']);
  });

  it('financed only from $500, then first: Liposonix · Love handles at exactly $500 gets it', () => {
    const c = choose([area('svc_liposonix', 'Love handles')]);
    expect(plans(c)).toEqual(['financed', 'full', 'deposit']);
    // (500.00 + 0.30) / 0.94 = 532.2340… → rounded up to $532.24.
    expect(c.choices[0]).toMatchObject({ amountCAD: 532.24, valueCAD: 500, highlighted: true });
  });

  it('not exact (a price set at the consultation): the deposit only, reason notexact', () => {
    const c = choose([{ serviceId: 'svc_hifu' }, { serviceId: 'svc_consult' }]);
    expect(c).toMatchObject({ exactCAD: null, reason: 'notexact', skipPayment: false });
    expect(plans(c)).toEqual(['deposit']);
    expect(plans(choose([{ serviceId: 'svc_mesotherapy' }]))).toEqual(['deposit']);
  });

  it('"Not sure yet" (no treatment chosen): the deposit only, reason notsure', () => {
    const c = choose([]);
    expect(c).toMatchObject({ lines: [], exactCAD: null, reason: 'notsure' });
    expect(plans(c)).toEqual(['deposit']);
  });

  it('an exact total at or below the deposit (Brow tinting $25, the $20 Consultation): Pay in full only', () => {
    expect(choose([{ serviceId: 'svc_brow_tint' }]).choices).toEqual([{ plan: 'full', amountCAD: 25, valueCAD: 25, highlighted: false, methods: ['apple_pay', 'google_pay', 'card', 'etransfer'] }]);
    expect(plans(choose([{ serviceId: 'svc_consult' }]))).toEqual(['full']);
  });

  it('a $0 basket of a free service the Owner set back to Fresha: no payment step (skipPayment, BKG-12 → BKG-08)', () => {
    const rows = SEED.map((s) => (s.id === 'svc_phone_consult' ? { ...s, book_via: 'fresha' } : s));
    const priced = priceBasket([{ serviceId: 'svc_phone_consult' }], rows);
    if (!Array.isArray(priced)) throw new Error('refused');
    expect(prepayChoices(priced, { paymentMethods: ALL_ON, prepay: CLINIC_PREPAY }, DEV, 'development')).toMatchObject({ exactCAD: 0, skipPayment: true, choices: [] });
  });

  it('the Owner lowers offerFromCAD below highlightFromCAD: totals between them list Pay over time last, plain', () => {
    const c = choose([{ serviceId: 'svc_hydrafacial' }], { financing: { ...CLINIC_PREPAY.financing, offerFromCAD: 150 } });
    expect(plans(c)).toEqual(['deposit', 'full', 'financed']);
    expect(c.choices[2]).toMatchObject({ highlighted: false, valueCAD: 175 });
  });

  it('Pay over time switched off, or both providers off: not listed; card / wallet deposits appear when the Owner turns them on', () => {
    expect(plans(choose(BIG, { financing: { ...CLINIC_PREPAY.financing, enabled: false } }))).toEqual(['deposit', 'full']);
    expect(plans(choose(BIG, { financing: { ...CLINIC_PREPAY.financing, klarna: false, affirm: false } }))).toEqual(['deposit', 'full']);
    expect(choose(BIG, { methods: { card: true, wallets: true, klarna: true, affirm: true } }).choices.at(-1)!.methods).toEqual(['card', 'apple_pay', 'google_pay', 'etransfer']);
  });

  it('dev-provider methods are never offered outside local development; e-Transfer still is', () => {
    const c = prepayChoices(lines(BIG), { paymentMethods: ALL_ON, prepay: CLINIC_PREPAY }, DEV, 'production');
    expect(c.choices).toEqual([
      { plan: 'deposit', amountCAD: 25, valueCAD: 25, highlighted: false, methods: ['etransfer'] },
      { plan: 'full', amountCAD: 1000, valueCAD: 1000, highlighted: false, methods: ['etransfer'] },
    ]);
  });
});

// ---------- Through the API, on the imported catalogue ----------

let close: (() => Promise<unknown>) | undefined;
afterEach(async () => {
  await close?.();
  close = undefined;
});

const MARIA = ['6045550123', '+16045550123'] as const;
const NINA = ['6045550171', '+16045550171'] as const;
const FARAH = ['6045550140', '+16045550140'] as const; // Front desk
const OLIVIA = ['6045550141', '+16045550141'] as const; // Owner
const MINUTE = 60_000;

async function setup({ fee = SAMPLE_FEE }: { fee?: typeof SAMPLE_FEE } = {}) {
  const db = await openDb(process.env.TEST_DATABASE_URL);
  await migrate(db);
  const clock = { t: Date.parse('2026-12-14T18:00:00Z') };
  const dev = createDevIntegrations({ now: () => clock.t, freshaBookingUrl: 'https://www.fresha.com/book-now/nano-beauty' });
  const app = buildApp({ config: { NODE_ENV: 'test', LOG_LEVEL: 'silent' }, db, integrations: dev.integrations, auth: { now: () => clock.t, devOtpSink: dev.otpSink } });
  close = () => app.close();
  const req = (method: 'GET' | 'POST' | 'PUT', url: string, token?: string, payload?: object) =>
    app.inject({ method, url, ...(payload ? { payload } : {}), headers: token ? { authorization: `Bearer ${token}` } : {} });
  async function signIn([phone, e164]: readonly [string, string], { name, role }: { name?: [string, string]; role?: string } = {}) {
    clock.t += 31_000;
    const { challengeId } = (await req('POST', '/v1/auth/otp/start', undefined, { phone })).json();
    const token = otpVerifyResponseSchema.parse((await req('POST', '/v1/auth/otp/verify', undefined, { challengeId, code: dev.otpSink.get(e164)! })).json()).accessToken;
    if (name) await db.query('UPDATE customers SET first_name = $2, last_name = $3 WHERE phone_e164 = $1', [e164, name[0], name[1]]);
    await onboard(db, e164);
    if (role) await db.query(`INSERT INTO staff_roles (customer_id, role) SELECT id, $2 FROM customers WHERE phone_e164 = $1 ON CONFLICT DO NOTHING`, [e164, role]);
    return token;
  }
  const olivia = await signIn(OLIVIA, { name: ['Olivia', 'P'], role: 'Owner' });
  await importClinic(db, { dir: DIR, ownerPhone: OLIVIA[0], now: () => clock.t });
  const farah = await signIn(FARAH, { name: ['Farah', 'K'], role: 'Front desk' });
  await db.query(`UPDATE app_settings SET settings = jsonb_set(settings, '{paymentMethods}', $1::jsonb) WHERE id = 1`, [JSON.stringify(ALL_ON)]);
  await db.exec(`UPDATE app_settings SET settings = jsonb_set(settings, '{bookingMode}', '"handoff"') WHERE id = 1;`);
  const setPrepay = (over: Record<string, unknown>) =>
    db.query(`UPDATE app_settings SET settings = jsonb_set(settings, '{prepay}', (settings->'prepay') || $1::jsonb) WHERE id = 1`, [JSON.stringify(over)]);
  // The clinic's values from 0021 + 0023, switched on, with the sample processing fee that mock:load sets.
  const [{ settings }] = (await db.query<{ settings: Settings }>('SELECT settings FROM app_settings WHERE id = 1')) as [{ settings: Settings }];
  await setPrepay({ enabled: true, financing: { ...settings.prepay.financing, fee } });
  let keys = 0;
  const key = () => `pay-ways-key-${++keys}`;
  const choices = async (token: string, items: BasketItem[]) => prepayChoicesSchema.parse((await req('POST', '/v1/prepay/choices', token, { items })).json());
  const order = (token: string, items: BasketItem[], plan: 'deposit' | 'full' | 'financed', k = key()) => req('POST', '/v1/prepay/orders', token, { items, plan, idempotencyKey: k });
  const methods = async (token: string, orderId: string) => methodsResponseSchema.parse((await req('GET', `/v1/orders/${orderId}/methods`, token)).json());
  const attempt = async (token: string, orderId: string, method: string) => attemptSchema.parse((await req('POST', `/v1/orders/${orderId}/attempts`, token, { method, idempotencyKey: key() })).json());
  const mine = async (token: string) => walletDepositsSchema.parse((await req('GET', '/v1/wallet/deposits', token)).json());
  /** Pays an exact basket in full by card; returns the order id. */
  async function payFull(token: string, items: BasketItem[] = [HIFU_FULL_FACE]) {
    const o = orderSchema.parse((await order(token, items, 'full')).json());
    const a = await attempt(token, o.id, 'card');
    expect((await req('POST', `/v1/payments/attempts/${a.id}/confirm`, token, { paymentToken: 'tok_visa' })).json()).toMatchObject({ status: 'succeeded' });
    return o.id;
  }
  /** Pays a basket over time with Klarna (the provider's page approves it); returns the order id and attempt. */
  async function payFinanced(token: string, items: BasketItem[] = BIG) {
    const o = orderSchema.parse((await order(token, items, 'financed')).json());
    const a = await attempt(token, o.id, 'klarna');
    const [{ provider_ref }] = (await db.query<{ provider_ref: string }>('SELECT provider_ref FROM payment_attempts WHERE id = $1', [a.id])) as [{ provider_ref: string }];
    dev.paymentControl.settle(provider_ref, 'succeeded');
    expect((await req('GET', `/v1/payments/attempts/${a.id}`, token)).json()).toMatchObject({ status: 'succeeded' });
    return { orderId: o.id, attemptId: a.id };
  }
  /** A $25 deposit by e-Transfer, confirmed by the front desk. */
  async function etransferDeposit(token: string, items: BasketItem[] = []) {
    const o = orderSchema.parse((await order(token, items, 'deposit')).json());
    const { reference } = etransferStartSchema.parse((await req('POST', `/v1/prepay/orders/${o.id}/etransfer`, token, {})).json());
    expect((await req('POST', `/v1/prepay/etransfer/${reference}/sent`, token, {})).statusCode).toBe(200);
    expect((await req('POST', `/v1/staff/etransfers/${reference}/confirm`, farah, { amountReceivedCAD: 25 })).statusCode).toBe(200);
    return reference;
  }
  const apply = (id: string, billCAD?: number, k = key()) => req('POST', `/v1/staff/deposits/${id}/apply`, farah, { idempotencyKey: k, ...(billCAD === undefined ? {} : { billCAD }) });
  const undo = (id: string) => req('POST', `/v1/staff/deposits/${id}/undo`, farah, {});
  const ledgerOf = (id: string) => db.query<{ kind: string; amount_cents: number; label: string }>('SELECT kind, amount_cents, label FROM ledger_entries WHERE instrument_id = $1 ORDER BY id', [id]);
  const creditOf = async (token: string) =>
    walletSchema.parse((await req('GET', '/v1/wallet', token)).json()).instruments.filter((i) => i.kind === 'credit').reduce((sum, i) => sum + (i.balanceCents ?? 0), 0);
  const notes = (template: string) => db.query<{ data: Record<string, string> }>('SELECT data FROM notifications WHERE template = $1 ORDER BY id', [template]);
  return { db, dev, clock, req, signIn, olivia, farah, key, setPrepay, choices, order, methods, attempt, mine, payFull, payFinanced, etransferDeposit, apply, undo, ledgerOf, creditOf, notes };
}

describe('PAY-12 and the prepay order (API)', () => {
  it('POST /v1/prepay/choices draws PAY-12 from the imported catalogue; 409 PREPAY_OFF while off; 400 for a Call-or-text service', async () => {
    const t = await setup();
    const maria = await t.signIn(MARIA, { name: ['Maria', 'Chen'] });
    expect((await t.req('POST', '/v1/prepay/choices', undefined, { items: BIG })).statusCode).toBe(401);
    expect((await t.choices(maria, BIG)).choices.map((c) => [c.plan, c.amountCAD])).toEqual([
      ['financed', 1064.15],
      ['full', 1000],
      ['deposit', 25],
    ]);
    expect((await t.req('POST', '/v1/prepay/choices', maria, { items: [{ serviceId: 'svc_phone_consult' }] })).statusCode).toBe(400);
    await t.setPrepay({ enabled: false });
    const off = await t.req('POST', '/v1/prepay/choices', maria, { items: BIG });
    expect(off.statusCode).toBe(409);
    expect(errorEnvelopeSchema.parse(off.json()).error.code).toBe('PREPAY_OFF');
  });

  it('409 CHOICE_NOT_OFFERED for a choice PAY-12 does not offer: financed under $500, a deposit on a $25 total, full for a not-exact basket', async () => {
    const t = await setup();
    const maria = await t.signIn(MARIA, { name: ['Maria', 'Chen'] });
    for (const [items, plan] of [
      [[{ serviceId: 'svc_hydrafacial' }], 'financed'],
      [[{ serviceId: 'svc_brow_tint' }], 'deposit'],
      [[{ serviceId: 'svc_mesotherapy' }], 'full'],
      [[], 'full'],
    ] as const) {
      const r = await t.order(maria, [...items], plan);
      expect(r.statusCode).toBe(409);
      expect(errorEnvelopeSchema.parse(r.json()).error.code).toBe('CHOICE_NOT_OFFERED');
    }
    // An older app (NANO-16) sends only serviceId and still gets its deposit.
    const legacy = orderSchema.parse((await t.req('POST', '/v1/prepay/orders', maria, { serviceId: 'svc_hifu', idempotencyKey: t.key() })).json());
    expect(legacy).toMatchObject({ kind: 'deposit', plan: 'deposit', title: 'Booking deposit', detail: '12D HIFU', amountCents: 2500 });
  });

  it('pay in full by card: the exact total ($550.00), one prepayment instrument with plan full, NTF-05 "Payment made", the Fresha gate opens', async () => {
    const t = await setup();
    const maria = await t.signIn(MARIA, { name: ['Maria', 'Chen'] });
    const o = orderSchema.parse((await t.order(maria, [HIFU_FULL_FACE], 'full')).json());
    expect(o).toMatchObject({ plan: 'full', title: 'Paid in full', detail: '12D HIFU · Full face', amountCents: 55_000 });
    expect(o.chargedCents).toBeUndefined();
    const m = await t.methods(maria, o.id);
    expect(m.methods.map((x) => [x.method, x.amountCents])).toEqual([
      ['apple_pay', 55_000],
      ['google_pay', 55_000],
      ['card', 55_000],
      ['etransfer', 55_000],
    ]);
    expect((await t.req('POST', `/v1/orders/${o.id}/attempts`, maria, { method: 'klarna', idempotencyKey: t.key() })).statusCode).toBe(409);
    const a = await t.attempt(maria, o.id, 'apple_pay');
    expect((await t.req('POST', `/v1/payments/attempts/${a.id}/confirm`, maria, { paymentToken: 'tok_visa' })).json()).toMatchObject({ status: 'succeeded' });
    const [d] = (await t.mine(maria)).deposits;
    expect(d).toMatchObject({ plan: 'full', amountCAD: 550, status: 'unused', serviceLabel: '12D HIFU · Full face' });
    expect(d!.feeCAD).toBeUndefined();
    expect(prepayStatusSchema.parse((await t.req('GET', '/v1/prepay/status', maria)).json()).state).toBe('paid');
    const [n] = await t.notes('payment_receipt');
    const c = renderChannels('payment_receipt', n!.data)!;
    expect(c.push).toEqual({ title: 'Payment made', body: 'Payment made: $550 for 12D HIFU · Full face. Next, pick your time in Fresha.' });
    expect(c.href).toBe(`/wallet/deposits/${d!.id}`);
    // A customer who already paid can't start another prepayment (PAY-12 isn't shown; the API refuses too).
    expect((await t.order(maria, [{ serviceId: 'svc_hydrafacial' }], 'full')).statusCode).toBe(409);
  });

  it('pay over time with Klarna: $1,064.15 (fee included) goes to the provider; the receipt has a Processing fee row that adds up; the value stays $1,000.00', async () => {
    const t = await setup();
    const nina = await t.signIn(NINA, { name: ['Nina', 'Patel'] });
    const o = orderSchema.parse((await t.order(nina, BIG, 'financed')).json());
    expect(o).toMatchObject({ plan: 'financed', title: 'Paying over time', amountCents: 100_000, chargedCents: 106_415 });
    const m = await t.methods(nina, o.id);
    expect(m.methods.map((x) => [x.method, x.amountCents])).toEqual([
      ['klarna', 106_415],
      ['affirm', 106_415],
    ]);
    // Pay over time is Klarna / Affirm only: no card, no e-Transfer.
    expect((await t.req('POST', `/v1/orders/${o.id}/attempts`, nina, { method: 'card', idempotencyKey: t.key() })).statusCode).toBe(409);
    expect((await t.req('POST', `/v1/prepay/orders/${o.id}/etransfer`, nina, {})).statusCode).toBe(409);
    const a = await t.attempt(nina, o.id, 'klarna');
    expect(a.redirectUrl).toMatch(/\/v1\/dev\/payments\/dev_pay_/); // NF-07: the dev test page
    const [row] = await t.db.query<{ amount_cents: number; provider_ref: string }>('SELECT amount_cents, provider_ref FROM payment_attempts WHERE id = $1', [a.id]);
    expect(row!.amount_cents).toBe(106_415);
    t.dev.paymentControl.settle(row!.provider_ref, 'succeeded');
    expect((await t.req('GET', `/v1/payments/attempts/${a.id}`, nina)).json()).toMatchObject({ status: 'succeeded' });
    const receipt = receiptSchema.parse((await t.req('GET', `/v1/receipts/${o.id}`, nina)).json());
    expect(receipt.lines).toEqual([
      { label: '12D HIFU · Full face', amountCents: 55_000 },
      { label: 'RF microneedling · With exosomes', amountCents: 45_000 },
      { label: 'Processing fee', amountCents: 6_415, kind: 'fee' },
    ]);
    expect(receipt.lines.reduce((s, l) => s + l.amountCents, 0)).toBe(receipt.totalCents);
    expect(receipt).toMatchObject({ plan: 'financed', totalCents: 106_415, valueCents: 100_000, feeCents: 6_415, taxIncludedCents: 5_067, methodLabel: 'Klarna' });
    // The instrument, Wallet and Bill today use the price, never the charged amount.
    expect((await t.mine(nina)).deposits[0]).toMatchObject({ plan: 'financed', amountCAD: 1000, feeCAD: 64.15, chargedCAD: 1064.15, status: 'unused' });
    // NTF-05 email receipt rows: price, processing fee, total paid.
    const [n] = await t.notes('payment_receipt');
    const c = renderChannels('payment_receipt', n!.data)!;
    expect(c.email.subject).toBe(`Payment made: $1,064.15 · receipt #${receipt.reference}`);
    expect(c.email.body).toContain('Price $1,000.00. Processing fee $64.15. Total paid $1,064.15.');
    // NF-85 (D-QA-82): push and in-app say what Klarna charged, with the fee clause; the Wallet keeps the value.
    expect(c.push.body).toBe('Payment made: $1,064.15 with Klarna, including the $64.15 fee, for 12D HIFU · Full face, RF microneedling · With exosomes. Next, pick your time in Fresha.');
    expect(INBOX.payment_receipt!(n!.data).body).toBe(c.push.body);
  });

  it('NF-85: a financed message without a fee has no fee clause; deposit and full messages are unchanged', () => {
    const body = (d: Record<string, string>) => renderChannels('payment_receipt', d)!.push.body;
    expect(body({ ctx: 'financed', amount: '$550', exact: '$550.00', item: '12D HIFU · Full face', method: 'Affirm' })).toBe('Payment made: $550.00 with Affirm for 12D HIFU · Full face. Next, pick your time in Fresha.');
    expect(body({ ctx: 'deposit', amount: '$50', exact: '$50.00', item: '12D HIFU' })).toBe('Deposit paid: $50 for 12D HIFU. Next, pick your time in Fresha.');
    expect(body({ ctx: 'full', amount: '$550', exact: '$550.00', item: '12D HIFU · Full face' })).toBe('Payment made: $550 for 12D HIFU · Full face. Next, pick your time in Fresha.');
  });

  it('NF-84 (D-QA-80): the stored receipt carries the registered name and GST number when set, else the clinic name', async () => {
    const t = await setup();
    const maria = await t.signIn(MARIA, { name: ['Maria', 'Chen'] });
    const nina = await t.signIn(NINA, { name: ['Nina', 'Patel'] });
    await t.payFull(maria);
    // Test values only: the clinic hasn't sent either.
    await t.db.query(`UPDATE app_settings SET clinic = clinic || $1::jsonb WHERE id = 1`, [JSON.stringify({ legalName: 'Test Legal Name Ltd.', gstNumber: '123456789 RT0001' })]);
    await t.payFinanced(nina);
    const notes = await t.notes('payment_receipt');
    expect(notes.map((n) => [n.data.business, n.data.gst])).toEqual([
      ['Nano Beauty', ''],
      ['Test Legal Name Ltd.', '123456789 RT0001'],
    ]);
    expect(renderChannels('payment_receipt', notes[1]!.data)!.email.body).toMatch(/ Receipt #\S+\. Test Legal Name Ltd\. GST no\. 123456789 RT0001\.$/);
  });

  it('pay in full by e-Transfer: an NB- code for the exact total with plan full (PAY-10, STF-43/44); value only once received', async () => {
    const t = await setup();
    const maria = await t.signIn(MARIA, { name: ['Maria', 'Chen'] });
    const o = orderSchema.parse((await t.order(maria, [HIFU_FULL_FACE], 'full')).json());
    const start = etransferStartSchema.parse((await t.req('POST', `/v1/prepay/orders/${o.id}/etransfer`, maria, {})).json());
    expect(start).toMatchObject({ amountCAD: 550, plan: 'full', email: 'nanobeauty7@gmail.com' });
    await t.req('POST', `/v1/prepay/etransfer/${start.reference}/sent`, maria, {});
    expect(staffEtransferSchema.parse((await t.req('GET', `/v1/staff/etransfers/${start.reference}`, t.farah)).json())).toMatchObject({ plan: 'full', amountCAD: 550, state: 'pending' });
    expect(walletDepositsSchema.parse((await t.req('GET', '/v1/wallet/deposits', maria)).json())).toMatchObject({ deposits: [], pending: { plan: 'full', amountCAD: 550 } });
    // Short: still unpaid (D-QA-48).
    await t.req('POST', `/v1/staff/etransfers/${start.reference}/confirm`, t.farah, { amountReceivedCAD: 25 });
    expect((await t.mine(maria)).deposits).toEqual([]);
    await t.req('POST', `/v1/staff/etransfers/${start.reference}/confirm`, t.farah, { amountReceivedCAD: 550 });
    expect((await t.mine(maria)).deposits[0]).toMatchObject({ plan: 'full', amountCAD: 550, method: 'etransfer' });
  });

  it('mock:load phone-test prepayments (dev-only route): Maria $550.00 in full with Apple Pay; Nina $750.00 with Klarna, charged $798.20 (fee $48.20)', async () => {
    const t = await setup();
    await t.signIn(MARIA, { name: ['Maria', 'Chen'] });
    const nina = await t.signIn(NINA, { name: ['Nina', 'Patel'] });
    const sample = (body: object) => t.req('POST', '/v1/dev/sample-deposit', undefined, body);
    const maria = { phone: MARIA[0], items: [HIFU_FULL_FACE], plan: 'full', method: 'apple_pay', paidAt: '2026-12-10T21:14:00.000Z', receipt: 'R-10517' };
    expect((await sample(maria)).json()).toMatchObject({ created: true });
    expect((await sample(maria)).json()).toMatchObject({ created: false });
    expect((await sample({ phone: NINA[0], items: [area('svc_hifu', 'Face and neck')], plan: 'financed', method: 'klarna', paidAt: '2026-12-11T18:05:00.000Z', receipt: 'R-10523' })).json()).toMatchObject({ created: true });
    expect((await t.mine(nina)).deposits[0]).toMatchObject({ plan: 'financed', amountCAD: 750, feeCAD: 48.2, chargedCAD: 798.2, methodLabel: 'Klarna', serviceLabel: '12D HIFU · Face and neck', status: 'unused' });
    const [row] = await t.db.query<{ plan: string; amount_cents: number; method: string; card_last4: string | null; charged: number }>(
      `SELECT o.plan, o.amount_cents, a.method, a.card_last4, a.amount_cents AS charged FROM orders o JOIN payment_attempts a ON a.id = o.paid_attempt_id WHERE o.idempotency_key = 'mock-deposit:R-10517'`,
    );
    expect(row).toEqual({ plan: 'full', amount_cents: 55_000, method: 'apple_pay', card_last4: null, charged: 55_000 });
    // Not an exact basket: refused, nothing written.
    expect((await sample({ phone: NINA[0], items: [{ serviceId: 'svc_hifu' }], plan: 'full', paidAt: '2026-12-11T18:05:00.000Z', receipt: 'R-10599' })).statusCode).toBe(400);
  });
});

describe('one Klarna / Affirm gate for packages and gift cards too (PAYMENT-RULES §1)', () => {
  it('a $330 package and a $150 gift card list card and wallets only; the $1,299 SQT package lists both at $1,382.24 and charges that', async () => {
    const t = await setup();
    const maria = await t.signIn(MARIA, { name: ['Maria', 'Chen'] });
    const pkg = async (packageId: string) => orderSchema.parse((await t.req('POST', '/v1/orders', maria, { kind: 'package', packageId, idempotencyKey: t.key() })).json());
    const laser = await pkg('pkg_laser_underarms_6');
    expect((await t.methods(maria, laser.id)).methods.map((m) => m.method)).toEqual(['apple_pay', 'google_pay', 'card']);
    expect((await t.req('POST', `/v1/orders/${laser.id}/attempts`, maria, { method: 'klarna', idempotencyKey: t.key() })).statusCode).toBe(409);
    const gift = orderSchema.parse(
      (await t.req('POST', '/v1/orders', maria, { kind: 'gift', gift: { design: 'thanks', amountCents: 15_000, recipientName: 'Sara', recipientPhone: '6045550177', message: null, sendAt: null }, idempotencyKey: t.key() })).json(),
    );
    expect((await t.methods(maria, gift.id)).methods.map((m) => m.method)).toEqual(['apple_pay', 'google_pay', 'card']);
    const sqt = await pkg('pkg_sqt_4');
    expect((await t.methods(maria, sqt.id)).methods.map((m) => [m.method, m.amountCents])).toEqual([
      ['apple_pay', 129_900],
      ['google_pay', 129_900],
      ['card', 129_900],
      ['klarna', 138_224],
      ['affirm', 138_224],
    ]);
    const a = await t.attempt(maria, sqt.id, 'affirm');
    expect((await t.db.query<{ amount_cents: number }>('SELECT amount_cents FROM payment_attempts WHERE id = $1', [a.id]))[0]!.amount_cents).toBe(138_224);
  });

  it('package purchase still works and is labelled (PAY-01 ctx=package → PAY-02 → PAY-05): card at the price, receipt without a fee row', async () => {
    const t = await setup();
    const maria = await t.signIn(MARIA, { name: ['Maria', 'Chen'] });
    const o = orderSchema.parse((await t.req('POST', '/v1/orders', maria, { kind: 'package', packageId: 'pkg_sqt_4', idempotencyKey: t.key() })).json());
    expect(o).toMatchObject({ kind: 'package', title: 'Biomicroneedling SQT · 4 sessions', amountCents: 129_900 });
    expect(o.plan).toBeUndefined();
    const a = await t.attempt(maria, o.id, 'card');
    expect((await t.req('POST', `/v1/payments/attempts/${a.id}/confirm`, maria, { paymentToken: 'tok_visa' })).json()).toMatchObject({ status: 'succeeded' });
    const r = receiptSchema.parse((await t.req('GET', `/v1/receipts/${o.id}`, maria)).json());
    expect(r).toMatchObject({ lines: [{ label: 'Biomicroneedling SQT · 4 sessions', amountCents: 129_900 }], totalCents: 129_900 });
    expect(r.feeCents).toBeUndefined();
  });
});

describe('settlePrepayment(): Bill today at STF-25 (PAYMENT-RULES §3, D-QA-61)', () => {
  it('bill less than paid: the bill is applied and the rest ($100.00) goes to clinic credit with NTF-17; Wallet shows both lines', async () => {
    const t = await setup();
    const maria = await t.signIn(MARIA, { name: ['Maria', 'Chen'] });
    await t.payFull(maria);
    const id = (await t.mine(maria)).deposits[0]!.id;
    const r = depositApplyResultSchema.parse((await t.apply(id, 450)).json());
    expect(r.settlement).toEqual({ paidCAD: 550, billCAD: 450, appliedCAD: 450, creditCAD: 100, collectCAD: 0 });
    expect(r).toMatchObject({ notified: true, deposit: { status: 'applied' } });
    expect(await t.ledgerOf(id)).toEqual([
      { kind: 'purchase', amount_cents: 55_000, label: 'Booking deposit' },
      { kind: 'redeem', amount_cents: -45_000, label: 'Payment applied' },
      { kind: 'redeem', amount_cents: -10_000, label: 'Moved to clinic credit' },
    ]);
    expect(await t.creditOf(maria)).toBe(10_000);
    const [n17] = await t.notes('NTF-17.credit_from_prepayment');
    const c = renderChannels('NTF-17.credit_from_prepayment', n17!.data)!;
    expect(c.push).toEqual({ title: '$100.00 added to your clinic credit', body: 'From your 12D HIFU payment. It’s in your Wallet for next time.' });
    expect(c.href).toBe('/wallet');
    expect(c.email.subject).toBe('$100.00 added to your clinic credit');
    const history = historyResponseSchema.parse((await t.req('GET', '/v1/wallet/history', maria)).json());
    expect(history.filter((h) => h.id.startsWith('ledger:')).map((h) => [h.title, h.amountCents])).toEqual(
      expect.arrayContaining([
        ['Payment applied', -45_000],
        ['From your 12D HIFU payment', 10_000],
      ]),
    );
    expect(history.some((h) => h.title === 'Moved to clinic credit')).toBe(false);
    // A retry of the same apply changes nothing.
    expect((await t.notes('NTF-17.credit_from_prepayment')).length).toBe(1);
  });

  it('bill the same as paid: everything applied, nothing to collect, no NTF-17', async () => {
    const t = await setup();
    const maria = await t.signIn(MARIA, { name: ['Maria', 'Chen'] });
    await t.payFull(maria);
    const id = (await t.mine(maria)).deposits[0]!.id;
    const k = t.key();
    const r = depositApplyResultSchema.parse((await t.apply(id, 550, k)).json());
    expect(r.settlement).toEqual({ paidCAD: 550, billCAD: 550, appliedCAD: 550, creditCAD: 0, collectCAD: 0 });
    expect(depositApplyResultSchema.parse((await t.apply(id, 550, k)).json()).reference).toBe(r.reference); // replay
    expect(await t.notes('NTF-17.credit_from_prepayment')).toEqual([]);
    expect(await t.creditOf(maria)).toBe(0);
  });

  it('bill more than paid: everything applied, STF-25 "Collect $200.00 at the POS", no extra notice', async () => {
    const t = await setup();
    const maria = await t.signIn(MARIA, { name: ['Maria', 'Chen'] });
    await t.payFull(maria);
    const id = (await t.mine(maria)).deposits[0]!.id;
    const r = depositApplyResultSchema.parse((await t.apply(id, 750)).json());
    expect(r.settlement).toEqual({ paidCAD: 550, billCAD: 750, appliedCAD: 550, creditCAD: 0, collectCAD: 200 });
    expect(await t.notes('NTF-17.credit_from_prepayment')).toEqual([]);
    expect((await t.notes('NTF-09.deposit_applied')).length).toBe(1);
  });

  it('a $25 deposit on a $20 bill (a "Not sure yet" deposit that ends as the Consultation): $5.00 to clinic credit', async () => {
    const t = await setup();
    const maria = await t.signIn(MARIA, { name: ['Maria', 'Chen'] });
    await t.etransferDeposit(maria);
    const [d] = (await t.mine(maria)).deposits;
    expect(d).toMatchObject({ plan: 'deposit', amountCAD: 25, serviceLabel: 'Booking deposit' });
    const r = depositApplyResultSchema.parse((await t.apply(d!.id, 20)).json());
    expect(r.settlement).toMatchObject({ appliedCAD: 20, creditCAD: 5 });
    expect(await t.creditOf(maria)).toBe(500);
    const [n17] = await t.notes('NTF-17.credit_from_prepayment');
    expect(renderChannels('NTF-17.credit_from_prepayment', n17!.data)!.push).toEqual({ title: '$5.00 added to your clinic credit', body: 'From your deposit. It’s in your Wallet for next time.' });
  });

  it('financed: "paid" is the price ($1,000.00), never the processing fee: a $900 bill puts $100.00 into credit', async () => {
    const t = await setup();
    const nina = await t.signIn(NINA, { name: ['Nina', 'Patel'] });
    await t.payFinanced(nina);
    const id = (await t.mine(nina)).deposits[0]!.id;
    const r = depositApplyResultSchema.parse((await t.apply(id, 900)).json());
    expect(r.settlement).toEqual({ paidCAD: 1000, billCAD: 900, appliedCAD: 900, creditCAD: 100, collectCAD: 0 });
    expect(await t.creditOf(nina)).toBe(10_000);
  });

  it('Undo within 10 minutes reverses every line, the clinic credit included', async () => {
    const t = await setup();
    const maria = await t.signIn(MARIA, { name: ['Maria', 'Chen'] });
    await t.payFull(maria);
    const id = (await t.mine(maria)).deposits[0]!.id;
    await t.apply(id, 450);
    t.clock.t += 9 * MINUTE;
    const u = await t.undo(id);
    expect(u.statusCode).toBe(200);
    expect(u.json().deposit).toMatchObject({ status: 'unused', amountCAD: 550 });
    expect(await t.creditOf(maria)).toBe(0);
    const kinds = (await t.ledgerOf(id)).map((l) => [l.kind, l.amount_cents]);
    expect(kinds).toEqual([
      ['purchase', 55_000],
      ['redeem', -45_000],
      ['redeem', -10_000],
      ['reverse', 10_000],
      ['reverse', 45_000],
    ]);
    // Applied again afterwards, with a new bill: works as a fresh settlement.
    expect(depositApplyResultSchema.parse((await t.apply(id, 550)).json()).settlement).toMatchObject({ appliedCAD: 550, creditCAD: 0 });
  });

  it('NF-54 (D-QA-81): Undo sends exactly one "Payment undone · RED-…" naming the undone apply; the earlier messages stay', async () => {
    const t = await setup();
    const maria = await t.signIn(MARIA, { name: ['Maria', 'Chen'] });
    await t.payFull(maria);
    const id = (await t.mine(maria)).deposits[0]!.id;
    const first = depositApplyResultSchema.parse((await t.apply(id, 450)).json());
    expect((await t.undo(id)).statusCode).toBe(200);
    expect((await t.undo(id)).statusCode).toBe(200); // a repeat tap sends nothing more
    const undone = await t.notes('NTF-09.deposit_undone');
    expect(undone.length).toBe(1);
    expect(undone[0]!.data.reference).toBe(first.reference);
    expect(renderChannels('NTF-09.deposit_undone', undone[0]!.data)!.push).toEqual({ title: `Payment undone · ${first.reference}`, body: 'Your Wallet is back to how it was before.' });
    expect((await t.notes('NTF-09.deposit_applied')).length).toBe(1);
    expect((await t.notes('NTF-17.credit_from_prepayment')).length).toBe(1);
    // Applied again: its own "Payment applied", and still the one "Payment undone".
    const again = depositApplyResultSchema.parse((await t.apply(id, 550)).json());
    expect(again.reference).not.toBe(first.reference);
    expect((await t.notes('NTF-09.deposit_applied')).length).toBe(2);
    expect((await t.notes('NTF-09.deposit_undone')).length).toBe(1);
  });

  it('Undo is refused once part of that credit is spent: "Some of this credit is already used. Ask the Owner."', async () => {
    const t = await setup();
    const maria = await t.signIn(MARIA, { name: ['Maria', 'Chen'] });
    await t.payFull(maria);
    const id = (await t.mine(maria)).deposits[0]!.id;
    await t.apply(id, 450);
    const credit = walletSchema.parse((await t.req('GET', '/v1/wallet', maria)).json()).instruments.find((i) => i.kind === 'credit')!;
    const spend = await t.req('POST', '/v1/staff/redemptions', t.farah, { instrumentId: credit.id, amountCents: 3_000, idempotencyKey: t.key() });
    expect((await t.notes('value_used'))[0]!.data.amount).toBe('$30.00'); // NF-78
    expect(spend.statusCode).toBe(200);
    const u = await t.undo(id);
    expect(u.statusCode).toBe(409);
    expect(errorEnvelopeSchema.parse(u.json()).error).toMatchObject({ code: 'CREDIT_USED', message: 'Some of this credit is already used. Ask the Owner.' });
    expect(await t.creditOf(maria)).toBe(7_000);
  });
});

describe('apply guard: an e-Transfer not marked received (STF-25 paid=pending, D-QA-63)', () => {
  it('409 ETRANSFER_PENDING while sent but not received; once marked received it applies like any prepayment', async () => {
    const t = await setup();
    const maria = await t.signIn(MARIA, { name: ['Maria', 'Chen'] });
    const o = orderSchema.parse((await t.order(maria, [HIFU_FULL_FACE], 'full')).json());
    const { reference } = etransferStartSchema.parse((await t.req('POST', `/v1/prepay/orders/${o.id}/etransfer`, maria, {})).json());
    await t.req('POST', `/v1/prepay/etransfer/${reference}/sent`, maria, {});
    const profile = customerProfileSchema.parse((await t.req('GET', `/v1/staff/customers/${(await t.db.query<{ id: string }>('SELECT id FROM customers WHERE phone_e164 = $1', [MARIA[1]]))[0]!.id}`, t.farah)).json());
    expect(profile.pendingEtransfers).toEqual([{ reference, amountCAD: 550, serviceLabel: '12D HIFU · Full face', plan: 'full' }]);
    const pending = await t.req('POST', `/v1/staff/etransfers/${reference}/apply`, t.farah, { idempotencyKey: t.key(), billCAD: 550 });
    expect(pending.statusCode).toBe(409);
    expect(errorEnvelopeSchema.parse(pending.json()).error.code).toBe('ETRANSFER_PENDING');
    await t.req('POST', `/v1/staff/etransfers/${reference}/confirm`, t.farah, { amountReceivedCAD: 550 });
    const r = depositApplyResultSchema.parse((await t.req('POST', `/v1/staff/etransfers/${reference}/apply`, t.farah, { idempotencyKey: t.key(), billCAD: 500 })).json());
    expect(r.settlement).toMatchObject({ appliedCAD: 500, creditCAD: 50 });
  });
});

describe('refunds of a financed payment (PAYMENT-RULES §2, D-QA-53, D-QA-62)', () => {
  it('NF-93: a payment in full or over time is refunded as a "payment", not a "deposit"', async () => {
    const t = await setup();
    const maria = await t.signIn(MARIA, { name: ['Maria', 'Chen'] });
    const nina = await t.signIn(NINA, { name: ['Nina', 'Patel'] });
    await t.payFull(maria);
    await t.payFinanced(nina);
    for (const token of [maria, nina]) {
      const id = (await t.mine(token)).deposits[0]!.id;
      expect((await t.req('POST', `/v1/staff/deposits/${id}/refund`, t.farah, { idempotencyKey: t.key() })).json()).toMatchObject({ refund: 'provider_succeeded' });
    }
    expect((await t.db.query<{ reason: string }>('SELECT reason FROM refunds')).map((r) => r.reason)).toEqual(['Payment refunded by the clinic', 'Payment refunded by the clinic']);
  });

  it('a full refund returns everything charged, the fee included ($1,064.15), and the result and notice say that amount', async () => {
    const t = await setup();
    const nina = await t.signIn(NINA, { name: ['Nina', 'Patel'] });
    await t.payFinanced(nina);
    const id = (await t.mine(nina)).deposits[0]!.id;
    const r = depositRefundResultSchema.parse((await t.req('POST', `/v1/staff/deposits/${id}/refund`, t.farah, { idempotencyKey: t.key() })).json());
    expect(r).toMatchObject({ refund: 'provider_succeeded', amountCAD: 1064.15, deposit: { status: 'refunded', amountCAD: 1000, refundedCAD: 1064.15 } });
    const [n] = await t.notes('refund_status');
    expect(renderChannels('refund_status', n!.data)!.push.body).toBe('Your $1,064.15 refund is on its way. It can take 5 to 10 business days to show.');
  });

  it('a partial refund of the difference returns only the price difference; the fee stays and the credit goes down by it', async () => {
    const t = await setup();
    const nina = await t.signIn(NINA, { name: ['Nina', 'Patel'] });
    const { attemptId } = await t.payFinanced(nina);
    const id = (await t.mine(nina)).deposits[0]!.id;
    // Nothing went to credit yet: there is no difference to refund.
    expect((await t.req('POST', `/v1/staff/deposits/${id}/refund`, t.farah, { amountCAD: 100, idempotencyKey: t.key() })).statusCode).toBe(409);
    await t.apply(id, 900);
    expect((await t.req('POST', `/v1/staff/deposits/${id}/refund`, t.farah, { amountCAD: 100.01, idempotencyKey: t.key() })).statusCode).toBe(409);
    const r = depositRefundResultSchema.parse((await t.req('POST', `/v1/staff/deposits/${id}/refund`, t.farah, { amountCAD: 100, idempotencyKey: t.key() })).json());
    expect(r).toMatchObject({ refund: 'provider_succeeded', amountCAD: 100 });
    expect((await t.db.query<{ amount_cents: number }>('SELECT amount_cents FROM refunds WHERE attempt_id = $1', [attemptId])).map((x) => x.amount_cents)).toEqual([10_000]);
    expect(await t.creditOf(nina)).toBe(0);
    expect((await t.mine(nina)).deposits[0]).toMatchObject({ status: 'applied', feeCAD: 64.15 });
  });
});

describe('e-Transfer expiry wording (PAYMENT-RULES §4)', () => {
  it('NTF-14 from the expiry job says "We haven’t matched your e-Transfer yet"; staff "Not received" keeps today’s text', async () => {
    const t = await setup();
    const maria = await t.signIn(MARIA, { name: ['Maria', 'Chen'] });
    const o = orderSchema.parse((await t.order(maria, [], 'deposit')).json());
    const { reference } = etransferStartSchema.parse((await t.req('POST', `/v1/prepay/orders/${o.id}/etransfer`, maria, {})).json());
    await t.req('POST', `/v1/prepay/etransfer/${reference}/sent`, maria, {});
    t.clock.t += 25 * 60 * MINUTE;
    expect(await expireEtransfers(t.db, t.clock.t)).toEqual([reference]);
    const [n] = await t.notes('NTF-14.etransfer_not_received');
    const c = renderChannels('NTF-14.etransfer_not_received', n!.data)!;
    expect(c.push).toEqual({
      title: 'We haven’t matched your e-Transfer yet',
      body: `If you’ve sent ${reference}, you don’t need to do anything. The clinic checks e-Transfers every day and will confirm it. If you haven’t, pay another way in the app.`,
    });
    expect(c.email.subject).toBe('We haven’t matched your e-Transfer yet');
    expect(renderChannels('NTF-14.etransfer_not_received', { reference })!.push.title).toBe('e-Transfer not received');
  });
});

describe('STF-46 save (PUT /v1/staff/settings/prepay, PAYMENT-RULES §2, §6)', () => {
  const base = (prepay: Prepay) => ({
    enabled: prepay.enabled,
    amountCAD: prepay.amountCAD,
    methods: prepay.methods,
    etransfer: { ...prepay.etransfer, email: prepay.etransfer.email ?? null },
    remindUnbookedDays: prepay.remindUnbookedDays,
  });

  it('saves Pay in full and Pay over time with the fee; refuses a rate over 15%, more than 2 decimals or a fixed fee over $10; an older app keeps what is stored', async () => {
    const t = await setup();
    const boot = async () => settingsBootstrapSchema.parse((await t.req('GET', '/v1/settings')).json());
    const before = await boot();
    const put = (prepay: object, version: number) => t.req('PUT', '/v1/staff/settings/prepay', t.olivia, { version, prepay });
    const financing = { ...before.settings.prepay.financing, offerFromCAD: 400, highlightFromCAD: 600, fee: { enabled: true, percent: 5.75, fixedCAD: 0.3 } };
    for (const [fee, field] of [
      [{ enabled: true, percent: 15.01, fixedCAD: 0 }, 'prepay.financing.fee.percent'],
      [{ enabled: true, percent: 2.555, fixedCAD: 0 }, 'prepay.financing.fee.percent'],
      [{ enabled: true, percent: 6, fixedCAD: 10.01 }, 'prepay.financing.fee.fixedCAD'],
    ] as const) {
      const bad = await put({ ...base(before.settings.prepay), financing: { ...financing, fee } }, before.version);
      expect(bad.statusCode).toBe(422);
      expect(bad.json().error).toMatchObject({ code: 'validation_failed', field });
    }
    const ok = await put({ ...base(before.settings.prepay), payInFull: { enabled: true, card: true, wallets: false, etransfer: true }, financing }, before.version);
    expect(ok.statusCode).toBe(200);
    const after = await boot();
    expect(after.settings.prepay).toMatchObject({ payInFull: { wallets: false }, financing, financingMinCAD: 400 });
    // An STF-46 from before NANO-17 sends financingMinCAD and no financing: the stored values stay.
    const old = await put({ ...base(after.settings.prepay), financingMinCAD: 900 }, after.version);
    expect(old.statusCode).toBe(200);
    expect((await boot()).settings.prepay.financing).toEqual(financing);
  });
});

describe('no cancellation or no-show fee copy (PAYMENT-RULES §5, D-QA-62, QA-GATE C)', () => {
  it('a grep of apps/ for "cancellation fee", "no-show fee" and "keep the deposit" finds nothing customer-facing (only the "No … fees" negations)', () => {
    const APPS = fileURLToPath(new URL('../../../', import.meta.url));
    const hits: string[] = [];
    const walk = (dir: string) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        if (['node_modules', 'dist', '.expo', 'android', 'ios', 'assets'].includes(e.name)) continue;
        const p = join(dir, e.name);
        if (e.isDirectory()) walk(p);
        // Tests quote the old text on purpose; 0021 / 0023 carry the replaced 0021 policy only as their guard.
        else if (/\.(ts|tsx|json|sql)$/.test(e.name) && !/\.test\.tsx?$/.test(e.name))
          readFileSync(p, 'utf8')
            .split('\n')
            .forEach((line, i) => {
              const text = line.replace(/We kindly ask that you cancel[^"]*running smoothly\./g, '');
              for (const m of text.matchAll(/(.{0,4})(cancellation fees?|no-show fees?|keep the deposit)/gi)) if (!/no $/i.test(m[1]!)) hits.push(`${p}:${i + 1}: ${m[0]}`);
            });
      }
    };
    walk(APPS);
    expect(hits).toEqual([]);
  });
});

describe('old clients (QA-GATE G)', () => {
  it('an app from before NANO-17 still parses the new bootstrap: payInFull and financing are extra keys, financingMinCAD is still sent', async () => {
    const t = await setup();
    const body = (await t.req('GET', '/v1/settings')).json();
    // NANO-16's prepay shape: financingMinCAD required, no payInFull / financing.
    const nano16Prepay = z.object({
      enabled: z.boolean(),
      amountCAD: z.number(),
      methods: z.object({ card: z.boolean(), wallets: z.boolean(), klarna: z.boolean(), affirm: z.boolean() }),
      etransfer: z.object({ enabled: z.boolean(), email: z.string().nullable(), gate: z.enum(['confirm', 'none']), expireDays: z.number().int() }),
      financingMinCAD: z.number(),
      remindUnbookedDays: z.number().int(),
    });
    expect(nano16Prepay.parse(body.settings.prepay)).toMatchObject({ financingMinCAD: 500, amountCAD: 25 });
    expect(z.object({ on: z.boolean(), minCAD: z.number() }).parse(body.settings.financingLine)).toBeTruthy();
    // And a NANO-17 app reading an older (NANO-16) bootstrap gets the defaults.
    const legacy = { ...body, settings: { ...body.settings, prepay: nano16Prepay.parse(body.settings.prepay) } };
    expect(settingsBootstrapSchema.parse(legacy).settings.prepay.financing).toEqual(FINANCING_DEFAULTS);
  });
});
