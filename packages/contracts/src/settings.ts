import { z } from 'zod';

// Spec 1 (phase-7 developer handoff, D37) + decisions-and-flags.md.
// Rules A1–A8 are server settings, never constants in screens.

const cad = z.number().nonnegative();
const days = z.number().int().nonnegative();

export const bookingModeSchema = z.enum(['handoff', 'inapp']);
export type BookingMode = z.infer<typeof bookingModeSchema>;

export const lateOutcomeSchema = z.enum(['keepDeposit', 'credit', 'none']);
export type LateOutcome = z.infer<typeof lateOutcomeSchema>;

export const paymentMethodsSchema = z.object({
  card: z.boolean(),
  applePay: z.boolean(),
  googlePay: z.boolean(),
  klarna: z.boolean(),
  affirm: z.boolean(),
});
export type PaymentMethods = z.infer<typeof paymentMethodsSchema>;

const timeOfDay = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'HH:MM');
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD');

export const clinicHoursSchema = z.object({
  /** 0 = Sunday … 6 = Saturday. A day missing from the list is closed. */
  weekly: z.array(z.object({ day: z.number().int().min(0).max(6), opens: timeOfDay, closes: timeOfDay })),
  closures: z.array(isoDate),
});

/** STF-46 limits for the Klarna / Affirm processing fee (PAYMENT-RULES §2): percent 0–15 (2 decimals), fixed $0–$10. */
export const FEE_LIMITS = { percentMax: 15, fixedMaxCAD: 10 } as const;

/** NANO-17 "Pay in full" (PAYMENT-RULES §6): which methods take the whole exact total before Fresha. */
export const payInFullSchema = z.object({ enabled: z.boolean(), card: z.boolean(), wallets: z.boolean(), etransfer: z.boolean() });
export const PAY_IN_FULL_DEFAULTS: z.infer<typeof payInFullSchema> = { enabled: true, card: true, wallets: true, etransfer: true };

/**
 * NANO-17 "Pay over time" (PAYMENT-RULES §1, §2, D-QA-59/60). `offerFromCAD` gates every Klarna / Affirm offer in the
 * app (prepayments, packages, gift cards), checked on the price; `highlightFromCAD` puts it first on PAY-12. `fee` is
 * added on top of the price for Klarna and Affirm only, computed by the API's `orderTotal()` alone.
 */
export const financingSchema = z.object({
  enabled: z.boolean(),
  klarna: z.boolean(),
  affirm: z.boolean(),
  offerFromCAD: cad,
  highlightFromCAD: cad,
  fee: z.object({ enabled: z.boolean(), percent: z.number().min(0).max(FEE_LIMITS.percentMax), fixedCAD: z.number().min(0).max(FEE_LIMITS.fixedMaxCAD) }),
});
export type Financing = z.infer<typeof financingSchema>;
/** Migration 0023 values: nothing is added until the Owner types the clinic's Stripe rate. */
export const FINANCING_DEFAULTS: Financing = { enabled: true, klarna: true, affirm: true, offerFromCAD: 500, highlightFromCAD: 500, fee: { enabled: true, percent: 0, fixedCAD: 0 } };

/** `plan` of a prepayment (NANO-17): one instrument kind, three ways to pay (PAYMENT-RULES §7). */
export const prepayPlanSchema = z.enum(['deposit', 'full', 'financed']);
export type PrepayPlan = z.infer<typeof prepayPlanSchema>;

/** STF-46 "Pay before booking". Every clinic choice is a setting (D-QA-45); defaults in migration 0018. */
export const prepaySchema = z.object({
  /** Master switch. Turning it on needs a real way to pay (API refuses with NO_PAYMENT_METHOD). */
  enabled: z.boolean(),
  /** One deposit for every booking (D-QA-45). */
  amountCAD: cad,
  /**
   * Deposit-only switches, ANDed with the global `paymentMethods` and provider capability. `wallets` = Apple Pay +
   * Google Pay. `klarna` / `affirm` are kept for older apps only: the API ignores them for deposits (D-QA-68).
   */
  methods: z.object({ card: z.boolean(), wallets: z.boolean(), klarna: z.boolean(), affirm: z.boolean() }),
  /** NANO-17 (0023). Optional with defaults so an older server or cached bootstrap still parses. */
  payInFull: payInFullSchema.default(PAY_IN_FULL_DEFAULTS),
  financing: financingSchema.default(FINANCING_DEFAULTS),
  /** D-QA-47 manual method. Can't be enabled without an email (checked on save). */
  etransfer: z.object({
    enabled: z.boolean(),
    email: z.email().nullable(),
    /** confirm = Fresha after staff confirm; none = Fresha right after "I've sent it" (PREPAY 05). */
    gate: z.enum(['confirm', 'none']),
    expireDays: z.number().int().min(1),
  }),
  /**
   * @deprecated NANO-17: replaced by `financing.offerFromCAD` (0023 copies it there). Still sent for one release so
   * older apps parse the bootstrap; nothing in NANO-17 reads it. Remove after that release.
   */
  financingMinCAD: cad.optional(),
  /** D-QA-50: one reminder this many days after an unbooked deposit is paid. */
  remindUnbookedDays: z.number().int().min(1),
});
export type Prepay = z.infer<typeof prepaySchema>;
/**
 * What an app or the API reads when a settings row or cache has no `prepay` at all: off, with the clinic values of
 * 0021 + 0023 (D-QA-68: deposit by e-Transfer or credit only).
 */
export const PREPAY_DEFAULTS: Prepay = {
  enabled: false,
  amountCAD: 25,
  methods: { card: false, wallets: false, klarna: false, affirm: false },
  payInFull: PAY_IN_FULL_DEFAULTS,
  financing: FINANCING_DEFAULTS,
  etransfer: { enabled: true, email: null, gate: 'none', expireDays: 1 },
  financingMinCAD: 500,
  remindUnbookedDays: 1,
};

export const settingsSchema = z.object({
  /** D33. `inapp` routes stay unreachable while this is `handoff`. */
  bookingMode: bookingModeSchema,
  /**
   * @deprecated NANO-16 (D-QA-45): replaced by `prepay.amountCAD`; nothing reads it. Kept optional for one release so
   * older apps still parse the bootstrap. Remove after that release.
   */
  deposit: z.object({ amountCAD: cad, overCAD: cad }).nullable().optional(),
  /** NANO-16 pay before booking (D-QA-43..52, STF-46). Off by default. */
  prepay: prepaySchema.default(PREPAY_DEFAULTS),
  freeChangeHours: z.number().int().nonnegative(),
  lateCancelOutcome: lateOutcomeSchema,
  /** Late-change rule: same outcome family as late cancel (spec 1). */
  lateChangeOutcome: lateOutcomeSchema,
  noShowOutcome: lateOutcomeSchema,
  slotHoldMinutes: z.number().int().positive(),
  slotHoldWarningMinutes: z.number().int().nonnegative(),
  /** Visibility also requires real provider capability (IMPLEMENTATION_DECISIONS §6). */
  paymentMethods: paymentMethodsSchema,
  /**
   * STF-32 "Ways to pay on treatments" (D-QA-70): the TRT-05 line under a price. It names pay over time only from
   * `prepay.financing.offerFromCAD`. `minCAD` is retired (NANO-17), kept optional for one release.
   */
  financingLine: z.object({ on: z.boolean(), minCAD: cad.optional() }),
  gift: z.object({
    presetsCAD: z.array(cad).min(1),
    customRangeCAD: z.tuple([cad, cad]).refine(([min, max]) => min <= max, 'min must be <= max'),
    /** Locked off: BC gift-card law forbids expiry. */
    expiry: z.null(),
    designs: z.array(z.string().min(1)).min(1),
  }),
  consultation: z.object({ priceCAD: cad, credited: z.boolean() }),
  /** D35. Off by default; publish-with-confirm is the normal path. */
  secondApprover: z.object({
    on: z.boolean(),
    fields: z.array(z.enum(['price', 'policy', 'offerTerms'])),
  }),
  /** `null` = "[clinic to confirm]". */
  clinicHours: clinicHoursSchema.nullable(),
  ratingLine: z.object({ on: z.boolean(), source: z.string().min(1) }),
  giftRefundDays: days,
  /** NOTIF 07 / E6: exactly one sender of appointment reminders. Fresha already sends them, so it is the default. */
  reminderSender: z.enum(['fresha', 'app']),
  /** NTF-02 timing (hours before the visit), used only when the app sends reminders. */
  reminderHours: z.array(z.number().int().min(1).max(168)).min(1).max(3),
  /** Clinic-local quiet hours (spec 3: 9 pm–8 am sample). Texts and non-urgent pushes wait until it ends. */
  quietHours: z.object({ start: timeOfDay, end: timeOfDay }),
  deletionGraceDays: days,
  /** True while values are samples awaiting clinic confirmation (A1–A8) — screens keep Sample badges. */
  sample: z.boolean(),
});
export type Settings = z.infer<typeof settingsSchema>;

export const featuresSchema = z.object({
  /** D38. Hidden by default until the client confirms. */
  legacyMembership: z.boolean(),
});
export type Features = z.infer<typeof featuresSchema>;

export const clinicInfoSchema = z.object({
  name: z.string().min(1),
  /** D-QA-80: the registered business name for receipts (PAY-09, NTF-05 email); null/absent = `name`. */
  legalName: z.string().nullable().optional(),
  /** D-QA-80: printed on receipts when set. */
  gstNumber: z.string().nullable().optional(),
  address: z.string().min(1),
  timezone: z.string().min(1),
  /** `null` = placeholder until the clinic confirms (open-items C7). */
  phone: z.string().nullable(),
  /** STF-31 "Text line": the number texts go to when it isn't the phone (N-SEL-11); null = the phone. */
  textLine: z.string().nullable().optional(),
  parking: z.string().nullable(),
  /** NANO-17 import: "We're inside the plaza at 555 6th St, near Planet Fitness…" (TRT-05 price=free, HOM-01 Find us). */
  directionsText: z.string().nullable().optional(),
  directionsUrl: z.url().nullable(),
  supportReplyTime: z.string().nullable(),
});
export type ClinicInfo = z.infer<typeof clinicInfoSchema>;

const semver = z.string().regex(/^\d+\.\d+\.\d+$/, 'MAJOR.MINOR.PATCH');

/** Remote entry gates (phase-7 route map: ENT-02 update required, ENT-03 maintenance). */
export const appGateSchema = z.object({
  minimumVersion: z.object({ ios: semver, android: semver }),
  /** Store listing to open from "Update now". `null` until the listing exists. */
  storeUrl: z.object({ ios: z.url({ protocol: /^https$/ }).nullable(), android: z.url({ protocol: /^(https|market)$/ }).nullable() }),
  /** `null` = no maintenance. `until` is shown as clinic-local time. */
  maintenance: z.object({ until: z.iso.datetime({ offset: true }) }).nullable(),
});
export type AppGate = z.infer<typeof appGateSchema>;

/** `GET /v1/settings` body. `version` increments on every staff change. */
export const settingsBootstrapSchema = z.object({
  version: z.number().int().positive(),
  updatedAt: z.iso.datetime({ offset: true }),
  settings: settingsSchema,
  features: featuresSchema,
  clinic: clinicInfoSchema,
  app: appGateSchema,
});
export type SettingsBootstrap = z.infer<typeof settingsBootstrapSchema>;
