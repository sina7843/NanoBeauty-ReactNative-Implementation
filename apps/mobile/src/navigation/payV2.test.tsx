import type { Attempt, Catalog, DepositInstrument, MethodOption, Order, PrepayChoices, PrepayStatus, Receipt } from '@nano/contracts';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Clipboard from 'expo-clipboard';
import * as WebBrowser from 'expo-web-browser';
import * as SecureStore from 'expo-secure-store';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { join } from 'node:path';
import { prepaySchema } from '@nano/contracts';
import { basket } from '../booking/basket';

// NANO-17 phase 2: three ways to pay on the real screens (PAY-12, PAY-01 ctx full/financed/package, PAY-05, PAY-09, PAY-10, WAL-14, TRT-05).

jest.mock('expo-application', () => ({ nativeApplicationVersion: '1.0.0', applicationId: 'com.nanobeauty.app.dev' }));
jest.mock('expo-web-browser', () => ({ openBrowserAsync: jest.fn(async () => ({ type: 'dismiss' })) }));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true) }));
jest.mock('../config/env', () => ({ getEnv: () => ({ appVariant: 'development', apiUrl: 'http://api.test' }) }));
let mockPrepayOn = true;
let mockGate: 'confirm' | 'none' = 'confirm';
// NF-84: registered name / GST number on the receipt.
let mockClinicLegal: { legalName?: string | null; gstNumber?: string | null } = {};
// D-QA-57: global switches as shipped (card on, the rest off).
const METHODS_OFF = { card: true, applePay: false, googlePay: false, klarna: false, affirm: false };
let mockPaymentMethods = { ...METHODS_OFF };
jest.mock('../settings/useSettings', () => ({
  useSettings: () => ({
    data: {
      data: {
        settings: {
          bookingMode: 'handoff',
          freeChangeHours: 24,
          consultation: { priceCAD: 20, credited: true },
          financingLine: { on: true },
          clinicHours: null,
          ratingLine: { on: false, source: 'Fresha' },
          sample: true,
          paymentMethods: mockPaymentMethods,
          prepay: {
            enabled: mockPrepayOn,
            amountCAD: 50,
            methods: { card: false, wallets: false, klarna: false, affirm: false },
            payInFull: { enabled: true, card: true, wallets: true, etransfer: true },
            financing: { enabled: true, klarna: true, affirm: true, offerFromCAD: 500, highlightFromCAD: 500, fee: { enabled: true, percent: 6, fixedCAD: 0.3 } },
            etransfer: { enabled: true, email: 'payments@nanobeauty.ca', gate: mockGate, expireDays: 3 },
            remindUnbookedDays: 2,
          },
        },
        clinic: { name: 'Nano Beauty', timezone: 'America/Vancouver', phone: '604-555-0100', address: '555 6th St #130', supportReplyTime: '1 business day', ...mockClinicLegal },
      },
    },
    isPending: false,
    isError: false,
    refetch: jest.fn(),
  }),
}));

const APP_DIR = join(__dirname, '../app');
jest.setTimeout(60_000);

const ORDER_ID = '1b5c3e1a-4d2f-4a6b-9c8d-7e6f5a4b3c2d';
const ATTEMPT_ID = '2b5c3e1a-4d2f-4a6b-9c8d-7e6f5a4b3c2d';
const base = { aliases: [], concerns: [], description: null, durationLabel: null, perArea: false, areas: null, photo: null, professionals: [], faq: [], suitabilityArticle: null, sample: true, status: 'live' as const, care: [] };
const catalog: Catalog = {
  categories: [],
  concerns: [],
  professionals: [],
  services: [
    { ...base, id: 'svc_hifu', categoryId: 'c', name: '12D HIFU', price: { kind: 'from', amount: 250 }, durationLabel: '60 min', durationMin: 60 },
    { ...base, id: 'svc_sqt', categoryId: 'c', name: 'Biomicroneedling SQT', price: { kind: 'fixed', amount: 350 }, durationLabel: '60 min', durationMin: 60 },
    {
      ...base,
      id: 'svc_laser',
      categoryId: 'laser',
      name: 'Laser Hair Removal',
      price: { kind: 'perUnit', amount: 50, unit: 'per area' },
      durationMin: 20,
      perArea: true,
      areas: { women: [{ name: 'Upper lip', price: 50, kind: 'fixed' }], men: [{ name: 'Beard', price: 75, kind: 'fixed' }], maxAreasPerVisit: 4 },
    },
  ],
};
const depositOrder = (over: Partial<Order> = {}): Order => ({
  id: ORDER_ID,
  reference: 'NB-O-1A2B3C',
  kind: 'deposit',
  title: 'Booking deposit',
  detail: '12D HIFU',
  amountCents: 5000,
  status: 'pending',
  createdAt: '2026-12-10T22:00:00.000Z',
  ...over,
});
const attempt = (status: Attempt['status'], over: Partial<Attempt> = {}): Attempt => ({
  id: ATTEMPT_ID,
  reference: 'R-10482',
  orderId: ORDER_ID,
  method: 'card',
  status,
  redirectUrl: null,
  methodLabel: status === 'succeeded' ? 'Visa •••• 4242' : null,
  failureReason: status === 'declined' ? 'declined' : null,
  ...over,
});
const status = (over: Partial<PrepayStatus> = {}): PrepayStatus => ({ required: true, state: 'needs_payment', amountCAD: 50, ...over });
/** PAY-12: the API's answer for a basket. Default = the clinic's deposit (e-Transfer only) for a not-exact HIFU. */
const choicesFor = (over: Partial<PrepayChoices> = {}): PrepayChoices => ({
  lines: [{ serviceId: 'svc_hifu', label: '12D HIFU', priceCAD: 250, exact: false }],
  exactCAD: null,
  skipPayment: false,
  reason: 'notexact',
  choices: [{ plan: 'deposit', amountCAD: 50, valueCAD: 50, highlighted: false, methods: ['etransfer'] }],
  ...over,
});
const METHODS = `GET /v1/orders/${ORDER_ID}/methods?platform=ios`;
const depositMethods: MethodOption[] = [
  { method: 'apple_pay', available: true, note: null },
  { method: 'card', available: true, note: null },
  { method: 'etransfer', available: true, note: null },
];

type Reply = { status: number; body?: unknown };
type Route = (body: Record<string, unknown>) => Reply;
let calls: { key: string; body: Record<string, unknown> }[];
const envelope = (code: string) => ({ error: { code, message: code, requestId: 'req-1' } });

function scriptApi(extra: Record<string, Route> = {}, { prepay = status(), wallet = [] as unknown[] } = {}) {
  calls = [];
  const routes: Record<string, Route> = {
    'GET /v1/catalog': () => ({ status: 200, body: catalog }),
    'GET /v1/me': () => ({
      status: 200,
      body: { customer: { id: 'c1', phone: '+16045550123', firstName: 'Maria', lastName: 'Chen', email: null }, consents: [], roles: [], permissions: [], next: 'done', sessionExpiresAt: '2099-01-01T00:00:00.000Z' },
    }),
    'GET /v1/content/home': () => ({ status: 404, body: envelope('not_found') }),
    'GET /v1/prepay/status': () => ({ status: 200, body: prepay }),
    'POST /v1/prepay/choices': () => ({ status: 200, body: choicesFor() }),
    'GET /v1/wallet': () => ({ status: 200, body: { instruments: wallet, asOf: '2026-12-10T22:00:00.000Z' } }),
    [`GET /v1/orders/${ORDER_ID}`]: () => ({ status: 200, body: depositOrder() }),
    ...extra,
  };
  global.fetch = jest.fn(async (url: string, init: { method?: string; body?: string }) => {
    const key = `${init.method ?? 'GET'} ${url.replace('http://api.test', '')}`;
    const body = init.body ? JSON.parse(init.body) : {};
    calls.push({ key, body });
    const r = routes[key]?.(body) ?? { status: 404, body: envelope('not_found') };
    return new Response(r.body === undefined ? null : JSON.stringify(r.body), { status: r.status, headers: { 'content-type': 'application/json' } });
  }) as unknown as typeof fetch;
}

async function signIn() {
  await SecureStore.setItemAsync(
    'nano.session.v2',
    JSON.stringify({ accessToken: 'acc', refreshToken: 'ref', accessExpiresAt: '2099-01-01T00:00:00.000Z', sessionExpiresAt: '2099-01-01T00:00:00.000Z' }),
  );
}

beforeEach(async () => {
  mockPrepayOn = true;
  mockGate = 'confirm';
  mockClinicLegal = {};
  mockPaymentMethods = { ...METHODS_OFF };
  jest.mocked(WebBrowser.openBrowserAsync).mockClear();
  jest.mocked(Clipboard.setStringAsync).mockClear();
  await AsyncStorage.clear();
  await SecureStore.deleteItemAsync('nano.session.v2');
  basket.clear();
});

const EMAIL = 'payments@nanobeauty.ca';
const hifuLine = { serviceId: 'svc_hifu', label: '12D HIFU', priceCAD: 550, exact: true };
const bigChoices = choicesFor({
  lines: [hifuLine],
  exactCAD: 1000,
  reason: null,
  choices: [
    { plan: 'financed', amountCAD: 1064.15, valueCAD: 1000, highlighted: true, methods: ['klarna', 'affirm'] },
    // NF-42: the API's order; the card reads in the board's order.
    { plan: 'full', amountCAD: 1000, valueCAD: 1000, highlighted: false, methods: ['apple_pay', 'google_pay', 'card', 'etransfer'] },
    { plan: 'deposit', amountCAD: 50, valueCAD: 50, highlighted: false, methods: ['etransfer'] },
  ],
});
const radios = () => screen.getAllByRole('radio').map((r) => String(r.props.accessibilityLabel));
const planOrder = (plan: 'full' | 'financed', over: Partial<Order> = {}): Order =>
  depositOrder({ plan, title: plan === 'full' ? 'Paid in full' : 'Paying over time', detail: '12D HIFU · Full face', amountCents: plan === 'full' ? 55000 : 100000, ...(plan === 'financed' ? { chargedCents: 106415 } : {}), ...over });

describe('NANO-17 PAY-12 How would you like to pay? (QA-GATE C: PAYMENT-RULES §1)', () => {
  it('big basket: Pay over time first and tinted with "Spread the cost" and the fee-inclusive amount, then Pay in full, then the deposit', async () => {
    await signIn();
    basket.ensure('svc_hifu');
    scriptApi({ 'POST /v1/prepay/choices': () => ({ status: 200, body: bigChoices }) });
    renderRouter(APP_DIR, { initialUrl: '/pay/choose' });
    expect(await screen.findByText('How would you like to pay?')).toBeTruthy();
    await waitFor(() => expect(screen.getAllByRole('radio')).toHaveLength(3));
    const [first, second, third] = radios();
    expect(first).toMatch(/^Spread the cost, Pay over time, \$1,064\.15, Split \$1,064\.15 with Klarna or Affirm\. They show your plan before you agree\.$/);
    expect(second).toBe('Pay in full now, $1,000.00, Card, Apple Pay, Google Pay or Interac e-Transfer.');
    expect(third).toBe('Pay a $50 deposit, $50.00, By Interac e-Transfer. You pay the rest at the clinic.');
    expect(screen.getAllByText('Spread the cost')).toHaveLength(1);
    expect(screen.getAllByRole('radio')[0]!.props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.getAllByRole('radio')[1]!.props.accessibilityState).toMatchObject({ checked: false });
    // No fee wording before payment, and the footer line replaces the old "Later cancellations" copy.
    expect(screen.queryByText(/processing fee/i)).toBeNull();
    expect(screen.getByText('No cancellation fees. If you change or cancel, your payment stays in your Wallet as clinic credit.')).toBeTruthy();
    expect(calls.find((c) => c.key === 'POST /v1/prepay/choices')!.body).toEqual({ items: [{ serviceId: 'svc_hifu' }] });
  });

  it('NF-22: a 409 CHOICE_NOT_OFFERED says why and reads the choices again', async () => {
    await signIn();
    basket.ensure('svc_hifu');
    scriptApi({
      'POST /v1/prepay/choices': () => ({ status: 200, body: bigChoices }),
      'POST /v1/prepay/orders': () => ({ status: 409, body: { error: { code: 'CHOICE_NOT_OFFERED', message: 'x', requestId: 'req-1' } } }),
    });
    renderRouter(APP_DIR, { initialUrl: '/pay/choose' });
    await waitFor(() => expect(screen.getAllByRole('radio')).toHaveLength(3));
    fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    expect(await screen.findByText('That way to pay isn’t offered for this visit. Choose another.')).toBeTruthy();
    expect(screen.queryByText('Something went wrong')).toBeNull();
    await waitFor(() => expect(calls.filter((c) => c.key === 'POST /v1/prepay/choices').length).toBeGreaterThanOrEqual(2));
  });

  it('Hydrafacial $175 (small): the deposit then Pay in full, no Pay over time', async () => {
    await signIn();
    basket.ensure('svc_hifu');
    scriptApi({
      'POST /v1/prepay/choices': () => ({
        status: 200,
        body: choicesFor({
          lines: [{ serviceId: 'svc_hifu', label: 'Hydrafacial', priceCAD: 175, exact: true }],
          exactCAD: 175,
          reason: null,
          choices: [
            { plan: 'deposit', amountCAD: 50, valueCAD: 50, highlighted: false, methods: ['etransfer'] },
            { plan: 'full', amountCAD: 175, valueCAD: 175, highlighted: false, methods: ['card', 'etransfer'] },
          ],
        }),
      }),
    });
    renderRouter(APP_DIR, { initialUrl: '/pay/choose' });
    await waitFor(() => expect(screen.getAllByRole('radio')).toHaveLength(2));
    expect(radios()[0]).toMatch(/^Pay a \$50 deposit/);
    expect(radios()[1]).toMatch(/^Pay in full now, \$175\.00/);
    expect(screen.queryByText('Pay over time')).toBeNull();
    expect(screen.queryByText('Spread the cost')).toBeNull();
  });

  it('not exact: the info banner and the deposit only', async () => {
    await signIn();
    basket.ensure('svc_hifu');
    scriptApi();
    renderRouter(APP_DIR, { initialUrl: '/pay/choose' });
    expect(await screen.findByText('Some prices are set at your consultation, so we take a $50 deposit now and you pay the rest at the clinic.')).toBeTruthy();
    expect(screen.getAllByRole('radio')).toHaveLength(1);
    expect(screen.queryByText('Pay in full now')).toBeNull();
  });

  it('"Not sure yet" (empty basket): the body text, the deposit only, and an empty items list is sent', async () => {
    await signIn();
    basket.ensure('svc_hifu');
    scriptApi({ 'POST /v1/prepay/choices': () => ({ status: 200, body: choicesFor({ lines: [], reason: 'notsure' }) }) });
    renderRouter(APP_DIR, { initialUrl: '/pay/choose?notsure=1' });
    expect(await screen.findByText('Not sure what to book yet? Hold a visit with a deposit and choose with the clinic. A consultation is the usual first step.')).toBeTruthy();
    expect(screen.getAllByRole('radio')).toHaveLength(1);
    expect(screen.queryByText(/Some prices are set at your consultation/)).toBeNull();
    expect(calls.find((c) => c.key === 'POST /v1/prepay/choices')!.body).toEqual({ items: [] });
  });

  it('an exact total at or below the deposit: Pay in full only', async () => {
    await signIn();
    basket.ensure('svc_hifu');
    scriptApi({
      'POST /v1/prepay/choices': () => ({
        status: 200,
        body: choicesFor({ lines: [{ serviceId: 'svc_hifu', label: 'Brow tinting', priceCAD: 25, exact: true }], exactCAD: 25, reason: null, choices: [{ plan: 'full', amountCAD: 25, valueCAD: 25, highlighted: false, methods: ['card', 'etransfer'] }] }),
      }),
    });
    renderRouter(APP_DIR, { initialUrl: '/pay/choose' });
    await waitFor(() => expect(screen.getAllByRole('radio')).toHaveLength(1));
    expect(radios()[0]).toMatch(/^Pay in full now, \$25\.00/);
    expect(screen.queryByText(/deposit/)).toBeNull();
  });

  it('Continue: the deposit with e-Transfer as its only method goes straight to PAY-10 with its order', async () => {
    await signIn();
    basket.ensure('svc_hifu');
    scriptApi({ 'POST /v1/prepay/choices': () => ({ status: 200, body: bigChoices }), 'POST /v1/prepay/orders': () => ({ status: 200, body: depositOrder() }) });
    const router = renderRouter(APP_DIR, { initialUrl: '/pay/choose' });
    await waitFor(() => expect(screen.getAllByRole('radio')).toHaveLength(3));
    fireEvent.press(screen.getAllByRole('radio')[2]!);
    fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(router.getPathname()).toBe('/pay/etransfer'));
    expect(router.getSearchParams()).toMatchObject({ order: ORDER_ID });
    expect(calls.find((c) => c.key === 'POST /v1/prepay/orders')!.body).toMatchObject({ items: [{ serviceId: 'svc_hifu' }], plan: 'deposit', idempotencyKey: expect.any(String) });
  });

  it.each([
    ['full', 1],
    ['financed', 0],
  ] as const)('Continue: %s → PAY-01 with that plan’s order', async (plan, index) => {
    await signIn();
    basket.ensure('svc_hifu');
    scriptApi({
      'POST /v1/prepay/choices': () => ({ status: 200, body: bigChoices }),
      'POST /v1/prepay/orders': () => ({ status: 200, body: planOrder(plan) }),
      [METHODS]: () => ({ status: 200, body: { order: planOrder(plan), methods: [{ method: 'card', available: true, note: null }] } }),
    });
    const router = renderRouter(APP_DIR, { initialUrl: '/pay/choose' });
    await waitFor(() => expect(screen.getAllByRole('radio')).toHaveLength(3));
    fireEvent.press(screen.getAllByRole('radio')[index]!);
    fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(router.getPathname()).toBe('/pay/method'));
    expect(calls.filter((c) => c.key === 'POST /v1/prepay/orders').map((c) => c.body.plan)).toEqual([plan]);
    expect(router.getSearchParams()).toMatchObject({ order: ORDER_ID });
    expect(await screen.findByText(plan === 'full' ? 'Pay in full' : 'Pay over time')).toBeTruthy();
  });

  it('a deposit that card can pay goes to PAY-01', async () => {
    await signIn();
    basket.ensure('svc_hifu');
    scriptApi({
      'POST /v1/prepay/choices': () => ({ status: 200, body: choicesFor({ choices: [{ plan: 'deposit', amountCAD: 50, valueCAD: 50, highlighted: false, methods: ['card', 'etransfer'] }] }) }),
      'POST /v1/prepay/orders': () => ({ status: 200, body: depositOrder() }),
      [METHODS]: () => ({ status: 200, body: { order: depositOrder(), methods: depositMethods } }),
    });
    const router = renderRouter(APP_DIR, { initialUrl: '/pay/choose' });
    fireEvent.press(await screen.findByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(router.getPathname()).toBe('/pay/method'));
  });

  it('skipPayment (a $0 basket): no payment step, straight to BKG-08', async () => {
    await signIn();
    basket.ensure('svc_hifu');
    scriptApi({ 'POST /v1/prepay/choices': () => ({ status: 200, body: choicesFor({ skipPayment: true, exactCAD: 0, reason: null, choices: [] }) }) });
    const router = renderRouter(APP_DIR, { initialUrl: '/pay/choose' });
    await waitFor(() => expect(router.getPathname()).toBe('/book/fresha'));
  });

  it('a customer holding an unused prepayment never sees PAY-12: straight to BKG-08, no choices call', async () => {
    await signIn();
    basket.ensure('svc_hifu');
    scriptApi({}, { prepay: status({ state: 'paid' }) });
    const router = renderRouter(APP_DIR, { initialUrl: '/pay/choose' });
    await waitFor(() => expect(router.getPathname()).toBe('/book/fresha'));
    expect(calls.some((c) => c.key === 'POST /v1/prepay/choices')).toBe(false);
  });

  it('error state: a failed choices call shows the retry banner; retry reads them again', async () => {
    await signIn();
    basket.ensure('svc_hifu');
    let n = 0;
    scriptApi({ 'POST /v1/prepay/choices': () => (++n === 1 ? { status: 400, body: envelope('bad_request') } : { status: 200, body: choicesFor() }) });
    renderRouter(APP_DIR, { initialUrl: '/pay/choose' });
    fireEvent.press(await screen.findByRole('button', { name: 'Try again' }, { timeout: 8000 }));
    await waitFor(() => expect(screen.getAllByRole('radio')).toHaveLength(1));
  });

  it('BKG-01 "Not sure yet? Hold a visit with a $50 deposit" → BKG-12 → PAY-12 with an empty basket', async () => {
    await signIn();
    scriptApi({ 'POST /v1/prepay/choices': () => ({ status: 200, body: choicesFor({ lines: [], reason: 'notsure' }) }) });
    const router = renderRouter(APP_DIR, { initialUrl: '/book/service' });
    fireEvent.press(await screen.findByRole('link', { name: 'Not sure yet? Hold a visit with a $50 deposit' }));
    await waitFor(() => expect(router.getPathname()).toBe('/book/how-it-works'));
    fireEvent.press(await screen.findByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(router.getPathname()).toBe('/pay/choose'));
    expect(await screen.findByText(/Not sure what to book yet\?/)).toBeTruthy();
    expect(calls.find((c) => c.key === 'POST /v1/prepay/choices')!.body).toEqual({ items: [] });
  });

  it('prepay off: BKG-01 → BKG-12 → BKG-08 exactly as before (today’s copy, no prepay call, no PAY-12) (QA-GATE G)', async () => {
    mockPrepayOn = false;
    await signIn();
    scriptApi();
    const router = renderRouter(APP_DIR, { initialUrl: '/book/service?service=svc_hifu' });
    expect(screen.queryByText('Next, choose how you’d like to pay.')).toBeNull();
    fireEvent.press(await screen.findByRole('button', { name: 'Continue in Fresha' }));
    await waitFor(() => expect(router.getPathname()).toBe('/book/how-it-works'));
    expect(screen.getByText('1. Pick your treatment here')).toBeTruthy();
    expect(screen.getByText('Browse, compare prices and read what to expect.')).toBeTruthy();
    expect(screen.getByText('2. Choose a time in Fresha')).toBeTruthy();
    expect(screen.getByText('3. See it in Visits')).toBeTruthy();
    expect(screen.getByText('Assumption: depends on Fresha sharing bookings')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(router.getPathname()).toBe('/book/fresha'));
    expect(calls.some((c) => c.key.includes('/v1/prepay'))).toBe(false);
  });
});

describe('NANO-17 PAY-01 ctx full / financed / package', () => {
  it('ctx=financed: the header is what Klarna charges (fee included, no fee wording), Klarna and Affirm only, the finish-on-their-page line', async () => {
    await signIn();
    scriptApi({
      [METHODS]: () => ({
        status: 200,
        body: { order: planOrder('financed'), methods: [{ method: 'klarna', available: true, note: null, amountCents: 106415 }, { method: 'affirm', available: true, note: null, amountCents: 106415 }] },
      }),
    });
    renderRouter(APP_DIR, { initialUrl: `/pay/method?order=${ORDER_ID}` });
    expect(await screen.findByText('$1,064.15')).toBeTruthy();
    expect(screen.getByText('Pay over time')).toBeTruthy();
    expect(screen.queryByText('$1,000.00')).toBeNull();
    expect(screen.queryByText(/processing fee/i)).toBeNull();
    expect(screen.getByText('Choose a provider')).toBeTruthy();
    expect(screen.getByRole('radio', { name: /^Klarna/ })).toBeTruthy();
    expect(screen.getByRole('radio', { name: /^Affirm/ })).toBeTruthy();
    // NF-08: the board's row details.
    expect(screen.getByText('Pay in 4 or monthly. Klarna checks eligibility.')).toBeTruthy();
    expect(screen.getByText('Monthly payments. Affirm checks eligibility.')).toBeTruthy();
    expect(screen.queryByText('Debit or credit card')).toBeNull();
    expect(screen.getByText('You finish on Klarna’s or Affirm’s page. They check eligibility and show your plan before you agree.')).toBeTruthy();
    expect(screen.queryByText('Interac e-Transfer')).toBeNull();
  });

  it('ctx=full: the wallet button, card and the e-Transfer row (→ PAY-10 with the full order), the full amount in the header', async () => {
    await signIn();
    scriptApi({
      [METHODS]: () => ({
        status: 200,
        body: { order: planOrder('full'), methods: [{ method: 'apple_pay', available: true, note: null }, { method: 'card', available: true, note: null }, { method: 'etransfer', available: true, note: null }] },
      }),
    });
    const router = renderRouter(APP_DIR, { initialUrl: `/pay/method?order=${ORDER_ID}` });
    expect(await screen.findByText('$550.00')).toBeTruthy();
    expect(screen.getByText('Pay in full')).toBeTruthy();
    expect(screen.getByText('12D HIFU · Full face · if your plan changes on the day, the difference is settled at the clinic')).toBeTruthy();
    expect(screen.getByRole('radio', { name: /Debit or credit card/ })).toBeTruthy();
    expect(screen.queryByText('Only if card deposits are turned on')).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: /Interac e-Transfer/ }));
    await waitFor(() => expect(router.getPathname()).toBe('/pay/etransfer'));
    expect(router.getSearchParams()).toMatchObject({ order: ORDER_ID });
  });

  const pkg = (cents: number, title: string): Order => ({ id: ORDER_ID, reference: 'NB-O-1A2B3C', kind: 'package', title, detail: null, amountCents: cents, status: 'pending', createdAt: '2026-12-10T22:00:00.000Z' });

  it('ctx=package $1,299: the total follows the selected method ($1,299.00 card, $1,382.24 Klarna or Affirm)', async () => {
    await signIn();
    scriptApi({
      [METHODS]: () => ({
        status: 200,
        body: {
          order: pkg(129900, 'Biomicroneedling SQT · 4 sessions'),
          methods: [
            { method: 'card', available: true, note: null, amountCents: 129900 },
            { method: 'klarna', available: true, note: null, amountCents: 138224 },
            { method: 'affirm', available: true, note: null, amountCents: 138224 },
          ],
        },
      }),
    });
    renderRouter(APP_DIR, { initialUrl: `/pay/method?order=${ORDER_ID}` });
    expect(await screen.findByText('$1,299.00')).toBeTruthy();
    fireEvent.press(screen.getByRole('radio', { name: 'Klarna' }));
    expect(await screen.findByText('$1,382.24')).toBeTruthy();
    expect(screen.queryByText('$1,299.00')).toBeNull();
    fireEvent.press(screen.getByRole('radio', { name: /Debit or credit card/ }));
    expect(await screen.findByText('$1,299.00')).toBeTruthy();
  });

  it('ctx=package $330 (below $500): card only, no Klarna or Affirm and no "over $200" note', async () => {
    await signIn();
    scriptApi({ [METHODS]: () => ({ status: 200, body: { order: pkg(33000, 'Laser · Underarms · 6 sessions'), methods: [{ method: 'card', available: true, note: null, amountCents: 33000 }] } }) });
    renderRouter(APP_DIR, { initialUrl: `/pay/method?order=${ORDER_ID}` });
    expect(await screen.findByText('$330.00')).toBeTruthy();
    expect(screen.queryByText(/Klarna|Affirm|over \$/)).toBeNull();
    expect(screen.queryByTestId('pay-policy')).toBeNull();
  });
});

describe('NANO-17 PAY-05 / PAY-09 / PAY-10 / WAL-14 by plan', () => {
  const statusUrl = `/pay/status?attempt=${ATTEMPT_ID}&order=${ORDER_ID}`;

  it('PAY-05 ctx=full: "Paid in full" · $550.00 · Apple Pay', async () => {
    await signIn();
    scriptApi({
      [`GET /v1/orders/${ORDER_ID}`]: () => ({ status: 200, body: planOrder('full') }),
      [`GET /v1/payments/attempts/${ATTEMPT_ID}`]: () => ({ status: 200, body: attempt('succeeded', { method: 'apple_pay', methodLabel: 'Apple Pay' }) }),
    });
    renderRouter(APP_DIR, { initialUrl: statusUrl });
    expect(await screen.findByText('Paid in full')).toBeTruthy();
    expect(screen.getByText('$550.00 · Apple Pay')).toBeTruthy();
    expect(screen.getByText(/Next, pick your time in Fresha\. Your payment is saved in Wallet and applied at your visit\./)).toBeTruthy();
  });

  it('PAY-05 ctx=financed: "Klarna approved your plan" · the charged $1,064.15 · Klarna', async () => {
    await signIn();
    scriptApi({
      [`GET /v1/orders/${ORDER_ID}`]: () => ({ status: 200, body: planOrder('financed') }),
      [`GET /v1/payments/attempts/${ATTEMPT_ID}`]: () => ({ status: 200, body: attempt('succeeded', { method: 'klarna', methodLabel: null }) }),
    });
    renderRouter(APP_DIR, { initialUrl: statusUrl });
    expect(await screen.findByText('Klarna approved your plan')).toBeTruthy();
    expect(screen.getByText('$1,064.15 · Klarna')).toBeTruthy();
    expect(screen.getByText(/Klarna sends your payment plan by email\./)).toBeTruthy();
  });

  it('NF-10 PAY-07 ctx=other (financed left on Klarna): "Choose a method" and the tertiary "Cancel booking" → Home', async () => {
    await signIn();
    scriptApi({
      [`GET /v1/orders/${ORDER_ID}`]: () => ({ status: 200, body: planOrder('financed') }),
      [`GET /v1/payments/attempts/${ATTEMPT_ID}`]: () => ({ status: 200, body: attempt('cancelled', { method: 'klarna' }) }),
    });
    const router = renderRouter(APP_DIR, { initialUrl: statusUrl });
    expect(await screen.findByRole('button', { name: 'Choose a method' })).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Cancel booking' }));
    await waitFor(() => expect(router.getPathname()).toBe('/home'));
  });

  const receipt =(over: Partial<Receipt> = {}): Receipt => ({
    orderId: ORDER_ID,
    reference: 'R-10517',
    orderReference: 'NB-O-1A2B3C',
    status: 'paid',
    lines: [
      { label: '12D HIFU · Full face, RF microneedling', amountCents: 100000 },
      { label: 'Processing fee', amountCents: 6415, kind: 'fee' },
    ],
    taxIncludedCents: 5067,
    totalCents: 106415,
    plan: 'financed',
    valueCents: 100000,
    feeCents: 6415,
    methodLabel: 'Klarna',
    paidAt: '2026-09-12T23:05:00.000Z',
    refunds: [],
    sample: true,
    deposit: { status: 'unused' },
    ...over,
  });

  it('PAY-09 ctx=financed: price row + "Processing fee" row, GST included, "Total paid" = charged (the rows add up), "comes off your bill"', async () => {
    await signIn();
    scriptApi({ [`GET /v1/receipts/${ORDER_ID}`]: () => ({ status: 200, body: receipt() }) });
    renderRouter(APP_DIR, { initialUrl: `/pay/receipt/${ORDER_ID}` });
    expect(await screen.findByText('12D HIFU · Full face, RF microneedling')).toBeTruthy();
    expect(screen.getByLabelText('Processing fee, $64.15')).toBeTruthy();
    expect(screen.getByLabelText('12D HIFU · Full face, RF microneedling, $1,000.00')).toBeTruthy();
    expect(screen.getByLabelText('GST included, $50.67')).toBeTruthy();
    expect(screen.getByLabelText('Total paid, $1,064.15')).toBeTruthy();
    expect(1000_00 + 6415).toBe(106415);
    expect(screen.getByLabelText('Method, Klarna')).toBeTruthy();
    expect(screen.getByText('Unused')).toBeTruthy();
    expect(screen.getByText('$1,000.00 comes off your bill at your visit.')).toBeTruthy();
  });

  it('NF-84: PAY-09 prints the clinic name when no registered name is set', async () => {
    await signIn();
    scriptApi({ [`GET /v1/receipts/${ORDER_ID}`]: () => ({ status: 200, body: receipt() }) });
    renderRouter(APP_DIR, { initialUrl: `/pay/receipt/${ORDER_ID}` });
    expect(await screen.findByText('Nano Beauty · 555 6th St #130')).toBeTruthy();
    expect(screen.queryByText(/^GST no\./)).toBeNull();
  });

  it('NF-84: PAY-09 prints the registered business name and GST number when set', async () => {
    mockClinicLegal = { legalName: 'Nano Beauty Star Ltd.', gstNumber: '123456789 RT0001' };
    await signIn();
    scriptApi({ [`GET /v1/receipts/${ORDER_ID}`]: () => ({ status: 200, body: receipt() }) });
    renderRouter(APP_DIR, { initialUrl: `/pay/receipt/${ORDER_ID}` });
    expect(await screen.findByText('Nano Beauty Star Ltd. · 555 6th St #130')).toBeTruthy();
    expect(screen.getByText('GST no. 123456789 RT0001')).toBeTruthy();
    expect(screen.queryByText('Nano Beauty · 555 6th St #130')).toBeNull();
  });

  it('NF-12: a deposit refunded by e-Transfer says how it went back', async () => {
    await signIn();
    scriptApi({
      [`GET /v1/receipts/${ORDER_ID}`]: () => ({
        status: 200,
        body: receipt({ status: 'refunded', plan: 'deposit', method: 'etransfer', methodLabel: 'Interac e-Transfer', lines: [{ label: 'Booking deposit · 12D HIFU', amountCents: 5000 }], totalCents: 5000, feeCents: 0, valueCents: 5000, deposit: { status: 'refunded' }, refunds: [{ reference: 'RF-1A2B3C', amountCents: 5000, status: 'succeeded', createdAt: '2026-09-13T18:00:00.000Z' }] }),
      }),
    });
    renderRouter(APP_DIR, { initialUrl: `/pay/receipt/${ORDER_ID}` });
    expect(await screen.findByText('Refunded by Interac e-Transfer')).toBeTruthy();
    expect(screen.getByText('The clinic sent it to the email you paid from.')).toBeTruthy();
  });

  it('NF-58: while the provider refund is pending the status is "Refund in progress", never "Refunded"', async () => {
    await signIn();
    scriptApi({
      [`GET /v1/receipts/${ORDER_ID}`]: () => ({
        status: 200,
        body: receipt({ status: 'refunded', deposit: { status: 'refunded' }, refunds: [{ reference: 'RF-B89EFE', amountCents: 106415, status: 'pending', createdAt: '2026-09-13T18:00:00.000Z' }] }),
      }),
    });
    renderRouter(APP_DIR, { initialUrl: `/pay/receipt/${ORDER_ID}` });
    expect((await screen.findAllByText('Refund in progress')).length).toBeGreaterThan(0);
    expect(screen.queryByText('Refunded')).toBeNull();
    expect(screen.getByText('In progress')).toBeTruthy();
  });

  it('PAY-09: no fee row when the fee is 0 or absent', async () => {
    await signIn();
    scriptApi({ [`GET /v1/receipts/${ORDER_ID}`]: () => ({ status: 200, body: receipt({ lines: [{ label: '12D HIFU · Full face', amountCents: 55000 }], totalCents: 55000, plan: 'full', valueCents: 55000, feeCents: 0, methodLabel: 'Apple Pay' }) }) });
    renderRouter(APP_DIR, { initialUrl: `/pay/receipt/${ORDER_ID}` });
    expect(await screen.findByText('12D HIFU · Full face')).toBeTruthy();
    expect(screen.queryByText('Processing fee')).toBeNull();
    expect(screen.getByText('$550.00 comes off your bill at your visit.')).toBeTruthy();
  });

  it('PAY-10 plan=full: overline "Pay in full", $550.00 and the 1-day expiry line', async () => {
    await signIn();
    scriptApi({ [`POST /v1/prepay/orders/${ORDER_ID}/etransfer`]: () => ({ status: 200, body: { reference: 'NB-3P9X', amountCAD: 550, email: EMAIL, autodeposit: true, plan: 'full' } }) });
    renderRouter(APP_DIR, { initialUrl: `/pay/etransfer?order=${ORDER_ID}` });
    expect(await screen.findByText('Pay in full')).toBeTruthy();
    expect(screen.getAllByText('$550.00').length).toBeGreaterThan(0);
    expect(screen.getByText('Send it within 3 days, or the request is cancelled. The clinic checks e-Transfers every day.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Choose another way to pay' })).toBeTruthy();
  });

  const walDeposit = (over: Partial<DepositInstrument> = {}): DepositInstrument => ({ id: 'dep-9', amountCAD: 550, status: 'unused', serviceLabel: '12D HIFU · Full face', paidAt: '2026-09-10T21:14:00.000Z', method: 'apple_pay', reference: 'R-10600', methodLabel: 'Apple Pay', plan: 'full', ...over });
  const deposits = (d: DepositInstrument[]) => ({ 'GET /v1/wallet/deposits': () => ({ status: 200, body: { deposits: d, pending: null } }) });

  it('WAL-14 plan=full: "Paid in full" · $550.00 · Apple Pay and its "How it’s used" text', async () => {
    await signIn();
    scriptApi(deposits([walDeposit()]));
    renderRouter(APP_DIR, { initialUrl: '/wallet/deposits/dep-9' });
    expect((await screen.findAllByText('Paid in full')).length).toBeGreaterThan(0);
    expect(screen.getByText('$550.00')).toBeTruthy();
    expect(screen.getByLabelText('Paid with, Apple Pay')).toBeTruthy();
    expect(screen.getByText(/If your plan changes, anything over goes to your Wallet as clinic credit/)).toBeTruthy();
  });

  it('WAL-14 plan=financed refunded: "Paying over time" · the value $1,299.00 · "Refunded to Klarna · $1,382.24" (what went back)', async () => {
    await signIn();
    scriptApi(deposits([walDeposit({ plan: 'financed', amountCAD: 1299, feeCAD: 83.24, chargedCAD: 1382.24, refundedCAD: 1382.24, status: 'refunded', method: 'klarna', methodLabel: 'Klarna', serviceLabel: 'Biomicroneedling SQT' })]));
    renderRouter(APP_DIR, { initialUrl: '/wallet/deposits/dep-9' });
    expect((await screen.findAllByText('Paying over time')).length).toBeGreaterThan(0);
    expect(screen.getByText('$1,299.00')).toBeTruthy();
    expect(screen.getByText('Refunded to Klarna · $1,382.24')).toBeTruthy();
    expect(screen.getByText('Klarna updates your payment plan. It can take a few days.')).toBeTruthy();
  });

  it('WAL-14 pending e-Transfer (plan=full): its title and "You can pick your time in Fresha now."', async () => {
    mockGate = 'none';
    await signIn();
    scriptApi({ 'GET /v1/wallet/deposits': () => ({ status: 200, body: { deposits: [], pending: { reference: 'NB-3P9X', amountCAD: 550, serviceLabel: '12D HIFU · Full face', sentAt: '2026-09-10T21:20:00.000Z', plan: 'full' } } }) });
    renderRouter(APP_DIR, { initialUrl: '/wallet/deposits/NB-3P9X' });
    expect((await screen.findAllByText('Paid in full')).length).toBeGreaterThan(0);
    expect(screen.getByText('The clinic checks e-Transfers every day. You can pick your time in Fresha now. We’ll let you know when it arrives.')).toBeTruthy();
  });
});

describe('NANO-17 TRT-05 ways-to-pay line (from settings)', () => {
  const svc = (over: object) => ({ ...base, categoryId: 'c', durationLabel: '60 min', durationMin: 60, ...over });
  const trtCatalog: Catalog = {
    ...catalog,
    services: [
      svc({ id: 'svc_hifu12', name: '12D HIFU', price: { kind: 'from', amount: 150 }, areas: { women: [{ name: 'Full face', price: 550, kind: 'fixed' }, { name: 'Face and neck', price: 750, kind: 'fixed' }], men: [], maxAreasPerVisit: 3 } }),
      svc({ id: 'svc_hydra', name: 'Hydrafacial', price: { kind: 'fixed', amount: 175 } }),
      svc({ id: 'svc_meso', name: 'Mesotherapy', price: { kind: 'consultation' } }),
    ] as unknown as Catalog['services'],
  };
  const open = async (id: string) => {
    mockPaymentMethods = { card: true, applePay: false, googlePay: false, klarna: true, affirm: true };
    scriptApi({ 'GET /v1/catalog': () => ({ status: 200, body: trtCatalog }) });
    renderRouter(APP_DIR, { initialUrl: `/treatments/${id}` });
  };

  it('12D HIFU (exact area prices up to $750 ≥ $500): deposit, pay in full or pay over time with Klarna or Affirm', async () => {
    await open('svc_hifu12');
    expect(await screen.findByText('Pay a $50 deposit, pay in full, or pay over time with Klarna or Affirm.')).toBeTruthy();
  });

  it('Hydrafacial $175 (below $500): "Pay a $50 deposit or pay in full." and no provider named', async () => {
    await open('svc_hydra');
    expect(await screen.findByText('Pay a $50 deposit or pay in full.')).toBeTruthy();
    expect(screen.queryByText(/Klarna|Affirm/)).toBeNull();
  });

  it('a consultation-priced treatment: "Starts with a $20 consultation, taken off a treatment booked the same day"', async () => {
    await open('svc_meso');
    expect(await screen.findByText('Starts with a $20 consultation, taken off a treatment booked the same day')).toBeTruthy();
  });
});

describe('NANO-17 old-shape bootstrap (QA-GATE G)', () => {
  it('a cached prepay without payInFull/financing (and with the retired financingMinCAD) still parses, with the clinic defaults', () => {
    const old = { enabled: true, amountCAD: 50, methods: { card: true, wallets: true, klarna: true, affirm: true }, etransfer: { enabled: true, email: null, gate: 'confirm', expireDays: 3 }, financingMinCAD: 200, remindUnbookedDays: 2 };
    const parsed = prepaySchema.parse(old);
    expect(parsed.payInFull).toEqual({ enabled: true, card: true, wallets: true, etransfer: true });
    expect(parsed.financing).toMatchObject({ enabled: true, offerFromCAD: 500, highlightFromCAD: 500, fee: { enabled: true, percent: 0, fixedCAD: 0 } });
    expect(prepaySchema.parse({ ...old, financingMinCAD: undefined }).financingMinCAD).toBeUndefined();
  });
});
