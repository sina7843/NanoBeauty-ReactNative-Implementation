import type { Attempt, Instrument, MethodOption, Order } from '@nano/contracts';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as StripeSdk from '@stripe/stripe-react-native';
import * as SecureStore from 'expo-secure-store';
import { fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';
import { join } from 'node:path';
import { themes } from '@nano/design-tokens';
import { StyleSheet } from 'react-native';
import { giftDraft } from '../payments/giftDraft';
import { haptics } from '../platform/haptics';

jest.mock('expo-application', () => ({ nativeApplicationVersion: '1.0.0', applicationId: 'com.nanobeauty.app.dev' }));
jest.mock('../config/env', () => ({ getEnv: () => ({ appVariant: 'development', apiUrl: 'http://api.test' }) }));
let mockFeatures = { legacyMembership: false };
let mockPresets = [50, 100, 150, 200];
jest.mock('../settings/useSettings', () => ({
  useSettings: () => ({
    data: {
      data: {
        settings: {
          bookingMode: 'handoff',
          gift: { presetsCAD: mockPresets, customRangeCAD: [25, 500], expiry: null, designs: ['thanks', 'birthday', 'holiday', 'love'] },
          clinicHours: null,
          ratingLine: { on: false, source: 'Fresha' },
          sample: true,
        },
        features: mockFeatures,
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
const order = (over: Partial<Order> = {}): Order => ({
  id: ORDER_ID,
  reference: 'NB-O-1A2B3C',
  kind: 'package',
  title: 'SQT Bio-Microneedling · 4 sessions',
  detail: null,
  amountCents: 120000,
  status: 'pending',
  createdAt: '2026-10-06T17:00:00.000Z',
  ...over,
});
const attempt = (status: Attempt['status'], over: Partial<Attempt> = {}): Attempt => ({
  id: ATTEMPT_ID,
  reference: 'PAY-88213',
  orderId: ORDER_ID,
  method: 'card',
  status,
  redirectUrl: null,
  methodLabel: status === 'succeeded' ? 'Visa •••• 4242' : null,
  failureReason: status === 'declined' ? 'declined' : null,
  ...over,
});
const pkg: Instrument = {
  id: '3b5c3e1a-4d2f-4a6b-9c8d-7e6f5a4b3c2d',
  kind: 'package',
  label: 'Laser · Underarms · 6 sessions',
  source: 'purchase',
  status: 'active',
  balanceCents: null,
  sessions: { total: 6, used: 3, remaining: 3 },
  expiresAt: '2027-02-28T08:00:00.000Z',
  last4: null,
  role: 'owner',
  gift: null,
};
const credit: Instrument = { ...pkg, id: '4b5c3e1a-4d2f-4a6b-9c8d-7e6f5a4b3c2d', kind: 'credit', label: 'Clinic credit', source: 'clinic', balanceCents: 4000, sessions: null, expiresAt: null };
const sentGift: Instrument = {
  ...pkg,
  id: '5b5c3e1a-4d2f-4a6b-9c8d-7e6f5a4b3c2d',
  kind: 'gift_card',
  label: 'Gift card',
  source: 'gift',
  balanceCents: 10000,
  sessions: null,
  expiresAt: null,
  role: 'sender',
  gift: { recipientName: 'Sara', recipientPhoneMasked: '(604) •••-••57', message: 'Happy birthday!', design: 'birthday', delivery: 'scheduled', sendAt: '2026-12-24T17:00:00.000Z', sentAt: null, claimedAt: null },
};

type Reply = { status: number; body?: unknown };
let routes: Record<string, (body: Record<string, unknown>) => Reply>;
let calls: { key: string; raw: string }[];
const envelope = (code: string) => ({ error: { code, message: code, requestId: 'req-1' } });

function scriptApi(extra: Record<string, (body: Record<string, unknown>) => Reply> = {}) {
  calls = [];
  routes = {
    'GET /v1/me': () => ({
      status: 200,
      body: { customer: { id: 'c1', phone: '+16045550123', firstName: 'Maria', lastName: 'Chen', email: null }, consents: [], roles: [], permissions: [], next: 'done', sessionExpiresAt: '2099-01-01T00:00:00.000Z' },
    }),
    'GET /v1/content/home': () => ({ status: 404, body: envelope('not_found') }),
    [`GET /v1/orders/${ORDER_ID}`]: () => ({ status: 200, body: order() }),
    ...extra,
  };
  global.fetch = jest.fn(async (url: string, init: { method?: string; body?: string }) => {
    const key = `${init.method ?? 'GET'} ${url.replace('http://api.test', '')}`;
    calls.push({ key, raw: init.body ?? '' });
    const r = routes[key]?.(init.body ? JSON.parse(init.body) : {}) ?? { status: 404, body: envelope('not_found') };
    return new Response(r.body === undefined ? null : JSON.stringify(r.body), { status: r.status, headers: { 'content-type': 'application/json' } });
  }) as unknown as typeof fetch;
}
// WP-18: the app asks for its own platform's methods (jest-expo runs as iOS).
const METHODS = `GET /v1/orders/${ORDER_ID}/methods?platform=ios`;
const methods = (list: MethodOption[] = [{ method: 'card', available: true, note: null }]) => ({ status: 200, body: { order: order(), methods: list } });

async function signIn() {
  await SecureStore.setItemAsync(
    'nano.session.v2',
    JSON.stringify({ accessToken: 'acc', refreshToken: 'ref', accessExpiresAt: '2099-01-01T00:00:00.000Z', sessionExpiresAt: '2099-01-01T00:00:00.000Z' }),
  );
}

beforeEach(async () => {
  mockFeatures = { legacyMembership: false };
  mockPresets = [50, 100, 150, 200];
  giftDraft.clear();
  await AsyncStorage.clear();
  await SecureStore.deleteItemAsync('nano.session.v2');
});

/** The route names inside the `pay` modal stack (R4-PAY-1). */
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

describe('Wallet (WAL-01…06)', () => {
  it('guest can still send a gift; signed-in shows server balances, sent gifts and history', async () => {
    scriptApi();
    renderRouter(APP_DIR, { initialUrl: '/wallet' });
    expect(await screen.findByText('Sign in to see your credit, packages and gift cards. You can still send a gift card.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Send a gift card' })).toBeTruthy();
  });

  it('shows packages, credit and sent gifts exactly as the server reports', async () => {
    await signIn();
    scriptApi({ 'GET /v1/wallet': () => ({ status: 200, body: { instruments: [pkg, credit, sentGift], asOf: '2026-10-06T17:00:00.000Z' } }) });
    renderRouter(APP_DIR, { initialUrl: '/wallet' });
    expect(await screen.findByText('3 of 6 left')).toBeTruthy();
    // N-PAY-5: "Laser package" / "Underarms · use by …" as on WAL-01.
    expect(screen.getByText('Laser package')).toBeTruthy();
    expect(screen.getByText(/^Underarms · use by /)).toBeTruthy();
    expect(screen.getByText('$40')).toBeTruthy();
    expect(screen.getByText('Gifts you sent')).toBeTruthy();
    expect(screen.getByText(/^Sends /)).toBeTruthy();
  });

  it('WP-3: a gift whose text failed is not titled "Sent to"', async () => {
    await signIn();
    const failed = { ...sentGift, gift: { ...sentGift.gift!, delivery: 'failed' as const, sendAt: null } };
    scriptApi({ 'GET /v1/wallet': () => ({ status: 200, body: { instruments: [failed], asOf: '2026-10-06T17:00:00.000Z' } }) });
    renderRouter(APP_DIR, { initialUrl: '/wallet' });
    expect(await screen.findByText('Couldn’t text Sara')).toBeTruthy();
    expect(screen.queryByText('Sent to Sara')).toBeNull();
  });

  it('empty wallet', async () => {
    await signIn();
    scriptApi({ 'GET /v1/wallet': () => ({ status: 200, body: { instruments: [], asOf: '2026-10-06T17:00:00.000Z' } }) });
    renderRouter(APP_DIR, { initialUrl: '/wallet' });
    expect(await screen.findByText('Nothing here yet')).toBeTruthy();
  });

  it('membership stays unreachable while the flag is off (D38)', async () => {
    await signIn();
    scriptApi();
    const router = renderRouter(APP_DIR, { initialUrl: '/wallet/membership' });
    await waitFor(() => expect(router.getPathname()).toBe('/home'));
  });
});

describe('payment (PAY-01…09)', () => {
  it('package → card → paid: only a provider token is sent, never the card number; receipt is itemised', async () => {
    await signIn();
    let confirmed = false;
    scriptApi({
      'GET /v1/packages': () => ({
        status: 200,
        body: [{ id: 'pkg_sqt_4', name: 'SQT Bio-Microneedling · 4 sessions', serviceId: 'svc_sqt', sessions: 4, priceCents: 120000, regularCents: 140000, validityMonths: 12, status: 'live', terms: ['Each visit uses one session.'], sample: true }],
      }),
      'POST /v1/orders': () => ({ status: 200, body: order() }),
      [METHODS]: () => methods(),
      [`POST /v1/orders/${ORDER_ID}/attempts`]: () => ({ status: 200, body: attempt('requires_action') }),
      [`POST /v1/payments/attempts/${ATTEMPT_ID}/confirm`]: (b) => {
        confirmed = b.paymentToken === 'tok_visa';
        return { status: 200, body: attempt('succeeded') };
      },
      [`GET /v1/payments/attempts/${ATTEMPT_ID}`]: () => ({ status: 200, body: attempt(confirmed ? 'succeeded' : 'requires_action') }),
      [`GET /v1/receipts/${ORDER_ID}`]: () => ({
        status: 200,
        body: { orderId: ORDER_ID, reference: 'PAY-88213', orderReference: 'NB-O-1A2B3C', status: 'paid', lines: [{ label: 'SQT Bio-Microneedling · 4 sessions', amountCents: 120000 }], taxIncludedCents: 5714, totalCents: 120000, methodLabel: 'Visa •••• 4242', paidAt: '2026-10-06T17:00:00.000Z', refunds: [], sample: true },
      }),
    });
    const router = renderRouter(APP_DIR, { initialUrl: '/wallet/buy-package' });
    expect(await screen.findByText('Saves $200 · use within 12 months')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Continue to payment' }));
    await waitFor(() => expect(router.getPathname()).toBe('/pay/method'));
    expect(await screen.findByText('$1,200.00')).toBeTruthy(); // PAY-01 summary in display-md, with cents as on the board (R4-PAY-5)
    fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(router.getPathname()).toBe('/pay/card'));
    fireEvent.changeText(await screen.findByLabelText('Card number'), '4242 4242 4242 4242');
    fireEvent.changeText(screen.getByLabelText('Expiry'), '12/29');
    fireEvent.changeText(screen.getByLabelText('Security code'), '123');
    fireEvent.changeText(screen.getByLabelText('Postal code'), 'V3L 5H1');
    fireEvent.press(screen.getByRole('button', { name: 'Pay $1,200.00' }));
    const successHaptic = jest.spyOn(haptics, 'confirmed');
    expect(await screen.findByText('Payment received')).toBeTruthy();
    // R5-PAY-3: PAY-05 names the kind.
    expect(screen.getByText('$1,200.00 package paid with Visa •••• 4242. A receipt is in your Wallet.')).toBeTruthy();
    // N-DS-2: one success haptic once the provider confirms.
    await waitFor(() => expect(successHaptic).toHaveBeenCalledTimes(1));
    successHaptic.mockRestore();
    // PAY 01: the card number never left the device.
    expect(calls.some((c) => c.raw.includes('4242 4242') || c.raw.includes('4242424242424242') || c.raw.includes('123'))).toBe(false);
    expect(await AsyncStorage.getItem('nano.private.payment')).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: 'View receipt' }));
    expect(await screen.findByText('GST included')).toBeTruthy();
    // F5 (NANO-16.1): PAY-09 is pushed over PAY-05, so its back returns to PAY-05 (was R4-PAY-1's modal root).
    await waitFor(() => expect(router.getPathname()).toBe(`/pay/receipt/${ORDER_ID}`));
    expect(payRoutes(router.getRouterState()).slice(-2)).toEqual(['status', 'receipt/[id]']);
    expect(screen.getByRole('button', { name: 'Payment' })).toBeTruthy();
    expect(screen.getByText('$57.14')).toBeTruthy();
    expect(screen.getByText('PAY-88213')).toBeTruthy();
    // WP-21: the receipt also carries the order reference Receipts and history shows.
    expect(screen.getByText('NB-O-1A2B3C')).toBeTruthy();
  });

  it('R4-PAY-3: the PAY-03 sheet has Close, which cancels the attempt; the body is in ink', async () => {
    await signIn();
    scriptApi({ [`POST /v1/payments/attempts/${ATTEMPT_ID}/cancel`]: () => ({ status: 200, body: attempt('cancelled') }) });
    renderRouter(APP_DIR, { initialUrl: `/pay/provider?attempt=${ATTEMPT_ID}&order=${ORDER_ID}&method=klarna` });
    expect(await screen.findByText('Paying with Klarna')).toBeTruthy();
    const body = screen.getByText(/^Klarna opens in a secure window/);
    expect(StyleSheet.flatten(body.props.style).color).toBe(themes.light.ink);
    fireEvent.press(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(calls.some((c) => c.key === `POST /v1/payments/attempts/${ATTEMPT_ID}/cancel`)).toBe(true));
  });

  it('declined: nothing charged, another method can be chosen', async () => {
    await signIn();
    scriptApi({
      [METHODS]: () => methods(),
      [`POST /v1/orders/${ORDER_ID}/attempts`]: () => ({ status: 200, body: attempt('requires_action') }),
      [`POST /v1/payments/attempts/${ATTEMPT_ID}/confirm`]: () => ({ status: 200, body: attempt('declined') }),
      [`GET /v1/payments/attempts/${ATTEMPT_ID}`]: () => ({ status: 200, body: attempt('declined') }),
    });
    const router = renderRouter(APP_DIR, { initialUrl: `/pay/card?attempt=${ATTEMPT_ID}&order=${ORDER_ID}` });
    fireEvent.changeText(await screen.findByLabelText('Card number'), '4000 0000 0000 0002');
    fireEvent.changeText(screen.getByLabelText('Expiry'), '12/29');
    fireEvent.changeText(screen.getByLabelText('Security code'), '123');
    fireEvent.changeText(screen.getByLabelText('Postal code'), 'V3L 5H1');
    const failed = jest.spyOn(haptics, 'failed');
    fireEvent.press(screen.getByRole('button', { name: 'Pay $1,200.00' }));
    expect(await screen.findByText('Your bank declined the payment')).toBeTruthy();
    // N-DS-2: one error haptic on a decline.
    await waitFor(() => expect(failed).toHaveBeenCalledTimes(1));
    failed.mockRestore();
    expect(screen.getByText('Nothing was charged. Try another card or method.')).toBeTruthy();
    // R5-PAY-3: PAY-06 shows no reference.
    expect(screen.queryByText(/Reference/)).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: 'Try another method' }));
    await waitFor(() => expect(router.getPathname()).toBe('/pay/method'));
    // R4-PAY-1: one method screen in the pay stack, never a stale one under it.
    expect(payRoutes(router.getRouterState()).filter((n) => n === 'method')).toHaveLength(1);
  });

  it('R5-PAY-3: PAY-07 a cancelled Klarna attempt names Klarna', async () => {
    await signIn();
    scriptApi({ [`GET /v1/payments/attempts/${ATTEMPT_ID}`]: () => ({ status: 200, body: attempt('cancelled', { method: 'klarna' }) }) });
    renderRouter(APP_DIR, { initialUrl: `/pay/status?attempt=${ATTEMPT_ID}&order=${ORDER_ID}` });
    expect(await screen.findByText('You left Klarna before finishing. Nothing was charged.')).toBeTruthy();
  });

  it('R5-PAY-2: PAY-01 none has no lock caption', async () => {
    await signIn();
    scriptApi({ [METHODS]: () => methods([]) });
    renderRouter(APP_DIR, { initialUrl: `/pay/method?order=${ORDER_ID}` });
    expect(await screen.findByText('Online payment isn’t available right now')).toBeTruthy();
    expect(screen.queryByText(/processed securely/)).toBeNull();
  });

  it('no method switched on: says so and offers the clinic instead', async () => {
    await signIn();
    scriptApi({ [METHODS]: () => methods([]) });
    renderRouter(APP_DIR, { initialUrl: `/pay/method?order=${ORDER_ID}` });
    expect(await screen.findByText('Online payment isn’t available right now')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Call the clinic' })).toBeTruthy();
  });

  it('financing that isn’t offered for the amount is shown but can’t be chosen, with a neutral note', async () => {
    await signIn();
    scriptApi({
      [METHODS]: () =>
        methods([
          { method: 'card', available: true, note: null },
          { method: 'klarna', available: false, note: 'Not offered for this amount' },
        ]),
    });
    renderRouter(APP_DIR, { initialUrl: `/pay/method?order=${ORDER_ID}` });
    const klarna = await screen.findByRole('radio', { name: 'Klarna, Not offered for this amount' });
    expect(klarna.props.accessibilityState).toMatchObject({ disabled: true });
  });

  it('WP-18: on iOS only Apple Pay is offered, as the wallet button, never Google Pay', async () => {
    await signIn();
    scriptApi({
      [METHODS]: () =>
        methods([
          { method: 'apple_pay', available: true, note: null },
          { method: 'google_pay', available: true, note: null },
          { method: 'card', available: true, note: null },
        ]),
    });
    renderRouter(APP_DIR, { initialUrl: `/pay/method?order=${ORDER_ID}` });
    expect(await screen.findByRole('button', { name: 'Apple Pay' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Google Pay' })).toBeNull();
    expect(screen.queryByRole('radio', { name: /Google Pay/ })).toBeNull();
    expect(screen.getByText('Or pay with')).toBeTruthy();
  });

  describe('Stripe provider (D-QA-46, mocked SDK)', () => {
    const stripeMethods = (list: MethodOption[]) => ({ status: 200, body: { order: order(), methods: list, stripePublishableKey: 'pk_test_fake' } });

    it('card: confirmed in Stripe’s sheet with the attempt’s client secret, then the API status; no dev token confirm', async () => {
      await signIn();
      scriptApi({
        [METHODS]: () => stripeMethods([{ method: 'card', available: true, note: null }]),
        [`POST /v1/orders/${ORDER_ID}/attempts`]: () => ({ status: 200, body: attempt('requires_action', { clientSecret: 'pi_1_secret_fake' }) }),
        [`GET /v1/payments/attempts/${ATTEMPT_ID}`]: () => ({ status: 200, body: attempt('succeeded') }),
      });
      const router = renderRouter(APP_DIR, { initialUrl: `/pay/method?order=${ORDER_ID}` });
      fireEvent.press(await screen.findByRole('button', { name: 'Continue' }));
      await waitFor(() => expect(router.getPathname()).toBe('/pay/status'));
      expect(StripeSdk.initStripe).toHaveBeenCalledWith(expect.objectContaining({ publishableKey: 'pk_test_fake', merchantIdentifier: 'merchant.com.nanobeauty.app' }));
      expect(StripeSdk.initPaymentSheet).toHaveBeenCalledWith(expect.objectContaining({ paymentIntentClientSecret: 'pi_1_secret_fake' }));
      expect(StripeSdk.presentPaymentSheet).toHaveBeenCalled();
      expect(calls.some((c) => c.key.endsWith('/confirm'))).toBe(false);
    });

    it('card sheet closed: the attempt is cancelled and the person stays on the methods', async () => {
      await signIn();
      jest.mocked(StripeSdk.presentPaymentSheet).mockResolvedValueOnce({ error: { code: 'Canceled', message: 'closed', localizedMessage: 'closed', declineCode: null, stripeErrorCode: null, type: null } } as never);
      scriptApi({
        [METHODS]: () => stripeMethods([{ method: 'card', available: true, note: null }]),
        [`POST /v1/orders/${ORDER_ID}/attempts`]: () => ({ status: 200, body: attempt('requires_action', { clientSecret: 'pi_1_secret_fake' }) }),
        [`POST /v1/payments/attempts/${ATTEMPT_ID}/cancel`]: () => ({ status: 200, body: attempt('cancelled') }),
      });
      const router = renderRouter(APP_DIR, { initialUrl: `/pay/method?order=${ORDER_ID}` });
      fireEvent.press(await screen.findByRole('button', { name: 'Continue' }));
      await waitFor(() => expect(calls.some((c) => c.key === `POST /v1/payments/attempts/${ATTEMPT_ID}/cancel`)).toBe(true));
      expect(router.getPathname()).toBe('/pay/method');
    });

    it('Apple Pay hidden when the device can’t use it (Expo Go); shown and confirmed natively when it can', async () => {
      await signIn();
      const list: MethodOption[] = [
        { method: 'apple_pay', available: true, note: null },
        { method: 'card', available: true, note: null },
      ];
      scriptApi({ [METHODS]: () => stripeMethods(list) });
      const first = renderRouter(APP_DIR, { initialUrl: `/pay/method?order=${ORDER_ID}` });
      expect(await screen.findByRole('radio', { name: /credit card/ })).toBeTruthy();
      await waitFor(() => expect(StripeSdk.isPlatformPaySupported).toHaveBeenCalled());
      expect(screen.queryByRole('button', { name: 'Apple Pay' })).toBeNull();
      first.unmount();

      jest.mocked(StripeSdk.isPlatformPaySupported).mockResolvedValue(true);
      scriptApi({
        [METHODS]: () => stripeMethods(list),
        [`POST /v1/orders/${ORDER_ID}/attempts`]: () => ({ status: 200, body: attempt('requires_action', { method: 'apple_pay', clientSecret: 'pi_2_secret_fake' }) }),
        [`GET /v1/payments/attempts/${ATTEMPT_ID}`]: () => ({ status: 200, body: attempt('succeeded', { method: 'apple_pay' }) }),
      });
      const router = renderRouter(APP_DIR, { initialUrl: `/pay/method?order=${ORDER_ID}` });
      fireEvent.press(await screen.findByRole('button', { name: 'Apple Pay' }));
      await waitFor(() => expect(router.getPathname()).toBe('/pay/status'));
      expect(StripeSdk.confirmPlatformPayPayment).toHaveBeenCalledWith('pi_2_secret_fake', expect.objectContaining({ applePay: expect.objectContaining({ currencyCode: 'CAD', merchantCountryCode: 'CA' }) }));
      jest.mocked(StripeSdk.isPlatformPaySupported).mockResolvedValue(false);
    });
  });

  it('WP-1: opening the card form saves no relaunch marker', async () => {
    await signIn();
    scriptApi({
      [METHODS]: () => methods(),
      [`POST /v1/orders/${ORDER_ID}/attempts`]: () => ({ status: 200, body: attempt('requires_action') }),
    });
    const router = renderRouter(APP_DIR, { initialUrl: `/pay/method?order=${ORDER_ID}` });
    fireEvent.press(await screen.findByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(router.getPathname()).toBe('/pay/card'));
    expect(await AsyncStorage.getItem('nano.private.payment')).toBeNull();
  });

  it('WP-1: a relaunch drops a marker the server reports as settled', async () => {
    await signIn();
    await AsyncStorage.setItem('nano.entry.primerSeen.v1', '1');
    await AsyncStorage.setItem('nano.private.payment', JSON.stringify({ attemptId: ATTEMPT_ID, orderId: ORDER_ID, startedAt: Date.now() - 60_000 }));
    scriptApi({ [`GET /v1/payments/attempts/${ATTEMPT_ID}`]: () => ({ status: 200, body: attempt('cancelled') }) });
    const router = renderRouter(APP_DIR, { initialUrl: '/' });
    await waitFor(() => expect(router.getPathname()).toBe('/home'), { timeout: 8000 });
    await waitFor(async () => expect(await AsyncStorage.getItem('nano.private.payment')).toBeNull());
    expect(router.getPathname()).toBe('/home');
  });

  it('relaunch mid-payment checks with the provider instead of forgetting (PAY 07)', async () => {
    await signIn();
    await AsyncStorage.setItem('nano.entry.primerSeen.v1', '1');
    await AsyncStorage.setItem('nano.private.payment', JSON.stringify({ attemptId: ATTEMPT_ID, orderId: ORDER_ID, startedAt: Date.now() - 60_000 }));
    scriptApi({ [`GET /v1/payments/attempts/${ATTEMPT_ID}`]: () => ({ status: 200, body: attempt('processing') }) });
    const router = renderRouter(APP_DIR, { initialUrl: '/' });
    await waitFor(() => expect(router.getPathname()).toBe('/pay/status'), { timeout: 8000 });
    expect(await screen.findByText('Waiting for your bank…')).toBeTruthy();
  });

  it('NG-WP-3: a relaunch with an interrupted Klarna/3-D Secure attempt (requires_action) opens the status check', async () => {
    await signIn();
    await AsyncStorage.setItem('nano.entry.primerSeen.v1', '1');
    await AsyncStorage.setItem('nano.private.payment', JSON.stringify({ attemptId: ATTEMPT_ID, orderId: ORDER_ID, startedAt: Date.now() - 60_000 }));
    scriptApi({ [`GET /v1/payments/attempts/${ATTEMPT_ID}`]: () => ({ status: 200, body: attempt('requires_action') }) });
    const router = renderRouter(APP_DIR, { initialUrl: '/' });
    await waitFor(() => expect(router.getPathname()).toBe('/pay/status'), { timeout: 8000 });
  });
});

describe('gift cards (WAL-13, 08–11)', () => {
  it('design → value → recipient → review: the order carries exactly what was chosen', async () => {
    await signIn();
    let sent: Record<string, unknown> = {};
    scriptApi({
      'POST /v1/orders': (b) => {
        sent = b;
        return { status: 200, body: order({ kind: 'gift', title: 'Gift card for Sara', amountCents: 15000 }) };
      },
      [METHODS]: () => methods(),
    });
    const router = renderRouter(APP_DIR, { initialUrl: '/wallet/gift/design' });
    fireEvent.press(await screen.findByRole('radio', { name: 'Birthday' }));
    fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(router.getPathname()).toBe('/wallet/gift/value'));
    fireEvent.press(screen.getByRole('radio', { name: '$150' }));
    fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(router.getPathname()).toBe('/wallet/gift/recipient'));
    fireEvent.changeText(screen.getByLabelText('Their name'), 'Sara');
    fireEvent.changeText(screen.getByLabelText('Their mobile number'), '(604) 555-0157');
    fireEvent.changeText(screen.getByLabelText('Message'), 'Happy birthday!');
    fireEvent.press(screen.getByRole('button', { name: 'Review' }));
    await waitFor(() => expect(router.getPathname()).toBe('/wallet/gift/review'));
    expect(screen.getByText('Now, by text')).toBeTruthy();
    expect(screen.getByText('None')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Pay $150.00' }));
    await waitFor(() => expect(router.getPathname()).toBe('/pay/method'));
    expect(sent).toMatchObject({
      kind: 'gift',
      gift: { design: 'birthday', amountCents: 15000, recipientName: 'Sara', recipientPhone: '(604) 555-0157', message: 'Happy birthday!', sendAt: null },
    });
  });

  it('custom value outside the range is explained', async () => {
    giftDraft.set({ design: 'love' });
    renderRouter(APP_DIR, { initialUrl: '/wallet/gift/value' });
    fireEvent.changeText(await screen.findByLabelText('Or choose an amount'), '900');
    fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    expect(await screen.findByText('Choose an amount from $25 to $500')).toBeTruthy();
  });

  it('claim: valid code shows the gift, then it is added; an unknown code gives a reference for the clinic', async () => {
    await signIn();
    scriptApi({
      'POST /v1/gifts/lookup': (b) => ({
        status: 200,
        body:
          b.code === 'ABCDEFGH4821'
            ? { state: 'valid', amountCents: 10000, recipientName: 'Sara', fromName: 'Leila', message: 'Treat yourself.', design: 'birthday', reference: 'GC-4821' }
            : { state: 'notfound', amountCents: null, recipientName: null, fromName: null, message: null, design: null, reference: 'GC-4829' },
      }),
      'POST /v1/gifts/claim': () => ({ status: 200, body: {} }),
    });
    renderRouter(APP_DIR, { initialUrl: '/wallet/claim?code=ABCDEFGH4821' });
    fireEvent.press(await screen.findByRole('button', { name: 'Check code' }));
    expect(await screen.findByText('“Treat yourself.”')).toBeTruthy();
    // R5-WAL-4: WAL-11 sets the message as body 15/22 in the serif italic (not accent 18/26).
    expect(StyleSheet.flatten(screen.getByText('“Treat yourself.”').props.style)).toMatchObject({ fontFamily: 'Fraunces-Italic', fontSize: 15 });
    expect(screen.getByText('For you, from Leila')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Add to my Wallet' }));
    expect(await screen.findByText('Added to your Wallet')).toBeTruthy();
  });

  it('WP-12: a cleared custom amount leaves nothing chosen', async () => {
    giftDraft.set({ design: 'love' });
    renderRouter(APP_DIR, { initialUrl: '/wallet/gift/value' });
    const field = await screen.findByLabelText('Or choose an amount');
    fireEvent.changeText(field, '75');
    expect(giftDraft.get().amountCents).toBeNull();
    fireEvent.changeText(field, '');
    expect(screen.getByRole('button', { name: 'Continue' }).props.accessibilityState).toMatchObject({ disabled: true });
  });

  it('R5-WAL-2: WAL-08 tiles are equal grid cells, shown only in the preset state', async () => {
    mockPresets = [50, 100, 150];
    giftDraft.set({ design: 'love' });
    renderRouter(APP_DIR, { initialUrl: '/wallet/gift/value' });
    await screen.findByRole('radio', { name: '$100' });
    const tiles = screen.getAllByRole('radio').map((r) => StyleSheet.flatten(r.props.style));
    expect(tiles).toHaveLength(3);
    for (const tile of tiles) {
      expect(tile.width).toBe(tiles[0].width);
      expect(tile.width).toBeDefined();
      expect(tile.flex).toBeUndefined();
    }
    fireEvent.changeText(screen.getByLabelText('Or choose an amount'), '75');
    expect(screen.queryAllByRole('radio')).toHaveLength(0);
  });

  it('R5-DS-6: WAL-13 opens with the first design checked and Continue enabled', async () => {
    renderRouter(APP_DIR, { initialUrl: '/wallet/gift/design' });
    await waitFor(() => expect(screen.getByRole('radio', { name: 'Thank you' }).props.accessibilityState).toMatchObject({ checked: true }));
    expect(screen.getByRole('button', { name: 'Continue' }).props.accessibilityState).not.toMatchObject({ disabled: true });
  });

  it('WP-14: a short code is a field error, not "not found"', async () => {
    await signIn();
    scriptApi();
    renderRouter(APP_DIR, { initialUrl: '/wallet/claim' });
    fireEvent.changeText(await screen.findByLabelText('Gift code'), 'NB-7Q4K');
    fireEvent.press(screen.getByRole('button', { name: 'Check code' }));
    expect(await screen.findByText('That code is too short. Codes have 12 letters and numbers.')).toBeTruthy();
    expect(calls.some((c) => c.key === 'POST /v1/gifts/lookup')).toBe(false);
  });

  it('claim: not found shows support with a reference', async () => {
    await signIn();
    scriptApi({ 'POST /v1/gifts/lookup': () => ({ status: 200, body: { state: 'notfound', amountCents: null, recipientName: null, fromName: null, message: null, design: null, reference: 'GC-4829' } }) });
    renderRouter(APP_DIR, { initialUrl: '/wallet/claim' });
    fireEvent.changeText(await screen.findByLabelText('Gift code'), 'ABCDEFGH4829');
    fireEvent.press(screen.getByRole('button', { name: 'Check code' }));
    expect(await screen.findByText('We couldn’t find this gift card')).toBeTruthy();
    expect(screen.getByText(/GC-4829/)).toBeTruthy();
  });
});

describe('balance help (WAL-12)', () => {
  it('sends the question with the chosen balance and gets a reference', async () => {
    await signIn();
    let body: Record<string, unknown> = {};
    scriptApi({
      'GET /v1/wallet': () => ({
        status: 200,
        body: { instruments: [pkg, credit, { ...pkg, id: '7b5c3e1a-4d2f-4a6b-9c8d-7e6f5a4b3c2d', kind: 'membership', label: 'Gold', source: 'legacy', sessions: null, expiresAt: null }], asOf: '2026-10-06T17:00:00.000Z' },
      }),
      'POST /v1/wallet/help': (b) => {
        body = b;
        return { status: 200, body: { reference: 'BH-1A2B3C' } };
      },
    });
    renderRouter(APP_DIR, { initialUrl: '/wallet/help' });
    expect(await screen.findByText('Shows 3 of 6 left')).toBeTruthy();
    // R4-PAY-9: credit with cents, no membership option, never an empty "Shows ".
    expect(screen.getByText('Shows $40.00')).toBeTruthy();
    expect(screen.queryByText('Gold')).toBeNull();
    // R4-PAY-8: the note follows the clinic's reply time (none set here: no time clause).
    expect(screen.getByText(/^We check against the clinic’s records[ .]/)).toBeTruthy();
    fireEvent.changeText(screen.getByLabelText('What did you expect?'), 'I thought I had 4 left');
    fireEvent.press(screen.getByRole('button', { name: 'Send to the clinic' }));
    expect(await screen.findByText('Sent to the clinic')).toBeTruthy();
    // R4-PAY-11: "Back to Wallet" sits in the footer bar.
    expect(within(screen.getByTestId('screen-footer')).getByRole('button', { name: 'Back to Wallet' })).toBeTruthy();
    expect(body).toMatchObject({ instrumentId: pkg.id, expected: 'I thought I had 4 left' });
    // R5-DS-8: WAL-12 sent keeps its TopBar; content starts 8 down (board `padding: 8px 20px 16px`).
    let wrap = screen.getByText('Sent to the clinic').parent;
    while (wrap && StyleSheet.flatten(wrap.props.style)?.paddingTop === undefined) wrap = wrap.parent;
    expect(StyleSheet.flatten(wrap?.props.style).paddingTop).toBe(8);
  });
});

describe('F3: WAL-12 lists only live balances', () => {
  it('an unused deposit is offered; applied/refunded ($0) deposits are not; zero credit and gift cards stay', async () => {
    await signIn();
    const dep = (id: string, label: string, balanceCents: number): Instrument => ({ ...pkg, id, kind: 'deposit', label, source: 'purchase', balanceCents, sessions: null, expiresAt: null });
    scriptApi({
      'GET /v1/wallet': () => ({
        status: 200,
        body: {
          instruments: [
            dep('8b5c3e1a-4d2f-4a6b-9c8d-7e6f5a4b3c2d', 'Biomicroneedling SQT', 5000),
            dep('9b5c3e1a-4d2f-4a6b-9c8d-7e6f5a4b3c2d', '12D HIFU', 0),
            { ...credit, balanceCents: 0 },
            { ...pkg, id: 'ab5c3e1a-4d2f-4a6b-9c8d-7e6f5a4b3c2d', kind: 'gift_card', label: 'Gift card', sessions: null, balanceCents: 0, last4: '4821' },
          ],
          asOf: '2026-10-06T17:00:00.000Z',
        },
      }),
    });
    renderRouter(APP_DIR, { initialUrl: '/wallet/help' });
    expect(await screen.findByRole('radio', { name: /^Biomicroneedling SQT/ })).toBeTruthy();
    expect(screen.getByText('Shows $50.00')).toBeTruthy();
    expect(screen.queryByText('12D HIFU')).toBeNull();
    expect(screen.getByRole('radio', { name: /^Clinic credit/ })).toBeTruthy();
    expect(screen.getByRole('radio', { name: /^Gift card •••• 4821/ })).toBeTruthy();
  });
});

describe('NANO-13 Wallet board states (N-PAY-5…9)', () => {
  const membership: Instrument = { ...pkg, id: '6b5c3e1a-4d2f-4a6b-9c8d-7e6f5a4b3c2d', kind: 'membership', label: 'Gold', source: 'legacy', sessions: null, expiresAt: null };

  it('N-PAY-6: a guest still has the Account button', async () => {
    scriptApi();
    const router = renderRouter(APP_DIR, { initialUrl: '/wallet' });
    fireEvent.press(await screen.findByRole('button', { name: 'Account' }));
    await waitFor(() => expect(router.getPathname()).toBe('/account'));
  });

  it('N-PAY-5: an active membership reads "Active"', async () => {
    await signIn();
    scriptApi({ 'GET /v1/wallet': () => ({ status: 200, body: { instruments: [membership], asOf: '2026-10-06T17:00:00.000Z' } }) });
    renderRouter(APP_DIR, { initialUrl: '/wallet' });
    expect(await screen.findByText('Active')).toBeTruthy();
    expect(screen.getByText('From the old app')).toBeTruthy();
  });

  it('N-PAY-7: empty shows no history row; a reconciling credit carries the note without an extra banner', async () => {
    await signIn();
    scriptApi({ 'GET /v1/wallet': () => ({ status: 200, body: { instruments: [], asOf: '2026-10-06T17:00:00.000Z' } }) });
    const first = renderRouter(APP_DIR, { initialUrl: '/wallet' });
    expect(await screen.findByText('Nothing here yet')).toBeTruthy();
    expect(screen.queryByText('Receipts and history')).toBeNull();
    first.unmount();
    const checking = { ...pkg, status: 'reconciling' as const, sessions: null };
    const checkingCredit = { ...credit, status: 'reconciling' as const, balanceCents: null };
    scriptApi({ 'GET /v1/wallet': () => ({ status: 200, body: { instruments: [checkingCredit, checking], asOf: '2026-10-06T17:00:00.000Z' } }) });
    renderRouter(APP_DIR, { initialUrl: '/wallet' });
    expect(await screen.findByText('Receipts and history')).toBeTruthy();
    expect(screen.queryByText('We’re checking this balance with the clinic’s records. It’ll show here once confirmed.')).toBeNull();
  });

  it('R4-PAY-2: WAL-02 ledger lines are whole dollars', async () => {
    await signIn();
    const line = (amountCents: number, createdAt: string) => ({ kind: amountCents < 0 ? ('redeem' as const) : ('adjust' as const), label: 'Line', amountCents, sessions: null, reference: 'NB-1', createdAt });
    scriptApi({
      [`GET /v1/wallet/instruments/${credit.id}`]: () => ({ status: 200, body: { instrument: credit, lines: [line(-1000, '2026-09-12T18:00:00.000Z'), line(5000, '2026-08-28T18:00:00.000Z')], terms: [] } }),
    });
    renderRouter(APP_DIR, { initialUrl: `/wallet/credit?id=${credit.id}` });
    expect(await screen.findByText('−$10')).toBeTruthy();
    expect(screen.getByText('+$50')).toBeTruthy();
    expect(screen.queryByText('−$10.00')).toBeNull();
  });

  it('N-PAY-8: WAL-03 used sessions read "Session n" with the date and no value', async () => {
    await signIn();
    const redeem = (createdAt: string) => ({ kind: 'redeem' as const, label: 'Used at your visit', amountCents: null, sessions: -1, reference: 'NB-19877', professional: 'Anna Petrova', createdAt });
    scriptApi({
      [`GET /v1/wallet/instruments/${pkg.id}`]: () => ({
        status: 200,
        body: { instrument: pkg, lines: [redeem('2026-08-28T18:00:00.000Z'), redeem('2026-07-24T18:00:00.000Z'), { kind: 'purchase', label: 'Package bought', amountCents: null, sessions: 6, reference: 'NB-O-1', createdAt: '2026-06-01T18:00:00.000Z' }], terms: [] },
      }),
    });
    renderRouter(APP_DIR, { initialUrl: `/wallet/packages/${pkg.id}` });
    expect(await screen.findByText('Session 2')).toBeTruthy();
    expect(screen.getByText('Session 1')).toBeTruthy();
    expect(screen.queryByText('−1')).toBeNull();
    // Q-5-2: the ledger line names who did the session.
    expect(screen.getByText('28 Aug with Anna')).toBeTruthy();
  });

  it('N-PAY-9: WAL-08 starts on $100; a typed $600 previews $600 with the error and Continue off', async () => {
    giftDraft.set({ design: 'love' });
    renderRouter(APP_DIR, { initialUrl: '/wallet/gift/value' });
    expect((await screen.findByRole('radio', { name: '$100' })).props.accessibilityState).toMatchObject({ checked: true });
    expect(giftDraft.get().amountCents).toBe(10000);
    fireEvent.changeText(screen.getByLabelText('Or choose an amount'), '600');
    expect(screen.getByText('Choose an amount from $25 to $500')).toBeTruthy();
    expect(screen.getByText('$600')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Continue' }).props.accessibilityState).toMatchObject({ disabled: true });
  });
});

describe('NANO-13 payment layout (N-PAY-3, N-PAY-4)', () => {
  it('N-PAY-4: a bank check keeps the card form with "Confirm with your bank", then the result shows on its own screen', async () => {
    await signIn();
    let verified = false;
    scriptApi({
      [`POST /v1/payments/attempts/${ATTEMPT_ID}/confirm`]: () => ({ status: 200, body: attempt('requires_action') }),
      [`GET /v1/payments/attempts/${ATTEMPT_ID}`]: () => ({ status: 200, body: attempt(verified ? 'succeeded' : 'requires_action') }),
    });
    const router = renderRouter(APP_DIR, { initialUrl: `/pay/card?attempt=${ATTEMPT_ID}&order=${ORDER_ID}` });
    fireEvent.changeText(await screen.findByLabelText('Card number'), '4000 0000 0000 3220');
    fireEvent.changeText(screen.getByLabelText('Expiry'), '12/29');
    fireEvent.changeText(screen.getByLabelText('Security code'), '123');
    fireEvent.changeText(screen.getByLabelText('Postal code'), 'V3L 5H1');
    fireEvent.press(screen.getByRole('button', { name: 'Pay $1,200.00' }));
    expect(await screen.findByText('Confirm with your bank')).toBeTruthy();
    expect(router.getPathname()).toBe('/pay/card');
    verified = true;
    await waitFor(() => expect(router.getPathname()).toBe('/pay/status'), { timeout: 8000 });
    expect(await screen.findByText('Payment received')).toBeTruthy();
    // N-PAY-3: the result's actions are in the pinned footer, not inside the status block.
    expect(screen.getByRole('button', { name: 'Continue' })).toBeTruthy();
  });
});

describe('NANO-13 phase 3b: wallet and payment', () => {
  const history = (id: string, itemKind: string | null) => ({ id, title: id, subtitle: 'Card', amountCents: -1000, sessions: null, reference: null, orderId: null, itemKind: itemKind as never, createdAt: '2026-07-14T17:00:00.000Z' });

  it('NG-WP-10: WAL-06 icons follow the item (gift, package, refund, other)', async () => {
    const { historyIcon } = jest.requireActual('../payments/queries') as typeof import('../payments/queries');
    expect(historyIcon(history('order:1', 'gift_card'))).toBe('gift');
    expect(historyIcon(history('order:2', 'package'))).toBe('package');
    expect(historyIcon(history('refund:3', null))).toBe('arrow-clockwise');
    expect(historyIcon(history('ledger:4', 'credit'))).toBe('receipt');
  });

  it('F2: PAY-01/02 summary labels — package and gift card unchanged, a deposit reads "Deposit" with its service line', () => {
    const { orderKindLabel, orderCaption } = jest.requireActual('../payments/queries') as typeof import('../payments/queries');
    expect(orderKindLabel(order())).toBe('Package');
    expect(orderCaption(order())).toBe('SQT Bio-Microneedling · 4 sessions');
    expect(orderKindLabel(order({ kind: 'gift', detail: 'For Sara · sent by text' }))).toBe('Gift card');
    expect(orderCaption(order({ kind: 'gift', detail: 'For Sara · sent by text' }))).toBe('For Sara · sent by text');
    expect(orderKindLabel(order({ kind: 'deposit', title: 'Booking deposit', detail: '12D HIFU' }))).toBe('Deposit');
    expect(orderCaption(order({ kind: 'deposit', title: 'Booking deposit', detail: '12D HIFU' }))).toBe('12D HIFU · you pick the time in Fresha next');
  });

  it('NG-WP-14: WAL-12 shows the error with Try again when the Wallet can’t load; a gift card help names it', async () => {
    await signIn();
    let fail = true;
    const gift = { ...pkg, id: '7b5c3e1a-4d2f-4a6b-9c8d-7e6f5a4b3c2d', kind: 'gift_card' as const, label: 'Gift card', sessions: null, balanceCents: 9500, last4: '4821' };
    scriptApi({
      'GET /v1/wallet': () => (fail ? { status: 500, body: envelope('internal_error') } : { status: 200, body: { instruments: [gift], asOf: '2026-10-06T17:00:00.000Z' } }),
      'POST /v1/wallet/help': () => ({ status: 200, body: { reference: 'BH-1A2B3C' } }),
    });
    renderRouter(APP_DIR, { initialUrl: '/wallet/help' });
    expect(await screen.findByText('Something went wrong', {}, { timeout: 8000 })).toBeTruthy();
    fail = false;
    fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Which balance looks wrong?')).toBeTruthy();
    expect(screen.getByRole('radio', { name: /^Gift card •••• 4821/ })).toBeTruthy();
    fireEvent.changeText(screen.getByLabelText('What did you expect?'), 'I thought it had $115 left');
    fireEvent.press(screen.getByRole('button', { name: 'Send to the clinic' }));
    expect(await screen.findByText('We’re checking your gift card against our records and will text you within 1 business day.')).toBeTruthy();
  });

  it('NG-WP-8: WAL-10 shows the recipient once as "Sara · (604) 555-0157"', async () => {
    await signIn();
    scriptApi();
    giftDraft.set({ design: 'birthday', amountCents: 10000, recipientName: 'Sara', recipientPhone: '(604) 555-0157', message: '', sendAt: null });
    renderRouter(APP_DIR, { initialUrl: '/wallet/gift/review' });
    expect(await screen.findByText('Sara · (604) 555-0157')).toBeTruthy();
    expect(screen.queryByText(/^To Sara/)).toBeNull();
    expect(screen.getByLabelText('Total, $100.00')).toBeTruthy();
  });

  it('NG-WP-other b: WAL-07 "Back soon" keeps its price and can’t be chosen', async () => {
    await signIn();
    scriptApi({
      'GET /v1/packages': () => ({
        status: 200,
        body: [
          { id: 'pkg_sqt_4', name: 'SQT Bio-Microneedling · 4 sessions', serviceId: 'svc_sqt', sessions: 4, priceCents: 120000, regularCents: null, validityMonths: null, status: 'live', terms: [], sample: true },
          { id: 'pkg_leg', name: 'Full leg and feet · 6 sessions', serviceId: 'svc_laser', sessions: 6, priceCents: 135000, regularCents: null, validityMonths: null, status: 'unavailable', terms: [], sample: true },
        ],
      }),
    });
    renderRouter(APP_DIR, { initialUrl: '/wallet/buy-package' });
    const row = await screen.findByRole('radio', { name: 'Full leg and feet · 6 sessions, Back soon, $1,350' });
    expect(row.props.accessibilityState).toMatchObject({ disabled: true });
  });

  it('Group A #32 / R5-DS-9: WAL-07 lists the clinic’s imported packages with no Sample line; a sample list puts it after the info group', async () => {
    await signIn();
    // Two of the six packages in content/clinic-2026-12/seed/packages.json, as GET /v1/packages returns them after the import.
    const imported = [
      { id: 'pkg_sqt_4', name: 'Biomicroneedling SQT · 4 sessions', serviceId: 'svc_sqt', sessions: 4, priceCents: 129900, regularCents: 140000, validityMonths: null, status: 'live', terms: ['Each visit uses one session.'], sample: false },
      { id: 'pkg_laser_underarms_6', name: 'Laser · Underarms · 6 sessions', serviceId: 'svc_laser', sessions: 6, priceCents: 32100, regularCents: 37800, validityMonths: 12, status: 'live', terms: [], sample: false },
    ];
    let list: unknown[] = imported;
    scriptApi({ 'GET /v1/packages': () => ({ status: 200, body: list }) });
    const r = renderRouter(APP_DIR, { initialUrl: '/wallet/buy-package' });
    expect(await screen.findByText('Biomicroneedling SQT · 4 sessions')).toBeTruthy();
    expect(screen.getByText('Laser · Underarms · 6 sessions')).toBeTruthy();
    expect(screen.queryByText('Packages and prices wait for the clinic’s list.')).toBeNull();
    expect(screen.queryByText('Sample')).toBeNull();
    r.unmount();
    list = imported.map((p) => ({ ...p, sample: true }));
    renderRouter(APP_DIR, { initialUrl: '/wallet/buy-package' });
    expect(await screen.findByText('Packages and prices wait for the clinic’s list.')).toBeTruthy();
    const tree = JSON.stringify(screen.toJSON());
    expect(tree.indexOf('Book sessions any time')).toBeLessThan(tree.indexOf('Packages and prices wait for the clinic’s list.'));
  });

  it('NG-WP-other c / d: PAY-01 summary and the none-state footer', async () => {
    await signIn();
    scriptApi({ [METHODS]: () => methods([]) });
    renderRouter(APP_DIR, { initialUrl: `/pay/method?order=${ORDER_ID}` });
    expect(await screen.findByLabelText('Package, $1,200.00, SQT Bio-Microneedling · 4 sessions')).toBeTruthy();
    const footer = screen.getByTestId('screen-footer');
    expect(within(footer).getByRole('button', { name: 'Call the clinic' })).toBeTruthy();
    expect(within(footer).getByRole('button', { name: 'Try again' })).toBeTruthy();
  });

  it('NG-WP-other e: PAY-09 offers "Share or save PDF" in the footer', async () => {
    await signIn();
    scriptApi({
      [`GET /v1/receipts/${ORDER_ID}`]: () => ({
        status: 200,
        body: { orderId: ORDER_ID, reference: 'PAY-88213', orderReference: 'NB-O-1A2B3C', status: 'paid', lines: [{ label: 'Package', amountCents: 120000 }], taxIncludedCents: 5714, totalCents: 120000, methodLabel: 'Visa •••• 4242', paidAt: '2026-10-06T17:00:00.000Z', refunds: [], sample: true },
      }),
    });
    renderRouter(APP_DIR, { initialUrl: `/pay/receipt/${ORDER_ID}` });
    expect(await screen.findByText('PAY-88213')).toBeTruthy();
    expect(within(screen.getByTestId('screen-footer')).getByRole('button', { name: 'Share or save PDF' })).toBeTruthy();
  });

  it('R5-PAY-1: "Share or save PDF" writes a real PDF of the receipt rows and opens the share sheet; a failure says so', async () => {
    const Print = jest.requireMock('expo-print') as { printToFileAsync: jest.Mock };
    const Sharing = jest.requireMock('expo-sharing') as { isAvailableAsync: jest.Mock; shareAsync: jest.Mock };
    Print.printToFileAsync.mockClear();
    Sharing.shareAsync.mockClear();
    await signIn();
    scriptApi({
      [`GET /v1/receipts/${ORDER_ID}`]: () => ({
        status: 200,
        body: { orderId: ORDER_ID, reference: 'PAY-88213', orderReference: 'NB-O-1A2B3C', status: 'paid', lines: [{ label: 'SQT <Bio> & co', amountCents: 120000 }], taxIncludedCents: 5714, totalCents: 120000, methodLabel: 'Visa •••• 4242', paidAt: '2026-10-06T17:00:00.000Z', refunds: [], sample: true },
      }),
    });
    renderRouter(APP_DIR, { initialUrl: `/pay/receipt/${ORDER_ID}` });
    const footer = await screen.findByTestId('screen-footer');
    fireEvent.press(await within(footer).findByRole('button', { name: 'Share or save PDF' }));
    await waitFor(() => expect(Sharing.shareAsync).toHaveBeenCalledWith('file:///cache/Print/receipt.pdf', expect.objectContaining({ mimeType: 'application/pdf', UTI: 'com.adobe.pdf' })));
    const html: string = Print.printToFileAsync.mock.calls[0][0].html;
    // The screen's rows, escaped; the sample tax line stays labelled.
    expect(html).toContain('SQT &lt;Bio&gt; &amp; co');
    expect(html).toContain('Total paid');
    expect(html).toContain('$1,200.00');
    expect(html).toContain('PAY-88213');
    expect(html).toContain('NB-O-1A2B3C');
    expect(html).toContain('Sample: Tax lines follow the clinic’s accountant.');
    // R5-DS-2: PAY-09's footer is plain (no surface bar).
    expect(StyleSheet.flatten(footer.props.style).borderTopWidth).toBeUndefined();
    Sharing.isAvailableAsync.mockResolvedValueOnce(false);
    fireEvent.press(within(footer).getByRole('button', { name: 'Share or save PDF' }));
    expect(await screen.findByText('The PDF couldn’t be made. Try again.')).toBeTruthy();
  });

  it('NG-WP-other k: WAL-11 claimed has no footer button, only the clinic help', async () => {
    await signIn();
    scriptApi({ 'POST /v1/gifts/lookup': () => ({ status: 200, body: { state: 'claimed', amountCents: null, recipientName: null, fromName: null, message: null, design: null, reference: 'GC-5520' } }) });
    renderRouter(APP_DIR, { initialUrl: '/wallet/claim' });
    fireEvent.changeText(await screen.findByLabelText('Gift code'), 'ABCDEFGH5520');
    fireEvent.press(screen.getByRole('button', { name: 'Check code' }));
    expect(await screen.findByText('Already claimed')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
    expect(screen.queryByTestId('screen-footer')).toBeNull();
  });

  it('NG-WP-11: WAL-04 Sends reads with the weekday, minutes and zone', async () => {
    await signIn();
    const summer = { ...sentGift, gift: { ...sentGift.gift!, sendAt: '2027-07-23T16:00:00.000Z' } };
    scriptApi({ [`GET /v1/wallet/instruments/${summer.id}`]: () => ({ status: 200, body: { instrument: summer, lines: [], terms: [] } }) });
    renderRouter(APP_DIR, { initialUrl: `/wallet/gift-cards/${summer.id}` });
    expect(await screen.findByText(/^Fri 23 Jul( 2027)?, 9:00 am PT$/)).toBeTruthy();
  });
});
