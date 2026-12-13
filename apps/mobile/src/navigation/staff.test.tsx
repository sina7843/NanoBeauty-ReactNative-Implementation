import type { CategoryRow, ImportReview, StaffService, StaffServiceRow } from '@nano/contracts';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';
import { Dimensions } from 'react-native';
import { join } from 'node:path';

jest.mock('expo-application', () => ({ nativeApplicationVersion: '1.0.0', applicationId: 'com.nanobeauty.app.dev' }));
jest.mock('../config/env', () => ({ getEnv: () => ({ appVariant: 'development', apiUrl: 'http://api.test' }) }));
jest.mock('expo-document-picker', () => ({
  getDocumentAsync: jest.fn(async () => ({ canceled: false, assets: [{ uri: 'file:///cache/fresha.csv', name: 'fresha-services-sep.csv' }] })),
}));
jest.mock('../settings/useSettings', () => ({
  useSettings: () => ({
    data: { data: { settings: { bookingMode: 'handoff', clinicHours: null, ratingLine: { on: false, source: 'Fresha' }, sample: true }, features: { legacyMembership: false }, clinic: { timezone: 'America/Vancouver', phone: null, address: '555 6th St' } } },
    isPending: false,
    isError: false,
    refetch: jest.fn(),
  }),
}));

const APP_DIR = join(__dirname, '../app');
jest.setTimeout(60_000);

const OWNER_PERMS = ['content.draft', 'content.publish', 'team.manage', 'audit.view', 'today.view', 'value.redeem'];
const EDITOR_PERMS = ['content.draft'];
let me: { roles: string[]; permissions: string[] };
type Reply = { status: number; body?: unknown };
let routes: Record<string, (body: Record<string, unknown>) => Reply>;
let calls: { key: string; body: Record<string, unknown> }[];
const envelope = (code: string, extra: object = {}) => ({ error: { code, message: code, requestId: 'r', ...extra } });

const draft = {
  name: '12D HIFU',
  categoryId: 'skin-tightening',
  aliases: ['hifu'],
  concerns: [],
  description: 'Lifting.',
  price: { kind: 'from' as const, amount: 250 },
  durationLabel: '60 to 90 min',
  durationMin: 60,
  photo: null,
  professionals: [],
  faq: [{ q: 'Does it hurt?', a: 'Warmth and short tingles.' }],
  care: [],
  visibility: 'live' as const,
};
const service = (over: Partial<StaffService> = {}): StaffService => ({
  id: 'svc_hifu',
  state: 'live',
  version: 3,
  draft,
  live: draft,
  highRiskChanges: [],
  missing: [],
  waitingApproval: null,
  updatedAt: '2026-10-06T17:00:00.000Z',
  deletable: false,
  ...over,
});
const row: StaffServiceRow = { id: 'svc_hifu', name: '12D HIFU', categoryName: 'Skin tightening', state: 'live', hasDraft: false, price: draft.price, archivedAt: null, deletable: false, version: 3 };
const cats: CategoryRow[] = [
  { id: 'skin-tightening', name: 'Skin tightening', treatments: 1, archived: false, deletable: false, version: 1 },
  { id: 'laser', name: 'Laser', treatments: 1, archived: false, deletable: false, version: 2 },
];

function scriptApi(extra: Record<string, (body: Record<string, unknown>) => Reply> = {}) {
  calls = [];
  routes = {
    'GET /v1/me': () => ({
      status: 200,
      body: { customer: { id: 'c1', phone: '+17785550111', firstName: 'Naz', lastName: 'Staff', email: null }, consents: [], roles: me.roles, permissions: me.permissions, next: 'done', sessionExpiresAt: '2099-01-01T00:00:00.000Z' },
    }),
    'GET /v1/content/home': () => ({ status: 404, body: envelope('not_found') }),
    'GET /v1/staff/summary': () => ({ status: 200, body: { myWaiting: 2, waitingApprovals: 1, secondApprover: false } }),
    'GET /v1/staff/categories': () => ({ status: 200, body: cats }),
    'GET /v1/staff/media': () => ({ status: 200, body: [] }),
    'GET /v1/staff/services/svc_hifu': () => ({ status: 200, body: service() }),
    'GET /v1/staff/services?filter=all': () => ({ status: 200, body: [row] }),
    ...extra,
  };
  global.fetch = jest.fn(async (url: string, init: { method?: string; body?: string } = {}) => {
    if (url.startsWith('file://')) {
      return new Response('Service name,Category,Price\nFiller,Injectables,$450\nHydraFacial,Facials,$199\nHydraFacial,Facials,$209');
    }
    const key = `${init.method ?? 'GET'} ${url.replace('http://api.test', '')}`;
    const body = init.body ? JSON.parse(init.body) : {};
    calls.push({ key, body });
    const r = routes[key]?.(body) ?? { status: 404, body: envelope('not_found') };
    return new Response(r.body === undefined ? null : JSON.stringify(r.body), { status: r.status, headers: { 'content-type': 'application/json' } });
  }) as unknown as typeof fetch;
}

beforeEach(async () => {
  me = { roles: ['Owner'], permissions: OWNER_PERMS };
  await AsyncStorage.clear();
  await SecureStore.setItemAsync(
    'nano.session.v2',
    JSON.stringify({ accessToken: 'acc', refreshToken: 'ref', accessExpiresAt: '2099-01-01T00:00:00.000Z', sessionExpiresAt: '2099-01-01T00:00:00.000Z' }),
  );
});

describe('staff access (D34, STF-01, STF-14)', () => {
  it('a customer never reaches the workspace and has no Staff row', async () => {
    me = { roles: [], permissions: [] };
    scriptApi({ 'GET /v1/me/preferences': () => ({ status: 200, body: { bookingMessages: true, reminders: true, aftercare: true, marketing: false } }), 'GET /v1/me/inbox': () => ({ status: 200, body: { items: [], unread: 0 } }) });
    const router = renderRouter(APP_DIR, { initialUrl: '/staff/services' });
    await waitFor(() => expect(router.getPathname()).toBe('/home'));
    expect(calls.some((c) => c.key.startsWith('GET /v1/staff'))).toBe(false);
  });

  it('the Account screen shows Staff workspace only for staff', async () => {
    scriptApi({ 'GET /v1/me/preferences': () => ({ status: 200, body: { bookingMessages: true, reminders: true, aftercare: true, marketing: false } }), 'GET /v1/me/inbox': () => ({ status: 200, body: { items: [], unread: 0 } }) });
    renderRouter(APP_DIR, { initialUrl: '/account' });
    expect(await screen.findByText('Staff workspace')).toBeTruthy();
    // N-ACC-18: the row's value is "Staff" (ACC-01), not the role names.
    expect(screen.getByText('Staff')).toBeTruthy();
  });

  it('R4-STF-4 / D-QA-33: an Editor sees the STF-04 actions and submits a rename for approval', async () => {
    me = { roles: ['Editor'], permissions: EDITOR_PERMS };
    scriptApi({ 'PUT /v1/staff/categories/skin-tightening': () => ({ status: 200, body: { ...cats[0], draftName: 'Lifting', state: 'review' } }) });
    renderRouter(APP_DIR, { initialUrl: '/staff/taxonomy' });
    expect(await screen.findByRole('button', { name: 'More actions for Skin tightening' })).toBeTruthy();
    expect(screen.queryByText(/can’t do this yet/)).toBeNull();
    expect(screen.getByRole('button', { name: 'New category' })).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'More actions for Skin tightening' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Rename' }));
    fireEvent.changeText(await screen.findByLabelText('Rename “Skin tightening”'), 'Lifting');
    fireEvent.press(screen.getByRole('button', { name: 'Submit' }));
    expect(await screen.findByText('Sent to the Owner for approval.')).toBeTruthy();
    expect(calls.find((c) => c.key === 'PUT /v1/staff/categories/skin-tightening')?.body).toMatchObject({ name: 'Lifting' });
  });

  it('R4-STF-14: the FAQ tile opens Services in pick mode; a treatment opens its FAQ', async () => {
    me = { roles: ['Editor'], permissions: EDITOR_PERMS };
    scriptApi({ 'GET /v1/staff/services/svc_hifu/faq': () => ({ status: 200, body: { version: 1, items: [] } }) });
    const r = renderRouter(APP_DIR, { initialUrl: '/staff' });
    fireEvent.press(await screen.findByText('FAQ'));
    expect(await screen.findByText('Pick a treatment to edit its FAQ.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Import list' })).toBeNull();
    fireEvent.press(await screen.findByText('12D HIFU'));
    await waitFor(() => expect(r.getPathname()).toBe('/staff/services/svc_hifu/faq'));
  });

  it('an Editor sees Content only; the Owner also sees approvals, team and audit', async () => {
    me = { roles: ['Editor'], permissions: EDITOR_PERMS };
    scriptApi();
    renderRouter(APP_DIR, { initialUrl: '/staff' });
    expect(await screen.findByText('Services')).toBeTruthy();
    expect(screen.getByText('Signed in as Editor')).toBeTruthy();
    expect(await screen.findByText('2 of your drafts are waiting for the Owner.')).toBeTruthy();
    expect(screen.queryByText('Team')).toBeNull();
    expect(screen.queryByText('Audit log')).toBeNull();
    expect(screen.queryByText('Approvals')).toBeNull();
  });

  it('R5-STF-2: STF-01 role grids (Owner People has Customers, no Front desk; Front desk; Editor)', async () => {
    const DESK = ['today.view', 'requests.manage', 'value.redeem', 'value.lookup', 'customers.view'];
    // Owner: Customers under People, no "Front desk" heading; Redeem and Value lookup stay (owner answer 29 Oct).
    me = { roles: ['Owner'], permissions: [...OWNER_PERMS, 'value.lookup', 'customers.view', 'professionals.draft'] };
    scriptApi();
    let view = renderRouter(APP_DIR, { initialUrl: '/staff' });
    expect(await screen.findByText('People')).toBeTruthy();
    expect(screen.queryByText('Front desk')).toBeNull();
    expect(screen.getAllByRole('button', { name: 'Customers' })).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Redeem' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Value lookup' })).toBeTruthy();
    view.unmount();
    // Front desk only: Today + Front desk.
    me = { roles: ['Front desk'], permissions: DESK };
    scriptApi();
    view = renderRouter(APP_DIR, { initialUrl: '/staff' });
    expect(await screen.findByText('Front desk')).toBeTruthy();
    expect(screen.getByText('Today')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Customers' })).toBeTruthy();
    for (const other of ['People', 'Content', 'Selling', 'Settings and reports']) expect(screen.queryByText(other)).toBeNull();
    view.unmount();
    // Editor: no Today section.
    me = { roles: ['Editor'], permissions: EDITOR_PERMS };
    scriptApi();
    renderRouter(APP_DIR, { initialUrl: '/staff' });
    expect(await screen.findByText('Content')).toBeTruthy();
    expect(screen.queryByText('Today')).toBeNull();
    expect(screen.queryByText('Front desk')).toBeNull();
  });

  it('a 403 from the server opens STF-14', async () => {
    scriptApi({ 'GET /v1/staff/team': () => ({ status: 403, body: envelope('forbidden', { missingPermission: 'team.manage' }) }) });
    const router = renderRouter(APP_DIR, { initialUrl: '/staff/team' });
    await waitFor(() => expect(router.getPathname()).toBe('/staff/denied'));
    expect(await screen.findByText('You can’t do this yet')).toBeTruthy();
  });
});

describe('service editing (STF-03, STF-09, D35)', () => {
  it('saves with the version it was based on; a stale save shows the conflict state and overwrites nothing', async () => {
    me = { roles: ['Editor'], permissions: EDITOR_PERMS };
    const changedAt = new Date(Date.now() - 2 * 60_000).toISOString();
    scriptApi({
      'PUT /v1/staff/services/svc_hifu/draft': () => ({ status: 409, body: envelope('conflict', { message: 'Someone else changed this. Load the latest version to continue.', changedBy: 'Naz', changedAt }) }),
    });
    renderRouter(APP_DIR, { initialUrl: '/staff/services/svc_hifu' });
    fireEvent.changeText(await screen.findByLabelText('Price (CAD)'), '320');
    expect(screen.queryByRole('button', { name: 'Publish' })).toBeNull(); // an Editor never sees Publish
    fireEvent.press(screen.getByRole('button', { name: 'Save draft' }));
    // NG-DS-18 EditConflict: who and when from the 409; review theirs, or copy mine first.
    expect(await screen.findByText('Naz saved this 2 min ago')).toBeTruthy();
    expect(calls.find((c) => c.key === 'PUT /v1/staff/services/svc_hifu/draft')!.body).toMatchObject({ version: 3, draft: { price: { kind: 'from', amount: 320 } } });
    expect(screen.getByRole('button', { name: 'Review their changes' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Copy my edits' })).toBeTruthy();
  });

  it('N-DS-5 / R4-DS-2: on a 1024 tablet the header sits in the aside card with the ServiceCard preview', async () => {
    const dims = jest.spyOn(Dimensions, 'get').mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    me = { roles: ['Owner'], permissions: OWNER_PERMS };
    scriptApi();
    renderRouter(APP_DIR, { initialUrl: '/staff/services/svc_hifu' });
    expect(await screen.findByText('Preview of how the card looks in Treatments.')).toBeTruthy();
    // The eye is the 48 outline IconButton, labelled; no "Preview as a customer" overline text.
    expect(screen.getByLabelText('Preview as a customer')).toBeTruthy();
    expect(screen.queryByText('Preview as a customer')).toBeNull();
    expect(screen.getAllByText('12D HIFU').length).toBeGreaterThan(0);
    dims.mockRestore();
  });

  it('R4-STF-3: the STF-03 eye opens the draft preview, not the live page', async () => {
    me = { roles: ['Owner'], permissions: OWNER_PERMS };
    scriptApi();
    const r = renderRouter(APP_DIR, { initialUrl: '/staff/services/svc_hifu' });
    fireEvent.changeText(await screen.findByLabelText('Name'), 'HIFU test');
    fireEvent.press(screen.getAllByLabelText('Preview as a customer')[0]!);
    await waitFor(() => expect(r.getPathname()).toBe('/staff/services/svc_hifu/preview'));
    expect((await screen.findAllByText('HIFU test')).length).toBeGreaterThan(0);
    // R4-STF-6: the STF-07 frame — no back link, "Back to editing" in the footer.
    expect(within(screen.getByTestId('staff-footer')).getByRole('button', { name: 'Back to editing' })).toBeTruthy();
    expect(screen.queryByText(/^‹ /)).toBeNull();
  });

  it('a failed save keeps the edits on the phone and says nothing was published', async () => {
    scriptApi({ 'PUT /v1/staff/services/svc_hifu/draft': () => ({ status: 500, body: envelope('internal_error') }) });
    renderRouter(APP_DIR, { initialUrl: '/staff/services/svc_hifu' });
    fireEvent.changeText(await screen.findByLabelText('Name'), '12D HIFU Lift');
    fireEvent.press(screen.getByRole('button', { name: 'Save draft' }));
    expect(await screen.findByText('Couldn’t save the draft')).toBeTruthy();
    expect(JSON.parse((await AsyncStorage.getItem('nano.staff.unsaved.service.svc_hifu'))!).draft.name).toBe('12D HIFU Lift');
  });

  it('the Owner publishes after a confirm step', async () => {
    scriptApi({
      'PUT /v1/staff/services/svc_hifu/draft': (b) => ({ status: 200, body: service({ version: 4, draft: b.draft as typeof draft, highRiskChanges: ['price'] }) }),
      'POST /v1/staff/services/svc_hifu/publish': () => ({ status: 200, body: { outcome: 'published', service: service({ version: 5 }) } }),
    });
    renderRouter(APP_DIR, { initialUrl: '/staff/services/svc_hifu' });
    fireEvent.changeText(await screen.findByLabelText('Price (CAD)'), '320');
    fireEvent.press(screen.getByRole('button', { name: 'Publish' }));
    expect(await screen.findByText('Publish 12D HIFU?')).toBeTruthy();
    expect(calls.some((c) => c.key.endsWith('/publish'))).toBe(false); // nothing until confirmed
    const confirm = screen.getAllByRole('button', { name: 'Publish' });
    fireEvent.press(confirm[confirm.length - 1]!);
    await waitFor(() => expect(calls.find((c) => c.key === 'POST /v1/staff/services/svc_hifu/publish')?.body).toEqual({ version: 4 }));
  });
});

describe('NANO-17 STF-03 clinic content fields and STF-48 Results', () => {
  it('STF-03: Quick facts, What to expect and "How customers book" (In Fresha / Call or text) save with the draft', async () => {
    scriptApi({ 'PUT /v1/staff/services/svc_hifu/draft': (b) => ({ status: 200, body: service({ version: 4, draft: b.draft as typeof draft }) }) });
    renderRouter(APP_DIR, { initialUrl: '/staff/services/svc_hifu' });
    fireEvent.press(await screen.findByText('Quick facts'));
    fireEvent.changeText(await screen.findByLabelText('Session time'), '15 to 45 min');
    fireEvent.press(screen.getByText('What to expect'));
    fireEvent.press(await screen.findByRole('button', { name: 'Add a step' }));
    fireEvent.changeText(await screen.findByLabelText('Step 1'), 'Consultation');
    fireEvent.changeText(screen.getByLabelText('What happens'), 'We assess your skin.');
    fireEvent.press(screen.getByText('How customers book'));
    fireEvent.press(await screen.findByText('Call or text'));
    fireEvent.press(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() =>
      expect(calls.find((c) => c.key === 'PUT /v1/staff/services/svc_hifu/draft')?.body).toMatchObject({
        version: 3,
        draft: { facts: { duration: '15 to 45 min' }, steps: [{ title: 'Consultation', text: 'We assess your skin.' }], bookVia: 'contact' },
      }),
    );
  });

  const pairRow = (id: string, on: boolean) => ({
    id,
    serviceId: 'svc_hifu',
    serviceName: '12D HIFU',
    caption: id === 'ba-hifu-jaw' ? 'Jawline' : 'Neck',
    before: { photo: `media:${id}-b`, alt: 'before' },
    after: { photo: `media:${id}-a`, alt: 'after' },
    consentConfirmed: on,
    confirmedAt: on ? '2026-12-14T18:00:00.000Z' : null,
  });

  it('STF-48 Owner: every pair is shown with its switch; turning one off sends consent false and reads "Hidden in the app"', async () => {
    let on = true;
    scriptApi({
      'GET /v1/staff/results': () => ({ status: 200, body: [pairRow('ba-hifu-jaw', on), pairRow('ba-hifu-neck', true)] }),
      'PUT /v1/staff/results/ba-hifu-jaw/consent': (b) => ((on = b.consent as boolean), { status: 200, body: pairRow('ba-hifu-jaw', on) }),
    });
    renderRouter(APP_DIR, { initialUrl: '/staff/results' });
    expect(await screen.findByText('The clinic confirmed written consent for every pair on 13 Dec 2026. Turn one off to hide it in the app.')).toBeTruthy();
    expect(await screen.findByText('12D HIFU · Jawline')).toBeTruthy();
    expect(screen.getAllByText('Shown in the app')).toHaveLength(2);
    fireEvent.press(screen.getAllByRole('switch', { name: 'Written consent confirmed' })[0]!);
    await waitFor(() => expect(calls.find((c) => c.key === 'PUT /v1/staff/results/ba-hifu-jaw/consent')?.body).toEqual({ consent: false }));
    expect(await screen.findByText('Hidden in the app')).toBeTruthy();
  });

  it('STF-48 Editor: the info line, switches read-only, nothing sent', async () => {
    me = { roles: ['Editor'], permissions: EDITOR_PERMS };
    scriptApi({ 'GET /v1/staff/results': () => ({ status: 200, body: [pairRow('ba-hifu-jaw', true)] }) });
    renderRouter(APP_DIR, { initialUrl: '/staff/results' });
    expect(await screen.findByText('Only the Owner can show or hide a pair.')).toBeTruthy();
    expect(await screen.findByText('12D HIFU · Jawline')).toBeTruthy();
    const sw = screen.getByRole('switch', { name: 'Written consent confirmed' });
    expect(sw).toBeDisabled();
    fireEvent.press(sw);
    expect(calls.some((c) => c.key.startsWith('PUT /v1/staff/results'))).toBe(false);
  });
});

describe('lists and archive rules (STF-02, STF-04, STF-39)', () => {
  it('archive asks first (STF-39) and sends the row version', async () => {
    scriptApi({ 'POST /v1/staff/services/svc_hifu/archive': () => ({ status: 200, body: service({ state: 'archived', version: 4 }) }) });
    renderRouter(APP_DIR, { initialUrl: '/staff/services' });
    // N-STF-3: row actions live in the "More actions" sheet.
    fireEvent.press(await screen.findByRole('button', { name: 'More actions for 12D HIFU' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Archive' }));
    expect(await screen.findByText('Archive 12D HIFU?')).toBeTruthy();
    // NG-ST-24 h: the dialog says what archiving affects.
    expect(screen.getByText('Old links show “no longer offered”')).toBeTruthy();
    const archive = screen.getAllByRole('button', { name: 'Archive' });
    fireEvent.press(archive[archive.length - 1]!);
    await waitFor(() => expect(calls.find((c) => c.key === 'POST /v1/staff/services/svc_hifu/archive')?.body).toEqual({ version: 3 }));
  });

  it('a category with treatments shows the blocked state with a way to move them', async () => {
    scriptApi();
    renderRouter(APP_DIR, { initialUrl: '/staff/taxonomy' });
    fireEvent.press(await screen.findByRole('button', { name: 'More actions for Skin tightening' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Move its treatments' }));
    expect(await screen.findByText('“Skin tightening” isn’t empty')).toBeTruthy();
    // N-STF-8: each treatment moves through the "Move … to…" sheet, the current category marked.
    fireEvent.press(screen.getByText('12D HIFU'));
    expect(await screen.findByText('Move 12D HIFU to…')).toBeTruthy();
    expect(screen.getByText('Current')).toBeTruthy();
  });
});

describe('import (STF-41/42)', () => {
  it('file → columns → review → resolve duplicates → publish', async () => {
    const reviewBase: ImportReview = {
      import: { id: '9b5c3e1a-4d2f-4a6b-9c8d-7e6f5a4b3c2d', filename: 'fresha-services-sep.csv', header: ['Service name', 'Category', 'Price'], rowCount: 3, mapping: { name: 'Service name', category: 'Category', price: 'Price', duration: null, description: null }, missingRequired: [], status: 'draft' },
      rows: [
        { index: 0, name: 'Filler', category: 'Injectables', kind: 'new', detail: null, matchId: null, decision: null },
        { index: 1, name: 'HydraFacial', category: 'Facials', kind: 'new', detail: null, matchId: null, decision: null },
        { index: 2, name: 'HydraFacial', category: 'Facials', kind: 'duplicate', detail: 'Listed twice in the file (row 3)', matchId: null, decision: null },
      ],
      counts: { new: 2, changed: 0, duplicate: 1, unresolved: 1, invalid: 0, conflict: 0 },
      result: null,
    };
    const id = reviewBase.import.id;
    let review = reviewBase;
    scriptApi({
      'POST /v1/staff/imports': () => ({ status: 200, body: reviewBase.import }),
      [`GET /v1/staff/imports/${id}/review`]: () => ({ status: 200, body: review }),
      [`PUT /v1/staff/imports/${id}/decisions`]: () => {
        review = { ...review, rows: review.rows.map((r) => (r.index === 2 ? { ...r, decision: 'skip' } : r)), counts: { ...review.counts, unresolved: 0 } };
        return { status: 200, body: review };
      },
      [`POST /v1/staff/imports/${id}/publish`]: () => {
        review = { ...review, import: { ...review.import, status: 'published' }, result: { created: 2, updated: 0, skipped: 1, waiting: 0 } };
        return { status: 200, body: review };
      },
    });
    const router = renderRouter(APP_DIR, { initialUrl: '/staff/import' });
    fireEvent.press(await screen.findByText('Choose a CSV file'));
    expect(await screen.findByText('fresha-services-sep.csv')).toBeTruthy();
    expect(calls.find((c) => c.key === 'POST /v1/staff/imports')!.body).toMatchObject({ filename: 'fresha-services-sep.csv', csv: expect.stringContaining('HydraFacial') });
    fireEvent.press(screen.getByRole('button', { name: 'Review 3 services' }));
    await waitFor(() => expect(router.getPathname()).toBe('/staff/import/review'));
    expect(await screen.findByText('Resolve duplicates first')).toBeTruthy();
    fireEvent.press(screen.getByRole('togglebutton', { name: 'Skip' }));
    await waitFor(() => expect(screen.queryByText('Resolve duplicates first')).toBeNull());
    fireEvent.press(screen.getByRole('button', { name: 'Publish 2' }));
    expect(await screen.findByText('Catalogue published')).toBeTruthy();
  });

  it('N-DS-11 / R4-DS-7: TAB-07 tiles and banner share one aside card; no empty box under the table', async () => {
    const dims = jest.spyOn(Dimensions, 'get').mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
    const review: ImportReview = {
      import: { id: '9b5c3e1a-4d2f-4a6b-9c8d-7e6f5a4b3c2e', filename: 'a.csv', header: ['Service name'], rowCount: 2, mapping: { name: 'Service name', category: null, price: null, duration: null, description: null }, missingRequired: [], status: 'draft' },
      rows: [
        { index: 0, name: 'Filler', category: 'Injectables', kind: 'new', detail: null, matchId: null, decision: null },
        { index: 1, name: 'HydraFacial', category: 'Facials', kind: 'duplicate', detail: 'Listed twice', matchId: null, decision: null },
      ],
      counts: { new: 1, changed: 0, duplicate: 1, unresolved: 1, invalid: 0, conflict: 0 },
      result: null,
    };
    scriptApi({ [`GET /v1/staff/imports/${review.import.id}/review`]: () => ({ status: 200, body: review }) });
    renderRouter(APP_DIR, { initialUrl: `/staff/import/review?id=${review.import.id}` });
    const card = await screen.findByTestId('imp-aside-card');
    expect(within(card).getByText('Resolve duplicates first')).toBeTruthy();
    expect(within(card).getByText('Duplicates')).toBeTruthy();
    expect(screen.getAllByTestId('list-group-box')).toHaveLength(1); // the duplicate to resolve
    fireEvent.press(screen.getByRole('togglebutton', { name: /^New/ }));
    await waitFor(() => expect(screen.queryAllByTestId('list-group-box')).toHaveLength(0));
    dims.mockRestore();
  });
});

describe('team and audit (STF-12/13)', () => {
  it('lists members and invites by mobile number with roles', async () => {
    let invited: Record<string, unknown> = {};
    scriptApi({
      'GET /v1/staff/team': () => ({ status: 200, body: [{ id: 'c1', name: 'Naz Staff', phoneMasked: '(778) •••-••11', roles: ['Owner'], status: 'active', since: null }] }),
      'POST /v1/staff/team/invites': (b) => {
        invited = b;
        return { status: 200, body: [{ id: 'c1', name: 'Naz Staff', phoneMasked: '(778) •••-••11', roles: ['Owner'], status: 'active', since: null }, { id: 'invite:x', name: null, phoneMasked: '(778) •••-••99', roles: ['Editor'], status: 'invited', since: null }] };
      },
    });
    renderRouter(APP_DIR, { initialUrl: '/staff/team' });
    expect(await screen.findByText('Naz Staff')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Invite someone' }));
    fireEvent.changeText(screen.getByLabelText('Their mobile number'), '(778) 555-0199');
    fireEvent.press(screen.getByRole('togglebutton', { name: 'Front desk' }));
    fireEvent.press(screen.getByRole('togglebutton', { name: 'Editor' }));
    fireEvent.press(screen.getByRole('button', { name: 'Send invite' }));
    expect(await screen.findByText('(778) •••-••99')).toBeTruthy();
    expect(invited).toEqual({ phone: '(778) 555-0199', roles: ['Editor'] });
  });

  it('audit log shows who changed what, before and after', async () => {
    scriptApi({
      'GET /v1/staff/audit?days=7': () => ({
        status: 200,
        body: [
          { id: '1', actor: 'Naz Staff', roles: 'Owner', item: 'service:svc_hifu', field: 'priceCents', oldValue: '25000', newValue: '32000', reason: 'published', device: null, at: '2026-10-06T17:00:00.000Z' },
          { id: '2', actor: 'Maria Staff', roles: 'Editor', item: 'service:svc_hifu', itemName: '12D HIFU', action: 'edited', field: 'draft.durationMin', oldValue: '60', newValue: '75', reason: 'End date must match the terms', device: null, at: '2026-10-06T16:00:00.000Z' },
        ],
      }),
    });
    renderRouter(APP_DIR, { initialUrl: '/staff/audit' });
    // ST-24: readable item names, not raw keys.
    expect(await screen.findByText('Naz Staff Treatment · Hifu')).toBeTruthy();
    expect(screen.queryByText(/service:svc_hifu/)).toBeNull();
    // NG-ST-14: values in human form, the old one struck; the server's own reasons ("published") aren't shown.
    expect(screen.getByText('Price: $250 → $320')).toBeTruthy();
    expect(screen.queryByText('Reason: “published”')).toBeNull();
    // N-STF-13: the item's real name and the verb.
    expect(screen.getByText('Maria Staff edited 12D HIFU')).toBeTruthy();
    expect(screen.getByText('Duration: 60 min → 75 min')).toBeTruthy();
    expect(screen.getByText('Reason: “End date must match the terms”')).toBeTruthy();
  });
});
