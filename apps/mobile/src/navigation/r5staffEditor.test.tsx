import type { CategoryRow, StaffService } from '@nano/contracts';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Clipboard from 'expo-clipboard';
import * as SecureStore from 'expo-secure-store';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { join } from 'node:path';

jest.mock('expo-application', () => ({ nativeApplicationVersion: '1.0.0', applicationId: 'com.nanobeauty.app.dev' }));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true) }));
jest.mock('../config/env', () => ({ getEnv: () => ({ appVariant: 'development', apiUrl: 'http://api.test' }) }));
jest.mock('../settings/useSettings', () => ({
  useSettings: () => ({
    data: {
      data: {
        settings: { bookingMode: 'handoff', clinicHours: null, ratingLine: { on: false, source: 'Fresha' }, sample: true, prepay: { enabled: true, amountCAD: 25 } },
        features: { legacyMembership: false },
        clinic: { timezone: 'America/Vancouver', phone: null, address: '555 6th St' },
      },
    },
    isPending: false,
    isError: false,
    refetch: jest.fn(),
  }),
}));

const APP_DIR = join(__dirname, '../app');
jest.setTimeout(60_000);

let me: { roles: string[]; permissions: string[] };
type Reply = { status: number; body?: unknown };
const envelope = (code: string, extra: object = {}) => ({ error: { code, message: code, requestId: 'r', ...extra } });

const draft = {
  name: '12D HIFU',
  categoryId: 'skin-tightening',
  aliases: ['hifu'],
  concerns: ['jawline', 'fine-lines', 'sagging'],
  description: 'Non-surgical **lift**.',
  price: { kind: 'from' as const, amount: 250 },
  durationLabel: '60 to 90 min',
  durationMin: 60,
  photo: null,
  professionals: [],
  faq: [],
  care: [
    { when: '3 days before', title: 'No retinol 3 days' },
    { when: 'Day of visit', title: 'Arrive 10 minutes early' },
    { when: 'First 24 hours', title: 'SPF, no sauna 24 h' },
  ],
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
const cats: CategoryRow[] = [{ id: 'skin-tightening', name: 'Skin tightening', treatments: 1, archived: false, deletable: false, version: 1 }];
const catalog = {
  categories: [{ id: 'skin-tightening', name: 'Skin tightening', photo: null }],
  concerns: [
    { id: 'jawline', name: 'Jawline', homeRank: null },
    { id: 'fine-lines', name: 'Fine lines', homeRank: null },
    { id: 'sagging', name: 'Sagging', homeRank: null },
    { id: 'acne', name: 'Acne', homeRank: null },
  ],
  services: [],
  professionals: [],
};

function scriptApi(extra: Record<string, () => Reply> = {}) {
  const routes: Record<string, () => Reply> = {
    'GET /v1/me': () => ({
      status: 200,
      body: { customer: { id: 'c1', phone: '+17785550111', firstName: 'Naz', lastName: 'Staff', email: null }, consents: [], roles: me.roles, permissions: me.permissions, next: 'done', sessionExpiresAt: '2099-01-01T00:00:00.000Z' },
    }),
    'GET /v1/staff/summary': () => ({ status: 200, body: { myWaiting: 0, waitingApprovals: 0, secondApprover: false } }),
    'GET /v1/staff/categories': () => ({ status: 200, body: cats }),
    'GET /v1/catalog': () => ({ status: 200, body: catalog }),
    'GET /v1/staff/services/svc_hifu': () => ({ status: 200, body: service() }),
    ...extra,
  };
  global.fetch = jest.fn(async (url: string, init: { method?: string } = {}) => {
    const r = routes[`${init.method ?? 'GET'} ${url.replace('http://api.test', '')}`]?.() ?? { status: 404, body: envelope('not_found') };
    return new Response(r.body === undefined ? null : JSON.stringify(r.body), { status: r.status, headers: { 'content-type': 'application/json' } });
  }) as unknown as typeof fetch;
}

beforeEach(async () => {
  me = { roles: ['Owner'], permissions: ['content.draft', 'content.publish'] };
  await AsyncStorage.clear();
  await SecureStore.setItemAsync(
    'nano.session.v2',
    JSON.stringify({ accessToken: 'acc', refreshToken: 'ref', accessExpiresAt: '2099-01-01T00:00:00.000Z', sessionExpiresAt: '2099-01-01T00:00:00.000Z' }),
  );
});

describe('R5-STF-11 STF-03 section summaries', () => {
  it('category · concerns, before · after care, the clinic deposit rule and visibility read as the board', async () => {
    scriptApi();
    renderRouter(APP_DIR, { initialUrl: '/staff/services/svc_hifu' });
    expect(await screen.findByText('Skin tightening · jawline, fine lines, sagging')).toBeTruthy();
    expect(screen.getByText('Before: no retinol 3 days · After: SPF, no sauna 24 h')).toBeTruthy();
    // The amount is `settings.prepay.amountCAD` (the clinic's $25, D-QA-54), never a fixed $50.
    expect(screen.getByText('Uses the clinic rule: $25 deposit')).toBeTruthy();
    expect(screen.getByText('Shown in the app · bookable')).toBeTruthy();
    // The description summary is the text without markup (R5-DEV-5).
    expect(screen.getByText('Non-surgical lift.')).toBeTruthy();
  });

  it('a draft that is not bookable says so', async () => {
    scriptApi({ 'GET /v1/staff/services/svc_hifu': () => ({ status: 200, body: service({ state: 'draft', draft: { ...draft, visibility: 'unavailable' } }) }) });
    renderRouter(APP_DIR, { initialUrl: '/staff/services/svc_hifu' });
    expect(await screen.findByText('Not in the app until published · not bookable right now')).toBeTruthy();
  });
});

describe('EditConflict "Copy my edits" (Group B)', () => {
  it('copies the unsaved edits straight to the clipboard and confirms with a toast', async () => {
    me = { roles: ['Editor'], permissions: ['content.draft'] };
    scriptApi({
      'PUT /v1/staff/services/svc_hifu/draft': () => ({ status: 409, body: envelope('conflict', { message: 'Someone else changed this.', changedBy: 'Naz', changedAt: new Date(Date.now() - 120_000).toISOString() }) }),
    });
    renderRouter(APP_DIR, { initialUrl: '/staff/services/svc_hifu' });
    fireEvent.changeText(await screen.findByLabelText('Price (CAD)'), '320');
    fireEvent.press(screen.getByRole('button', { name: 'Save draft' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Copy my edits' }));
    await waitFor(() => expect(Clipboard.setStringAsync).toHaveBeenCalledTimes(1));
    expect(jest.mocked(Clipboard.setStringAsync).mock.calls[0]![0]).toMatch(/Name: 12D HIFU/);
    expect(await screen.findByText('Copied')).toBeTruthy();
  });
});
