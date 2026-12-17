import type { Entity, Instrument, RequestDetail, Reports, StaffGift } from '@nano/contracts';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { act, fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';
import { join } from 'node:path';
import { Linking } from 'react-native';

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

const OWNER = ['today.view', 'requests.manage', 'inbox.manage', 'value.redeem', 'value.lookup', 'giftcard.actions', 'giftcard.void', 'payments.refund', 'customers.view', 'content.draft', 'content.publish', 'selling.draft', 'selling.publish', 'giftcard.settings', 'push.send', 'rules.manage', 'reports.view'];
const DESK = ['today.view', 'requests.manage', 'inbox.manage', 'value.redeem', 'value.lookup', 'giftcard.actions', 'customers.view', 'accountMatch.resolve'];
const EDITOR = ['content.draft', 'selling.draft', 'professionals.draft', 'policies.draft'];
let me: { roles: string[]; permissions: string[] };
type Reply = { status: number; body?: unknown };
let routes: Record<string, (body: Record<string, unknown>) => Reply>;
let calls: { key: string; body: Record<string, unknown> }[];
const envelope = (code: string, extra: object = {}) => ({ error: { code, message: code, requestId: 'r', ...extra } });

// STF-34 v1.4 fixtures (HOME-SPEC §4): the view as the API sends it, and a catalogue for the treatment picker.
const LAYOUT_SECTIONS = ['rating', 'intro', 'ways', 'concerns', 'featured', 'offers', 'packages', 'howToBook', 'results', 'team', 'findUs'].map((key) => ({ key, on: true }));
const layoutView = (over: Record<string, unknown> = {}) => ({
  version: 7,
  offers: ['cmp_a'],
  ratingLine: true,
  sections: LAYOUT_SECTIONS,
  featured: ['svc_hifu', 'svc_laser'],
  featuredPackages: [],
  concerns: [],
  hero: { photo: null, title: 'Feel your best.', subtitle: 'Expert care, planned around you', alt: '' },
  draft: null,
  waitingApprovalId: null,
  candidates: [
    { id: 'cmp_a', title: 'Autumn laser', phase: 'live', endsAt: '2026-11-01T06:59:00.000Z' },
    { id: 'cmp_b', title: 'Halloween', phase: 'scheduled', endsAt: '2026-11-01T06:59:00.000Z' },
  ],
  resultsConsent: true,
  ...over,
});
const layoutService = (id: string, name: string, status: 'live' | 'archived' = 'live') => ({
  id,
  categoryId: 'c',
  name,
  aliases: [],
  concerns: [],
  description: null,
  price: { kind: 'fixed', amount: 175 },
  durationLabel: null,
  durationMin: null,
  perArea: false,
  areas: null,
  photo: null,
  status,
  professionals: [],
  faq: [],
  care: [],
  suitabilityArticle: null,
  sample: false,
});
const LAYOUT_CATALOG = {
  categories: [],
  concerns: [],
  professionals: [],
  services: [layoutService('svc_hifu', '12D HIFU'), layoutService('svc_laser', 'Laser hair removal'), layoutService('svc_hydrafacial', 'Hydrafacial'), layoutService('svc_old', 'Old peel', 'archived')],
};

function scriptApi(extra: Record<string, (body: Record<string, unknown>) => Reply> = {}) {
  calls = [];
  routes = {
    'GET /v1/me': () => ({
      status: 200,
      body: { customer: { id: 'c1', phone: '+17785550111', firstName: 'Naz', lastName: 'Staff', email: null }, consents: [], roles: me.roles, permissions: me.permissions, next: 'done', sessionExpiresAt: '2099-01-01T00:00:00.000Z' },
    }),
    'GET /v1/content/home': () => ({ status: 404, body: envelope('not_found') }),
    'GET /v1/staff/summary': () => ({ status: 200, body: { myWaiting: 0, waitingApprovals: 0, secondApprover: false } }),
    'GET /v1/staff/media': () => ({ status: 200, body: [] }),
    'GET /v1/staff/services?filter=live': () => ({ status: 200, body: [] }),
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

describe('STF-01 sections follow server permissions (D34)', () => {
  it('front desk sees Front desk tools, not Selling or Settings', async () => {
    me = { roles: ['Front desk'], permissions: DESK };
    scriptApi();
    renderRouter(APP_DIR, { initialUrl: '/staff' });
    expect(await screen.findByText('Today')).toBeTruthy();
    expect(screen.getByText('Redeem')).toBeTruthy();
    expect(screen.getByText('Inbox')).toBeTruthy();
    expect(screen.queryByText('Campaigns')).toBeNull();
    expect(screen.queryByText('Rules')).toBeNull();
    expect(screen.queryByText('Reports')).toBeNull();
  });
});

describe('counter redemption (STF-25): confirm → ledger → receipt', () => {
  const pkg = (remaining: number): Instrument => ({
    id: '11111111-1111-4111-8111-111111111111',
    kind: 'package',
    label: 'SQT · 4 sessions',
    source: 'purchase',
    status: 'active',
    balanceCents: null,
    sessions: { total: 4, used: 4 - remaining, remaining },
    expiresAt: null,
    last4: null,
    role: 'owner',
    gift: null,
  });

  it('nothing changes until confirmed; the receipt shows what the server returned', async () => {
    me = { roles: ['Front desk'], permissions: DESK };
    scriptApi({
      'GET /v1/staff/lookup?phone=6045550123': () => ({ status: 200, body: { customer: { id: 'c2', name: 'Maria L.', phone: '(604) 555-0123', phoneE164: '+16045550123' }, instruments: [pkg(3)] } }),
      // The server is the authority: it says 1 left, not the 2 a phone-side subtraction would show.
      'POST /v1/staff/redemptions': () => ({ status: 200, body: { ...pkg(1), reference: 'RED-0041' } }),
    });
    renderRouter(APP_DIR, { initialUrl: '/staff/redeem' });
    // R4-STF-10: one search field on STF-25, no "Search by" control.
    const search = await screen.findByLabelText('Mobile number or gift code');
    expect(screen.queryByText('Search by')).toBeNull();
    fireEvent.changeText(search, '6045550123');
    fireEvent(search, 'submitEditing');
    expect(await screen.findByText('Choose what to use')).toBeTruthy();
    fireEvent.press(await screen.findByText('SQT · 4 sessions'));
    fireEvent.changeText(await screen.findByLabelText('Sessions to use'), '1');
    expect(screen.getByText('Left after')).toBeTruthy();
    expect(screen.getByText('The client sees this in Wallet right away.')).toBeTruthy();
    // The CTA sits in the bottom bar.
    expect(within(screen.getByTestId('staff-footer')).getByRole('button', { name: 'Use 1 session' })).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Use 1 session' }));
    expect(await screen.findByText('Use 1 session from SQT · 4 sessions?')).toBeTruthy();
    expect(calls.some((c) => c.key === 'POST /v1/staff/redemptions')).toBe(false);
    const confirm = screen.getAllByRole('button', { name: 'Confirm' });
    fireEvent.press(confirm[confirm.length - 1]!);
    await waitFor(() => expect(calls.find((c) => c.key === 'POST /v1/staff/redemptions')?.body).toMatchObject({ instrumentId: pkg(3).id, sessions: 1 }));
    expect(calls.find((c) => c.key === 'POST /v1/staff/redemptions')!.body.idempotencyKey).toEqual(expect.any(String));
    // The done state shows what the server returned (1 left), never a phone-side subtraction.
    expect(await screen.findByText('Session used')).toBeTruthy();
    expect(screen.getByText('RED-0041')).toBeTruthy();
    expect(screen.getByText('Maria has 1 session left. They’ll see it in Wallet.')).toBeTruthy();
    // Done keeps the search and the list on screen; "Next client" is in the bottom bar.
    expect(screen.getByText('Choose what to use')).toBeTruthy();
    expect(within(screen.getByTestId('staff-footer')).getByRole('button', { name: 'Next client' })).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Next client' }));
    await waitFor(() => expect(screen.queryByText('Session used')).toBeNull());
  });
});

describe('NANO-13 phase 1 staff fixes', () => {
  const gift: Instrument = {
    id: '33333333-3333-4333-8333-333333333333',
    kind: 'gift_card',
    label: 'Gift card',
    source: 'gift',
    status: 'active',
    balanceCents: 10000,
    sessions: null,
    expiresAt: null,
    last4: '7K2Q',
    role: 'owner',
    gift: { recipientName: 'Sara M.', recipientPhoneMasked: '(604) •••-••57', message: null, design: 'birthday', delivery: 'sent', sendAt: null, sentAt: null, claimedAt: null, orderId: null, amountCents: 10000 },
  };

  it('NG-ST-15 / NG-API-1: Reference mode sends code=, shows who bought it, and redeems with the code', async () => {
    me = { roles: ['Front desk'], permissions: DESK };
    scriptApi({
      'GET /v1/staff/lookup?code=NB7K2Q94ABCD': () => ({ status: 200, body: { customer: { id: 'c9', name: 'Leila K.', phone: '(604) 555-0199', phoneE164: '+16045550199', relation: 'buyer' }, instruments: [gift] } }),
      'POST /v1/staff/redemptions': () => ({ status: 200, body: { ...gift, balanceCents: 7500, reference: 'RED-0042' } }),
    });
    renderRouter(APP_DIR, { initialUrl: '/staff/redeem' });
    // R4-STF-10: a code typed into the one field searches with code=.
    const search = await screen.findByLabelText('Mobile number or gift code');
    fireEvent.changeText(search, 'NB7K2Q94ABCD');
    fireEvent(search, 'submitEditing');
    expect(await screen.findByText('Bought by')).toBeTruthy();
    // STF-25 gift row: "Balance $100" (the board's redeem wording; STF-11 lookup keeps "$100 of $100 · for …").
    expect(screen.getByText('Balance $100')).toBeTruthy();
    expect(calls.some((c) => c.key === 'GET /v1/staff/lookup?code=NB7K2Q94ABCD')).toBe(true);
    fireEvent.press(screen.getByText('Gift card'));
    fireEvent.changeText(await screen.findByLabelText('Amount due (CAD)'), '25');
    // NG-ST-10: nobody's Wallet holds an unclaimed gift, so nobody is told.
    expect(screen.getByText('This gift card isn’t in anyone’s Wallet yet, so no one is notified.')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Use $25' }));
    const confirm = await screen.findAllByRole('button', { name: 'Confirm' });
    fireEvent.press(confirm[confirm.length - 1]!);
    await waitFor(() => expect(calls.find((c) => c.key === 'POST /v1/staff/redemptions')?.body).toMatchObject({ instrumentId: gift.id, amountCents: 2500, code: 'NB7K2Q94ABCD' }));
  });

  it('NG-ST-15: Phone mode sends phone=', async () => {
    me = { roles: ['Front desk'], permissions: DESK };
    scriptApi({ 'GET /v1/staff/lookup?phone=6045550199': () => ({ status: 200, body: { customer: null, instruments: [] } }) });
    renderRouter(APP_DIR, { initialUrl: '/staff/lookup' });
    const search = await screen.findByLabelText('Mobile number');
    fireEvent.changeText(search, '6045550199');
    fireEvent(search, 'submitEditing');
    expect(await screen.findByText('Nothing found')).toBeTruthy();
    expect(calls.some((c) => c.key === 'GET /v1/staff/lookup?phone=6045550199')).toBe(true);
  });

  it('NG-ST-11: switching the inbox filter asks the server for that status', async () => {
    me = { roles: ['Front desk'], permissions: DESK };
    const row = (status: string) => ({ id: `q-${status}`, reference: 'SUP-1', customer: 'Maria L.', topic: 'Laser', status, preview: `A ${status} question`, createdAt: '2026-10-06T17:00:00.000Z' });
    scriptApi({
      'GET /v1/staff/inbox?status=new': () => ({ status: 200, body: { items: [row('new')], next: null, total: 1 } }),
      'GET /v1/staff/inbox?status=waiting': () => ({ status: 200, body: { items: [row('waiting')], next: null, total: 1 } }),
    });
    renderRouter(APP_DIR, { initialUrl: '/staff/inbox' });
    expect(await screen.findByText(/A new question/)).toBeTruthy();
    // R4-STF-11: the chips read New / In progress / Waiting / Done.
    fireEvent.press(screen.getByRole('togglebutton', { name: 'Waiting' }));
    expect(await screen.findByText(/A waiting question/)).toBeTruthy();
    expect(calls.some((c) => c.key === 'GET /v1/staff/inbox?status=waiting')).toBe(true);
  });

  const thread = (over: Record<string, unknown> = {}) => ({ id: 'q1', reference: 'SUP-1', customer: 'Maria L.', topic: 'Laser', status: 'new', preview: 'Hi', createdAt: '2026-10-06T17:00:00.000Z', customerId: 'c2', channel: 'text', message: 'Hi there', replies: [], hasEmail: true, ...over });
  it('R4-STF-11 / N-STF-23: STF-30 draft — Reply by and Send reply in the footer', async () => {
    me = { roles: ['Front desk'], permissions: DESK };
    scriptApi({ 'GET /v1/staff/inbox/q1': () => ({ status: 200, body: thread() }) });
    renderRouter(APP_DIR, { initialUrl: '/staff/inbox/q1' });
    const footer = await screen.findByTestId('staff-footer');
    expect(within(footer).getByLabelText('Reply by')).toBeTruthy();
    expect(within(footer).getByRole('button', { name: 'Send reply' })).toBeTruthy();
  });
  it('N-STF-23: STF-30 sent — Mark as done in the footer, no Send reply', async () => {
    me = { roles: ['Front desk'], permissions: DESK };
    const reply = { id: 'r1', message: 'We can help', channel: 'text', delivery: 'sent', createdAt: '2026-10-06T18:00:00.000Z', by: 'Naz' };
    scriptApi({ 'GET /v1/staff/inbox/q1': () => ({ status: 200, body: thread({ status: 'waiting', replies: [reply] }) }) });
    renderRouter(APP_DIR, { initialUrl: '/staff/inbox/q1' });
    const footer = await screen.findByTestId('staff-footer');
    expect(within(footer).getByRole('button', { name: 'Mark as done' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Send reply' })).toBeNull();
  });
  it('N-STF-23 / R4-STF-5: STF-30 failed text reply — Not delivered banner and Send by email instead in the footer', async () => {
    me = { roles: ['Front desk'], permissions: DESK };
    const reply = { id: 'r1', message: 'We can help', channel: 'text', delivery: 'failed', createdAt: '2026-10-06T18:00:00.000Z', by: 'Naz' };
    scriptApi({
      'GET /v1/staff/inbox/q1': () => ({ status: 200, body: thread({ status: 'waiting', replies: [reply] }) }),
      'POST /v1/staff/inbox/q1/replies': () => ({ status: 200, body: thread({ status: 'waiting', replies: [reply, { ...reply, id: 'r2', channel: 'email', delivery: 'sent' }] }) }),
    });
    renderRouter(APP_DIR, { initialUrl: '/staff/inbox/q1' });
    expect(await screen.findByText('Not sent')).toBeTruthy();
    expect(screen.getByText('Not delivered')).toBeTruthy();
    fireEvent.press(within(screen.getByTestId('staff-footer')).getByRole('button', { name: 'Send by email instead' }));
    await waitFor(() => expect(calls.find((c) => c.key === 'POST /v1/staff/inbox/q1/replies')?.body).toMatchObject({ channel: 'email', message: 'We can help' }));
  });

  it('R4-STF-11: STF-29 empty drops the time without a reply time', async () => {
    me = { roles: ['Front desk'], permissions: DESK };
    scriptApi({ 'GET /v1/staff/inbox?status=new': () => ({ status: 200, body: { items: [], next: null, total: 0 } }) });
    renderRouter(APP_DIR, { initialUrl: '/staff/inbox' });
    expect(await screen.findByText('Inbox is clear')).toBeTruthy();
    expect(screen.queryByText(/within/)).toBeNull();
    expect(screen.getByText('New messages show here.')).toBeTruthy();
  });

  it('NG-ST-9: Today shows readable statuses, never raw tokens', async () => {
    me = { roles: ['Front desk'], permissions: DESK };
    const visit = (id: string, status: string) => ({ id, at: '2026-10-06T18:00:00.000Z', customer: 'Maria L.', service: '12D HIFU', professional: 'Naz', status });
    scriptApi({ 'GET /v1/staff/today': () => ({ status: 200, body: { bookingMode: 'handoff', synced: true, visits: [visit('a', 'confirmed'), visit('b', 'pending')], requests: [] } }) });
    renderRouter(APP_DIR, { initialUrl: '/staff/today' });
    expect(await screen.findByText('12D HIFU · Naz')).toBeTruthy();
    expect(screen.getByText('12D HIFU · Naz · waiting for confirmation')).toBeTruthy();
    expect(screen.queryByText(/confirmed|pending/)).toBeNull();
  });

  it('R5-DEV-3: STF-27 Messages opens the last thread (STF-30)', async () => {
    me = { roles: ['Front desk'], permissions: DESK };
    const msgId = '22222222-2222-4222-8222-222222222222';
    const profile = {
      id: 'c9', name: 'Maria Lopez', phone: '(604) 555-0123', phoneE164: '+16045550123', email: null, since: '2026-06-01T17:00:00.000Z', offers: false,
      visits: [], value: [], pastVisitCount: 0, openMatchCase: null, lastMessage: 'Thanks, see you Thursday', lastMessageId: msgId,
    };
    scriptApi({ 'GET /v1/staff/customers/c9': () => ({ status: 200, body: profile }) });
    const r = renderRouter(APP_DIR, { initialUrl: '/staff/customers/c9' });
    fireEvent.press(await screen.findByText('Last: “Thanks, see you Thursday”'));
    await waitFor(() => expect(r.getPathname()).toBe(`/staff/inbox/${msgId}`));
  });

  it('R5-STF-8: request rows show the free-change window and "Call back" for call_needed', async () => {
    me = { roles: ['Front desk'], permissions: DESK };
    const req = (id: string, customer: string, status: string, late: boolean) => ({
      id, reference: `NB-${id}`, customer, type: 'change', status, message: 'Next week please', visitAt: '2026-10-16T18:30:00.000Z', late, createdAt: '2026-10-06T16:00:00.000Z',
    });
    scriptApi({ 'GET /v1/staff/today': () => ({ status: 200, body: { bookingMode: 'handoff', synced: false, visits: [], requests: [req('r1', 'Jenna T.', 'submitted', true), req('r2', 'Omar H.', 'call_needed', false)] } }) });
    renderRouter(APP_DIR, { initialUrl: '/staff/today' });
    expect(await screen.findByText('Move my visit: Jenna T.')).toBeTruthy();
    expect(screen.getByText(/· inside 48 h$/)).toBeTruthy();
    expect(screen.queryByText(/Late/)).toBeNull();
    expect(screen.getByText('Call back: Omar H.')).toBeTruthy();
    expect(screen.queryByText('Move my visit: Omar H.')).toBeNull();
  });

  it('R5-STF-7: hand-off empty Today shows only the banner and "Nothing waiting"; in-app keeps the appointments header', async () => {
    me = { roles: ['Front desk'], permissions: DESK };
    scriptApi({ 'GET /v1/staff/today': () => ({ status: 200, body: { bookingMode: 'handoff', synced: false, visits: [], requests: [] } }) });
    const view = renderRouter(APP_DIR, { initialUrl: '/staff/today' });
    expect(await screen.findByText('Nothing waiting')).toBeTruthy();
    expect(screen.queryByText(/Today · 0 appointments/)).toBeNull();
    expect(screen.queryByText('No visits from the app today. Fresha has the full diary.')).toBeNull();
    view.unmount();
    scriptApi({ 'GET /v1/staff/today': () => ({ status: 200, body: { bookingMode: 'inapp', synced: false, visits: [], requests: [] } }) });
    renderRouter(APP_DIR, { initialUrl: '/staff/today' });
    expect(await screen.findByText('Today · 0 appointments')).toBeTruthy();
  });

  it('STF-34 v1.4: 11 section switches in order, 3 always on, the rating row quotes 4.9 from 324 (R5-DEV-4); a switch saves into the draft', async () => {
    scriptApi({
      'GET /v1/staff/home-layout': () => ({ status: 200, body: layoutView() }),
      'GET /v1/content/home': () => ({ status: 200, body: { hero: { title: 'Feel your best.', subtitle: 'x', photo: null, alt: '' }, offers: [], rating: { value: 4.9, count: 324, source: 'Fresha' }, sample: false, serverTime: '2026-12-14T18:00:00.000Z' } }),
      'GET /v1/catalog': () => ({ status: 200, body: LAYOUT_CATALOG }),
      'PUT /v1/staff/home-layout': (b) => ({ status: 200, body: layoutView({ draft: b }) }),
    });
    renderRouter(APP_DIR, { initialUrl: '/staff/home-layout' });
    expect(await screen.findByText('4.9 from 324 reviews on Fresha, under the hero')).toBeTruthy();
    const order = ['Rating line', 'Welcome', 'Find your way', 'Concerns', 'Popular treatments', 'Offers', 'Packages', 'How booking works', 'Results tile', 'Meet the team', 'Find us'];
    for (const label of order) expect(screen.getAllByText(label).length).toBeGreaterThan(0);
    for (const label of ['Find your way', 'How booking works', 'Find us']) expect(screen.getByLabelText(new RegExp(`^${label}, .*, Always on$`))).toBeTruthy();
    expect(screen.queryByRole('switch', { name: 'Find us' })).toBeNull();
    expect(screen.getByRole('switch', { name: 'Results tile' })).toBeTruthy();
    expect(screen.getByText('Signed-in customers see Popular treatments, Offers and the Results tile from this list. The rest of their Home is about their visits and Wallet.')).toBeTruthy();
    fireEvent.press(screen.getByRole('switch', { name: 'Welcome' }));
    fireEvent.press(screen.getByRole('switch', { name: 'Rating line' }));
    fireEvent.press(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() => expect(calls.find((c) => c.key === 'PUT /v1/staff/home-layout')).toBeTruthy());
    const body = calls.find((c) => c.key === 'PUT /v1/staff/home-layout')!.body as { sections: { key: string; on: boolean }[]; ratingLine: boolean; hero?: unknown };
    expect(body.sections.map((sec) => sec.key)).toEqual(['rating', 'intro', 'ways', 'concerns', 'featured', 'offers', 'packages', 'howToBook', 'results', 'team', 'findUs']);
    expect(body.sections.filter((sec) => !sec.on).map((sec) => sec.key)).toEqual(['rating', 'intro']);
    expect(body.ratingLine).toBe(false);
    // The hero wasn't changed, so it isn't sent.
    expect(body.hero).toBeUndefined();
  });

  it('STF-34: the Results tile locks as "Needs consent" when every pair is off in STF-48', async () => {
    scriptApi({ 'GET /v1/staff/home-layout': () => ({ status: 200, body: layoutView({ resultsConsent: false }) }) });
    renderRouter(APP_DIR, { initialUrl: '/staff/home-layout' });
    expect(await screen.findByLabelText('Results tile, Confirm written consent in Results first, Needs consent')).toBeTruthy();
    expect(screen.queryByRole('switch', { name: 'Results tile' })).toBeNull();
  });

  it('STF-34: Popular treatments is a ReorderList (up to 8) with "Change treatments", a picker of live treatments', async () => {
    scriptApi({
      'GET /v1/staff/home-layout': () => ({ status: 200, body: layoutView() }),
      'GET /v1/catalog': () => ({ status: 200, body: LAYOUT_CATALOG }),
      'PUT /v1/staff/home-layout': (b) => ({ status: 200, body: layoutView({ draft: b }) }),
    });
    renderRouter(APP_DIR, { initialUrl: '/staff/home-layout' });
    expect(await screen.findByRole('button', { name: 'Move Laser hair removal up' })).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Move Laser hair removal up' }));
    fireEvent.press(screen.getByRole('button', { name: 'Change treatments' }));
    expect(await screen.findByText('Choose up to 8. They show in the order you chose.')).toBeTruthy();
    // Only live treatments are offered.
    expect(screen.queryByText('Old peel')).toBeNull();
    // NF-18: checkbox rows that announce their state.
    const hydra = screen.getByRole('checkbox', { name: /^Hydrafacial/ });
    expect(hydra.props.accessibilityState).toMatchObject({ checked: false });
    fireEvent.press(screen.getByText('Hydrafacial'));
    expect(screen.getByRole('checkbox', { name: /^Hydrafacial/ }).props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.queryByText('You’ve chosen 8')).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: 'Done' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Save draft' }));
    await waitFor(() => expect(calls.find((c) => c.key === 'PUT /v1/staff/home-layout')?.body).toMatchObject({ featured: ['svc_laser', 'svc_hifu', 'svc_hydrafacial'] }));
  });

  it('STF-34 hero sheet: a photo from the active library, Title, Subtitle, and Alt text required; saved into the same draft', async () => {
    const photo = { id: '5b5c3e1a-4d2f-4a6b-9c8d-7e6f5a4b3c2d', filename: 'clinic-treatment-room.webp', altText: 'The treatment room', rightsConfirmed: true, status: 'active', width: 1600, height: 1000, sizeBytes: 1000, inUse: 1, version: 1, createdAt: '2026-12-13T18:00:00.000Z' };
    const draftPhoto = { ...photo, id: '6b5c3e1a-4d2f-4a6b-9c8d-7e6f5a4b3c2d', filename: 'draft.webp', altText: 'A draft photo', status: 'draft' };
    scriptApi({
      'GET /v1/staff/home-layout': () => ({ status: 200, body: layoutView() }),
      'GET /v1/staff/media?archived=false': () => ({ status: 200, body: [photo, draftPhoto] }),
      'PUT /v1/staff/home-layout': (b) => ({ status: 200, body: layoutView({ draft: b }) }),
    });
    renderRouter(APP_DIR, { initialUrl: '/staff/home-layout' });
    fireEvent.press(await screen.findByText('Change photo or words'));
    expect(await screen.findByRole('radio', { name: 'Use photo The treatment room' })).toBeTruthy();
    expect(screen.queryByRole('radio', { name: 'Use photo A draft photo' })).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: 'Use these' }));
    expect(await screen.findByText('Required')).toBeTruthy();
    fireEvent.press(screen.getByRole('radio', { name: 'Use photo The treatment room' }));
    fireEvent.changeText(screen.getByLabelText('Subtitle'), 'Care that fits your day');
    fireEvent.press(screen.getByRole('button', { name: 'Use these' }));
    expect(await screen.findByText('Care that fits your day')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() =>
      expect(calls.find((c) => c.key === 'PUT /v1/staff/home-layout')?.body).toMatchObject({
        hero: { photo: `media:${photo.id}`, title: 'Feel your best.', subtitle: 'Care that fits your day', alt: 'The treatment room' },
      }),
    );
  });

  it('NG-ST-16: Save draft stays a draft; Publish opens the confirm dialog', async () => {
    const view = layoutView({ ratingLine: false });
    scriptApi({
      'GET /v1/staff/home-layout': () => ({ status: 200, body: view }),
      'PUT /v1/staff/home-layout': (b) => ({ status: 200, body: { ...view, draft: { offers: b.offers, ratingLine: b.ratingLine } } }),
    });
    renderRouter(APP_DIR, { initialUrl: '/staff/home-layout' });
    expect(await screen.findByText('Up to two offers show on Home, in this order.')).toBeTruthy();
    fireEvent.press(screen.getByText('Halloween'));
    // ReorderList (NG-DS-18): Move up / Move down for everyone; the first row can't move up.
    expect(screen.getByRole('button', { name: 'Move Autumn laser up' }).props.accessibilityState).toMatchObject({ disabled: true });
    fireEvent.press(screen.getByRole('button', { name: 'Move Halloween up' }));
    fireEvent.press(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() => expect(calls.find((c) => c.key === 'PUT /v1/staff/home-layout')?.body).toMatchObject({ version: 7, offers: ['cmp_b', 'cmp_a'] }));
    expect(await screen.findByText(/Draft changes, not live yet/)).toBeTruthy();
    // R4-SEL-1: one state badge and one eye, in the header row only.
    expect(screen.getAllByText('Draft')).toHaveLength(1);
    expect(screen.queryByText('Live')).toBeNull();
    expect(screen.getAllByLabelText('Preview as a customer')).toHaveLength(1);
    expect(calls.some((c) => c.key.startsWith('POST /v1/staff/home-layout/publish'))).toBe(false);
    fireEvent.press(screen.getByRole('button', { name: 'Publish' }));
    expect(await screen.findByText('Publish Home layout?')).toBeTruthy();
  });

  it('NG-ST-25: invited shows Resend invite; removed posts the chosen roles to Give access again', async () => {
    const team = [
      { id: 'invite:44444444-4444-4444-8444-444444444444', name: null, phoneMasked: '(778) •••-••99', roles: ['Editor'], status: 'invited', since: '2026-09-23T17:00:00.000Z', invitedAt: '2026-09-23T17:00:00.000Z', expiresAt: '2026-09-30T17:00:00.000Z' },
      { id: '55555555-5555-4555-8555-555555555555', name: 'Mina R.', phoneMasked: '(778) •••-••22', roles: [], status: 'removed', since: '2026-09-25T17:00:00.000Z', removedAt: '2026-09-25T17:00:00.000Z', removedBy: 'Naz', lastRoles: ['Editor'] },
    ];
    scriptApi({
      'GET /v1/staff/team': () => ({ status: 200, body: team }),
      'POST /v1/staff/team/55555555-5555-4555-8555-555555555555/restore': () => ({ status: 200, body: [{ ...team[1], status: 'active', roles: ['Editor'] }] }),
    });
    const first = renderRouter(APP_DIR, { initialUrl: `/staff/team/${encodeURIComponent(team[0]!.id)}` });
    expect(await screen.findByText('Invite not accepted yet')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Resend invite' })).toBeTruthy();
    // N-SEL-17 / R4-SEL-6 / R4-SEL-9: invites edit roles as checkboxes; Save roles + Cancel invite in the footer.
    expect(screen.getAllByRole('checkbox').length).toBeGreaterThan(0);
    const footer = screen.getByTestId('staff-footer');
    expect(within(footer).getByRole('button', { name: 'Save roles' })).toBeTruthy();
    fireEvent.press(within(footer).getByRole('button', { name: 'Cancel invite' }));
    expect(await screen.findByText('Cancel the invite for (778) •••-••99?')).toBeTruthy();
    first.unmount();
    renderRouter(APP_DIR, { initialUrl: `/staff/team/${team[1]!.id}` });
    expect(await screen.findByText('Access removed')).toBeTruthy();
    expect(within(screen.getByTestId('staff-footer')).getByRole('button', { name: 'Give access again' })).toBeTruthy();
    expect(screen.getByText('Removed 25 Sep by Naz. Their past actions stay in the audit log.')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Give access again' }));
    await waitFor(() => expect(calls.find((c) => c.key.endsWith('/restore'))?.body).toEqual({ roles: ['Editor'] }));
  });
});

describe('approvals (STF-08/09)', () => {
  const approval = { id: 'a1', itemType: 'service', itemId: 'svc_hifu', itemName: '12D HIFU', summary: 'Price: $320 → $250', fields: ['price'], submittedBy: 'Maria L.', submittedByMe: false, createdAt: '2026-10-06T16:12:00.000Z' };
  it('R4-STF-12: the publish confirm lists the change', async () => {
    me = { roles: ['Owner'], permissions: OWNER };
    scriptApi({ 'GET /v1/staff/approvals': () => ({ status: 200, body: { secondApprover: true, waiting: [approval], recent: [] } }) });
    renderRouter(APP_DIR, { initialUrl: '/staff/approvals/a1' });
    fireEvent.press(await screen.findByRole('button', { name: 'Approve' }));
    expect(await screen.findByText('• Price: $320 → $250')).toBeTruthy();
    expect(screen.getByText('• Customers see it right away')).toBeTruthy();
    expect(screen.getByText('Recorded in the audit log')).toBeTruthy();
  });
  it('R4-STF-13: STF-08 off shows the banner and the recent list, no empty state', async () => {
    me = { roles: ['Owner'], permissions: OWNER };
    scriptApi({ 'GET /v1/staff/approvals': () => ({ status: 200, body: { secondApprover: false, waiting: [], recent: [{ item: '12D HIFU', by: 'Naz', at: '2026-10-06T16:00:00.000Z' }] } }) });
    const first = renderRouter(APP_DIR, { initialUrl: '/staff/approvals' });
    expect(await screen.findByText('Second approver is off')).toBeTruthy();
    expect(screen.getByText('Recently published')).toBeTruthy();
    expect(screen.queryByText('Nothing is waiting.')).toBeNull();
    first.unmount();
    scriptApi({ 'GET /v1/staff/approvals': () => ({ status: 200, body: { secondApprover: false, waiting: [], recent: [] } }) });
    renderRouter(APP_DIR, { initialUrl: '/staff/approvals' });
    expect(await screen.findByText('Nothing is waiting.')).toBeTruthy();
  });
});

describe('requests (STF-23/24)', () => {
  const detail: RequestDetail = {
    id: '22222222-2222-4222-8222-222222222222',
    reference: 'NB-R1',
    type: 'cancel',
    status: 'submitted',
    message: 'I’m sick',
    createdAt: '2026-10-06T17:00:00.000Z',
    customer: { id: 'c2', name: 'Maria L.', phone: '(604) 555-0123', phoneE164: '+16045550123', pastVisits: 3 },
    visit: { ref: 'FR-1', service: 'HIFU', at: '2026-10-07T01:00:00.000Z', source: 'fresha_sync', professional: null },
    late: true,
    lateRule: 'Inside the free-change window (48 h)',
    lateRuleDetail: 'Late-change rule from Rules: deposit becomes clinic credit',
    freshaUrl: null,
  };
  it('hand-off: tells staff to move it in Fresha, then mark done', async () => {
    scriptApi({
      [`GET /v1/staff/requests/${detail.id}`]: () => ({ status: 200, body: detail }),
      [`POST /v1/staff/requests/${detail.id}/transition`]: () => ({ status: 200, body: {} }),
    });
    renderRouter(APP_DIR, { initialUrl: `/staff/requests/${detail.id}` });
    expect(await screen.findByText('This visit was booked in Fresha. Move it in Fresha, then mark this request done.')).toBeTruthy();
    expect(screen.getByText(detail.lateRule)).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Mark as done' }));
    await waitFor(() => expect(calls.find((c) => c.key.endsWith('/transition'))?.body).toEqual({ to: 'done' }));
  });
  it('R5-STF-1: Call dials the client straight away, with no dialog and no status change', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    scriptApi({ [`GET /v1/staff/requests/${detail.id}`]: () => ({ status: 200, body: detail }) });
    renderRouter(APP_DIR, { initialUrl: `/staff/requests/${detail.id}` });
    fireEvent.press(await screen.findByRole('button', { name: 'Call' }));
    expect(open).toHaveBeenCalledWith('tel:+16045550123');
    expect(screen.queryByText('Mark as call needed?')).toBeNull();
    expect(calls.some((c) => c.key.endsWith('/transition'))).toBe(false);
    open.mockRestore();
  });
  it('R4-STF-1: Close without a message posts a silent done', async () => {
    scriptApi({
      [`GET /v1/staff/requests/${detail.id}`]: () => ({ status: 200, body: detail }),
      [`POST /v1/staff/requests/${detail.id}/transition`]: () => ({ status: 200, body: {} }),
    });
    renderRouter(APP_DIR, { initialUrl: `/staff/requests/${detail.id}` });
    fireEvent.press(await screen.findByRole('button', { name: 'Close without a message' }));
    expect(screen.getByText('Use this when the request was settled by phone. Maria L. isn’t sent anything.')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Close request' }));
    await waitFor(() => expect(calls.find((c) => c.key.endsWith('/transition'))?.body).toEqual({ to: 'done', silent: true }));
  });
  it('R4-STF-1: Mark as done says the client is told once Fresha shows the change', async () => {
    scriptApi({
      [`GET /v1/staff/requests/${detail.id}`]: () => ({ status: 200, body: detail }),
      [`POST /v1/staff/requests/${detail.id}/transition`]: () => ({
        status: 200,
        body: {
          id: detail.id,
          reference: detail.reference,
          customerId: '44444444-4444-4444-8444-444444444444',
          visitId: '33333333-3333-4333-8333-333333333333',
          type: 'cancel',
          status: 'done',
          message: detail.message,
          declineReason: null,
          createdAt: detail.createdAt,
          customerNotice: 'after_fresha',
        },
      }),
    });
    renderRouter(APP_DIR, { initialUrl: `/staff/requests/${detail.id}` });
    fireEvent.press(await screen.findByRole('button', { name: 'Mark as done' }));
    expect(await screen.findByText('Done. The client is told as soon as Fresha shows the change.')).toBeTruthy();
  });
});

describe('selling editors (STF-15/16, D35)', () => {
  const draft = { name: 'Winter glow x3', serviceId: null, sessions: 3, priceCents: 90000, regularCents: null, validityMonths: 12, terms: ['Valid 12 months'], visibility: 'live' };
  const entity = (over: Partial<Entity> = {}): Entity => ({
    id: 'pkg_winter',
    type: 'package',
    state: 'live',
    version: 4,
    draft,
    live: draft,
    highRiskChanges: [],
    missing: [],
    waitingApproval: null,
    updatedAt: null,
    deletable: false,
    facts: [{ label: 'Owners', value: '2' }],
    ...over,
  });
  it('R4-SEL-4: /staff/packages/new opened directly shows a blank package; promo and campaign /new go back to their lists', async () => {
    me = { roles: ['Owner'], permissions: OWNER };
    scriptApi({ 'GET /v1/staff/services?filter=all': () => ({ status: 200, body: [] }), 'GET /v1/staff/packages?filter=all': () => ({ status: 200, body: [] }) });
    const first = renderRouter(APP_DIR, { initialUrl: '/staff/packages/new' });
    expect((await screen.findByLabelText('Package name')).props.value).toBe('');
    first.unmount();
    const promo = renderRouter(APP_DIR, { initialUrl: '/staff/promo-codes/new' });
    await waitFor(() => expect(promo.getPathname()).toBe('/staff/promo-codes'));
    promo.unmount();
    const cmp = renderRouter(APP_DIR, { initialUrl: '/staff/campaigns/new' });
    await waitFor(() => expect(cmp.getPathname()).toBe('/staff/campaigns'));
  });

  it('STF-05: the calendar is a month grid with a badge per campaign in that month', async () => {
    me = { roles: ['Owner'], permissions: OWNER };
    // Mid-month of "now" in the clinic zone, so the default month shows it.
    const now = new Date();
    const mid = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 14, 18)).toISOString();
    const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 16, 18)).toISOString();
    const row = { id: 'cmp_glow', name: 'Halloween glow', subtitle: null, state: 'live', phase: 'live', range: { start: mid, end }, hasDraft: false, deletable: false, archivedAt: null, version: 1 };
    scriptApi({ 'GET /v1/staff/campaigns?filter=all': () => ({ status: 200, body: [row] }) });
    renderRouter(APP_DIR, { initialUrl: '/staff/campaigns' });
    fireEvent.press(await screen.findByRole('tab', { name: 'Calendar' }));
    const month = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(mid));
    expect(await screen.findByText(month)).toBeTruthy();
    expect(screen.getByText(/^Halloween glow · 14 \w{3} – 16 \w{3}$/)).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Next month' }));
    expect(screen.queryByText(/^Halloween glow ·/)).toBeNull();
  });

  it('NG-ST-24 h: archiving a package lists what it affects', async () => {
    me = { roles: ['Owner'], permissions: OWNER };
    const row = { id: 'pkg_winter', name: 'Winter glow x3', subtitle: null, state: 'live', phase: null, hasDraft: false, deletable: false, archivedAt: null, version: 4 };
    scriptApi({ 'GET /v1/staff/packages?filter=all': () => ({ status: 200, body: [row] }) });
    renderRouter(APP_DIR, { initialUrl: '/staff/packages' });
    fireEvent.press(await screen.findByRole('button', { name: 'More actions for Winter glow x3' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Archive' }));
    expect(await screen.findByText('People who bought it keep using it until it expires')).toBeTruthy();
    expect(screen.getByText('Old links show “no longer offered”')).toBeTruthy();
    expect(screen.getByText('This is recorded in the audit log.')).toBeTruthy();
  });

  it('N-SEL-15: STF-36 is a two-column MediaTile grid; the selected photo is edited under it', async () => {
    me = { roles: ['Owner'], permissions: [...OWNER, 'content.draft', 'content.publish'] };
    const photo = (id: string, filename: string, over: Record<string, unknown> = {}) => ({ id, filename, altText: 'Room', rightsConfirmed: true, status: 'active', width: 1600, height: 1000, sizeBytes: 1000, inUse: 0, version: 1, createdAt: '2026-10-06T17:00:00.000Z', ...over });
    const list = [photo('m1', 'facial.webp'), photo('m2', 'hifu.webp', { altText: null }), photo('m3', 'clinic-room.webp', { rightsConfirmed: false }), photo('m4', 'laser.webp')];
    scriptApi({ 'GET /v1/staff/media?archived=false': () => ({ status: 200, body: list }) });
    const first = renderRouter(APP_DIR, { initialUrl: '/staff/media' });
    expect(await screen.findAllByLabelText(/^(facial|hifu|clinic-room|laser)\.webp, /)).toHaveLength(4);
    expect(screen.getByText('Rights not confirmed')).toBeTruthy();
    expect(screen.queryByLabelText('Alt text')).toBeNull();
    fireEvent.press(screen.getByLabelText(/^facial\.webp, /));
    expect(await screen.findByLabelText('Alt text')).toBeTruthy();
    first.unmount();
    scriptApi({ 'GET /v1/staff/media?archived=false': () => ({ status: 200, body: [] }) });
    renderRouter(APP_DIR, { initialUrl: '/staff/media' });
    expect(await screen.findByText('No photos yet')).toBeTruthy();
  });

  it('R4-DS-4: package terms are one SimpleTextEditor, one bullet per term', async () => {
    me = { roles: ['Owner'], permissions: OWNER };
    scriptApi({
      'GET /v1/staff/packages/pkg_winter': () => ({ status: 200, body: entity() }),
      'PUT /v1/staff/packages/pkg_winter/draft': (b) => ({ status: 200, body: entity({ version: 5, draft: b.draft as typeof draft }) }),
    });
    renderRouter(APP_DIR, { initialUrl: '/staff/packages/pkg_winter' });
    fireEvent.press(await screen.findByRole('button', { name: /^Terms/ }));
    const terms = await screen.findByDisplayValue('• Valid 12 months');
    expect(screen.getByText('17 / 400')).toBeTruthy();
    fireEvent.changeText(terms, '• Valid 12 months\n• Sessions can’t be refunded once used.');
    fireEvent.press(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() => expect(calls.find((c) => c.key === 'PUT /v1/staff/packages/pkg_winter/draft')?.body).toMatchObject({ draft: { terms: ['Valid 12 months', 'Sessions can’t be refunded once used.'] } }));
  });

  it('R4-DS-5: a built-in photo shows as uploaded, not "Add a photo"', async () => {
    me = { roles: ['Owner'], permissions: OWNER };
    const withPhoto = { ...draft, photo: 'treatment-hifu' };
    scriptApi({
      'GET /v1/staff/packages/pkg_winter': () => ({ status: 200, body: entity({ draft: withPhoto, live: withPhoto }) }),
      'GET /v1/staff/media': () => ({ status: 200, body: [] }),
    });
    renderRouter(APP_DIR, { initialUrl: '/staff/packages/pkg_winter' });
    fireEvent.press(await screen.findByRole('button', { name: /^Photo/ }));
    expect(await screen.findByText('No alt text yet')).toBeTruthy();
    expect(screen.queryByText('Add a photo')).toBeNull();
  });

  it('an Editor saves with the version and submits; never sees Publish; a price change is flagged', async () => {
    me = { roles: ['Editor'], permissions: EDITOR };
    scriptApi({
      'GET /v1/staff/packages/pkg_winter': () => ({ status: 200, body: entity() }),
      'PUT /v1/staff/packages/pkg_winter/draft': (b) => ({ status: 200, body: entity({ version: 5, draft: b.draft as typeof draft, highRiskChanges: ['price'] }) }),
      'POST /v1/staff/packages/pkg_winter/submit': () => ({ status: 200, body: entity({ version: 6, state: 'review' }) }),
    });
    renderRouter(APP_DIR, { initialUrl: '/staff/packages/pkg_winter' });
    fireEvent.changeText(await screen.findByLabelText('Price (CAD)'), '800');
    expect(screen.queryByRole('button', { name: 'Publish' })).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() => expect(calls.find((c) => c.key === 'PUT /v1/staff/packages/pkg_winter/draft')?.body).toMatchObject({ version: 4, draft: { priceCents: 80000 } }));
    expect(await screen.findByText('This change needs care')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Submit' }));
    await waitFor(() => expect(calls.find((c) => c.key === 'POST /v1/staff/packages/pkg_winter/submit')?.body).toEqual({ version: 5 }));
  });
});

describe('gift cards (STF-18)', () => {
  const gift: StaffGift = {
    id: '33333333-3333-4333-8333-333333333333',
    reference: 'GC-AB12',
    remainingCents: 10000,
    originalCents: 10000,
    recipientName: 'Sara',
    recipientPhoneMasked: '(604) •••-••77',
    buyerName: 'Maria L.',
    delivery: 'sent',
    sendAt: null,
    sentAt: '2026-10-06T17:00:00.000Z',
    claimed: false,
    voided: false,
    refundableCents: 10000,
  };
  it('void needs a reason and asks first; refund to the buyer is offered to the Owner', async () => {
    scriptApi({
      [`GET /v1/staff/gifts/${gift.id}`]: () => ({ status: 200, body: gift }),
      [`POST /v1/staff/gifts/${gift.id}/void`]: () => ({ status: 200, body: { ...gift, voided: true, remainingCents: 0, refundableCents: 0 } }),
    });
    renderRouter(APP_DIR, { initialUrl: `/staff/gift-cards/${gift.id}` });
    fireEvent.press(await screen.findByRole('button', { name: 'Void card' })); // N-SEL-7: the row reads "Void card"
    expect(await screen.findByText('Void this gift card?')).toBeTruthy();
    const voidButtons = () => screen.getAllByRole('button', { name: 'Void' });
    fireEvent.press(voidButtons()[voidButtons().length - 1]!);
    expect(calls.some((c) => c.key.endsWith('/void'))).toBe(false);
    fireEvent.changeText(screen.getByLabelText('Reason'), 'Bought by mistake');
    expect(screen.getByText('Refund $100 to the buyer')).toBeTruthy();
    fireEvent.press(voidButtons()[voidButtons().length - 1]!);
    await waitFor(() => expect(calls.find((c) => c.key.endsWith('/void'))?.body).toMatchObject({ reason: 'Bought by mistake', refund: true }));
  });
});

describe('clinic info (STF-31, NG-DS-18, NG-ST-24 c)', () => {
  it('hours are grouped rows; closures are date ranges; a booked closure warns before saving', async () => {
    me = { roles: ['Owner'], permissions: [...OWNER, 'clinic.manage'] };
    scriptApi({
      'GET /v1/staff/settings/clinic/closure-check?dates=2026-12-24,2026-12-25,2026-12-26': () => ({
        status: 200,
        body: { count: 3, days: ['2026-12-24'], label: '3 visits are booked on 24 Dec. Closing doesn’t cancel them; contact each client first.' },
      }),
      'PUT /v1/staff/settings/clinic': () => ({ status: 200, body: { version: 8, notice: 'Saved.', warning: null } }),
    });
    const hours = { weekly: [1, 2, 3, 4, 5].map((day) => ({ day, opens: '10:00', closes: '19:00' })).concat([{ day: 6, opens: '10:00', closes: '17:00' }]), closures: [] };
    Object.assign(SETTINGS.settings, { clinicHours: hours });
    const r = renderRouter(APP_DIR, { initialUrl: '/staff/settings/clinic' });
    // Grouped weekly rows (sample settings: "clinic to confirm").
    expect(await screen.findByText('Weekly hours (clinic to confirm)')).toBeTruthy();
    expect(screen.getByText('Mon–Fri')).toBeTruthy();
    expect(screen.getByText('10:00–19:00')).toBeTruthy();
    expect(screen.getByText('Sunday')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Add a closure' }));
    // R5-DEV-12: closure days are picked in the native date picker (held at noon UTC, so no zone moves the day).
    const pickDay = (label: string, day: string) => {
      fireEvent.press(screen.getAllByRole('button', { name: label }).at(-1)!);
      act(() => screen.UNSAFE_getByProps({ display: 'inline', mode: 'date' }).props.onChange({ type: 'set' }, new Date(`${day}T12:00:00Z`)));
      fireEvent.press(screen.getByRole('button', { name: 'Done' }));
    };
    pickDay('Starts', '2026-12-24');
    expect(screen.getByRole('button', { name: 'Starts, 24 Dec' })).toBeTruthy();
    pickDay('Ends', '2026-12-26');
    expect(await screen.findByText('Closure overlaps bookings', {}, { timeout: 3000 })).toBeTruthy();
    expect(screen.getByText('3 bookings in this range')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'See the 3 visits' }));
    await waitFor(() => expect(r.getPathname()).toBe('/staff/today'));
    Object.assign(SETTINGS.settings, { clinicHours: null });
  });
});

describe('settings change behaviour without a rebuild (STF-32)', () => {
  it('rules save with the settings version; a stale copy shows the conflict state', async () => {
    scriptApi({ 'PUT /v1/staff/settings/rules': () => ({ status: 409, body: envelope('conflict', { message: 'Someone else changed this. Load the latest version to continue.' }) }) });
    renderRouter(APP_DIR, { initialUrl: '/staff/settings/rules' });
    // N-DS-9: SettingRows as on STF-32.
    expect(await screen.findByText('Booking mode')).toBeTruthy();
    expect(screen.getByText('Hand-off')).toBeTruthy();
    expect(screen.getByText('Always on')).toBeTruthy();
    const before = Number(/^(\d+) h$/.exec(screen.getByText(/^\d+ h$/).props.children)![1]);
    fireEvent.press(screen.getByRole('button', { name: 'Decrease Free change window' }));
    // N-SEL-12: the edit shows as an unsaved change before saving, and the row is marked.
    expect(await screen.findByText('1 unsaved change')).toBeTruthy();
    expect(screen.getByLabelText('Changed, not saved')).toBeTruthy();
    // One "Late cancel or no-show" row sets both outcomes.
    fireEvent.press(screen.getByRole('button', { name: /^Late cancel or no-show/ }));
    fireEvent.press(await screen.findByRole('button', { name: 'Nothing' }));
    // The sheet's action runs once it has closed (R4-STF-2).
    expect(await screen.findByText('3 unsaved changes')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Save rules' }));
    await waitFor(() =>
      expect(calls.find((c) => c.key === 'PUT /v1/staff/settings/rules')?.body).toMatchObject({
        version: 7,
        settings: { freeChangeHours: before - 1, bookingMode: 'handoff', lateCancelOutcome: 'none', noShowOutcome: 'none' },
      }),
    );
    expect(await screen.findByText('Someone else saved this while you were editing')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Review their changes' })).toBeTruthy();
  });
});

describe('NANO-17 STF-32 clinic section (CONTENT-IMPORT §6)', () => {
  it('the Owner sees the open clinic questions from the import and closes one with "Mark as checked"', async () => {
    me = { roles: ['Owner'], permissions: [...OWNER, 'clinic.manage'] };
    let open = [
      { id: '0a3c2b8e-1a2b-4c3d-8e9f-0123456789ab', entity: 'clinic', entityId: null, note: 'Hours: the page footers say Mon to Fri 10 to 6…', createdAt: '2026-12-14T18:00:00.000Z' },
      { id: '1b3c2b8e-1a2b-4c3d-8e9f-0123456789ab', entity: 'clinic', entityId: null, note: 'Texts: can 778-922-6778 take texts?', createdAt: '2026-12-14T18:00:00.000Z' },
    ];
    scriptApi({
      'GET /v1/staff/content-flags?entity=clinic': () => ({ status: 200, body: open }),
      'POST /v1/staff/content-flags/0a3c2b8e-1a2b-4c3d-8e9f-0123456789ab/resolve': () => ((open = open.slice(1)), { status: 200, body: { resolved: true } }),
    });
    renderRouter(APP_DIR, { initialUrl: '/staff/settings/rules' });
    expect(await screen.findByText('Clinic details to check')).toBeTruthy();
    expect(await screen.findByText('Texts: can 778-922-6778 take texts?')).toBeTruthy();
    fireEvent.press(screen.getAllByRole('button', { name: 'Mark as checked' })[0]!);
    await waitFor(() => expect(screen.queryByText('Hours: the page footers say Mon to Fri 10 to 6…')).toBeNull());
    expect(calls.some((c) => c.key === 'POST /v1/staff/content-flags/0a3c2b8e-1a2b-4c3d-8e9f-0123456789ab/resolve')).toBe(true);
  });

  it('a role without clinic.manage never asks for the flags', async () => {
    scriptApi();
    renderRouter(APP_DIR, { initialUrl: '/staff/settings/rules' });
    expect(await screen.findByText('Booking mode')).toBeTruthy();
    expect(screen.queryByText('Clinic details to check')).toBeNull();
    expect(calls.some((c) => c.key.includes('content-flags'))).toBe(false);
  });
});

describe('push and reports (STF-35/37)', () => {
  it('push can’t be scheduled when nobody opted in', async () => {
    scriptApi({ 'GET /v1/staff/push': () => ({ status: 200, body: { audience: 0, messages: [] } }) });
    renderRouter(APP_DIR, { initialUrl: '/staff/push' });
    expect(await screen.findByText('No one to send to')).toBeTruthy();
    fireEvent.changeText(screen.getByLabelText('Text'), 'Winter glow is back.');
    expect(screen.getByRole('button', { name: 'Schedule' })).toBeDisabled();
  });

  it('reports say which metrics aren’t available instead of showing a number (NG-ST-24 g)', async () => {
    const reports: Reports = {
      period: 'this_month',
      from: '2026-09-06T17:00:00.000Z',
      bookingsStarted: { value: 12, unavailable: null },
      bookingsCompleted: { value: null, unavailable: 'Bookings are made in Fresha and there is no read-back yet.' },
      tiles: [
        { key: 'bookingsStarted', value: 12, previous: 10, bars: [1, 2, 3, 4, 5, 12], unavailable: null },
        { key: 'bookingsCompleted', value: null, previous: null, bars: [], unavailable: 'Bookings are made in Fresha and there is no read-back yet.' },
        { key: 'giftCards', value: 2, previous: 2, bars: [0, 0, 1, 0, 2, 2], unavailable: null },
        { key: 'packages', value: 1, previous: 0, bars: [0, 0, 0, 0, 0, 1], unavailable: null },
      ],
      giftCards: { count: 2, cents: 25000 },
      packages: { count: 1, cents: 120000 },
      refundsCents: 0,
      promoCodes: [{ code: 'GLOW25', uses: 3 }],
      campaigns: [{ id: 'cmp_1', title: 'Halloween glow', views: { value: null, unavailable: 'x' }, taps: { value: null, unavailable: 'x' }, bookings: { value: null, unavailable: 'x' }, promo: { code: 'HALLO26', uses: 38 } }],
    };
    scriptApi({ 'GET /v1/staff/reports?period=this_month': () => ({ status: 200, body: reports }) });
    renderRouter(APP_DIR, { initialUrl: '/staff/reports' });
    expect(await screen.findByText('Bookings are made in Fresha and there is no read-back yet.')).toBeTruthy();
    expect(screen.getByText('12')).toBeTruthy();
    expect(screen.getByText(/\+20%/)).toBeTruthy();
    // R5-STF-15: no extra Gift cards / Packages / Refunds group (STF-37 has only the tiles and Campaign results).
    expect(screen.queryByText('2 · $250')).toBeNull();
    expect(screen.getByText('Campaign results')).toBeTruthy();
    expect(screen.getByText('HALLO26 × 38')).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Last month' })).toBeTruthy();
  });

  it('reports show the empty sentence when nothing happened yet (N-SEL-16)', async () => {
    const zero = { value: 0, previous: 0, bars: [0, 0, 0, 0, 0, 0], unavailable: null };
    const reports: Reports = {
      period: 'this_month',
      from: '2026-10-01T07:00:00.000Z',
      bookingsStarted: { value: 0, unavailable: null },
      bookingsCompleted: { value: 0, unavailable: null },
      tiles: [
        { key: 'bookingsStarted', ...zero },
        { key: 'bookingsCompleted', ...zero },
        { key: 'giftCards', ...zero },
        { key: 'packages', ...zero },
      ],
      giftCards: { count: 0, cents: 0 },
      packages: { count: 0, cents: 0 },
      refundsCents: 0,
      promoCodes: [],
      campaigns: [],
    };
    scriptApi({ 'GET /v1/staff/reports?period=this_month': () => ({ status: 200, body: reports }) });
    renderRouter(APP_DIR, { initialUrl: '/staff/reports' });
    expect(await screen.findByText('No bookings yet this month. Numbers show here once clients start booking through the app.')).toBeTruthy();
    expect(screen.queryByText('Campaign results')).toBeNull();
  });
});
