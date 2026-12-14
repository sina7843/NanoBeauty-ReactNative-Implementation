import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { join } from 'node:path';
import { sectionsToText, textToSections } from '../app/staff/policies/[id]';

// NANO-17 phase 4: R5-DEV-2 (STF-06 Discount, picked eligible treatments, Placement), R5-STF-9 (no search on STF-05 /
// STF-10 / STF-33), R5-STF-12 (STF-10 order and FAQ group), R5-STF-14 (STF-33 one editor, history on its own screen).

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

const OWNER = ['content.draft', 'content.publish', 'selling.draft', 'selling.publish', 'policies.draft', 'policies.publish'];
type Reply = { status: number; body?: unknown };
let calls: { key: string; body: Record<string, unknown> }[];
const envelope = (code: string) => ({ error: { code, message: code, requestId: 'r' } });

function scriptApi(extra: Record<string, (body: Record<string, unknown>) => Reply> = {}) {
  calls = [];
  const routes: Record<string, (body: Record<string, unknown>) => Reply> = {
    'GET /v1/me': () => ({
      status: 200,
      body: { customer: { id: 'c1', phone: '+17785550111', firstName: 'Naz', lastName: 'Staff', email: null }, consents: [], roles: ['Owner'], permissions: OWNER, next: 'done', sessionExpiresAt: '2099-01-01T00:00:00.000Z' },
    }),
    'GET /v1/content/home': () => ({ status: 404, body: envelope('not_found') }),
    'GET /v1/staff/summary': () => ({ status: 200, body: { myWaiting: 0, waitingApprovals: 0, secondApprover: false } }),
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
  await AsyncStorage.clear();
  await SecureStore.setItemAsync(
    'nano.session.v2',
    JSON.stringify({ accessToken: 'acc', refreshToken: 'ref', accessExpiresAt: '2099-01-01T00:00:00.000Z', sessionExpiresAt: '2099-01-01T00:00:00.000Z' }),
  );
});

const entity = (type: string, id: string, draft: Record<string, unknown>, over: Record<string, unknown> = {}) => ({
  id,
  type,
  state: 'draft',
  version: 3,
  draft,
  live: null,
  highRiskChanges: [],
  missing: [],
  missingFields: [],
  phase: null,
  waitingApproval: null,
  updatedAt: null,
  deletable: false,
  facts: [],
  sample: false,
  ...over,
});
const row = (id: string, name: string, state: string) => ({ id, name, subtitle: null, state, phase: null, hasDraft: false, deletable: false, archivedAt: null, version: 1 });

const service = (id: string, name: string, price: Record<string, unknown>) => ({
  id,
  categoryId: 'facials',
  name,
  aliases: [],
  concerns: [],
  description: null,
  price,
  durationLabel: null,
  durationMin: null,
  perArea: false,
  areas: null,
  photo: null,
  status: 'live',
  professionals: [],
  faq: [],
  care: [],
  suitabilityArticle: null,
  sample: false,
});
const CATALOG = {
  categories: [{ id: 'facials', name: 'Facials', photo: null }],
  concerns: [],
  professionals: [],
  services: [service('svc_oxy', 'OxyGeneo facial', { kind: 'fixed', amount: 180 }), service('svc_sqt', 'SQT', { kind: 'fixed', amount: 150 }), service('svc_laser', 'Laser hair removal', { kind: 'from', amount: 50 })],
};
const campaign = (over: Record<string, unknown> = {}) => ({
  placement: { home: true, push: false },
  template: 'halloween',
  eyebrow: 'Limited time',
  title: 'Halloween glow',
  summary: '20% off facials',
  body: null,
  photo: null,
  startsAt: '2026-10-20T16:00:00.000Z',
  endsAt: '2026-11-02T06:59:00.000Z',
  audience: 'all',
  discount: { type: 'percent', value: 20 },
  eligible: [{ title: 'OxyGeneo facial', was: 180, now: 144, serviceId: 'svc_oxy' }],
  terms: ['One per person'],
  cta: { label: 'See treatments', href: '/treatments' },
  fallback: { label: 'See treatments', href: '/treatments' },
  ...over,
});

describe('R5-DEV-2 STF-06 campaign editor', () => {
  it('Discount summary with the linked code, eligible items picked from fixed-price treatments with was / now, then Audience, Dates and Placement', async () => {
    const saved = entity('campaign', 'cmp_glow', campaign(), { linkedCodes: ['HALLO26'] });
    scriptApi({
      'GET /v1/staff/campaigns/cmp_glow': () => ({ status: 200, body: saved }),
      'GET /v1/catalog': () => ({ status: 200, body: CATALOG }),
      'PUT /v1/staff/campaigns/cmp_glow/draft': (b) => ({ status: 200, body: { ...saved, version: 4, draft: (b as { draft: object }).draft } }),
    });
    renderRouter(APP_DIR, { initialUrl: '/staff/campaigns/cmp_glow' });
    expect(await screen.findByRole('button', { name: 'Discount, 20% off · link code HALLO26' })).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'Eligible items, Facials: OxyGeneo facial' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Audience, Everyone' })).toBeTruthy();
    // Phones: Placement is its own section after Dates, not inside Audience.
    expect(screen.getByRole('button', { name: 'Placement' })).toBeTruthy();
    expect(screen.getByText('Show on Home')).toBeTruthy();
    expect(screen.queryByText(/was \$, now \$/)).toBeNull();

    fireEvent.press(screen.getByRole('button', { name: /^Eligible items/ }));
    // A "from" price can't honestly take a discount, so it isn't offered.
    expect(screen.queryByRole('togglebutton', { name: 'Laser hair removal' })).toBeNull();
    expect(screen.getByText('Was $180 · now $144')).toBeTruthy();
    fireEvent.press(screen.getByRole('togglebutton', { name: 'SQT' }));
    expect(await screen.findByText('Was $150 · now $120')).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: /^Discount/ }));
    expect(screen.getByLabelText('Promo code').props.value).toBe('HALLO26');
    fireEvent.changeText(screen.getByLabelText('Value'), '25');
    expect(await screen.findByText('Was $180 · now $135')).toBeTruthy();
    expect(screen.getByText('Was $150 · now $112.50')).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() => expect(calls.find((c) => c.key === 'PUT /v1/staff/campaigns/cmp_glow/draft')).toBeTruthy());
    const draft = calls.find((c) => c.key === 'PUT /v1/staff/campaigns/cmp_glow/draft')!.body.draft as Record<string, unknown>;
    expect(draft.discount).toEqual({ type: 'percent', value: 25 });
    expect(draft.eligible).toEqual([
      { title: 'OxyGeneo facial', was: 180, now: 135, serviceId: 'svc_oxy' },
      { title: 'SQT', was: 150, now: 112.5, serviceId: 'svc_sqt' },
    ]);
  });

  it('no eligible items: the section reads None picked with the board’s Required error', async () => {
    scriptApi({
      'GET /v1/staff/campaigns/cmp_glow': () => ({ status: 200, body: entity('campaign', 'cmp_glow', campaign({ eligible: [] }), { missing: ['Pick eligible treatments'], missingFields: ['eligible'] }) }),
      'GET /v1/catalog': () => ({ status: 200, body: CATALOG }),
    });
    renderRouter(APP_DIR, { initialUrl: '/staff/campaigns/cmp_glow' });
    expect(await screen.findByRole('button', { name: 'Eligible items, None picked, Required' })).toBeTruthy();
  });
});

describe('R5-STF-9 lists without the search field the boards don’t have', () => {
  it.each([
    ['/staff/campaigns', 'GET /v1/staff/campaigns?filter=all', 'Halloween glow'],
    ['/staff/policies', 'GET /v1/staff/policies?filter=all', 'Booking policy'],
    ['/staff/support-content', 'GET /v1/staff/articles?filter=all', 'How do deposits work?'],
  ])('%s', async (url, key, name) => {
    scriptApi({ [key]: () => ({ status: 200, body: [row('x1', name, 'live')] }) });
    renderRouter(APP_DIR, { initialUrl: url });
    expect(await screen.findByText(name)).toBeTruthy();
    expect(screen.queryByPlaceholderText(/^Search/)).toBeNull();
    expect(screen.queryByRole('togglebutton', { name: 'Archived' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Archived' })).toBeNull();
  });
});

describe('R5-STF-12 STF-10 order', () => {
  it('Contact details, FAQ (n) with Live / Draft values, the hours warning, then New question', async () => {
    scriptApi({ 'GET /v1/staff/articles?filter=all': () => ({ status: 200, body: [row('deposits', 'How do deposits work?', 'live'), row('parking', 'Where do I park?', 'draft')] }) });
    renderRouter(APP_DIR, { initialUrl: '/staff/support-content' });
    expect(await screen.findByText('FAQ (2)')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'How do deposits work?, Live' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Where do I park?, Draft' })).toBeTruthy();
    const tree = JSON.stringify(screen.toJSON());
    const at = (s: string) => tree.indexOf(s);
    expect(at('Contact details')).toBeGreaterThan(-1);
    expect(at('Contact details')).toBeLessThan(at('FAQ (2)'));
    expect(at('Where do I park?')).toBeLessThan(at('Clinic hours are missing'));
    expect(at('Clinic hours are missing')).toBeLessThan(at('New question'));
  });
});

describe('R5-STF-14 STF-33 policy editor', () => {
  it('sections ↔ one text: headings and words round-trip', () => {
    const sections = [
      { heading: '', body: 'Cancel 24 hours before.' },
      { heading: 'Deposits', body: 'A $50 deposit.\n\nIt comes off the bill.' },
      { heading: 'Missed visits', body: 'The deposit is kept.' },
    ];
    expect(textToSections(sectionsToText(sections))).toEqual(sections);
    expect(textToSections('Just text\n')).toEqual([{ heading: '', body: 'Just text' }]);
    expect(textToSections('')).toEqual([{ heading: '', body: '' }]);
  });

  it('one editor "{Policy} (v3 draft)", What changed, no Name / section fields; the history is its own screen', async () => {
    const draft = { title: 'Booking policy', sections: [{ heading: '', body: 'Cancel 24 hours before.' }, { heading: 'Deposits', body: 'A $50 deposit.' }], changeNote: '' };
    const history = [
      { actor: 'Naz', action: 'published Booking policy v2', at: '2026-09-12T18:00:00.000Z', note: 'Clinic text' },
      { actor: 'Naz', action: 'published Booking policy v1', at: '2026-01-03T18:00:00.000Z', note: 'First version' },
    ];
    const saved = entity('policy', 'booking', draft, { history, sample: true });
    scriptApi({
      'GET /v1/staff/policies/booking': () => ({ status: 200, body: saved }),
      'PUT /v1/staff/policies/booking/draft': (b) => ({ status: 200, body: { ...saved, version: 4, draft: (b as { draft: object }).draft } }),
    });
    const r = renderRouter(APP_DIR, { initialUrl: '/staff/policies/booking' });
    const editor = await screen.findByLabelText('Booking policy (v3 draft)');
    expect(editor.props.value).toBe('Cancel 24 hours before.\n\n# Deposits\nA $50 deposit.');
    expect(screen.getByText('Sample text')).toBeTruthy();
    expect(screen.getByLabelText('What changed (for the history)')).toBeTruthy();
    expect(screen.queryByLabelText('Name')).toBeNull();
    expect(screen.queryByText('Add section')).toBeNull();
    expect(screen.queryByText('Section heading')).toBeNull();
    // The history isn't folded into the editor.
    expect(screen.queryByText(/Clinic text/)).toBeNull();

    fireEvent.changeText(editor, 'Cancel 48 hours before.\n\n# Deposits\nA $50 deposit.\n\n');
    // Typed blank lines stay while typing (the text isn't rebuilt from the sections on every key).
    expect(screen.getByLabelText('Booking policy (v3 draft)').props.value).toBe('Cancel 48 hours before.\n\n# Deposits\nA $50 deposit.\n\n');
    fireEvent.changeText(screen.getByLabelText('What changed (for the history)'), 'Longer notice');
    fireEvent.press(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() => expect(calls.find((c) => c.key === 'PUT /v1/staff/policies/booking/draft')).toBeTruthy());
    expect((calls.find((c) => c.key === 'PUT /v1/staff/policies/booking/draft')!.body.draft as typeof draft).sections).toEqual([
      { heading: '', body: 'Cancel 48 hours before.' },
      { heading: 'Deposits', body: 'A $50 deposit.' },
    ]);

    fireEvent.press(await screen.findByRole('button', { name: 'Version history' }));
    await waitFor(() => expect(r.getPathname()).toBe('/staff/policies/booking/history'));
    expect(await screen.findByText('Booking policy history')).toBeTruthy();
    expect(screen.getByText('Reason: “Clinic text”')).toBeTruthy();
  });
});
