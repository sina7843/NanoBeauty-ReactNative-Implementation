import { z } from 'zod';
import { clinicHoursSchema, featuresSchema, payInFullSchema, prepayPlanSchema, prepaySchema, settingsSchema } from './settings';
import { HOME_SECTION_KEYS, homeSectionKeySchema } from './content';
import { publishStateSchema } from './staff';
import { depositInstrumentSchema } from './wallet';

// NANO-08 staff selling, operations, settings and reports (STF-05â€“07, 11, 15â€“35, 37). Draftable items share the
// NANO-07 model: versioned drafts, publish-with-confirm, approvals (D35), archive rules (D36), audit.

const isoTime = z.iso.datetime({ offset: true });
const version = z.number().int().positive();
const link = z.object({ label: z.string().trim().min(1).max(60), href: z.string().startsWith('/').max(200) });

export const ENTITY_TYPES = ['package', 'campaign', 'promo', 'professional', 'policy', 'article'] as const;
export const entityTypeSchema = z.enum(ENTITY_TYPES);
export type EntityType = z.infer<typeof entityTypeSchema>;

export const packageDraftSchema = z.object({
  name: z.string().trim().min(2).max(80),
  serviceId: z.string().min(1).max(80).nullable(),
  sessions: z.number().int().min(1).max(50),
  priceCents: z.number().int().min(100).max(1_000_000),
  regularCents: z.number().int().min(0).max(1_000_000).nullable(),
  validityMonths: z.number().int().min(1).max(60).nullable(),
  terms: z.array(z.string().trim().min(2).max(300)).max(15),
  visibility: z.enum(['live', 'unavailable']),
  /** STF-16 Photo section (N-SEL-5); a Media reference like services use. */
  photo: z.string().regex(/^(media:[0-9a-f-]{36}|[a-z0-9-]{3,40})$/).nullable().default(null),
});
export type PackageDraft = z.infer<typeof packageDraftSchema>;

export const campaignTemplateSchema = z.enum(['halloween', 'canada_day', 'black_friday', 'holidays', 'own']);
/** STF-06 Discount (R5-DEV-2): percent = whole percent 1–100; amount = integer cents off (money is always cents). */
export const offerDiscountSchema = z
  .object({ type: z.enum(['percent', 'amount']), value: z.number().int().positive().max(1_000_000) })
  .refine((d) => d.type !== 'percent' || d.value <= 100, { message: 'Up to 100%', path: ['value'] });
export type OfferDiscount = z.infer<typeof offerDiscountSchema>;
/** A treatment's regular price as one number a discount can honestly apply to: fixed prices only ("from" is a minimum). */
export const discountablePrice = (p: { kind: string; amount?: number } | null | undefined): number | null => (p?.kind === 'fixed' && p.amount != null ? p.amount : null);
/** The offer price in dollars: percent off or a cents amount off, rounded to the cent, never below zero. */
export const offerPrice = (was: number, d: OfferDiscount): number => Math.max(0, Math.round(d.type === 'percent' ? was * (100 - d.value) : was * 100 - d.value) / 100);
export const campaignDraftSchema = z.object({
  template: campaignTemplateSchema,
  eyebrow: z.string().trim().min(2).max(40),
  title: z.string().trim().min(2).max(80),
  summary: z.string().trim().max(200).nullable(),
  body: z.string().trim().max(1000).nullable(),
  photo: z.string().regex(/^(media:[0-9a-f-]{36}|[a-z0-9-]{3,40})$/).nullable(),
  startsAt: isoTime,
  endsAt: isoTime,
  audience: z.enum(['all', 'returning']),
  /** STF-06 Discount (0024); null on campaigns from before it, whose eligible lines keep their typed prices. */
  discount: offerDiscountSchema.nullable().default(null),
  /**
   * `serviceId` links the line to a treatment: while the offer is live, that treatment shows the promo price (NG-FE-9).
   * A picked treatment's title / was / now are recomputed from the catalogue and `discount` on publish (R5-DEV-2).
   */
  eligible: z.array(z.object({ title: z.string().trim().min(2).max(80), was: z.number().nonnegative(), now: z.number().nonnegative(), serviceId: z.string().max(80).optional() })).max(10),
  terms: z.array(z.string().trim().min(2).max(300)).max(15),
  cta: link,
  fallback: link,
  /** STF-06 Placement (NG-ST-22): show on Home (next free slot of two) and send a push after publishing. */
  placement: z.object({ home: z.boolean(), push: z.boolean() }).default({ home: false, push: false }),
});
export type CampaignDraft = z.infer<typeof campaignDraftSchema>;

export const promoDraftSchema = z.object({
  code: z.string().trim().regex(/^[A-Z0-9]{3,20}$/, 'Letters and numbers, no spaces'),
  description: z.string().trim().min(2).max(120),
  /** percent: whole percent 1â€“100; amount: integer cents (money is always cents). */
  discount: z.object({ type: z.enum(['percent', 'amount']), value: z.number().int().positive().max(1_000_000) }),
  /** `kind:value` as checkout matches it, e.g. `category:facials`, `package:any`, `visit:first`. */
  appliesTo: z.string().trim().regex(/^[a-z]+:[a-z0-9_-]+$/, 'Use kind:value, e.g. category:facials'),
  appliesLabel: z.string().trim().min(2).max(60),
  campaignId: z.string().max(80).nullable(),
  startsAt: isoTime.nullable(),
  endsAt: isoTime.nullable(),
  totalLimit: z.number().int().positive().max(100_000).nullable(),
  perPerson: z.number().int().positive().max(100),
});
export type PromoDraft = z.infer<typeof promoDraftSchema>;

export const professionalDraftSchema = z.object({
  name: z.string().trim().min(2).max(60),
  title: z.string().trim().max(80).nullable(),
  bio: z.string().trim().max(1000).nullable(),
  photo: z.string().regex(/^(media:[0-9a-f-]{36}|[a-z0-9-]{3,40})$/).nullable(),
  /** Signed photo/profile consent kept by the clinic (C5). Without it, only the name is shown. */
  consent: z.boolean(),
  visible: z.boolean(),
  /** Services this person performs (TAB-04 "Services performed"); publishing updates those services. */
  services: z.array(z.string().min(1).max(80)).max(60).optional(),
  /** The services list this draft started from, so publishing applies only this draft's own changes (R4-SEL-5). */
  servicesBase: z.array(z.string().min(1).max(80)).max(60).optional(),
});
export type ProfessionalDraft = z.infer<typeof professionalDraftSchema>;

export const policyDraftSchema = z.object({
  title: z.string().trim().min(2).max(80),
  sections: z.array(z.object({ heading: z.string().trim().max(120), body: z.string().trim().min(2).max(5000) })).min(1).max(30),
  changeNote: z.string().trim().min(3).max(200),
});
export type PolicyDraft = z.infer<typeof policyDraftSchema>;

/** STF-10 / ADMIN 05: a support question and its answer (SUP-02), shown on the help hub when `onHub`. */
export const articleDraftSchema = z.object({
  title: z.string().trim().min(5).max(120),
  body: z.array(z.string().trim().min(2).max(2000)).min(1).max(20),
  onHub: z.boolean(),
});
export type ArticleDraft = z.infer<typeof articleDraftSchema>;

export const DRAFT_SCHEMAS = {
  package: packageDraftSchema,
  campaign: campaignDraftSchema,
  promo: promoDraftSchema,
  professional: professionalDraftSchema,
  policy: policyDraftSchema,
  article: articleDraftSchema,
} as const;
export type DraftOf<T extends EntityType> = z.infer<(typeof DRAFT_SCHEMAS)[T]>;

export const entityRowSchema = z.object({
  id: z.string(),
  name: z.string(),
  subtitle: z.string().nullable(),
  state: publishStateSchema,
  /** Campaign/promo lifecycle shown to staff: scheduled, live, paused, ended, used up. */
  phase: z.string().nullable(),
  /** Campaigns: start and end, for the STF-05 month grid. */
  range: z.object({ start: isoTime, end: isoTime }).nullable().optional(),
  hasDraft: z.boolean(),
  deletable: z.boolean(),
  archivedAt: isoTime.nullable(),
  version,
});
export type EntityRow = z.infer<typeof entityRowSchema>;

export const entitySchema = z.object({
  id: z.string(),
  type: entityTypeSchema,
  state: publishStateSchema,
  version,
  draft: z.record(z.string(), z.unknown()),
  live: z.record(z.string(), z.unknown()).nullable(),
  highRiskChanges: z.array(z.string()),
  /** The live â†’ draft change in words ("Price: $900 â†’ $800"), listed in the publish confirm (STF-09, R4-STF-12). */
  changeLines: z.array(z.string()).optional(),
  missing: z.array(z.string()),
  /** The draft field each `missing` line is about (same order), so the form can mark it (N-STF-6). */
  missingFields: z.array(z.string()).optional(),
  /** Campaign/promo lifecycle (scheduled, live, paused, ended, used up) for the editor header (NG-ST-8). */
  phase: z.string().nullable().optional(),
  waitingApproval: z.object({ id: z.string(), submittedByMe: z.boolean() }).nullable(),
  updatedAt: isoTime.nullable(),
  deletable: z.boolean(),
  /** Extra read-only facts (owners of an archived package, uses of a code, policy history). */
  facts: z.array(z.object({ label: z.string(), value: z.string() })),
  /** Policies: each published version as an audit line, newest first (STF-33). */
  history: z.array(z.object({ actor: z.string(), action: z.string(), at: isoTime, note: z.string().nullable() })).optional(),
  /** Sample content awaiting the clinic (Sample badge / "Sample text" warning). */
  sample: z.boolean().optional(),
  /** Campaigns: promo codes linked to it (STF-06 Discount "link code HALLO26"); set in the promo code editor. */
  linkedCodes: z.array(z.string()).optional(),
});
export type Entity = z.infer<typeof entitySchema>;
export const entitySaveSchema = z.object({ version, draft: z.record(z.string(), z.unknown()) });
export const entityCreateSchema = z.object({ draft: z.record(z.string(), z.unknown()) });
export const entityPublishResultSchema = z.object({ outcome: z.enum(['published', 'waiting']), entity: entitySchema });

// ---------- Settings (STF-17, 31, 32, 34) ----------

/** STF-31 overlap check before saving (NG-ST-24 c): booked visits on the closure days, and the sentence about them. */
export const closureCheckSchema = z.object({ count: z.number().int(), days: z.array(z.string()), label: z.string().nullable() });
export type ClosureCheck = z.infer<typeof closureCheckSchema>;
/** STF-32: upcoming booked visits, for "The {count} visits already booked keep the rulesâ€¦". */
export const bookedCountSchema = z.object({ count: z.number().int() });
export const clinicUpdateSchema = z.object({
  version,
  address: z.string().trim().min(3).max(200),
  phone: z.string().trim().max(32).nullable(),
  textLine: z.string().trim().max(32).nullable().optional(),
  /** D-QA-80: the registered business name and GST number on receipts; absent (older app) = unchanged. */
  legalName: z.string().trim().max(120).nullable().optional(),
  gstNumber: z.string().trim().max(32).nullable().optional(),
  parking: z.string().trim().max(300).nullable(),
  supportReplyTime: z.string().trim().max(60).nullable(),
  clinicHours: clinicHoursSchema.nullable(),
});
export const rulesUpdateSchema = z.object({
  version,
  settings: settingsSchema.pick({
    bookingMode: true,
    freeChangeHours: true,
    lateCancelOutcome: true,
    lateChangeOutcome: true,
    noShowOutcome: true,
    slotHoldMinutes: true,
    slotHoldWarningMinutes: true,
    paymentMethods: true,
    financingLine: true,
    consultation: true,
    secondApprover: true,
    ratingLine: true,
    deletionGraceDays: true,
    reminderSender: true,
    reminderHours: true,
    quietHours: true,
  }),
  features: featuresSchema,
});
/**
 * STF-46 save (`PUT /v1/staff/settings/prepay`). Shapes are checked here; the rules (amount > 0, e-Transfer needs an
 * email, a real way to pay before turning it on) are checked by the API so each refusal is a 422 naming its field.
 */
export const prepayUpdateSchema = z.object({
  version,
  prepay: z.object({
    enabled: z.boolean(),
    amountCAD: z.number().finite(),
    methods: prepaySchema.shape.methods,
    etransfer: z.object({
      enabled: z.boolean(),
      email: z.string().trim().max(254).nullable(),
      gate: z.enum(['confirm', 'none']),
      expireDays: z.number().int(),
    }),
    /** NANO-17. Optional so an older STF-46 still saves; missing keeps what is stored. */
    payInFull: payInFullSchema.optional(),
    financing: z
      .object({
        enabled: z.boolean(),
        klarna: z.boolean(),
        affirm: z.boolean(),
        offerFromCAD: z.number().finite(),
        highlightFromCAD: z.number().finite(),
        fee: z.object({ enabled: z.boolean(), percent: z.number().finite(), fixedCAD: z.number().finite() }),
      })
      .optional(),
    /** @deprecated NANO-17: `financing.offerFromCAD`. Accepted and ignored from older apps. */
    financingMinCAD: z.number().finite().optional(),
    remindUnbookedDays: z.number().int(),
  }),
});
export type PrepayUpdate = z.infer<typeof prepayUpdateSchema>;
/** The gift card faces the app can draw (GiftDesignPicker, D-QA-05); STF-17 hides some, never adds unknown ones (NG-ST-18). */
export const GIFT_DESIGN_KEYS = ['birthday', 'thanks', 'holiday', 'love', 'congrats', 'selfcare'] as const;
export const giftSettingsUpdateSchema = z.object({ version, gift: settingsSchema.shape.gift, giftRefundDays: z.number().int().min(0).max(365) });
/** STF-34 hero sheet: a photo from the active library, Title ≤ 40, Subtitle ≤ 60, Alt text required (HOME-SPEC §4). */
export const homeHeroSchema = z.strictObject({
  photo: z.string().regex(/^media:[\w-]+$/).nullable(),
  title: z.string().trim().min(1).max(40),
  subtitle: z.string().trim().min(1).max(60),
  alt: z.string().trim().min(1).max(200),
});
export type HomeHero = z.infer<typeof homeHeroSchema>;
const homeSectionsSchema = z
  .array(z.strictObject({ key: homeSectionKeySchema, on: z.boolean() }))
  .max(HOME_SECTION_KEYS.length)
  .refine((list) => new Set(list.map((s) => s.key)).size === list.length, 'Each section once.');
/**
 * STF-34 layout (HOME-SPEC §5). Unknown keys are refused. The NANO-17 fields are optional so an older staff app that
 * sends only `offers` and `ratingLine` still saves; a missing field keeps what is live. `ratingLine` stays for older
 * clients: when `sections` is sent, the API derives it from `sections.rating`.
 */
export const homeLayoutSchema = z.strictObject({
  /** Up to two live campaigns, in order (PROMO 11). */
  offers: z.array(z.string().max(80)).max(2),
  ratingLine: z.boolean(),
  /** The 11 keys in the fixed order; a key left out keeps its live value. */
  sections: homeSectionsSchema.optional(),
  /** Popular treatments: live service ids, in order. */
  featured: z.array(z.string().max(80)).max(8).optional(),
  featuredPackages: z.array(z.string().max(80)).max(2).optional(),
  concerns: z.array(z.string().max(80)).max(6).optional(),
  hero: homeHeroSchema.optional(),
});
export type HomeLayout = z.infer<typeof homeLayoutSchema>;
/** STF-34 "Save draft": stored as a draft; customers keep seeing the live layout (NG-ST-16). */
export const homeLayoutUpdateSchema = homeLayoutSchema.extend({ version });
/** Owner "Publish" / Editor "Submit" of the saved draft. */
export const homeLayoutPublishSchema = z.object({ version });
/** STF-34: what Home shows now (live), the saved draft, and the campaigns that could go there (not ended or archived). */
export const homeLayoutViewSchema = z.object({
  version,
  offers: z.array(z.string()),
  ratingLine: z.boolean(),
  sections: z.array(z.object({ key: homeSectionKeySchema, on: z.boolean() })),
  featured: z.array(z.string()),
  featuredPackages: z.array(z.string()),
  concerns: z.array(z.string()),
  hero: z.object({ photo: z.string().nullable(), title: z.string(), subtitle: z.string(), alt: z.string() }),
  draft: homeLayoutSchema.nullable(),
  /** An Editor's submitted draft waiting in Approvals (STF-09). */
  waitingApprovalId: z.string().nullable(),
  candidates: z.array(z.object({ id: z.string(), title: z.string(), phase: z.string(), endsAt: isoTime })),
  /** At least one before/after pair has consent (STF-48); without one the Results tile locks as "Needs consent". */
  resultsConsent: z.boolean(),
});
export type HomeLayoutView = z.infer<typeof homeLayoutViewSchema>;
/** `warning`: something staff must act on (STF-31 "Closure overlaps bookings"), shown apart from the saved notice (NG-ST-24 c). */
export const settingsResultSchema = z.object({ version, notice: z.string().nullable(), warning: z.string().nullable().optional() });

// ---------- Operations (STF-23â€“30) ----------

export const todaySchema = z.object({
  bookingMode: z.enum(['handoff', 'inapp']),
  synced: z.boolean(),
  visits: z.array(z.object({ id: z.string(), at: isoTime, customer: z.string(), service: z.string(), professional: z.string().nullable(), status: z.string() })),
  requests: z.array(
    z.object({ id: z.string(), reference: z.string(), customer: z.string(), type: z.enum(['change', 'cancel']), status: z.string(), message: z.string(), visitAt: isoTime, late: z.boolean(), createdAt: isoTime }),
  ),
});
export type Today = z.infer<typeof todaySchema>;

/**
 * STF-01 `GET /v1/staff/home` (HOME-SPEC §3): the Today hero KPIs and the "Needs you" rows, computed by the API and
 * already filtered by the caller's permissions. A row at 0 is left out, except `etransfers` (shown as Done).
 */
export const STAFF_KPI_KEYS = ['visitsToday', 'etransfersPending', 'paidAheadCAD', 'draftsWaiting', 'needPhoto', 'liveTreatments'] as const;
export const STAFF_NEED_KEYS = ['etransfers', 'applyAtCheckout', 'paidNotBooked', 'missingPhotos', 'clinicDetails'] as const;
export const staffHomeSchema = z.object({
  kpis: z.array(z.object({ key: z.enum(STAFF_KPI_KEYS), value: z.number().nonnegative() })),
  needs: z.array(
    z.object({
      key: z.enum(STAFF_NEED_KEYS),
      count: z.number().int().nonnegative(),
      /** The oldest item: when its e-Transfer was sent, or when the oldest unbooked payment was made. */
      since: isoTime.nullable(),
      /** e-Transfers: the oldest one's customer, when it is over a day old. */
      overdueName: z.string().nullable(),
      /** Apply at checkout: the first visit today with a payment to apply ("Maria Chen paid $550.00 in full · 2:30 pm"). */
      first: z.object({ customerId: z.string(), name: z.string(), amountCAD: z.number(), plan: prepayPlanSchema, visitAt: isoTime }).nullable(),
      /** Paid, not booked: the reminder delay ("Reminder sent after 1 day"). */
      remindDays: z.number().int().nullable(),
    }),
  ),
});
export type StaffHome = z.infer<typeof staffHomeSchema>;

export const requestDetailSchema = z.object({
  id: z.string(),
  reference: z.string(),
  type: z.enum(['change', 'cancel']),
  status: z.enum(['submitted', 'in_progress', 'approved', 'declined', 'call_needed', 'done']),
  message: z.string(),
  createdAt: isoTime,
  customer: z.object({ id: z.string(), name: z.string(), phone: z.string(), phoneE164: z.string(), pastVisits: z.number().int() }),
  visit: z.object({ ref: z.string(), service: z.string(), at: isoTime, source: z.string(), professional: z.string().nullable() }),
  late: z.boolean(),
  lateRule: z.string(),
  lateRuleDetail: z.string(),
  freshaUrl: z.string().nullable(),
  /** Status changes as audit lines, newest first (STF-24 done, NG-ST-24 b). */
  history: z.array(z.object({ actor: z.string(), action: z.string(), at: isoTime })).optional(),
});
export type RequestDetail = z.infer<typeof requestDetailSchema>;

export const customerRowSchema = z.object({ id: z.string(), name: z.string().nullable(), phone: z.string(), phoneE164: z.string(), lastVisit: isoTime.nullable(), match: z.enum(['none', 'check']).optional() });
export const customerProfileSchema = z.object({
  id: z.string(),
  name: z.string().nullable(),
  phone: z.string(),
  phoneE164: z.string(),
  email: z.string().nullable(),
  since: isoTime,
  offers: z.boolean(),
  visits: z.array(z.object({ ref: z.string(), service: z.string(), at: isoTime, status: z.string(), professional: z.string().nullable() })),
  value: z.array(z.object({ id: z.string(), label: z.string(), value: z.string() })),
  /** All past visits (completed or missed), not just the 20 listed (STF-27 'Past visits', R4-STF-11). */
  pastVisitCount: z.number().int(),
  openMatchCase: z.object({ id: z.string(), reference: z.string(), state: z.string(), decision: z.string() }).nullable(),
  lastMessage: z.string().nullable(),
  /** R5-DEV-3: the thread STF-27 "Messages" opens (STF-30); null without `inbox.manage`. */
  lastMessageId: z.string().nullable(),
  /** STF-27 "Deposits" (NANO-16): unused deposits; null without `prepay.deposit.apply` / `prepay.deposit.refund`. */
  deposits: z.array(depositInstrumentSchema).nullable().optional(),
  /** STF-27 pending e-Transfer rows (â†’ STF-44); null without `prepay.etransfer.confirm`. */
  pendingEtransfers: z
    .array(z.object({ reference: z.string(), amountCAD: z.number().positive(), serviceLabel: z.string().nullable(), plan: prepayPlanSchema.optional() }))
    .nullable()
    .optional(),
});
export type CustomerProfile = z.infer<typeof customerProfileSchema>;

export const matchCaseDetailSchema = z.object({
  id: z.string(),
  reference: z.string(),
  status: z.string(),
  decision: z.string(),
  newRecord: z.object({ name: z.string().nullable(), phone: z.string() }),
  oldRecord: z.object({ name: z.string(), phone: z.string(), items: z.array(z.object({ kind: z.string(), title: z.string(), value: z.string().nullable() })) }).nullable(),
  sameName: z.boolean(),
  /** STF-28 Old app / New app rows with a Same / Different / Missing badge; `partial` blocks Match (NG-ST-20). */
  fields: z.array(z.object({ field: z.enum(['phone', 'name', 'email', 'balance']), old: z.string().nullable(), new: z.string().nullable(), verdict: z.enum(['same', 'different', 'missing']) })).optional(),
  partial: z.boolean().optional(),
});

export const inboxRowSchema = z.object({
  id: z.string(),
  reference: z.string(),
  customer: z.string(),
  topic: z.string(),
  /** NG-BV-12: the reference the customer asked about ("NB-20418"), when they came from a visit, booking or payment. */
  about: z.string().nullable().optional(),
  status: z.enum(['new', 'in_progress', 'waiting', 'done']),
  preview: z.string(),
  createdAt: isoTime,
});
/** STF-29 list: one status (or open = not done, all), newest first; `before` = the previous page's `next`. */
export const inboxQuerySchema = z.object({
  status: z.enum(['new', 'in_progress', 'waiting', 'done', 'open', 'all']).default('open'),
  before: z.string().regex(/^[0-9T:.\-]+Z\|[0-9a-f-]{36}$/).optional(),
});
export const inboxPageSchema = z.object({ items: z.array(inboxRowSchema), next: z.string().nullable(), total: z.number().int().nonnegative() });
export const inboxThreadSchema = inboxRowSchema.extend({
  customerId: z.string(),
  channel: z.enum(['text', 'email', 'app']),
  message: z.string(),
  replies: z.array(z.object({ id: z.string(), message: z.string(), channel: z.enum(['text', 'email', 'app']), delivery: z.enum(['pending', 'sent', 'failed']), createdAt: isoTime, by: z.string() })),
  /** The customer has an email address, so "Send by email instead" can work (R4-STF-5). */
  hasEmail: z.boolean().optional(),
});
export type InboxThread = z.infer<typeof inboxThreadSchema>;
export const replySchema = z.object({ message: z.string().trim().min(2).max(2000), channel: z.enum(['text', 'email', 'app']), idempotencyKey: z.string().min(8).max(64) });
export const inboxStatusSchema = z.object({ status: z.enum(['new', 'in_progress', 'waiting', 'done']) });

export const giftActionSchema = z.object({
  idempotencyKey: z.string().min(8).max(64),
  recipientName: z.string().trim().min(1).max(60).optional(),
  recipientPhone: z.string().min(7).max(32).optional(),
  reason: z.string().trim().min(3).max(200).optional(),
  /** Void only: also refund the unused value to the buyer's payment (needs payments.refund). */
  refund: z.boolean().optional(),
});
/** STF-17 gift card as staff see it. The full code is never stored or shown, only its last four. */
export const staffGiftSchema = z.object({
  id: z.string(),
  reference: z.string(),
  remainingCents: z.number().int(),
  originalCents: z.number().int(),
  recipientName: z.string().nullable(),
  recipientPhoneMasked: z.string().nullable(),
  buyerName: z.string().nullable(),
  delivery: z.enum(['scheduled', 'sent', 'failed', 'cancelled']).nullable(),
  sendAt: isoTime.nullable(),
  sentAt: isoTime.nullable(),
  claimed: z.boolean(),
  voided: z.boolean(),
  refundableCents: z.number().int(),
  /** STF-18 voided banner and the GiftCard face (N-SEL-7, NG-ST-24 a). */
  voidedAt: isoTime.nullable().optional(),
  voidedBy: z.string().nullable().optional(),
  refundedCents: z.number().int().optional(),
  boughtAt: isoTime.nullable().optional(),
  design: z.string().nullable().optional(),
});
export type StaffGift = z.infer<typeof staffGiftSchema>;

// ---------- Push (STF-35) and reports (STF-37) ----------

export const pushCreateSchema = z.object({
  text: z.string().trim().min(5).max(110),
  opens: z.string().startsWith('/').max(200),
  /** null = send now. */
  sendAt: isoTime.nullable(),
  /** ST-4: true when staff chose "Schedule"; the server then refuses a missing or past `sendAt` instead of sending now. */
  scheduled: z.boolean().optional(),
  /** N-SEL-14: `null` = everyone who said yes to offers; a category id = those of them with a past visit in it. */
  audienceCategory: z.string().min(1).max(80).nullable().optional(),
  /** STF-35 "Save draft": kept, never sent until scheduled. */
  draft: z.boolean().optional(),
  idempotencyKey: z.string().min(8).max(64),
});
/** STF-35 edit until the send time (a scheduled message or a draft), version-checked. */
export const pushUpdateSchema = pushCreateSchema.omit({ idempotencyKey: true }).extend({ version });
export const pushMessageSchema = z.object({
  id: z.string(),
  text: z.string(),
  opens: z.string(),
  sendAt: isoTime,
  audienceCount: z.number().int(),
  audienceCategory: z.string().nullable().optional(),
  status: z.enum(['draft', 'scheduled', 'cancelled', 'sent']),
  /** Sent: how many phones it reached (STF-35 sent "Delivered to 1,198 of 1,240"). */
  sentCount: z.number().int().nullable().optional(),
  /** Sent: phones whose send failed and that are tried again for up to 12 hours (STF-35 "{n} phones … get it later"). */
  retrying: z.number().int().optional(),
  version,
});
export type PushMessage = z.infer<typeof pushMessageSchema>;
export const pushListSchema = z.object({
  audience: z.number().int(),
  /** "Past facial clients": opted-in people with a past visit in that category. */
  segments: z.array(z.object({ categoryId: z.string(), name: z.string(), count: z.number().int() })).optional(),
  messages: z.array(pushMessageSchema),
});

/** A metric is a number, or `null` with the reason it isn't available (never a made-up figure). */
const metric = z.object({ value: z.number().nullable(), unavailable: z.string().nullable() });
export const reportPeriodSchema = z.enum(['this_month', 'last_month', 'year']);
/** STF-37 StatTile: the number, the same span before it (for the change), six bars; or why it isn't measured. */
const statTile = z.object({
  key: z.enum(['bookingsStarted', 'bookingsCompleted', 'giftCards', 'packages']),
  value: z.number().nullable(),
  previous: z.number().nullable(),
  bars: z.array(z.number()),
  unavailable: z.string().nullable(),
  /** STF-37: gift cards are money sold, the rest counts (R4-SEL-11). */
  unit: z.enum(['count', 'cents']).optional(),
  /** Sales tiles show the change in number sold ("+1"); null for the booking tiles (they show a percent). */
  countDelta: z.number().int().nullable().optional(),
});
export const reportsSchema = z.object({
  period: reportPeriodSchema,
  from: isoTime.nullable(),
  bookingsStarted: metric,
  bookingsCompleted: metric,
  tiles: z.array(statTile).optional(),
  giftCards: z.object({ count: z.number().int(), cents: z.number().int() }),
  packages: z.object({ count: z.number().int(), cents: z.number().int() }),
  refundsCents: z.number().int(),
  promoCodes: z.array(z.object({ code: z.string(), uses: z.number().int() })),
  campaigns: z.array(z.object({ id: z.string(), title: z.string(), views: metric, taps: metric, bookings: metric, promo: z.object({ code: z.string(), uses: z.number().int() }).nullable().optional() })),
});
export type Reports = z.infer<typeof reportsSchema>;
