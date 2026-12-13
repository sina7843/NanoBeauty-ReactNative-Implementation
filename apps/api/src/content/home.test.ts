import {
  HOME_SECTION_KEYS,
  attemptSchema,
  etransferStartSchema,
  homeContentSchema,
  homeLayoutSchema,
  homeLayoutUpdateSchema,
  homeLayoutViewSchema,
  orderSchema,
  otpVerifyResponseSchema,
  staffHomeSchema,
  type BasketItem,
} from '@nano/contracts';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from '../app';
import { openDb } from '../db';
import { createDevIntegrations } from '../integrations';
import { migrate } from '../migrate';
import { onboard } from '../testOnboard';
import { hoursLines, normalizeSections } from './home';
import { importClinic } from './importClinic';

// NANO-17 phase 3: HOME-SPEC §6 (contracts, guest Home, staff Home) and QA-GATE section D, on the API.
const DIR = fileURLToPath(new URL('../../../../content/clinic-2026-12/', import.meta.url));
const OLIVIA = ['6045550141', '+16045550141'] as const; // Owner
const FARAH = ['6045550140', '+16045550140'] as const; // Front desk
const SAM = ['6045550142', '+16045550142'] as const; // Editor
const MARIA = ['6045550123', '+16045550123'] as const;
const NINA = ['6045550171', '+16045550171'] as const;
const EMMA = ['6045550125', '+16045550125'] as const;
const LEILA = ['6045550124', '+16045550124'] as const;
const HIFU_FULL_FACE: BasketItem = { serviceId: 'svc_hifu', areas: { set: 'women', names: ['Full face'] } };
const HIFU_FACE_NECK: BasketItem = { serviceId: 'svc_hifu', areas: { set: 'women', names: ['Face and neck'] } };

let close: (() => Promise<unknown>) | undefined;
afterEach(async () => {
  await close?.();
  close = undefined;
});

async function setup({ seed = true, fresha = false } = {}) {
  const db = await openDb(process.env.TEST_DATABASE_URL);
  await migrate(db);
  // Monday 14 Dec 2026, 10:00 am in the clinic.
  const clock = { t: Date.parse('2026-12-14T18:00:00Z') };
  const dev = createDevIntegrations({ now: () => clock.t, freshaBookingUrl: 'https://www.fresha.com/book-now/nano-beauty', sampleFresha: fresha });
  const app = buildApp({ config: { NODE_ENV: 'test', LOG_LEVEL: 'silent' }, db, integrations: dev.integrations, auth: { now: () => clock.t, devOtpSink: dev.otpSink } });
  close = () => app.close();
  const req = (method: 'GET' | 'POST' | 'PUT', url: string, token?: string, payload?: object) =>
    app.inject({ method, url, ...(payload ? { payload } : {}), headers: token ? { authorization: `Bearer ${token}` } : {} });
  async function signIn([phone, e164]: readonly [string, string], { name, role }: { name?: [string, string]; role?: string } = {}) {
    clock.t += 31_000;
    const { challengeId } = (await req('POST', '/v1/auth/otp/start', undefined, { phone })).json();
    const token = otpVerifyResponseSchema.parse((await req('POST', '/v1/auth/otp/verify', undefined, { challengeId, code: dev.otpSink.get(e164)! })).json()).accessToken;
    if (name) await db.query('UPDATE customers SET first_name = $2, last_name = $3 WHERE phone_e164 = $1', [e164, name[0], name[1]]);
    await onboard(db, e164);
    if (role) await db.query(`INSERT INTO staff_roles (customer_id, role) SELECT id, $2 FROM customers WHERE phone_e164 = $1 ON CONFLICT DO NOTHING`, [e164, role]);
    return token;
  }
  const olivia = await signIn(OLIVIA, { name: ['Olivia', 'P'], role: 'Owner' });
  if (seed) await importClinic(db, { dir: DIR, ownerPhone: OLIVIA[0], now: () => clock.t });
  const home = async () => homeContentSchema.parse((await req('GET', '/v1/content/home')).json());
  const layout = async (token = olivia) => homeLayoutViewSchema.parse((await req('GET', '/v1/staff/home-layout', token)).json());
  return { db, dev, clock, req, signIn, olivia, home, layout };
}

describe('HOME-SPEC §5 contracts', () => {
  it('homeLayoutSchema rejects unknown keys and more than 8 featured; an older client’s {offers, ratingLine} still parses', () => {
    const base = { offers: [], ratingLine: true };
    expect(homeLayoutSchema.safeParse(base).success).toBe(true);
    expect(homeLayoutSchema.safeParse({ ...base, banner: 'x' }).success).toBe(false);
    expect(homeLayoutSchema.safeParse({ ...base, sections: [{ key: 'rating', on: true, locked: true }] }).success).toBe(false);
    expect(homeLayoutSchema.safeParse({ ...base, sections: [{ key: 'gallery', on: true }] }).success).toBe(false);
    expect(homeLayoutSchema.safeParse({ ...base, sections: [{ key: 'intro', on: true }, { key: 'intro', on: false }] }).success).toBe(false);
    expect(homeLayoutSchema.safeParse({ ...base, featured: Array.from({ length: 8 }, (_, i) => `svc_${i}`) }).success).toBe(true);
    expect(homeLayoutSchema.safeParse({ ...base, featured: Array.from({ length: 9 }, (_, i) => `svc_${i}`) }).success).toBe(false);
    expect(homeLayoutSchema.safeParse({ ...base, featuredPackages: ['a', 'b', 'c'] }).success).toBe(false);
    expect(homeLayoutSchema.safeParse({ ...base, concerns: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] }).success).toBe(false);
    expect(homeLayoutSchema.safeParse({ ...base, hero: { photo: null, title: 'x'.repeat(41), subtitle: 'ok', alt: 'ok' } }).success).toBe(false);
    expect(homeLayoutSchema.safeParse({ ...base, hero: { photo: null, title: 'ok', subtitle: 'x'.repeat(61), alt: 'ok' } }).success).toBe(false);
    expect(homeLayoutSchema.safeParse({ ...base, hero: { photo: null, title: 'ok', subtitle: 'ok', alt: ' ' } }).success).toBe(false);
    expect(homeLayoutUpdateSchema.safeParse({ ...base, version: 1, extra: true }).success).toBe(false);
    // An older app's cached Home (no NANO-17 fields) still parses.
    expect(homeContentSchema.parse({ hero: { title: 'T', subtitle: 'S', photo: null, alt: '' }, offers: [], rating: null, sample: false, serverTime: '2026-12-14T18:00:00.000Z' })).toMatchObject({ featured: [], team: [], concerns: [] });
  });

  it('normalizeSections: fixed order, locked keys forced on, Results off without consent, rating from the settings line', () => {
    const allOff = HOME_SECTION_KEYS.map((key) => ({ key, on: false }));
    const out = normalizeSections([...allOff].reverse(), { resultsConsent: false, rating: true });
    expect(out.map((s) => s.key)).toEqual([...HOME_SECTION_KEYS]);
    expect(out.filter((s) => s.on).map((s) => s.key)).toEqual(['rating', 'ways', 'howToBook', 'findUs']);
    expect(normalizeSections([{ key: 'results', on: true }], { resultsConsent: true }).find((s) => s.key === 'results')!.on).toBe(true);
    expect(normalizeSections(undefined, { resultsConsent: false }).every((s) => s.on === (s.key !== 'results'))).toBe(true);
  });

  it('hoursLines: runs of days with the same hours, Monday first', () => {
    const weekly = [6, 1, 2, 3, 4, 5].map((day) => ({ day, opens: day === 6 ? '09:00' : '10:00', closes: day === 6 ? '16:00' : '18:00' }));
    expect(hoursLines(weekly)).toEqual(['Mon to Fri · 10 am to 6 pm', 'Sat · 9 am to 4 pm']);
    expect(hoursLines([{ day: 3, opens: '09:30', closes: '12:00' }])).toEqual(['Wed · 9:30 am to 12 pm']);
  });
});

describe('HOM-01 guest Home from the clinic seed (HOME-SPEC §1)', () => {
  it('with the seed: every section in order, counts computed, concern chips, 6 popular treatments, 2 packages with savings, team photos, Find us and the Results tile', async () => {
    const t = await setup();
    const h = await t.home();
    expect(Object.keys(h.sections!)).toEqual([...HOME_SECTION_KEYS]);
    expect(Object.values(h.sections!).every(Boolean)).toBe(true);
    expect(h.hero).toMatchObject({ eyebrow: 'Medical spa · New Westminster, BC', title: 'Feel your best.', subtitle: 'Expert care, planned around you' });
    expect(h.hero.photo).toMatch(/^media:[0-9a-f-]{36}$/);
    expect(h.rating).toEqual({ value: 4.9, count: 324, source: 'Fresha' });
    expect(h.intro?.title).toBe('Welcome to Nano Beauty Star');
    expect(h.pillars.map((p) => p.title)).toEqual(['Non-surgical treatments', 'Personalized plans', 'Medical expertise', 'Clear guidance']);
    // "53 treatments in 10 groups", computed from the live catalogue.
    expect(h.ways).toEqual({ treatments: { count: 53, groups: 10 }, resultsTile: true });
    // R5-HOM-2: the chips read the clinic's names in the clinic's order (loose-skin is "Skin tightening").
    expect(h.concerns.map((c) => c.name)).toEqual(['Pigmentation', 'Skin tightening', 'Unwanted hair', 'Fine lines', 'Acne and scars', 'Brows and lashes']);
    expect(h.featured.map((s) => s.id)).toEqual(['svc_hifu', 'svc_laser', 'svc_hydrafacial', 'svc_rf', 'svc_antiwrinkle', 'svc_lip_blush']);
    expect(h.featuredPackages.map(({ id, sessions, priceCents, saveCents }) => ({ id, sessions, priceCents, saveCents }))).toEqual([
      { id: 'pkg_laser_underarms_6', sessions: 6, priceCents: 33000, saveCents: 9000 },
      { id: 'pkg_sqt_4', sessions: 4, priceCents: 129900, saveCents: 10100 },
    ]);
    // All four consented (13 Dec 2026): a photo each, name and role.
    expect(h.team).toHaveLength(4);
    expect(h.team.every((m) => m.photo?.startsWith('media:') && m.title)).toBe(true);
    expect(h.findUs).toMatchObject({
      address: '555 6th St #132, New Westminster, BC V3L 5H1',
      phone: '778-922-6778',
      directionsUrl: 'https://maps.app.goo.gl/N66CdiaaWW9nofv77',
      hours: ['Mon to Fri · 10 am to 6 pm', 'Sat · 9 am to 4 pm'],
    });
    expect(h.findUs!.photo).toMatch(/^media:/);
    // Prepay is off until the Owner turns it on in STF-46: no step 2 in "How booking works".
    expect(h.payWays).toBeNull();
  });

  it('How booking works step 2 is built from the prepay settings: $25 by e-Transfer, pay in full, pay over time from $500', async () => {
    const t = await setup();
    await t.db.exec(`UPDATE app_settings SET settings = jsonb_set(settings, '{bookingMode}', '"handoff"') WHERE id = 1;`);
    await t.db.query(`UPDATE app_settings SET settings = jsonb_set(settings, '{paymentMethods}', $1::jsonb) WHERE id = 1`, [JSON.stringify({ card: true, applePay: true, googlePay: true, klarna: true, affirm: true })]);
    await t.db.query(`UPDATE app_settings SET settings = jsonb_set(settings, '{prepay}', (settings->'prepay') || $1::jsonb) WHERE id = 1`, [
      JSON.stringify({ enabled: true, etransfer: { enabled: true, email: 'hi@nanobeautystar.com', gate: 'none', expireDays: 1 } }),
    ]);
    expect((await t.home()).payWays).toEqual({ depositCAD: 25, depositMethods: ['etransfer'], payInFull: true, financingFromCAD: 500 });
    await t.db.query(`UPDATE app_settings SET settings = jsonb_set(settings, '{prepay,financing,enabled}', 'false') WHERE id = 1`);
    await t.db.query(`UPDATE app_settings SET settings = jsonb_set(settings, '{prepay,payInFull,enabled}', 'false') WHERE id = 1`);
    expect((await t.home()).payWays).toEqual({ depositCAD: 25, depositMethods: ['etransfer'], payInFull: false, financingFromCAD: null });
  });

  it('STF-48: a pair turned off leaves RES-01 and Home keeps the Results tile; every pair off swaps the tile to Gift cards and turns the Results section off', async () => {
    const t = await setup();
    const results = async () => (await t.req('GET', '/v1/results')).json().results.map((r: { id: string }) => r.id) as string[];
    const consent = (id: string, on: boolean) => t.req('PUT', `/v1/staff/results/${id}/consent`, t.olivia, { consent: on });
    expect(await results()).toContain('ba-hifu-jaw');
    expect((await consent('ba-hifu-jaw', false)).statusCode).toBe(200);
    expect(await results()).not.toContain('ba-hifu-jaw');
    expect((await t.home()).ways!.resultsTile).toBe(true);
    for (const id of await results()) expect((await consent(id, false)).statusCode).toBe(200);
    const h = await t.home();
    expect(h.sections!.results).toBe(false);
    expect(h.ways!.resultsTile).toBe(false);
    // STF-34: the Results tile locks as "Needs consent".
    expect((await t.layout()).resultsConsent).toBe(false);
  });
});

describe('STF-34 Home layout (HOME-SPEC §4, §5)', () => {
  it('the API forces ways, howToBook and findUs on, and results off while no pair has consent; ratingLine follows sections.rating', async () => {
    const t = await setup({ seed: false });
    const view = await t.layout();
    expect(view.resultsConsent).toBe(false);
    const off = HOME_SECTION_KEYS.map((key) => ({ key, on: false }));
    const saved = homeLayoutViewSchema.parse((await t.req('PUT', '/v1/staff/home-layout', t.olivia, { version: view.version, offers: [], ratingLine: true, sections: off })).json());
    expect(saved.draft!.sections!.filter((s) => s.on).map((s) => s.key)).toEqual(['ways', 'howToBook', 'findUs']);
    expect(saved.draft!.ratingLine).toBe(false);
    const withResults = HOME_SECTION_KEYS.map((key) => ({ key, on: true }));
    const again = homeLayoutViewSchema.parse((await t.req('PUT', '/v1/staff/home-layout', t.olivia, { version: view.version, offers: [], ratingLine: false, sections: withResults })).json());
    expect(again.draft!.sections!.find((s) => s.key === 'results')!.on).toBe(false);
    expect(again.draft!.ratingLine).toBe(true);
    // Unknown keys and a ninth treatment are refused before anything is saved.
    expect((await t.req('PUT', '/v1/staff/home-layout', t.olivia, { version: view.version, offers: [], ratingLine: true, banner: 'x' })).statusCode).toBe(400);
    expect((await t.req('PUT', '/v1/staff/home-layout', t.olivia, { version: view.version, offers: [], ratingLine: true, featured: Array.from({ length: 9 }, () => 'svc_hifu') })).statusCode).toBe(400);
  });

  it('publish writes the sections, Popular treatments and hero to Home; only live treatments and an active photo can be chosen', async () => {
    const t = await setup();
    const view = await t.layout();
    expect(view.sections.every((s) => s.on)).toBe(true);
    expect(view.featured).toHaveLength(6);
    expect(view.resultsConsent).toBe(true);
    const put = (body: object) => t.req('PUT', '/v1/staff/home-layout', t.olivia, { version: view.version, offers: view.offers, ratingLine: true, ...body });
    expect((await put({ featured: ['svc_hifu', 'svc_new_01'] })).json()).toMatchObject({ error: { field: 'featured' } });
    const [draftPhoto] = await t.db.query<{ id: string }>(`UPDATE media SET status = 'draft' WHERE key = 'ba-hifu-jaw-after' RETURNING id::text AS id`);
    const refused = await put({ hero: { photo: `media:${draftPhoto!.id}`, title: 'Feel your best.', subtitle: 'Expert care', alt: 'The clinic' } });
    expect(refused.statusCode).toBe(409);
    expect(refused.json()).toMatchObject({ error: { field: 'hero.photo' } });
    const [room] = await t.db.query<{ id: string }>(`SELECT id::text AS id FROM media WHERE key = 'clinic-treatment-room' AND status = 'active'`);
    const sections = view.sections.map((s) => ({ ...s, on: s.key !== 'intro' && s.key !== 'team' }));
    const hero = { photo: `media:${room!.id}`, title: 'Feel your best.', subtitle: 'Care that fits your day', alt: 'The treatment room' };
    expect((await put({ sections, featured: ['svc_rf', 'svc_hifu'], hero })).statusCode).toBe(200);
    // Save draft never goes live.
    expect((await t.home()).hero.subtitle).toBe('Expert care, planned around you');
    const live = homeLayoutViewSchema.parse((await t.req('POST', '/v1/staff/home-layout/publish', t.olivia, { version: view.version })).json());
    expect(live.draft).toBeNull();
    expect(live.version).toBeGreaterThan(view.version);
    const h = await t.home();
    expect(h.sections).toMatchObject({ intro: false, team: false, ways: true });
    expect(h.featured.map((s) => s.id)).toEqual(['svc_rf', 'svc_hifu']);
    expect(h.hero).toMatchObject({ eyebrow: 'Medical spa · New Westminster, BC', subtitle: 'Care that fits your day', alt: 'The treatment room', photo: hero.photo });
    const [audit] = await t.db.query<{ new_value: string }>(`SELECT new_value FROM audit_entries WHERE item = 'home' AND field = 'featured'`);
    expect(JSON.parse(audit!.new_value)).toEqual(['svc_rf', 'svc_hifu']);
  });
});

/**
 * STF-01 fixtures: Maria paid $550.00 in full for 12D HIFU · Full face and has a visit today at 2:30 pm; Nina paid
 * $750.00 over time 3 days ago and hasn't booked; Emma's e-Transfer was sent 27 h ago and Leila's 2 h ago.
 */
async function staffFixtures(t: Awaited<ReturnType<typeof setup>>) {
  await t.db.exec(`UPDATE app_settings SET settings = jsonb_set(settings, '{bookingMode}', '"handoff"') WHERE id = 1;`);
  await t.db.query(`UPDATE app_settings SET settings = jsonb_set(settings, '{paymentMethods}', $1::jsonb) WHERE id = 1`, [JSON.stringify({ card: true, applePay: true, googlePay: true, klarna: true, affirm: true })]);
  await t.db.query(`UPDATE app_settings SET settings = jsonb_set(settings, '{prepay}', (settings->'prepay') || $1::jsonb) WHERE id = 1`, [
    JSON.stringify({ enabled: true, remindUnbookedDays: 1, etransfer: { enabled: true, email: 'hi@nanobeautystar.com', gate: 'none', expireDays: 3 } }),
  ]);
  let keys = 0;
  const key = () => `staff-home-${++keys}`;
  const pay = async (token: string, items: BasketItem[], plan: 'full' | 'financed', method: 'card' | 'klarna') => {
    const o = orderSchema.parse((await t.req('POST', '/v1/prepay/orders', token, { items, plan, idempotencyKey: key() })).json());
    const a = attemptSchema.parse((await t.req('POST', `/v1/orders/${o.id}/attempts`, token, { method, idempotencyKey: key() })).json());
    if (method === 'card') expect((await t.req('POST', `/v1/payments/attempts/${a.id}/confirm`, token, { paymentToken: 'tok_visa' })).json()).toMatchObject({ status: 'succeeded' });
    else {
      const [{ provider_ref }] = (await t.db.query<{ provider_ref: string }>('SELECT provider_ref FROM payment_attempts WHERE id = $1', [a.id])) as [{ provider_ref: string }];
      t.dev.paymentControl.settle(provider_ref, 'succeeded');
      expect((await t.req('GET', `/v1/payments/attempts/${a.id}`, token)).json()).toMatchObject({ status: 'succeeded' });
    }
  };
  const etransfer = async (token: string) => {
    const o = orderSchema.parse((await t.req('POST', '/v1/prepay/orders', token, { items: [], plan: 'deposit', idempotencyKey: key() })).json());
    const { reference } = etransferStartSchema.parse((await t.req('POST', `/v1/prepay/orders/${o.id}/etransfer`, token, {})).json());
    expect((await t.req('POST', `/v1/prepay/etransfer/${reference}/sent`, token, {})).statusCode).toBe(200);
  };
  // Monday 14 Dec: Nina pays over time and Emma sends her e-Transfer.
  const nina = await t.signIn(NINA, { name: ['Nina', 'Patel'] });
  await pay(nina, [HIFU_FACE_NECK], 'financed', 'klarna');
  const emma = await t.signIn(EMMA, { name: ['Emma', 'Wilson'] });
  await etransfer(emma);
  // Thursday 17 Dec, 8 am in the clinic: Leila sends hers, Maria pays in full.
  t.clock.t = Date.parse('2026-12-17T16:00:00Z');
  const leila = await t.signIn(LEILA, { name: ['Leila', 'Karimi'] });
  await etransfer(leila);
  const maria = await t.signIn(MARIA, { name: ['Maria', 'Chen'] });
  await pay(maria, [HIFU_FULL_FACE], 'full', 'card');
  const [m] = await t.db.query<{ id: string }>('SELECT id FROM customers WHERE phone_e164 = $1', [MARIA[1]]);
  const at = new Date(t.clock.t).toISOString();
  await t.db.query(
    `INSERT INTO visits (customer_id, external_ref, source, service_name, starts_at, status, synced_at, first_seen_at) VALUES ($1, 'FR-HOME-1', 'fresha_sync', '12D HIFU', $2, 'confirmed', $3, $3)`,
    [m!.id, '2026-12-17T22:30:00Z', at],
  );
  // Now: Thursday 10 am in the clinic; Maria's visit is at 2:30 pm. Staff sign in now (15-minute access tokens).
  t.clock.t = Date.parse('2026-12-17T18:00:00Z');
  return { mariaVisit: '2026-12-17T22:30:00.000Z' };
}

describe('STF-01 GET /v1/staff/home (HOME-SPEC §3)', () => {
  it('Owner: Today KPIs and every Needs-you row, Missing photos · 9 and Clinic details · 2', async () => {
    const t = await setup({ fresha: true });
    const { mariaVisit } = await staffFixtures(t);
    const olivia = await t.signIn(OLIVIA);
    const res = staffHomeSchema.parse((await t.req('GET', '/v1/staff/home', olivia)).json());
    expect(res.kpis).toEqual([
      { key: 'visitsToday', value: 1 },
      { key: 'etransfersPending', value: 2 },
      { key: 'paidAheadCAD', value: 550 },
    ]);
    expect(res.needs.map((n) => [n.key, n.count])).toEqual([
      ['etransfers', 2],
      ['applyAtCheckout', 1],
      ['paidNotBooked', 1],
      ['missingPhotos', 9],
      ['clinicDetails', 2],
    ]);
    expect(res.needs[0]).toMatchObject({ overdueName: 'Emma Wilson' });
    expect(res.needs[1]!.first).toMatchObject({ name: 'Maria Chen', amountCAD: 550, plan: 'full', visitAt: mariaVisit });
    expect(res.needs[2]).toMatchObject({ remindDays: 1 });
  }, 120_000);

  it('Front desk: the payment rows and KPIs, no Missing photos or Clinic details; e-Transfers stays at 0 as Done, other rows hide at 0', async () => {
    const t = await setup();
    const farah = await t.signIn(FARAH, { name: ['Farah', 'K'], role: 'Front desk' });
    const empty = staffHomeSchema.parse((await t.req('GET', '/v1/staff/home', farah)).json());
    expect(empty.needs.map((n) => [n.key, n.count])).toEqual([['etransfers', 0]]);
    // No Fresha read-back: the Visits today tile is left out.
    expect(empty.kpis).toEqual([
      { key: 'etransfersPending', value: 0 },
      { key: 'paidAheadCAD', value: 0 },
    ]);
    await staffFixtures(t);
    const res = staffHomeSchema.parse((await t.req('GET', '/v1/staff/home', await t.signIn(FARAH))).json());
    expect(res.needs.map((n) => [n.key, n.count])).toEqual([
      ['etransfers', 2],
      ['applyAtCheckout', 1],
      ['paidNotBooked', 1],
    ]);
    expect(res.kpis.map((k) => k.key)).toEqual(['etransfersPending', 'paidAheadCAD']);
  }, 120_000);

  it('Editor: Drafts waiting, Need a photo and Live treatments; only Missing photos · 9 in Needs you', async () => {
    const t = await setup();
    await staffFixtures(t);
    const sam = await t.signIn(SAM, { name: ['Sam', 'E'], role: 'Editor' });
    const res = staffHomeSchema.parse((await t.req('GET', '/v1/staff/home', sam)).json());
    expect(res.kpis).toEqual([
      { key: 'draftsWaiting', value: 0 },
      { key: 'needPhoto', value: 9 },
      { key: 'liveTreatments', value: 53 },
    ]);
    expect(res.needs.map((n) => [n.key, n.count])).toEqual([['missingPhotos', 9]]);
    // A customer is refused.
    const maria = await t.signIn(MARIA);
    expect((await t.req('GET', '/v1/staff/home', maria)).statusCode).toBe(403);
  }, 120_000);
});
