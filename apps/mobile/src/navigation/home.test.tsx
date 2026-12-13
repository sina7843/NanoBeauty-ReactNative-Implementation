import type { Catalog, HomeContent, Result, Service } from '@nano/contracts';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Linking } from 'react-native';

// NANO-17 phase 3 on the real screens, from the clinic seed (content/clinic-2026-12/seed): HOM-01 guest home
// (HOME-SPEC §1, §6), the Home and Support Directions buttons (QA-GATE B) and TRT-05 one scroll (D-QA-70, QA-GATE D).
jest.mock('expo-application', () => ({ nativeApplicationVersion: '1.0.0', applicationId: 'com.nanobeauty.app.dev' }));
jest.mock('../config/env', () => ({ getEnv: () => ({ appVariant: 'development', apiUrl: 'http://api.test' }) }));
jest.mock('../settings/useSettings', () => ({
  useSettings: () => ({
    data: {
      data: {
        settings: {
          bookingMode: 'handoff',
          ratingLine: { on: true, source: 'Fresha' },
          financingLine: { on: true, minCAD: 500 },
          paymentMethods: { card: true, applePay: false, googlePay: false, klarna: true, affirm: true },
          consultation: { priceCAD: 20, credited: true },
          clinicHours: { weekly: [...[1, 2, 3, 4, 5].map((day) => ({ day, opens: '10:00', closes: '18:00' })), { day: 6, opens: '09:00', closes: '16:00' }], closures: [] },
          prepay: {
            enabled: true,
            amountCAD: 25,
            methods: { card: false, wallets: false, klarna: false, affirm: false },
            payInFull: { enabled: true, card: true, wallets: true, etransfer: true },
            financing: { enabled: true, klarna: true, affirm: true, offerFromCAD: 500, highlightFromCAD: 500, fee: { enabled: true, percent: 0, fixedCAD: 0 } },
            etransfer: { enabled: true, email: 'hi@nanobeautystar.com', gate: 'none', expireDays: 1 },
            remindUnbookedDays: 1,
          },
          sample: false,
        },
        clinic: {
          timezone: 'America/Vancouver',
          phone: '778-922-6778',
          textLine: null,
          parking: 'Free 2-hour parking on all 3 levels of the parkade.',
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
const SEED = join(__dirname, '../../../../content/clinic-2026-12/seed');
const seed = <T,>(name: string) => JSON.parse(readFileSync(join(SEED, `${name}.json`), 'utf8')) as T;
jest.setTimeout(60_000);

type Tuple = [string, number, 'fixed' | 'from'];
type SeedService = {
  id: string;
  category_id: string;
  name: string;
  aliases: string[];
  concerns: string[];
  description: string | null;
  price: Service['price'];
  duration_label: string | null;
  duration_min: number | null;
  per_area: boolean;
  areas: { women: Tuple[]; men: Tuple[]; maxAreasPerVisit: number } | null;
  photo: string | null;
  status: Service['status'];
  professionals: string[];
  faq: Service['faq'];
  care: Service['care'];
  suitability_article: string | null;
  sample: boolean;
  facts?: Service['facts'];
  _web?: { visit?: Service['steps'] };
  book_via: 'fresha' | 'contact';
};
const tuples = (list: Tuple[]) => list.map(([name, price, kind]) => ({ name, price, kind }));
/** The catalogue DTO the API builds from an imported seed service (content/routes.ts). */
const toService = (s: SeedService): Service => ({
  id: s.id,
  categoryId: s.category_id,
  name: s.name,
  aliases: s.aliases,
  concerns: s.concerns,
  description: s.description,
  price: s.price,
  durationLabel: s.duration_label,
  durationMin: s.duration_min,
  perArea: s.per_area,
  areas: s.areas ? { women: tuples(s.areas.women), men: tuples(s.areas.men), maxAreasPerVisit: s.areas.maxAreasPerVisit } : null,
  photo: s.photo,
  status: s.status,
  professionals: s.professionals,
  faq: s.faq,
  care: s.care,
  suitabilityArticle: s.suitability_article,
  facts: s.facts ?? null,
  steps: s._web?.visit ?? [],
  bookVia: s.book_via,
  sample: s.sample,
});
const services = seed<SeedService[]>('services').map(toService);
const concerns = seed<{ id: string; name: string; home_rank: number | null }[]>('concerns');
const blocks = seed<{ id: string; value: Record<string, unknown> }[]>('content_blocks');
const block = <T,>(id: string) => blocks.find((b) => b.id === id)!.value as T;
const layout = block<{ featured: string[]; featuredPackages: string[]; concerns: string[] }>('home_layout');
const homeBlock = block<{ hero: HomeContent['hero']; intro: NonNullable<HomeContent['intro']>; pillars: HomeContent['pillars'] }>('home');
const professionals = seed<{ id: string; name: string; title: string; photo: string }[]>('professionals');
const packages = seed<{ id: string; name: string; sessions: number; price_cents: number; regular_cents: number | null; photo: string | null }[]>('packages');
const results = seed<{ id: string; service_id: string; caption: string; before: string; after: string }[]>('results');
const pairs: Result[] = results.map((r) => ({ id: r.id, serviceId: r.service_id, caption: r.caption, before: { photo: r.before, alt: `${r.caption} before` }, after: { photo: r.after, alt: `${r.caption} after` } }));

const catalog: Catalog = {
  categories: seed<{ id: string; name: string; photo: string | null }[]>('categories').map((c) => ({ id: c.id, name: c.name, photo: c.photo })),
  concerns: concerns.map((c) => ({ id: c.id, name: c.name, homeRank: c.home_rank })),
  services,
  professionals: seed<{ id: string; name: string; title: string; bio: string; photo: string }[]>('professionals').map((p) => ({ id: p.id, name: p.name, profile: { title: p.title, bio: p.bio, photo: p.photo }, sample: false })),
};
/** What GET /v1/content/home returns after the import (HOME-SPEC §5), the seed's own words and lists. */
const seedHome = (): HomeContent => ({
  hero: homeBlock.hero,
  offers: [],
  rating: { value: 4.9, count: 324, source: 'Fresha' },
  sample: false,
  serverTime: new Date().toISOString(),
  intro: homeBlock.intro,
  pillars: homeBlock.pillars,
  sections: { rating: true, intro: true, ways: true, concerns: true, featured: true, offers: true, packages: true, howToBook: true, results: true, team: true, findUs: true },
  ways: { treatments: { count: 53, groups: 10 }, resultsTile: true },
  concerns: layout.concerns.map((id) => ({ id, name: concerns.find((c) => c.id === id)!.name })),
  featured: layout.featured.map((id) => services.find((s) => s.id === id)!),
  featuredPackages: layout.featuredPackages.map((id) => {
    const k = packages.find((p) => p.id === id)!;
    return { id: k.id, name: k.name, sessions: k.sessions, priceCents: k.price_cents, saveCents: k.regular_cents ? k.regular_cents - k.price_cents : null, photo: k.photo };
  }),
  payWays: { depositCAD: 25, depositMethods: ['etransfer'], payInFull: true, financingFromCAD: 500 },
  team: professionals.map((p) => ({ id: p.id, name: p.name, title: p.title, photo: p.photo })),
  findUs: {
    photo: 'media:findus-1',
    alt: 'The plaza entrance at 555 6th Street',
    address: '555 6th St #132, New Westminster, BC V3L 5H1',
    directions: 'We’re inside the plaza at 555 6th St, near Planet Fitness and beside Mobile Zone.',
    hours: ['Mon to Fri · 10 am to 6 pm', 'Sat · 9 am to 4 pm'],
    parking: 'Free 2-hour parking on all 3 levels of the parkade.',
    phone: '778-922-6778',
    directionsUrl: 'https://maps.app.goo.gl/N66CdiaaWW9nofv77',
  },
});

let home: HomeContent;
let shownPairs: Result[];
beforeEach(async () => {
  await AsyncStorage.clear();
  home = seedHome();
  shownPairs = pairs;
  global.fetch = jest.fn(async (url: string) => {
    const path = url.replace('http://api.test', '');
    const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
    if (path === '/v1/content/home') return json(200, home);
    if (path === '/v1/catalog') return json(200, catalog);
    if (path === '/v1/results') return json(200, { results: shownPairs });
    if (path === '/v1/support') return json(200, { articles: [], askTopics: [] });
    return json(404, { error: { code: 'not_found', message: 'not found', requestId: 'r' } });
  }) as unknown as typeof fetch;
});

const headerTexts = () => screen.getAllByRole('header').map((h) => [h.props.children].flat().join(''));

describe('HOM-01 guest home with the clinic seed (HOME-SPEC §1, §6)', () => {
  it('with the seed, the sections render in the fixed order', async () => {
    renderRouter(APP_DIR, { initialUrl: '/home' });
    expect(await screen.findByText('Feel your best.')).toBeTruthy();
    expect(await screen.findByText('Meet the team')).toBeTruthy();
    const expected = ['Feel your best.', 'Welcome to Nano Beauty Star', 'Find your way', 'What would you like to work on?', 'Popular treatments', 'Packages', 'How booking works', 'Meet the team', 'Find us'];
    expect(headerTexts().filter((h) => expected.includes(h))).toEqual(expected);
    // Hero: eyebrow, accent line, rating, Book a visit and See all prices.
    expect(screen.getByText('Medical spa · New Westminster, BC')).toBeTruthy();
    expect(screen.getByLabelText('Rated 4.9 out of 5 from 324 reviews on Fresha')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Book a visit' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'See all prices' })).toBeTruthy();
    // Counts are computed by the API; packages show the saving; step 2 lists the three ways to pay from settings.
    expect(screen.getByRole('button', { name: 'Treatments, 53 treatments in 10 groups' })).toBeTruthy();
    expect(screen.getByText('Save $90 on 6 single visits')).toBeTruthy();
    expect(screen.getByLabelText('$25 deposit. By Interac e-Transfer. Pay the rest at the clinic.')).toBeTruthy();
    expect(screen.getByLabelText('Pay over time. Klarna or Affirm, from $500.')).toBeTruthy();
  });

  it('the concern chips read Pigmentation, Skin tightening, Unwanted hair, Fine lines, Acne and scars, Brows and lashes (R5-HOM-2)', async () => {
    const router = renderRouter(APP_DIR, { initialUrl: '/home' });
    const names = ['Pigmentation', 'Skin tightening', 'Unwanted hair', 'Fine lines', 'Acne and scars', 'Brows and lashes'];
    expect(await screen.findByRole('button', { name: 'Pigmentation' })).toBeTruthy();
    const chips = screen.getAllByRole('button').map((b) => b.props.accessibilityLabel as string | undefined).filter((l): l is string => !!l && names.includes(l));
    expect(chips).toEqual(names);
    fireEvent.press(screen.getAllByRole('button', { name: 'Skin tightening' })[0]!);
    await waitFor(() => expect(router.getPathname()).toBe('/treatments/list'));
    expect(router.getSearchParams()).toMatchObject({ concern: 'loose-skin' });
  });

  it('with the seed, the Results tile, the Results section and the team photos show; every pair off in STF-48 swaps the tile to Gift cards', async () => {
    let view = renderRouter(APP_DIR, { initialUrl: '/home' });
    const results = await screen.findByRole('button', { name: 'Results, Before and after photos' });
    expect(screen.queryByText('Gift cards')).toBeNull();
    // All four consented: a photo tile each, opening TRT-06.
    expect(screen.getByRole('button', { name: 'Nazanin (Naz), Founder and senior aesthetician' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Anna, Registered Nurse' })).toBeTruthy();
    fireEvent.press(results);
    await waitFor(() => expect(view.getPathname()).toBe('/results'));
    view.unmount();

    // Every pair off (the API then turns the Results section off) and a professional without consent.
    home = { ...seedHome(), sections: { ...seedHome().sections!, results: false }, ways: { treatments: { count: 53, groups: 10 }, resultsTile: false }, team: seedHome().team.map((m) => ({ ...m, photo: null })) };
    await AsyncStorage.clear();
    view = renderRouter(APP_DIR, { initialUrl: '/home' });
    const gift = await screen.findByRole('button', { name: 'Gift cards, Send one by text' });
    expect(screen.queryByRole('button', { name: 'Results, Before and after photos' })).toBeNull();
    // Names and roles only, no photo and no profile link.
    expect(screen.getByText('Founder and senior aesthetician')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Nazanin (Naz), Founder and senior aesthetician' })).toBeNull();
    fireEvent.press(gift);
    await waitFor(() => expect(view.getPathname()).toBe('/wallet/gift/design'));
  });

  it('a section turned off in STF-34 or left empty is left out; with prepay off "How booking works" has two steps', async () => {
    home = { ...seedHome(), sections: { ...seedHome().sections!, intro: false, concerns: false }, featuredPackages: [], payWays: null };
    renderRouter(APP_DIR, { initialUrl: '/home' });
    expect(await screen.findByText('How booking works')).toBeTruthy();
    expect(screen.queryByText('Welcome to Nano Beauty Star')).toBeNull();
    expect(screen.queryByText('What would you like to work on?')).toBeNull();
    expect(screen.queryByText('All packages')).toBeNull();
    expect(screen.queryByText('Pay your way')).toBeNull();
    expect(screen.getByText('Two steps: choose your treatments, then pick your time.')).toBeTruthy();
    expect(screen.getByLabelText('Step 2')).toBeTruthy();
    expect(screen.queryByLabelText('Step 3')).toBeNull();
  });
});

describe('Directions open clinic.directionsUrl (QA-GATE B)', () => {
  it('Home "Find us" Directions and Call', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    renderRouter(APP_DIR, { initialUrl: '/home' });
    fireEvent.press(await screen.findByRole('button', { name: 'Directions' }));
    expect(open).toHaveBeenCalledWith('https://maps.app.goo.gl/N66CdiaaWW9nofv77');
    fireEvent.press(screen.getByRole('button', { name: 'Call' }));
    expect(open).toHaveBeenCalledWith('tel:7789226778');
    open.mockRestore();
  });

  it('Support (SUP-01) Directions', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    renderRouter(APP_DIR, { initialUrl: '/support' });
    fireEvent.press(await screen.findByText('Directions'));
    expect(open).toHaveBeenCalledWith('https://maps.app.goo.gl/N66CdiaaWW9nofv77');
    open.mockRestore();
  });
});

describe('TRT-05 one scroll with the 12D HIFU seed (D-QA-70, QA-GATE D)', () => {
  it('facts, 11 areas (4 + "See all 11 areas", up to 3 in one visit), 4 steps, 5 FAQs with the first open and the Results row (3 HIFU pairs)', async () => {
    const router = renderRouter(APP_DIR, { initialUrl: '/treatments/svc_hifu' });
    expect(await screen.findByText('12D HIFU')).toBeTruthy();
    // Ways-to-pay line from settings: 12D HIFU has fixed areas up to $750, so Pay over time is named.
    expect(screen.getByText('Pay a $25 deposit, pay in full, or pay over time with Klarna or Affirm.')).toBeTruthy();
    for (const fact of ['Session time: 15 to 45 min', 'Discomfort: Mild', 'Sessions: 1 to 3', 'Downtime: Little to none']) expect(screen.getByLabelText(fact)).toBeTruthy();
    expect(screen.getByText('Areas and prices')).toBeTruthy();
    for (const area of ['Full face', 'Face and neck', 'Lower face, under the cheeks', 'Double chin']) expect(screen.getByText(area)).toBeTruthy();
    expect(screen.queryByText('Abdomen')).toBeNull();
    expect(screen.getByText('$750')).toBeTruthy();
    expect(screen.getByText('Up to 3 areas in one visit')).toBeTruthy();
    for (const n of [1, 2, 3, 4]) expect(screen.getAllByLabelText(new RegExp(`^${n}\\. `)).length).toBeGreaterThan(0);
    expect(screen.getByLabelText('4. Back to your day. Most people return to normal activities after treatment.')).toBeTruthy();
    expect(await screen.findByText('3 12D HIFU results, shared with consent')).toBeTruthy();
    expect(screen.getByText('Questions about 12D HIFU')).toBeTruthy();
    const faq = services.find((s) => s.id === 'svc_hifu')!.faq;
    expect(faq).toHaveLength(5);
    for (const q of faq) expect(screen.getByText(q.q)).toBeTruthy();
    // FAQ: the first answer is open, the others closed (as built).
    expect(screen.getByText(faq[0]!.a)).toBeTruthy();
    expect(screen.queryByText(faq[1]!.a)).toBeNull();
    // One scroll, in the D-QA-70 order: facts, areas, What to expect, Before and after, FAQ, related rows.
    const order = ['Discomfort', 'Areas and prices', 'What to expect', 'Before and after', 'Questions about 12D HIFU', 'Who performs it'];
    const texts = screen.UNSAFE_root.findAll((n) => typeof n.props.children === 'string' && order.includes(n.props.children) && (n.type as unknown) === 'Text').map((n) => n.props.children as string);
    expect([...new Set(texts)]).toEqual(order);
    expect(screen.getByRole('button', { name: 'Choose areas' })).toBeTruthy();
    fireEvent.press(screen.getByText('See all 11 areas'));
    await waitFor(() => expect(router.getPathname()).toBe('/book/areas'));
  });
});
