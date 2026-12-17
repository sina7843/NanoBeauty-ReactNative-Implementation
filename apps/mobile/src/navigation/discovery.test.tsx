import type { Catalog, HomeContent, Offer } from '@nano/contracts';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';
import { join } from 'node:path';
import { StyleSheet } from 'react-native';

jest.mock('expo-application', () => ({ nativeApplicationVersion: '1.0.0', applicationId: 'com.nanobeauty.app.dev' }));
jest.mock('../config/env', () => ({ getEnv: () => ({ appVariant: 'development', apiUrl: 'http://api.test' }) }));
// Per-test clinic reply time and hours (read on every call).
let mockReplyTime: string | null = '1 business day';
let mockHours: unknown = null;
jest.mock('../settings/useSettings', () => ({
  useSettings: () => ({
    data: {
      data: {
        settings: {
          bookingMode: 'handoff',
          ratingLine: { on: false, source: 'Fresha' },
          financingLine: { on: true },
          prepay: { enabled: true, amountCAD: 25, methods: { card: false, wallets: false, klarna: false, affirm: false }, etransfer: { enabled: true, email: null, gate: 'none', expireDays: 1 }, financing: { enabled: true, klarna: true, affirm: true, offerFromCAD: 500, highlightFromCAD: 500, fee: { enabled: true, percent: 0, fixedCAD: 0 } } },
          paymentMethods: { card: true, applePay: false, googlePay: false, klarna: true, affirm: false },
          consultation: { priceCAD: 20, credited: true },
          clinicHours: mockHours,
          sample: true,
        },
        clinic: { timezone: 'America/Vancouver', phone: null, parking: null, directionsUrl: null, address: '555 6th St #130', supportReplyTime: mockReplyTime },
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
const catalog: Catalog = {
  categories: [
    { id: 'skin-tightening', name: 'Skin tightening and resurfacing', photo: 'treatment-hifu' },
    { id: 'injectables', name: 'Injectables and medical', photo: null },
  ],
  concerns: [
    { id: 'loose-skin', name: 'Loose skin', homeRank: 1 },
    { id: 'pigmentation', name: 'Pigmentation', homeRank: 2 },
  ],
  professionals: [{ id: 'stf_naz', name: 'Nazanin (Naz)', profile: null, sample: true }],
  services: [
    {
      ...base,
      id: 'svc_hifu',
      categoryId: 'skin-tightening',
      name: '12D HIFU',
      aliases: ['hifu'],
      concerns: ['loose-skin'],
      price: { kind: 'from', amount: 250 },
      durationLabel: '60 to 90 min',
      durationMin: 60,
      professionals: ['stf_naz'],
      faq: [{ q: 'Does it hurt?', a: 'Most clients feel warmth and short tingles.' }],
      care: [{ when: '2 days before', title: 'Prepare your skin' }],
    },
    { ...base, id: 'svc_aw', categoryId: 'injectables', name: 'Anti-wrinkle injections', aliases: ['botox'], price: { kind: 'consultation' } },
    { ...base, id: 'svc_prp', categoryId: 'injectables', name: 'PRP Hair Treatment', price: { kind: 'consultation' }, status: 'unavailable' },
  ],
};
const offer: Offer = {
  id: 'cmp_autumn_laser',
  eyebrow: 'Autumn offer',
  title: '15% off laser packages',
  summary: null,
  body: 'Buy any new 6-session laser hair removal package during October and save 15%.',
  photo: null,
  startsAt: '2026-10-01T16:00:00.000Z',
  endsAt: '2099-11-01T06:59:00.000Z',
  state: 'live',
  audience: 'all',
  eligible: [{ title: 'Underarms, 6 sessions', was: 378, now: 321 }],
  terms: ['Not combinable with other offers or promo codes.'],
  cta: { label: 'Choose a package', href: '/wallet/buy-package' },
  fallback: { label: 'See laser treatments', href: '/treatments/list?category=laser' },
  sample: true,
};
const now = new Date().toISOString();
const home: HomeContent = {
  hero: { title: 'Skin care, by appointment.', subtitle: 'A medical spa in New Westminster', photo: null, alt: '' },
  offers: [offer],
  rating: null,
  sample: true,
  serverTime: now,
  pillars: [],
  concerns: [{ id: 'loose-skin', name: 'Loose skin' }],
  featured: [],
  featuredPackages: [],
  team: [],
};

let offline = false;
let promoBodies: Record<string, unknown>[] = [];
function scriptApi() {
  global.fetch = jest.fn(async (url: string, init: { method?: string; body?: string }) => {
    if (offline) throw new TypeError('Network request failed');
    const path = url.replace('http://api.test', '');
    const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', etag: '"v1"' } });
    if (path === '/v1/content/home') return json(200, home);
    if (path === '/v1/catalog') return json(200, catalog);
    if (path === '/v1/offers/cmp_autumn_laser') return json(200, { offer, alternatives: [], serverTime: now });
    if (path === '/v1/support') return json(200, { articles: [{ id: 'deposits', title: 'How do deposits work?' }], askTopics: ['Unwanted hair', 'Something else'] });
    if (path === '/v1/policies/booking')
      return json(200, { id: 'booking', title: 'Booking policy', version: '3', updatedOn: '2026-12-13', sections: [{ heading: 'Deposits', body: 'Sample deposit text.' }], sample: true });
    if (path === '/v1/promo/validate') {
      const { code } = JSON.parse(init.body ?? '{}') as { code: string };
      promoBodies.push(JSON.parse(init.body ?? '{}'));
      const valid = code.trim().toUpperCase() === 'GLOW25';
      return json(200, {
        state: valid ? 'valid' : 'invalid',
        code: code.trim().toUpperCase(),
        description: valid ? '15% off new 6-session laser packages' : null,
        appliesLabel: valid ? 'laser packages' : null,
        endedAt: null,
        startsAt: null,
        usedAt: null,
        campaignId: valid ? 'cmp_autumn_laser' : null,
      });
    }
    return json(404, { error: { code: 'not_found', message: 'not found', requestId: 'r' } });
  }) as unknown as typeof fetch;
}

beforeEach(async () => {
  mockReplyTime = '1 business day';
  mockHours = null;
  offline = false;
  promoBodies = [];
  await AsyncStorage.clear();
  scriptApi();
});

describe('guest discovery on the real screens (NANO-03)', () => {
  it('Home shows server hero, one primary action, the offer and concern chips', async () => {
    renderRouter(APP_DIR, { initialUrl: '/home' });
    expect(await screen.findByText('Skin care, by appointment.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Book a visit' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'See all prices' })).toBeTruthy();
    expect(await screen.findByText('15% off laser packages')).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'Loose skin' })).toBeTruthy();
  });

  it('browse → list → detail with price kind, financing from settings, FAQ and a hand-off book action', async () => {
    const router = renderRouter(APP_DIR, { initialUrl: '/treatments/list?category=skin-tightening' });
    expect(await screen.findByText('1 treatment')).toBeTruthy();
    fireEvent.press(await screen.findByLabelText(/^Skin tightening and resurfacing, 12D HIFU, 60 to 90 min, From \$250$/));
    await waitFor(() => expect(router.getPathname()).toBe('/treatments/svc_hifu'));
    expect(await screen.findByText('Pay a $25 deposit or pay in full.')).toBeTruthy();
    expect(screen.getByLabelText('From $250')).toBeTruthy();
    expect(screen.getByText('Sample answers · clinic to approve')).toBeTruthy();
    // No profile consent → names only, no profile link; the known name, not "Nazanin (Naz)" (N-TRT-3).
    expect(screen.getByText('Naz')).toBeTruthy();
    expect(screen.queryByText('Nazanin (Naz)')).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: 'Book this treatment' }));
    await waitFor(() => expect(router.getPathname()).toBe('/book/how-it-works'));
  });

  it('NG-FE-9: TRT-05 price=promo shows the offer price, the struck regular price and when the offer ends', async () => {
    // The catalogue's own clock (serverTime) decides, never the phone's: here it is 20 Oct, before the offer ends.
    catalog.services.push({ ...catalog.services[0]!, id: 'svc_promo', name: 'Laser promo', price: { kind: 'fixed', amount: 400 }, promo: { amount: 320, was: 400, endsAt: '2026-11-01T06:59:00.000Z' } });
    catalog.serverTime = '2026-10-20T12:00:00.000Z';
    try {
      renderRouter(APP_DIR, { initialUrl: '/treatments/svc_promo' });
      expect(await screen.findByLabelText(/^\$320(\.00)?, was \$400(\.00)?\. Offer ends 31 Oct$/)).toBeTruthy();
      expect(screen.getByText(/\$400/)).toBeTruthy();
      expect(screen.getByText('Offer ends 31 Oct')).toBeTruthy();
    } finally {
      catalog.services.pop();
      delete catalog.serverTime;
    }
  });

  it('R4-TRT-1: once the offer has ended by server time the regular price shows', async () => {
    catalog.services.push({ ...catalog.services[0]!, id: 'svc_promo', name: 'Laser promo', price: { kind: 'fixed', amount: 400 }, promo: { amount: 320, was: 400, endsAt: '2026-11-01T06:59:00.000Z' } });
    catalog.serverTime = '2026-11-02T12:00:00.000Z';
    try {
      renderRouter(APP_DIR, { initialUrl: '/treatments/svc_promo' });
      expect(await screen.findByText('$400')).toBeTruthy();
      expect(screen.queryByText(/\$320/)).toBeNull();
      expect(screen.queryByText(/Offer ends/)).toBeNull();
    } finally {
      catalog.services.pop();
      delete catalog.serverTime;
    }
  });

  it('consultation-only and unavailable treatments read correctly', async () => {
    renderRouter(APP_DIR, { initialUrl: '/treatments/svc_aw' });
    expect(await screen.findByRole('button', { name: 'Book a consultation · $20' })).toBeTruthy();
    // NF-09: with the pay line on, it is the only consultation line.
    expect(screen.getByText(/^Starts with a \$20 consultation/)).toBeTruthy();
    expect(screen.queryByText('Consultation $20, credited to your treatment')).toBeNull();
  });

  it('TRT-07: unavailable treatment explains and offers the clinic', async () => {
    renderRouter(APP_DIR, { initialUrl: '/treatments/svc_prp' });
    expect(await screen.findByText('Not bookable in the app right now')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ask the clinic' })).toBeTruthy();
    // R5-TRT-1: the hero photo frame is dimmed to 0.55 as on the board (not opacity-disabled 0.4).
    let frame = screen.getAllByLabelText('Clinic photo pending')[0]?.parent;
    while (frame && StyleSheet.flatten(frame.props.style)?.aspectRatio === undefined) frame = frame.parent;
    expect(StyleSheet.flatten(frame?.props.style)).toMatchObject({ opacity: 0.55 });
  });

  it('search explains aliases and helps with spelling', async () => {
    renderRouter(APP_DIR, { initialUrl: '/treatments/search' });
    const input = await screen.findByLabelText('Search treatments or concerns');
    fireEvent.changeText(input, 'botox');
    expect(await screen.findByText('Showing results for Anti-wrinkle injections')).toBeTruthy();
    fireEvent.changeText(input, 'botoxx');
    expect(await screen.findByText('No match for “botoxx”')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Did you mean Botox?' })).toBeTruthy();
  });

  it('offer page: absolute end time, eligible items, terms one tap away', async () => {
    renderRouter(APP_DIR, { initialUrl: '/offers/cmp_autumn_laser' });
    expect(await screen.findByText('15% off laser packages')).toBeTruthy();
    expect(screen.getByText(/^Ends /)).toBeTruthy();
    expect(screen.getByText('$378 → $321')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Choose a package' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Terms and exclusions' })).toBeTruthy();
  });

  it('R5-OFR-1: OFR-01 paused names packages only for a package offer', async () => {
    const paused: Offer = { ...offer, id: 'cmp_paused_pkg', state: 'paused' };
    const facials: Offer = { ...offer, id: 'cmp_paused_facial', state: 'paused', cta: { label: 'See facials', href: '/treatments/list?category=facials' } };
    const scripted = global.fetch;
    global.fetch = jest.fn(async (url: string, init: RequestInit) => {
      const hit = [paused, facials].find((o) => url.endsWith(`/v1/offers/${o.id}`));
      if (hit) return new Response(JSON.stringify({ offer: hit, alternatives: [], serverTime: now }), { status: 200, headers: { 'content-type': 'application/json' } });
      return scripted(url, init);
    }) as unknown as typeof fetch;
    const first = renderRouter(APP_DIR, { initialUrl: '/offers/cmp_paused_pkg' });
    expect(await screen.findByText('The clinic has paused this offer for now. Packages are still available at the regular price.')).toBeTruthy();
    first.unmount();
    renderRouter(APP_DIR, { initialUrl: '/offers/cmp_paused_facial' });
    expect(await screen.findByText('The clinic has paused this offer for now.')).toBeTruthy();
  });

  it('promo code: invalid and valid states', async () => {
    renderRouter(APP_DIR, { initialUrl: '/promo' });
    const field = await screen.findByLabelText('Promo code');
    fireEvent.changeText(field, 'nope');
    fireEvent.press(screen.getByRole('button', { name: 'Apply code' }));
    expect(await screen.findByText('We don’t recognise that code. Check the letters and try again.')).toBeTruthy();
    fireEvent.changeText(screen.getByLabelText('Promo code'), 'glow25');
    fireEvent.press(screen.getByRole('button', { name: 'Apply code' }));
    expect(await screen.findByText('GLOW25 is valid')).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'Choose a package' })).toBeTruthy();
  });

  it('FE-6: from an offer, the promo check says which offer it is for', async () => {
    renderRouter(APP_DIR, { initialUrl: '/promo?offer=cmp_autumn_laser' });
    fireEvent.changeText(await screen.findByLabelText('Promo code'), 'glow25');
    fireEvent.press(screen.getByRole('button', { name: 'Apply code' }));
    expect(await screen.findByText('GLOW25 is valid')).toBeTruthy();
    expect(promoBodies).toEqual([{ code: 'glow25', appliesTo: 'offer:cmp_autumn_laser' }]);
  });

  it('FE-4/FE-5: an empty category offers all treatments; the entry concern is a removable filter', async () => {
    const empty = renderRouter(APP_DIR, { initialUrl: '/treatments/list?category=laser' });
    expect(await screen.findByText('No treatments here yet')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'See all treatments' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Clear filters' })).toBeNull();
    empty.unmount();

    renderRouter(APP_DIR, { initialUrl: '/treatments/list?concern=loose-skin' });
    expect(await screen.findByText('1 treatment')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: /^Filters/ }));
    expect(await screen.findByRole('button', { name: 'Show 1 treatment' })).toBeTruthy();
    // Unticking the entry concern widens the list.
    const chip = screen.getByRole('togglebutton', { name: 'Loose skin' });
    expect(chip.props.accessibilityState).toMatchObject({ checked: true });
    fireEvent.press(chip);
    fireEvent.press(await screen.findByRole('button', { name: 'Show 3 treatments' }));
    expect(await screen.findByText('3 treatments')).toBeTruthy();
  });

  it('TRT-02 empty: the body names the filters that together match nothing', async () => {
    renderRouter(APP_DIR, { initialUrl: '/treatments/list?concern=loose-skin' });
    fireEvent.press(await screen.findByRole('button', { name: /^Filters/ }));
    fireEvent.press(await screen.findByRole('togglebutton', { name: 'Fixed price' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Show 0 treatments' }));
    expect(await screen.findByText('Try removing a filter. Loose skin and fixed price together match nothing yet.')).toBeTruthy();
  });

  it('FE-14: typing suggests a matching category as a link to its list', async () => {
    renderRouter(APP_DIR, { initialUrl: '/treatments/search' });
    fireEvent.changeText(await screen.findByLabelText('Search treatments or concerns'), 'inject');
    expect(await screen.findByText('Injectables and medical')).toBeTruthy();
    expect(screen.getByText('2 results')).toBeTruthy();
  });

  it('support hub and Ask us: guests are asked to sign in before anything is sent', async () => {
    const router = renderRouter(APP_DIR, { initialUrl: '/support/ask' });
    fireEvent.press(await screen.findByRole('button', { name: 'Send question' }));
    expect(await screen.findByText('Add a short question so we can help')).toBeTruthy();
    fireEvent.changeText(screen.getByLabelText('Your question'), 'Is laser OK for tanned skin?');
    fireEvent.press(screen.getByRole('button', { name: 'Send question' }));
    await waitFor(() => expect(router.getPathname()).toBe('/auth/phone'));
  });

  it('ACC-11 (NF-06): policy caption reads "Version 3 · Updated 13 Dec 2026", and a saved copy is labelled when offline', async () => {
    const first = renderRouter(APP_DIR, { initialUrl: '/legal/booking' });
    expect(await screen.findByText('Version 3 · Updated 13 Dec 2026')).toBeTruthy();
    first.unmount();
    offline = true;
    renderRouter(APP_DIR, { initialUrl: '/legal/booking' });
    expect(await screen.findByText('Saved copy')).toBeTruthy();
    expect(screen.getByText('Sample deposit text.')).toBeTruthy();
  });

  it('NG-FE-8 / NG-FE-other f: a treatment without care, suitability or performers shows no empty list box', async () => {
    renderRouter(APP_DIR, { initialUrl: '/treatments/svc_aw' });
    expect(await screen.findByRole('button', { name: 'Book a consultation · $20' })).toBeTruthy();
    expect(screen.queryByText('Preparation')).toBeNull();
    expect(screen.queryByText('Who performs it')).toBeNull();
  });

  it('N-TRT-3 / NG-FE-other f: one "Who performs it" row with the known names', async () => {
    catalog.professionals.push({ id: 'stf_maria', name: 'Maria Lopez', profile: null, sample: true });
    catalog.services[0]!.professionals.push('stf_maria');
    try {
      renderRouter(APP_DIR, { initialUrl: '/treatments/svc_hifu' });
      expect(await screen.findByText('Naz and Maria')).toBeTruthy();
      expect(screen.getAllByText('Who performs it')).toHaveLength(1);
    } finally {
      catalog.professionals.pop();
      catalog.services[0]!.professionals.pop();
    }
  });

  it('N-TRT-2: TRT-07 "Ask the clinic" and SUP-02 "No, contact the clinic" carry their topic to SUP-03', async () => {
    const first = renderRouter(APP_DIR, { initialUrl: '/treatments/svc_prp' });
    fireEvent.press(await screen.findByRole('button', { name: 'Ask the clinic' }));
    expect(await screen.findByText('Help with PRP Hair Treatment')).toBeTruthy();
    first.unmount();
    const article = { id: 'deposits', title: 'How do deposits work?', body: ['Some treatments need a deposit.'], sample: true };
    const fetchBefore = global.fetch;
    global.fetch = jest.fn(async (url: string, init: never) =>
      url.endsWith('/v1/support/articles/deposits') ? new Response(JSON.stringify(article), { status: 200, headers: { 'content-type': 'application/json' } }) : (fetchBefore as (u: string, i: never) => Promise<Response>)(url, init),
    ) as unknown as typeof fetch;
    renderRouter(APP_DIR, { initialUrl: '/support/deposits' });
    fireEvent.press(await screen.findByRole('button', { name: 'No, contact the clinic' }));
    expect(await screen.findByText('Help with How do deposits work?')).toBeTruthy();
  });

  it('NG-BV-13 / N-TRT-5: with no reply time and no phone, SUP-01 still offers Ask us and the clinic question; no broken sentence', async () => {
    mockReplyTime = null;
    const first = renderRouter(APP_DIR, { initialUrl: '/support' });
    expect(await screen.findByText('Not sure which treatment?')).toBeTruthy();
    expect(screen.getByText('Ask us. A specialist will reply.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ask the clinic a question' })).toBeTruthy();
    expect(screen.queryByText(/within \./)).toBeNull();
    first.unmount();
    renderRouter(APP_DIR, { initialUrl: '/support/ask' });
    expect(await screen.findByText('A specialist will reply. This isn’t for urgent medical questions.')).toBeTruthy();
  });

  it('NG-BV-other f: SUP-04 heading is title-md and the intro a muted caption', async () => {
    renderRouter(APP_DIR, { initialUrl: '/support/ask' });
    const heading = await screen.findByText('Ask us about a treatment');
    expect(StyleSheet.flatten(heading.props.style)).toMatchObject({ fontSize: 21 });
    expect(StyleSheet.flatten(screen.getByText('A specialist replies within 1 business day. This isn’t for urgent medical questions.').props.style)).toMatchObject({ fontSize: 13 });
  });

  it('NG-BV-11: SUP-03 shows the open/closed banner after the card; empty weekly hours claim nothing', async () => {
    mockHours = { weekly: [], closures: [] };
    const first = renderRouter(APP_DIR, { initialUrl: '/support/contact' });
    expect(await screen.findByText('Help with Nano Beauty')).toBeTruthy();
    expect(screen.queryByText('The clinic is closed now')).toBeNull();
    expect(screen.queryByText('The clinic is open now')).toBeNull();
    first.unmount();
    // Open every day, all day: the banner renders, and it is not inside the SupportContext card.
    mockHours = { weekly: [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, opens: '00:00', closes: '23:59' })), closures: [] };
    renderRouter(APP_DIR, { initialUrl: '/support/contact' });
    expect(await screen.findByText('The clinic is open now')).toBeTruthy();
    expect(within(screen.getByTestId('support-context')).queryByText('The clinic is open now')).toBeNull();
  });

  it('N-TRT-6: SUP-02 "Did this help?" is a body-strong heading over a top rule', async () => {
    const article = { id: 'deposits', title: 'How do deposits work?', body: ['Some treatments need a deposit.'], sample: true };
    const fetchBefore = global.fetch;
    global.fetch = jest.fn(async (url: string, init: never) =>
      url.endsWith('/v1/support/articles/deposits') ? new Response(JSON.stringify(article), { status: 200, headers: { 'content-type': 'application/json' } }) : (fetchBefore as (u: string, i: never) => Promise<Response>)(url, init),
    ) as unknown as typeof fetch;
    renderRouter(APP_DIR, { initialUrl: '/support/deposits' });
    const block = await screen.findByTestId('article-helped');
    expect(StyleSheet.flatten(block.props.style)).toMatchObject({ borderTopWidth: 1, paddingTop: 8 });
    expect(StyleSheet.flatten(screen.getByText('Did this help?').props.style)).toMatchObject({ fontSize: 15 });
  });

  it('NG-FE-other c / g: OFR-03 valid shows the CTA as its own button; TRT-07 lists similar treatments under a muted line', async () => {
    const first = renderRouter(APP_DIR, { initialUrl: '/promo?offer=cmp_autumn_laser' });
    fireEvent.changeText(await screen.findByLabelText('Promo code'), 'glow25');
    fireEvent.press(screen.getByRole('button', { name: 'Apply code' }));
    expect(await screen.findByText('GLOW25 is valid')).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'Choose a package' })).toBeTruthy();
    first.unmount();
    renderRouter(APP_DIR, { initialUrl: '/treatments/svc_prp' });
    expect(await screen.findByText('Similar treatments')).toBeTruthy();
    expect(screen.getByText('Anti-wrinkle injections')).toBeTruthy();
  });

  it('an unknown or unpublished offer link lands on Home with the note, without retrying', async () => {
    const router = renderRouter(APP_DIR, { initialUrl: '/offers/cmp_gone' });
    await waitFor(() => expect(router.getPathname()).toBe('/home'));
    expect(await screen.findByText('Link not found')).toBeTruthy();
  });
});
