import type { Attempt, Catalog, DepositInstrument, EtransferAttempt, Instrument, MethodOption, Order, PrepayChoices, PrepayStatus, Receipt } from '@nano/contracts';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Clipboard from 'expo-clipboard';
import * as WebBrowser from 'expo-web-browser';
import * as SecureStore from 'expo-secure-store';
import { fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';
import { themes } from '@nano/design-tokens';
import { join } from 'node:path';
import { StyleSheet } from 'react-native';
import { basket } from '../booking/basket';

// NANO-16 phase 4a: pay before booking on the real screens (BKG-01, BKG-10, BKG-12, PAY-01, PAY-05/06/07, PAY-09).
// Phase 4b: PAY-10, PAY-11, BKG-08 pay states, BKG-09 deposit lines, HOM-02 prepay card.

jest.mock('expo-application', () => ({ nativeApplicationVersion: '1.0.0', applicationId: 'com.nanobeauty.app.dev' }));
jest.mock('expo-web-browser', () => ({ openBrowserAsync: jest.fn(async () => ({ type: 'dismiss' })) }));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true) }));
jest.mock('../config/env', () => ({ getEnv: () => ({ appVariant: 'development', apiUrl: 'http://api.test' }) }));
let mockPrepayOn = true;
let mockGate: 'confirm' | 'none' = 'confirm';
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
        clinic: { name: 'Nano Beauty', timezone: 'America/Vancouver', phone: '604-555-0100', address: '555 6th St #130', supportReplyTime: '1 business day' },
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
const credit = (cents: number): Instrument => ({
  id: '4b5c3e1a-4d2f-4a6b-9c8d-7e6f5a4b3c2d',
  kind: 'credit',
  label: 'Clinic credit',
  source: 'clinic',
  status: 'active',
  balanceCents: cents,
  sessions: null,
  expiresAt: null,
  last4: null,
  role: 'owner',
  gift: null,
});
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

function scriptApi(extra: Record<string, Route> = {}, { prepay = status(), wallet = [] as Instrument[] } = {}) {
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

/** The route names inside the `pay` modal stack (as in wallet.test.tsx, R4-PAY-1). */
function payRoutes(state: unknown): string[] {
  type S = { routes?: { name: string; state?: S }[] } | undefined;
  const find = (s: S): string[] | null => {
    for (const r of s?.routes ?? []) {
      if (r.name === 'pay') return (r.state?.routes ?? []).map((x) => x.name);
      const inner = find(r.state);
      if (inner) return inner;
    }
    return null;
  };
  return find(state as S) ?? [];
}

/** BKG-01/10 wait for prepay status and Wallet before their button is enabled. */
async function pressWhenReady(name: string) {
  await waitFor(() => expect(screen.getByRole('button', { name }).props.accessibilityState).toMatchObject({ disabled: false }));
  fireEvent.press(screen.getByRole('button', { name }));
}

beforeEach(async () => {
  mockPrepayOn = true;
  mockGate = 'confirm';
  mockPaymentMethods = { ...METHODS_OFF };
  jest.mocked(WebBrowser.openBrowserAsync).mockClear();
  jest.mocked(Clipboard.setStringAsync).mockClear();
  await AsyncStorage.clear();
  await SecureStore.deleteItemAsync('nano.session.v2');
  basket.clear();
});

describe('NANO-16 booking route with pay before booking', () => {
  it('prepay off: today’s copy and route, and no prepay call at all', async () => {
    mockPrepayOn = false;
    await signIn();
    scriptApi();
    const router = renderRouter(APP_DIR, { initialUrl: '/book/service?service=svc_hifu' });
    fireEvent.press(await screen.findByRole('button', { name: 'Continue in Fresha' }));
    await waitFor(() => expect(router.getPathname()).toBe('/book/how-it-works'));
    expect(screen.getByText('1. Pick your treatment here')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(router.getPathname()).toBe('/book/fresha'));
    expect(calls.some((c) => c.key.includes('/v1/prepay'))).toBe(false);
    expect(screen.queryByText(/deposit now/)).toBeNull();
  });

  it('deposit: BKG-01 line → BKG-12 three new steps → PAY-12 → PAY-10 straight (e-Transfer is the only deposit method)', async () => {
    mockPaymentMethods = { card: true, applePay: true, googlePay: true, klarna: true, affirm: true };
    await signIn();
    scriptApi({ 'POST /v1/prepay/orders': () => ({ status: 200, body: depositOrder() }) });
    const router = renderRouter(APP_DIR, { initialUrl: '/book/service?service=svc_hifu' });
    expect(await screen.findByText('Next, choose how you’d like to pay.')).toBeTruthy();
    // NANO-17: BKG-01 no longer carries the "Sample prices" badge.
    expect(screen.queryByText('Sample prices')).toBeNull();
    await pressWhenReady('Continue');
    await waitFor(() => expect(router.getPathname()).toBe('/book/how-it-works'));
    expect(screen.getByText('1. Choose how to pay')).toBeTruthy();
    expect(screen.getByText('A $50 deposit by Interac e-Transfer, the full amount, or over time with Klarna or Affirm. It’s saved in your Wallet.')).toBeTruthy();
    expect(screen.getByText('2. Pick your time in Fresha')).toBeTruthy();
    expect(screen.getByText('It opens inside this app. You don’t pay again there.')).toBeTruthy();
    expect(screen.getByText('3. We settle it at your visit')).toBeTruthy();
    expect(screen.queryByText(/Sample: deposit amount/)).toBeNull();
    expect(screen.getByText('Don’t show this again')).toBeTruthy();
    // No order is created until PAY-12's Continue (backing out leaves nothing behind).
    expect(calls.some((c) => c.key === 'POST /v1/prepay/orders')).toBe(false);
    fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(router.getPathname()).toBe('/pay/choose'));
    fireEvent.press(await screen.findByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(router.getPathname()).toBe('/pay/etransfer'));
    expect(router.getSearchParams()).toMatchObject({ order: ORDER_ID });
    const posts = calls.filter((c) => c.key === 'POST /v1/prepay/orders');
    expect(posts).toHaveLength(1);
    expect(posts[0]!.body).toMatchObject({ items: [{ serviceId: 'svc_hifu' }], plan: 'deposit' });
  });

  it('PAY-01 ctx=deposit (card deposits on): header, e-Transfer row with the days from settings, no Klarna/Affirm, no-fees line', async () => {
    await signIn();
    scriptApi({ [METHODS]: () => ({ status: 200, body: { order: depositOrder(), methods: [{ method: 'card', available: true, note: null }, { method: 'etransfer', available: true, note: null }] } }) });
    const router = renderRouter(APP_DIR, { initialUrl: `/pay/method?order=${ORDER_ID}` });
    expect(await screen.findByText('$50.00')).toBeTruthy();
    expect(screen.getByText('Deposit')).toBeTruthy();
    expect(screen.getByText('12D HIFU · you pick the time in Fresha next')).toBeTruthy();
    expect(screen.getByText('Only if card deposits are turned on')).toBeTruthy();
    expect(screen.queryByText(/Klarna|Affirm|over \$200/)).toBeNull();
    expect(screen.getByText('No cancellation fees. If you change or cancel, your payment stays in your Wallet as clinic credit.')).toBeTruthy();
    expect(within(screen.getByTestId('pay-policy')).queryByText('Sample')).toBeNull();
    expect(screen.getByText('Paid securely through Stripe.')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Interac e-Transfer, Send it within 3 days. The clinic checks e-Transfers daily.' }));
    await waitFor(() => expect(router.getPathname()).toBe('/pay/etransfer'));
    expect(router.getSearchParams()).toMatchObject({ order: ORDER_ID });
  });

  it('BKG-12 dismissed: the payment choice still comes before Fresha (straight to PAY-12)', async () => {
    await signIn();
    await AsyncStorage.setItem('nano.booking.howItWorksDismissed', '1');
    scriptApi({
      'POST /v1/prepay/orders': () => ({ status: 200, body: depositOrder() }),
      [METHODS]: () => ({ status: 200, body: { order: depositOrder(), methods: depositMethods } }),
    });
    const router = renderRouter(APP_DIR, { initialUrl: '/book/how-it-works?service=svc_hifu' });
    await waitFor(() => expect(router.getPathname()).toBe('/pay/choose'));
    expect(await screen.findByText('How would you like to pay?')).toBeTruthy();
  });

  it('credit ≥ deposit: "Use credit and continue" spends it, then BKG-12 → BKG-08 without PAY-01', async () => {
    await signIn();
    let prepay = status();
    scriptApi(
      {
        'GET /v1/prepay/status': () => ({ status: 200, body: prepay }),
        'POST /v1/prepay/use-credit': () => {
          prepay = status({ state: 'paid', deposit: dep({ method: 'credit', reference: 'DEP-0E4EB2', methodLabel: 'Clinic credit' }) });
          return { status: 200, body: prepay };
        },
      },
      { wallet: [credit(9500)] },
    );
    const router = renderRouter(APP_DIR, { initialUrl: '/book/service?service=svc_hifu' });
    const line = await screen.findByText('Your $95 credit covers the deposit');
    // F11 (BKG-01 prepay=credit): the line in ink, the amount in a nested body-strong Text.
    expect(StyleSheet.flatten(line.props.style).color).toBe(themes.light.ink);
    const amount = within(line).getByText('$95');
    expect(amount).not.toBe(line);
    expect(StyleSheet.flatten(amount.props.style)).toMatchObject({ fontFamily: 'Sora-SemiBold', color: themes.light.ink });
    await pressWhenReady('Use credit and continue');
    await waitFor(() => expect(router.getPathname()).toBe('/book/how-it-works'));
    expect(calls.filter((c) => c.key === 'POST /v1/prepay/use-credit').map((c) => c.body.items)).toEqual([[{ serviceId: 'svc_hifu' }]]);
    // F12 (BKG-12 `prepay=credit`): step 1 says the deposit was paid from credit; no deposit to pay, plain Continue.
    expect(await screen.findByText('1. Your $50 deposit is paid from your credit')).toBeTruthy();
    expect(screen.getByText('We moved $50 of your clinic credit into a deposit. It’s in your Wallet.')).toBeTruthy();
    expect(screen.queryByText('1. Choose how to pay')).toBeNull();
    expect(screen.queryByText(/credit covers/)).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(router.getPathname()).toBe('/book/fresha'));
    expect(calls.some((c) => c.key === 'POST /v1/prepay/orders')).toBe(false);
  });

  it('F12: BKG-12 reached with credit not yet spent: the credit title, the pre-tap body and "Use credit and continue"', async () => {
    await signIn();
    scriptApi({}, { wallet: [credit(9500)] });
    renderRouter(APP_DIR, { initialUrl: '/book/how-it-works?service=svc_hifu' });
    expect(await screen.findByText('1. Your $50 deposit is paid from your credit')).toBeTruthy();
    expect(screen.getByText('Tap below to move $50 of your clinic credit into a deposit. It’s saved in your Wallet.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Use credit and continue' })).toBeTruthy();
  });

  it('F16: BKG-12 step 1 follows the switches (Klarna/Affirm off globally)', async () => {
    mockPaymentMethods = { card: true, applePay: true, googlePay: true, klarna: false, affirm: false };
    await signIn();
    scriptApi();
    renderRouter(APP_DIR, { initialUrl: '/book/how-it-works?service=svc_hifu' });
    expect(await screen.findByText('A $50 deposit by Interac e-Transfer or the full amount. It’s saved in your Wallet.')).toBeTruthy();
    expect(screen.queryByText(/Klarna|Affirm/)).toBeNull();
  });

  it.each([
    ['none', 'Your $50 e-Transfer is on its way. You can book in Fresha now.', 'Continue in Fresha', '/book/fresha'],
    ['confirm', 'The clinic is confirming your $50 e-Transfer. You can book once it’s confirmed.', 'See e-Transfer status', '/pay/etransfer/status'],
  ] as const)('F13 BKG-01 prepay=pending, gate %s: hourglass note and its button, straight past BKG-12', async (gate, note, button, to) => {
    mockGate = gate;
    await signIn();
    scriptApi({}, { prepay: pending() });
    const router = renderRouter(APP_DIR, { initialUrl: '/book/service?service=svc_hifu' });
    expect(await screen.findByText(note)).toBeTruthy();
    expect(screen.queryByText(/deposit now/)).toBeNull();
    await pressWhenReady(button);
    await waitFor(() => expect(router.getPathname()).toBe(to));
    expect(screen.queryByText('How booking works')).toBeNull();
  });

  it('F13 BKG-10 shares the pending bottom bar (gate confirm → PAY-11)', async () => {
    await signIn();
    scriptApi({}, { prepay: pending() });
    const router = renderRouter(APP_DIR, { initialUrl: '/book/service?service=svc_laser' });
    await pressWhenReady('Choose areas');
    await waitFor(() => expect(router.getPathname()).toBe('/book/areas'));
    fireEvent.press(screen.getByLabelText('Upper lip, $50'));
    expect(screen.getByText('The clinic is confirming your $50 e-Transfer. You can book once it’s confirmed.')).toBeTruthy();
    await pressWhenReady('See e-Transfer status');
    await waitFor(() => expect(router.getPathname()).toBe('/pay/etransfer/status'));
  });

  it('credit under the deposit is not offered: deposit line instead', async () => {
    await signIn();
    scriptApi({}, { wallet: [credit(4000)] });
    renderRouter(APP_DIR, { initialUrl: '/book/service?service=svc_hifu' });
    expect(await screen.findByText('Next, choose how you’d like to pay.')).toBeTruthy();
    expect(screen.queryByText(/credit covers/)).toBeNull();
  });

  it('several treatments: one deposit covers the visit', async () => {
    await signIn();
    scriptApi();
    basket.ensure('svc_sqt');
    renderRouter(APP_DIR, { initialUrl: '/book/service?service=svc_hifu' });
    expect(await screen.findByText('Next, choose how you’d like to pay.')).toBeTruthy();
  });

  it('laser path (BKG-10) reaches the same deposit step before Fresha', async () => {
    await signIn();
    scriptApi();
    const router = renderRouter(APP_DIR, { initialUrl: '/book/service?service=svc_laser' });
    await screen.findByRole('button', { name: 'Choose areas' });
    await pressWhenReady('Choose areas');
    await waitFor(() => expect(router.getPathname()).toBe('/book/areas'));
    fireEvent.press(screen.getByLabelText('Upper lip, $50'));
    expect(screen.getByText('Next, choose how you’d like to pay.')).toBeTruthy();
    await pressWhenReady('Continue');
    await waitFor(() => expect(router.getPathname()).toBe('/book/how-it-works'));
    expect(screen.getByText('1. Choose how to pay')).toBeTruthy();
  });

  it('deposit already paid: BKG-01 is today’s button and BKG-12 continues to BKG-08', async () => {
    await signIn();
    scriptApi({}, { prepay: status({ state: 'paid' }) });
    const router = renderRouter(APP_DIR, { initialUrl: '/book/service?service=svc_hifu' });
    await screen.findByRole('button', { name: 'Continue in Fresha' });
    await pressWhenReady('Continue in Fresha');
    await waitFor(() => expect(router.getPathname()).toBe('/book/how-it-works'));
    fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(router.getPathname()).toBe('/book/fresha'));
  });

  it.each([
    ['deposit', {}, 'Your $50.00 deposit is saved in your Wallet.'],
    ['full', { plan: 'full' as const, amountCAD: 550 }, 'Your $550.00 payment is saved in your Wallet.'],
    ['financed', { plan: 'financed' as const, amountCAD: 550, method: 'klarna' as const }, 'Your $550.00 payment with Klarna is saved in your Wallet.'],
  ])('NF-79: BKG-12 after a %s payment says what was paid; steps 2 and 3 stay', async (_plan, over, body) => {
    await signIn();
    scriptApi({}, { prepay: paid(over) });
    renderRouter(APP_DIR, { initialUrl: '/book/how-it-works?service=svc_hifu' });
    expect(await screen.findByText('1. Your payment is saved')).toBeTruthy();
    expect(screen.getByText(body)).toBeTruthy();
    expect(screen.queryByText('1. Choose how to pay')).toBeNull();
    expect(screen.getByText('2. Pick your time in Fresha')).toBeTruthy();
    expect(screen.getByText('3. We settle it at your visit')).toBeTruthy();
  });

  it('NF-80: BKG-12 on "Not sure yet" names only the deposit', async () => {
    mockPaymentMethods = { card: true, applePay: true, googlePay: true, klarna: true, affirm: true };
    await signIn();
    scriptApi();
    renderRouter(APP_DIR, { initialUrl: '/book/how-it-works?notsure=1' });
    expect(await screen.findByText('A $50 deposit by Interac e-Transfer. It’s saved in your Wallet.')).toBeTruthy();
    expect(screen.queryByText(/full amount|Klarna|Affirm/)).toBeNull();
  });

  it('NF-14: BKG-01 lists the Popular treatments plus what is picked, links right under; search finds the rest', async () => {
    await signIn();
    const home = { hero: { title: 'h', subtitle: 's', photo: null, alt: '' }, offers: [], rating: null, sample: false, serverTime: '2026-12-10T22:00:00.000Z', featured: [catalog.services[1]] };
    scriptApi({ 'GET /v1/content/home': () => ({ status: 200, body: home }) });
    renderRouter(APP_DIR, { initialUrl: '/book/service?service=svc_hifu' });
    expect(await screen.findByRole('checkbox', { name: /^Biomicroneedling SQT/ })).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole('checkbox', { name: /^Laser Hair Removal/ })).toBeNull());
    expect(screen.getByRole('checkbox', { name: /^12D HIFU/ })).toBeTruthy(); // already picked
    expect(screen.getByText('Browse all treatments')).toBeTruthy();
    expect(screen.getByText('Not sure yet? Hold a visit with a $50 deposit')).toBeTruthy();
    fireEvent.changeText(screen.getByPlaceholderText('Search treatments'), 'laser');
    expect(await screen.findByRole('checkbox', { name: /^Laser Hair Removal/ })).toBeTruthy();
  });

  it('NF-72: BKG-01 pending (gate confirm): "See e-Transfer status" works with nothing picked', async () => {
    await signIn();
    scriptApi({}, { prepay: pending() });
    const router = renderRouter(APP_DIR, { initialUrl: '/book/service' });
    await pressWhenReady('See e-Transfer status');
    await waitFor(() => expect(router.getPathname()).toBe('/pay/etransfer/status'));
  });

  it('NF-40: PAY-12 over the booking modal: the header back is "Back", never the route name "book"', async () => {
    await signIn();
    scriptApi();
    const router = renderRouter(APP_DIR, { initialUrl: '/book/how-it-works?service=svc_hifu' });
    fireEvent.press(await screen.findByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(router.getPathname()).toBe('/pay/choose'));
    await screen.findByText('How would you like to pay?');
    expect(screen.queryByRole('button', { name: 'book' })).toBeNull();
    expect(screen.queryByLabelText('book')).toBeNull();
  });

  it.each(['PREPAY_OFF', 'conflict'])('creating the order answers 409 %s → BKG-08 (today’s hand-off / already paid)', async (code) => {
    await signIn();
    basket.ensure('svc_hifu');
    scriptApi({ 'POST /v1/prepay/orders': () => ({ status: 409, body: envelope(code) }) });
    const router = renderRouter(APP_DIR, { initialUrl: '/pay/choose' });
    fireEvent.press(await screen.findByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(router.getPathname()).toBe('/book/fresha'));
  });

  it('PAY-06 "Try another method" returns to the PAY-01 that holds the order, never a second one', async () => {
    await signIn();
    basket.ensure('svc_hifu');
    scriptApi({
      'POST /v1/prepay/choices': () => ({ status: 200, body: choicesFor({ choices: [{ plan: 'deposit', amountCAD: 50, valueCAD: 50, highlighted: false, methods: ['card', 'etransfer'] }] }) }),
      'POST /v1/prepay/orders': () => ({ status: 200, body: depositOrder() }),
      [METHODS]: () => ({ status: 200, body: { order: depositOrder(), methods: depositMethods } }),
      [`POST /v1/orders/${ORDER_ID}/attempts`]: () => ({ status: 200, body: attempt('processing') }),
      [`GET /v1/payments/attempts/${ATTEMPT_ID}`]: () => ({ status: 200, body: attempt('declined') }),
    });
    const router = renderRouter(APP_DIR, { initialUrl: '/pay/choose' });
    fireEvent.press(await screen.findByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(router.getPathname()).toBe('/pay/method'));
    fireEvent.press(await screen.findByRole('button', { name: 'Continue' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Try another method' }));
    await waitFor(() => expect(router.getPathname()).toBe('/pay/method'));
    expect(payRoutes(router.getRouterState())).toEqual(['choose', 'method']);
    expect(calls.filter((c) => c.key === 'POST /v1/prepay/orders')).toHaveLength(1);
  });

  it('a new payment while an e-Transfer waits for the clinic (409 ETRANSFER_PENDING) → PAY-11', async () => {
    await signIn();
    scriptApi({
      [METHODS]: () => ({ status: 200, body: { order: depositOrder(), methods: depositMethods } }),
      [`POST /v1/orders/${ORDER_ID}/attempts`]: () => ({ status: 409, body: envelope('ETRANSFER_PENDING') }),
    });
    const router = renderRouter(APP_DIR, { initialUrl: `/pay/method?order=${ORDER_ID}` });
    fireEvent.press(await screen.findByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(router.getPathname()).toBe('/pay/etransfer/status'));
  });

  it('F2: PAY-02 for a deposit reads "Deposit", the amount and the service line — never "Gift card"', async () => {
    await signIn();
    scriptApi();
    renderRouter(APP_DIR, { initialUrl: `/pay/card?attempt=${ATTEMPT_ID}&order=${ORDER_ID}` });
    expect(await screen.findByText('Deposit')).toBeTruthy();
    expect(screen.getByText('$50.00')).toBeTruthy();
    expect(screen.getByText('12D HIFU · you pick the time in Fresha next')).toBeTruthy();
    expect(screen.queryByText(/gift card/i)).toBeNull();
  });
});

describe('NANO-16 PAY-05 / PAY-06 / PAY-07 ctx=deposit', () => {
  const statusUrl = `/pay/status?attempt=${ATTEMPT_ID}&order=${ORDER_ID}`;

  it('PAY-05: Deposit paid, amount · method, Book in Fresha → BKG-08', async () => {
    await signIn();
    scriptApi({ [`GET /v1/payments/attempts/${ATTEMPT_ID}`]: () => ({ status: 200, body: attempt('succeeded') }) });
    const router = renderRouter(APP_DIR, { initialUrl: statusUrl });
    expect(await screen.findByText('Deposit paid')).toBeTruthy();
    expect(screen.getByText('$50.00 · Visa •••• 4242')).toBeTruthy();
    expect(screen.getByText(/Next, pick your time in Fresha\. Your deposit is saved in Wallet and taken off your bill at the visit\./)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'View receipt' })).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Book in Fresha' }));
    await waitFor(() => expect(router.getPathname()).toBe('/book/fresha'));
  });

  it('F5: PAY-05 "View receipt" pushes PAY-09; its back returns to PAY-05', async () => {
    await signIn();
    scriptApi({
      [`GET /v1/payments/attempts/${ATTEMPT_ID}`]: () => ({ status: 200, body: attempt('succeeded') }),
      [`GET /v1/receipts/${ORDER_ID}`]: () => ({
        status: 200,
        body: { orderId: ORDER_ID, reference: 'R-10482', orderReference: 'NB-O-1A2B3C', status: 'paid', lines: [{ label: 'Booking deposit · 12D HIFU', amountCents: 5000 }], taxIncludedCents: 238, totalCents: 5000, methodLabel: 'Visa •••• 4242', paidAt: '2026-09-10T21:14:00.000Z', refunds: [], sample: true, deposit: { status: 'unused' } },
      }),
    });
    const router = renderRouter(APP_DIR, { initialUrl: statusUrl });
    fireEvent.press(await screen.findByRole('button', { name: 'View receipt' }));
    expect(await screen.findByText('Booking deposit · 12D HIFU')).toBeTruthy();
    // S5: PAY-09 shows the receipt number as "#R-10482".
    expect(screen.getByLabelText('Reference, #R-10482')).toBeTruthy();
    expect(router.getPathname()).toBe(`/pay/receipt/${ORDER_ID}`);
    expect(payRoutes(router.getRouterState())).toEqual(['status', 'receipt/[id]']);
    // F10: the drawn TopBar back, labelled with the screen it returns to.
    fireEvent.press(screen.getByRole('button', { name: 'Payment' }));
    await waitFor(() => expect(router.getPathname()).toBe('/pay/status'));
    expect(screen.getByText('Deposit paid')).toBeTruthy();
  });

  it('PAY-05: Book later → Home', async () => {
    await signIn();
    scriptApi({ [`GET /v1/payments/attempts/${ATTEMPT_ID}`]: () => ({ status: 200, body: attempt('succeeded') }) });
    const router = renderRouter(APP_DIR, { initialUrl: statusUrl });
    fireEvent.press(await screen.findByRole('button', { name: 'Book later' }));
    await waitFor(() => expect(router.getPathname()).toBe('/home'));
  });

  it('PAY-06: declined adds the deposit line', async () => {
    await signIn();
    scriptApi({ [`GET /v1/payments/attempts/${ATTEMPT_ID}`]: () => ({ status: 200, body: attempt('declined') }) });
    renderRouter(APP_DIR, { initialUrl: statusUrl });
    expect(await screen.findByText('Your bank declined the payment')).toBeTruthy();
    expect(screen.getByText('Try another card or method.\nYou haven’t been charged. Pay the deposit to book in Fresha.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Try another method' })).toBeTruthy();
  });

  it('PAY-07: cancelled says nothing was charged; Pay the deposit / Back to Home', async () => {
    await signIn();
    scriptApi({ [`GET /v1/payments/attempts/${ATTEMPT_ID}`]: () => ({ status: 200, body: attempt('cancelled', { method: 'klarna' }) }) });
    const router = renderRouter(APP_DIR, { initialUrl: statusUrl });
    expect(await screen.findByText('Nothing was charged. You can pay the deposit any time from Home.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Pay the deposit' })).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Back to Home' }));
    await waitFor(() => expect(router.getPathname()).toBe('/home'));
  });
});

describe('NANO-16 PAY-09 ctx=deposit', () => {
  const receipt = (deposit: Receipt['deposit']): Receipt => ({
    orderId: ORDER_ID,
    reference: 'R-10482',
    orderReference: 'NB-O-1A2B3C',
    status: deposit?.status === 'refunded' ? 'refunded' : 'paid',
    lines: [{ label: 'Booking deposit · 12D HIFU', amountCents: 5000 }],
    taxIncludedCents: 238,
    totalCents: 5000,
    methodLabel: 'Visa •••• 4242',
    paidAt: '2026-09-10T21:14:00.000Z',
    refunds: [],
    sample: true,
    deposit,
  });

  it.each([
    [{ status: 'unused' as const }, 'Unused', true, themes.light.onTint],
    [{ status: 'applied' as const, appliedAt: '2026-12-18T19:00:00.000Z' }, 'Applied Fri 18 Dec', false, themes.light.success],
    [{ status: 'refunded' as const, refundedAt: '2026-12-19T19:00:00.000Z' }, 'Refunded', false, themes.light.ink],
  ])('status %j reads %s', async (deposit, label, note, badgeInk) => {
    await signIn();
    scriptApi({ [`GET /v1/receipts/${ORDER_ID}`]: () => ({ status: 200, body: receipt(deposit) }) });
    renderRouter(APP_DIR, { initialUrl: `/pay/receipt/${ORDER_ID}` });
    expect(await screen.findByText('Booking deposit · 12D HIFU')).toBeTruthy();
    expect(screen.getByLabelText(`Status, ${label}`)).toBeTruthy();
    // F6: Unused is `primary` (as WAL-14); Refunded neutral everywhere, the header badge too (D-QA-55).
    for (const b of screen.getAllByText(label)) expect(StyleSheet.flatten(b.props.style).color).toBe(badgeInk);
    expect(screen.getByText('Thu 10 Sep, 2:14 pm')).toBeTruthy();
    expect(screen.queryByText('Taken off your bill at your visit.') !== null).toBe(note);
    // Deposit receipts have no order row (board); other receipts keep it.
    expect(screen.queryByText('NB-O-1A2B3C')).toBeNull();
    expect(screen.getByRole('button', { name: 'Something’s wrong? Get help' })).toBeTruthy();
  });
});

// ---------- Phase 4b ----------
const EMAIL = 'payments@nanobeauty.ca';
const et = (over: Partial<EtransferAttempt> = {}): EtransferAttempt => ({ reference: 'NB-7K4Q', amountCAD: 50, email: EMAIL, status: 'sent', sentAt: '2026-09-10T21:20:00.000Z', ...over });
const dep = (over: Partial<DepositInstrument> = {}): DepositInstrument => ({
  id: 'dep-1',
  amountCAD: 50,
  status: 'unused',
  serviceLabel: '12D HIFU',
  paidAt: '2026-09-10T21:14:00.000Z',
  method: 'card',
  reference: 'R-10482',
  ...over,
});
const pending = () => status({ state: 'etransfer_pending', etransfer: et() });
const paid = (over: Partial<DepositInstrument> = {}) => status({ state: 'paid', deposit: dep(over) });
const ET_START = `POST /v1/prepay/orders/${ORDER_ID}/etransfer`;
const SENT = 'POST /v1/prepay/etransfer/NB-7K4Q/sent';
const called = (route: string) => calls.filter((c) => c.key === route).length;
const calledPrepay = () => calls.some((c) => c.key.includes('/v1/prepay'));
const start = () => ({ status: 200, body: { reference: 'NB-7K4Q', amountCAD: 50, email: EMAIL, autodeposit: true } });
const depositRoutes = { 'POST /v1/prepay/orders': () => ({ status: 200, body: depositOrder() }), [METHODS]: () => ({ status: 200, body: { order: depositOrder(), methods: depositMethods } }) };

describe('NANO-16 PAY-10 Pay by e-Transfer', () => {
  it('renders amount, email and code from the API; copy buttons use the clipboard with a "Copied" toast; "I’ve sent it" posts sent → PAY-11', async () => {
    await signIn();
    let prepay = status({ etransfer: et({ status: 'awaiting', sentAt: undefined }) });
    scriptApi({
      'GET /v1/prepay/status': () => ({ status: 200, body: prepay }),
      [ET_START]: start,
      [SENT]: () => {
        prepay = pending();
        return { status: 200, body: prepay };
      },
    });
    const router = renderRouter(APP_DIR, { initialUrl: `/pay/etransfer?order=${ORDER_ID}` });
    expect(await screen.findByText(EMAIL)).toBeTruthy();
    expect(screen.getByText('$50.00')).toBeTruthy();
    expect(screen.getByText('NB-7K4Q')).toBeTruthy();
    expect(screen.getByText('Sample: clinic to confirm')).toBeTruthy();
    expect(screen.getByText('Put this code in the message so we can match your payment')).toBeTruthy();
    expect(screen.getByText('No security question needed. The money goes straight to the clinic.')).toBeTruthy();
    expect(screen.getByText('Send $50.00 to this email')).toBeTruthy();
    fireEvent(screen.getByTestId('et-actions'), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 108 } } });
    fireEvent.press(screen.getByRole('button', { name: 'Copy email' }));
    await waitFor(() => expect(Clipboard.setStringAsync).toHaveBeenCalledWith(EMAIL));
    expect(await screen.findByText('Copied')).toBeTruthy();
    // S2: the toast sits above the two-button footer (108 + 12 + 12 padding + 16 gap), never over "I’ve sent it".
    const toastStyle = StyleSheet.flatten(screen.UNSAFE_getByProps({ accessibilityLiveRegion: 'polite' }).props.style) as { bottom: number };
    expect(toastStyle.bottom).toBeGreaterThanOrEqual(148);
    fireEvent.press(screen.getByRole('button', { name: 'Copy code' }));
    await waitFor(() => expect(Clipboard.setStringAsync).toHaveBeenCalledWith('NB-7K4Q'));
    // "Sent" is never payment: nothing on this screen claims it is.
    expect(screen.queryByText(/confirmed/i)).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: 'I’ve sent it' }));
    await waitFor(() => expect(router.getPathname()).toBe('/pay/etransfer/status'));
    expect(called(SENT)).toBe(1);
    expect(await screen.findByText('Waiting for the clinic')).toBeTruthy();
  });

  it('409 ETRANSFER_OFF: says so, and "Choose another way to pay" → PAY-12', async () => {
    await signIn();
    basket.ensure('svc_hifu');
    scriptApi({ [ET_START]: () => ({ status: 409, body: envelope('ETRANSFER_OFF') }), ...depositRoutes });
    const router = renderRouter(APP_DIR, { initialUrl: `/pay/etransfer?order=${ORDER_ID}` });
    expect(await screen.findByText('Interac e-Transfer isn’t available right now')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'I’ve sent it' })).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: 'Choose another way to pay' }));
    await waitFor(() => expect(router.getPathname()).toBe('/pay/choose'));
  });

  it('409 on "I’ve sent it" (code closed): pay another way, button off', async () => {
    await signIn();
    scriptApi({ [ET_START]: start, [SENT]: () => ({ status: 409, body: envelope('conflict') }) });
    renderRouter(APP_DIR, { initialUrl: `/pay/etransfer?order=${ORDER_ID}` });
    fireEvent.press(await screen.findByRole('button', { name: 'I’ve sent it' }));
    expect(await screen.findByText('This e-Transfer was closed. Pay another way in the app.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'I’ve sent it' }).props.accessibilityState).toMatchObject({ disabled: true });
  });

  it('NF-21: "Choose another way to pay" opened from PAY-01 goes to PAY-12 (one tap), keeping notsure', async () => {
    await signIn();
    scriptApi({ [ET_START]: start, ...depositRoutes });
    const router = renderRouter(APP_DIR, { initialUrl: '/pay/choose?notsure=1' });
    fireEvent.press(await screen.findByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(router.getPathname()).toBe('/pay/etransfer'));
    expect(router.getSearchParams()).toMatchObject({ notsure: '1' });
    fireEvent.press(await screen.findByRole('button', { name: 'Choose another way to pay' }));
    await waitFor(() => expect(router.getPathname()).toBe('/pay/choose'));
    expect(router.getSearchParams()).toMatchObject({ notsure: '1' });
  });

  it('NF-61: "View e-Transfer details" for a code already sent is read-only with one "See e-Transfer status"', async () => {
    await signIn();
    scriptApi({}, { prepay: pending() });
    const router = renderRouter(APP_DIR, { initialUrl: '/pay/etransfer' });
    expect(await screen.findByText(EMAIL)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'I’ve sent it' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Choose another way to pay' })).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: 'See e-Transfer status' }));
    await waitFor(() => expect(router.getPathname()).toBe('/pay/etransfer/status'));
  });
});

describe('NANO-16 PAY-11 e-Transfer status', () => {
  it('pending + gate confirm: waiting, details, and Book in Fresha locked with the note', async () => {
    await signIn();
    scriptApi({}, { prepay: pending() });
    renderRouter(APP_DIR, { initialUrl: '/pay/etransfer/status' });
    expect(await screen.findByText('Waiting for the clinic')).toBeTruthy();
    expect(screen.getByText('The clinic checks e-Transfers every day. We’ll let you know when it arrives.')).toBeTruthy();
    expect(screen.getByText('To payments@nanobeauty.ca')).toBeTruthy();
    expect(screen.getByText('Thu 10 Sep, 2:20 pm')).toBeTruthy();
    expect(screen.getByText('Booking opens when your payment is confirmed')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Book in Fresha' }).props.accessibilityState).toMatchObject({ disabled: true });
    expect(screen.queryByText('You can book now')).toBeNull();
    expect(screen.getByRole('button', { name: 'View e-Transfer details' })).toBeTruthy();
  });

  it('pending + gate none: "You can book now", Book in Fresha → BKG-08 pay=pending', async () => {
    mockGate = 'none';
    await signIn();
    scriptApi({}, { prepay: pending() });
    const router = renderRouter(APP_DIR, { initialUrl: '/pay/etransfer/status' });
    expect(await screen.findByText('You can book now')).toBeTruthy();
    expect(screen.getByText('If the e-Transfer doesn’t arrive, the clinic will contact you.')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Book in Fresha' }));
    await waitFor(() => expect(router.getPathname()).toBe('/book/fresha'));
    expect(await screen.findByText('e-Transfer waiting for the clinic')).toBeTruthy();
    expect(screen.getByText('Your e-Transfer · NB-7K4Q')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Continue to Fresha' })).toBeTruthy();
  });

  it('received: Deposit confirmed, amount · Interac e-Transfer, Book in Fresha / Book later', async () => {
    await signIn();
    scriptApi({}, { prepay: paid({ method: 'etransfer', reference: 'NB-7K4Q' }) });
    renderRouter(APP_DIR, { initialUrl: '/pay/etransfer/status' });
    expect(await screen.findByText('Deposit confirmed')).toBeTruthy();
    expect(screen.getByText('$50.00 · Interac e-Transfer')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Book in Fresha' }).props.accessibilityState).toMatchObject({ disabled: false });
    expect(screen.getByRole('button', { name: 'Book later' })).toBeTruthy();
  });

  it('expired by the expiry job (NF-86): the NTF-14 words, "Pay another way" → PAY-12', async () => {
    await signIn();
    basket.ensure('svc_hifu');
    scriptApi(depositRoutes, { prepay: status({ state: 'etransfer_not_received', etransfer: et({ status: 'expired' }) }) });
    const router = renderRouter(APP_DIR, { initialUrl: '/pay/etransfer/status' });
    expect(await screen.findByText('We haven’t matched your e-Transfer yet')).toBeTruthy();
    expect(screen.getByText('If you’ve sent NB-7K4Q, you don’t need to do anything. The clinic checks e-Transfers every day and will confirm it. If you haven’t, pay another way.')).toBeTruthy();
    expect(screen.queryByText('We didn’t receive your e-Transfer')).toBeNull();
    expect(screen.getByRole('button', { name: 'Contact the clinic' })).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Pay another way' }));
    await waitFor(() => expect(router.getPathname()).toBe('/pay/choose'));
  });

  it('marked not received by staff (NF-86): keeps today’s text', async () => {
    await signIn();
    scriptApi(depositRoutes, { prepay: status({ state: 'etransfer_not_received', etransfer: et({ status: 'not_received' }) }) });
    renderRouter(APP_DIR, { initialUrl: '/pay/etransfer/status' });
    expect(await screen.findByText('We didn’t receive your e-Transfer')).toBeTruthy();
    expect(screen.getByText('Check your bank app, or pay another way.')).toBeTruthy();
    expect(screen.queryByText('We haven’t matched your e-Transfer yet')).toBeNull();
  });

  it('a code shown but not sent yet goes back to its details (PAY-10)', async () => {
    await signIn();
    scriptApi({}, { prepay: status({ etransfer: et({ status: 'awaiting', sentAt: undefined }) }) });
    const router = renderRouter(APP_DIR, { initialUrl: '/pay/etransfer/status' });
    await waitFor(() => expect(router.getPathname()).toBe('/pay/etransfer'));
    expect(await screen.findByText(EMAIL)).toBeTruthy();
  });
});

describe('NANO-16 BKG-08 pay states', () => {
  it('paid: success banner, Wallet row, skip row with the Fresha-settings badge, Continue to Fresha', async () => {
    await signIn();
    scriptApi({}, { prepay: paid() });
    renderRouter(APP_DIR, { initialUrl: '/book/fresha' });
    expect(await screen.findByText('Deposit paid · $50.00')).toBeTruthy();
    expect(screen.getByText('Your deposit is saved in Wallet')).toBeTruthy();
    expect(screen.getByText('$50.00 · taken off your bill at the visit')).toBeTruthy();
    expect(screen.getByText('Skip it. You’ve already paid in the app')).toBeTruthy();
    expect(screen.getByText('Depends on Fresha settings')).toBeTruthy();
    expect(screen.queryByText('Nano Beauty takes bookings through Fresha. It takes about a minute.')).toBeNull();
    expect(screen.getByRole('button', { name: 'Continue to Fresha' })).toBeTruthy();
  });

  it('notpaid: warning banner and "Pay $50 deposit" → PAY-12; Fresha is never offered', async () => {
    await signIn();
    basket.ensure('svc_hifu');
    scriptApi(depositRoutes);
    const router = renderRouter(APP_DIR, { initialUrl: '/book/fresha' });
    expect(await screen.findByText('Pay the deposit first')).toBeTruthy();
    expect(screen.getByText('Pay a $50 deposit in the app, then pick your time in Fresha.')).toBeTruthy();
    expect(screen.getByText('You pick it in Fresha after paying')).toBeTruthy();
    expect(screen.getByText('Assumption: depends on what Fresha allows')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Continue to Fresha' })).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: 'Pay $50 deposit' }));
    await waitFor(() => expect(router.getPathname()).toBe('/pay/choose'));
    expect(called('POST /v1/bookings/handoffs')).toBe(0);
  });

  it('F14 pending (gate none): the skip row says the e-Transfer covers it, never "already paid"', async () => {
    mockGate = 'none';
    await signIn();
    scriptApi({}, { prepay: pending() });
    renderRouter(APP_DIR, { initialUrl: '/book/fresha' });
    expect(await screen.findByText('Skip it. Your e-Transfer covers it.')).toBeTruthy();
    expect(screen.queryByText(/already paid/)).toBeNull();
    expect(screen.getByText('Depends on Fresha settings')).toBeTruthy();
  });

  it('pending with gate confirm can’t open Fresha: goes to PAY-11', async () => {
    await signIn();
    scriptApi({}, { prepay: pending() });
    const router = renderRouter(APP_DIR, { initialUrl: '/book/fresha' });
    await waitFor(() => expect(router.getPathname()).toBe('/pay/etransfer/status'));
  });

  it('off: today’s screen, no prepay call', async () => {
    mockPrepayOn = false;
    await signIn();
    scriptApi();
    renderRouter(APP_DIR, { initialUrl: '/book/fresha' });
    expect(await screen.findByText('Nano Beauty takes bookings through Fresha. It takes about a minute.')).toBeTruthy();
    expect(screen.getByText('You choose and pay in Fresha')).toBeTruthy();
    expect(screen.queryByText(/Deposit paid/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Continue to Fresha' })).toBeTruthy();
    expect(calledPrepay()).toBe(false);
  });

  it('409 PREPAY_REQUIRED from the hand-off: switches to notpaid without opening Fresha', async () => {
    await signIn();
    scriptApi({ 'POST /v1/bookings/handoffs': () => ({ status: 409, body: { error: { code: 'PREPAY_REQUIRED', message: 'Pay first', requestId: 'req-1', prepay: status() } } }) }, { prepay: paid() });
    renderRouter(APP_DIR, { initialUrl: '/book/fresha' });
    fireEvent.press(await screen.findByRole('button', { name: 'Continue to Fresha' }));
    expect(await screen.findByText('Pay the deposit first')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Pay $50 deposit' })).toBeTruthy();
    expect(WebBrowser.openBrowserAsync).not.toHaveBeenCalled();
  });

  it('NF-71: cached prepay.on=false and a 409 PREPAY_REQUIRED renders notpaid, not a dead button', async () => {
    mockPrepayOn = false; // the clinic turned prepay on after this app cached its settings
    await signIn();
    basket.ensure('svc_hifu');
    scriptApi({ 'POST /v1/bookings/handoffs': () => ({ status: 409, body: { error: { code: 'PREPAY_REQUIRED', message: 'Pay first', requestId: 'req-1', prepay: status() } } }) });
    const router = renderRouter(APP_DIR, { initialUrl: '/book/fresha' });
    fireEvent.press(await screen.findByRole('button', { name: 'Continue to Fresha' }));
    expect(await screen.findByText('Pay the deposit first')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Continue to Fresha' })).toBeNull();
    mockPrepayOn = true; // the settings re-read the 409 asked for
    fireEvent.press(screen.getByRole('button', { name: 'Pay $50 deposit' }));
    await waitFor(() => expect(router.getPathname()).toBe('/pay/choose'));
    expect(WebBrowser.openBrowserAsync).not.toHaveBeenCalled();
  });

  it('NF-01 / NF-41: paid in full or over time reads as a payment; the treatment line names its areas', async () => {
    await signIn();
    basket.setAreas('svc_laser', { set: 'women', names: ['Upper lip'] });
    scriptApi({}, { prepay: paid({ plan: 'full', amountCAD: 550 }) });
    renderRouter(APP_DIR, { initialUrl: '/book/fresha' });
    expect(await screen.findByText('Paid in full · $550.00')).toBeTruthy();
    expect(screen.getByText('Your payment is saved in Wallet')).toBeTruthy();
    expect(screen.getByText('$550.00 · applied at your visit')).toBeTruthy();
    expect(screen.getByText('Laser Hair Removal · Upper lip')).toBeTruthy();
    expect(screen.queryByText(/deposit is saved/)).toBeNull();
  });

  it('NF-01: financed reads "Paying over time"', async () => {
    await signIn();
    scriptApi({}, { prepay: paid({ plan: 'financed', amountCAD: 550 }) });
    renderRouter(APP_DIR, { initialUrl: '/book/fresha' });
    expect(await screen.findByText('Paying over time · $550.00')).toBeTruthy();
    expect(screen.getByText('Your payment is saved in Wallet')).toBeTruthy();
  });
});

describe('NANO-16 BKG-09 deposit lines', () => {
  const HANDOFF = '5b5c3e1a-4d2f-4a6b-9c8d-7e6f5a4b3c2d';
  const handoff = (state: 'notyet' | 'confirmed') => ({
    [`GET /v1/bookings/handoffs/${HANDOFF}`]: () => ({ status: 200, body: { state, visit: null, checkAgainAt: null } }),
  });

  it('notyet with an unused deposit: Wallet line and "Open Fresha again"', async () => {
    await signIn();
    scriptApi(handoff('notyet'), { prepay: paid() });
    renderRouter(APP_DIR, { initialUrl: `/book/fresha-return?handoff=${HANDOFF}` });
    expect(await screen.findByText('Your $50 deposit stays in your Wallet.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Open Fresha again' })).toBeTruthy();
  });

  it('F17 (v1.3.1 BKG-09 notyet): the header Back (caret) returns to BKG-08', async () => {
    await signIn();
    scriptApi(handoff('notyet'), { prepay: paid() });
    const router = renderRouter(APP_DIR, { initialUrl: `/book/fresha-return?handoff=${HANDOFF}` });
    await screen.findByText('We couldn’t confirm yet');
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    await waitFor(() => expect(router.getPathname()).toBe('/book/fresha'));
  });

  it('notyet without a deposit (prepay off): today’s copy only', async () => {
    mockPrepayOn = false;
    await signIn();
    scriptApi(handoff('notyet'));
    renderRouter(APP_DIR, { initialUrl: `/book/fresha-return?handoff=${HANDOFF}` });
    expect(await screen.findByText('We couldn’t confirm yet')).toBeTruthy();
    expect(screen.queryByText(/deposit stays in your Wallet/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Open Fresha again' })).toBeNull();
  });

  it('confirmed with a deposit: adds the bill line and ends HOM-02 "unbooked" for that deposit', async () => {
    await signIn();
    scriptApi(handoff('confirmed'), { prepay: paid() });
    renderRouter(APP_DIR, { initialUrl: `/book/fresha-return?handoff=${HANDOFF}` });
    expect(await screen.findByText('You’re booked')).toBeTruthy();
    expect(await screen.findByText('Your deposit will be taken off your bill at the visit.')).toBeTruthy();
    await waitFor(async () => expect(await AsyncStorage.getItem('nano.private.prepay.bookedDeposit')).toBe('dep-1'));
  });

  it('NF-01: a full payment reads as a payment on notyet and confirmed', async () => {
    await signIn();
    scriptApi(handoff('notyet'), { prepay: paid({ plan: 'full', amountCAD: 550 }) });
    renderRouter(APP_DIR, { initialUrl: `/book/fresha-return?handoff=${HANDOFF}` });
    expect(await screen.findByText('Your $550 payment stays in your Wallet.')).toBeTruthy();
    expect(screen.queryByText(/deposit stays/)).toBeNull();
  });

  it('NF-01: confirmed after a financed payment says it is applied at the visit', async () => {
    await signIn();
    scriptApi(handoff('confirmed'), { prepay: paid({ plan: 'financed', amountCAD: 550 }) });
    renderRouter(APP_DIR, { initialUrl: `/book/fresha-return?handoff=${HANDOFF}` });
    expect(await screen.findByText('Your payment is saved in Wallet and applied at your visit.')).toBeTruthy();
  });
});

describe('HOM-02 paid card (NANO-16, v1.4 copy per plan, HOME-SPEC §2)', () => {
  const GREETING = /(Good (morning|afternoon|evening)|Welcome back), Maria/;
  it('plan=deposit: "Deposit paid / You’ve paid a $50 deposit" → Pick your time in Fresha (BKG-08)', async () => {
    await signIn();
    scriptApi({}, { prepay: paid() });
    const router = renderRouter(APP_DIR, { initialUrl: '/home' });
    expect(await screen.findByText('You’ve paid a $50 deposit')).toBeTruthy();
    expect(screen.getByText('Deposit paid')).toBeTruthy();
    expect(screen.getByText('It comes off your bill on the day. Now pick your time.')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Pick your time in Fresha' }));
    await waitFor(() => expect(router.getPathname()).toBe('/book/fresha'));
  });

  it('plan=full: "Paid in full / 12D HIFU · Full face · $550.00"', async () => {
    await signIn();
    scriptApi({}, { prepay: paid({ plan: 'full', amountCAD: 550, serviceLabel: '12D HIFU · Full face' }) });
    renderRouter(APP_DIR, { initialUrl: '/home' });
    expect(await screen.findByText('Paid in full')).toBeTruthy();
    expect(screen.getByText('12D HIFU · Full face · $550.00')).toBeTruthy();
    expect(screen.getByText('Nothing more to pay on the day unless your plan changes.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Pick your time in Fresha' })).toBeTruthy();
  });

  it('plan=financed: "Paying over time with Klarna / Biomicroneedling SQT · $1,299.00"', async () => {
    await signIn();
    scriptApi({}, { prepay: paid({ plan: 'financed', amountCAD: 1299, serviceLabel: 'Biomicroneedling SQT', method: 'klarna', methodLabel: 'Klarna', feeCAD: 83.24, chargedCAD: 1382.24 }) });
    renderRouter(APP_DIR, { initialUrl: '/home' });
    expect(await screen.findByText('Paying over time with Klarna')).toBeTruthy();
    // The value, never the fee-inclusive charge (D-QA-60).
    expect(screen.getByText('Biomicroneedling SQT · $1,299.00')).toBeTruthy();
    expect(screen.getByText('Klarna sends your payment plan. Now pick your time.')).toBeTruthy();
  });

  it('Last visit is hidden while a prepayment is unused (D-QA-65), also once its card is gone; shown again without one', async () => {
    const visitsBody = {
      sync: 'synced',
      syncedAt: new Date().toISOString(),
      upcoming: [],
      past: [
        {
          id: 'b2222222-2222-4222-8222-222222222222',
          ref: 'NB-19877',
          source: 'fresha_sync',
          serviceId: 'svc_hifu',
          serviceName: '12D HIFU',
          detail: null,
          professional: null,
          startsAt: new Date(Date.now() - 30 * 86_400_000).toISOString(),
          durationMin: 60,
          status: 'completed',
          depositCAD: null,
          openRequest: null,
        },
      ],
      freshaUrl: null,
      serverTime: new Date().toISOString(),
    };
    const withVisits = { 'GET /v1/visits': () => ({ status: 200, body: visitsBody }) };
    await signIn();
    scriptApi(withVisits, { prepay: paid() });
    let view = renderRouter(APP_DIR, { initialUrl: '/home' });
    expect(await screen.findByText('You’ve paid a $50 deposit')).toBeTruthy();
    await waitFor(() => expect(called('GET /v1/visits')).toBeGreaterThan(0));
    expect(screen.queryByText('Last visit')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Book again' })).toBeNull();
    view.unmount();
    // Booked on BKG-09 since paying: the card goes, but the payment is still unused, so still no Last visit.
    await AsyncStorage.setItem('nano.private.prepay.bookedDeposit', 'dep-1');
    view = renderRouter(APP_DIR, { initialUrl: '/home' });
    expect(await screen.findByText('Welcome back, Maria')).toBeTruthy();
    await waitFor(() => expect(called('GET /v1/prepay/status')).toBeGreaterThan(1));
    expect(screen.queryByText('Last visit')).toBeNull();
    view.unmount();
    // No unused prepayment (applied): Last visit and Book again come back.
    scriptApi(withVisits, { prepay: paid({ status: 'applied' }) });
    renderRouter(APP_DIR, { initialUrl: '/home' });
    expect(await screen.findByText('Last visit')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Book again' })).toBeTruthy();
  });

  it('booked on BKG-09 since paying: no card', async () => {
    await signIn();
    await AsyncStorage.setItem('nano.private.prepay.bookedDeposit', 'dep-1');
    scriptApi({}, { prepay: paid() });
    renderRouter(APP_DIR, { initialUrl: '/home' });
    expect(await screen.findByText(GREETING)).toBeTruthy();
    await waitFor(() => expect(called('GET /v1/prepay/status')).toBeGreaterThan(0));
    expect(screen.queryByText('You’ve paid a $50 deposit')).toBeNull();
  });

  it('pending: "e-Transfer on its way / NB-7K4Q · $50.00 deposit" → PAY-11', async () => {
    await signIn();
    scriptApi({}, { prepay: pending() });
    const router = renderRouter(APP_DIR, { initialUrl: '/home' });
    expect(await screen.findByText('NB-7K4Q · $50.00 deposit')).toBeTruthy();
    fireEvent.press(screen.getByText('e-Transfer on its way'));
    await waitFor(() => expect(router.getPathname()).toBe('/pay/etransfer/status'));
  });

  it('pending with gate none: "… · you can book now"', async () => {
    mockGate = 'none';
    await signIn();
    scriptApi({}, { prepay: pending() });
    renderRouter(APP_DIR, { initialUrl: '/home' });
    expect(await screen.findByText('NB-7K4Q · $50.00 deposit · you can book now')).toBeTruthy();
  });

  it('prepay off: no card and no prepay call', async () => {
    mockPrepayOn = false;
    await signIn();
    scriptApi({}, { prepay: paid() });
    renderRouter(APP_DIR, { initialUrl: '/home' });
    expect(await screen.findByText(GREETING)).toBeTruthy();
    expect(screen.queryByText('You’ve paid a $50 deposit')).toBeNull();
    expect(calledPrepay()).toBe(false);
  });
});

// ---------- Phase 5b: WAL-01 deposit row, WAL-14, WAL-06 ----------
// Instants in September (no winter Vancouver wall times, D-N13-01): paid Thu 10 Sep 2:14 pm, applied Fri 18 Sep.
const PAID_AT = '2026-09-10T21:14:00.000Z';
const deposit5b = (over: Partial<DepositInstrument> = {}): DepositInstrument => dep({ id: 'dep-5b', paidAt: PAID_AT, methodLabel: 'Visa •••• 4242', orderId: ORDER_ID, ...over });
const depositInstrument: Instrument = { ...credit(5000), id: 'dep-5b', kind: 'deposit', label: '12D HIFU', source: 'purchase' };
const waitingEt = { reference: 'NB-7K4Q', amountCAD: 50, serviceLabel: '12D HIFU', sentAt: '2026-09-10T21:20:00.000Z' };
const depositsApi = (deposits: DepositInstrument[], waiting: typeof waitingEt | null = null) => ({ 'GET /v1/wallet/deposits': () => ({ status: 200, body: { deposits, pending: waiting } }) });

describe('NANO-16 WAL-01 Booking deposit row', () => {
  it('unused: "Booking deposit · 12D HIFU · Unused · $50.00" → WAL-14', async () => {
    await signIn();
    scriptApi(depositsApi([deposit5b(), deposit5b({ id: 'dep-old', status: 'applied' })]), { wallet: [depositInstrument] });
    const router = renderRouter(APP_DIR, { initialUrl: '/wallet' });
    expect(await screen.findByText('12D HIFU · Unused')).toBeTruthy();
    expect(screen.getAllByText('Booking deposit')).toHaveLength(1); // applied deposits are history, not a row
    expect(screen.getByText('$50.00')).toBeTruthy();
    fireEvent.press(screen.getByText('12D HIFU · Unused'));
    await waitFor(() => expect(router.getPathname()).toBe('/wallet/deposits/dep-5b'));
  });

  it('pending: "e-Transfer · Waiting for the clinic" → WAL-14 pending, even with nothing else in the Wallet', async () => {
    await signIn();
    scriptApi(depositsApi([], waitingEt));
    const router = renderRouter(APP_DIR, { initialUrl: '/wallet' });
    expect(await screen.findByText('e-Transfer · Waiting for the clinic')).toBeTruthy();
    fireEvent.press(screen.getByText('e-Transfer · Waiting for the clinic'));
    await waitFor(() => expect(router.getPathname()).toBe('/wallet/deposits/NB-7K4Q'));
  });

  it('NF-02: rows are titled by plan, unused and pending alike', async () => {
    await signIn();
    scriptApi(depositsApi([deposit5b({ plan: 'full', amountCAD: 550 }), deposit5b({ id: 'dep-fin', plan: 'financed', amountCAD: 1000 })], { ...waitingEt, plan: 'full' } as typeof waitingEt), { wallet: [depositInstrument] });
    renderRouter(APP_DIR, { initialUrl: '/wallet' });
    expect(await screen.findAllByText('Paid in full')).toHaveLength(2);
    expect(screen.getByText('Paying over time')).toBeTruthy();
    expect(screen.queryByText('Booking deposit')).toBeNull();
  });

  it('NF-45: a pending e-Transfer and sent gifts: one "Receipts and history" row, and the balance-help link', async () => {
    await signIn();
    const sentGift: Instrument = {
      ...credit(0),
      id: 'gift-sent',
      kind: 'gift_card',
      label: 'Gift card',
      role: 'sender',
      balanceCents: null,
      gift: { recipientName: 'Sara', recipientPhoneMasked: '(•••) •••-0157', message: null, design: 'birthday', delivery: 'sent', sendAt: null, sentAt: '2026-09-10T21:20:00.000Z', claimedAt: null, amountCents: 5000 },
    };
    scriptApi(depositsApi([], waitingEt), { wallet: [sentGift] });
    renderRouter(APP_DIR, { initialUrl: '/wallet' });
    expect(await screen.findByText('e-Transfer · Waiting for the clinic')).toBeTruthy();
    expect(await screen.findByText('Gifts you sent')).toBeTruthy();
    expect(screen.getAllByText('Receipts and history')).toHaveLength(1);
    expect(screen.getByText('Something’s wrong with a balance?')).toBeTruthy();
  });
});

describe('NANO-16 WAL-14 Booking deposit', () => {
  it('unused: amount, Unused badge, rows, "How it’s used"; Book in Fresha → BKG-08; Ask for a refund → SUP-03 with the deposit', async () => {
    await signIn();
    scriptApi(depositsApi([deposit5b()]));
    const router = renderRouter(APP_DIR, { initialUrl: '/wallet/deposits/dep-5b' });
    expect(await screen.findByText('Unused')).toBeTruthy();
    expect(screen.getByLabelText('Treatment, 12D HIFU')).toBeTruthy();
    expect(screen.getByLabelText('Paid with, Visa •••• 4242')).toBeTruthy();
    expect(screen.getByLabelText('Paid on, Thu 10 Sep, 2:14 pm')).toBeTruthy();
    // S5: a receipt number reads "#R-10482" (NTF-05, manifest); SUP-03 still gets the bare reference.
    expect(screen.getByLabelText('Reference, #R-10482')).toBeTruthy();
    expect(screen.getByText('The front desk takes it off your bill at the visit.')).toBeTruthy();
    expect(screen.getByText('Saved in your Wallet. Pick your time in Fresha whenever you’re ready.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'View receipt' })).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Ask for a refund' }));
    await waitFor(() => expect(router.getPathname()).toBe('/support/contact'));
    expect(router.getSearchParams()).toMatchObject({ reference: 'R-10482', topic: 'Deposit refund' });
    expect(await screen.findByText(/R-10482/)).toBeTruthy();
  });

  it.each([
    ['full', 'Visa •••• 4242', 'Refund'],
    ['financed', 'Klarna', 'Refund of a Klarna payment'],
  ] as const)('NF-47: plan %s → "Ask for a refund" topic follows the plan', async (plan, methodLabel, topic) => {
    await signIn();
    scriptApi(depositsApi([deposit5b({ plan, methodLabel })]));
    const router = renderRouter(APP_DIR, { initialUrl: '/wallet/deposits/dep-5b' });
    fireEvent.press(await screen.findByRole('button', { name: 'Ask for a refund' }));
    await waitFor(() => expect(router.getPathname()).toBe('/support/contact'));
    expect(router.getSearchParams()).toMatchObject({ topic });
  });

  it('unused: Book in Fresha opens BKG-08', async () => {
    await signIn();
    scriptApi(depositsApi([deposit5b()]), { prepay: paid() });
    const router = renderRouter(APP_DIR, { initialUrl: '/wallet/deposits/dep-5b' });
    fireEvent.press(await screen.findByRole('button', { name: 'Book in Fresha' }));
    await waitFor(() => expect(router.getPathname()).toBe('/book/fresha'));
  });

  it('pending: "Waiting" badge, sent time and code, the banner, "View e-Transfer details" → PAY-10; no refund or Fresha', async () => {
    await signIn();
    scriptApi(depositsApi([], waitingEt), { prepay: pending() });
    const router = renderRouter(APP_DIR, { initialUrl: '/wallet/deposits/NB-7K4Q' });
    expect(await screen.findByText('Waiting')).toBeTruthy();
    expect(screen.getByLabelText('Paid with, Interac e-Transfer')).toBeTruthy();
    expect(screen.getByLabelText('Sent on, Thu 10 Sep, 2:20 pm')).toBeTruthy();
    expect(screen.getByLabelText('Reference, NB-7K4Q')).toBeTruthy();
    expect(screen.getByText('Waiting for the clinic')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Ask for a refund' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Book in Fresha' })).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: 'View e-Transfer details' }));
    await waitFor(() => expect(router.getPathname()).toBe('/pay/etransfer'));
  });

  it.each([
    [{ status: 'applied' as const, appliedAt: '2026-09-18T19:00:00.000Z' }, 'Applied', 'Applied Fri 18 Sep by the front desk', 'It was taken off your bill for 12D HIFU.'],
    [{ status: 'refunded' as const, refundedAt: '2026-09-19T19:00:00.000Z' }, 'Refunded', 'Refunded to Visa •••• 4242', 'It can take 3 to 5 business days to show on your statement.'],
    [{ status: 'refunded' as const, method: 'etransfer' as const, methodLabel: 'Interac e-Transfer' }, 'Refunded', 'Refunded by Interac e-Transfer', 'The clinic sent it to the email you paid from.'],
  ])('%j: badge %s, banner "%s"', async (over, badge, title, body) => {
    await signIn();
    scriptApi(depositsApi([deposit5b(over)]));
    renderRouter(APP_DIR, { initialUrl: '/wallet/deposits/dep-5b' });
    expect(await screen.findByText(title)).toBeTruthy();
    expect(screen.getByText(badge)).toBeTruthy();
    expect(screen.getByText(body)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'View receipt' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Ask for a refund' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Book in Fresha' })).toBeNull();
    // D-QA-55: the Refunded badge is neutral (ink on surfaceMuted).
    if (badge === 'Refunded') expect(StyleSheet.flatten(screen.getByText(badge).props.style).color).toBe(themes.light.ink);
  });

  it('F5: "View receipt" opens PAY-09; its Wallet back returns to WAL-14', async () => {
    await signIn();
    scriptApi({
      ...depositsApi([deposit5b()]),
      [`GET /v1/receipts/${ORDER_ID}`]: () => ({
        status: 200,
        body: { orderId: ORDER_ID, reference: 'R-10482', orderReference: 'NB-O-1A2B3C', status: 'paid', lines: [{ label: 'Booking deposit · 12D HIFU', amountCents: 5000 }], taxIncludedCents: 238, totalCents: 5000, methodLabel: 'Visa •••• 4242', paidAt: PAID_AT, refunds: [], sample: true, deposit: { status: 'unused' } },
      }),
    });
    const router = renderRouter(APP_DIR, { initialUrl: '/wallet/deposits/dep-5b' });
    fireEvent.press(await screen.findByRole('button', { name: 'View receipt' }));
    expect(await screen.findByText('Booking deposit · 12D HIFU')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Wallet' }));
    await waitFor(() => expect(router.getPathname()).toBe('/wallet/deposits/dep-5b'));
  });
});

describe('NANO-16 WAL-06 deposit rows', () => {
  it('"Deposit applied · at your visit" without a sign, "e-Transfer deposit · NB-7K4Q · Waiting for the clinic", "Deposit · 12D HIFU" −$50.00', async () => {
    await signIn();
    scriptApi({
      'GET /v1/wallet/history': () => ({
        status: 200,
        body: [
          { id: 'ledger:9', title: 'Deposit applied', subtitle: 'at your visit', amountCents: -5000, sessions: null, reference: null, orderId: null, itemKind: 'deposit', createdAt: '2026-09-18T19:00:00.000Z' },
          { id: 'etransfer:NB-7K4Q', title: 'e-Transfer deposit', subtitle: 'NB-7K4Q · Waiting for the clinic', amountCents: -5000, sessions: null, reference: 'NB-7K4Q', orderId: null, itemKind: 'deposit', createdAt: '2026-09-12T19:00:00.000Z' },
          { id: `order:${ORDER_ID}`, title: 'Deposit · 12D HIFU', subtitle: 'Visa •••• 4242', amountCents: -5000, sessions: null, reference: 'NB-O-1A2B3C', orderId: ORDER_ID, itemKind: 'deposit', createdAt: PAID_AT },
        ],
      }),
    });
    const router = renderRouter(APP_DIR, { initialUrl: '/wallet/history' });
    expect(await screen.findByText('Deposit applied')).toBeTruthy();
    expect(screen.getByText('18 Sep · at your visit')).toBeTruthy();
    expect(screen.getByText('$50.00')).toBeTruthy();
    expect(screen.getAllByText('−$50.00')).toHaveLength(2);
    expect(screen.getByText('12 Sep · NB-7K4Q · Waiting for the clinic')).toBeTruthy();
    expect(screen.getByText('10 Sep · Visa •••• 4242')).toBeTruthy();
    fireEvent.press(screen.getByText('e-Transfer deposit'));
    await waitFor(() => expect(router.getPathname()).toBe('/pay/etransfer/status'));
  });

  it('F4: "Deposit applied" has a chevron and opens WAL-14 with that deposit', async () => {
    await signIn();
    scriptApi({
      ...depositsApi([deposit5b({ status: 'applied', appliedAt: '2026-09-18T19:00:00.000Z' })]),
      'GET /v1/wallet/history': () => ({
        status: 200,
        body: [{ id: 'ledger:9', title: 'Deposit applied', subtitle: 'at your visit', amountCents: -5000, sessions: null, reference: null, orderId: null, itemKind: 'deposit', instrumentId: 'dep-5b', createdAt: '2026-09-18T19:00:00.000Z' }],
      }),
    });
    const router = renderRouter(APP_DIR, { initialUrl: '/wallet/history' });
    fireEvent.press(await screen.findByText('Deposit applied'));
    await waitFor(() => expect(router.getPathname()).toBe('/wallet/deposits/dep-5b'));
    expect(await screen.findByText('Applied Fri 18 Sep by the front desk')).toBeTruthy();
  });
});
