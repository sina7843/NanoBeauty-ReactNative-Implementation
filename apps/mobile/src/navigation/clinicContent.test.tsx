import type { Catalog, Package, Result } from '@nano/contracts';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { join } from 'node:path';
import { Linking } from 'react-native';

// NANO-17 phase 1 on the real screens: TRT-05 facts / steps / results row / price=free, PRC-01, RES-01, BKG-01, BKG-10.
jest.mock('expo-application', () => ({ nativeApplicationVersion: '1.0.0', applicationId: 'com.nanobeauty.app.dev' }));
jest.mock('../config/env', () => ({ getEnv: () => ({ appVariant: 'development', apiUrl: 'http://api.test' }) }));
jest.mock('../settings/useSettings', () => ({
  useSettings: () => ({
    data: {
      data: {
        settings: {
          bookingMode: 'handoff',
          ratingLine: { on: false, source: 'Fresha' },
          financingLine: { on: false, minCAD: 500 },
          paymentMethods: { card: true, applePay: false, googlePay: false, klarna: false, affirm: false },
          consultation: { priceCAD: 20, credited: true },
          clinicHours: { weekly: [...[1, 2, 3, 4, 5].map((day) => ({ day, opens: '10:00', closes: '18:00' })), { day: 6, opens: '09:00', closes: '16:00' }], closures: [] },
          prepay: { enabled: false, amountCAD: 25, methods: { card: false, wallets: false, klarna: false, affirm: false }, etransfer: { enabled: true, email: null, gate: 'none', expireDays: 1 }, financingMinCAD: 500, remindUnbookedDays: 1 },
          sample: false,
        },
        clinic: {
          timezone: 'America/Vancouver',
          phone: '778-922-6778',
          textLine: null,
          parking: null,
          directionsUrl: 'https://maps.app.goo.gl/N66CdiaaWW9nofv77',
          directionsText: 'We’re inside the plaza at 555 6th St, near Planet Fitness and beside Mobile Zone.',
          address: '555 6th St #132, New Westminster, BC V3L 5H1',
          supportReplyTime: null,
        },
      },
    },
    isPending: false,
    isError: false,
    refetch: jest.fn(),
  }),
}));

const APP_DIR = join(__dirname, '../app');
jest.setTimeout(45_000);

const base = { aliases: [], concerns: [], description: null, durationLabel: null, durationMin: null, perArea: false, areas: null, photo: null, professionals: [], faq: [], care: [], suitabilityArticle: null, sample: false, status: 'live' as const };
const hifu = {
  ...base,
  id: 'svc_hifu',
  categoryId: 'skin-tightening',
  name: '12D HIFU',
  description: 'HIFU uses focused ultrasound to support the skin’s own collagen.',
  price: { kind: 'from' as const, amount: 150 },
  durationLabel: '10 to 60 min',
  durationMin: 10,
  perArea: true,
  photo: 'media:11111111-1111-4111-8111-111111111111',
  areas: { women: [{ name: 'Full face', price: 550, kind: 'fixed' as const }, { name: 'Neck', price: 300, kind: 'fixed' as const }], men: [], maxAreasPerVisit: 3 },
  facts: { duration: '15 to 45 min', discomfort: 'Mild', sessions: '1 to 3', downtime: 'Little to none' },
  steps: [
    { title: 'Consultation', text: 'We assess your skin, face contours and the areas you want to firm.' },
    { title: 'Targeted treatment', text: 'HIFU is applied to the selected areas.' },
    { title: 'Gradual change', text: 'Skin tends to look firmer over time rather than straight away.' },
    { title: 'Back to your day', text: 'Most people return to normal activities after treatment.' },
  ],
  bookVia: 'fresha' as const,
};
const catalog: Catalog = {
  categories: [
    { id: 'skin-tightening', name: 'Skin tightening', photo: null },
    { id: 'laser', name: 'Laser hair removal', photo: null },
  ],
  concerns: [],
  professionals: [],
  services: [
    hifu,
    {
      ...base,
      id: 'svc_laser',
      categoryId: 'laser',
      name: 'Laser hair removal',
      price: { kind: 'perUnit', amount: 30, unit: 'per area' },
      perArea: true,
      areas: { women: [{ name: 'Upper lip', price: 50, kind: 'fixed' }], men: [{ name: 'Beard', price: 75, kind: 'fixed' }], maxAreasPerVisit: 4 },
    },
    {
      ...base,
      id: 'svc_laser_consult',
      categoryId: 'laser',
      name: 'Laser hair removal consultation',
      description: 'A free 15-minute consultation before you start laser hair removal.',
      durationLabel: '15 min',
      durationMin: 15,
      price: { kind: 'fixed', amount: 0 },
      bookVia: 'contact',
    },
  ],
};
const packages: Package[] = [
  { id: 'pkg_laser_underarms_6', name: 'Laser · Underarms · 6 sessions', serviceId: 'svc_laser', sessions: 6, priceCents: 33000, regularCents: 42000, validityMonths: null, status: 'live', terms: [], sample: false },
  { id: 'pkg_prp_hair_4', name: 'PRP hair · 4 sessions', serviceId: null, sessions: 4, priceCents: 139900, regularCents: null, validityMonths: null, status: 'live', terms: [], sample: false },
];
const pair = (id: string, serviceId: string, caption: string): Result => ({ id, serviceId, caption, before: { photo: `media:${id}-b`, alt: `${caption} before` }, after: { photo: `media:${id}-a`, alt: `${caption} after` } });
let results: Result[] = [];

beforeEach(async () => {
  await AsyncStorage.clear();
  results = [pair('ba-hifu-jaw', 'svc_hifu', '12D HIFU, jawline'), pair('ba-hifu-neck', 'svc_hifu', '12D HIFU, neck'), pair('ba-laser-legs', 'svc_laser', 'Laser hair removal, legs')];
  global.fetch = jest.fn(async (url: string) => {
    const path = url.replace('http://api.test', '');
    const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
    if (path === '/v1/catalog') return json(200, catalog);
    if (path === '/v1/results') return json(200, { results });
    if (path === '/v1/packages') return json(200, packages);
    return json(404, { error: { code: 'not_found', message: 'not found', requestId: 'r' } });
  }) as unknown as typeof fetch;
});

describe('TRT-05 clinic content (NANO-17)', () => {
  it('12D HIFU shows the 2×2 facts grid, the 4 "What to expect" steps and the Before and after row (2 pairs)', async () => {
    const r = renderRouter(APP_DIR, { initialUrl: '/treatments/svc_hifu' });
    expect(await screen.findByLabelText('Session time: 15 to 45 min')).toBeTruthy();
    expect(screen.getByLabelText('Discomfort: Mild')).toBeTruthy();
    expect(screen.getByLabelText('Sessions: 1 to 3')).toBeTruthy();
    expect(screen.getByLabelText('Downtime: Little to none')).toBeTruthy();
    expect(screen.getByText('What to expect')).toBeTruthy();
    expect(screen.getByLabelText('4. Back to your day. Most people return to normal activities after treatment.')).toBeTruthy();
    expect(await screen.findByText('2 12D HIFU results, shared with consent')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Choose areas' })).toBeTruthy();
    fireEvent.press(screen.getByText('Before and after'));
    await waitFor(() => expect(r.getPathname()).toBe('/results'));
  });

  it('the results row is hidden when every pair for the treatment is turned off', async () => {
    results = results.filter((x) => x.serviceId !== 'svc_hifu');
    renderRouter(APP_DIR, { initialUrl: '/treatments/svc_hifu' });
    expect(await screen.findByText('What to expect')).toBeTruthy();
    await waitFor(() => expect(global.fetch).toHaveBeenCalledWith('http://api.test/v1/results', expect.anything()));
    expect(screen.queryByText('Before and after')).toBeNull();
  });

  it('price=free (book_via contact): "Free", Call 778-922-6778 (tel:) and Text us (sms: to the phone), hours and address, no Book button', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    renderRouter(APP_DIR, { initialUrl: '/treatments/svc_laser_consult' });
    expect(await screen.findByText('Free')).toBeTruthy();
    expect(screen.getByText('Call or text the clinic to arrange it')).toBeTruthy();
    expect(screen.getByText('Mon to Fri 10 am–6 pm · Sat 9 am–4 pm')).toBeTruthy();
    expect(screen.getByText('555 6th St #132, New Westminster, BC V3L 5H1')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Book/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Choose areas' })).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: 'Call 778-922-6778' }));
    fireEvent.press(screen.getByRole('button', { name: 'Text us' }));
    expect(open.mock.calls.map((c) => c[0])).toEqual(['tel:7789226778', 'sms:7789226778']);
    open.mockRestore();
  });
});

describe('PRC-01 Prices (NANO-17)', () => {
  it('lists each category with option rows, "Free · Call or text", the Men set, and packages with "Save $90 on 6 single visits"', async () => {
    const r = renderRouter(APP_DIR, { initialUrl: '/prices' });
    expect(await screen.findByText('Prices in Canadian dollars. Your provider confirms your plan at your visit.')).toBeTruthy();
    expect(await screen.findByText('From $150')).toBeTruthy();
    expect(screen.getByText('Full face · $550')).toBeTruthy();
    fireEvent.press(screen.getByRole('togglebutton', { name: 'Laser hair removal' }));
    expect(await screen.findByText('Free · Call or text')).toBeTruthy();
    expect(screen.getByText('Men')).toBeTruthy();
    expect(screen.getByText('Beard · $75')).toBeTruthy();
    fireEvent.press(screen.getByRole('togglebutton', { name: 'Packages' }));
    expect(await screen.findByText('Save $90 on 6 single visits')).toBeTruthy();
    expect(screen.getByText('$1,399')).toBeTruthy();
    expect(screen.getAllByText(/^Save /)).toHaveLength(1); // no regular price → no saving line
    fireEvent.press(screen.getByRole('button', { name: 'Book a visit' }));
    await waitFor(() => expect(r.getPathname()).toBe('/book/service'));
  });
});

describe('RES-01 Before and after (NANO-17)', () => {
  it('shows every pair that is on with its caption and a filter per treatment; ?service= preselects one', async () => {
    renderRouter(APP_DIR, { initialUrl: '/results' });
    expect(await screen.findByText('Shared with written client consent. Individual results vary.')).toBeTruthy();
    expect(await screen.findByText('12D HIFU, jawline')).toBeTruthy();
    expect(screen.getByText('Laser hair removal, legs')).toBeTruthy();
    expect(screen.getAllByText('About this treatment')).toHaveLength(3);
    fireEvent.press(screen.getByRole('togglebutton', { name: 'Laser hair removal' }));
    await waitFor(() => expect(screen.queryByText('12D HIFU, jawline')).toBeNull());
    expect(screen.getByText('Laser hair removal, legs')).toBeTruthy();
  });

  it('empty state when the Owner turns every pair off', async () => {
    results = [];
    renderRouter(APP_DIR, { initialUrl: '/results' });
    expect(await screen.findByText('No results to show yet')).toBeTruthy();
    expect(screen.getByText('Check back soon, or ask us at your visit.')).toBeTruthy();
  });
});

describe('Call-or-text services never enter a visit (D-QA-71)', () => {
  it('BKG-01 never lists a contact service; a deep link to book it lands on the picker without it', async () => {
    renderRouter(APP_DIR, { initialUrl: '/book/service?service=svc_laser_consult' });
    expect(await screen.findByText('12D HIFU')).toBeTruthy();
    expect(screen.getByText('Laser hair removal')).toBeTruthy();
    expect(screen.queryByText('Laser hair removal consultation')).toBeNull();
  });

  it('BKG-10: one list with no Women/Men switch when the men list is empty; the switch stays for laser', async () => {
    renderRouter(APP_DIR, { initialUrl: '/book/areas?service=svc_hifu' });
    expect(await screen.findByLabelText('Full face, $550')).toBeTruthy();
    expect(screen.queryByText('Men')).toBeNull();
    screen.unmount();
    renderRouter(APP_DIR, { initialUrl: '/book/areas?service=svc_laser' });
    expect(await screen.findByLabelText('Upper lip, $50')).toBeTruthy();
    expect(screen.getByText('Men')).toBeTruthy();
  });
});
