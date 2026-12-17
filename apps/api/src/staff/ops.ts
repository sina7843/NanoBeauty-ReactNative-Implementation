import {
  clinicUpdateSchema,
  giftSettingsUpdateSchema,
  homeLayoutPublishSchema,
  homeLayoutUpdateSchema,
  inboxQuerySchema,
  inboxStatusSchema,
  formatPhone,
  normalizePhone,
  GIFT_DESIGN_KEYS,
  FEE_LIMITS,
  pushCreateSchema,
  prepayUpdateSchema,
  pushUpdateSchema,
  replySchema,
  rulesUpdateSchema,
  versionedSchema,
  type CustomerProfile,
  type HomeLayout,
  type LedgerLine,
  type Permission,
  type PrepayPlan,
  type HomeLayoutView,
  type StaffHome,
  HOME_LOCKED_SECTIONS,
  type InboxThread,
  type Reports,
  type RequestDetail,
  type Settings,
  type ClosureCheck,
  type Today,
} from '@nano/contracts';
import { money } from '../money';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { Queryable } from '../db';
import { HttpError } from '../errors';
import { notify } from '../visits/routes';
import { depositStatus, depositsOf, prepayOf } from '../wallet/prepay';
import { walletFor } from '../wallet/routes';
import { effectiveBookingMode } from '../bookingGate';
import { hasRealPaymentMethod } from '../prepay';
import { diffFields, iso, staffKit } from './kit';
import { compareRecords } from './matchCompare';
import { periodRange } from './periods';
import { homeBlocks, liveLayout, normalizeSections } from '../content/home';
import { etransferCounts } from '../wallet/etransfer';

const DAY = 24 * 3600_000;
/** Visit statuses that show a payment led to a booking (as the NTF-15 job, wallet/deposits.ts). */
const BOOKED = ['confirmed', 'pending', 'changed', 'completed'];
const name = (first: string | null, last: string | null) => [first, last].filter(Boolean).join(' ') || null;
const outcomeText: Record<Settings['lateCancelOutcome'], string> = { keepDeposit: 'the deposit is kept', credit: 'the deposit becomes clinic credit', none: 'no charge' };

type SettingsRow = { version: number; settings: Settings; features: { legacyMembership: boolean }; clinic: Record<string, unknown> };

/** NANO-08 settings (STF-17/31/32/34), front-desk operations (STF-23–30), push composer (STF-35) and reports (STF-37). */
export function registerOpsRoutes(app: FastifyInstance, { now }: { now: () => number }) {
  const { db, integrations } = app;
  const { auth, can, pre, audit, conflict, staleConflict } = staffKit(app, now);

  // ---------- Settings: one versioned row; every change bumps the version so apps refetch (no rebuild) ----------

  async function lockSettings(tx: Queryable, version: number): Promise<SettingsRow> {
    const [row] = await tx.query<SettingsRow>('SELECT version, settings, features, clinic FROM app_settings WHERE id = 1 FOR UPDATE');
    if (row!.version !== version) throw await staleConflict(tx, 'settings');
    return row!;
  }
  async function saveSettings(tx: Queryable, request: FastifyRequest, before: SettingsRow, after: Omit<SettingsRow, 'version'>, reason: string) {
    const changes = [
      ...diffFields(before.settings, after.settings).map((c) => ({ ...c, field: `settings.${c.field}` })),
      ...diffFields(before.features, after.features).map((c) => ({ ...c, field: `features.${c.field}` })),
      ...diffFields(before.clinic, after.clinic).map((c) => ({ ...c, field: `clinic.${c.field}` })),
    ];
    if (!changes.length) return before.version;
    const [{ version }] = (await tx.query<{ version: number }>(
      'UPDATE app_settings SET settings = $1, features = $2, clinic = $3, version = version + 1, updated_at = $4 WHERE id = 1 RETURNING version',
      [JSON.stringify(after.settings), JSON.stringify(after.features), JSON.stringify(after.clinic), iso(now())],
    )) as [{ version: number }];
    for (const c of changes) await audit(tx, request, 'settings', c.field, c.old, c.new, reason);
    return version;
  }

  /**
   * NG-ST-24 c: booked visits that fall on these closure days (clinic dates), and the STF-31 sentence about them.
   * Used before saving (closure-check) and by the save itself, so both say the same thing.
   */
  async function closureOverlap(q: Queryable, dates: string[], tz: string) {
    const days = new Set<string>();
    let count = 0;
    if (dates.length) {
      const visits = await q.query<{ starts_at: Date }>(`SELECT starts_at FROM visits WHERE status IN ('confirmed', 'pending', 'changed') AND starts_at > $1`, [iso(now())]);
      for (const v of visits) {
        const d = v.starts_at.toLocaleDateString('en-CA', { timeZone: tz });
        if (!dates.includes(d)) continue;
        count++;
        days.add(d);
      }
    }
    const sorted = [...days].sort();
    const on = sorted.map((d) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${d}T12:00:00Z`))).join(', ');
    const label = count ? `${count} visit${count > 1 ? 's are' : ' is'} booked on ${on}. Closing doesn’t cancel them; contact each client first.` : null;
    return { count, days: sorted, label };
  }

  // STF-31 state=overlap: warn while editing, before Save.
  app.get('/v1/staff/settings/clinic/closure-check', pre('clinic.manage'), async (request): Promise<ClosureCheck> => {
    const { dates } = z.object({ dates: z.string().max(60 * 11).optional() }).parse(request.query);
    const list = (dates ?? '').split(',').map((d) => d.trim()).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).slice(0, 60);
    const { tz } = await clinicTz();
    return closureOverlap(db, list, tz);
  });

  app.put('/v1/staff/settings/clinic', pre('clinic.manage'), async (request) => {
    const body = clinicUpdateSchema.parse(request.body);
    return db.transaction(async (tx) => {
      const before = await lockSettings(tx, body.version);
      const clinic = {
        ...before.clinic,
        address: body.address,
        phone: body.phone,
        textLine: body.textLine ?? null,
        // D-QA-80: an older app doesn't send these, so they stay as they are.
        ...(body.legalName !== undefined ? { legalName: body.legalName || null } : {}),
        ...(body.gstNumber !== undefined ? { gstNumber: body.gstNumber || null } : {}),
        parking: body.parking,
        supportReplyTime: body.supportReplyTime,
      };
      const version = await saveSettings(tx, request, before, { ...before, clinic, settings: { ...before.settings, clinicHours: body.clinicHours } }, 'clinic info');
      // STF-31: a new closure doesn't move anyone's booking; staff see who is affected and move them in Fresha.
      const tz = String(before.clinic.timezone ?? 'America/Vancouver');
      const closures = new Set(body.clinicHours?.closures ?? []);
      const added = [...closures].filter((d) => !(before.settings.clinicHours?.closures ?? []).includes(d));
      // NG-ST-24 c: booked visits on a new closure are a warning to act on, not part of the green "saved" notice.
      const { count: affected, label: warning } = await closureOverlap(tx, added, tz);
      const notice = added.length
        ? affected
          ? 'Saved. Customers see the closure now.'
          : integrations.fresha.isConnected()
            ? 'No booked visits fall on the new closure.'
            : 'Bookings live in Fresha: check for visits on the new closure there.'
        : 'Support hub and contact pages show the new details now.';
      return { version, notice, warning };
    });
  });

  // STF-32: "The 14 visits already booked keep the rules they were booked under."
  app.get('/v1/staff/settings/rules/booked-count', pre('rules.manage'), async () => {
    const [{ n }] = (await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM visits WHERE status IN ('confirmed', 'pending', 'changed') AND starts_at > $1`, [iso(now())])) as [{ n: number }];
    return { count: n };
  });

  app.put('/v1/staff/settings/rules', pre('rules.manage'), async (request) => {
    const body = rulesUpdateSchema.parse(request.body);
    // D33: there's no Fresha booking API, so in-app booking can't be switched on (NANO-09 owns the gate).
    if (body.settings.bookingMode === 'inapp' && !integrations.booking.selected()) throw new HttpError(409, 'conflict', 'In-app booking needs a booking connection that doesn’t exist yet. It stays on hand-off to Fresha.');
    // D-QA-04: card payments are always on.
    // D-N12-C1: a business refusal is 409 with the server's sentence; 400 is for malformed input only (NG-API-9).
    if (!body.settings.paymentMethods.card) throw new HttpError(409, 'conflict', 'Card payments are always on.');
    if (body.settings.slotHoldWarningMinutes >= body.settings.slotHoldMinutes) throw new HttpError(400, 'validation_failed', 'The hold warning must come before the hold ends.');
    return db.transaction(async (tx) => {
      const before = await lockSettings(tx, body.version);
      // Saving the rules confirms them: the Sample badges come off (A1–A8).
      const settings: Settings = { ...before.settings, ...body.settings, sample: false };
      const version = await saveSettings(tx, request, before, { ...before, settings, features: body.features }, 'rules and settings');
      // The switch is only half of it: the provider must really take the method too (PAY 14).
      const PROVIDER_ID: Record<string, string> = { card: 'card', applePay: 'apple_pay', googlePay: 'google_pay', klarna: 'klarna', affirm: 'affirm' };
      const offered = integrations.payments.capabilities() as string[];
      const missing = Object.entries(settings.paymentMethods)
        .filter(([m, on]) => on && !offered.includes(PROVIDER_ID[m]!))
        .map(([m]) => m);
      const notice = missing.length ? `Switched on but not offered by the payment provider, so customers won’t see: ${missing.join(', ')}.` : 'Applies to new bookings and purchases from now on.';
      return { version, notice };
    });
  });

  // STF-46 "Pay before booking" (NANO-16, D-QA-45). Same versioned save and conflict pattern as STF-32; Owner only.
  app.put('/v1/staff/settings/prepay', pre('rules.manage'), async (request) => {
    const { version, prepay: input } = prepayUpdateSchema.parse(request.body);
    const invalid = (field: string, message: string) => new HttpError(422, 'validation_failed', message, { field: `prepay.${field}` });
    const email = input.etransfer.email?.trim() || null;
    if (!(input.amountCAD > 0) || input.amountCAD > 10_000) throw invalid('amountCAD', 'Enter a deposit between $0.01 and $10,000.');
    // NANO-17 (PAYMENT-RULES §6): Pay in full and Pay over time; missing (an older STF-46) keeps what is stored.
    const stored = prepayOf((await db.query<{ settings: { prepay?: unknown } }>('SELECT settings FROM app_settings WHERE id = 1'))[0]?.settings);
    const financing = input.financing ?? stored.financing;
    const payInFull = input.payInFull ?? stored.payInFull;
    const twoDp = (n: number) => Math.abs(Math.round(n * 100) - n * 100) < 1e-6;
    for (const k of ['offerFromCAD', 'highlightFromCAD'] as const)
      if (!(financing[k] >= 0) || financing[k] > 10_000 || !twoDp(financing[k])) throw invalid(`financing.${k}`, 'Enter an amount from $0 to $10,000.');
    if (!(financing.fee.percent >= 0) || financing.fee.percent > FEE_LIMITS.percentMax || !twoDp(financing.fee.percent))
      throw invalid('financing.fee.percent', 'Between 0% and 15%, up to 2 decimals.');
    if (!(financing.fee.fixedCAD >= 0) || financing.fee.fixedCAD > FEE_LIMITS.fixedMaxCAD || !twoDp(financing.fee.fixedCAD)) throw invalid('financing.fee.fixedCAD', 'Between $0 and $10.');
    if (input.etransfer.expireDays < 1 || input.etransfer.expireDays > 30) throw invalid('etransfer.expireDays', 'Between 1 and 30 days.');
    if (input.remindUnbookedDays < 1 || input.remindUnbookedDays > 30) throw invalid('remindUnbookedDays', 'Between 1 and 30 days.');
    if (email && !z.email().safeParse(email).success) throw invalid('etransfer.email', 'Enter a valid email.');
    if (input.etransfer.enabled && !email) throw invalid('etransfer.email', 'Add the email customers send e-Transfers to.');
    // `financingMinCAD` is still sent for one release (older apps read it): it follows `offerFromCAD`.
    const prepay = {
      ...input,
      amountCAD: Math.round(input.amountCAD * 100) / 100,
      payInFull,
      financing,
      financingMinCAD: financing.offerFromCAD,
      etransfer: { ...input.etransfer, email },
    };
    // Safety: never turn on a gate customers can't pay through (dev-provider methods don't count). Pay in full and
    // Pay over time count too (NANO-17): their card / wallet / Klarna / Affirm need the live provider, e-Transfer an email.
    if (prepay.enabled && !hasRealPaymentMethod(prepay, { live: integrations.payments.live === true }))
      throw new HttpError(422, 'NO_PAYMENT_METHOD', 'Can’t turn this on yet. Add the e-Transfer email or connect Stripe first.', { field: 'prepay.enabled' });
    return db.transaction(async (tx) => {
      const before = await lockSettings(tx, version);
      const version2 = await saveSettings(tx, request, before, { ...before, settings: { ...before.settings, prepay } }, 'pay before booking');
      return { version: version2, notice: 'Applies to new deposits from now on. Deposits already paid keep their rules.' };
    });
  });

  app.put('/v1/staff/settings/gifts', pre('giftcard.settings'), async (request) => {
    const range = (request.body as { gift?: { customRangeCAD?: unknown } } | null)?.gift?.customRangeCAD;
    if (Array.isArray(range) && typeof range[0] === 'number' && typeof range[1] === 'number' && range[1] <= range[0])
      throw new HttpError(400, 'validation_failed', 'Must be more than the minimum', { field: 'gift.customRangeCAD.1' });
    const body = giftSettingsUpdateSchema.parse(request.body);
    const [min, max] = body.gift.customRangeCAD;
    // NG-ST-5 / NG-ST-18: each refusal names the field it is about, so STF-17 shows it there.
    if (max <= min) throw new HttpError(400, 'validation_failed', 'Must be more than the minimum', { field: 'gift.customRangeCAD.1' });
    if (body.gift.presetsCAD.some((p) => p < min || p > max)) throw new HttpError(400, 'validation_failed', 'Preset amounts must be inside the custom range.', { field: 'gift.presetsCAD' });
    if (!body.gift.designs.length) throw new HttpError(400, 'validation_failed', 'Keep at least one design', { field: 'gift.designs' });
    if (body.gift.designs.some((d) => !(GIFT_DESIGN_KEYS as readonly string[]).includes(d))) throw new HttpError(400, 'validation_failed', 'Unknown design', { field: 'gift.designs' });
    return db.transaction(async (tx) => {
      const before = await lockSettings(tx, body.version);
      const settings = { ...before.settings, gift: { ...body.gift, expiry: null }, giftRefundDays: body.giftRefundDays };
      const version = await saveSettings(tx, request, before, { ...before, settings }, 'gift card settings');
      return { version, notice: 'New purchases use these settings.' };
    });
  });

  // ---------- Home layout (STF-34, HOME-SPEC §4): hero, 11 section switches, Popular treatments, two offers ----------

  type HomeDraft = HomeLayout;
  async function homeLayout(tx: Queryable): Promise<HomeLayoutView> {
    const [s] = await tx.query<SettingsRow & { home_layout_draft: HomeDraft | null }>('SELECT version, settings, home_layout_draft FROM app_settings WHERE id = 1');
    const [waiting] = await tx.query<{ id: string }>(`SELECT id FROM approvals WHERE item_type = 'home_layout' AND status = 'waiting'`);
    const rows = await tx.query<{ id: string; title: string; starts_at: Date; ends_at: Date; paused: boolean; home_rank: number | null }>(
      `SELECT id, title, starts_at, ends_at, paused, home_rank FROM campaigns WHERE published AND archived_at IS NULL AND ends_at > $1 ORDER BY starts_at`,
      [iso(now())],
    );
    const live = await liveLayout(tx);
    // Before the clinic import there is no stored concern list: Home uses the concerns' home_rank.
    const concerns = live.concerns ?? (await tx.query<{ id: string }>('SELECT id FROM concerns WHERE home_rank IS NOT NULL ORDER BY home_rank')).map((c) => c.id);
    const t = now();
    return {
      version: s!.version,
      offers: rows
        .filter((r) => r.home_rank)
        .sort((a, b) => a.home_rank! - b.home_rank!)
        .map((r) => r.id),
      ratingLine: s!.settings.ratingLine.on,
      sections: live.sections,
      featured: live.featured,
      featuredPackages: live.featuredPackages,
      concerns,
      hero: { photo: live.hero.photo, title: live.hero.title, subtitle: live.hero.subtitle, alt: live.hero.alt },
      draft: s!.home_layout_draft ?? null,
      waitingApprovalId: waiting?.id ?? null,
      candidates: rows.map((r) => ({ id: r.id, title: r.title, phase: r.paused ? 'paused' : r.starts_at.getTime() > t ? 'scheduled' : 'live', endsAt: r.ends_at.toISOString() })),
      resultsConsent: live.resultsConsent,
    };
  }

  /**
   * The draft as it will be stored: every id must be live (409 naming the field), each list once, and the section
   * rules applied (locked keys on, Results off without consent). `ratingLine` follows `sections.rating` when sent.
   */
  async function checkHomeDraft(tx: Queryable, body: HomeLayout, current: HomeLayoutView): Promise<HomeDraft> {
    const twice = (list: readonly string[] | undefined) => !!list && new Set(list).size !== list.length;
    if (twice(body.offers)) throw new HttpError(400, 'validation_failed', 'Choose two different offers.', { field: 'offers' });
    for (const field of ['featured', 'featuredPackages', 'concerns'] as const)
      if (twice(body[field])) throw new HttpError(400, 'validation_failed', 'Each one can be chosen once.', { field });
    const allowed = new Set(current.candidates.map((c) => c.id));
    if (body.offers.some((id) => !allowed.has(id))) throw new HttpError(409, 'conflict', 'Only published offers that haven’t ended can go on Home.', { field: 'offers' });
    const missing = async (sql: string, ids: readonly string[] | undefined) => !!ids?.length && (await tx.query<{ n: number }>(sql, [ids]))[0]!.n !== ids.length;
    if (await missing(`SELECT COUNT(*)::int AS n FROM services WHERE status = 'live' AND id = ANY($1)`, body.featured))
      throw new HttpError(409, 'conflict', 'Only live treatments can be Popular treatments.', { field: 'featured' });
    if (await missing(`SELECT COUNT(*)::int AS n FROM packages WHERE status = 'live' AND id = ANY($1)`, body.featuredPackages))
      throw new HttpError(409, 'conflict', 'Only live packages can go on Home.', { field: 'featuredPackages' });
    if (await missing('SELECT COUNT(*)::int AS n FROM concerns WHERE id = ANY($1)', body.concerns)) throw new HttpError(409, 'conflict', 'Unknown concern.', { field: 'concerns' });
    // The hero photo comes from the library and must be active (a draft or archived photo never reaches customers).
    if (body.hero?.photo && !(await tx.query(`SELECT 1 FROM media WHERE id::text = $1 AND status = 'active'`, [body.hero.photo.slice(6)])).length)
      throw new HttpError(409, 'conflict', 'Choose an active photo from the library.', { field: 'hero.photo' });
    const sections = body.sections ? normalizeSections(body.sections, { resultsConsent: current.resultsConsent }) : undefined;
    const ratingLine = sections ? sections.find((x) => x.key === 'rating')!.on : body.ratingLine;
    return { ...body, ratingLine, ...(sections ? { sections } : {}) };
  }

  app.get('/v1/staff/home-layout', pre('selling.draft'), async () => homeLayout(db));
  /**
   * STF-34 "Save draft" (NG-ST-16): saving never goes live. Owners publish the draft (STF-09 confirm), Editors submit
   * it for approval. The settings version is checked, not bumped, so customers' apps don't refetch Home for a draft.
   * ponytail: one shared draft, last save wins; a per-draft version if two people edit Home at once.
   */
  app.put('/v1/staff/home-layout', pre('selling.draft'), async (request) => {
    const { version: v, ...body } = homeLayoutUpdateSchema.parse(request.body);
    return db.transaction(async (tx) => {
      await lockSettings(tx, v);
      const current = await homeLayout(tx);
      if (current.waitingApprovalId) throw new HttpError(409, 'conflict', 'The Home layout is waiting for approval. Decide it in Approvals first.');
      const draft = await checkHomeDraft(tx, body, current);
      await tx.query('UPDATE app_settings SET home_layout_draft = $1 WHERE id = 1', [JSON.stringify(draft)]);
      const off = draft.sections?.filter((x) => !x.on).map((x) => x.key);
      await audit(
        tx,
        request,
        'home',
        'draft',
        null,
        [
          draft.offers.join(', ') || 'no offers',
          draft.ratingLine ? 'rating line on' : 'rating line off',
          ...(off ? [off.length ? `off: ${off.join(', ')}` : 'every section on'] : []),
          ...(draft.featured ? [`popular: ${draft.featured.join(', ') || 'none'}`] : []),
          ...(draft.hero ? [`hero: ${draft.hero.title}`] : []),
        ].join(' · '),
        'home layout draft',
      );
      return homeLayout(tx);
    });
  });
  app.post('/v1/staff/home-layout/publish', pre('selling.publish'), async (request) => {
    const { version } = homeLayoutPublishSchema.parse(request.body);
    return db.transaction(async (tx) => {
      await lockSettings(tx, version);
      const updated = await publishHome(tx, request);
      // An Owner publishing settles an Editor's waiting submission too.
      await tx.query(`UPDATE approvals SET status = 'approved', decided_by = $1, decided_at = $2 WHERE item_type = 'home_layout' AND status = 'waiting'`, [auth(request).customerId, iso(now())]);
      return { ...(await homeLayout(tx)), version: updated };
    });
  });
  app.post('/v1/staff/home-layout/submit', pre('selling.draft'), async (request) => {
    const { version } = homeLayoutPublishSchema.parse(request.body);
    return db.transaction(async (tx) => {
      await lockSettings(tx, version);
      const current = await homeLayout(tx);
      if (!current.draft) throw new HttpError(409, 'conflict', 'Save a draft first: there is nothing to submit.');
      await tx.query(
        `INSERT INTO approvals (item_type, item_id, item_name, submitted_by, fields, summary, status, created_at) VALUES ('home_layout', 'home', 'Home layout', $1, '{}', 'Home layout: sections, popular treatments, offers and hero', 'waiting', $2)
         ON CONFLICT (item_type, item_id) WHERE status = 'waiting' DO NOTHING`,
        [auth(request).customerId, iso(now())],
      );
      await audit(tx, request, 'home', 'state', 'draft', 'review', 'home layout submitted');
      const [a] = await tx.query<{ id: string }>(`SELECT id FROM approvals WHERE item_type = 'home_layout' AND status = 'waiting'`);
      const [who] = await tx.query<{ first_name: string | null }>('SELECT first_name FROM customers WHERE id = $1', [auth(request).customerId]);
      await notify(tx, { audience: 'staff', permission: 'selling.publish', template: 'NTF-12.approval_needed', data: { item: 'Home', who: who?.first_name ?? '', change: 'a layout change', approvalId: a!.id }, now: now() });
      return homeLayout(tx);
    });
  });
  app.approvalHandlers.set('home_layout', {
    publish: async (tx, request) => {
      await tx.query('SELECT version FROM app_settings WHERE id = 1 FOR UPDATE');
      await publishHome(tx, request);
    },
    reject: async (tx, request, _id, reason) => {
      await audit(tx, request, 'home', 'state', 'review', 'draft', `sent back: ${reason}`);
    },
    name: async () => 'Home layout',
  });

  /**
   * Makes the saved draft what customers see on Home, then clears it. Returns the new settings version. Offers go to
   * `campaigns.home_rank`, the rating line to settings, sections and lists to `content_blocks.home_layout`, the hero
   * to `content_blocks.home` (HOME-SPEC §5: the Home stays one call). A field the draft doesn't carry stays live.
   */
  async function publishHome(tx: Queryable, request: FastifyRequest): Promise<number> {
    const [row] = await tx.query<SettingsRow & { home_layout_draft: HomeDraft | null }>('SELECT version, settings, features, clinic, home_layout_draft FROM app_settings WHERE id = 1');
    const before: SettingsRow = row!;
    const body = row!.home_layout_draft;
    if (!body) throw new HttpError(409, 'conflict', 'Save a draft first: there is nothing to publish.');
    const current = await homeLayout(tx);
    const allowed = new Set(current.candidates.map((c) => c.id));
    if (body.offers.some((id) => !allowed.has(id))) throw new HttpError(409, 'conflict', 'An offer in this draft has ended or was unpublished. Choose again.');
    await tx.query('UPDATE campaigns SET home_rank = NULL WHERE home_rank IS NOT NULL');
    for (const [i, id] of body.offers.entries()) await tx.query('UPDATE campaigns SET home_rank = $2 WHERE id = $1', [id, i + 1]);
    let changed = JSON.stringify(current.offers) !== JSON.stringify(body.offers);
    if (changed) await audit(tx, request, 'home', 'offers', current.offers.join(', ') || null, body.offers.join(', ') || null, 'home layout');

    const { home, layout } = await homeBlocks(tx);
    const sections = normalizeSections(body.sections ?? current.sections, { resultsConsent: current.resultsConsent, rating: body.ratingLine });
    const nextLayout = {
      ...layout,
      sections: sections.map((x) => ({ ...x, locked: HOME_LOCKED_SECTIONS.includes(x.key) })),
      featured: body.featured ?? current.featured,
      featuredPackages: body.featuredPackages ?? current.featuredPackages,
      concerns: body.concerns ?? current.concerns,
    };
    const put = (id: string, value: unknown) => tx.query('INSERT INTO content_blocks (id, value) VALUES ($1, $2) ON CONFLICT (id) DO UPDATE SET value = EXCLUDED.value', [id, JSON.stringify(value)]);
    for (const field of ['sections', 'featured', 'featuredPackages', 'concerns'] as const) {
      if (JSON.stringify(layout[field] ?? null) === JSON.stringify(nextLayout[field])) continue;
      changed = true;
      await audit(tx, request, 'home', field, JSON.stringify(layout[field] ?? null), JSON.stringify(nextLayout[field]), 'home layout');
    }
    await put('home_layout', nextLayout);
    if (body.hero && JSON.stringify({ ...current.hero }) !== JSON.stringify(body.hero)) {
      changed = true;
      await put('home', { ...(home ?? { sample: false }), hero: { ...home?.hero, ...body.hero } });
      await audit(tx, request, 'home', 'hero', `${current.hero.title} · ${current.hero.subtitle}`, `${body.hero.title} · ${body.hero.subtitle}`, 'home layout');
    }

    const settings = { ...before.settings, ratingLine: { ...before.settings.ratingLine, on: body.ratingLine } };
    let version = await saveSettings(tx, request, before, { ...before, settings }, 'home layout');
    // Home changed without a settings change: still bump so apps refetch Home.
    if (version === before.version && changed) {
      [{ version }] = (await tx.query<{ version: number }>('UPDATE app_settings SET version = version + 1, updated_at = $1 WHERE id = 1 RETURNING version', [iso(now())])) as [{ version: number }];
    }
    await tx.query('UPDATE app_settings SET home_layout_draft = NULL WHERE id = 1');
    await audit(tx, request, 'home', 'state', 'draft', 'live', 'published Home layout');
    return version;
  }


  // ---------- Today and requests (STF-23/24) ----------

  async function clinicTz() {
    const [s] = await db.query<SettingsRow>('SELECT settings, clinic FROM app_settings WHERE id = 1');
    return { tz: String(s!.clinic.timezone ?? 'America/Vancouver'), settings: s!.settings };
  }
  const isLate = (visitAt: Date, requestedAt: Date, hours: number) => visitAt.getTime() - requestedAt.getTime() < hours * 3600_000;

  app.get('/v1/staff/today', pre('today.view'), async (request): Promise<Today> => {
    const { tz, settings } = await clinicTz();
    // STF-23 for another clinic day ("See the 3 visits" from a closure, NG-ST-24 c); default today.
    const { date } = z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional() }).parse(request.query);
    const t = date ? Date.parse(`${date}T12:00:00Z`) : now();
    const day = (d: Date | number) => new Date(d).toLocaleDateString('en-CA', { timeZone: tz });
    // Visits the app knows about (in-app bookings or Fresha read-back). Without a read-back, Fresha is the diary.
    // Only today's (clinic day) visits that are still on: cancelled and no-show ones aren't appointments (NG-ST-9).
    const visits = await db.query<{ id: string; starts_at: Date; service_name: string; professional_name: string | null; status: string; first_name: string | null; last_name: string | null }>(
      `SELECT v.id, v.starts_at, v.service_name, v.professional_name, v.status, c.first_name, c.last_name FROM visits v JOIN customers c ON c.id = v.customer_id
        WHERE v.starts_at BETWEEN $1 AND $2 AND v.status NOT IN ('cancelled', 'noshow') ORDER BY v.starts_at`,
      [iso(t - DAY), iso(t + 2 * DAY)],
    );
    const requests = await db.query<{ id: string; reference: string; type: 'change' | 'cancel'; status: string; message: string; created_at: Date; starts_at: Date; first_name: string | null; last_name: string | null }>(
      `SELECT r.id, r.reference, r.type, r.status, r.message, r.created_at, v.starts_at, c.first_name, c.last_name
         FROM visit_requests r JOIN visits v ON v.id = r.visit_id JOIN customers c ON c.id = r.customer_id
        WHERE r.status IN ('submitted', 'in_progress', 'call_needed', 'approved') ORDER BY r.created_at`,
    );
    return {
      bookingMode: effectiveBookingMode(settings.bookingMode, integrations),
      synced: integrations.fresha.isConnected(),
      visits: visits
        .filter((v) => day(v.starts_at) === day(t))
        .map((v) => ({ id: v.id, at: v.starts_at.toISOString(), customer: name(v.first_name, v.last_name) ?? 'Client', service: v.service_name, professional: v.professional_name, status: v.status })),
      requests: requests.map((r) => ({
        id: r.id,
        reference: r.reference,
        customer: name(r.first_name, r.last_name) ?? 'Client',
        type: r.type,
        status: r.status,
        message: r.message,
        visitAt: r.starts_at.toISOString(),
        late: isLate(r.starts_at, r.created_at, settings.freeChangeHours),
        createdAt: r.created_at.toISOString(),
      })),
    };
  });

  /**
   * STF-01 Today hero and "Needs you" (HOME-SPEC §3), one call, computed here and filtered by the caller's permissions
   * (the same ones the STF-01 tiles use). A row at 0 is left out, except "e-Transfers to check" (shown as Done).
   * "Unused" is the deposit instrument's ledger status (WAL-14), whatever its plan (deposit, full, financed).
   */
  app.get(
    '/v1/staff/home',
    {
      onRequest: async (request) => {
        await can()(request);
        if (!auth(request).permissions.length) throw new HttpError(403, 'forbidden', 'Your role can’t do this.', { missingPermission: 'today.view' });
      },
    },
    async (request): Promise<StaffHome> => {
      const has = (p: Permission) => auth(request).permissions.includes(p);
      const t = now();
      const { tz, settings } = await clinicTz();
      const day = (d: Date | number) => new Date(d).toLocaleDateString('en-CA', { timeZone: tz });
      const row = (key: StaffHome['needs'][number]['key'], count: number, extra: Partial<StaffHome['needs'][number]> = {}) => ({ key, count, since: null, overdueName: null, first: null, remindDays: null, ...extra });
      const needs: StaffHome['needs'] = [];
      const kpis: StaffHome['kpis'] = [];
      const desk = has('today.view');
      const prepayRows = has('prepay.deposit.apply');

      // Unused prepayments, with each customer's visits (today's, and whether one was booked after paying).
      const paid = prepayRows ? await unusedPrepayments() : [];
      const visits = paid.length
        ? await db.query<{ customer_id: string; starts_at: Date; first_seen_at: Date; status: string }>(
            `SELECT customer_id, starts_at, first_seen_at, status FROM visits WHERE customer_id = ANY($1) ORDER BY starts_at`,
            [[...new Set(paid.map((p) => p.customer_id))]],
          )
        : [];
      const today = visits.filter((v) => day(v.starts_at) === day(t) && v.status !== 'cancelled' && v.status !== 'noshow');
      const atCheckout = paid.filter((p) => today.some((v) => v.customer_id === p.customer_id));
      const firstVisit = today.find((v) => atCheckout.some((p) => p.customer_id === v.customer_id));
      const firstPaid = firstVisit && atCheckout.find((p) => p.customer_id === firstVisit.customer_id);
      const remindDays = prepayOf(settings).remindUnbookedDays;
      const unbooked = paid.filter(
        (p) => p.paid_at.getTime() <= t - remindDays * DAY && !visits.some((v) => v.customer_id === p.customer_id && v.first_seen_at >= p.paid_at && BOOKED.includes(v.status)),
      );
      const [{ missing, live }] = (await db.query<{ missing: number; live: number }>(
        `SELECT COUNT(*) FILTER (WHERE s.photo IS NULL OR (s.photo LIKE 'media:%' AND NOT EXISTS (SELECT 1 FROM media m WHERE m.id::text = substr(s.photo, 7) AND m.status = 'active')))::int AS missing,
                COUNT(*)::int AS live
           FROM services s WHERE s.status = 'live'`,
      )) as [{ missing: number; live: number }];

      if (has('prepay.etransfer.confirm')) {
        const { pending } = await etransferCounts(db, t);
        const [oldest] = await db.query<{ first_name: string | null; last_name: string | null; sent: Date }>(
          `SELECT c.first_name, c.last_name, COALESCE(a.customer_sent_at, a.created_at) AS sent FROM payment_attempts a JOIN orders o ON o.id = a.order_id JOIN customers c ON c.id = o.customer_id
            WHERE a.method = 'etransfer' AND a.status = 'processing' ORDER BY a.customer_sent_at ASC NULLS LAST, a.created_at ASC LIMIT 1`,
        );
        needs.push(row('etransfers', pending, oldest ? { since: oldest.sent.toISOString(), overdueName: t - oldest.sent.getTime() > DAY ? name(oldest.first_name, oldest.last_name) : null } : {}));
        if (desk) kpis.push({ key: 'etransfersPending', value: pending });
      }
      if (prepayRows) {
        if (atCheckout.length)
          needs.push(
            row('applyAtCheckout', new Set(atCheckout.map((p) => p.customer_id)).size, {
              since: firstVisit!.starts_at.toISOString(),
              first: { customerId: firstPaid!.customer_id, name: name(firstPaid!.first_name, firstPaid!.last_name) ?? 'Client', amountCAD: firstPaid!.amount_cents / 100, plan: firstPaid!.plan ?? 'deposit', visitAt: firstVisit!.starts_at.toISOString() },
            }),
          );
        if (unbooked.length) needs.push(row('paidNotBooked', unbooked.length, { since: unbooked[0]!.paid_at.toISOString(), remindDays }));
      }
      if (has('content.draft') && missing > 0) needs.push(row('missingPhotos', missing));
      if (has('rules.manage')) {
        const [{ n }] = (await db.query<{ n: number }>(`SELECT COUNT(*)::int AS n FROM content_flags WHERE entity = 'clinic' AND resolved_at IS NULL`)) as [{ n: number }];
        if (n > 0) needs.push(row('clinicDetails', n));
      }

      if (desk) {
        // Visits today only with the Fresha read-back: without it the app doesn't know the diary (tile hidden).
        if (integrations.fresha.isConnected()) {
          const [{ n }] = (await db.query<{ n: number }>(
            `SELECT COUNT(*)::int AS n FROM visits WHERE starts_at BETWEEN $1 AND $2 AND status NOT IN ('cancelled', 'noshow') AND to_char(starts_at AT TIME ZONE $3, 'YYYY-MM-DD') = $4`,
            [iso(t - DAY), iso(t + DAY), tz, day(t)],
          )) as [{ n: number }];
          kpis.unshift({ key: 'visitsToday', value: n });
        }
        if (prepayRows) kpis.push({ key: 'paidAheadCAD', value: atCheckout.reduce((sum, p) => sum + p.amount_cents, 0) / 100 });
      } else if (has('content.draft')) {
        const [{ n }] = (await db.query<{ n: number }>(`SELECT COUNT(*)::int AS n FROM approvals WHERE status = 'waiting' AND submitted_by = $1`, [auth(request).customerId])) as [{ n: number }];
        kpis.push({ key: 'draftsWaiting', value: n }, { key: 'needPhoto', value: missing }, { key: 'liveTreatments', value: live });
      }
      return { kpis, needs };
    },
  );

  /** Every unused prepayment (WAL-14 status from the ledger), oldest paid first. */
  async function unusedPrepayments() {
    const rows = await db.query<{ id: string; customer_id: string; first_name: string | null; last_name: string | null; amount_cents: number; paid_at: Date; plan: PrepayPlan | null }>(
      `SELECT w.id, w.customer_id, c.first_name, c.last_name, l.amount_cents, l.created_at AS paid_at, o.plan
         FROM wallet_instruments w JOIN ledger_entries l ON l.instrument_id = w.id AND l.kind = 'purchase' JOIN customers c ON c.id = w.customer_id
         LEFT JOIN orders o ON o.id = w.order_id
        WHERE w.kind = 'deposit' AND w.status <> 'voided' AND c.deleted_at IS NULL ORDER BY l.created_at`,
    );
    if (!rows.length) return [];
    const lines = await db.query<{ instrument_id: string; kind: LedgerLine['kind']; created_at: Date }>(
      'SELECT instrument_id, kind, created_at FROM ledger_entries WHERE instrument_id = ANY($1) ORDER BY created_at, id',
      [rows.map((r) => r.id)],
    );
    return rows.filter((r) => depositStatus(lines.filter((l) => l.instrument_id === r.id).map((l) => ({ kind: l.kind, createdAt: l.created_at }))).status === 'unused');
  }

  app.get('/v1/staff/requests/:id', pre('requests.manage'), async (request): Promise<RequestDetail> => {
    const { id } = z.object({ id: z.uuid() }).parse(request.params);
    const [r] = await db.query<{
      id: string;
      reference: string;
      type: 'change' | 'cancel';
      status: RequestDetail['status'];
      message: string;
      created_at: Date;
      customer_id: string;
      first_name: string | null;
      last_name: string | null;
      phone_e164: string;
      external_ref: string;
      service_name: string;
      starts_at: Date;
      source: string;
      professional_name: string | null;
      closed_silently: boolean;
    }>(
      `SELECT r.id, r.reference, r.type, r.status, r.message, r.created_at, r.customer_id, r.closed_silently, c.first_name, c.last_name, c.phone_e164,
              v.external_ref, v.service_name, v.starts_at, v.source, v.professional_name
         FROM visit_requests r JOIN visits v ON v.id = r.visit_id JOIN customers c ON c.id = r.customer_id WHERE r.id = $1`,
      [id],
    );
    if (!r) throw new HttpError(404, 'not_found', 'Request not found.');
    const { settings, tz } = await clinicTz();
    const [{ n }] = (await db.query<{ n: string }>(`SELECT COUNT(*)::text AS n FROM visits WHERE customer_id = $1 AND status = 'completed'`, [r.customer_id])) as [{ n: string }];
    // STF-24 done: who handled it, as an audit line ("Naz moved it in Fresha to Tue 6 Oct, 10:00 and marked the request done").
    const when = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: tz })
      .format(r.starts_at)
      .replace(/^(\w+) (\d+ \w+),? /, '$1 $2, ');
    const handoff = settings.bookingMode !== 'inapp';
    const steps = await db.query<{ by: string | null; new_value: string; at: Date }>(
      `SELECT NULLIF(TRIM(c.first_name), '') AS by, e.new_value, e.at FROM audit_entries e LEFT JOIN customers c ON c.id = e.actor_id
        WHERE e.item = $1 AND e.field = 'status' ORDER BY e.at DESC LIMIT 10`,
      [`visit_request:${r.id}`],
    );
    const verb = (to: string) =>
      to === 'done'
        ? r.closed_silently
          ? 'closed the request without a message'
          : handoff
          ? r.type === 'cancel'
            ? 'cancelled it in Fresha and marked the request done'
            : `moved it in Fresha to ${when} and marked the request done`
          : r.type === 'cancel'
            ? 'cancelled the visit and marked the request done'
            : `marked the request done`
        : to === 'approved'
          ? r.type === 'cancel'
            ? 'approved the cancellation'
            : `approved and moved to ${when}`
          : to === 'declined'
            ? 'declined the request'
            : to === 'call_needed'
              ? 'asked for a call'
              : 'started on it';
    const late = isLate(r.starts_at, r.created_at, settings.freeChangeHours);
    const outcome = r.type === 'cancel' ? settings.lateCancelOutcome : settings.lateChangeOutcome;
    return {
      id: r.id,
      reference: r.reference,
      type: r.type,
      status: r.status,
      message: r.message,
      createdAt: r.created_at.toISOString(),
      customer: { id: r.customer_id, name: name(r.first_name, r.last_name) ?? 'Client', phone: formatPhone(r.phone_e164), phoneE164: r.phone_e164, pastVisits: Number(n) },
      visit: { ref: r.external_ref, service: r.service_name, at: r.starts_at.toISOString(), source: r.source, professional: r.professional_name },
      late,
      // STF-24: "Inside the free-change window (48 h)" / "Late-change rule from Rules: deposit becomes clinic credit".
      lateRule: `${late ? 'Inside' : 'Outside'} the free-change window (${settings.freeChangeHours} h)`,
      lateRuleDetail: late
        ? `Late-${r.type === 'cancel' ? 'cancel' : 'change'} rule from Rules: ${outcomeText[outcome].replace(/^the /, '')}`
        : `Free to ${r.type === 'cancel' ? 'cancel' : 'change'}`,
      freshaUrl: integrations.fresha.handoffUrl(),
      history: steps.map((s) => ({ actor: s.by ?? 'Staff', action: verb(s.new_value), at: s.at.toISOString() })),
    };
  });

  // ---------- Customers (STF-26/27/28) ----------

  app.get('/v1/staff/customers', pre('customers.view'), async (request) => {
    const { q } = z.object({ q: z.string().trim().max(60).default('') }).parse(request.query);
    const phone = normalizePhone(q);
    const digits = q.replace(/\D/g, '');
    const term = q.toLowerCase();
    const rows = await db.query<{ id: string; first_name: string | null; last_name: string | null; phone_e164: string; last_visit: Date | null; check: boolean }>(
      `SELECT c.id, c.first_name, c.last_name, c.phone_e164, (SELECT MAX(starts_at) FROM visits v WHERE v.customer_id = c.id AND v.starts_at <= $4) AS last_visit,
              EXISTS (SELECT 1 FROM legacy_match_cases m WHERE m.customer_id = c.id AND m.status = 'awaiting_clinic') AS check
         FROM customers c
        WHERE c.deleted_at IS NULL AND NOT EXISTS (SELECT 1 FROM staff_roles s WHERE s.customer_id = c.id)
          AND ($1 = '' OR c.phone_e164 = $2 OR (length($3) >= 4 AND c.phone_e164 LIKE '%' || $3)
               OR position($1 in lower(CONCAT(c.first_name, ' ', c.last_name))) > 0)
        ORDER BY c.updated_at DESC LIMIT 30`,
      [term, phone ?? '', digits, iso(now())],
    );
    // STF-26 "Check match": an old-app record may be this person's (NG-ST-24 d).
    return rows.map((c) => ({ id: c.id, name: name(c.first_name, c.last_name), phone: formatPhone(c.phone_e164), phoneE164: c.phone_e164, lastVisit: c.last_visit?.toISOString() ?? null, match: c.check ? ('check' as const) : ('none' as const) }));
  });

  app.get('/v1/staff/customers/:id', pre('customers.view'), async (request): Promise<CustomerProfile> => {
    const seesInbox = auth(request).permissions.includes('inbox.manage');
    const { id } = z.object({ id: z.uuid() }).parse(request.params);
    const [c] = await db.query<{ id: string; first_name: string | null; last_name: string | null; phone_e164: string; email: string | null; created_at: Date }>(
      'SELECT id, first_name, last_name, phone_e164, email, created_at FROM customers WHERE id = $1 AND deleted_at IS NULL',
      [id],
    );
    if (!c) throw new HttpError(404, 'not_found', 'Customer not found.');
    const [consent] = await db.query<{ granted: boolean }>(`SELECT granted FROM consents WHERE customer_id = $1 AND purpose = 'marketing' ORDER BY recorded_at DESC, id DESC LIMIT 1`, [id]);
    const visits = await db.query<{ external_ref: string; service_name: string; starts_at: Date; status: string; professional_name: string | null }>(
      'SELECT external_ref, service_name, starts_at, status, professional_name FROM visits WHERE customer_id = $1 ORDER BY starts_at DESC LIMIT 20',
      [id],
    );
    const [pc] = await db.query<{ n: string }>("SELECT COUNT(*)::text AS n FROM visits WHERE customer_id = $1 AND starts_at < $2 AND status IN ('completed', 'noshow')", [id, iso(now())]);
    // Deposits have their own STF-27 section (NANO-16); Value lists credit, packages and gift cards.
    const value = (await walletFor(db, id, now())).filter((i) => i.role === 'owner' && i.status === 'active' && i.kind !== 'deposit');
    const perms = auth(request).permissions;
    // STF-27 "Deposits": unused deposits for whoever applies or refunds them; pending e-Transfers for whoever confirms them.
    const deposits = perms.includes('prepay.deposit.apply') || perms.includes('prepay.deposit.refund') ? (await depositsOf(db, id)).filter((d) => d.status === 'unused') : null;
    const pendingEtransfers = perms.includes('prepay.etransfer.confirm')
      ? (
          await db.query<{ provider_ref: string; amount_cents: number; service_label: string | null; plan: 'deposit' | 'full' | 'financed' | null }>(
            `SELECT a.provider_ref, a.amount_cents, o.service_label, o.plan FROM payment_attempts a JOIN orders o ON o.id = a.order_id
              WHERE o.customer_id = $1 AND o.kind = 'deposit' AND o.status = 'pending' AND a.method = 'etransfer' AND a.status = 'processing' ORDER BY a.created_at`,
            [id],
          )
        ).map((r) => ({ reference: r.provider_ref, amountCAD: r.amount_cents / 100, serviceLabel: r.service_label, plan: r.plan ?? 'deposit' }))
      : null;
    const [match] = await db.query<{ id: string; reference: string; state: string; decision: string }>(
      `SELECT id, reference, state, decision FROM legacy_match_cases WHERE customer_id = $1 AND status = 'awaiting_clinic' LIMIT 1`,
      [id],
    );
    const [q] = await db.query<{ id: string; message: string }>('SELECT id, message FROM support_questions WHERE customer_id = $1 ORDER BY created_at DESC LIMIT 1', [id]);
    return {
      id: c.id,
      name: name(c.first_name, c.last_name),
      phone: formatPhone(c.phone_e164),
      phoneE164: c.phone_e164,
      email: c.email,
      since: c.created_at.toISOString(),
      offers: consent?.granted ?? false,
      visits: visits.map((v) => ({ ref: v.external_ref, service: v.service_name, at: v.starts_at.toISOString(), status: v.status, professional: v.professional_name })),
      value: value.map((i) => ({
        id: i.id,
        label: i.label,
        value: i.sessions ? `${i.sessions.remaining} of ${i.sessions.total} sessions` : money(i.balanceCents ?? 0),
      })),
      pastVisitCount: Number(pc!.n),
      openMatchCase: match ?? null,
      // Support messages are inbox data: shown only to roles that handle the inbox.
      lastMessage: seesInbox ? (q?.message ?? null) : null,
      // R5-DEV-3: STF-27 Messages opens that thread (STF-30).
      lastMessageId: seesInbox ? (q?.id ?? null) : null,
      deposits,
      pendingEtransfers,
    };
  });

  // STF-28: the clinic compares the new account with the old app's record. Read-only; nothing moves here.
  app.get('/v1/staff/match-cases/:id', pre('accountMatch.resolve'), async (request) => {
    const { id } = z.object({ id: z.uuid() }).parse(request.params);
    const [m] = await db.query<{ id: string; reference: string; status: string; decision: string; phone_e164: string; first_name: string | null; last_name: string | null; email: string | null }>(
      `SELECT m.id, m.reference, m.status, m.decision, c.phone_e164, c.first_name, c.last_name, c.email FROM legacy_match_cases m JOIN customers c ON c.id = m.customer_id WHERE m.id = $1`,
      [id],
    );
    if (!m) throw new HttpError(404, 'not_found', 'Case not found.');
    const found = await integrations.legacy.findByPhone(m.phone_e164);
    const record = found.status === 'found' ? found.record : null;
    const fullName = name(m.first_name, m.last_name);
    return {
      id: m.id,
      reference: m.reference,
      status: m.status,
      decision: m.decision,
      newRecord: { name: fullName, phone: formatPhone(m.phone_e164) },
      oldRecord: record ? { name: `${record.firstName} ${record.lastName}`, phone: formatPhone(m.phone_e164), items: record.items } : null,
      sameName: !!record && (fullName ?? '').trim().toLowerCase() === `${record.firstName} ${record.lastName}`.toLowerCase(),
      ...compareRecords(record, { name: fullName, phoneMasked: formatPhone(m.phone_e164), email: m.email }),
    };
  });

  // ---------- Support inbox (STF-29/30) ----------

  const INBOX_PAGE = 50;
  type QuestionRow = { id: string; reference: string; customer_id: string; topic: string; channel: 'text' | 'email' | 'app'; message: string; status: 'new' | 'in_progress' | 'waiting' | 'done'; created_at: Date; about_reference: string | null; first_name: string | null; last_name: string | null };
  const QUESTION_SQL = `SELECT q.*, c.first_name, c.last_name FROM support_questions q JOIN customers c ON c.id = q.customer_id`;
  const toRow = (q: QuestionRow) => ({
    id: q.id,
    reference: q.reference,
    customer: name(q.first_name, q.last_name) ?? 'Client',
    topic: q.topic,
    about: q.about_reference,
    status: q.status,
    preview: q.message.slice(0, 120),
    createdAt: q.created_at.toISOString(),
  });
  async function thread(id: string): Promise<InboxThread> {
    const [q] = await db.query<QuestionRow>(`${QUESTION_SQL} WHERE q.id = $1`, [id]);
    if (!q) throw new HttpError(404, 'not_found', 'Message not found.');
    const replies = await db.query<{ id: string; message: string; channel: 'text' | 'email' | 'app'; delivery: 'pending' | 'sent' | 'failed'; created_at: Date; first_name: string | null }>(
      'SELECT r.id, r.message, r.channel, r.delivery, r.created_at, c.first_name FROM support_replies r LEFT JOIN customers c ON c.id = r.author_id WHERE r.question_id = $1 ORDER BY r.created_at',
      [id],
    );
    const [who] = await db.query<{ email: string | null }>('SELECT email FROM customers WHERE id = $1', [q.customer_id]);
    return {
      ...toRow(q),
      hasEmail: !!who?.email,
      customerId: q.customer_id,
      channel: q.channel,
      message: q.message,
      replies: replies.map((r) => ({ id: r.id, message: r.message, channel: r.channel, delivery: r.delivery, createdAt: r.created_at.toISOString(), by: r.first_name ?? 'Clinic' })),
    };
  }

  // STF-29: filtered by the server and paged newest first, so an old open question is never cut off (NG-ST-11).
  app.get('/v1/staff/inbox', pre('inbox.manage'), async (request) => {
    const { status, before, q: term } = inboxQuerySchema.extend({ q: z.string().trim().max(60).default('') }).parse(request.query);
    const where = status === 'open' ? `q.status <> 'done'` : status === 'all' ? 'true' : 'q.status = $1';
    // STF-29 "Search messages": customer name, topic, message, or the reference it is about (N-STF-22).
    const search = `AND ($2::text = '' OR position(lower($2) in lower(CONCAT(c.first_name, ' ', c.last_name, ' ', q.topic, ' ', q.message, ' ', q.reference, ' ', COALESCE(q.about_reference, '')))) > 0)`;
    const args: unknown[] = [status, term];
    const [cursorAt, cursorId] = before ? before.split('|') : [];
    const page = cursorAt && cursorId ? `AND (q.created_at, q.id) < ($3::timestamptz, $4::uuid)` : '';
    if (page) args.push(cursorAt, cursorId);
    const rows = await db.query<QuestionRow>(`${QUESTION_SQL} WHERE ($1::text IS NOT NULL) AND ${where} ${search} ${page} ORDER BY q.created_at DESC, q.id DESC LIMIT ${INBOX_PAGE + 1}`, args);
    const [{ n }] = (await db.query<{ n: string }>(`SELECT count(*)::text AS n FROM support_questions q JOIN customers c ON c.id = q.customer_id WHERE ($1::text IS NOT NULL) AND ${where} ${search}`, [status, term])) as [{ n: string }];
    const items = rows.slice(0, INBOX_PAGE);
    const last = items[items.length - 1];
    return { items: items.map(toRow), next: rows.length > INBOX_PAGE && last ? `${last.created_at.toISOString()}|${last.id}` : null, total: Number(n) };
  });
  app.get('/v1/staff/inbox/:id', pre('inbox.manage'), async (request) => thread(z.object({ id: z.uuid() }).parse(request.params).id));

  app.put('/v1/staff/inbox/:id/status', pre('inbox.manage'), async (request) => {
    const { id } = z.object({ id: z.uuid() }).parse(request.params);
    const { status } = inboxStatusSchema.parse(request.body);
    await db.transaction(async (tx) => {
      const [q] = await tx.query<{ status: string }>('SELECT status FROM support_questions WHERE id = $1 FOR UPDATE', [id]);
      if (!q) throw new HttpError(404, 'not_found', 'Message not found.');
      if (q.status === status) return;
      await tx.query('UPDATE support_questions SET status = $2 WHERE id = $1', [id, status]);
      await audit(tx, request, `support:${id}`, 'status', q.status, status, null);
    });
    return thread(id);
  });

  // A reply goes out the way the customer asked to hear back; a failed send is shown, never reported as sent.
  app.post('/v1/staff/inbox/:id/replies', { ...pre('inbox.manage'), config: { rateLimit: { max: 20, timeWindow: '1 minute' } } }, async (request) => {
    const { id } = z.object({ id: z.uuid() }).parse(request.params);
    const body = replySchema.parse(request.body);
    const ctx = auth(request);
    const [q] = await db.query<QuestionRow & { phone_e164: string; email: string | null }>(
      `SELECT q.*, c.phone_e164, c.email, c.first_name, c.last_name FROM support_questions q JOIN customers c ON c.id = q.customer_id WHERE q.id = $1 AND c.deleted_at IS NULL`,
      [id],
    );
    if (!q) throw new HttpError(404, 'not_found', 'Message not found.');
    if (body.channel === 'email' && !q.email) throw new HttpError(409, 'conflict', 'This customer has no email address: reply by text or in the app.');
    // Claim the key first: a double tap or a retry finds the row and sends nothing more.
    const [claimed] = await db.query<{ id: string }>(
      `INSERT INTO support_replies (question_id, author_id, channel, message, delivery, idempotency_key, created_at) VALUES ($1, $2, $3, $4, 'pending', $5, $6)
       ON CONFLICT (idempotency_key) DO NOTHING RETURNING id`,
      [id, ctx.customerId, body.channel, body.message, `${id}:${body.idempotencyKey}`, iso(now())],
    );
    if (!claimed) return thread(id);
    let delivery: 'sent' | 'failed' = 'sent';
    if (body.channel !== 'app') {
      delivery = await integrations.messages
        .send({ channel: body.channel === 'text' ? 'sms' : 'email', to: body.channel === 'text' ? q.phone_e164 : q.email!, template: 'NTF-10.support_reply', data: { reference: q.reference, message: body.message } })
        .then(
          () => 'sent' as const,
          () => 'failed' as const,
        );
    }
    await db.transaction(async (tx) => {
      await tx.query('UPDATE support_replies SET delivery = $2 WHERE id = $1', [claimed.id, delivery]);
      if (delivery === 'sent') {
        // Every reply also lands in the customer's in-app inbox (NTF-10).
        // The topic goes on the lock screen, never the reply itself (NG-WP-4).
        await notify(tx, { audience: 'customer', customerId: q.customer_id, template: 'NTF-10.support_reply', data: { reference: q.reference, message: body.message, topic: q.topic }, now: now() });
        if (q.status !== 'done') await tx.query(`UPDATE support_questions SET status = 'waiting' WHERE id = $1`, [id]);
      }
      await audit(tx, request, `support:${id}`, 'reply', null, delivery, body.channel);
    });
    return thread(id);
  });

  // ---------- Marketing push (STF-35): only customers whose latest marketing choice is "yes" ----------

  const AUDIENCE_SQL = `SELECT COUNT(*)::text AS n FROM (
      SELECT DISTINCT ON (k.customer_id) k.customer_id, k.granted FROM consents k JOIN customers c ON c.id = k.customer_id
       WHERE k.purpose = 'marketing' AND c.deleted_at IS NULL ORDER BY k.customer_id, k.recorded_at DESC, k.id DESC) latest WHERE granted`;
  // N-SEL-14: a category narrows the opted-in people to those with a completed visit for a treatment in it.
  const PAST_CLIENT_SQL = `EXISTS (SELECT 1 FROM visits v JOIN services s ON s.id = v.service_id WHERE v.customer_id = latest.customer_id AND v.status = 'completed' AND s.category_id = $1)`;
  const audience = async (tx: Queryable, category: string | null = null) =>
    Number(
      ((await (category
        ? tx.query<{ n: string }>(AUDIENCE_SQL.replace(/WHERE granted$/, `WHERE granted AND ${PAST_CLIENT_SQL}`), [category])
        : tx.query<{ n: string }>(AUDIENCE_SQL))) as [{ n: string }])[0].n,
    );
  type PushRow = { id: string; text: string; opens: string; send_at: Date; audience_count: number; audience_category: string | null; status: 'draft' | 'scheduled' | 'cancelled' | 'sent'; sent_count: number | null; retry_tokens?: string[]; version: number };
  const toPush = (p: PushRow) => ({
    id: p.id,
    text: p.text,
    opens: p.opens,
    sendAt: p.send_at.toISOString(),
    audienceCount: p.audience_count,
    audienceCategory: p.audience_category,
    status: p.status,
    sentCount: p.sent_count,
    // STF-35 sent: phones still being tried (up to 12 hours after the send time, R5 Group B "STF-35 sent").
    retrying: p.retry_tokens?.length ?? 0,
    version: p.version,
  });
  /** ST-4 send-time rules shared by create and edit: never "send now" by accident. */
  function checkSendAt(body: { sendAt: string | null; scheduled?: boolean; draft?: boolean }, t: number): number {
    const sendAt = body.sendAt ? Date.parse(body.sendAt) : t;
    if (body.draft) return sendAt;
    // A scheduled message with no time is malformed (400); a time already gone or too far ahead is a business
    // refusal (409, D-N12-C1, NG-API-9).
    if (body.scheduled && !body.sendAt) throw new HttpError(400, 'validation_failed', 'Choose a send time in the future.');
    if (body.scheduled && sendAt <= t) throw new HttpError(409, 'conflict', 'Choose a send time in the future.');
    if (sendAt < t - 60_000 || sendAt > t + 90 * DAY) throw new HttpError(409, 'conflict', 'Choose a send time within the next 90 days.');
    return sendAt;
  }

  app.get('/v1/staff/push', pre('push.send'), async () => {
    const cats = await db.query<{ id: string; name: string }>('SELECT id, name FROM categories WHERE NOT archived ORDER BY sort, name');
    const segments = [];
    for (const c of cats) {
      const count = await audience(db, c.id);
      if (count) segments.push({ categoryId: c.id, name: c.name, count });
    }
    return {
      audience: await audience(db),
      segments,
      messages: (await db.query<PushRow>(`SELECT * FROM push_messages WHERE status <> 'cancelled' OR send_at > $1 ORDER BY send_at DESC LIMIT 50`, [iso(now() - 30 * DAY)])).map(toPush),
    };
  });

  app.post('/v1/staff/push', pre('push.send'), async (request) => {
    const body = pushCreateSchema.parse(request.body);
    const t = now();
    const sendAt = checkSendAt(body, t);
    const category = body.audienceCategory ?? null;
    return db.transaction(async (tx) => {
      const [dup] = await tx.query<PushRow>('SELECT * FROM push_messages WHERE idempotency_key = $1', [body.idempotencyKey]);
      if (dup) return toPush(dup);
      const n = await audience(tx, category);
      if (!n && !body.draft) throw new HttpError(409, 'conflict', 'Nobody has said yes to offers yet, so there is no one to send this to.');
      const status = body.draft ? 'draft' : 'scheduled';
      const [p] = await tx.query<PushRow>(
        `INSERT INTO push_messages (text, opens, send_at, audience_count, audience_category, status, created_by, idempotency_key, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
        [body.text, body.opens, iso(Math.max(sendAt, t)), n, category, status, auth(request).customerId, body.idempotencyKey, iso(t)],
      );
      await audit(tx, request, `push:${p!.id}`, 'status', null, status, `${n} opted-in customers`);
      return toPush(p!);
    });
  });

  // STF-35 scheduled: "You can edit until then." A draft can be edited, scheduled or sent the same way.
  app.put('/v1/staff/push/:id', pre('push.send'), async (request) => {
    const { id } = z.object({ id: z.uuid() }).parse(request.params);
    const body = pushUpdateSchema.parse(request.body);
    const t = now();
    const sendAt = checkSendAt(body, t);
    const category = body.audienceCategory ?? null;
    return db.transaction(async (tx) => {
      const [p] = await tx.query<PushRow>('SELECT * FROM push_messages WHERE id = $1 FOR UPDATE', [id]);
      if (!p) throw new HttpError(404, 'not_found', 'Message not found.');
      if (p.version !== body.version) throw conflict();
      if (p.status !== 'scheduled' && p.status !== 'draft') throw new HttpError(409, 'conflict', 'This message was already sent or cancelled.');
      const n = await audience(tx, category);
      if (!n && !body.draft) throw new HttpError(409, 'conflict', 'Nobody has said yes to offers yet, so there is no one to send this to.');
      const status = body.draft ? 'draft' : 'scheduled';
      const [after] = await tx.query<PushRow>(
        `UPDATE push_messages SET text = $2, opens = $3, send_at = $4, audience_count = $5, audience_category = $6, status = $7, version = version + 1 WHERE id = $1 RETURNING *`,
        [id, body.text, body.opens, iso(Math.max(sendAt, t)), n, category, status],
      );
      for (const c of diffFields({ text: p.text, opens: p.opens, sendAt: p.send_at.toISOString(), audienceCategory: p.audience_category }, { text: body.text, opens: body.opens, sendAt: iso(Math.max(sendAt, t)), audienceCategory: category }))
        await audit(tx, request, `push:${id}`, c.field, c.old, c.new, 'edited');
      if (p.status !== status) await audit(tx, request, `push:${id}`, 'status', p.status, status, null);
      return toPush(after!);
    });
  });

  app.post('/v1/staff/push/:id/cancel', pre('push.send'), async (request) => {
    const { id } = z.object({ id: z.uuid() }).parse(request.params);
    const { version } = versionedSchema.parse(request.body);
    return db.transaction(async (tx) => {
      const [p] = await tx.query<PushRow>('SELECT * FROM push_messages WHERE id = $1 FOR UPDATE', [id]);
      if (!p) throw new HttpError(404, 'not_found', 'Message not found.');
      if (p.version !== version) throw conflict();
      if (p.status !== 'scheduled' && p.status !== 'draft') throw new HttpError(409, 'conflict', 'Only a scheduled message can be cancelled.');
      const [after] = await tx.query<PushRow>(`UPDATE push_messages SET status = 'cancelled', version = version + 1 WHERE id = $1 RETURNING *`, [id]);
      await audit(tx, request, `push:${id}`, 'status', 'scheduled', 'cancelled', null);
      return toPush(after!);
    });
  });

  // ---------- Reports (STF-37): real server data only; what we can't measure says so ----------

  app.get('/v1/staff/reports', pre('reports.view'), async (request): Promise<Reports> => {
    const { period } = z.object({ period: z.enum(['this_month', 'last_month', 'year']).default('this_month') }).parse(request.query);
    const t = now();
    const { tz } = await clinicTz();
    // NG-ST-24 g: clinic-zone periods, the same span before (for the change), and six buckets for the bars.
    const range = periodRange(period, t, tz);
    const from = iso(range.from);
    const since = from;
    const until = iso(range.to);
    const between = async (sql: string, a: number, b: number) => Number(((await db.query<{ n: string }>(sql, [iso(a), iso(b)])) as [{ n: string }])[0].n);
    const sales = async (kind: 'gift' | 'package') => {
      const [r] = await db.query<{ n: string; cents: string }>(`SELECT COUNT(*)::text AS n, COALESCE(SUM(amount_cents), 0)::text AS cents FROM orders WHERE kind = $3 AND paid_at >= $1 AND paid_at < $2`, [since, until, kind]);
      return { count: Number(r!.n), cents: Number(r!.cents) };
    };
    const connected = integrations.fresha.isConnected();
    const TILE_SQL = {
      bookingsStarted: `SELECT COUNT(*)::text AS n FROM booking_handoffs WHERE created_at >= $1 AND created_at < $2`,
      bookingsCompleted: `SELECT COUNT(*)::text AS n FROM visits WHERE status = 'completed' AND starts_at >= $1 AND starts_at < $2`,
      // R4-SEL-11: gift cards in money sold (cents); the count only feeds the "+1" change.
      giftCards: `SELECT COALESCE(SUM(amount_cents), 0)::text AS n FROM orders WHERE kind = 'gift' AND paid_at >= $1 AND paid_at < $2`,
      packages: `SELECT COUNT(*)::text AS n FROM orders WHERE kind = 'package' AND paid_at >= $1 AND paid_at < $2`,
    } as const;
    const tiles = await Promise.all(
      (Object.keys(TILE_SQL) as (keyof typeof TILE_SQL)[]).map(async (key) => {
        if (key === 'bookingsCompleted' && !connected) return { key, value: null, previous: null, bars: [], unavailable: 'Bookings are made in Fresha and there is no read-back yet, so completed visits can’t be counted here.' };
        const sql = TILE_SQL[key];
        const value = await between(sql, range.from, range.to);
        const previous = await between(sql, range.prev.from, range.prev.to);
        const giftCount = `SELECT COUNT(*)::text AS n FROM orders WHERE kind = 'gift' AND paid_at >= $1 AND paid_at < $2`;
        const countDelta =
          key === 'giftCards'
            ? (await between(giftCount, range.from, range.to)) - (await between(giftCount, range.prev.from, range.prev.to))
            : key === 'packages'
              ? value - previous
              : null;
        return {
          key,
          value,
          previous,
          bars: await Promise.all(range.buckets.map((b) => between(sql, b.from, b.to))),
          unavailable: null,
          unit: key === 'giftCards' ? ('cents' as const) : ('count' as const),
          countDelta,
        };
      }),
    );
    const campaigns = await db.query<{ id: string; title: string; code: string | null; uses: string }>(
      `SELECT c.id, c.title, p.code, (SELECT COUNT(*)::text FROM promo_redemptions r WHERE r.code = p.code AND r.redeemed_at >= $1 AND r.redeemed_at < $2) AS uses
         FROM campaigns c LEFT JOIN promo_codes p ON p.campaign_id = c.id
        WHERE c.published_at IS NOT NULL AND c.ends_at >= $1 AND c.starts_at < $2 ORDER BY c.starts_at DESC LIMIT 20`,
      [since, until],
    );
    const notMeasured = { value: null, unavailable: 'Not measured yet: offer views and taps are recorded once analytics is on (NANO-09).' };
    return {
      period,
      from,
      bookingsStarted: { value: tiles[0]!.value, unavailable: null },
      bookingsCompleted: { value: tiles[1]!.value, unavailable: tiles[1]!.unavailable },
      tiles,
      giftCards: await sales('gift'),
      packages: await sales('package'),
      refundsCents: await between(`SELECT COALESCE(SUM(amount_cents), 0)::text AS n FROM refunds WHERE status = 'succeeded' AND updated_at >= $1 AND updated_at < $2`, range.from, range.to),
      promoCodes: (await db.query<{ code: string; n: string }>(`SELECT code, COUNT(*)::text AS n FROM promo_redemptions WHERE redeemed_at >= $1 AND redeemed_at < $2 GROUP BY code ORDER BY COUNT(*) DESC`, [since, until])).map((p) => ({
        code: p.code,
        uses: Number(p.n),
      })),
      campaigns: campaigns.map((c) => ({
        id: c.id,
        title: c.title,
        views: notMeasured,
        taps: notMeasured,
        bookings: { value: null, unavailable: 'Bookings happen in Fresha, so they can’t be linked to an offer.' },
        promo: c.code ? { code: c.code, uses: Number(c.uses) } : null,
      })),
    };
  });

}
