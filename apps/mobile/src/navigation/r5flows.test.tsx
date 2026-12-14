import type { Catalog, Service } from '@nano/contracts';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import * as SecureStore from 'expo-secure-store';
import { render } from '@testing-library/react-native';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { join } from 'node:path';
import { Modal, Platform, ScrollView, StyleSheet } from 'react-native';
import { filterServices, EMPTY_FILTERS } from '../catalog/search';
import { SendTimePicker } from '../payments/SendTimePicker';
import { ThemeProvider } from '../theme/ThemeProvider';

jest.mock('expo-application', () => ({ nativeApplicationVersion: '1.0.0', applicationId: 'com.nanobeauty.app.dev' }));
jest.mock('../config/env', () => ({ getEnv: () => ({ appVariant: 'development', apiUrl: 'http://api.test' }) }));
jest.mock('../settings/useSettings', () => ({
  useSettings: () => ({
    data: {
      data: {
        settings: { bookingMode: 'handoff', clinicHours: null, sample: true, ratingLine: { on: false, source: 'Fresha' }, financingLine: { on: false } },
        clinic: { timezone: 'America/Vancouver', phone: '+16045550100', textLine: null, parking: null, directionsUrl: null, address: '555 6th St #130', supportReplyTime: '1 business day' },
      },
    },
    isPending: false,
    isError: false,
    refetch: jest.fn(),
  }),
}));

const APP_DIR = join(__dirname, '../app');
jest.setTimeout(45_000);

const base = { aliases: [], concerns: [], description: null, durationLabel: null, durationMin: null, perArea: false, areas: null, photo: null, professionals: [], faq: [], care: [], suitabilityArticle: null, sample: true, status: 'live' as const };
const svc = (id: string, price: Service['price']): Service => ({ ...base, id, categoryId: 'skin', name: id, price }) as Service;
const catalog: Catalog = {
  categories: [{ id: 'skin', name: 'Skin', photo: null }],
  concerns: [{ id: 'loose-skin', name: 'Loose skin', homeRank: 1 }],
  professionals: [],
  services: [svc('fixed', { kind: 'fixed', amount: 100 }), svc('from', { kind: 'from', amount: 250 }), svc('consult', { kind: 'consultation' })],
};

const envelope = (code: string) => ({ error: { code, message: code, requestId: 'req-1' } });
const tokens = { accessToken: 'acc', refreshToken: 'ref', accessExpiresAt: '2026-10-06T17:15:00.000Z', sessionExpiresAt: '2099-11-05T17:00:00.000Z' };
const granted = (purpose: string) => ({ purpose, granted: true, version: '1', recordedAt: '2026-06-01T17:00:00.000Z' });
const me = (next: string) => ({
  customer: { id: 'c1', phone: '+16045550123', firstName: 'Maria', lastName: 'Chen', email: null },
  consents: [granted('terms'), granted('transactional')],
  roles: [],
  permissions: [],
  next,
  sessionExpiresAt: tokens.sessionExpiresAt,
});

type Handler = (body: Record<string, unknown>) => { status: number; body?: unknown };
function scriptApi(routes: Record<string, Handler>) {
  const calls: string[] = [];
  global.fetch = jest.fn(async (url: string, init: { method?: string; body?: string }) => {
    const key = `${init.method ?? 'GET'} ${url.replace('http://api.test', '')}`;
    calls.push(key);
    const result = routes[key]?.(init.body ? JSON.parse(init.body) : {}) ?? { status: 404, body: envelope('not_found') };
    return new Response(result.body === undefined ? null : JSON.stringify(result.body), { status: result.status, headers: { 'content-type': 'application/json', etag: '"v1"' } });
  }) as unknown as typeof fetch;
  return calls;
}

const flat = (style: unknown) => StyleSheet.flatten(style as never) as Record<string, unknown>;

beforeEach(() => AsyncStorage.clear());
afterEach(() => SecureStore.deleteItemAsync('nano.session.v2'));

describe('R5-DS-1: sign-in steps and TRT-04 search hold the contentMax column', () => {
  const column = { maxWidth: 600, alignSelf: 'center', width: '100%', paddingHorizontal: 20 };
  const lastScroll = () => flat(screen.UNSAFE_getAllByType(ScrollView).at(-1)!.props.contentContainerStyle);

  it('AUT-01 and TRT-04 (guest) centre a 560 column, plus the 20 gutters, on tablets', async () => {
    scriptApi({ 'GET /v1/catalog': () => ({ status: 200, body: catalog }) });
    const phone = renderRouter(APP_DIR, { initialUrl: '/auth/phone' });
    await screen.findByLabelText('Mobile number');
    expect(lastScroll()).toMatchObject(column);
    phone.unmount();
    renderRouter(APP_DIR, { initialUrl: '/treatments/search' });
    await screen.findByLabelText('Search treatments or concerns');
    expect(lastScroll()).toMatchObject(column);
  });

  it('AUT-03 (signed in, sign-up pending) holds the same column', async () => {
    await SecureStore.setItemAsync('nano.session.v2', JSON.stringify(tokens));
    scriptApi({ 'GET /v1/me': () => ({ status: 200, body: me('consents') }) });
    renderRouter(APP_DIR, { initialUrl: '/auth/consents' });
    await screen.findByText('Welcome to Nano Beauty');
    expect(lastScroll()).toMatchObject(column);
  });
});

describe('AUT-03 → AUT-07 order (Group B row 23)', () => {
  it('AUT-07 "Create a new account" returns to AUT-03 with the recorded choices, then AUT-04, then Home', async () => {
    await SecureStore.setItemAsync('nano.session.v2', JSON.stringify(tokens));
    let step = 'match';
    const calls = scriptApi({
      'GET /v1/me': () => ({ status: 200, body: me(step) }),
      'POST /v1/me/legacy-match': () => ({ status: 200, body: { state: 'notfound', items: [], sample: false } }),
      'POST /v1/me/legacy-match/decision': (body) => {
        expect(body).toEqual({ decision: 'new_client' });
        step = 'done';
        return { status: 200, body: { reference: null, status: 'closed' } };
      },
      'POST /v1/me/consents': (body) => {
        expect(body).toEqual({ terms: true, transactional: true, marketing: false });
        return { status: 200, body: me('done') };
      },
      'PUT /v1/me/profile': (body) => {
        expect(body).toEqual({ firstName: 'Maria', lastName: 'Chen', email: null });
        return { status: 200, body: me('done') };
      },
    });
    const router = renderRouter(APP_DIR, { initialUrl: '/auth/match' });
    fireEvent.press(await screen.findByRole('button', { name: 'Create a new account' }));

    // AUT-03 again: the recorded required choices stand; offers stays as recorded (not given).
    expect(await screen.findByText('Welcome to Nano Beauty')).toBeTruthy();
    await waitFor(() => expect(router.getPathname()).toBe('/auth/consents'));
    expect(screen.getByRole('checkbox', { name: 'I agree to the Terms of Service and Privacy Policy, Required' }).props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.getByRole('checkbox', { name: 'Send me offers and events, Optional' }).props.accessibilityState).toMatchObject({ checked: false });
    // The sign-up rules stay: Back asks "Leave sign-up?".
    fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(await screen.findByText('Leave sign-up?')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Keep going' }));
    fireEvent.press(screen.getByRole('button', { name: 'Continue' }));

    // AUT-04, then on to Home.
    expect(await screen.findByText('About you')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Finish' }));
    await waitFor(() => expect(router.getPathname()).toBe('/home'));
    expect(calls).toEqual(expect.arrayContaining(['POST /v1/me/legacy-match/decision', 'POST /v1/me/consents', 'PUT /v1/me/profile']));
  });

  it('R5-DS-9: AUT-05 content starts 16 under the status area with a 12 gap', async () => {
    await SecureStore.setItemAsync('nano.session.v2', JSON.stringify(tokens));
    scriptApi({
      'GET /v1/me': () => ({ status: 200, body: me('match') }),
      'POST /v1/me/legacy-match': () => ({ status: 200, body: { state: 'matched', sample: true, items: [{ kind: 'credit', title: 'Clinic credit', value: '$40' }] } }),
    });
    renderRouter(APP_DIR, { initialUrl: '/auth/match' });
    await screen.findByText('We found your account');
    const scroll = screen.UNSAFE_getAllByType(ScrollView).at(-1)!;
    expect(flat(scroll.props.contentContainerStyle)).toMatchObject({ paddingTop: 16, gap: 12, maxWidth: 600 });
  });
});

describe('R5-TRT-2 / TRT-03 price filter', () => {
  it('filters open as a bottom sheet over the scrim, sized to its content; the scrim closes it', async () => {
    scriptApi({ 'GET /v1/catalog': () => ({ status: 200, body: catalog }) });
    renderRouter(APP_DIR, { initialUrl: '/treatments/list' });
    fireEvent.press(await screen.findByRole('button', { name: /^Filters/ }));
    const sheet = await screen.findByTestId('filter-sheet');
    const modal = screen.UNSAFE_getAllByType(Modal).find((m) => m.props.visible && m.props.transparent)!;
    expect(modal.props.presentationStyle).toBeUndefined();
    expect(flat(sheet.props.style)).toMatchObject({ maxHeight: '90%', borderTopLeftRadius: 28 });
    expect(flat(sheet.props.style).height).toBeUndefined();
    // The board's three price groups.
    for (const name of ['Fixed price', 'Price range', 'Consultation first']) expect(screen.getByRole('togglebutton', { name })).toBeTruthy();
    fireEvent.press(screen.getAllByRole('button', { name: 'Close' })[0]!); // the scrim
    await waitFor(() => expect(screen.queryByTestId('filter-sheet')).toBeNull());
  });

  it('the five price kinds (and the computed promo) map truthfully onto the three groups', () => {
    const kinds: Service['price'][] = [
      { kind: 'fixed', amount: 1 },
      { kind: 'promo', amount: 1, was: 2 },
      { kind: 'from', amount: 1 },
      { kind: 'range', min: 1, max: 2 },
      { kind: 'perUnit', amount: 1, unit: 'unit' },
      { kind: 'consultation' },
    ];
    const services = kinds.map((p) => svc(p.kind, p));
    const ids = (g: 'fixed' | 'range' | 'consultation') => filterServices(services, { ...EMPTY_FILTERS, prices: [g] }).map((s) => s.id);
    expect(ids('fixed')).toEqual(['fixed', 'promo']);
    expect(ids('range')).toEqual(['from', 'range', 'perUnit']);
    expect(ids('consultation')).toEqual(['consultation']);
  });
});

describe('SUP-03 "sent" toast (Group B row 33)', () => {
  it('Done on SUP-05 returns to Get help with the board toast naming the server reference', async () => {
    scriptApi({});
    const router = renderRouter(APP_DIR, { initialUrl: '/support/ask/sent?reference=SUP-ABC123&channel=text&from=%2Fsupport%2Fcontact' });
    fireEvent.press(await screen.findByRole('button', { name: 'Done' }));
    await waitFor(() => expect(router.getPathname()).toBe('/support/contact'));
    expect(await screen.findByText('Message sent with reference SUP-ABC123. We’ll reply by text.')).toBeTruthy();
    // The clinic phone exists, so Call and Text show on SUP-03.
    expect(screen.getByRole('button', { name: 'Call' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Text' })).toBeTruthy();
  });

  it('no toast when the question started elsewhere', async () => {
    scriptApi({});
    const router = renderRouter(APP_DIR, { initialUrl: '/support/ask/sent?reference=SUP-ABC123&channel=text' });
    fireEvent.press(await screen.findByRole('button', { name: 'Done' }));
    await waitFor(() => expect(router.getPathname()).toBe('/support'));
    expect(screen.queryByText(/Message sent with reference/)).toBeNull();
  });
});

describe('R5-WAL-3: WAL-09 / WAL-04 "Send on" field', () => {
  // 24 Jun 2026, 9:00 am in Vancouver (PDT): an April–October instant, so the wall time is safe in any test zone.
  const when = new Date('2026-06-24T16:00:00.000Z');
  let nowSpy: jest.SpyInstance;
  beforeEach(() => {
    nowSpy = jest.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-06-01T17:00:00.000Z'));
  });
  afterEach(() => nowSpy.mockRestore());
  const renderField = () => render(<ThemeProvider scheme="light"><SendTimePicker label="Send on" value={when} onChange={jest.fn()} zone="America/Vancouver" /></ThemeProvider>);

  it('is the board TextField with the value in clinic time; iOS opens the inline native picker in the clinic zone', () => {
    renderField();
    const field = screen.getByRole('button', { name: 'Send on, Wed 24 Jun, 9:00 am PT' });
    expect(screen.getByText('Wed 24 Jun, 9:00 am PT')).toBeTruthy();
    expect(field.props.accessibilityState).toMatchObject({ expanded: false });
    fireEvent.press(field);
    const picker = screen.UNSAFE_getByProps({ display: 'inline' });
    expect(picker.props).toMatchObject({ mode: 'datetime', timeZoneName: 'America/Vancouver' });
    expect(screen.getByRole('button', { name: 'Send on, Wed 24 Jun, 9:00 am PT' }).props.accessibilityState).toMatchObject({ expanded: true });
  });

  it('Android opens the system date dialog, then the time dialog, in the clinic zone', () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const open = jest.spyOn(DateTimePickerAndroid, 'open').mockImplementation(() => undefined);
    try {
      renderField();
      fireEvent.press(screen.getByRole('button', { name: 'Send on, Wed 24 Jun, 9:00 am PT' }));
      expect(open).toHaveBeenCalledWith(expect.objectContaining({ mode: 'date', timeZoneName: 'America/Vancouver' }));
      const first = open.mock.calls[0]![0];
      first.onChange?.({ type: 'set', nativeEvent: { timestamp: when.getTime(), utcOffset: 0 } }, when);
      expect(open).toHaveBeenLastCalledWith(expect.objectContaining({ mode: 'time', timeZoneName: 'America/Vancouver' }));
    } finally {
      open.mockRestore();
      jest.restoreAllMocks();
    }
  });
});
