import type { InboxResponse, Visit, VisitsResponse } from '@nano/contracts';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { join } from 'node:path';
import { Icon } from '../components';

// NANO-17 phase 4 (round 5 part 2), customer flows: ACC-03 reminder timing and banner, ACC-04 icons and row taps, VIS-01
// cancelled upcoming visits.
jest.mock('expo-application', () => ({ nativeApplicationVersion: '1.0.0', applicationId: 'com.nanobeauty.app.dev' }));
jest.mock('../config/env', () => ({ getEnv: () => ({ appVariant: 'development', apiUrl: 'http://api.test' }) }));
let mockPermission = 'granted';
jest.mock('../platform/notifications', () => ({
  getNotificationPermission: jest.fn(async () => mockPermission),
  requestNotificationPermission: jest.fn(async () => mockPermission),
}));
let mockSender: 'app' | 'fresha' = 'app';
jest.mock('../settings/useSettings', () => ({
  useSettings: () => ({
    data: {
      data: {
        settings: {
          bookingMode: 'handoff',
          freeChangeHours: 48,
          lateCancelOutcome: 'credit',
          clinicHours: null,
          ratingLine: { on: false, source: 'Fresha' },
          reminderSender: mockSender,
          reminderHours: [48, 3],
          quietHours: { start: '21:00', end: '08:00' },
          sample: true,
        },
        clinic: { timezone: 'America/Vancouver', phone: '604-555-0100', address: '555 6th St #130', supportReplyTime: '1 business day' },
      },
    },
    isPending: false,
    isError: false,
    refetch: jest.fn(),
  }),
}));

const APP_DIR = join(__dirname, '../app');
jest.setTimeout(60_000);

type Reply = { status: number; body?: unknown };
let routes: Record<string, () => Reply>;
let calls: string[];
const envelope = (code: string) => ({ error: { code, message: code, requestId: 'req-1' } });
const me = {
  customer: { id: 'c1', phone: '+16045550123', firstName: 'Maria', lastName: 'Chen', email: null, createdAt: '2025-03-01T17:00:00.000Z' },
  deletion: null,
  consents: [],
  roles: [],
  permissions: [],
  next: 'done',
  sessionExpiresAt: '2099-01-01T00:00:00.000Z',
};
const msg = (id: string, title: string, href: string | null, template: string, read = false) => ({
  id,
  title,
  body: `${title}.`,
  href,
  hrefLabel: href ? 'Open' : null,
  createdAt: '2026-10-06T17:00:00.000Z',
  read,
  template,
});
const inbox: InboxResponse = {
  unread: 3,
  items: [
    msg('1', 'Your visit is tomorrow', '/visits/a1', 'NTF-02.reminder'),
    msg('2', '15% off laser packages', '/offers/o1', 'offer'),
    msg('3', 'Booking confirmed', '/visits/a1', 'NTF-01.booking_confirmed'),
    msg('4', 'Receipt NB-20418', '/pay/receipt/r1', 'payment_receipt', true),
    msg('5', 'Gift card added', '/wallet/gift-cards/g1', 'gift_claimed', true),
  ],
};

function scriptApi(extra: Record<string, () => Reply> = {}) {
  calls = [];
  routes = {
    'GET /v1/me': () => ({ status: 200, body: me }),
    'GET /v1/me/preferences': () => ({ status: 200, body: { bookingMessages: true, reminders: true, aftercare: true, marketing: false } }),
    'GET /v1/me/inbox': () => ({ status: 200, body: inbox }),
    'GET /v1/content/home': () => ({ status: 404, body: envelope('not_found') }),
    ...extra,
  };
  global.fetch = jest.fn(async (url: string, init: { method?: string }) => {
    const key = `${init.method ?? 'GET'} ${url.replace('http://api.test', '')}`;
    calls.push(key);
    const r = routes[key]?.() ?? { status: 404, body: envelope('not_found') };
    return new Response(r.body === undefined ? null : JSON.stringify(r.body), { status: r.status, headers: { 'content-type': 'application/json' } });
  }) as unknown as typeof fetch;
}

beforeEach(async () => {
  mockPermission = 'granted';
  mockSender = 'app';
  await AsyncStorage.clear();
  await SecureStore.setItemAsync(
    'nano.session.v2',
    JSON.stringify({ accessToken: 'acc', refreshToken: 'ref', accessExpiresAt: '2099-01-01T00:00:00.000Z', sessionExpiresAt: '2099-01-01T00:00:00.000Z' }),
  );
});

describe('ACC-03 (R5-ACC-3, R5-DEV-14)', () => {
  it('when the app sends reminders, the detail is the clinic’s reminderHours; the off banner has no action', async () => {
    mockPermission = 'denied';
    scriptApi();
    renderRouter(APP_DIR, { initialUrl: '/account/notifications' });
    expect(await screen.findByText('Notifications are off for Nano Beauty')).toBeTruthy();
    expect(screen.getByText('Turn them on in your phone’s settings to get appointment reminders.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Open settings' })).toBeNull();
    expect(screen.getByText('48 hours and 3 hours before, by push and text')).toBeTruthy();
    expect(screen.queryByText('24 hours before, by push and text')).toBeNull();
  });
});

describe('ACC-04 (R5-ICN-1, R5-DEV-7, R5-ACC-1)', () => {
  it('row icons follow the message type', async () => {
    scriptApi();
    renderRouter(APP_DIR, { initialUrl: '/account/inbox' });
    expect(await screen.findByText('Booking confirmed')).toBeTruthy();
    const names = screen.UNSAFE_getAllByType(Icon).map((i) => i.props.name as string);
    expect(names).toEqual(expect.arrayContaining(['calendar-check', 'ticket', 'check-circle', 'receipt', 'gift']));
    // Only the reminder draws calendar-check; the booking confirmation (same /visits link) draws check-circle.
    expect(names.filter((n) => n === 'calendar-check')).toHaveLength(1);
  });

  it('a row opens its destination and marks the message read; the visit reminder opens ACC-05', async () => {
    scriptApi({ 'GET /v1/me/inbox/1': () => ({ status: 200, body: { ...inbox.items[0], read: true } }) });
    const router = renderRouter(APP_DIR, { initialUrl: '/account/inbox' });
    fireEvent.press(await screen.findByText('Booking confirmed'));
    await waitFor(() => expect(router.getPathname()).toBe('/visits/a1'));
    await waitFor(() => expect(calls).toContain('GET /v1/me/inbox/3'));
    router.unmount();

    const again = renderRouter(APP_DIR, { initialUrl: '/account/inbox' });
    fireEvent.press(await screen.findByText('15% off laser packages'));
    await waitFor(() => expect(again.getPathname()).toBe('/offers/o1'));
    again.unmount();

    const reminder = renderRouter(APP_DIR, { initialUrl: '/account/inbox' });
    fireEvent.press(await screen.findByText('Your visit is tomorrow'));
    await waitFor(() => expect(reminder.getPathname()).toBe('/account/inbox/1'));
  });

  it('an already-read row opens its destination without another read call', async () => {
    scriptApi();
    const router = renderRouter(APP_DIR, { initialUrl: '/account/inbox' });
    fireEvent.press(await screen.findByText('Receipt NB-20418'));
    await waitFor(() => expect(router.getPathname()).toBe('/pay/receipt/r1'));
    expect(calls).not.toContain('GET /v1/me/inbox/4');
  });
});

describe('VIS-01 cancelled upcoming visits (Group B)', () => {
  const inDays = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString();
  const visit = (over: Partial<Visit>): Visit => ({
    id: 'a1111111-1111-4111-8111-111111111111',
    ref: 'NB-20418',
    source: 'fresha_sync',
    serviceId: 'svc_hifu',
    serviceName: '12D HIFU',
    detail: 'Full face',
    professional: 'Nazanin (Naz)',
    startsAt: inDays(10),
    durationMin: 60,
    status: 'confirmed',
    depositCAD: 50,
    openRequest: null,
    ...over,
  });
  const cancelled = visit({ id: 'c3333333-3333-4333-8333-333333333333', serviceName: 'Laser Hair Removal', startsAt: inDays(5), status: 'cancelled' });
  const done = visit({ id: 'b2222222-2222-4222-8222-222222222222', startsAt: inDays(-30), status: 'completed' });
  const list = (upcoming: Visit[], past: Visit[]): VisitsResponse => ({
    sync: 'synced',
    syncedAt: new Date().toISOString(),
    upcoming,
    past,
    freshaUrl: 'https://booking.example.invalid/nano',
    serverTime: new Date().toISOString(),
  });

  it('a cancelled visit still ahead shows under Upcoming as a Cancelled pass (not the next visit) and opens VIS-05', async () => {
    // The API lists a cancelled visit under past.
    scriptApi({ 'GET /v1/visits': () => ({ status: 200, body: list([visit({})], [cancelled, done]) }), 'GET /v1/catalog': () => ({ status: 404, body: envelope('not_found') }) });
    const router = renderRouter(APP_DIR, { initialUrl: '/visits' });
    expect(await screen.findByText('Next appointment')).toBeTruthy();
    expect(screen.getByText('Cancelled')).toBeTruthy();
    expect(screen.getByText('Laser Hair Removal')).toBeTruthy();
    fireEvent.press(screen.getByRole('tab', { name: 'Past' }));
    expect(await screen.findByText('Done')).toBeTruthy();
    expect(screen.queryByText('Cancelled')).toBeNull();
    fireEvent.press(screen.getByRole('tab', { name: 'Upcoming' }));
    fireEvent.press(await screen.findByRole('button', { name: /^Laser Hair Removal, / }));
    await waitFor(() => expect(router.getPathname()).toBe(`/visits/${cancelled.id}/cancelled`));
  });

  it('with only a cancelled visit ahead: "No upcoming visits" and the Cancelled pass', async () => {
    scriptApi({ 'GET /v1/visits': () => ({ status: 200, body: list([], [cancelled, done]) }), 'GET /v1/catalog': () => ({ status: 404, body: envelope('not_found') }) });
    renderRouter(APP_DIR, { initialUrl: '/visits' });
    expect(await screen.findByText('No upcoming visits')).toBeTruthy();
    expect(screen.getByText('Cancelled')).toBeTruthy();
    expect(screen.queryByText('Next appointment')).toBeNull();
  });
});
