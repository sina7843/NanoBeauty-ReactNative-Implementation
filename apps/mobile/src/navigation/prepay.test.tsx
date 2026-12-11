import type { Attempt, Catalog, Instrument, MethodOption, Order, PrepayStatus, Receipt } from '@nano/contracts';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { join } from 'node:path';
import { basket } from '../booking/basket';

// NANO-16 phase 4a: pay before booking on the real screens (BKG-01, BKG-10, BKG-12, PAY-01, PAY-05/06/07, PAY-09).

jest.mock('expo-application', () => ({ nativeApplicationVersion: '1.0.0', applicationId: 'com.nanobeauty.app.dev' }));
jest.mock('expo-web-browser', () => ({ openBrowserAsync: jest.fn(async () => ({ type: 'dismiss' })) }));
jest.mock('../config/env', () => ({ getEnv: () => ({ appVariant: 'development', apiUrl: 'http://api.test' }) }));
let mockPrepayOn = true;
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
          prepay: {
            enabled: mockPrepayOn,
            amountCAD: 50,
            methods: { card: true, wallets: true, klarna: true, affirm: true },
            etransfer: { enabled: true, email: 'payments@nanobeauty.ca', gate: 'confirm', expireDays: 3 },
            financingMinCAD: 200,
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
const METHODS = `GET /v1/orders/${ORDER_ID}/methods?platform=ios`;
const depositMethods: MethodOption[] = [
  { method: 'apple_pay', available: true, note: null },
  { method: 'card', available: true, note: null },
  { method: 'klarna', available: false, note: 'Klarna and Affirm are available for payments over $200' },
  { method: 'affirm', available: false, note: 'Klarna and Affirm are available for payments over $200' },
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

  it('deposit: BKG-01 line → BKG-12 three steps → PAY-01 deposit header, e-Transfer row, Klarna/Affirm under the minimum, policy line', async () => {
    await signIn();
    scriptApi({
      'POST /v1/prepay/orders': () => ({ status: 200, body: depositOrder() }),
      [METHODS]: () => ({ status: 200, body: { order: depositOrder(), methods: depositMethods } }),
    });
    const router = renderRouter(APP_DIR, { initialUrl: '/book/service?service=svc_hifu' });
    expect(await screen.findByText('Pay a $50 deposit now, then pick your time in Fresha.')).toBeTruthy();
    await pressWhenReady('Continue');
    await waitFor(() => expect(router.getPathname()).toBe('/book/how-it-works'));
    expect(screen.getByText('1. Pay a $50 deposit in the app')).toBeTruthy();
    expect(screen.getByText('2. Pick your time in Fresha')).toBeTruthy();
    expect(screen.getByText('3. We take it off your bill at the visit')).toBeTruthy();
    expect(screen.getByText('Sample: deposit amount set by the clinic')).toBeTruthy();
    expect(screen.getByText('Don’t show this again')).toBeTruthy();
    // No order is created until the customer reaches PAY-01 (backing out of BKG-01/12 leaves nothing behind).
    expect(calls.some((c) => c.key === 'POST /v1/prepay/orders')).toBe(false);
    fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(router.getPathname()).toBe('/pay/method'));
    expect(await screen.findByText('$50.00')).toBeTruthy();
    expect(screen.getByText('Deposit')).toBeTruthy();
    expect(screen.getByText('12D HIFU · you pick the time in Fresha next')).toBeTruthy();
    const posts = calls.filter((c) => c.key === 'POST /v1/prepay/orders');
    expect(posts).toHaveLength(1);
    expect(posts[0]!.body).toMatchObject({ serviceId: 'svc_hifu' });
    expect(router.getSearchParams()).toMatchObject({ order: ORDER_ID });
    // Methods per API; Klarna/Affirm disabled with the board's note; e-Transfer as its own row.
    expect(screen.getByRole('radio', { name: 'Klarna, Only for payments over $200' }).props.accessibilityState).toMatchObject({ disabled: true });
    expect(screen.getByRole('radio', { name: 'Affirm, Only for payments over $200' })).toBeTruthy();
    expect(screen.getByText('Confirmed by the clinic, usually within 2 business hours')).toBeTruthy();
    expect(screen.getByText('Free to cancel up to 24 h before. Later cancellations keep the deposit.')).toBeTruthy();
    expect(screen.getAllByText('Sample').length).toBeGreaterThan(0);
    expect(screen.getByText('Paid securely through [payment provider].')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Interac e-Transfer, Confirmed by the clinic, usually within 2 business hours' }));
    await waitFor(() => expect(router.getPathname()).toBe('/pay/etransfer'));
    expect(router.getSearchParams()).toMatchObject({ order: ORDER_ID });
  });

  it('BKG-12 dismissed: the deposit step still comes before Fresha (straight to PAY-01)', async () => {
    await signIn();
    await AsyncStorage.setItem('nano.booking.howItWorksDismissed', '1');
    scriptApi({
      'POST /v1/prepay/orders': () => ({ status: 200, body: depositOrder() }),
      [METHODS]: () => ({ status: 200, body: { order: depositOrder(), methods: depositMethods } }),
    });
    const router = renderRouter(APP_DIR, { initialUrl: '/book/how-it-works?service=svc_hifu' });
    await waitFor(() => expect(router.getPathname()).toBe('/pay/method'));
    expect(await screen.findByText('12D HIFU · you pick the time in Fresha next')).toBeTruthy();
  });

  it('credit ≥ deposit: "Use credit and continue" spends it, then BKG-12 → BKG-08 without PAY-01', async () => {
    await signIn();
    let prepay = status();
    scriptApi(
      {
        'GET /v1/prepay/status': () => ({ status: 200, body: prepay }),
        'POST /v1/prepay/use-credit': () => {
          prepay = status({ state: 'paid' });
          return { status: 200, body: prepay };
        },
      },
      { wallet: [credit(9500)] },
    );
    const router = renderRouter(APP_DIR, { initialUrl: '/book/service?service=svc_hifu' });
    expect(await screen.findByText('Your $95 credit covers the deposit')).toBeTruthy();
    await pressWhenReady('Use credit and continue');
    await waitFor(() => expect(router.getPathname()).toBe('/book/how-it-works'));
    expect(calls.filter((c) => c.key === 'POST /v1/prepay/use-credit').map((c) => c.body.serviceId)).toEqual(['svc_hifu']);
    // Step 1 still reads correctly: the deposit is saved in the Wallet.
    expect(screen.getByText(/It’s saved in your Wallet/)).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(router.getPathname()).toBe('/book/fresha'));
    expect(calls.some((c) => c.key === 'POST /v1/prepay/orders')).toBe(false);
  });

  it('credit under the deposit is not offered: deposit line instead', async () => {
    await signIn();
    scriptApi({}, { wallet: [credit(4000)] });
    renderRouter(APP_DIR, { initialUrl: '/book/service?service=svc_hifu' });
    expect(await screen.findByText('Pay a $50 deposit now, then pick your time in Fresha.')).toBeTruthy();
    expect(screen.queryByText(/credit covers/)).toBeNull();
  });

  it('several treatments: one deposit covers the visit', async () => {
    await signIn();
    scriptApi();
    basket.ensure('svc_sqt');
    renderRouter(APP_DIR, { initialUrl: '/book/service?service=svc_hifu' });
    expect(await screen.findByText('One $50 deposit covers this visit.')).toBeTruthy();
  });

  it('laser path (BKG-10) reaches the same deposit step before Fresha', async () => {
    await signIn();
    scriptApi();
    const router = renderRouter(APP_DIR, { initialUrl: '/book/service?service=svc_laser' });
    await screen.findByRole('button', { name: 'Choose laser areas' });
    await pressWhenReady('Choose laser areas');
    await waitFor(() => expect(router.getPathname()).toBe('/book/areas'));
    fireEvent.press(screen.getByLabelText('Upper lip, $50'));
    expect(screen.getByText('Pay a $50 deposit now, then pick your time in Fresha.')).toBeTruthy();
    await pressWhenReady('Continue');
    await waitFor(() => expect(router.getPathname()).toBe('/book/how-it-works'));
    expect(screen.getByText('1. Pay a $50 deposit in the app')).toBeTruthy();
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

  it.each(['PREPAY_OFF', 'conflict'])('creating the deposit order answers 409 %s → BKG-08 (today’s hand-off / already paid)', async (code) => {
    await signIn();
    scriptApi({ 'POST /v1/prepay/orders': () => ({ status: 409, body: envelope(code) }) });
    const router = renderRouter(APP_DIR, { initialUrl: '/pay/method?service=svc_hifu' });
    await waitFor(() => expect(router.getPathname()).toBe('/book/fresha'));
  });

  it('PAY-06 "Try another method" returns to the PAY-01 that created the deposit order, never a second one', async () => {
    await signIn();
    scriptApi({
      'POST /v1/prepay/orders': () => ({ status: 200, body: depositOrder() }),
      [METHODS]: () => ({ status: 200, body: { order: depositOrder(), methods: depositMethods } }),
      [`POST /v1/orders/${ORDER_ID}/attempts`]: () => ({ status: 200, body: attempt('processing') }),
      [`GET /v1/payments/attempts/${ATTEMPT_ID}`]: () => ({ status: 200, body: attempt('declined') }),
    });
    const router = renderRouter(APP_DIR, { initialUrl: '/pay/method?service=svc_hifu' });
    await waitFor(() => expect(router.getSearchParams()).toMatchObject({ order: ORDER_ID }));
    fireEvent.press(await screen.findByRole('button', { name: 'Continue' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Try another method' }));
    await waitFor(() => expect(router.getPathname()).toBe('/pay/method'));
    expect(payRoutes(router.getRouterState())).toEqual(['method']);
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
    paidAt: '2026-12-10T22:14:00.000Z',
    refunds: [],
    sample: true,
    deposit,
  });

  it.each([
    [{ status: 'unused' as const }, 'Unused', true],
    [{ status: 'applied' as const, appliedAt: '2026-12-18T19:00:00.000Z' }, 'Applied Fri 18 Dec', false],
    [{ status: 'refunded' as const, refundedAt: '2026-12-19T19:00:00.000Z' }, 'Refunded', false],
  ])('status %j reads %s', async (deposit, label, note) => {
    await signIn();
    scriptApi({ [`GET /v1/receipts/${ORDER_ID}`]: () => ({ status: 200, body: receipt(deposit) }) });
    renderRouter(APP_DIR, { initialUrl: `/pay/receipt/${ORDER_ID}` });
    expect(await screen.findByText('Booking deposit · 12D HIFU')).toBeTruthy();
    expect(screen.getByLabelText(`Status, ${label}`)).toBeTruthy();
    expect(screen.getByText('Thu 10 Dec, 2:14 pm')).toBeTruthy();
    expect(screen.queryByText('Taken off your bill at your visit.') !== null).toBe(note);
    // Deposit receipts have no order row (board); other receipts keep it.
    expect(screen.queryByText('NB-O-1A2B3C')).toBeNull();
    expect(screen.getByRole('button', { name: 'Something’s wrong? Get help' })).toBeTruthy();
  });
});
