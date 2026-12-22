import type { StaffEtransfer, StaffHome } from '@nano/contracts';
import { clinicTime } from '../i18n/format';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';
import { join } from 'node:path';
import { Linking, StyleSheet } from 'react-native';

jest.mock('expo-application', () => ({ nativeApplicationVersion: '1.0.0', applicationId: 'com.nanobeauty.app.dev' }));
jest.mock('../config/env', () => ({ getEnv: () => ({ appVariant: 'development', apiUrl: 'http://api.test' }) }));
const PREPAY = {
  enabled: true,
  amountCAD: 50,
  methods: { card: true, wallets: true, klarna: false, affirm: false },
  payInFull: { enabled: true, card: true, wallets: true, etransfer: true },
  financing: { enabled: true, klarna: true, affirm: true, offerFromCAD: 500, highlightFromCAD: 500, fee: { enabled: true, percent: 6, fixedCAD: 0.3 } },
  etransfer: { enabled: true, email: 'payments@nanobeauty.ca', gate: 'confirm', expireDays: 3 },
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

// STF-01 v1.4 (HOME-SPEC §3): the Today hero and "Needs you" come from GET /v1/staff/home, already filtered by the API
// for the caller's role (apps/api/src/content/home.test.ts tests that filter per role). Here: what each row reads.
type Need = StaffHome['needs'][number];
const need = (n: Partial<Need> & Pick<Need, 'key' | 'count'>): Need => ({ since: null, overdueName: null, first: null, remindDays: null, ...n });
const VISIT_AT = '2026-12-17T22:30:00.000Z';
const NEEDS = {
  etransfers: need({ key: 'etransfers', count: 3, since: ago(27 * 60), overdueName: 'Emma Wilson' }),
  apply: need({ key: 'applyAtCheckout', count: 2, since: VISIT_AT, first: { customerId: 'c9', name: 'Maria Chen', amountCAD: 550, plan: 'full', visitAt: VISIT_AT } }),
  unbooked: need({ key: 'paidNotBooked', count: 1, since: ago(26 * 60), remindDays: 1 }),
  photos: need({ key: 'missingPhotos', count: 9 }),
  clinic: need({ key: 'clinicDetails', count: 2 }),
};
const staffHome = (body: StaffHome) => ({ 'GET /v1/staff/home': () => ({ status: 200, body }) });

describe('STF-01 Today hero and Needs you (NANO-17, HOME-SPEC §3)', () => {
  it('Owner: three KPIs and every Needs-you row, oldest e-Transfer named; e-Transfers → STF-43', async () => {
    me = { roles: ['Owner'], permissions: OWNER };
    scriptApi(
      staffHome({
        kpis: [
          { key: 'visitsToday', value: 6 },
          { key: 'etransfersPending', value: 3 },
          { key: 'paidAheadCAD', value: 1575 },
        ],
        needs: Object.values(NEEDS),
      }),
    );
    const view = renderRouter(APP_DIR, { initialUrl: '/staff' });
    expect(await screen.findByText('Needs you')).toBeTruthy();
    expect(screen.getByRole('header', { name: /^Good (morning|afternoon|evening), Farah$/ })).toBeTruthy();
    expect(screen.getByLabelText('Visits today, 6')).toBeTruthy();
    expect(screen.getByLabelText('e-Transfers to check, 3')).toBeTruthy();
    expect(screen.getByLabelText('Paid ahead to apply, $1,575')).toBeTruthy();
    expect(screen.getByText('e-Transfers to check · 3')).toBeTruthy();
    expect(screen.getByText('Emma Wilson’s is over a day old')).toBeTruthy();
    expect(screen.getByText('27 h')).toBeTruthy();
    expect(screen.getByText('Apply at checkout · 2')).toBeTruthy();
    expect(screen.getByText(`Maria Chen paid $550.00 in full · ${clinicTime(VISIT_AT, 'America/Vancouver')}`)).toBeTruthy();
    expect(screen.getByText('Paid, not booked · 1')).toBeTruthy();
    expect(screen.getByText('Reminder sent after 1 day')).toBeTruthy();
    expect(screen.getByText('Missing photos · 9')).toBeTruthy();
    expect(screen.getByText('9 treatments have no photo yet')).toBeTruthy();
    expect(screen.getByText('Clinic details · 2')).toBeTruthy();
    // The old e-Transfer queue item and its extra list call are gone; the grids stay.
    expect(calls.some((c) => c.key.startsWith('GET /v1/staff/etransfers'))).toBe(false);
    fireEvent.press(screen.getByText('e-Transfers to check · 3'));
    await waitFor(() => expect(view.getPathname()).toBe('/staff/etransfers'));
  });

  it('Front desk: the payment rows; e-Transfers at 0 stays as "All caught up"; Missing photos → STF-02 for an Editor', async () => {
    scriptApi(
      staffHome({
        kpis: [
          { key: 'etransfersPending', value: 0 },
          { key: 'paidAheadCAD', value: 0 },
        ],
        needs: [need({ key: 'etransfers', count: 0 })],
      }),
    );
    let view = renderRouter(APP_DIR, { initialUrl: '/staff' });
    expect(await screen.findByText('e-Transfers to check · 0')).toBeTruthy();
    expect(screen.getByText('All caught up')).toBeTruthy();
    expect(screen.queryByText(/Missing photos/)).toBeNull();
    expect(screen.queryByLabelText(/^Visits today/)).toBeNull(); // no Fresha read-back: no tile
    view.unmount();

    me = { roles: ['Editor'], permissions: EDITOR };
    scriptApi(
      staffHome({
        kpis: [
          { key: 'draftsWaiting', value: 2 },
          { key: 'needPhoto', value: 9 },
          { key: 'liveTreatments', value: 53 },
        ],
        needs: [NEEDS.photos],
      }),
    );
    view = renderRouter(APP_DIR, { initialUrl: '/staff' });
    expect(await screen.findByLabelText('Drafts waiting, 2')).toBeTruthy();
    expect(screen.getByLabelText('Need a photo, 9')).toBeTruthy();
    expect(screen.getByLabelText('Live treatments, 53')).toBeTruthy();
    expect(screen.queryByText(/e-Transfers to check/)).toBeNull();
    fireEvent.press(screen.getByText('Missing photos · 9'));
    await waitFor(() => expect(view.getPathname()).toBe('/staff/services'));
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
    expect(screen.getByText('The customer is notified when you confirm. Their payment shows in their Wallet as Unused.')).toBeTruthy();

    fireEvent.press(screen.getByRole('tab', { name: 'Not received' }));
    expect(await screen.findByText('Nothing here yet.')).toBeTruthy();

    fireEvent.press(screen.getByRole('tab', { name: 'Pending (3)' }));
    fireEvent.press(await screen.findByRole('button', { name: /^Maria Chen/ }));
    await waitFor(() => expect(view.getPathname()).toBe('/staff/etransfers/NB-7K4Q'));
  });

  it('Q2 (v1.3 STF-43 view=notreceived): day header, row with the Not received badge and the expiry note', async () => {
    scriptApi({
      'GET /v1/staff/etransfers?view=notreceived': () => ({ status: 200, body: { view: 'notreceived', rows: [et({ state: 'notreceived', status: 'not_received' })], counts } }),
    });
    renderRouter(APP_DIR, { initialUrl: '/staff/etransfers' });
    fireEvent.press(await screen.findByRole('tab', { name: 'Not received' }));
    expect(await screen.findByRole('button', { name: /^Maria Chen, NB-7K4Q · .*, \$50\.00, Not received$/ })).toBeTruthy();
    expect(screen.getByText('Today')).toBeTruthy();
    expect(screen.getByText('If the money arrives later, open the request and mark it as received. Unconfirmed e-Transfers close after 3 days.')).toBeTruthy();
  });

  it('NF-89: a request the expiry job closed reads "Not confirmed in time"; a dropped code keeps its time', async () => {
    const sentAt = ago(40);
    const closed = { state: 'notreceived', status: 'expired', sentAt } as const;
    scriptApi({
      'GET /v1/staff/etransfers?view=notreceived': () => ({
        status: 200,
        body: { view: 'notreceived', rows: [et({ ...closed, closedByExpiry: true }), et({ ...closed, reference: 'NB-3P9X', plan: 'full', closedByExpiry: true }), et({ ...closed, reference: 'NB-9D2M', closedByExpiry: false })], counts },
      }),
    });
    renderRouter(APP_DIR, { initialUrl: '/staff/etransfers' });
    fireEvent.press(await screen.findByRole('tab', { name: 'Not received' }));
    expect(await screen.findByText('NB-7K4Q · Not confirmed in time')).toBeTruthy();
    expect(screen.getByText('NB-3P9X · Paid in full · Not confirmed in time')).toBeTruthy();
    expect(screen.getByText(`NB-9D2M · ${clinicTime(sentAt, 'America/Vancouver')}`)).toBeTruthy();
  });

  it('NF-66: a not-received row says who marked it and when ("by Farah · …"), not the sent time', async () => {
    const markedAt = ago(2);
    scriptApi({
      'GET /v1/staff/etransfers?view=notreceived': () => ({ status: 200, body: { view: 'notreceived', rows: [et({ state: 'notreceived', status: 'not_received', markedAt, markedBy: 'Farah' })], counts } }),
    });
    renderRouter(APP_DIR, { initialUrl: '/staff/etransfers' });
    fireEvent.press(await screen.findByRole('tab', { name: 'Not received' }));
    expect(await screen.findByText(`NB-7K4Q · by Farah · ${clinicTime(markedAt, 'America/Vancouver')}`)).toBeTruthy();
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
    // F8: the footer is a column (buttons full width, stacked), primary "Mark as received" above "Not received".
    const bar = screen.getByTestId('staff-footer');
    expect(StyleSheet.flatten(bar.props.style)).toMatchObject({ flexDirection: 'column' });
    expect(StyleSheet.flatten(bar.props.style).flexWrap).toBeUndefined();
    expect(within(bar).getAllByRole('button').map((b) => b.props.accessibilityLabel ?? '')).toEqual(['Mark as received', 'Not received']);
    const footer = screen.getByRole('button', { name: 'Mark as received' });
    fireEvent.press(footer);
    expect(await screen.findByText('Mark as received?')).toBeTruthy();
    await pressInDialog('Mark as received', footer);
    await waitFor(() => expect(calls.find((c) => c.key === 'POST /v1/staff/etransfers/NB-7K4Q/confirm')?.body).toEqual({ amountReceivedCAD: 50 }));
    expect(await screen.findByText(/^Confirmed by Farah · /)).toBeTruthy();
    expect(screen.getByText('Maria was notified.')).toBeTruthy();
    // The confirmed footer button plus the StaffBar '‹ e-Transfers' link (accessibility label 'Back to e-Transfers').
    expect(screen.getAllByRole('button', { name: 'Back to e-Transfers' })).toHaveLength(2);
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

  const CLOSED = {
    expired: et({ state: 'notreceived', status: 'expired', closedByExpiry: true }),
    staffMarked: et({ state: 'notreceived', status: 'not_received', markedAt: ago(5), markedBy: 'Farah', closedByExpiry: false }),
  };
  it.each([
    ['closed by the expiry job', CLOSED.expired, 'Unconfirmed e-Transfers close after 3 days. Maria was told we haven’t matched it yet. If the money is in the bank, mark it as received.'],
    ['marked not received by staff', CLOSED.staffMarked, 'Maria was asked to pay another way.'],
  ])('NF-88 (D-QA-88): a request %s can still be marked as received', async (_, row, banner) => {
    scriptApi({
      'GET /v1/staff/etransfers/NB-7K4Q': detail(row),
      'POST /v1/staff/etransfers/NB-7K4Q/confirm': () => ({ status: 200, body: et({ state: 'confirmed', status: 'received', amountReceivedCAD: 50, confirmedAt: ago(1), confirmedBy: 'Farah' }) }),
    });
    renderRouter(APP_DIR, { initialUrl: '/staff/etransfers/NB-7K4Q' });
    expect(await screen.findByText(banner)).toBeTruthy();
    expect(within(screen.getByTestId('staff-footer')).getAllByRole('button').map((b) => b.props.accessibilityLabel ?? '')).toEqual(['Mark as received', 'Back to e-Transfers']);
    const footer = screen.getByRole('button', { name: 'Mark as received' });
    fireEvent.press(footer);
    expect(await screen.findByText('Mark as received?')).toBeTruthy();
    expect(calls.some((c) => c.key.endsWith('/confirm'))).toBe(false);
    await pressInDialog('Mark as received', footer);
    expect(await screen.findByText(/^Confirmed by Farah · /)).toBeTruthy();
    expect(calls.find((c) => c.key === 'POST /v1/staff/etransfers/NB-7K4Q/confirm')!.body).toEqual({ amountReceivedCAD: 50 });
  });

  it('NF-88: paid another way meanwhile (409) shows the server’s sentence; a short amount says why it stays unpaid', async () => {
    const sentence = 'This payment was already made another way. Return this e-Transfer from the clinic’s bank.';
    let reply: Reply = { status: 409, body: envelope('conflict', { message: sentence }) };
    scriptApi({ 'GET /v1/staff/etransfers/NB-7K4Q': detail(CLOSED.expired), 'POST /v1/staff/etransfers/NB-7K4Q/confirm': () => reply });
    renderRouter(APP_DIR, { initialUrl: '/staff/etransfers/NB-7K4Q' });
    const footer = await screen.findByRole('button', { name: 'Mark as received' });
    fireEvent.press(footer);
    await pressInDialog('Mark as received', footer);
    expect(await screen.findByText(sentence)).toBeTruthy();
    expect(screen.queryByText(/^Confirmed by/)).toBeNull();

    reply = { status: 200, body: { ...CLOSED.expired, amountReceivedCAD: 40 } };
    await waitFor(() => expect(screen.queryByText('Mark as received?')).toBeNull());
    const again = screen.getByRole('button', { name: 'Mark as received' });
    fireEvent.press(again);
    fireEvent.changeText(await screen.findByLabelText('Amount received'), '40');
    await pressInDialog('Mark as received', again);
    expect(await screen.findByText('Less than the $50.00 deposit. The deposit stays unpaid until the rest arrives.')).toBeTruthy();
  });

  it('NF-89: a code dropped for another method reads "Closed: this code wasn’t used", with no body', async () => {
    scriptApi({ 'GET /v1/staff/etransfers/NB-7K4Q': detail(et({ state: 'notreceived', status: 'expired', closedByExpiry: false })) });
    renderRouter(APP_DIR, { initialUrl: '/staff/etransfers/NB-7K4Q' });
    expect(await screen.findByText('Closed: this code wasn’t used')).toBeTruthy();
    expect(screen.queryByText(/asked to pay another way|haven’t matched it yet/)).toBeNull();
  });
});

describe('STF-32 Pay before booking row and STF-46', () => {
  beforeEach(() => {
    me = { roles: ['Owner'], permissions: OWNER };
  });

  it('STF-32 row summarises prepay (Affirm off globally) and opens STF-46', async () => {
    scriptApi();
    const view = renderRouter(APP_DIR, { initialUrl: '/staff/settings/rules' });
    const row = await screen.findByRole('button', { name: 'Pay before booking, On · $50 deposit · 3 methods' });
    fireEvent.press(row);
    await waitFor(() => expect(view.getPathname()).toBe('/staff/settings/prepay'));
    expect(await screen.findByText('Ask for payment before Fresha')).toBeTruthy();
    // Affirm is off in STF-32 Payment methods: off and disabled here, with the reason.
    expect(screen.getByText('Off in Rules › Payment methods')).toBeTruthy();
  });

  it('saves with the version; a field refusal marks the field; NO_PAYMENT_METHOD and 409 show their banners', async () => {
    let reply: Reply = { status: 200, body: { version: 8, notice: 'Applies to new deposits from now on. Deposits already paid keep their rules.' } };
    scriptApi({ 'PUT /v1/staff/settings/prepay': () => reply });
    renderRouter(APP_DIR, { initialUrl: '/staff/settings/prepay' });
    fireEvent.press(await screen.findByRole('button', { name: 'Increase Unbooked reminder' }));
    // F9: the money fields read as on the board ("$50.00", "$200.00"); the payload stays in dollars.
    expect(screen.getByLabelText('Deposit amount').props.value).toBe('$50.00');
    expect(screen.getByLabelText('Offer from').props.value).toBe('$500.00');
    expect(screen.getByLabelText('Show it first from').props.value).toBe('$500.00');
    expect(screen.getByLabelText('Fixed fee').props.value).toBe('$0.30');
    // The note previews the formula on the typed rate: $1,000.00 at 6% + $0.30 → $1,064.15.
    expect(screen.getByText('Example: a $1,000.00 visit costs $1,064.15 with Klarna or Affirm. The receipt shows the fee on its own line.')).toBeTruthy();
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
    fireEvent.press(await screen.findByRole('switch', { name: 'Ask for payment before Fresha' }));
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

// ---------- Phase 5b: STF-27 Deposits, STF-25 kind=deposit, deposit refunds (D-QA-53) ----------
describe('STF-27 Deposits and STF-25 kind=deposit', () => {
  const CUSTOMER_ID = '5b5c3e1a-4d2f-4a6b-9c8d-7e6f5a4b3c2d';
  const DEP_ID = '6b5c3e1a-4d2f-4a6b-9c8d-7e6f5a4b3c2d';
  // September instants (no winter Vancouver wall times in tests): paid Thu 10 Sep.
  const deposit = { id: DEP_ID, amountCAD: 50, status: 'unused' as const, serviceLabel: '12D HIFU', paidAt: '2026-09-10T21:14:00.000Z', method: 'card' as const, reference: 'R-10482', methodLabel: 'Visa •••• 4242', orderId: 'o1' };
  const profile = (over: object = {}) => ({
    id: CUSTOMER_ID,
    name: 'Maria Chen',
    phone: '(604) 555-0123',
    phoneE164: '+16045550123',
    email: null,
    since: '2023-05-01T17:00:00.000Z',
    offers: false,
    visits: [],
    value: [],
    pastVisitCount: 0,
    openMatchCase: null,
    lastMessage: null,
    lastMessageId: null,
    deposits: [deposit],
    pendingEtransfers: [{ reference: 'NB-7K4Q', amountCAD: 50, serviceLabel: '12D HIFU' }],
    ...over,
  });
  const PROFILE = `GET /v1/staff/customers/${CUSTOMER_ID}`;
  const APPLY = `POST /v1/staff/deposits/${DEP_ID}/apply`;
  const UNDO = `POST /v1/staff/deposits/${DEP_ID}/undo`;
  const REFUND = `POST /v1/staff/deposits/${DEP_ID}/refund`;
  const sent = (route: string) => calls.filter((c) => c.key === route);
  const applied = (undoMs: number, notified = true) => {
    const asOf = Date.now();
    return { status: 200, body: { deposit: { ...deposit, status: 'applied', appliedAt: new Date(asOf).toISOString() }, reference: 'RED-2042', notified, undoUntil: new Date(asOf + undoMs).toISOString(), asOf: new Date(asOf).toISOString() } };
  };

  it('STF-27: the deposit row with "Apply to today’s visit" → STF-25 kind=deposit', async () => {
    scriptApi({ [PROFILE]: () => ({ status: 200, body: profile() }) });
    me = { roles: ['Front desk'], permissions: [...DESK, 'prepay.deposit.apply'] };
    const view = renderRouter(APP_DIR, { initialUrl: `/staff/customers/${CUSTOMER_ID}` });
    expect(await screen.findByText('$50.00 · 12D HIFU')).toBeTruthy();
    expect(screen.getByText('Booking deposit · paid Thu 10 Sep')).toBeTruthy();
    expect(screen.getByText('Unused')).toBeTruthy();
    expect(screen.getByText('NB-7K4Q · Waiting for the clinic')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Apply to today’s visit' }));
    await waitFor(() => expect(view.getPathname()).toBe('/staff/redeem'));
    expect(view.getSearchParams()).toMatchObject({ kind: 'deposit', customer: CUSTOMER_ID, deposit: DEP_ID });
  });

  it('STF-27: the pending row opens STF-44; without the permissions the server sends null and the section is gone', async () => {
    scriptApi({ [PROFILE]: () => ({ status: 200, body: profile() }) });
    let view = renderRouter(APP_DIR, { initialUrl: `/staff/customers/${CUSTOMER_ID}` });
    fireEvent.press(await screen.findByText('NB-7K4Q · Waiting for the clinic'));
    await waitFor(() => expect(view.getPathname()).toBe('/staff/etransfers/NB-7K4Q'));
    view.unmount();
    scriptApi({ [PROFILE]: () => ({ status: 200, body: profile({ deposits: null, pendingEtransfers: null }) }) });
    view = renderRouter(APP_DIR, { initialUrl: `/staff/customers/${CUSTOMER_ID}` });
    expect(await screen.findByText('Maria Chen')).toBeTruthy();
    expect(screen.queryByText('Payments')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Apply to today’s visit' })).toBeNull();
  });

  it('STF-25 kind=deposit: found → Apply deposit → done with RED- reference, "Maria was notified" and Undo; Undo posts and returns to found', async () => {
    me = { roles: ['Front desk'], permissions: [...DESK, 'prepay.deposit.apply'] };
    scriptApi({ [PROFILE]: () => ({ status: 200, body: profile() }), [APPLY]: () => applied(10 * 60_000), [UNDO]: () => ({ status: 200, body: { deposit } }) });
    renderRouter(APP_DIR, { initialUrl: `/staff/redeem?kind=deposit&customer=${CUSTOMER_ID}&deposit=${DEP_ID}` });
    expect(await screen.findByText('Apply Maria’s $50.00 deposit to today’s visit?')).toBeTruthy();
    // D-QA-61: "Bill today" starts at what was paid; the summary and the Apply button follow it.
    expect(screen.getByLabelText('Bill today').props.value).toBe('$50.00');
    expect(screen.getByText('Nothing more to collect.')).toBeTruthy();
    // NF-52: one summary card (Paid ahead / Bill today / Left to pay); no separate For / Paid with / Paid on card.
    expect(screen.getByLabelText('Paid ahead, $50.00')).toBeTruthy();
    expect(screen.queryByLabelText('Paid with, Visa •••• 4242')).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: 'Apply $50.00' }));
    expect(await screen.findByText('Deposit applied · $50.00')).toBeTruthy();
    expect(screen.getByText('Maria was notified. You can undo this for 10 minutes.')).toBeTruthy();
    expect(screen.getByText(/RED-2042/)).toBeTruthy();
    expect(sent(APPLY)[0]!.body).toMatchObject({ idempotencyKey: expect.any(String), billCAD: 50 });
    expect(screen.getByRole('button', { name: 'Next client' })).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Undo' }));
    expect(await screen.findByText('Undone. The payment is unused again.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Apply $50.00' })).toBeTruthy();
    expect(sent(UNDO)).toHaveLength(1);
  });

  it('STF-25 kind=deposit: Undo disappears when the server’s window closes; not notified says "They’ll see it in Wallet."', async () => {
    me = { roles: ['Front desk'], permissions: [...DESK, 'prepay.deposit.apply'] };
    scriptApi({ [PROFILE]: () => ({ status: 200, body: profile() }), [APPLY]: () => applied(300, false) });
    renderRouter(APP_DIR, { initialUrl: `/staff/redeem?kind=deposit&customer=${CUSTOMER_ID}&deposit=${DEP_ID}` });
    fireEvent.press(await screen.findByRole('button', { name: 'Apply $50.00' }));
    expect(await screen.findByText('They’ll see it in Wallet. You can undo this for 10 minutes.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Undo' })).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull(), { timeout: 3000 });
    expect(screen.getByText('They’ll see it in Wallet.')).toBeTruthy();
  });

  it('STF-25 kind=deposit: a late Undo (409 UNDO_EXPIRED) hides the button and says why', async () => {
    me = { roles: ['Front desk'], permissions: [...DESK, 'prepay.deposit.apply'] };
    scriptApi({
      [PROFILE]: () => ({ status: 200, body: profile() }),
      [APPLY]: () => applied(10 * 60_000),
      [UNDO]: () => ({ status: 409, body: envelope('UNDO_EXPIRED') }),
    });
    renderRouter(APP_DIR, { initialUrl: `/staff/redeem?kind=deposit&customer=${CUSTOMER_ID}&deposit=${DEP_ID}` });
    fireEvent.press(await screen.findByRole('button', { name: 'Apply $50.00' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Undo' }));
    expect(await screen.findByText('The 10 minutes to undo this have passed.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
  });

  it('refund (D-QA-53): Front desk refunds an e-Transfer deposit with the note; the note is required', async () => {
    me = { roles: ['Front desk'], permissions: [...DESK, 'prepay.deposit.apply', 'prepay.deposit.refund'] };
    const etDeposit = { ...deposit, method: 'etransfer', methodLabel: 'Interac e-Transfer', reference: 'NB-7K4Q' };
    scriptApi({
      [PROFILE]: () => ({ status: 200, body: profile({ deposits: [etDeposit], pendingEtransfers: [] }) }),
      [REFUND]: () => ({ status: 200, body: { deposit: { ...etDeposit, status: 'refunded' }, refund: 'recorded' } }),
    });
    renderRouter(APP_DIR, { initialUrl: `/staff/customers/${CUSTOMER_ID}` });
    fireEvent.press(await screen.findByRole('button', { name: 'Refund deposit' }));
    expect(await screen.findByText('Send it back by e-Transfer from the clinic’s bank first, then record it here.')).toBeTruthy();
    const note = screen.getByDisplayValue('Refunded by e-Transfer, done by hand');
    fireEvent.changeText(note, '');
    fireEvent.press(screen.getByRole('button', { name: 'Refund' }));
    expect(await screen.findByText('Add a note for an e-Transfer refund.')).toBeTruthy();
    expect(sent(REFUND)).toHaveLength(0);
    fireEvent.changeText(note, 'Sent back from the clinic account');
    fireEvent.press(screen.getByRole('button', { name: 'Refund' }));
    expect(await screen.findByText('Deposit refunded')).toBeTruthy();
    expect(sent(REFUND)[0]!.body).toMatchObject({ note: 'Sent back from the clinic account', idempotencyKey: expect.any(String) });
  });

  it('S4: a card refund closes the dialog and shows the "Deposit refunded" toast, even as the section hides on refetch', async () => {
    me = { roles: ['Front desk'], permissions: [...DESK, 'prepay.deposit.apply', 'prepay.deposit.refund'] };
    let refunded = false;
    scriptApi({
      [PROFILE]: () => ({ status: 200, body: profile(refunded ? { deposits: [], pendingEtransfers: [] } : { pendingEtransfers: [] }) }),
      [REFUND]: () => ((refunded = true), { status: 200, body: { deposit: { ...deposit, status: 'refunded' }, refund: 'provider_succeeded' } }),
    });
    renderRouter(APP_DIR, { initialUrl: `/staff/customers/${CUSTOMER_ID}` });
    fireEvent.press(await screen.findByRole('button', { name: 'Refund deposit' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Refund' }));
    expect(await screen.findByText('Deposit refunded')).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Refund' })).toBeNull());
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Refund deposit' })).toBeNull());
    expect(screen.getByText('Deposit refunded')).toBeTruthy();
  });

  it.each(['full', 'financed'] as const)('NF-93: refunding a %s payment says "payment", also when the provider refuses', async (plan) => {
    me = { roles: ['Front desk'], permissions: [...DESK, 'prepay.deposit.refund'] };
    const paid = { ...deposit, plan };
    let result = 'provider_failed';
    scriptApi({
      [PROFILE]: () => ({ status: 200, body: profile({ deposits: [paid], pendingEtransfers: [] }) }),
      [REFUND]: () => ({ status: 200, body: { deposit: paid, refund: result } }),
    });
    renderRouter(APP_DIR, { initialUrl: `/staff/customers/${CUSTOMER_ID}` });
    fireEvent.press(await screen.findByRole('button', { name: 'Refund payment' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Refund' }));
    expect(await screen.findByText('The refund didn’t go through. The payment is still unused.')).toBeTruthy();
    result = 'provider_succeeded';
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Refund' })).toBeNull());
    fireEvent.press(screen.getByRole('button', { name: 'Refund payment' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Refund' }));
    expect(await screen.findByText('Payment refunded')).toBeTruthy();
  });

  it('refund: hidden without prepay.deposit.refund', async () => {
    me = { roles: ['Front desk'], permissions: [...DESK, 'prepay.deposit.apply'] };
    scriptApi({ [PROFILE]: () => ({ status: 200, body: profile() }) });
    renderRouter(APP_DIR, { initialUrl: `/staff/customers/${CUSTOMER_ID}` });
    expect(await screen.findByRole('button', { name: 'Apply to today’s visit' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Refund deposit' })).toBeNull();
  });
});

// ---------- NANO-17: STF-25 kind=full / Bill today / paid=pending, STF-43 plan, STF-46 rebuilt ----------
describe('NANO-17 STF-25 Bill today (D-QA-61), kind=full', () => {
  const CUSTOMER_ID = '5b5c3e1a-4d2f-4a6b-9c8d-7e6f5a4b3c2d';
  const DEP_ID = '7b5c3e1a-4d2f-4a6b-9c8d-7e6f5a4b3c2d';
  const full = { id: DEP_ID, amountCAD: 550, status: 'unused' as const, serviceLabel: '12D HIFU · Full face', paidAt: '2026-09-10T21:14:00.000Z', method: 'apple_pay' as const, reference: 'R-10600', methodLabel: 'Apple Pay', plan: 'full' as const };
  const profile = (over: object = {}) => ({
    id: CUSTOMER_ID,
    name: 'Maria Chen',
    phone: '(604) 555-0123',
    phoneE164: '+16045550123',
    email: null,
    since: '2023-05-01T17:00:00.000Z',
    offers: false,
    visits: [],
    value: [],
    pastVisitCount: 0,
    openMatchCase: null,
    lastMessage: null,
    lastMessageId: null,
    deposits: [full],
    pendingEtransfers: [],
    ...over,
  });
  const PROFILE = `GET /v1/staff/customers/${CUSTOMER_ID}`;
  const APPLY = `POST /v1/staff/deposits/${DEP_ID}/apply`;
  const UNDO = `POST /v1/staff/deposits/${DEP_ID}/undo`;
  const REDEEM = `/staff/redeem?kind=deposit&customer=${CUSTOMER_ID}&deposit=${DEP_ID}`;
  const result = (settlement: object, notified = true) => {
    const asOf = Date.now();
    return { status: 200, body: { deposit: { ...full, status: 'applied', appliedAt: new Date(asOf).toISOString() }, reference: 'RED-2043', notified, undoUntil: new Date(asOf + 600_000).toISOString(), asOf: new Date(asOf).toISOString(), settlement } };
  };

  it('bill less than paid: the difference goes to clinic credit; Apply sends the bill; done says how much was added and who was told', async () => {
    scriptApi({ [PROFILE]: () => ({ status: 200, body: profile() }), [APPLY]: () => result({ paidCAD: 550, billCAD: 450, appliedCAD: 450, creditCAD: 100, collectCAD: 0 }) });
    renderRouter(APP_DIR, { initialUrl: REDEEM });
    expect(await screen.findByText('Apply Maria’s payment to today’s visit')).toBeTruthy();
    expect(screen.getByLabelText('Bill today').props.value).toBe('$550.00');
    fireEvent.changeText(screen.getByLabelText('Bill today'), '450');
    expect(await screen.findByText('To clinic credit')).toBeTruthy();
    expect(screen.getByText('Paid ahead')).toBeTruthy();
    expect(screen.getAllByText('$550.00').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$450.00').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$100.00').length).toBeGreaterThan(0);
    expect(screen.getByText('The $100.00 difference goes to Maria’s Wallet as clinic credit.')).toBeTruthy();
    // NF-52: the field reads as money once left.
    fireEvent(screen.getByLabelText('Bill today'), 'blur');
    expect(screen.getByLabelText('Bill today').props.value).toBe('$450.00');
    fireEvent.press(screen.getByRole('button', { name: 'Apply $450.00' }));
    expect(await screen.findByText('Payment applied · $450.00')).toBeTruthy();
    expect(screen.getByText('$100.00 added to Maria’s clinic credit. Maria was notified. You can undo this for 10 minutes.')).toBeTruthy();
    expect(calls.find((c) => c.key === APPLY)!.body).toMatchObject({ billCAD: 450, idempotencyKey: expect.any(String) });
  });

  it('bill the same as paid: nothing left to pay, nothing to collect', async () => {
    scriptApi({ [PROFILE]: () => ({ status: 200, body: profile() }), [APPLY]: () => result({ paidCAD: 550, billCAD: 550, appliedCAD: 550, creditCAD: 0, collectCAD: 0 }) });
    renderRouter(APP_DIR, { initialUrl: REDEEM });
    expect(await screen.findByText('Left to pay')).toBeTruthy();
    expect(screen.getAllByText('$0.00').length).toBeGreaterThan(0);
    expect(screen.getByText('Nothing more to collect.')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Apply $550.00' }));
    expect(await screen.findByText('Payment applied · $550.00')).toBeTruthy();
    expect(screen.getByText('Maria was notified. You can undo this for 10 minutes.')).toBeTruthy();
  });

  it('bill more than paid: only what was paid is applied, then "Collect $150.00 at the POS"', async () => {
    scriptApi({ [PROFILE]: () => ({ status: 200, body: profile() }), [APPLY]: () => result({ paidCAD: 550, billCAD: 700, appliedCAD: 550, creditCAD: 0, collectCAD: 150 }, false) });
    renderRouter(APP_DIR, { initialUrl: REDEEM });
    fireEvent.changeText(await screen.findByLabelText('Bill today'), '700');
    expect(await screen.findByText('Collect at the POS')).toBeTruthy();
    expect(screen.getAllByText('$150.00').length).toBeGreaterThan(0);
    expect(screen.getByText('Apply the $550.00, then collect $150.00 at the POS.')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Apply $550.00' }));
    expect(await screen.findByText('Payment applied · $550.00')).toBeTruthy();
    expect(screen.getByText('Collect $150.00 at the POS. You can undo this for 10 minutes.')).toBeTruthy();
    expect(calls.find((c) => c.key === APPLY)!.body).toMatchObject({ billCAD: 700 });
  });

  it('Undo refused once part of the credit is spent: the server’s sentence is shown (409 CREDIT_USED)', async () => {
    scriptApi({
      [PROFILE]: () => ({ status: 200, body: profile() }),
      [APPLY]: () => result({ paidCAD: 550, billCAD: 450, appliedCAD: 450, creditCAD: 100, collectCAD: 0 }),
      [UNDO]: () => ({ status: 409, body: envelope('CREDIT_USED', { message: 'Some of this credit is already used. Ask the Owner.' }) }),
    });
    renderRouter(APP_DIR, { initialUrl: REDEEM });
    fireEvent.changeText(await screen.findByLabelText('Bill today'), '450');
    fireEvent.press(await screen.findByRole('button', { name: 'Apply $450.00' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Undo' }));
    expect(await screen.findByText('Some of this credit is already used. Ask the Owner.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Undo' })).toBeTruthy();
  });

  it('paid=pending: the warning, "Open e-Transfers" (→ STF-43) and Apply disabled; nothing is sent', async () => {
    scriptApi({
      [PROFILE]: () => ({ status: 200, body: profile({ deposits: [], pendingEtransfers: [{ reference: 'NB-3P9X', amountCAD: 550, serviceLabel: '12D HIFU · Full face', plan: 'full' }] }) }),
      'GET /v1/staff/etransfers?view=confirmed': () => ({ status: 200, body: { view: 'confirmed', rows: [], counts } }),
    });
    const view = renderRouter(APP_DIR, { initialUrl: `/staff/redeem?kind=deposit&customer=${CUSTOMER_ID}&deposit=NB-3P9X` });
    expect(await screen.findByText('e-Transfer not received yet')).toBeTruthy();
    expect(screen.getByText('Check the bank, then mark it received in e-Transfers. You can apply it after that.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Apply payment' }).props.accessibilityState).toMatchObject({ disabled: true });
    fireEvent.press(screen.getByRole('button', { name: 'Open e-Transfers' }));
    await waitFor(() => expect(view.getPathname()).toBe('/staff/etransfers'));
    expect(calls.some((c) => c.key.includes('/apply'))).toBe(false);
  });

  it('NF-87: opened with the e-Transfer’s code after it was marked as received: Bill today, and Apply posts to the deposit’s own id', async () => {
    const received = { ...full, method: 'etransfer', methodLabel: 'Interac e-Transfer', reference: 'NB-3P9X' };
    scriptApi({
      // Another payment first: only the one with this code is applied.
      [PROFILE]: () => ({ status: 200, body: profile({ deposits: [{ ...full, id: '8b5c3e1a-4d2f-4a6b-9c8d-7e6f5a4b3c2d', amountCAD: 25 }, received] }) }),
      [APPLY]: () => result({ paidCAD: 550, billCAD: 550, appliedCAD: 550, creditCAD: 0, collectCAD: 0 }),
    });
    renderRouter(APP_DIR, { initialUrl: `/staff/redeem?kind=deposit&customer=${CUSTOMER_ID}&deposit=NB-3P9X` });
    expect((await screen.findByLabelText('Bill today')).props.value).toBe('$550.00');
    expect(screen.queryByText('This payment has already been applied or refunded.')).toBeNull();
    const apply = screen.getByRole('button', { name: 'Apply $550.00' });
    expect(apply.props.accessibilityState?.disabled).not.toBe(true);
    fireEvent.press(apply);
    expect(await screen.findByText('Payment applied · $550.00')).toBeTruthy();
    expect(calls.filter((c) => c.key.includes('/apply')).map((c) => c.key)).toEqual([APPLY]);
  });

  it('NF-03 / NF-50 / NF-51: Redeem → client lists the waiting e-Transfer and titles payments by plan; the deposit e-Transfer opens "Booking deposit" with the warning and a disabled "Apply deposit"', async () => {
    const LOOKUP = 'GET /v1/staff/lookup?phone=6045550123';
    const inst = { id: DEP_ID, kind: 'deposit', label: '12D HIFU · Full face', source: 'purchase', status: 'active', balanceCents: 55_000, sessions: null, expiresAt: null, last4: null, role: 'owner', gift: null };
    me = { roles: ['Front desk'], permissions: [...DESK, 'prepay.deposit.apply'] };
    scriptApi({
      [LOOKUP]: () => ({ status: 200, body: { customer: { id: CUSTOMER_ID, name: 'Maria Chen', phone: '(604) 555-0123', phoneE164: '+16045550123' }, instruments: [inst] } }),
      [PROFILE]: () => ({ status: 200, body: profile({ pendingEtransfers: [{ reference: 'NB-3P9X', amountCAD: 25, serviceLabel: '12D HIFU', plan: 'deposit' }] }) }),
    });
    const view = renderRouter(APP_DIR, { initialUrl: '/staff/redeem' });
    const search = await screen.findByLabelText('Mobile number or gift code');
    fireEvent.changeText(search, '6045550123');
    fireEvent(search, 'submitEditing');
    // NF-51: the paid-in-full payment reads "Paid in full", not "Booking deposit".
    expect(await screen.findByText('Paid in full')).toBeTruthy();
    // NF-50: the waiting e-Transfer is listed (no "nothing to redeem" footer).
    fireEvent.press(await screen.findByText('NB-3P9X · Waiting for the clinic'));
    await waitFor(() => expect(view.getSearchParams()).toMatchObject({ kind: 'deposit', customer: CUSTOMER_ID, deposit: 'NB-3P9X' }));
    expect(await screen.findByText('e-Transfer not received yet')).toBeTruthy();
    // NF-03: kind=deposit title and CTA.
    expect(screen.getByText('Booking deposit')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Apply deposit' }).props.accessibilityState).toMatchObject({ disabled: true });
    expect(calls.some((c) => c.key.includes('/apply'))).toBe(false);
  });
});

describe('NANO-17 STF-43 plan and STF-46 Pay before booking', () => {
  beforeEach(() => {
    me = { roles: ['Owner'], permissions: OWNER };
  });

  it('STF-43: a full e-Transfer row reads "NB-3P9X · Paid in full · 3 h ago" with its amount', async () => {
    const rows = [et({ reference: 'NB-3P9X', amountCAD: 550, plan: 'full', sentAt: ago(3 * 60), customer: { id: 'c2', name: 'Leila Karimi', phone: '(604) 555-0160', phoneE164: '+16045550160' } })];
    scriptApi({ 'GET /v1/staff/etransfers?view=pending': () => ({ status: 200, body: { view: 'pending', rows, counts } }) });
    renderRouter(APP_DIR, { initialUrl: '/staff/etransfers' });
    expect(await screen.findByText('NB-3P9X · Paid in full · 3 h ago')).toBeTruthy();
    expect(screen.getByText('$550.00')).toBeTruthy();
  });

  it('STF-46: the fee switch off hides Fee rate and Fixed fee; Save sends payInFull and financing and never financingMinCAD', async () => {
    let reply: Reply = { status: 200, body: { version: 8, notice: null } };
    scriptApi({ 'PUT /v1/staff/settings/prepay': () => reply });
    renderRouter(APP_DIR, { initialUrl: '/staff/settings/prepay' });
    expect(await screen.findByLabelText('Fee rate')).toBeTruthy();
    expect(screen.getByLabelText('Fixed fee')).toBeTruthy();
    // Deposit has no Klarna / Affirm any more; they sit under Pay over time.
    expect(screen.getAllByText('Klarna')).toHaveLength(1);
    fireEvent(screen.getByRole('switch', { name: /Add the processing fee/ }), 'valueChange', false);
    await waitFor(() => expect(screen.queryByLabelText('Fee rate')).toBeNull());
    expect(screen.queryByLabelText('Fixed fee')).toBeNull();
    expect(screen.getByText('Klarna and Affirm cost the customer the same as the other ways to pay.')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(calls.some((c) => c.key === 'PUT /v1/staff/settings/prepay')).toBe(true));
    const body = calls.find((c) => c.key === 'PUT /v1/staff/settings/prepay')!.body as { prepay: Record<string, unknown> };
    expect(body.prepay).toMatchObject({ payInFull: PREPAY.payInFull, financing: { ...PREPAY.financing, fee: { ...PREPAY.financing.fee, enabled: false } } });
    expect(body.prepay).not.toHaveProperty('financingMinCAD');
  });

  it('STF-46: a refused fee rate (422 prepay.financing.fee.percent) is marked on its field', async () => {
    const reply: Reply = { status: 422, body: envelope('validation_failed', { message: 'Between 0% and 15%, up to 2 decimals.', field: 'prepay.financing.fee.percent' }) };
    scriptApi({ 'PUT /v1/staff/settings/prepay': () => reply });
    renderRouter(APP_DIR, { initialUrl: '/staff/settings/prepay' });
    fireEvent.changeText(await screen.findByLabelText('Fee rate'), '20');
    fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect((await screen.findAllByText('Between 0% and 15%, up to 2 decimals.')).length).toBeGreaterThan(0);
  });

  it('STF-32: the rules screen reads "Ways to pay on treatments" and no longer has a From amount; "Keep deposit" is gone from the outcomes', async () => {
    scriptApi();
    renderRouter(APP_DIR, { initialUrl: '/staff/settings/rules' });
    expect(await screen.findByText('Ways to pay on treatments')).toBeTruthy();
    expect(screen.getByText('A line on each treatment: deposit, pay in full, pay over time')).toBeTruthy();
    expect(screen.queryByText('From (CAD)')).toBeNull();
    expect(screen.queryByText('Keep deposit')).toBeNull();
  });
});
