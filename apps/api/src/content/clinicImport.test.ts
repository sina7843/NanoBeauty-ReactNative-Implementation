import { catalogSchema, contentFlagSchema, otpVerifyResponseSchema, resultsResponseSchema, staffResultSchema, staffServiceSchema } from '@nano/contracts';
import { readdirSync, readFileSync } from 'node:fs';
import { copyFile, mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { buildApp } from '../app';
import { openDb } from '../db';
import { createDevIntegrations } from '../integrations';
import { migrate } from '../migrate';
import { onboard } from '../testOnboard';
import { importClinic, weeklyHours } from './importClinic';

// NANO-17 phase 1: CONTENT-IMPORT §8 and QA-GATE section B.
const DIR = fileURLToPath(new URL('../../../../content/clinic-2026-12/', import.meta.url));
const seedJson = <T>(name: string) => JSON.parse(readFileSync(join(DIR, 'seed', `${name}.json`), 'utf8')) as T;
const OWNER = ['7785550111', '+17785550111'] as const;
const EDITOR = ['7785550122', '+17785550122'] as const;
const MARIA = ['6045550123', '+16045550123'] as const;
const CONTACT = ['svc_phone_consult', 'svc_laser_consult', 'svc_antiwrinkle_consult', 'svc_antiwrinkle_followup'];

let close: (() => Promise<unknown>) | undefined;
afterEach(async () => {
  await close?.();
  close = undefined;
});

async function setup() {
  const db = await openDb(process.env.TEST_DATABASE_URL);
  await migrate(db);
  const clock = { t: Date.parse('2026-12-14T18:00:00Z') };
  const dev = createDevIntegrations({ now: () => clock.t, freshaBookingUrl: 'https://www.fresha.com/book-now/nano-beauty' });
  const app = buildApp({ config: { NODE_ENV: 'test', LOG_LEVEL: 'silent' }, db, integrations: dev.integrations, auth: { now: () => clock.t, devOtpSink: dev.otpSink } });
  close = () => app.close();
  const req = (method: 'GET' | 'POST' | 'PUT', url: string, token?: string, payload?: object) =>
    app.inject({ method, url, ...(payload ? { payload } : {}), headers: token ? { authorization: `Bearer ${token}` } : {} });
  async function signIn(phone: string, e164: string, role?: string) {
    clock.t += 31_000;
    if (role) {
      await db.query(`INSERT INTO customers (phone_e164, first_name) VALUES ($1, $2) ON CONFLICT (phone_e164) DO NOTHING`, [e164, role]);
      await db.query(`INSERT INTO staff_roles (customer_id, role) SELECT id, $2 FROM customers WHERE phone_e164 = $1 ON CONFLICT DO NOTHING`, [e164, role]);
    }
    const { challengeId } = (await req('POST', '/v1/auth/otp/start', undefined, { phone })).json();
    const token = otpVerifyResponseSchema.parse((await req('POST', '/v1/auth/otp/verify', undefined, { challengeId, code: dev.otpSink.get(e164)! })).json()).accessToken;
    await onboard(db, e164);
    return token;
  }
  const count = async (sql: string) => Number((await db.query<{ n: string }>(`SELECT (${sql})::text AS n`))[0]!.n);
  const owner = await signIn(...OWNER, 'Owner');
  const run = (dryRun = false) => importClinic(db, { dir: DIR, ownerPhone: OWNER[0], dryRun, now: () => clock.t });
  const catalog = async () => catalogSchema.parse((await req('GET', '/v1/catalog')).json());
  const results = async () => resultsResponseSchema.parse((await req('GET', '/v1/results')).json()).results;
  return { db, clock, req, signIn, count, owner, run, catalog, results };
}

const tableCounts = (t: Awaited<ReturnType<typeof setup>>) =>
  Promise.all([
    t.count("SELECT count(*) FROM services WHERE NOT sample AND status = 'live'"),
    t.count("SELECT count(*) FROM categories WHERE NOT archived"),
    t.count('SELECT count(*) FROM concerns'),
    t.count("SELECT count(*) FROM packages WHERE NOT sample AND status = 'live'"),
    t.count("SELECT count(*) FROM professionals WHERE NOT sample AND profile_consent AND status = 'live'"),
    t.count("SELECT count(*) FROM media WHERE key IS NOT NULL AND status = 'active' AND rights_confirmed"),
    t.count('SELECT count(*) FROM results WHERE consent_confirmed'),
    t.count('SELECT count(*) FROM support_articles WHERE NOT sample AND archived_at IS NULL'),
    t.count("SELECT count(*) FROM content_blocks WHERE id IN ('home', 'rating', 'home_layout', 'ask_topics')"),
    t.count('SELECT count(*) FROM content_flags'),
  ]);

describe('import:clinic (CONTENT-IMPORT §3, §8)', () => {
  it('import into a fresh database: the counts match §1; --dry-run writes nothing; a second run changes 0 rows; one audit entry', async () => {
    const t = await setup();
    const before = await tableCounts(t);
    const dry = await t.run(true);
    expect(dry.dryRun).toBe(true);
    expect(dry.counts.services).toEqual({ inserted: 46, updated: 7, archived: 1 }); // 7 of the 53 replace 0004 samples; svc_new_01 is archived
    expect(await tableCounts(t)).toEqual(before);
    expect(await t.count("SELECT count(*) FROM audit_entries WHERE item = 'content:clinic-2026-12'")).toBe(0);

    const real = await t.run();
    expect(real.counts).toEqual(dry.counts);
    // 53 services, 10 categories, 13 concerns, 6 packages, 4 professionals, 103 images, 23 pairs, 8 articles, 4 blocks,
    // and one content flag per `_flags` entry (2 clinic + 30 service + 16 package).
    expect(await tableCounts(t)).toEqual([53, 10, 13, 6, 4, 103, 23, 8, 4, 48]);
    expect(real.counts.media).toEqual({ inserted: 103, updated: 0, archived: 0 });
    const [audit] = await t.db.query<{ reason: string; new_value: string; actor_roles: string }>("SELECT reason, new_value, actor_roles FROM audit_entries WHERE item = 'content:clinic-2026-12'");
    expect(audit!.reason).toBe('Clinic content import 2026-12. Consent and licences confirmed by the clinic, 13 Dec 2026.');
    expect(JSON.parse(audit!.new_value).results.inserted).toBe(23);
    // Consent fields (D-QA-64): confirmed by the --owner at import time.
    const [ownerId] = await t.db.query<{ id: string }>('SELECT id FROM customers WHERE phone_e164 = $1', [OWNER[1]]);
    expect(await t.count(`SELECT count(*) FROM results WHERE confirmed_by = '${ownerId!.id}' AND confirmed_at IS NOT NULL`)).toBe(23);
    expect(await t.count(`SELECT count(*) FROM media WHERE uploaded_by = '${ownerId!.id}'`)).toBe(103);

    const again = await t.run();
    expect(again.changed).toBe(0);
    expect(await t.count("SELECT count(*) FROM audit_entries WHERE item = 'content:clinic-2026-12'")).toBe(1);
  }, 120_000);

  it('refuses to run without an Owner (a customer, an Editor or an unknown number) and writes nothing', async () => {
    const t = await setup();
    await t.signIn(...EDITOR, 'Editor');
    await t.signIn(...MARIA);
    for (const phone of [EDITOR[0], MARIA[0], '6045550999']) await expect(importClinic(t.db, { dir: DIR, ownerPhone: phone })).rejects.toThrow(/Owner role/);
    expect(await t.count('SELECT count(*) FROM media')).toBe(0);
  });

  it('sample services and packages are archived, not deleted; an instrument on a sample package still opens in Wallet', async () => {
    const t = await setup();
    const maria = await t.signIn(...MARIA);
    const [w] = await t.db.query<{ id: string }>(
      `INSERT INTO wallet_instruments (customer_id, kind, label, source, status, package_id, created_at)
       SELECT id, 'package', 'Secret RF · 3 sessions', 'purchase', 'active', 'pkg_rf_3', now() FROM customers WHERE phone_e164 = $1 RETURNING id`,
      [MARIA[1]],
    );
    await t.db.query(`INSERT INTO ledger_entries (instrument_id, kind, sessions, label, idempotency_key, created_at) VALUES ($1, 'purchase', 3, 'Bought', 'k-rf', now())`, [w!.id]);
    await t.run();
    const rows = await t.db.query<{ id: string; status: string; archived_at: Date | null }>(
      `SELECT id, status, archived_at FROM services WHERE id IN ('svc_new_01') UNION ALL SELECT id, status, archived_at FROM packages WHERE id IN ('pkg_rf_3', 'pkg_laser_fullleg_6') ORDER BY id`,
    );
    expect(rows.map((r) => [r.id, r.status, !!r.archived_at])).toEqual([
      ['pkg_laser_fullleg_6', 'archived', true],
      ['pkg_rf_3', 'archived', true],
      ['svc_new_01', 'archived', true],
    ]);
    // Imported rows are no longer sample.
    expect(await t.count("SELECT count(*) FROM services WHERE sample AND status <> 'archived'")).toBe(0);
    const res = await t.req('GET', `/v1/wallet/instruments/${w!.id}`, maria);
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ instrument: { kind: 'package', sessions: { remaining: 3 } } });
  }, 120_000);

  it('live after the import (D-QA-64): all 23 pairs, all 103 images, the 11 old-app covers, the 4 team profiles and the group photo', async () => {
    const t = await setup();
    await t.run();
    expect(await t.results()).toHaveLength(23);
    const media = await t.db.query<{ id: string; key: string }>('SELECT id::text AS id, key FROM media WHERE key IS NOT NULL');
    expect(media).toHaveLength(103);
    for (const m of media) expect((await t.req('GET', `/v1/media/${m.id}`)).statusCode, m.key).toBe(200);
    const oldApp = seedJson<{ key: string; source: string }[]>('media').filter((m) => m.source.includes('app.nanobeautystar.com')).map((m) => m.key);
    expect(oldApp).toHaveLength(11);
    const c = await t.catalog();
    const keyOf = new Map(media.map((m) => [`media:${m.id}`, m.key]));
    // The 11 old-app covers are on 12 live services.
    const onOldCovers = c.services.filter((s) => s.status === 'live' && oldApp.includes(keyOf.get(s.photo ?? '') ?? ''));
    expect(onOldCovers).toHaveLength(12);
    // A service with a cover has its photo; 9 imported services have none yet (PhotoFrame placeholder).
    const imported = c.services.filter((s) => s.status === 'live');
    expect(imported).toHaveLength(53);
    expect(imported.filter((s) => s.photo === null)).toHaveLength(9);
    const hifu = imported.find((s) => s.id === 'svc_hifu')!;
    expect(keyOf.get(hifu.photo!)).toBe('svc-hifu');
    expect(hifu.facts).toEqual({ duration: '15 to 45 min', discomfort: 'Mild', sessions: '1 to 3', downtime: 'Little to none' });
    expect(hifu.steps).toHaveLength(4);
    expect(hifu.areas?.women).toHaveLength(11);
    expect(hifu.faq).toHaveLength(5);
    expect((await t.results()).filter((r) => r.serviceId === 'svc_hifu')).toHaveLength(3);
    // Team: photo and bio with profile consent; the group photo is active for Home "Meet the team".
    expect(c.professionals.map((p) => [p.name, keyOf.get(p.profile?.photo ?? ''), !!p.profile?.bio])).toEqual([
      ['Nazanin (Naz)', 'team-naz', true],
      ['Maria', 'team-maria', true],
      ['Anna', 'team-anna', true],
      ['Ati', 'team-ati', true],
    ]);
    // NF-81 (D-QA-75): Home "Meet the team" has the same order, and the migration is safe to run twice.
    const home = (await t.req('GET', '/v1/content/home')).json() as { team: { id: string }[] };
    expect(home.team.map((m) => m.id)).toEqual(['stf_naz', 'stf_maria', 'stf_anna', 'stf_ati']);
    const sql = readFileSync(fileURLToPath(new URL('../../migrations/0027_professionals_sort.sql', import.meta.url)), 'utf8');
    await t.db.exec(sql);
    expect((await t.db.query<{ id: string }>('SELECT id FROM professionals WHERE status = \'live\' ORDER BY sort, name')).map((r) => r.id)).toEqual(['stf_naz', 'stf_maria', 'stf_anna', 'stf_ati']);
    expect(await t.count("SELECT count(*) FROM media WHERE key = 'team-group' AND status = 'active'")).toBe(1);
    // Home concern chips (R5-HOM-2) and the clinic details (directionsUrl = the website's Google Business Profile link).
    expect(c.concerns.filter((x) => x.homeRank !== null).sort((a, b) => a.homeRank! - b.homeRank!).map((x) => x.name)).toEqual([
      'Pigmentation',
      'Skin tightening',
      'Unwanted hair',
      'Fine lines',
      'Acne and scars',
      'Brows and lashes',
    ]);
    const settings = (await t.req('GET', '/v1/settings')).json();
    expect(settings.clinic).toMatchObject({ phone: '778-922-6778', textLine: null, address: '555 6th St #132, New Westminster, BC V3L 5H1', directionsUrl: 'https://maps.app.goo.gl/N66CdiaaWW9nofv77' });
    expect(settings.settings.sample).toBe(false);
    expect(settings.settings.clinicHours.weekly).toEqual(weeklyHours(seedJson<{ hours: never }>('clinic').hours));
  }, 120_000);

  it('Group A #15 Imagery: after the import no live customer content points at a photo bundled in the app; every photo is a library photo', async () => {
    const t = await setup();
    await t.run();
    const bundled = await t.db.query<{ src: string; photo: string }>(
      `SELECT 'category ' || id AS src, photo FROM categories WHERE NOT archived AND photo IS NOT NULL AND photo NOT LIKE 'media:%'
       UNION ALL SELECT 'service ' || id, photo FROM services WHERE status = 'live' AND photo IS NOT NULL AND photo NOT LIKE 'media:%'
       UNION ALL SELECT 'professional ' || id, photo FROM professionals WHERE status = 'live' AND photo IS NOT NULL AND photo NOT LIKE 'media:%'
       UNION ALL SELECT 'package ' || id, photo FROM packages WHERE status = 'live' AND photo IS NOT NULL AND photo NOT LIKE 'media:%'
       UNION ALL SELECT 'block ' || id, value #>> '{hero,photo}' FROM content_blocks WHERE value #>> '{hero,photo}' IS NOT NULL AND value #>> '{hero,photo}' NOT LIKE 'media:%'`,
    );
    expect(bundled).toEqual([]);
    // And what customers are served agrees: the catalogue and the Home hero.
    const c = await t.catalog();
    const photos = [...c.services.map((s) => s.photo), ...c.categories.map((x) => x.photo), ...c.professionals.map((p) => p.profile?.photo ?? null)].filter((p): p is string => !!p);
    expect(photos.length).toBeGreaterThan(40);
    expect(photos.filter((p) => !p.startsWith('media:'))).toEqual([]);
    const home = (await t.req('GET', '/v1/content/home')).json();
    expect(String(home.hero?.photo)).toMatch(/^media:/);
  }, 120_000);

  it('STF-48: turning a pair off hides it from RES-01 and TRT-05 and its two photos 404 to customers; on again returns 200 (Owner only, audited)', async () => {
    const t = await setup();
    const editor = await t.signIn(...EDITOR, 'Editor');
    await t.run();
    const staff = z.array(staffResultSchema).parse((await t.req('GET', '/v1/staff/results', editor)).json());
    expect(staff).toHaveLength(23);
    expect(staff.every((r) => r.consentConfirmed)).toBe(true);
    const pair = staff.find((r) => r.id === 'ba-hifu-jaw')!;
    const photos = [pair.before.photo.slice(6), pair.after.photo.slice(6)];
    // The Editor sees the list but can't change it.
    expect((await t.req('PUT', '/v1/staff/results/ba-hifu-jaw/consent', editor, { consent: false })).statusCode).toBe(403);

    const off = await t.req('PUT', '/v1/staff/results/ba-hifu-jaw/consent', t.owner, { consent: false });
    expect(off.statusCode).toBe(200);
    expect(staffResultSchema.parse(off.json()).consentConfirmed).toBe(false);
    expect((await t.results()).map((r) => r.id)).not.toContain('ba-hifu-jaw');
    expect((await t.results()).filter((r) => r.serviceId === 'svc_hifu')).toHaveLength(2);
    for (const id of photos) expect((await t.req('GET', `/v1/media/${id}`)).statusCode).toBe(404);
    expect(await t.count(`SELECT count(*) FROM media WHERE id = ANY(ARRAY['${photos.join("','")}']::uuid[]) AND status = 'draft'`)).toBe(2);

    expect((await t.req('PUT', '/v1/staff/results/ba-hifu-jaw/consent', t.owner, { consent: true })).statusCode).toBe(200);
    expect((await t.results()).map((r) => r.id)).toContain('ba-hifu-jaw');
    for (const id of photos) expect((await t.req('GET', `/v1/media/${id}`)).statusCode).toBe(200);
    const audit = await t.db.query<{ new_value: string }>("SELECT new_value FROM audit_entries WHERE item = 'result:ba-hifu-jaw' ORDER BY id");
    expect(audit.map((a) => a.new_value)).toEqual(['false', 'true']);

    // Every pair off: RES-01 is empty (its empty state).
    for (const r of staff) await t.req('PUT', `/v1/staff/results/${r.id}/consent`, t.owner, { consent: false });
    expect(await t.results()).toEqual([]);
  }, 120_000);

  it('a media row set to draft by staff returns 404 to a customer, and the service DTO has photo: null', async () => {
    const t = await setup();
    await t.run();
    const [m] = await t.db.query<{ id: string }>("SELECT id::text AS id FROM media WHERE key = 'svc-hifu'");
    // Staff can't draft a photo that's in use through STF-36 (409); this is the state a stale or direct change leaves.
    await t.db.query("UPDATE media SET status = 'draft' WHERE id = $1", [m!.id]);
    expect((await t.req('GET', `/v1/media/${m!.id}`)).statusCode).toBe(404);
    expect((await t.req('GET', `/v1/media/${m!.id}`, t.owner)).statusCode).toBe(200); // staff preview still works
    const c = await t.catalog();
    expect(c.services.find((s) => s.id === 'svc_hifu')!.photo).toBeNull();
    expect(c.categories.find((x) => x.id === 'skin-tightening')!.photo).toBeNull();
  }, 120_000);

  it('the 4 book_via = contact services: Free, never in a visit; the API refuses a prepay order (400) and a hand-off that contains one (400)', async () => {
    const t = await setup();
    await t.run();
    const c = await t.catalog();
    const contact = c.services.filter((s) => s.bookVia === 'contact');
    expect(contact.map((s) => s.id).sort()).toEqual([...CONTACT].sort());
    expect(contact.every((s) => s.price.kind === 'fixed' && s.price.amount === 0)).toBe(true);
    await t.db.exec(`UPDATE app_settings SET settings = jsonb_set(jsonb_set(settings, '{prepay,enabled}', 'true'), '{prepay,etransfer,email}', '"payments@nanobeauty.ca"') WHERE id = 1;`);
    const maria = await t.signIn(...MARIA);
    for (const id of CONTACT) {
      const res = await t.req('POST', '/v1/prepay/orders', maria, { serviceId: id, idempotencyKey: `prepay-${id}` });
      expect(res.statusCode, id).toBe(400);
    }
    expect((await t.req('POST', '/v1/prepay/orders', maria, { serviceId: 'svc_hifu', idempotencyKey: 'prepay-hifu-1' })).statusCode).toBe(200);
    await t.db.exec(`UPDATE app_settings SET settings = jsonb_set(settings, '{prepay,enabled}', 'false') WHERE id = 1;`);
    const handoff = await t.req('POST', '/v1/bookings/handoffs', maria, { items: [{ serviceId: 'svc_hifu' }, { serviceId: 'svc_laser_consult' }], idempotencyKey: 'handoff-contact-1' });
    expect(handoff.statusCode).toBe(400);
  }, 120_000);

  it('STF-03 switches a service between "In Fresha" and "Call or text" (bookVia), and an older app that sends no facts/steps/bookVia keeps them', async () => {
    const t = await setup();
    await t.run();
    const get = async () => staffServiceSchema.parse((await t.req('GET', '/v1/staff/services/svc_laser_consult', t.owner)).json());
    const s = await get();
    expect(s.draft.bookVia).toBe('contact');
    const saved = await t.req('PUT', '/v1/staff/services/svc_laser_consult/draft', t.owner, { version: s.version, draft: { ...s.draft, bookVia: 'fresha' } });
    expect(saved.statusCode).toBe(200);
    const published = await t.req('POST', '/v1/staff/services/svc_laser_consult/publish', t.owner, { version: staffServiceSchema.parse(saved.json()).version });
    expect(published.statusCode).toBe(200);
    expect((await t.catalog()).services.find((x) => x.id === 'svc_laser_consult')!.bookVia).toBe('fresha');
    // Older app: the draft has no NANO-17 fields; facts and steps stay.
    const hifu = staffServiceSchema.parse((await t.req('GET', '/v1/staff/services/svc_hifu', t.owner)).json());
    const legacy: Record<string, unknown> = { ...hifu.draft };
    for (const k of ['facts', 'steps', 'bookVia']) delete legacy[k];
    const res = await t.req('PUT', '/v1/staff/services/svc_hifu/draft', t.owner, { version: hifu.version, draft: legacy });
    expect(staffServiceSchema.parse(res.json()).draft).toMatchObject({ facts: hifu.draft.facts, steps: hifu.draft.steps, bookVia: 'fresha' });
  }, 120_000);

  it('STF-32: open content flags are listed for the Owner and close with "Mark as checked" (audited)', async () => {
    const t = await setup();
    const editor = await t.signIn(...EDITOR, 'Editor');
    await t.run();
    const list = async () => z.array(contentFlagSchema).parse((await t.req('GET', '/v1/staff/content-flags?entity=clinic', t.owner)).json());
    const clinic = await list();
    expect(clinic).toHaveLength(2);
    expect((await t.req('GET', '/v1/staff/content-flags', editor)).statusCode).toBe(403);
    expect((await t.req('POST', `/v1/staff/content-flags/${clinic[0]!.id}/resolve`, t.owner)).statusCode).toBe(200);
    expect(await list()).toHaveLength(1);
    expect((await t.req('POST', `/v1/staff/content-flags/${clinic[0]!.id}/resolve`, t.owner)).statusCode).toBe(404);
    // A re-import doesn't reopen a checked flag.
    expect((await t.run()).changed).toBe(0);
    expect(await list()).toHaveLength(1);
  }, 120_000);
});

describe('migration 0022_content_v2 (CONTENT-IMPORT §2)', () => {
  it('applies on a database at 0021: existing services read Fresha with no steps or facts; book_via and the media seed key are guarded', async () => {
    const MIGRATIONS = fileURLToPath(new URL('../../migrations/', import.meta.url));
    const dir = await mkdtemp(join(tmpdir(), 'nano-mig-'));
    for (const f of (await readdir(MIGRATIONS)).filter((f) => f.endsWith('.sql') && f < '0022')) await copyFile(join(MIGRATIONS, f), join(dir, f));
    const db = await openDb(process.env.TEST_DATABASE_URL);
    try {
      await migrate(db, dir);
      await copyFile(join(MIGRATIONS, '0022_content_v2.sql'), join(dir, '0022_content_v2.sql'));
      expect(await migrate(db, dir)).toEqual(['0022_content_v2.sql']);
      expect(await migrate(db, dir)).toEqual([]); // forward-only, once
      expect(await db.query("SELECT id, book_via, steps, facts FROM services WHERE id = 'svc_hifu'")).toEqual([{ id: 'svc_hifu', book_via: 'fresha', steps: [], facts: null }]);
      await expect(db.query("UPDATE services SET book_via = 'phone' WHERE id = 'svc_hifu'")).rejects.toThrow();
      const [c] = await db.query<{ id: string }>(`INSERT INTO customers (phone_e164) VALUES ('+16045550188') RETURNING id`);
      const media = (seedKey: string) =>
        db.query(`INSERT INTO media (filename, content_type, bytes, size_bytes, status, uploaded_by, created_at, key) VALUES ('a.webp', 'image/webp', $3, 1, 'active', $1, now(), $2)`, [c!.id, seedKey, Buffer.from([0])]);
      await media('svc-hifu');
      await expect(media('svc-hifu')).rejects.toThrow(); // one row per seed key
      expect(await db.query('SELECT count(*)::int AS n FROM results')).toEqual([{ n: 0 }]);
      expect(await db.query('SELECT count(*)::int AS n FROM content_flags')).toEqual([{ n: 0 }]);
    } finally {
      await db.close();
      await rm(dir, { recursive: true, force: true });
    }
  });
});

describe('seed copy (CONTENT-IMPORT §4, D-QA-66)', () => {
  // Never shown to customers: traceability (`_` fields, coverage, skipped), search aliases, ids and media metadata.
  const HIDDEN = new Set(['aliases', 'id', 'key', 'file', 'source', 'notes', 'content_type', 'kind', 'photo', 'before', 'after', 'status', 'category_id', 'service_id', 'concerns', 'professionals', 'suitability_article', 'book_via', 'icon', 'note', 'featured', 'featuredPackages', 'email', 'directionsUrl', 'timezone', 'instagram']);
  function strings(v: unknown, path: string, out: [string, string][]) {
    if (typeof v === 'string') out.push([path, v]);
    else if (Array.isArray(v)) v.forEach((x, i) => strings(x, `${path}[${i}]`, out));
    else if (v && typeof v === 'object')
      for (const [k, x] of Object.entries(v)) {
        // `_web.visit` is the one `_` field that is stored and shown (TRT-05 "What to expect").
        if (k === '_web') strings((x as { visit?: unknown }).visit, `${path}._web.visit`, out);
        else if (!k.startsWith('_') && !HIDDEN.has(k)) strings(x, `${path}.${k}`, out);
      }
    return out;
  }

  it('no customer-facing string from the seed contains "[", "Sample" or "Botox"', () => {
    const files = readdirSync(join(DIR, 'seed')).filter((f) => f.endsWith('.json') && !['coverage.json', 'skipped.json'].includes(f));
    expect(files).toHaveLength(11);
    const bad = files.flatMap((f) => strings(seedJson(f.replace('.json', '')), f, []).filter(([, s]) => /\[/.test(s) || /\bSample\b/.test(s) || /botox/i.test(s)));
    // ("a small blood sample" is clinical copy, not the Sample badge word.)
    expect(bad).toEqual([]);
    // The name customers read is "Anti-wrinkle injections"; "botox" is a search alias only.
    const antiwrinkle = seedJson<{ id: string; name: string; aliases: string[] }[]>('services').find((s) => s.id === 'svc_antiwrinkle')!;
    expect(antiwrinkle.name).toBe('Anti-wrinkle injections');
    expect(antiwrinkle.aliases).toContain('botox');
  });

  it('clinic hours: Mon to Fri 10 to 6, Sat 9 to 4, Sunday closed', () => {
    expect(weeklyHours(seedJson<{ hours: never }>('clinic').hours)).toEqual([
      ...[1, 2, 3, 4, 5].map((day) => ({ day, opens: '10:00', closes: '18:00' })),
      { day: 6, opens: '09:00', closes: '16:00' },
    ]);
  });
});
