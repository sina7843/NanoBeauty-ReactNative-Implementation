import { createHash, randomBytes } from 'node:crypto';
import {
  catalogSchema,
  homeContentSchema,
  offerResponseSchema,
  policySchema,
  promoValidateRequestSchema,
  resultsResponseSchema,
  supportHubSchema,
  supportQuestionRequestSchema,
  articleSchema,
  type Catalog,
  type Offer,
  type PromoValidation,
  type HomeSectionKey,
  type ServiceAreas,
  type Settings,
} from '@nano/contracts';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { assertOnboarded, authenticate } from '../auth/session';
import { HttpError } from '../errors';
import { etransferReady } from '../prepay';
import { readPrepay } from '../wallet/prepay';
import { homeBlocks, hoursLines, liveLayout } from './home';

const iso = (d: Date | null) => (d ? d.toISOString() : null);

/** Revalidated on every launch (`no-cache`) but transferred only when the content changed. */
function sendCached(request: FastifyRequest, reply: FastifyReply, body: unknown) {
  const etag = `"${createHash('sha1').update(JSON.stringify(body)).digest('base64url')}"`;
  reply.header('etag', etag).header('cache-control', 'no-cache');
  if (request.headers['if-none-match'] === etag) return reply.status(304).send();
  return body;
}

type CampaignRow = {
  id: string;
  eyebrow: string;
  title: string;
  summary: string | null;
  body: string | null;
  photo: string | null;
  starts_at: Date;
  ends_at: Date;
  paused: boolean;
  audience: 'all' | 'returning';
  eligible: Offer['eligible'];
  terms: string[];
  cta: Offer['cta'];
  fallback: Offer['fallback'];
  sample: boolean;
};
const CAMPAIGN_COLUMNS = 'id, eyebrow, title, summary, body, photo, starts_at, ends_at, paused, audience, eligible, terms, cta, fallback, sample';

/** Offer state from the server clock (PROMO 02, 09): the app never decides an offer is live on its own. */
export function offerState(c: Pick<CampaignRow, 'starts_at' | 'ends_at' | 'paused'>, now: number): Offer['state'] {
  if (now >= c.ends_at.getTime()) return 'expired';
  if (c.paused) return 'paused';
  if (now < c.starts_at.getTime()) return 'upcoming';
  return 'live';
}

const toOffer = (c: CampaignRow, now: number): Offer => ({
  id: c.id,
  eyebrow: c.eyebrow,
  title: c.title,
  summary: c.summary,
  body: c.body,
  photo: c.photo,
  startsAt: c.starts_at.toISOString(),
  endsAt: c.ends_at.toISOString(),
  state: offerState(c, now),
  audience: c.audience,
  eligible: c.eligible,
  terms: c.terms,
  cta: c.cta,
  fallback: c.fallback,
  sample: c.sample,
});

/** RES-01 pairs a customer may see: consent on file, both photos active, the treatment not a draft (D-QA-64). */
const VISIBLE_PAIRS = `FROM results r
  JOIN services s ON s.id = r.service_id AND s.status <> 'draft'
  JOIN media b ON b.id = r.before_media AND b.status = 'active'
  JOIN media a ON a.id = r.after_media AND a.status = 'active'
 WHERE r.consent_confirmed`;

export function registerContentRoutes(app: FastifyInstance, { now }: { now: () => number }) {
  const { db } = app;

  async function block<T>(id: string): Promise<T | null> {
    const [row] = await db.query<{ value: T }>('SELECT value FROM content_blocks WHERE id = $1', [id]);
    return row?.value ?? null;
  }

  // Only approved, customer-visible services (DISC 02); drafts never leave the server.
  async function loadCatalog(t: number): Promise<Catalog> {
    const [categories, concerns, services, professionals, active] = await Promise.all([
      db.query<{ id: string; name: string; photo: string | null }>('SELECT id, name, photo FROM categories WHERE NOT archived AND published_at IS NOT NULL ORDER BY sort'),
      db.query<{ id: string; name: string; home_rank: number | null }>('SELECT id, name, home_rank FROM concerns ORDER BY sort'),
      db.query<Record<string, unknown>>(
        `SELECT id, category_id, name, aliases, concerns, description, price, duration_label, duration_min, per_area, areas, photo, status,
                professionals, faq, care, suitability_article, sample, facts, steps, book_via
           FROM services WHERE status <> 'draft' ORDER BY sort`,
      ),
      db.query<{ id: string; name: string; title: string | null; bio: string | null; photo: string | null; profile_consent: boolean; sample: boolean }>(
        `SELECT id, name, title, bio, photo, profile_consent, sample FROM professionals WHERE NOT hidden AND status = 'live' ORDER BY sort, name`,
      ),
      activeMedia(db),
    ]);
    // CONTENT-IMPORT §4: a library photo that is not active (draft, archived, deleted) never reaches a customer.
    const shown = (photo: unknown) => (typeof photo === 'string' && photo.startsWith('media:') && !active.has(photo.slice(6)) ? null : (photo as string | null));
    // TRT-05/TRT-02 price=promo (NG-FE-9): a live offer for everyone whose eligible line names the treatment and is
    // cheaper than the regular price. Computed per request; the stored price never changes.
    const live = await db.query<{ eligible: { serviceId?: string; was: number; now: number }[]; ends_at: Date }>(
      `SELECT eligible, ends_at FROM campaigns WHERE published AND NOT paused AND archived_at IS NULL AND audience = 'all' AND starts_at <= $1 AND ends_at > $1 ORDER BY ends_at`,
      [new Date(t).toISOString()],
    );
    const promoFor = (id: unknown) => {
      for (const c of live) {
        const e = c.eligible.find((x) => x.serviceId === id && x.now < x.was);
        if (e) return { amount: e.now, was: e.was, endsAt: c.ends_at.toISOString() };
      }
      return null;
    };
    return catalogSchema.parse({
      serverTime: new Date(t).toISOString(),
      categories: categories.map((c) => ({ ...c, photo: shown(c.photo) })),
      concerns: concerns.map((c) => ({ id: c.id, name: c.name, homeRank: c.home_rank })),
      services: services.map((s) => ({
        id: s.id,
        categoryId: s.category_id,
        name: s.name,
        aliases: s.aliases,
        concerns: s.concerns,
        description: s.description,
        // R4-TRT-1: the regular price stays; the promo is separate so the app can drop it once the offer ends.
        price: s.price,
        promo: promoFor(s.id),
        durationLabel: s.duration_label,
        durationMin: s.duration_min,
        perArea: s.per_area,
        areas: toAreas(s.areas),
        photo: shown(s.photo),
        status: s.status,
        professionals: s.professionals,
        faq: s.faq,
        care: s.care,
        suitabilityArticle: s.suitability_article,
        facts: s.facts,
        steps: s.steps,
        bookVia: s.book_via,
        sample: s.sample,
      })),
      // Without written consent only the name leaves the server: no title, bio or photo.
      professionals: professionals.map((p) => ({
        id: p.id,
        name: p.name,
        profile: p.profile_consent ? { title: p.title, bio: p.bio, photo: shown(p.photo) } : null,
        sample: p.sample,
      })),
    });
  }
  app.get('/v1/catalog', async (request, reply) => sendCached(request, reply, await loadCatalog(now())));

  /**
   * HOM-01 / HOM-02 in one call (HOME-SPEC §5): every section computed and ready to draw, from live data only. A
   * section whose data is empty comes back empty and the app leaves it out; counts are computed, never typed.
   */
  app.get('/v1/content/home', async () => {
    const t = now();
    const [rows, rating, live, catalog, active, [row], pairs, prepay, { home }] = await Promise.all([
      db.query<CampaignRow>(`SELECT ${CAMPAIGN_COLUMNS} FROM campaigns WHERE published AND home_rank IS NOT NULL ORDER BY home_rank`),
      block<{ value: number; count: number; source: string }>('rating'),
      liveLayout(db),
      loadCatalog(t),
      activeMedia(db),
      db.query<{ settings: Settings; clinic: Record<string, unknown> }>('SELECT settings, clinic FROM app_settings WHERE id = 1'),
      db.query<{ n: number }>(`SELECT COUNT(*)::int AS n ${VISIBLE_PAIRS}`),
      readPrepay(db, app.integrations),
      homeBlocks(db),
    ]);
    const shown = (photo: string | null | undefined) => (photo?.startsWith('media:') && !active.has(photo.slice(6)) ? null : (photo ?? null));
    const on = Object.fromEntries(live.sections.map((s) => [s.key, s.on])) as Record<HomeSectionKey, boolean>;
    const liveServices = catalog.services.filter((s) => s.status === 'live');
    const concernNames = new Map(catalog.concerns.map((c) => [c.id, c.name]));
    const concernIds =
      live.concerns ??
      catalog.concerns
        .filter((c) => c.homeRank !== null)
        .sort((a, b) => a.homeRank! - b.homeRank!)
        .map((c) => c.id);
    const packages = live.featuredPackages.length
      ? await db.query<{ id: string; name: string; sessions: number; price_cents: number; regular_cents: number | null; photo: string | null }>(
          `SELECT id, name, sessions, price_cents, regular_cents, photo FROM packages WHERE status = 'live' AND id = ANY($1)`,
          [live.featuredPackages],
        )
      : [];
    const team = await db.query<{ id: string; name: string; title: string | null; photo: string | null; profile_consent: boolean }>(
      `SELECT id, name, title, photo, profile_consent FROM professionals WHERE NOT hidden AND status = 'live' ORDER BY sort, name`,
    );
    const [findus] = await db.query<{ id: string; alt_text: string | null }>(`SELECT id::text AS id, alt_text FROM media WHERE key = 'findus-1' AND status = 'active'`);
    const clinic = row!.clinic as { address?: string; phone?: string | null; parking?: string | null; directionsText?: string | null; directionsUrl?: string | null };
    const p = prepay.prepay;
    const methods = row!.settings.paymentMethods;
    return homeContentSchema.parse({
      hero: { ...live.hero, photo: shown(live.hero.photo) },
      // Ended offers never sit on Home (safe destination lives on the offer page itself).
      offers: rows.map((r) => toOffer(r, t)).filter((o) => o.state !== 'expired').slice(0, 2),
      rating: rating ? { value: rating.value, count: rating.count, source: rating.source } : null,
      sample: home?.sample ?? true,
      serverTime: new Date(t).toISOString(),
      intro: home?.intro ?? null,
      pillars: home?.pillars ?? [],
      sections: on,
      ways: {
        treatments: { count: liveServices.length, groups: new Set(liveServices.map((s) => s.categoryId)).size },
        // The fourth tile is Results only while the section is on and a pair is shown; else Gift cards.
        resultsTile: on.results && Number(pairs[0]?.n ?? 0) > 0,
      },
      concerns: concernIds.flatMap((id) => (concernNames.has(id) ? [{ id, name: concernNames.get(id)! }] : [])).slice(0, 6),
      featured: live.featured.flatMap((id) => liveServices.filter((s) => s.id === id)).slice(0, 8),
      featuredPackages: live.featuredPackages.flatMap((id) =>
        packages
          .filter((k) => k.id === id)
          .map((k) => ({
            id: k.id,
            name: k.name,
            sessions: k.sessions,
            priceCents: k.price_cents,
            saveCents: k.regular_cents !== null && k.regular_cents > k.price_cents ? k.regular_cents - k.price_cents : null,
            photo: shown(k.photo),
          })),
      ),
      // Step 2 of "How booking works" (PAYMENT-RULES §1); prepay off or in-app booking: no step 2.
      // ponytail: settings switches only, not provider capability; PAY-12 still decides per basket.
      payWays: prepay.required
        ? {
            depositCAD: p.amountCAD,
            depositMethods: [
              ...(etransferReady(p) ? (['etransfer'] as const) : []),
              ...(p.methods.card && methods.card ? (['card'] as const) : []),
              ...(p.methods.wallets && (methods.applePay || methods.googlePay) ? (['wallets'] as const) : []),
            ],
            payInFull: p.payInFull.enabled,
            financingFromCAD: p.financing.enabled && ((p.financing.klarna && methods.klarna) || (p.financing.affirm && methods.affirm)) ? p.financing.offerFromCAD : null,
          }
        : null,
      // The name and role always; a photo only with written consent on file (C5).
      team: team.map((m) => ({ id: m.id, name: m.name, title: m.title, photo: m.profile_consent ? shown(m.photo) : null })),
      findUs: clinic.address
        ? {
            photo: findus ? `media:${findus.id}` : null,
            alt: findus?.alt_text ?? clinic.address,
            address: clinic.address,
            directions: clinic.directionsText ?? null,
            hours: hoursLines(row!.settings.clinicHours?.weekly ?? []),
            parking: clinic.parking ?? null,
            phone: clinic.phone ?? null,
            directionsUrl: clinic.directionsUrl ?? null,
          }
        : null,
    });
  });

  // RES-01, TRT-05 "Before and after" (D-QA-64): only pairs with written consent on file and both photos active.
  app.get('/v1/results', async (request, reply) => {
    const rows = await db.query<{ id: string; service_id: string; caption: string; before_media: string; after_media: string; before_alt: string | null; after_alt: string | null }>(
      `SELECT r.id, r.service_id, r.caption, r.before_media, r.after_media, b.alt_text AS before_alt, a.alt_text AS after_alt ${VISIBLE_PAIRS} ORDER BY r.sort, r.id`,
    );
    return sendCached(
      request,
      reply,
      resultsResponseSchema.parse({
        results: rows.map((r) => ({
          id: r.id,
          serviceId: r.service_id,
          caption: r.caption,
          before: { photo: `media:${r.before_media}`, alt: r.before_alt ?? r.caption },
          after: { photo: `media:${r.after_media}`, alt: r.after_alt ?? r.caption },
        })),
      }),
    );
  });

  app.get('/v1/offers/:id', async (request) => {
    const { id } = z.object({ id: z.string().min(1).max(80) }).parse(request.params);
    const t = now();
    // Once customers have seen an offer, a link to it keeps working: archived (unpublished) ones show as ended (OFR-04).
    const [row] = await db.query<CampaignRow & { published: boolean }>(
      `SELECT ${CAMPAIGN_COLUMNS}, published FROM campaigns WHERE id = $1 AND (published OR first_published_at IS NOT NULL)`,
      [id],
    );
    if (!row) throw new HttpError(404, 'not_found', 'Offer not found.');
    const offer = row.published ? toOffer(row, t) : { ...toOffer(row, t), state: 'expired' as const };
    const others =
      offer.state === 'live'
        ? []
        : (await db.query<CampaignRow>(`SELECT ${CAMPAIGN_COLUMNS} FROM campaigns WHERE published AND id <> $1 ORDER BY home_rank NULLS LAST, starts_at`, [id]))
            .map((r) => toOffer(r, t))
            .filter((o) => o.state === 'live')
            .slice(0, 1);
    return offerResponseSchema.parse({ offer, alternatives: others, serverTime: new Date(t).toISOString() });
  });

  // OFR-03 / PROMO 06. Throttled per client address so codes can't be enumerated.
  app.post('/v1/promo/validate', { config: { rateLimit: { max: 20, timeWindow: '1 minute' } } }, async (request): Promise<PromoValidation> => {
    const { code: raw, appliesTo } = promoValidateRequestSchema.parse(request.body);
    const code = raw.toUpperCase().replace(/\s+/g, '');
    const t = now();
    const [p] = await db.query<{
      code: string;
      campaign_id: string | null;
      description: string;
      applies_to: string;
      applies_label: string;
      starts_at: Date | null;
      ends_at: Date | null;
      total_limit: number | null;
      used: number;
      per_person: number;
      archived: boolean;
    }>('SELECT * FROM promo_codes WHERE code = $1 AND live', [code]);
    const result = (state: PromoValidation['state'], extra: Partial<PromoValidation> = {}): PromoValidation => ({
      state,
      code,
      description: p?.description ?? null,
      appliesLabel: p?.applies_label ?? null,
      endedAt: null,
      startsAt: null,
      usedAt: null,
      campaignId: p?.campaign_id ?? null,
      ...extra,
    });
    if (!p) return { ...result('invalid'), description: null, appliesLabel: null };
    // Ended and not-yet-started codes don't reveal what they were or will be (no early leak of a launch).
    const hidden = { description: null, appliesLabel: null, campaignId: null };
    if (p.ends_at && p.ends_at.getTime() <= t) return result('ended', { endedAt: iso(p.ends_at), ...hidden });
    if (p.archived) return { ...result('invalid'), description: null, appliesLabel: null };
    if (p.starts_at && p.starts_at.getTime() > t) return result('notyet', { startsAt: iso(p.starts_at), ...hidden });
    if (p.total_limit !== null && p.used >= p.total_limit) return result('usedup');
    // FE-6: from an offer page (OFR-01) the app sends `offer:<campaign id>`; a code tied to another campaign doesn't apply.
    const eligible = !appliesTo || (appliesTo.startsWith('offer:') ? !p.campaign_id || p.campaign_id === appliesTo.slice(6) : matchesTarget(p.applies_to, appliesTo));
    if (!eligible) return result('noteligible');
    // "Already used" needs to know who is asking; anonymous checks skip it (the purchase re-checks, NANO-06).
    const ctx = request.headers.authorization ? await authenticate(db, request.headers.authorization, t).catch(() => null) : null;
    // A stale or invalid token just means an anonymous check, not a failure.
    if (ctx) {
      const used = await db.query<{ redeemed_at: Date }>(
        'SELECT redeemed_at FROM promo_redemptions WHERE code = $1 AND customer_id = $2 ORDER BY redeemed_at',
        [code, ctx.customerId],
      );
      if (used.length >= p.per_person) return result('alreadyused', { usedAt: iso(used[0]!.redeemed_at) });
    }
    return result('valid');
  });

  app.get('/v1/support', async (request, reply) => {
    const articles = await db.query<{ id: string; title: string }>('SELECT id, title FROM support_articles WHERE on_hub AND published_at IS NOT NULL AND archived_at IS NULL ORDER BY sort, id');
    const ask = await block<{ topics: string[] }>('ask_topics');
    return sendCached(request, reply, supportHubSchema.parse({ articles, askTopics: ask?.topics ?? [] }));
  });

  app.get('/v1/support/articles/:id', async (request, reply) => {
    const { id } = z.object({ id: z.string().min(1).max(80) }).parse(request.params);
    const [a] = await db.query<{ id: string; title: string; body: string[]; sample: boolean }>(
      'SELECT id, title, body, sample FROM support_articles WHERE id = $1 AND published_at IS NOT NULL AND archived_at IS NULL',
      [id],
    );
    if (!a) throw new HttpError(404, 'not_found', 'Article not found.');
    return sendCached(request, reply, articleSchema.parse(a));
  });

  app.get('/v1/policies/:id', async (request, reply) => {
    const { id } = z.object({ id: z.string().min(1).max(40) }).parse(request.params);
    const [p] = await db.query<{ id: string; title: string; version: string; updated_on: Date | string; sections: unknown; sample: boolean }>(
      "SELECT id, title, ltrim(version_label, 'v') AS version, updated_on::text AS updated_on, sections, sample FROM policies WHERE id = $1",
      [id],
    );
    if (!p) throw new HttpError(404, 'not_found', 'Policy not found.');
    const updatedOn = typeof p.updated_on === 'string' ? p.updated_on.slice(0, 10) : p.updated_on.toISOString().slice(0, 10);
    return sendCached(request, reply, policySchema.parse({ ...p, updatedOn }));
  });

  // SUP-04 → staff inbox (SUP 05). A signed-in customer, so the clinic knows who to reply to.
  app.post('/v1/support/questions', { config: { rateLimit: { max: 5, timeWindow: '1 minute' } } }, async (request) => {
    const ctx = await authenticate(db, request.headers.authorization, now());
    await assertOnboarded(db, ctx.customerId);
    const body = supportQuestionRequestSchema.parse(request.body);
    const reference = `SUP-${randomBytes(3).toString('hex').toUpperCase()}`;
    await db.query(
      `INSERT INTO support_questions (reference, customer_id, topic, channel, message, idempotency_key, created_at, about_reference)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) ON CONFLICT (customer_id, idempotency_key) DO NOTHING`,
      [reference, ctx.customerId, body.topic, body.channel, body.message, body.idempotencyKey, new Date(now()).toISOString(), body.reference ?? null],
    );
    const [row] = await db.query<{ reference: string }>(
      'SELECT reference FROM support_questions WHERE customer_id = $1 AND idempotency_key = $2',
      [ctx.customerId, body.idempotencyKey],
    );
    return { reference: row!.reference };
  });
}

/** "package:laser" matches "package:laser" and "package:any"; "category:facials" matches "category:facials". */
export function matchesTarget(codeTarget: string, wanted: string): boolean {
  if (codeTarget === wanted) return true;
  const [kind, value] = codeTarget.split(':');
  return value === 'any' && wanted.startsWith(`${kind}:`);
}

/** Ids of library photos customers may see (status active). */
export async function activeMedia(db: { query<T>(text: string, params?: unknown[]): Promise<T[]> }): Promise<Set<string>> {
  return new Set((await db.query<{ id: string }>(`SELECT id::text AS id FROM media WHERE status = 'active'`)).map((m) => m.id));
}

type AreaTuple = [string, number, 'fixed' | 'from'];
/** Stored as compact tuples (seed); sent as named fields. */
export function toAreas(raw: unknown): ServiceAreas | null {
  if (!raw) return null;
  const a = raw as { women: AreaTuple[]; men: AreaTuple[]; maxAreasPerVisit: number };
  const map = (list: AreaTuple[]) => list.map(([name, price, kind]) => ({ name, price, kind }));
  return { women: map(a.women), men: map(a.men), maxAreasPerVisit: a.maxAreasPerVisit };
}
