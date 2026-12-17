import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { normalizePhone, priceSchema } from '@nano/contracts';
import { z } from 'zod';
import type { Db, Queryable } from '../db';

// NANO-17 phase 1 (CONTENT-IMPORT §3–§6, D-QA-64): the clinic's catalogue from content/clinic-2026-12/ in one
// transaction. Upsert by id (media by seed key); a second run changes nothing; --dry-run rolls the same work back.

export const IMPORT_NAME = 'Clinic content import 2026-12';
export const CONSENT_LINE = 'Consent and licences confirmed by the clinic, 13 Dec 2026';

const ref = z.string().regex(/^media:[a-z0-9-]+$/).nullable();
const flags = z.array(z.string()).optional();
const areaTuple = z.tuple([z.string(), z.number().nonnegative(), z.enum(['fixed', 'from'])]);
const seed = {
  categories: z.array(z.object({ id: z.string(), name: z.string(), photo: ref, sort: z.number().int() })),
  concerns: z.array(z.object({ id: z.string(), name: z.string(), sort: z.number().int(), home_rank: z.number().int().nullable() })),
  professionals: z.array(z.object({ id: z.string(), name: z.string(), title: z.string().nullable(), bio: z.string().nullable(), photo: ref, profile_consent: z.boolean() })),
  media: z.array(
    z.object({
      key: z.string().regex(/^[a-z0-9-]+$/),
      file: z.string(),
      content_type: z.enum(['image/jpeg', 'image/png', 'image/webp']),
      width: z.number().int().nullable(),
      height: z.number().int().nullable(),
      alt_text: z.string().min(1),
    }),
  ),
  services: z.array(
    z.object({
      id: z.string(),
      category_id: z.string(),
      name: z.string(),
      aliases: z.array(z.string()),
      concerns: z.array(z.string()),
      description: z.string().nullable(),
      price: priceSchema,
      duration_label: z.string().nullable(),
      duration_min: z.number().int().nullable(),
      per_area: z.boolean(),
      areas: z.object({ women: z.array(areaTuple), men: z.array(areaTuple), maxAreasPerVisit: z.number().int().positive() }).nullable(),
      photo: ref,
      status: z.enum(['live', 'unavailable']),
      professionals: z.array(z.string()),
      faq: z.array(z.object({ q: z.string(), a: z.string() })),
      care: z.array(z.object({ when: z.string(), title: z.string(), text: z.string().optional() })),
      suitability_article: z.string().nullable(),
      sort: z.number().int(),
      facts: z.object({ duration: z.string().optional(), discomfort: z.string().optional(), sessions: z.string().optional(), downtime: z.string().optional() }).nullable(),
      book_via: z.enum(['fresha', 'contact']),
      _web: z.object({ visit: z.array(z.object({ title: z.string(), text: z.string() })).optional() }).optional(),
      _flags: flags,
    }),
  ),
  packages: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      service_id: z.string(),
      sessions: z.number().int().positive(),
      price_cents: z.number().int().positive(),
      regular_cents: z.number().int().nullable(),
      validity_months: z.number().int().nullable(),
      status: z.enum(['live', 'unavailable']),
      terms: z.array(z.string()),
      sort: z.number().int(),
      photo: ref,
      _flags: flags,
    }),
  ),
  results: z.array(z.object({ id: z.string(), service_id: z.string(), caption: z.string(), before: ref, after: ref, sort: z.number().int() })),
  support_articles: z.array(z.object({ id: z.string(), title: z.string(), body: z.array(z.string()), sort: z.number().int(), on_hub: z.boolean() })),
  content_blocks: z.array(z.object({ id: z.string(), value: z.record(z.string(), z.unknown()) })),
  clinic: z.object({
    name: z.string(),
    legalName: z.string(),
    timezone: z.string(),
    address: z.string(),
    phone: z.string(),
    textLine: z.string().nullable(),
    email: z.string(),
    instagram: z.string(),
    hours: z.array(z.object({ days: z.string(), open: z.string().optional(), close: z.string().optional(), note: z.string().optional() })),
    parking: z.string(),
    directionsText: z.string(),
    directionsUrl: z.url(),
    _flags: flags,
  }),
};
type Seed = { [K in keyof typeof seed]: z.infer<(typeof seed)[K]> };

export async function readSeed(dir: string): Promise<Seed> {
  const out: Partial<Record<keyof Seed, unknown>> = {};
  for (const name of Object.keys(seed) as (keyof Seed)[]) {
    const raw = JSON.parse(await readFile(join(dir, 'seed', `${name}.json`), 'utf8')) as unknown;
    const parsed = seed[name].safeParse(raw);
    if (!parsed.success) throw new Error(`seed/${name}.json: ${parsed.error.issues[0]?.path.join('.')} ${parsed.error.issues[0]?.message}`);
    out[name] = parsed.data;
  }
  return out as Seed;
}

/** "Mon to Fri" / "Sat" / "Sun" → clinicHours.weekly days (0 = Sunday). A row with a note and no times is a closed day. */
const DAY = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 } as const;
export function weeklyHours(hours: Seed['clinic']['hours']) {
  const weekly: { day: number; opens: string; closes: string }[] = [];
  for (const h of hours) {
    if (!h.open || !h.close) continue;
    const [from, to] = h.days.split(' to ').map((d) => DAY[d.trim() as keyof typeof DAY]);
    if (from === undefined) throw new Error(`clinic.hours: unreadable days "${h.days}"`);
    for (let d = from; d <= (to ?? from); d++) weekly.push({ day: d, opens: h.open, closes: h.close });
  }
  return weekly.sort((a, b) => a.day - b.day);
}

type Count = { inserted: number; updated: number; archived: number };
export type ImportReport = { dryRun: boolean; counts: Record<string, Count>; changed: number; notStored: string[]; mediaBytes: number };
class DryRun extends Error {}

const WEBP = (b: Buffer) => b.subarray(0, 4).toString('ascii') === 'RIFF' && b.subarray(8, 12).toString('ascii') === 'WEBP';
const MAGIC: Record<string, (b: Buffer) => boolean> = {
  'image/webp': WEBP,
  'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8,
  'image/png': (b) => b.subarray(0, 4).toString('hex') === '89504e47',
};

/**
 * One upsert that reports whether it inserted, updated or changed nothing: the update runs only when a compared
 * column differs (`IS DISTINCT FROM`), so a second run touches no row. `bump` columns change only with that update.
 */
async function upsert(tx: Queryable, table: string, key: string, row: Record<string, unknown>, opts: { insertOnly?: Record<string, unknown>; bump?: string[] } = {}): Promise<'inserted' | 'updated' | null> {
  const cols = Object.keys(row);
  const all = [...cols, ...Object.keys(opts.insertOnly ?? {})];
  const values = [...Object.values(row), ...Object.values(opts.insertOnly ?? {})];
  const compare = cols.filter((c) => c !== key);
  const sql = `INSERT INTO ${table} AS t (${all.join(', ')}) VALUES (${all.map((_, i) => `$${i + 1}`).join(', ')})
    ON CONFLICT (${key}) DO UPDATE SET ${[...compare.map((c) => `${c} = EXCLUDED.${c}`), ...(opts.bump ?? [])].join(', ')}
    WHERE (${compare.map((c) => `t.${c}`).join(', ')}) IS DISTINCT FROM (${compare.map((c) => `EXCLUDED.${c}`).join(', ')})
    RETURNING (xmax = 0) AS inserted`;
  const [r] = await tx.query<{ inserted: boolean }>(sql, values);
  return r ? (r.inserted ? 'inserted' : 'updated') : null;
}

export async function importClinic(db: Db, opts: { dir: string; ownerPhone: string; dryRun?: boolean; now?: () => number }): Promise<ImportReport> {
  const s = await readSeed(opts.dir);
  const at = new Date((opts.now ?? Date.now)()).toISOString();
  const phone = normalizePhone(opts.ownerPhone);
  if (!phone) throw new Error(`--owner "${opts.ownerPhone}" is not a phone number.`);
  const [owner] = await db.query<{ id: string; roles: string[] }>(
    `SELECT c.id, ARRAY(SELECT role FROM staff_roles r WHERE r.customer_id = c.id ORDER BY role) AS roles FROM customers c WHERE c.phone_e164 = $1`,
    [phone],
  );
  if (!owner || !owner.roles.includes('Owner')) throw new Error(`--owner ${opts.ownerPhone} must be a customer with the Owner role. Nothing was imported.`);

  // Media bytes are read and checked before the transaction opens.
  const files = await Promise.all(
    s.media.map(async (m) => {
      const bytes = await readFile(join(opts.dir, m.file));
      if (!MAGIC[m.content_type]!(bytes)) throw new Error(`${m.file} is not a ${m.content_type} file.`);
      return bytes;
    }),
  );
  const notStored: string[] = [];
  const counts: Record<string, Count> = {};
  const tally = (table: string, r: 'inserted' | 'updated' | null | number) => {
    const c = (counts[table] ??= { inserted: 0, updated: 0, archived: 0 });
    if (typeof r === 'number') c.archived += r;
    else if (r) c[r]++;
  };

  const run = async (tx: Queryable) => {
    // Seed keys → media ids: existing rows keep theirs, new ones get an id now so every reference can be written in order.
    const existing = new Map((await tx.query<{ key: string; id: string }>('SELECT key, id::text AS id FROM media WHERE key IS NOT NULL')).map((m) => [m.key, m.id]));
    const ids = new Map(s.media.map((m) => [m.key, existing.get(m.key) ?? randomUUID()]));
    const photo = (r: string | null, where: string) => {
      if (!r) return null;
      const id = ids.get(r.slice(6));
      if (!id) notStored.push(`${where}: photo ${r} is not in media.json (left empty)`);
      return id ? `media:${id}` : null;
    };
    const live = { published_at: at };

    for (const c of s.categories)
      tally('categories', await upsert(tx, 'categories', 'id', { id: c.id, name: c.name, photo: photo(c.photo, `category ${c.id}`), sort: c.sort, archived: false }, { insertOnly: { ...live, created_at: at }, bump: ['version = t.version + 1', 'published_at = COALESCE(t.published_at, EXCLUDED.published_at)'] }));

    for (const c of s.concerns) tally('concerns', await upsert(tx, 'concerns', 'id', { id: c.id, name: c.name, sort: c.sort, home_rank: c.home_rank }));
    tally('concerns', (await tx.query(`UPDATE concerns SET home_rank = NULL WHERE home_rank IS NOT NULL AND id <> ALL($1) RETURNING id`, [s.concerns.map((c) => c.id)])).length);

    for (const [i, p] of s.professionals.entries())
      tally('professionals', await upsert(tx, 'professionals', 'id', { id: p.id, sort: i, name: p.name, title: p.title, bio: p.bio, photo: photo(p.photo, `professional ${p.id}`), profile_consent: p.profile_consent, sample: false, hidden: false, status: 'live' }, { insertOnly: live, bump: ['version = t.version + 1', 'updated_at = EXCLUDED.published_at', 'published_at = COALESCE(t.published_at, EXCLUDED.published_at)'] }));
    tally('professionals', (await tx.query(`UPDATE professionals SET status = 'archived', archived_at = $2, version = version + 1 WHERE sample AND status <> 'archived' AND id <> ALL($1) RETURNING id`, [s.professionals.map((p) => p.id), at])).length);

    for (const [i, m] of s.media.entries()) {
      const bytes = files[i]!;
      tally('media', await upsert(
        tx,
        'media',
        'key',
        { key: m.key, filename: basename(m.file), content_type: m.content_type, bytes, size_bytes: bytes.length, width: m.width, height: m.height, alt_text: m.alt_text, rights_confirmed: true, status: 'active' },
        { insertOnly: { id: ids.get(m.key), uploaded_by: owner.id, created_at: at }, bump: ['version = t.version + 1'] },
      ));
    }

    for (const v of s.services)
      tally('services', await upsert(
        tx,
        'services',
        'id',
        {
          id: v.id, category_id: v.category_id, name: v.name, aliases: v.aliases, concerns: v.concerns, description: v.description, price: JSON.stringify(v.price),
          duration_label: v.duration_label, duration_min: v.duration_min, per_area: v.per_area, areas: v.areas ? JSON.stringify(v.areas) : null,
          photo: photo(v.photo, `service ${v.id}`), status: v.status, professionals: v.professionals, faq: JSON.stringify(v.faq), care: JSON.stringify(v.care),
          suitability_article: v.suitability_article, sort: v.sort, sample: false, facts: v.facts && Object.keys(v.facts).length ? JSON.stringify(v.facts) : null,
          // `_web.visit` is the one `_` field that is stored (CONTENT-IMPORT §1): TRT-05 "What to expect".
          steps: JSON.stringify(v._web?.visit ?? []), book_via: v.book_via, archived_at: null,
        },
        { insertOnly: live, bump: ['version = t.version + 1', 'updated_at = EXCLUDED.published_at', 'published_at = COALESCE(t.published_at, EXCLUDED.published_at)'] },
      ));
    // Sample rows the import doesn't replace are archived, never deleted: visits and instruments may point at them.
    tally('services', (await tx.query(`UPDATE services SET status = 'archived', archived_at = $2, in_review = false, version = version + 1, updated_at = $2 WHERE sample AND status <> 'archived' AND id <> ALL($1) RETURNING id`, [s.services.map((v) => v.id), at])).length);

    for (const p of s.packages)
      tally('packages', await upsert(
        tx,
        'packages',
        'id',
        { id: p.id, name: p.name, service_id: p.service_id, sessions: p.sessions, price_cents: p.price_cents, regular_cents: p.regular_cents, validity_months: p.validity_months, status: p.status, terms: JSON.stringify(p.terms), sort: p.sort, sample: false, photo: photo(p.photo, `package ${p.id}`), archived_at: null },
        { insertOnly: live, bump: ['version = t.version + 1', 'updated_at = EXCLUDED.published_at', 'published_at = COALESCE(t.published_at, EXCLUDED.published_at)'] },
      ));
    tally('packages', (await tx.query(`UPDATE packages SET status = 'archived', archived_at = $2, version = version + 1, updated_at = $2 WHERE sample AND status <> 'archived' AND id <> ALL($1) RETURNING id`, [s.packages.map((p) => p.id), at])).length);
    // A category left with only archived treatments was a sample one: archived, not deleted.
    tally('categories', (await tx.query(
      `UPDATE categories c SET archived = true, version = version + 1 WHERE NOT archived AND id <> ALL($1) AND NOT EXISTS (SELECT 1 FROM services v WHERE v.category_id = c.id AND v.status <> 'archived') RETURNING id`,
      [s.categories.map((c) => c.id)],
    )).length);

    for (const r of s.results) {
      const before = photo(r.before, `result ${r.id}`);
      const after = photo(r.after, `result ${r.id}`);
      if (!before || !after) continue;
      // Consent fields (D-QA-64): confirmed by the --owner at import time; a pair already confirmed keeps its first time.
      tally('results', await upsert(
        tx,
        'results',
        'id',
        { id: r.id, service_id: r.service_id, caption: r.caption, before_media: before.slice(6), after_media: after.slice(6), consent_confirmed: true, sort: r.sort },
        { insertOnly: { confirmed_by: owner.id, confirmed_at: at }, bump: ['confirmed_by = CASE WHEN t.consent_confirmed THEN t.confirmed_by ELSE EXCLUDED.confirmed_by END', 'confirmed_at = CASE WHEN t.consent_confirmed THEN t.confirmed_at ELSE EXCLUDED.confirmed_at END'] },
      ));
    }

    for (const a of s.support_articles)
      tally('support_articles', await upsert(tx, 'support_articles', 'id', { id: a.id, title: a.title, body: JSON.stringify(a.body), sort: a.sort, on_hub: a.on_hub, sample: false, archived_at: null }, { insertOnly: { ...live, first_published_at: at }, bump: ['version = t.version + 1', 'updated_at = EXCLUDED.published_at', 'published_at = COALESCE(t.published_at, EXCLUDED.published_at)', 'first_published_at = COALESCE(t.first_published_at, EXCLUDED.published_at)'] }));
    // Sample articles ("[Clinic to write …]") the import doesn't replace leave the app.
    tally('support_articles', (await tx.query(`UPDATE support_articles SET archived_at = $2, version = version + 1 WHERE sample AND archived_at IS NULL AND id <> ALL($1) RETURNING id`, [s.support_articles.map((a) => a.id), at])).length);

    for (const b of s.content_blocks) {
      const value = b.id === 'home' ? { ...b.value, hero: { ...(b.value.hero as Record<string, unknown>), photo: photo((b.value.hero as { photo: string | null }).photo, 'home hero') } } : b.value;
      tally('content_blocks', await upsert(tx, 'content_blocks', 'id', { id: b.id, value: JSON.stringify(value) }));
    }

    // Clinic settings (CONTENT-IMPORT §5): contact details, hours, sample off. Extra clinic fields ride along in the row.
    const [row] = await tx.query<{ clinic: Record<string, unknown>; settings: Record<string, unknown> }>('SELECT clinic, settings FROM app_settings WHERE id = 1');
    const c = s.clinic;
    // D-QA-80 / NF-84: the seed's `legalName` is the public trade name, not the registered one, so it doesn't fill
    // `clinic.legalName` (receipts fall back to the name until the Owner enters it on STF-31).
    const clinic = { ...row!.clinic, name: c.name, timezone: c.timezone, address: c.address, phone: c.phone, textLine: c.textLine, email: c.email, instagram: c.instagram, parking: c.parking, directionsText: c.directionsText, directionsUrl: c.directionsUrl };
    // applyDevSampleClinic's record of what it made up goes: the hours and phone are the clinic's own now.
    const rest = { ...row!.settings };
    delete rest.devSampleFilled;
    const oldHours = row!.settings.clinicHours as { closures?: string[] } | null;
    // NANO-17 phase 3 (HOME-SPEC §5): the rating line follows the seed's `home_layout` rating section, as STF-34 does.
    const seedLayout = s.content_blocks.find((b) => b.id === 'home_layout')?.value as { sections?: { key: string; on: boolean }[] } | undefined;
    const ratingOn = seedLayout?.sections?.find((x) => x.key === 'rating')?.on;
    const ratingLine = row!.settings.ratingLine as { on: boolean; source: string };
    const settings = {
      ...rest,
      clinicHours: { weekly: weeklyHours(c.hours), closures: oldHours?.closures ?? [] },
      ...(ratingOn === undefined ? {} : { ratingLine: { ...ratingLine, on: ratingOn } }),
      sample: false,
    };
    if (JSON.stringify(clinic) !== JSON.stringify(row!.clinic) || JSON.stringify(settings) !== JSON.stringify(row!.settings)) {
      await tx.query('UPDATE app_settings SET clinic = $1, settings = $2, version = version + 1, updated_at = $3 WHERE id = 1', [JSON.stringify(clinic), JSON.stringify(settings), at]);
      tally('app_settings', 'updated');
    } else tally('app_settings', null);
    for (const h of c.hours.filter((x) => x.note && !x.open)) notStored.push(`clinic hours: "${h.days}: ${h.note}" (clinicHours has no per-day note; the day is shown closed)`);

    // One open question per `_flags` entry (CONTENT-IMPORT §6); a flag already written, open or checked, is not written again.
    const allFlags = [
      ...(c._flags ?? []).map((note) => ({ entity: 'clinic', entityId: null as string | null, note })),
      ...s.services.flatMap((v) => (v._flags ?? []).map((note) => ({ entity: 'service', entityId: v.id as string | null, note }))),
      ...s.packages.flatMap((p) => (p._flags ?? []).map((note) => ({ entity: 'package', entityId: p.id as string | null, note }))),
    ];
    tally('content_flags', null);
    for (const f of allFlags) {
      const done = await tx.query(
        `INSERT INTO content_flags (entity, entity_id, note, created_at) SELECT $1::text, $2::text, $3::text, $4::timestamptz
          WHERE NOT EXISTS (SELECT 1 FROM content_flags WHERE entity = $1 AND entity_id IS NOT DISTINCT FROM $2::text AND note = $3) RETURNING id`,
        [f.entity, f.entityId, f.note, at],
      );
      if (done.length) tally('content_flags', 'inserted');
    }

    const changed = Object.values(counts).reduce((n, x) => n + x.inserted + x.updated + x.archived, 0);
    // One audit entry per import that changed something (STF-12); a re-run that changes nothing writes nothing.
    if (changed)
      await tx.query(
        `INSERT INTO audit_entries (actor_id, actor_roles, item, field, old_value, new_value, reason, device, at) VALUES ($1, $2, 'content:clinic-2026-12', 'import', NULL, $3, $4, 'import:clinic', $5)`,
        [owner.id, owner.roles.join(','), JSON.stringify(counts), `${IMPORT_NAME}. ${CONSENT_LINE}.`, at],
      );
    if (opts.dryRun) throw new DryRun();
    return changed;
  };

  let changed = 0;
  try {
    changed = await db.transaction(run);
  } catch (e) {
    if (!(e instanceof DryRun)) throw e;
    changed = Object.values(counts).reduce((n, x) => n + x.inserted + x.updated + x.archived, 0);
  }
  return { dryRun: !!opts.dryRun, counts, changed, notStored: [...new Set(notStored)], mediaBytes: files.reduce((n, b) => n + b.length, 0) };
}

export function formatReport(r: ImportReport): string {
  const lines = [`${IMPORT_NAME}${r.dryRun ? ' (dry run: nothing written)' : ''}`, `${'table'.padEnd(18)} inserted  updated  archived`];
  for (const [t, c] of Object.entries(r.counts)) lines.push(`${t.padEnd(18)} ${String(c.inserted).padStart(8)} ${String(c.updated).padStart(8)} ${String(c.archived).padStart(9)}`);
  lines.push(r.changed ? `${r.changed} row${r.changed === 1 ? '' : 's'} ${r.dryRun ? 'would change' : 'changed'}. ${CONSENT_LINE}.` : 'Nothing to change: the database already has this content.');
  if (r.notStored.length) lines.push('Not stored:', ...r.notStored.map((n) => `- ${n}`));
  return lines.join('\n');
}
