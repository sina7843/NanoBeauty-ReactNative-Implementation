import type { RequestDetail, StaffGift } from '@nano/contracts';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';
import { join } from 'node:path';
import { Platform } from 'react-native';
import { topicIcon } from '../app/staff/inbox';
import { registerPushDevice } from '../platform/push';

// NANO-17 phase 4 (round 5 part 2): R5-NTF-3, STF-35 sent, R5-DEV-11, R5-STF-3/4/5/6/13/15, R5-DEV-15, StaffBar back link.

// The EAS project ID a real build has (registerPushDevice needs one for an Expo push token).
const mockEas: { value: { projectId: string } | undefined } = { value: undefined };
jest.mock('expo-constants', () => {
  const actual = jest.requireActual('expo-constants');
  const C = actual.default;
  return { __esModule: true, ...actual, default: new Proxy(C, { get: (target, key) => (key === 'easConfig' ? mockEas.value : target[key]) }) };
});
jest.mock('expo-application', () => ({ nativeApplicationVersion: '1.0.0', applicationId: 'com.nanobeauty.app.dev' }));
jest.mock('../config/env', () => ({ getEnv: () => ({ appVariant: 'development', apiUrl: 'http://api.test' }) }));
const SETTINGS = {
  version: 7,
  settings: {
    bookingMode: 'handoff',
    deposit: { amountCAD: 50, overCAD: 150 },
    freeChangeHours: 48,
    lateCancelOutcome: 'credit',
    lateChangeOutcome: 'credit',
    noShowOutcome: 'keepDeposit',
    slotHoldMinutes: 10,
    slotHoldWarningMinutes: 2,
    paymentMethods: { card: true, applePay: false, googlePay: false, klarna: false, affirm: false },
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
  useSettings: () => ({ data: { data: SETTINGS, source: 'network' }, isPending: false, isError: false, refetch: jest.fn(async () => undefined) }),
}));

const APP_DIR = join(__dirname, '../app');
jest.setTimeout(60_000);

const OWNER = ['today.view', 'requests.manage', 'inbox.manage', 'value.redeem', 'value.lookup', 'giftcard.actions', 'giftcard.void', 'payments.refund', 'customers.view', 'content.draft', 'content.publish', 'selling.draft', 'selling.publish', 'giftcard.settings', 'push.send', 'rules.manage', 'reports.view', 'team.manage', 'audit.view'];
const EDITOR = ['content.draft', 'selling.draft', 'professionals.draft', 'policies.draft'];
let me: { roles: string[]; permissions: string[] };
type Reply = { status: number; body?: unknown };
let calls: { key: string; body: Record<string, unknown> }[];
const envelope = (code: string) => ({ error: { code, message: code, requestId: 'r' } });

function scriptApi(extra: Record<string, (body: Record<string, unknown>) => Reply> = {}) {
  calls = [];
  const routes: Record<string, (body: Record<string, unknown>) => Reply> = {
    'GET /v1/me': () => ({
      status: 200,
      body: { customer: { id: 'c1', phone: '+17785550111', firstName: 'Naz', lastName: 'Staff', email: null }, consents: [], roles: me.roles, permissions: me.permissions, next: 'done', sessionExpiresAt: '2099-01-01T00:00:00.000Z' },
    }),
    'GET /v1/content/home': () => ({ status: 404, body: envelope('not_found') }),
    'GET /v1/staff/summary': () => ({ status: 200, body: { myWaiting: 0, waitingApprovals: 0, secondApprover: false } }),
    'POST /v1/me/devices': () => ({ status: 200, body: { registered: true } }),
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
  me = { roles: ['Owner'], permissions: OWNER };
  await AsyncStorage.clear();
  await SecureStore.setItemAsync(
    'nano.session.v2',
    JSON.stringify({ accessToken: 'acc', refreshToken: 'ref', accessExpiresAt: '2099-01-01T00:00:00.000Z', sessionExpiresAt: '2099-01-01T00:00:00.000Z' }),
  );
});

describe('R5-NTF-3 staff device only (NTF-11/12)', () => {
  const granted = () => {
    jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue({ status: 'granted' } as never);
    mockEas.value = { projectId: 'test-project' };
  };
  afterEach(() => {
    jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue({ status: 'undetermined' } as never);
    mockEas.value = undefined;
  });

  it('opening the staff workspace registers this phone as a staff device', async () => {
    granted();
    scriptApi();
    renderRouter(APP_DIR, { initialUrl: '/staff' });
    await waitFor(() => expect(calls.filter((c) => c.key === 'POST /v1/me/devices').map((c) => c.body)).toContainEqual({ token: 'ExponentPushToken[test]', platform: 'ios', staff: true }));
  });

  it('a customer-only session never asks for a staff device', async () => {
    granted();
    me = { roles: [], permissions: [] };
    scriptApi();
    renderRouter(APP_DIR, { initialUrl: '/staff' });
    await waitFor(() => expect(calls.some((c) => c.key === 'POST /v1/me/devices')).toBe(true));
    expect(calls.filter((c) => c.key === 'POST /v1/me/devices').every((c) => c.body.staff === undefined)).toBe(true);
  });

  it('on Android the staff registration creates the "Staff" notification channel first', async () => {
    granted();
    const os = Platform.OS;
    Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
    try {
      const authed = jest.fn(async () => ({ body: { registered: true } }));
      expect(await registerPushDevice({ authed } as never, { staff: true })).toBe('registered');
      expect(Notifications.setNotificationChannelAsync).toHaveBeenCalledWith('staff', { name: 'Staff', importance: Notifications.AndroidImportance.HIGH });
      expect(authed).toHaveBeenCalledWith('/v1/me/devices', { method: 'POST', body: { token: 'ExponentPushToken[test]', platform: 'android', staff: true } });
      jest.mocked(Notifications.setNotificationChannelAsync).mockClear();
      await registerPushDevice({ authed } as never);
      expect(Notifications.setNotificationChannelAsync).not.toHaveBeenCalled();
      expect(authed).toHaveBeenLastCalledWith('/v1/me/devices', { method: 'POST', body: { token: 'ExponentPushToken[test]', platform: 'android' } });
    } finally {
      Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
    }
  });
});

describe('STF-35 sent: phones still being tried', () => {
  const sent = (retrying: number) => ({
    audience: 1240,
    messages: [{ id: 'p1', text: 'Winter glow is back.', opens: '/offers/cmp_halloween', sendAt: '2026-10-06T17:00:00.000Z', audienceCount: 1240, status: 'sent', sentCount: 1198, retrying, version: 2 }],
  });
  it('says how many phones were offline and will get it later; nothing when none are left', async () => {
    scriptApi({ 'GET /v1/staff/push': () => ({ status: 200, body: sent(42) }) });
    const first = renderRouter(APP_DIR, { initialUrl: '/staff/push' });
    expect(await screen.findByText('Delivered to 1198 of 1240. 42 phones were offline and will get it later.')).toBeTruthy();
    first.unmount();
    scriptApi({ 'GET /v1/staff/push': () => ({ status: 200, body: sent(1) }) });
    const second = renderRouter(APP_DIR, { initialUrl: '/staff/push' });
    expect(await screen.findByText('Delivered to 1198 of 1240. 1 phone was offline and will get it later.')).toBeTruthy();
    second.unmount();
    scriptApi({ 'GET /v1/staff/push': () => ({ status: 200, body: sent(0) }) });
    renderRouter(APP_DIR, { initialUrl: '/staff/push' });
    expect(await screen.findByText('Delivered to 1198 of 1240.')).toBeTruthy();
  });
});

describe('R5-DEV-11 STF-14 "Ask an admin"', () => {
  it('sends the access request and says only what the server confirmed', async () => {
    me = { roles: ['Editor'], permissions: EDITOR };
    let sent = true;
    scriptApi({ 'POST /v1/staff/access-requests': () => ({ status: 200, body: { sent } }) });
    renderRouter(APP_DIR, { initialUrl: '/staff/denied?permission=content.publish' });
    fireEvent.press(await screen.findByRole('button', { name: 'Ask an admin' }));
    expect(await screen.findByText('Sent to the Owner. They can change your access in Team.')).toBeTruthy();
    expect(calls.find((c) => c.key === 'POST /v1/staff/access-requests')?.body).toEqual({ permission: 'content.publish' });
    sent = false;
    fireEvent.press(screen.getByRole('button', { name: 'Ask an admin' }));
    expect(await screen.findByText('You already asked today. The Owner can change your access in Team.')).toBeTruthy();
  });
});

describe('R5-STF-3 STF-08 "Recently published"', () => {
  it('reads what changed, the campaign by kind, and archives', async () => {
    scriptApi({
      'GET /v1/staff/approvals': () => ({
        status: 200,
        body: {
          secondApprover: false,
          waiting: [],
          recent: [
            { item: '12D HIFU', by: 'Naz', at: '2026-10-06T17:02:00.000Z', action: 'published', itemType: 'service', change: { field: 'price', oldValue: '{"kind":"fixed","amount":320}', newValue: '{"kind":"fixed","amount":250}' } },
            { item: 'Halloween glow', by: 'Naz', at: '2026-10-05T23:40:00.000Z', action: 'published', itemType: 'campaign', change: null },
            { item: 'PRP Hair Treatment', by: 'Naz', at: '2026-09-02T17:00:00.000Z', action: 'archived', itemType: 'service', change: null },
          ],
        },
      }),
    });
    renderRouter(APP_DIR, { initialUrl: '/staff/approvals' });
    expect(await screen.findByText('Recently published')).toBeTruthy();
    expect(screen.getByLabelText(/^Naz published\. 12D HIFU price: \$320 → \$250\./)).toBeTruthy();
    expect(screen.getByLabelText(/^Naz published the Halloween glow campaign\./)).toBeTruthy();
    expect(screen.getByLabelText(/^Naz archived PRP Hair Treatment\./)).toBeTruthy();
  });
});

describe('R5-DEV-15 STF-12 audit filters are the board’s three chips', () => {
  const entry = (id: string, actor: string) => ({ id, actor, roles: 'Owner', item: 'service:svc_hifu', itemName: '12D HIFU', action: 'published', field: null, oldValue: null, newValue: null, reason: 'published', device: null, at: '2026-10-06T17:00:00.000Z' });
  it('"Last 7 days" · Person · Item; Person lists the people in the period', async () => {
    scriptApi({
      'GET /v1/staff/audit?days=7': () => ({ status: 200, body: [entry('1', 'Naz Staff'), entry('2', 'Maria Staff')] }),
      'GET /v1/staff/audit?days=7&person=Maria+Staff': () => ({ status: 200, body: [entry('2', 'Maria Staff')] }),
      'GET /v1/staff/audit?days=30': () => ({ status: 200, body: [] }),
    });
    renderRouter(APP_DIR, { initialUrl: '/staff/audit' });
    expect(await screen.findByRole('togglebutton', { name: 'Last 7 days' })).toBeTruthy();
    expect(screen.getByRole('togglebutton', { name: 'Person' })).toBeTruthy();
    expect(screen.getByRole('togglebutton', { name: 'Item' })).toBeTruthy();
    await screen.findByText('Naz Staff published 12D HIFU');
    fireEvent.press(screen.getByRole('togglebutton', { name: 'Person' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Maria Staff' }));
    await waitFor(() => expect(calls.some((c) => c.key === 'GET /v1/staff/audit?days=7&person=Maria+Staff')).toBe(true));
    expect(await screen.findByRole('togglebutton', { name: 'Maria Staff' })).toBeTruthy();
    fireEvent.press(screen.getByRole('togglebutton', { name: 'Last 7 days' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Last 30 days' }));
    await waitFor(() => expect(calls.some((c) => c.key.startsWith('GET /v1/staff/audit?days=30'))).toBe(true));
  });
});

describe('R5-STF-4 STF-24 header row', () => {
  const detail: RequestDetail = {
    id: '22222222-2222-4222-8222-222222222222',
    reference: 'NB-R1',
    type: 'change',
    status: 'submitted',
    message: 'Can I move to next Tuesday?',
    createdAt: '2026-10-06T17:00:00.000Z',
    customer: { id: 'c2', name: 'Jenna T.', phone: '(604) 555-0142', phoneE164: '+16045550142', pastVisits: 4 },
    visit: { ref: 'FR-1', service: 'OxyGeneo facial', at: '2026-10-07T18:30:00.000Z', source: 'fresha_sync', professional: 'Naz' },
    late: true,
    lateRule: 'Inside the free-change window (48 h)',
    lateRuleDetail: 'Late-change rule from Rules: deposit becomes clinic credit',
    freshaUrl: null,
  };
  it('‹ Today and the status badge share one row; the title is title-md; lateness is the window row, not a badge', async () => {
    me = { roles: ['Owner'], permissions: OWNER };
    scriptApi({ [`GET /v1/staff/requests/${detail.id}`]: () => ({ status: 200, body: detail }) });
    renderRouter(APP_DIR, { initialUrl: `/staff/requests/${detail.id}` });
    const back = await screen.findByRole('button', { name: 'Back to Today' });
    expect(within(back).getByText('‹ Today')).toBeTruthy();
    expect(await screen.findByText('New')).toBeTruthy();
    const title = screen.getByRole('header', { name: 'Move my visit' });
    expect(title).toBeTruthy();
    expect(screen.queryByText('Late')).toBeNull();
    expect(screen.getByText('Inside the free-change window (48 h)')).toBeTruthy();
    expect(screen.getByText('Late-change rule from Rules: deposit becomes clinic credit')).toBeTruthy();
  });
});

describe('StaffBar back link (STF boards "‹ {parent}")', () => {
  it('is a caption link with an accessible name, not a button chrome; it goes back', async () => {
    scriptApi({ 'GET /v1/staff/approvals': () => ({ status: 200, body: { secondApprover: false, waiting: [], recent: [] } }) });
    const r = renderRouter(APP_DIR, { initialUrl: '/staff/approvals' });
    const back = await screen.findByRole('button', { name: 'Back to Staff home' });
    expect(within(back).getByText('‹ Staff home')).toBeTruthy();
    fireEvent.press(back);
    await waitFor(() => expect(r.getPathname()).toBe('/staff'));
  });
});

describe('R5-STF-5 STF-04 rename is an inline field', () => {
  it('Rename opens the field above the list, with the pencil on that row; Save sends the new name', async () => {
    scriptApi({
      'GET /v1/staff/categories': () => ({ status: 200, body: [{ id: 'skin-tightening', name: 'Skin tightening', treatments: 3, archived: false, deletable: false, version: 1, state: 'live' }] }),
      'GET /v1/staff/services?filter=all': () => ({ status: 200, body: [] }),
      'PUT /v1/staff/categories/skin-tightening': () => ({ status: 200, body: { id: 'skin-tightening', name: 'Lifting and tightening', treatments: 3, archived: false, deletable: false, version: 2, state: 'live' } }),
    });
    renderRouter(APP_DIR, { initialUrl: '/staff/taxonomy' });
    fireEvent.press(await screen.findByRole('button', { name: /More actions for Skin tightening/ }));
    fireEvent.press(await screen.findByRole('button', { name: 'Rename' }));
    const field = await screen.findByLabelText('Rename “Skin tightening”');
    expect(screen.getByText('Customers see the new name right away after publishing')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull(); // not a dialog
    fireEvent.changeText(field, 'Lifting and tightening');
    fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(calls.find((c) => c.key === 'PUT /v1/staff/categories/skin-tightening')?.body).toEqual({ version: 1, name: 'Lifting and tightening' }));
    await waitFor(() => expect(screen.queryByLabelText('Rename “Skin tightening”')).toBeNull());
  });
});

describe('R5-STF-6 STF-18 voided', () => {
  const gift: StaffGift = {
    id: '33333333-3333-4333-8333-333333333333',
    reference: 'NB-7K2Q-94',
    remainingCents: 0,
    originalCents: 10000,
    recipientName: 'Sara M.',
    recipientPhoneMasked: '(604) •••-••77',
    buyerName: 'Leila K.',
    delivery: 'sent',
    sendAt: null,
    sentAt: '2026-09-21T16:00:00.000Z',
    claimed: false,
    voided: true,
    refundableCents: 0,
  };
  it('shows the danger banner without the card face or a recipient row; no actions', async () => {
    scriptApi({ [`GET /v1/staff/gifts/${gift.id}`]: () => ({ status: 200, body: gift }) });
    renderRouter(APP_DIR, { initialUrl: `/staff/gift-cards/${gift.id}` });
    expect(await screen.findByText('Card voided')).toBeTruthy();
    expect(screen.getByText(/Code NB-7K2Q-94 no longer works/)).toBeTruthy();
    expect(screen.getByText('Not claimed yet')).toBeTruthy();
    expect(screen.queryByText('Sara M.')).toBeNull();
    expect(screen.queryByText('Recipient')).toBeNull();
    expect(screen.queryByText(/\(604\) •••-••77/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Void card' })).toBeNull();
  });
  it('not voided: the face carries the recipient; still no separate Recipient row', async () => {
    scriptApi({ [`GET /v1/staff/gifts/${gift.id}`]: () => ({ status: 200, body: { ...gift, voided: false, remainingCents: 10000, refundableCents: 10000 } }) });
    renderRouter(APP_DIR, { initialUrl: `/staff/gift-cards/${gift.id}` });
    expect(await screen.findByRole('button', { name: 'Void card' })).toBeTruthy();
    expect(screen.queryByText('Card voided')).toBeNull();
    expect(screen.queryByText('Recipient')).toBeNull();
  });
});

describe('R5-STF-13 STF-29 icon per topic', () => {
  it('Ask us → chat, Payment → receipt, Gift card → gift', () => {
    expect(topicIcon('Ask us')).toBe('chat-circle-text');
    expect(topicIcon('Treatment question')).toBe('chat-circle-text');
    expect(topicIcon('Payment')).toBe('receipt');
    expect(topicIcon('Refund')).toBe('receipt');
    expect(topicIcon('Gift card')).toBe('gift');
    expect(topicIcon('Booking')).toBe('calendar-blank');
  });
});

describe('R5-STF-15 STF-37 loading and empty', () => {
  it('loading shows the four tiles loading, not a generic skeleton', async () => {
    scriptApi();
    const answered = global.fetch;
    const pending = jest.fn(() => new Promise<Response>(() => undefined));
    global.fetch = jest.fn((url: string, init?: RequestInit) => (url.includes('/v1/staff/reports') ? pending() : answered(url, init))) as unknown as typeof fetch;
    renderRouter(APP_DIR, { initialUrl: '/staff/reports' });
    await waitFor(() => expect(pending).toHaveBeenCalled());
    expect(await screen.findAllByRole('progressbar')).toHaveLength(4);
    expect(screen.queryByText('Campaign results')).toBeNull();
  });
});
