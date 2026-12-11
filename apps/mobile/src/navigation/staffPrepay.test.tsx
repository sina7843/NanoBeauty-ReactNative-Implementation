import type { StaffEtransfer } from '@nano/contracts';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { join } from 'node:path';
import { Linking } from 'react-native';

jest.mock('expo-application', () => ({ nativeApplicationVersion: '1.0.0', applicationId: 'com.nanobeauty.app.dev' }));
jest.mock('../config/env', () => ({ getEnv: () => ({ appVariant: 'development', apiUrl: 'http://api.test' }) }));
const PREPAY = {
  enabled: true,
  amountCAD: 50,
  methods: { card: true, wallets: true, klarna: true, affirm: true },
  etransfer: { enabled: true, email: 'payments@nanobeauty.ca', gate: 'confirm', expireDays: 3 },
  financingMinCAD: 200,
  remindUnbookedDays: 2,
};
const mockSettings = {
  version: 7,
  settings: {
    bookingMode: 'handoff',
    prepay: PREPAY,
    freeChangeHours: 48,
    lateCancelOutcome: 'credit',
    lateChangeOutcome: 'credit',
    noShowOutcome: 'keepDeposit',
    slotHoldMinutes: 10,
    slotHoldWarningMinutes: 2,
    paymentMethods: { card: true, applePay: true, googlePay: true, klarna: true, affirm: false },
    financingLine: { on: false, minCAD: 500 },
    gift: { presetsCAD: [50, 100], customRangeCAD: [25, 500], expiry: null, designs: ['thanks'] },
    consultation: { priceCAD: 20, credited: true },
    secondApprover: { on: false, fields: ['price', 'policy', 'offerTerms'] },
    clinicHours: null,
    ratingLine: { on: false, source: 'Fresha' },
    giftRefundDays: 14,
    reminderSender: 'fresha',
    reminderHours: [48, 3],
    quietHours: { start: '21:00', end: '08:00' },
    deletionGraceDays: 30,
    sample: true,
  },
  features: { legacyMembership: false },
  clinic: { timezone: 'America/Vancouver', phone: null, address: '555 6th St', name: 'Nano Beauty', parking: null, directionsUrl: null, supportReplyTime: null },
};
jest.mock('../settings/useSettings', () => ({
  settingsQueryKey: ['settings'],
  useSettings: () => ({ data: { data: mockSettings, source: 'network' }, isPending: false, isError: false, refetch: jest.fn(async () => undefined) }),
}));

const APP_DIR = join(__dirname, '../app');
jest.setTimeout(60_000);

const OWNER = ['today.view', 'requests.manage', 'inbox.manage', 'value.redeem', 'value.lookup', 'customers.view', 'content.draft', 'team.manage', 'rules.manage', 'prepay.etransfer.confirm'];
const DESK = ['today.view', 'requests.manage', 'inbox.manage', 'value.redeem', 'value.lookup', 'customers.view', 'prepay.etransfer.confirm'];
const EDITOR = ['content.draft', 'selling.draft'];
let me: { roles: string[]; permissions: string[] };
type Reply = { status: number; body?: unknown };
let routes: Record<string, (body: Record<string, unknown>) => Reply>;
let calls: { key: string; body: Record<string, unknown> }[];
const envelope = (code: string, extra: object = {}) => ({ error: { code, message: code, requestId: 'r', ...extra } });

const ago = (min: number) => new Date(Date.now() - min * 60_000).toISOString();
const et = (over: Partial<StaffEtransfer> = {}): StaffEtransfer => ({
  reference: 'NB-7K4Q',
  customer: { id: 'c9', name: 'Maria Chen', phone: '(604) 555-0123', phoneE164: '+16045550123' },
  amountCAD: 50,
  amountReceivedCAD: null,
  serviceLabel: '12D HIFU',
  status: 'sent',
  state: 'pending',
  createdAt: ago(30),
  sentAt: ago(25),
  overdue: false,
  confirmedAt: null,
  confirmedBy: null,
  ...over,
});
const PENDING = [
  et({ reference: 'NB-9D2M', customer: { id: 'c3', name: 'Emma Wilson', phone: '(604) 555-0188', phoneE164: '+16045550188' }, sentAt: ago(27 * 60), overdue: true }),
  et({ reference: 'NB-3P9X', customer: { id: 'c2', name: 'Leila Karimi', phone: '(604) 555-0160', phoneE164: '+16045550160' }, sentAt: ago(3 * 60) }),
  et(),
];
/** Presses the dialog's copy of a button whose label the footer also uses. */
async function pressInDialog(name: string, footer: unknown) {
  const all = await screen.findAllByRole('button', { name });
  fireEvent.press(all.find((b) => b !== footer)!);
}
// The manifest's NB-9D2L can't exist: the code alphabet has no L (ETRANSFER_REFERENCE), so the test uses NB-9D2M.
const counts = { pending: 3, confirmed: 1, notreceived: 0, overdue: 1 };

function scriptApi(extra: Record<string, (body: Record<string, unknown>) => Reply> = {}) {
  calls = [];
  routes = {
    'GET /v1/me': () => ({
      status: 200,
      body: { customer: { id: 'c1', phone: '+17785550111', firstName: 'Farah', lastName: 'Staff', email: null }, consents: [], roles: me.roles, permissions: me.permissions, next: 'done', sessionExpiresAt: '2099-01-01T00:00:00.000Z' },
    }),
    'GET /v1/content/home': () => ({ status: 404, body: envelope('not_found') }),
    'GET /v1/staff/summary': () => ({ status: 200, body: { myWaiting: 0, waitingApprovals: 0, secondApprover: false, etransfers: me.permissions.includes('prepay.etransfer.confirm') ? { pending: 3, overdue: 1 } : null } }),
    'GET /v1/staff/etransfers?view=pending': () => ({ status: 200, body: { view: 'pending', rows: PENDING, counts } }),
    ...extra,
  };
  global.fetch = jest.fn(async (url: string, init: { method?: string; body?: string } = {}) => {
    const key = `${init.method ?? 'GET'} ${url.replace('http://api.test', '')}`;
    const body = init.body ? JSON.parse(init.body) : {};
    calls.push({ key, body });
    const r = routes[key]?.(body) ?? { status: 404, body: envelope('not_found') };
    return new Response(r.body === undefined ? null : JSON.stringify(r.body), { status: r.status, headers: { 'content-type': 'application/json' } });
  }) as unknown as typeof fetch;
}

beforeEach(async () => {
  me = { roles: ['Front desk'], permissions: DESK };
  await AsyncStorage.clear();
  await SecureStore.setItemAsync(
    'nano.session.v2',
    JSON.stringify({ accessToken: 'acc', refreshToken: 'ref', accessExpiresAt: '2099-01-01T00:00:00.000Z', sessionExpiresAt: '2099-01-01T00:00:00.000Z' }),
  );
});

describe('STF-01 e-Transfers tile (NANO-16)', () => {
  it('Front desk and Owner see the count and the overdue hint; an Editor does not', async () => {
    scriptApi();
    let view = renderRouter(APP_DIR, { initialUrl: '/staff' });
    const tile = await screen.findByRole('button', { name: /^e-Transfers to confirm · 3/ });
    await waitFor(() => expect(screen.getByText('Emma Wilson’s is over a day old')).toBeTruthy());
    expect(screen.getByText('27 h')).toBeTruthy();
    fireEvent.press(tile);
    await waitFor(() => expect(view.getPathname()).toBe('/staff/etransfers'));
    view.unmount();

    me = { roles: ['Owner'], permissions: OWNER };
    scriptApi();
    view = renderRouter(APP_DIR, { initialUrl: '/staff' });
    expect(await screen.findByRole('button', { name: /^e-Transfers to confirm · 3/ })).toBeTruthy();
    view.unmount();

    me = { roles: ['Editor'], permissions: EDITOR };
    scriptApi();
    renderRouter(APP_DIR, { initialUrl: '/staff' });
    expect(await screen.findByText('Content')).toBeTruthy();
    expect(screen.queryByText(/e-Transfers to confirm/)).toBeNull();
    expect(calls.some((c) => c.key.startsWith('GET /v1/staff/etransfers'))).toBe(false);
  });
});

describe('STF-43 e-Transfers queue', () => {
  it('pending rows oldest first with ages and the overdue badge; the other views and empty', async () => {
    scriptApi({
      'GET /v1/staff/etransfers?view=confirmed': () => ({ status: 200, body: { view: 'confirmed', rows: [et({ state: 'confirmed', status: 'received', confirmedAt: ago(5), confirmedBy: 'Farah', amountReceivedCAD: 50 })], counts } }),
      'GET /v1/staff/etransfers?view=notreceived': () => ({ status: 200, body: { view: 'notreceived', rows: [], counts } }),
    });
    const view = renderRouter(APP_DIR, { initialUrl: '/staff/etransfers' });
    expect(await screen.findByText('Emma Wilson')).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Pending (3)' })).toBeTruthy();
    expect(screen.getByText('Check the clinic’s bank for each e-Transfer, then confirm it here.')).toBeTruthy();
    expect(screen.getByText('NB-9D2M · 27 h ago')).toBeTruthy();
    expect(screen.getByText('NB-3P9X · 3 h ago')).toBeTruthy();
    expect(screen.getByText('NB-7K4Q · 25 min ago')).toBeTruthy();
    expect(screen.getAllByText('Over 1 day')).toHaveLength(1);

    fireEvent.press(screen.getByRole('tab', { name: 'Confirmed' }));
    expect(await screen.findByText(/NB-7K4Q · by Farah · /)).toBeTruthy();
    expect(screen.getByText('Today')).toBeTruthy();
    expect(screen.getByText('The customer is notified when you confirm. Their deposit shows in their Wallet as Unused.')).toBeTruthy();

    fireEvent.press(screen.getByRole('tab', { name: 'Not received' }));
    expect(await screen.findByText('Nothing here yet.')).toBeTruthy();

    fireEvent.press(screen.getByRole('tab', { name: 'Pending (3)' }));
    fireEvent.press(await screen.findByRole('button', { name: /^Maria Chen/ }));
    await waitFor(() => expect(view.getPathname()).toBe('/staff/etransfers/NB-7K4Q'));
  });

  it('no pending e-Transfers shows the empty state', async () => {
    scriptApi({ 'GET /v1/staff/etransfers?view=pending': () => ({ status: 200, body: { view: 'pending', rows: [], counts: { pending: 0, confirmed: 0, notreceived: 0, overdue: 0 } } }) });
    renderRouter(APP_DIR, { initialUrl: '/staff/etransfers' });
    expect(await screen.findByText('No e-Transfers to confirm')).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Pending' })).toBeTruthy();
  });

  it('an Editor deep link opens STF-14', async () => {
    me = { roles: ['Editor'], permissions: EDITOR };
    scriptApi({ 'GET /v1/staff/etransfers?view=pending': () => ({ status: 403, body: envelope('forbidden', { missingPermission: 'prepay.etransfer.confirm' }) }) });
    const view = renderRouter(APP_DIR, { initialUrl: '/staff/etransfers' });
    await waitFor(() => expect(view.getPathname()).toBe('/staff/denied'));
  });
});

describe('STF-44 e-Transfer detail', () => {
  const detail = (row: StaffEtransfer) => () => ({ status: 200, body: row });

  it('pending: full phone with tap to call; Mark as received with the deposit amount → confirmed from the server', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    scriptApi({
      'GET /v1/staff/etransfers/NB-7K4Q': detail(et()),
      'POST /v1/staff/etransfers/NB-7K4Q/confirm': () => ({ status: 200, body: et({ state: 'confirmed', status: 'received', amountReceivedCAD: 50, confirmedAt: ago(1), confirmedBy: 'Farah' }) }),
    });
    renderRouter(APP_DIR, { initialUrl: '/staff/etransfers/NB-7K4Q' });
    expect(await screen.findByText('e-Transfer: Maria Chen')).toBeTruthy();
    expect(screen.getByText('Look for an e-Transfer of $50.00 with the message NB-7K4Q')).toBeTruthy();
    expect(screen.getByText('12D HIFU deposit')).toBeTruthy();
    fireEvent.press(screen.getByRole('link', { name: 'Call (604) 555-0123' }));
    expect(open).toHaveBeenCalledWith('tel:+16045550123');
    const footer = screen.getByRole('button', { name: 'Mark as received' });
    fireEvent.press(footer);
    expect(await screen.findByText('Mark as received?')).toBeTruthy();
    await pressInDialog('Mark as received', footer);
    await waitFor(() => expect(calls.find((c) => c.key === 'POST /v1/staff/etransfers/NB-7K4Q/confirm')?.body).toEqual({ amountReceivedCAD: 50 }));
    expect(await screen.findByText(/^Confirmed by Farah · /)).toBeTruthy();
    expect(screen.getByText('Maria was notified.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Back to e-Transfers' })).toBeTruthy();
    open.mockRestore();
  });

  it('a short amount comes back as a mismatch: the deposit stays unpaid', async () => {
    scriptApi({
      'GET /v1/staff/etransfers/NB-7K4Q': detail(et()),
      'POST /v1/staff/etransfers/NB-7K4Q/confirm': (b) => ({ status: 200, body: et({ state: 'mismatch', amountReceivedCAD: b.amountReceivedCAD as number }) }),
    });
    renderRouter(APP_DIR, { initialUrl: '/staff/etransfers/NB-7K4Q' });
    const footer = await screen.findByRole('button', { name: 'Mark as received' });
    fireEvent.press(footer);
    fireEvent.changeText(await screen.findByLabelText('Amount received'), '40');
    await pressInDialog('Mark as received', footer);
    expect(await screen.findByText('Less than the $50.00 deposit. The deposit stays unpaid until the rest arrives.')).toBeTruthy();
    expect(calls.find((c) => c.key === 'POST /v1/staff/etransfers/NB-7K4Q/confirm')?.body).toEqual({ amountReceivedCAD: 40 });
    expect(screen.getByRole('button', { name: 'Save amount received' })).toBeTruthy();
    expect(screen.queryByText(/^Confirmed by/)).toBeNull();
  });

  it('Not received asks first, then shows what the server returned', async () => {
    scriptApi({
      'GET /v1/staff/etransfers/NB-7K4Q': detail(et()),
      'POST /v1/staff/etransfers/NB-7K4Q/not-received': () => ({ status: 200, body: et({ state: 'notreceived', status: 'not_received' }) }),
    });
    renderRouter(APP_DIR, { initialUrl: '/staff/etransfers/NB-7K4Q' });
    const footer = await screen.findByRole('button', { name: 'Not received' });
    fireEvent.press(footer);
    expect(await screen.findByText('Maria will be asked to pay another way.')).toBeTruthy();
    expect(calls.some((c) => c.key.endsWith('/not-received'))).toBe(false);
    await pressInDialog('Not received', footer);
    expect(await screen.findByText('Marked not received')).toBeTruthy();
    expect(screen.getByText('Maria was asked to pay another way.')).toBeTruthy();
  });
});

describe('STF-32 Pay before booking row and STF-46', () => {
  beforeEach(() => {
    me = { roles: ['Owner'], permissions: OWNER };
  });

  it('STF-32 row summarises prepay (Affirm off globally) and opens STF-46', async () => {
    scriptApi();
    const view = renderRouter(APP_DIR, { initialUrl: '/staff/settings/rules' });
    const row = await screen.findByRole('button', { name: 'Pay before booking, On · $50 deposit · 4 methods' });
    fireEvent.press(row);
    await waitFor(() => expect(view.getPathname()).toBe('/staff/settings/prepay'));
    expect(await screen.findByText('Ask for a deposit before Fresha')).toBeTruthy();
    // Affirm is off in STF-32 Payment methods: off and disabled here, with the reason.
    expect(screen.getByText('Off in Rules › Payment methods')).toBeTruthy();
  });

  it('saves with the version; a field refusal marks the field; NO_PAYMENT_METHOD and 409 show their banners', async () => {
    let reply: Reply = { status: 200, body: { version: 8, notice: 'Applies to new deposits from now on. Deposits already paid keep their rules.' } };
    scriptApi({ 'PUT /v1/staff/settings/prepay': () => reply });
    renderRouter(APP_DIR, { initialUrl: '/staff/settings/prepay' });
    fireEvent.press(await screen.findByRole('button', { name: 'Increase Unbooked reminder' }));
    expect(await screen.findByText('1 unsaved change')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(calls.find((c) => c.key === 'PUT /v1/staff/settings/prepay')?.body).toEqual({ version: 7, prepay: { ...PREPAY, remindUnbookedDays: 3 } }),
    );
    expect(await screen.findByText('Applies to new deposits from now on. Deposits already paid keep their rules.')).toBeTruthy();

    reply = { status: 422, body: envelope('validation_failed', { message: 'Enter a deposit between $0.01 and $10,000.', field: 'prepay.amountCAD' }) };
    fireEvent.changeText(screen.getByLabelText('Deposit amount'), '0');
    fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Check the highlighted fields')).toBeTruthy();
    expect(screen.getAllByText('Enter a deposit between $0.01 and $10,000.').length).toBeGreaterThan(0);

    reply = { status: 422, body: envelope('NO_PAYMENT_METHOD', { message: 'Can’t turn this on yet. Add the e-Transfer email or connect Stripe first.', field: 'prepay.enabled' }) };
    fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Can’t turn this on yet')).toBeTruthy();
    expect(screen.getByText('Add the e-Transfer email or connect Stripe first.')).toBeTruthy();

    reply = { status: 409, body: envelope('conflict', { message: 'Someone else changed this. Load the latest version to continue.' }) };
    fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Someone else saved this while you were editing')).toBeTruthy();
  });

  it('switched off: the form below the master switch is disabled', async () => {
    scriptApi();
    renderRouter(APP_DIR, { initialUrl: '/staff/settings/prepay' });
    fireEvent.press(await screen.findByRole('switch', { name: 'Ask for a deposit before Fresha' }));
    expect(await screen.findByText('Pay before booking is off')).toBeTruthy();
    expect(screen.getByText('Customers go straight to Fresha.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Increase Unbooked reminder' }).props.accessibilityState?.disabled).toBe(true);
  });

  it('Front desk and Editor are denied (STF-14)', async () => {
    for (const who of [{ roles: ['Front desk'], permissions: DESK }, { roles: ['Editor'], permissions: EDITOR }]) {
      me = who;
      scriptApi();
      const view = renderRouter(APP_DIR, { initialUrl: '/staff/settings/prepay' });
      await waitFor(() => expect(view.getPathname()).toBe('/staff/denied'));
      expect(calls.some((c) => c.key === 'PUT /v1/staff/settings/prepay')).toBe(false);
      view.unmount();
    }
  });
});
