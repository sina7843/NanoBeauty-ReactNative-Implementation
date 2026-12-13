import { z } from 'zod';

// Public discovery content (NANO-03). Everything a screen shows comes from these payloads; nothing is
// hard-coded in the app. `sample: true` keeps Sample badges until the clinic publishes real content.

const isoTime = z.iso.datetime({ offset: true });

export const priceSchema = z.object({
  /** promo = computed by the server from a live offer that names this treatment (TRT-05 price=promo); never stored. */
  kind: z.enum(['fixed', 'from', 'range', 'perUnit', 'consultation', 'promo']),
  amount: z.number().nonnegative().optional(),
  min: z.number().nonnegative().optional(),
  max: z.number().nonnegative().optional(),
  unit: z.string().optional(),
  /** promo: the regular price, shown struck through. */
  was: z.number().nonnegative().optional(),
  /** promo: when the offer ends. */
  endsAt: isoTime.optional(),
});
export type Price = z.infer<typeof priceSchema>;

export const categorySchema = z.object({ id: z.string(), name: z.string(), photo: z.string().nullable() });
export const concernSchema = z.object({ id: z.string(), name: z.string(), homeRank: z.number().int().nullable() });

export const professionalSchema = z.object({
  id: z.string(),
  name: z.string(),
  /** Title, bio and photo only when written consent is on file (C5); otherwise null and no profile page. */
  profile: z.object({ title: z.string().nullable(), bio: z.string().nullable(), photo: z.string().nullable() }).nullable(),
  sample: z.boolean(),
});
export type Professional = z.infer<typeof professionalSchema>;

export const careStepSchema = z.object({ when: z.string(), title: z.string(), text: z.string().optional() });
export const faqItemSchema = z.object({ q: z.string(), a: z.string() });

const areaSchema = z.object({ name: z.string(), price: z.number().nonnegative(), kind: z.enum(['fixed', 'from']) });
/** Per-area pricing (BKG-10): women's and men's sets and how many fit in one visit. */
export const serviceAreasSchema = z.object({ women: z.array(areaSchema), men: z.array(areaSchema), maxAreasPerVisit: z.number().int().positive() });
export type ServiceAreas = z.infer<typeof serviceAreasSchema>;

/** TRT-05 2×2 quick facts grid (CONTENT-IMPORT §5): a tile per fact the clinic gave; the grid is hidden when there is none. */
export const serviceFactsSchema = z.object({ duration: z.string().optional(), discomfort: z.string().optional(), sessions: z.string().optional(), downtime: z.string().optional() });
export type ServiceFacts = z.infer<typeof serviceFactsSchema>;
/** TRT-05 "What to expect": numbered steps, hidden when empty. */
export const serviceStepSchema = z.object({ title: z.string(), text: z.string() });
/** D-QA-71: `contact` = arranged by Call or Text with the clinic, never booked in Fresha or added to a visit. */
export const bookViaSchema = z.enum(['fresha', 'contact']);
export type BookVia = z.infer<typeof bookViaSchema>;

export const serviceSchema = z.object({
  id: z.string(),
  categoryId: z.string(),
  name: z.string(),
  aliases: z.array(z.string()),
  concerns: z.array(z.string()),
  description: z.string().nullable(),
  /** The stored regular price (never the promo; R4-TRT-1). */
  price: priceSchema,
  /** A live offer's price for this treatment and when it ends; the app shows it only until endsAt by server time. */
  promo: z.object({ amount: z.number().nonnegative(), was: z.number().nonnegative(), endsAt: isoTime }).nullable().optional(),
  durationLabel: z.string().nullable(),
  durationMin: z.number().int().nullable(),
  perArea: z.boolean(),
  areas: serviceAreasSchema.nullable(),
  photo: z.string().nullable(),
  /** live = bookable; unavailable = shown, not bookable (TRT-07); archived = reachable from old links only. */
  status: z.enum(['live', 'unavailable', 'archived']),
  professionals: z.array(z.string()),
  faq: z.array(faqItemSchema),
  care: z.array(careStepSchema),
  suitabilityArticle: z.string().nullable(),
  /** NANO-17 (0022). Optional so a cached catalogue from an older server still parses; missing = none / Fresha. */
  facts: serviceFactsSchema.nullable().optional(),
  steps: z.array(serviceStepSchema).optional(),
  bookVia: bookViaSchema.optional(),
  sample: z.boolean(),
});
export type Service = z.infer<typeof serviceSchema>;

/** A before/after photo: a `media:<id>` reference and its alt text. */
const resultPhotoSchema = z.object({ photo: z.string(), alt: z.string() });
/** `GET /v1/results` (RES-01, TRT-05 row): pairs with written consent on file, in the clinic's order (D-QA-64). */
export const resultSchema = z.object({
  id: z.string(),
  serviceId: z.string(),
  caption: z.string(),
  before: resultPhotoSchema,
  after: resultPhotoSchema,
});
export type Result = z.infer<typeof resultSchema>;
export const resultsResponseSchema = z.object({ results: z.array(resultSchema) });

/** `GET /v1/catalog` — one cacheable payload; search and filters run on it, offline too. */
export const catalogSchema = z.object({
  categories: z.array(categorySchema),
  concerns: z.array(concernSchema),
  services: z.array(serviceSchema),
  professionals: z.array(professionalSchema),
  /** The server's clock when this was built, so a saved copy can still end a promo on time (R4-TRT-1). */
  serverTime: isoTime.optional(),
});
export type Catalog = z.infer<typeof catalogSchema>;

export const linkSchema = z.object({ label: z.string(), href: z.string().startsWith('/') });

export const offerSchema = z.object({
  id: z.string(),
  eyebrow: z.string(),
  title: z.string(),
  summary: z.string().nullable(),
  body: z.string().nullable(),
  photo: z.string().nullable(),
  startsAt: isoTime,
  endsAt: isoTime,
  /** Computed by the server from its own clock (PROMO 09). */
  state: z.enum(['live', 'upcoming', 'paused', 'expired']),
  audience: z.enum(['all', 'returning']),
  eligible: z.array(z.object({ title: z.string(), was: z.number(), now: z.number(), serviceId: z.string().optional() })),
  terms: z.array(z.string()),
  /** Exact destination while live; `fallback` is the safe destination once ended or paused (PROMO 05). */
  cta: linkSchema,
  fallback: linkSchema,
  sample: z.boolean(),
});
export type Offer = z.infer<typeof offerSchema>;

/**
 * NANO-17 Home sections (HOME-SPEC §1), in their fixed order. The Owner only turns them on or off (STF-34); `ways`,
 * `howToBook` and `findUs` are always on, and the API keeps `results` off while no before/after pair has consent.
 */
export const HOME_SECTION_KEYS = ['rating', 'intro', 'ways', 'concerns', 'featured', 'offers', 'packages', 'howToBook', 'results', 'team', 'findUs'] as const;
export const homeSectionKeySchema = z.enum(HOME_SECTION_KEYS);
export type HomeSectionKey = z.infer<typeof homeSectionKeySchema>;
export const HOME_LOCKED_SECTIONS: readonly HomeSectionKey[] = ['ways', 'howToBook', 'findUs'];

/** HOM-01 package card: "Save $90 on 6 single visits" from regular − price; null when no saving is claimed. */
export const homePackageSchema = z.object({
  id: z.string(),
  name: z.string(),
  sessions: z.number().int().positive(),
  priceCents: z.number().int().nonnegative(),
  saveCents: z.number().int().positive().nullable(),
  photo: z.string().nullable(),
});
export type HomePackage = z.infer<typeof homePackageSchema>;

export const homeContentSchema = z.object({
  hero: z.object({ eyebrow: z.string().optional(), title: z.string(), subtitle: z.string(), photo: z.string().nullable(), alt: z.string() }),
  /** At most two, in the staff-chosen order (DISC 11, PROMO 11). */
  offers: z.array(offerSchema).max(2),
  rating: z.object({ value: z.number(), count: z.number().int(), source: z.string() }).nullable(),
  sample: z.boolean(),
  serverTime: isoTime,
  // NANO-17 (HOME-SPEC §5): computed, ready-to-draw sections. Optional or defaulted so a cached Home from an older
  // server still parses; a missing section is simply not drawn.
  intro: z.object({ title: z.string(), text: z.string() }).nullable().optional(),
  pillars: z.array(z.object({ icon: z.string(), title: z.string(), text: z.string() })).default([]),
  /** Every key, after the API's rules (locked keys on, `results` off without consent). */
  sections: z.record(homeSectionKeySchema, z.boolean()).optional(),
  ways: z.object({ treatments: z.object({ count: z.number().int().nonnegative(), groups: z.number().int().nonnegative() }), resultsTile: z.boolean() }).optional(),
  concerns: z.array(z.object({ id: z.string(), name: z.string() })).default([]),
  /** Popular treatments: live services in the STF-34 order, the same DTO TRT-01 draws. */
  featured: z.array(serviceSchema).max(8).default([]),
  featuredPackages: z.array(homePackageSchema).max(2).default([]),
  /** "How booking works" step 2, from settings; null when prepay is off (the step is left out). */
  payWays: z
    .object({
      depositCAD: z.number().nonnegative(),
      depositMethods: z.array(z.enum(['etransfer', 'card', 'wallets'])),
      payInFull: z.boolean(),
      financingFromCAD: z.number().nonnegative().nullable(),
    })
    .nullable()
    .optional(),
  /** Photo only with `profile_consent`; without it the app draws a name-and-role row. */
  team: z.array(z.object({ id: z.string(), name: z.string(), title: z.string().nullable(), photo: z.string().nullable() })).default([]),
  findUs: z
    .object({
      photo: z.string().nullable(),
      alt: z.string(),
      address: z.string(),
      directions: z.string().nullable(),
      /** "Mon to Fri · 10 am to 6 pm", one line per run of days with the same hours. */
      hours: z.array(z.string()),
      parking: z.string().nullable(),
      phone: z.string().nullable(),
      directionsUrl: z.string().nullable(),
    })
    .nullable()
    .optional(),
});
export type HomeContent = z.infer<typeof homeContentSchema>;

export const offerResponseSchema = z.object({
  offer: offerSchema,
  /** Live offers to suggest when this one has ended (OFR-04). */
  alternatives: z.array(offerSchema),
  serverTime: isoTime,
});
export type OfferResponse = z.infer<typeof offerResponseSchema>;

export const promoValidateRequestSchema = z.object({
  code: z.string().trim().min(1).max(40),
  /**
   * What the code is checked against, for the "doesn't apply" state: `offer:<campaignId>` = checked from an offer page
   * (OFR-01, D-N12-D2); `service|package|category:<value>` = what is being bought.
   */
  appliesTo: z
    .string()
    .max(60)
    .regex(/^(offer|service|package|category):[\w-]+$/, 'Unknown target')
    .optional(),
});
/** OFR-03 states (PROMO 06), plus `notyet` for a code whose start is in the future. */
export const promoStateSchema = z.enum(['valid', 'invalid', 'ended', 'notyet', 'usedup', 'noteligible', 'alreadyused']);
export const promoValidateResponseSchema = z.object({
  state: promoStateSchema,
  code: z.string(),
  description: z.string().nullable(),
  appliesLabel: z.string().nullable(),
  /** ISO times for the ended / not-yet / already-used messages. */
  endedAt: isoTime.nullable(),
  startsAt: isoTime.nullable(),
  usedAt: isoTime.nullable(),
  campaignId: z.string().nullable(),
});
export type PromoValidation = z.infer<typeof promoValidateResponseSchema>;

export const articleSchema = z.object({ id: z.string(), title: z.string(), body: z.array(z.string()), sample: z.boolean() });
export type Article = z.infer<typeof articleSchema>;
export const supportHubSchema = z.object({
  articles: z.array(z.object({ id: z.string(), title: z.string() })),
  askTopics: z.array(z.string()),
});
export type SupportHub = z.infer<typeof supportHubSchema>;

export const policySchema = z.object({
  id: z.string(),
  title: z.string(),
  version: z.string(),
  updatedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  sections: z.array(z.object({ heading: z.string(), body: z.string() })),
  sample: z.boolean(),
});
export type Policy = z.infer<typeof policySchema>;

/** SUP-04 Ask us (SUP 05). */
export const supportQuestionRequestSchema = z.object({
  topic: z.string().trim().min(1).max(60),
  channel: z.enum(['text', 'email', 'app']),
  message: z.string().trim().min(3).max(1000),
  /** NG-BV-12: the visit / booking / payment reference the question is about (SUP-03, VIS-06, BKG-09). */
  reference: z.string().regex(/^[A-Z0-9-]{4,24}$/).optional(),
  /** Same key on a retry → same reference, no duplicate question. */
  idempotencyKey: z.string().min(8).max(64),
});
export const supportQuestionResponseSchema = z.object({ reference: z.string() });
