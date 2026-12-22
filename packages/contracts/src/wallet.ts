import { z } from 'zod';
import { prepayPlanSchema } from './settings';
import { handoffItemSchema } from './visits';

// NANO-06 payments (PAY 01–14) and wallet (WALT 01–15). Money is integer cents end to end; balances are computed
// by the server from an append-only ledger and the app shows only what the server confirmed.

const isoTime = z.iso.datetime({ offset: true });
const cents = z.number().int();
/** $10,000: well above any single purchase; keeps staff inputs inside the integer column. */
const MAX_CENTS = 1_000_000;

export const paymentMethodSchema = z.enum(['card', 'apple_pay', 'google_pay', 'klarna', 'affirm']);
export type PaymentMethod = z.infer<typeof paymentMethodSchema>;

// ---------- Catalogue ----------

export const packageSchema = z.object({
  id: z.string(),
  name: z.string(),
  serviceId: z.string().nullable(),
  sessions: z.number().int().positive(),
  priceCents: cents,
  /** Regular value of the sessions bought singly, for "Saves $…" (null = no saving claimed). */
  regularCents: cents.nullable(),
  validityMonths: z.number().int().positive().nullable(),
  /** live = can be bought; unavailable = "Back soon"; archived = no longer sold (owners keep using theirs). */
  status: z.enum(['live', 'unavailable', 'archived']),
  terms: z.array(z.string()),
  sample: z.boolean(),
});
export type Package = z.infer<typeof packageSchema>;
export const packagesResponseSchema = z.array(packageSchema);

// ---------- Orders and payment ----------

export const giftOrderSchema = z.object({
  design: z.string().min(1).max(40),
  amountCents: cents.positive(),
  recipientName: z.string().trim().min(1).max(60),
  recipientPhone: z.string().min(7).max(32),
  message: z.string().trim().max(200).nullable(),
  /** null = send as soon as the payment is confirmed. */
  sendAt: isoTime.nullable(),
});
export type GiftOrder = z.infer<typeof giftOrderSchema>;

export const orderCreateSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('package'), packageId: z.string().min(1).max(80), idempotencyKey: z.string().min(8).max(64) }),
  z.object({ kind: z.literal('gift'), gift: giftOrderSchema, idempotencyKey: z.string().min(8).max(64) }),
]);

export const orderStatusSchema = z.enum(['pending', 'paid', 'cancelled', 'refunded', 'partially_refunded']);
export const orderSchema = z.object({
  id: z.string(),
  reference: z.string(),
  /** `deposit` (NANO-16): POST /v1/prepay/orders; title "Booking deposit", detail = the treatment. */
  kind: z.enum(['package', 'gift', 'deposit']),
  title: z.string(),
  detail: z.string().nullable(),
  /** The value: the price paid ahead (never the Klarna / Affirm processing fee, D-QA-60). */
  amountCents: cents,
  status: orderStatusSchema,
  createdAt: isoTime,
  /** NANO-17: a `deposit` order is a prepayment with a plan (PAY-01 ctx deposit / full / financed). Absent = deposit. */
  plan: prepayPlanSchema.optional(),
  /**
   * NANO-17 `plan=financed`: what Klarna / Affirm charge, processing fee included, from the API's `orderTotal()`
   * (PAY-01 ctx=financed header, PAY-05). Absent = the amount.
   */
  chargedCents: cents.optional(),
});
export type Order = z.infer<typeof orderSchema>;

/**
 * PAY-01 (GET /v1/orders/:id/methods). Only methods both switched on in settings AND supported by the provider (and
 * eligible) are listed. For a `deposit` order (NANO-16) the list is the deposit methods (global switch ∧ `prepay.methods`
 * ∧ provider, dev provider only in development); Klarna/Affirm come back `available: false` with the note
 * "Klarna and Affirm are available for payments over $200" below `prepay.financingMinCAD` (D-QA-52). e-Transfer is
 * added in phase 3.
 */
export const methodOptionSchema = z.object({
  /** `etransfer` (NANO-16, D-QA-47): deposit orders only, a manual method (POST /v1/prepay/orders/:id/etransfer). */
  method: z.enum([...paymentMethodSchema.options, 'etransfer']),
  /** Neutral wording when financing can't be offered for this amount; never implies approval (PAY 04, PAY 12). */
  available: z.boolean(),
  note: z.string().nullable(),
  /**
   * NANO-17: what this method charges for the order, from the API's `orderTotal()`. Klarna / Affirm include the
   * processing fee; every other method is the amount. PAY-01 ctx=package shows the total and the pay button for the
   * selected method from this. Absent (older server) = the order amount.
   */
  amountCents: cents.optional(),
});
export const methodsResponseSchema = z.object({
  order: orderSchema,
  methods: z.array(methodOptionSchema),
  /** Set when Stripe is the provider (D-QA-46): the app sets up its SDK with it. Publishable keys are public. */
  stripePublishableKey: z.string().optional(),
});
/** GET /v1/orders/:id/methods: Apple Pay only on iOS, Google Pay only on Android; no platform = all (WP-18, D-N12-A5). */
export const orderMethodsQuerySchema = z.object({ platform: z.enum(['ios', 'android']).optional() });
export type MethodOption = z.infer<typeof methodOptionSchema>;

export const attemptStatusSchema = z.enum(['requires_action', 'processing', 'succeeded', 'declined', 'cancelled']);
export type AttemptStatus = z.infer<typeof attemptStatusSchema>;
export const attemptSchema = z.object({
  id: z.string(),
  reference: z.string(),
  orderId: z.string(),
  method: paymentMethodSchema,
  status: attemptStatusSchema,
  /** Klarna / Affirm: provider-hosted page to open in the system browser. */
  redirectUrl: z.url().nullable(),
  /** e.g. "Visa •••• 4242" once the provider reports it; never more than brand and last four. */
  methodLabel: z.string().nullable(),
  failureReason: z.enum(['declined', 'cancelled', 'expired_card', 'insufficient_funds', 'provider_error']).nullable(),
  /**
   * Stripe card / Apple Pay / Google Pay (D-QA-46): the PaymentIntent client secret the device confirms with. Only in
   * the POST /v1/orders/:id/attempts response for a new attempt; never stored by the app or logged.
   */
  clientSecret: z.string().optional(),
});
export type Attempt = z.infer<typeof attemptSchema>;

export const attemptCreateSchema = z.object({ method: paymentMethodSchema, idempotencyKey: z.string().min(8).max(64) });
/** Card / Apple Pay / Google Pay: a provider token from the client SDK. Raw card data never reaches the API. */
export const attemptConfirmSchema = z.object({ paymentToken: z.string().min(3).max(200) });

export const receiptSchema = z.object({
  orderId: z.string(),
  /** Payment reference (PAY-…). */
  reference: z.string(),
  /** Order reference (NB-O-…), the one purchase history shows. */
  orderReference: z.string(),
  status: z.enum(['paid', 'refunded', 'partially_refunded']),
  /**
   * Price rows, then for a Klarna / Affirm payment with a fee a "Processing fee" row (`kind: 'fee'`), so the receipt
   * adds up to `totalCents` (PAY-09 ctx=financed, D-QA-60). `kind` absent = an item.
   */
  lines: z.array(z.object({ label: z.string(), amountCents: cents, kind: z.enum(['item', 'fee']).optional() })),
  /** GST included in the total (Sample until the clinic's accountant confirms). */
  taxIncludedCents: cents,
  /** "Total paid": what was charged, fee included. */
  totalCents: cents,
  /** NANO-17: the prepayment plan (PAY-09 ctx deposit / full / financed); absent for other orders and older servers. */
  plan: prepayPlanSchema.optional(),
  /** NANO-17: the value that comes off the bill ("$1,000.00 comes off your bill at your visit"); the price, no fee. */
  valueCents: cents.optional(),
  /** NANO-17: the processing fee in `totalCents` (0 or absent = no fee row). */
  feeCents: cents.optional(),
  methodLabel: z.string().nullable(),
  /** NF-12: how it was paid (a refunded e-Transfer deposit says "Refunded by Interac e-Transfer"). Optional for older servers. */
  method: z.enum([...paymentMethodSchema.options, 'etransfer']).optional(),
  paidAt: isoTime,
  refunds: z.array(z.object({ reference: z.string(), amountCents: cents, status: z.enum(['pending', 'succeeded', 'failed']), createdAt: isoTime })),
  sample: z.boolean(),
  /** PAY-09 ctx=deposit (NANO-16): the deposit instrument's ledger status. Absent for other orders and older servers. */
  deposit: z
    .object({ status: z.enum(['unused', 'applied', 'refunded']), appliedAt: isoTime.optional(), refundedAt: isoTime.optional() })
    .optional(),
});
export type Receipt = z.infer<typeof receiptSchema>;

// ---------- Wallet ----------

/** `deposit` (NANO-16, D-QA-49): a paid booking deposit; WAL screens show it from phase 5 (WAL-14). */
export const instrumentKindSchema = z.enum(['credit', 'package', 'gift_card', 'membership', 'deposit']);
export const ledgerLineSchema = z.object({
  kind: z.enum(['purchase', 'issue', 'redeem', 'refund', 'adjust', 'expire', 'reverse', 'import']),
  label: z.string(),
  amountCents: cents.nullable(),
  sessions: z.number().int().nullable(),
  reference: z.string().nullable(),
  /** Redemptions: the treatment and the professional at that visit, when known (WAL-02/03; Q-5-2). */
  treatment: z.string().nullish(),
  professional: z.string().nullish(),
  createdAt: isoTime,
});
export type LedgerLine = z.infer<typeof ledgerLineSchema>;

export const instrumentSchema = z.object({
  id: z.string(),
  kind: instrumentKindSchema,
  label: z.string(),
  source: z.enum(['purchase', 'gift', 'clinic', 'legacy']),
  /** active = usable; reconciling = values hidden until the ledger is confirmed (WAL-01); ended = expired or used up; voided. */
  status: z.enum(['active', 'reconciling', 'ended', 'voided']),
  /** Money balance (credit, gift card); null for packages, and while reconciling. */
  balanceCents: cents.nullable(),
  sessions: z.object({ total: z.number().int(), used: z.number().int(), remaining: z.number().int() }).nullable(),
  expiresAt: isoTime.nullable(),
  /** Packages: the treatment the sessions are for, so "Book and use it" opens that booking (BOOK 14). */
  serviceId: z.string().nullable().optional(),
  /** Gift cards: last four characters of the code. */
  last4: z.string().nullable(),
  /** owner = in your Wallet; sender = a gift you bought for someone else (WAL-04 "sent"). */
  role: z.enum(['owner', 'sender']),
  gift: z
    .object({
      recipientName: z.string(),
      recipientPhoneMasked: z.string(),
      message: z.string().nullable(),
      design: z.string(),
      delivery: z.enum(['scheduled', 'sent', 'failed', 'cancelled']),
      sendAt: isoTime.nullable(),
      sentAt: isoTime.nullable(),
      claimedAt: isoTime.nullable(),
      /** The buyer's order (WAL-04 sent → PAY-09 receipt); sent to the buyer only. */
      orderId: z.string().nullable().optional(),
      /** Buyer and staff: the value bought (the buyer never sees the recipient's balance). */
      amountCents: cents.nullable().optional(),
      /** Buyer only, once voided: refunded = money went back to them; cancelled = voided without a refund. */
      outcome: z.enum(['refunded', 'cancelled']).nullable().optional(),
    })
    .nullable(),
});
export type Instrument = z.infer<typeof instrumentSchema>;

export const walletSchema = z.object({
  instruments: z.array(instrumentSchema),
  /** Server time the balances were computed (WAL-01 "Balances as of …" when shown offline). */
  asOf: isoTime,
});
export type Wallet = z.infer<typeof walletSchema>;

export const instrumentDetailSchema = z.object({ instrument: instrumentSchema, lines: z.array(ledgerLineSchema), terms: z.array(z.string()) });
export type InstrumentDetail = z.infer<typeof instrumentDetailSchema>;

/** WAL-06: receipts (orders) and ledger movements, newest first. */
export const historyItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  subtitle: z.string(),
  amountCents: cents.nullable(),
  sessions: z.number().int().nullable(),
  reference: z.string().nullable(),
  /** Opens PAY-09 for purchases. */
  orderId: z.string().nullable(),
  /** NG-WP-10: what the line is about, for its WAL-06 icon (gift card, package…); null for refunds. Optional for older servers. */
  itemKind: z.enum(['gift_card', 'package', 'credit', 'membership', 'deposit']).nullable().optional(),
  /** WAL-06 "Deposit applied" (F4): the deposit instrument, so the row opens WAL-14. Optional for older servers. */
  instrumentId: z.string().optional(),
  createdAt: isoTime,
});
export const historyResponseSchema = z.array(historyItemSchema);
export type HistoryItem = z.infer<typeof historyItemSchema>;

// ---------- Pay before booking (NANO-16, D-QA-43..52) ----------
// Amounts here are CAD (dollars), as in the build brief and `settings.prepay`; the ledger underneath stays in cents.

/** How a deposit was paid: a provider method, Interac e-Transfer (manual, D-QA-47) or clinic credit (D-QA-51). */
export const depositMethodSchema = z.enum([...paymentMethodSchema.options, 'etransfer', 'credit']);
export type DepositMethod = z.infer<typeof depositMethodSchema>;

/** WAL-14 / PAY-09 ctx=deposit. Status comes from the ledger: purchase only = unused; redeem = applied; refund = refunded. */
export const depositInstrumentSchema = z.object({
  id: z.string(),
  amountCAD: z.number().nonnegative(),
  status: z.enum(['unused', 'applied', 'refunded']),
  serviceLabel: z.string().nullable(),
  paidAt: isoTime,
  method: depositMethodSchema,
  /** Receipt (#R-…) or the e-Transfer code (NB-…). */
  reference: z.string(),
  appliedAt: isoTime.optional(),
  refundedAt: isoTime.optional(),
  /** WAL-14 "Paid with": "Visa •••• 4242", "Interac e-Transfer", "Clinic credit" (phase 5; optional for older servers). */
  methodLabel: z.string().optional(),
  /** The paid order, for "View receipt" (PAY-09); absent for a deposit moved from clinic credit. */
  orderId: z.string().optional(),
  /** NANO-17: deposit, full or financed (WAL-14 titles, HOM-02 paid card, STF-25). Absent (older server) = deposit. */
  plan: prepayPlanSchema.optional(),
  /** NANO-17 financed: the processing fee and what Klarna / Affirm charged. `amountCAD` stays the value (D-QA-60). */
  feeCAD: z.number().nonnegative().optional(),
  chargedCAD: z.number().nonnegative().optional(),
  /** NANO-17 `status=refunded`: what went back ("Refunded to Klarna · $1,382.24"; a full refund includes the fee). */
  refundedCAD: z.number().nonnegative().optional(),
});
export type DepositInstrument = z.infer<typeof depositInstrumentSchema>;

/** `GET /v1/wallet/deposits` (WAL-01 deposit row, WAL-14): every deposit, plus an e-Transfer waiting for the clinic. */
export const walletDepositsSchema = z.object({
  deposits: z.array(depositInstrumentSchema),
  pending: z
    .object({
      reference: z.string(),
      amountCAD: z.number().positive(),
      serviceLabel: z.string().nullable(),
      sentAt: isoTime.nullable(),
      /** NANO-17: deposit or full (PAY-11 / WAL-14 pending). Absent = deposit. */
      plan: prepayPlanSchema.optional(),
    })
    .nullable(),
});
export type WalletDeposits = z.infer<typeof walletDepositsSchema>;

/**
 * STF-25 kind=deposit / kind=full "Apply" and "Undo" (`prepay.deposit.apply`). `billCAD` = "Bill today" (D-QA-61);
 * absent (older app) = the value paid, so the whole prepayment is applied as before.
 */
export const depositApplySchema = z.object({ idempotencyKey: z.string().min(8).max(64), billCAD: z.number().nonnegative().max(100_000).optional() });
/**
 * What `settlePrepayment` did (PAYMENT-RULES §3), all in CAD and all the value (never the processing fee):
 * `appliedCAD` = redeemed for today's bill; `creditCAD` = the rest of the payment put into clinic credit (NTF-17);
 * `collectCAD` = "Collect $X at the POS" when the bill is more than what was paid.
 */
export const settlementSchema = z.object({
  paidCAD: z.number().nonnegative(),
  billCAD: z.number().nonnegative(),
  appliedCAD: z.number().nonnegative(),
  creditCAD: z.number().nonnegative(),
  collectCAD: z.number().nonnegative(),
});
export type Settlement = z.infer<typeof settlementSchema>;
/**
 * Apply result. `reference` is the redemption's RED-… (not the payment's receipt). `notified` = a customer notification
 * was queued. Undo is open until `undoUntil`; `asOf` is the server's clock, so the app counts down without trusting its own.
 * Undo reverses every line (the credit too) and is refused with 409 `CREDIT_USED` once part of that credit is spent.
 */
export const depositApplyResultSchema = z.object({
  deposit: depositInstrumentSchema,
  reference: z.string(),
  notified: z.boolean(),
  undoUntil: isoTime,
  asOf: isoTime,
  /** NANO-17. Optional only so an older server's answer still parses. */
  settlement: settlementSchema.optional(),
});
export type DepositApplyResult = z.infer<typeof depositApplyResultSchema>;
/**
 * `POST /v1/staff/deposits/:id/refund` (`prepay.deposit.refund`: Owner, Front desk, D-QA-53). Card / wallet / Klarna /
 * Affirm go back through the provider; an e-Transfer is returned by hand from the clinic's bank, so `note` is required
 * there ("Refunded by e-Transfer, done by hand"); a deposit paid with clinic credit goes back to that credit.
 * NANO-17: without `amountCAD` it is a full refund of an unused prepayment: everything charged goes back, the Klarna /
 * Affirm processing fee included (D-QA-62). With `amountCAD` it is a partial refund of the difference that
 * `settlePrepayment` put into clinic credit: only that price difference goes back (the fee stays), and the credit
 * goes down by it (PAYMENT-RULES §2, §3).
 */
export const depositRefundSchema = z.object({
  note: z.string().trim().min(3).max(200).optional(),
  amountCAD: z.number().positive().max(100_000).optional(),
  idempotencyKey: z.string().min(8).max(64),
});
export const depositRefundResultSchema = z.object({
  deposit: depositInstrumentSchema,
  refund: z.enum(['provider_pending', 'provider_succeeded', 'provider_failed', 'recorded', 'to_credit']),
  /** NANO-17: what went back (the dialog and the refund notice say this amount). Optional for older servers. */
  amountCAD: z.number().nonnegative().optional(),
});
export type DepositRefundResult = z.infer<typeof depositRefundResultSchema>;

/** e-Transfer reference: NB- + 4 chars without 0/O/1/I/L (matches the 0018 CHECK). */
export const ETRANSFER_REFERENCE = /^NB-[2-9ABCDEFGHJKMNPQRSTUVWXYZ]{4}$/;

/** PAY-10 / PAY-11. "I've sent it" (`sent`) is never payment; only staff confirmation (`received`) is (D-QA-47). */
export const etransferAttemptSchema = z.object({
  reference: z.string().regex(ETRANSFER_REFERENCE),
  amountCAD: z.number().positive(),
  email: z.email(),
  status: z.enum(['awaiting', 'sent', 'received', 'not_received', 'expired']),
  sentAt: isoTime.optional(),
  confirmedAt: isoTime.optional(),
  /** NANO-17 (PAY-10 / PAY-11 `plan`): deposit or full. Absent = deposit. */
  plan: prepayPlanSchema.optional(),
});
export type EtransferAttempt = z.infer<typeof etransferAttemptSchema>;

/** POST /v1/prepay/orders/:id/etransfer (PAY-10): what to send, where, and the code for the message. */
export const etransferStartSchema = z.object({
  reference: z.string().regex(ETRANSFER_REFERENCE),
  amountCAD: z.number().positive(),
  email: z.email(),
  /** Q2c: the clinic's account takes Autodeposit (no security question). Always true until a setting exists. */
  autodeposit: z.boolean(),
  /** NANO-17 (PAY-10 `plan`): the overline and amount follow it. Absent = deposit. */
  plan: prepayPlanSchema.optional(),
});
export type EtransferStart = z.infer<typeof etransferStartSchema>;

/**
 * STF-43 row / STF-44 detail (NANO-16 phase 3). The phone is shown in full to staff (D-QA-39).
 * `state`: awaiting = code shown, not sent yet (kept out of the queue); pending = sent, waiting for staff;
 * mismatch = staff recorded less than the deposit (D-QA-48, still pending); confirmed; notreceived = marked not
 * received or expired (`status` tells which).
 */
export const staffEtransferSchema = z.object({
  reference: z.string().regex(ETRANSFER_REFERENCE),
  customer: z.object({ id: z.string(), name: z.string().nullable(), phone: z.string(), phoneE164: z.string() }),
  amountCAD: z.number().positive(),
  amountReceivedCAD: z.number().nonnegative().nullable(),
  serviceLabel: z.string().nullable(),
  status: etransferAttemptSchema.shape.status,
  state: z.enum(['awaiting', 'pending', 'mismatch', 'confirmed', 'notreceived']),
  createdAt: isoTime,
  sentAt: isoTime.nullable(),
  /** Sent more than 24 hours ago and still waiting (STF-43 "Over 1 day", PREPAY 14). */
  overdue: z.boolean(),
  confirmedAt: isoTime.nullable(),
  /** First name of the staff member who confirmed ("Confirmed by Farah"). */
  confirmedBy: z.string().nullable(),
  /** NANO-17 (STF-43 "Paid in full", STF-44 `plan`): deposit or full. Absent = deposit. */
  plan: prepayPlanSchema.optional(),
  /** NF-66 (STF-43 c02): when staff marked it not received, and the first name of who did ("by Farah · 2:41 pm"). Null after the expiry job. */
  markedAt: isoTime.nullable().optional(),
  markedBy: z.string().nullable().optional(),
  /** NF-89: closed by the expiry job (the customer was told "we haven’t matched it yet", D-QA-83), not a code dropped for another method or code. */
  closedByExpiry: z.boolean().optional(),
});
export type StaffEtransfer = z.infer<typeof staffEtransferSchema>;
export const staffEtransferViewSchema = z.enum(['pending', 'confirmed', 'notreceived']);
export const staffEtransferCountsSchema = z.object({ pending: z.number().int(), confirmed: z.number().int(), notreceived: z.number().int(), overdue: z.number().int() });
/** GET /v1/staff/etransfers?view=… : pending oldest sent first; confirmed / not received newest first. */
export const staffEtransferListSchema = z.object({ view: staffEtransferViewSchema, rows: z.array(staffEtransferSchema), counts: staffEtransferCountsSchema });
export type StaffEtransferList = z.infer<typeof staffEtransferListSchema>;
/** POST /v1/staff/etransfers/:reference/confirm: what arrived in the clinic's bank. */
export const etransferConfirmSchema = z.object({ amountReceivedCAD: z.number().positive().max(100_000) });

/** `GET /v1/prepay/status` (phase 2). `paid` = the customer holds an unused deposit instrument. */
export const prepayStateSchema = z.enum(['not_required', 'needs_payment', 'paid', 'etransfer_pending', 'etransfer_not_received']);
export type PrepayState = z.infer<typeof prepayStateSchema>;
export const prepayStatusSchema = z.object({
  required: z.boolean(),
  state: prepayStateSchema,
  deposit: depositInstrumentSchema.optional(),
  etransfer: etransferAttemptSchema.optional(),
  amountCAD: z.number().nonnegative(),
});
export type PrepayStatus = z.infer<typeof prepayStatusSchema>;

/** A basket line for PAY-12 and the prepay order: the treatment and, for a per-area one, the chosen areas or option. */
export const basketItemSchema = handoffItemSchema;
export type BasketItem = z.infer<typeof basketItemSchema>;

/**
 * POST /v1/prepay/orders (pending prepayment order, idempotent per key) and POST /v1/prepay/use-credit (D-QA-51).
 * NANO-17: `items` is the visit's basket (empty = "Not sure yet", a deposit only) and `plan` the PAY-12 choice; the
 * server re-runs `prepayChoices` and refuses a choice it doesn't offer (409 `CHOICE_NOT_OFFERED`). An older app sends
 * only `serviceId`: a deposit for that treatment, as in NANO-16.
 */
export const prepayRequestSchema = z
  .object({
    serviceId: z.string().min(1).max(80).optional(),
    items: z.array(basketItemSchema).max(6).optional(),
    plan: prepayPlanSchema.default('deposit'),
    idempotencyKey: z.string().min(8).max(64),
  })
  .refine((v) => v.serviceId !== undefined || v.items !== undefined, { message: 'Give the basket items' });
export type PrepayRequest = z.input<typeof prepayRequestSchema>;

/** POST /v1/prepay/choices (PAY-12, signed in like PAY-01): the basket to price. No customer data in or out. */
export const prepayChoicesRequestSchema = z.object({ items: z.array(basketItemSchema).max(6) });

/** A method a PAY-12 choice offers (PAY-01 then lists the order's methods from the API). */
export const choiceMethodSchema = z.enum([...paymentMethodSchema.options, 'etransfer']);
/**
 * One PAY-12 radio card. `amountCAD` = what is paid now (deposit; the exact total; financed = the charged amount,
 * processing fee included, from `orderTotal()`, with no fee wording). `valueCAD` = what comes off the bill.
 * `highlighted` = financed at or above `highlightFromCAD`: first, tinted, eyebrow "Spread the cost".
 */
export const prepayChoiceSchema = z.object({
  plan: prepayPlanSchema,
  amountCAD: z.number().nonnegative(),
  valueCAD: z.number().nonnegative(),
  highlighted: z.boolean(),
  methods: z.array(choiceMethodSchema),
});
export type PrepayChoice = z.infer<typeof prepayChoiceSchema>;
/**
 * PAY-12 (PAYMENT-RULES §1). `choices` are in the order drawn. `exactCAD` = the exact total, null when any line isn't
 * exact. `skipPayment` = an exact total of $0 (a free service set back to Fresha): no payment step, BKG-12 → BKG-08.
 * `reason`: `notsure` (no treatment chosen) and `notexact` (prices set at the consultation) get the deposit only.
 */
export const prepayChoicesSchema = z.object({
  lines: z.array(z.object({ serviceId: z.string(), label: z.string(), priceCAD: z.number().nonnegative().nullable(), exact: z.boolean() })),
  exactCAD: z.number().nonnegative().nullable(),
  skipPayment: z.boolean(),
  reason: z.enum(['notsure', 'notexact']).nullable(),
  choices: z.array(prepayChoiceSchema),
});
export type PrepayChoices = z.infer<typeof prepayChoicesSchema>;

// ---------- Gifts ----------

/** WAL-11 / WEB-01. */
export const giftCodeSchema = z.object({ code: z.string().trim().min(6).max(40) });
export const giftLookupSchema = z.object({
  state: z.enum(['valid', 'claimed', 'notfound']),
  amountCents: cents.nullable(),
  recipientName: z.string().nullable(),
  fromName: z.string().nullable(),
  message: z.string().nullable(),
  design: z.string().nullable(),
  /** For the clinic to look it up (claimed / notfound support path). */
  reference: z.string(),
});
export type GiftLookup = z.infer<typeof giftLookupSchema>;
export const giftSendTimeSchema = z.object({ sendAt: isoTime.nullable() });
/** WEB-01: claim on the web after a code to the recipient's number. */
export const webGiftClaimStartSchema = z.object({ code: z.string().trim().min(6).max(40), phone: z.string().min(7).max(32) });
export const webGiftClaimConfirmSchema = z.object({ code: z.string().trim().min(6).max(40), challengeId: z.string().min(1).max(100), otp: z.string().regex(/^\d{6}$/) });

// ---------- Balance help ----------

export const balanceHelpSchema = z.object({ instrumentId: z.uuid(), expected: z.string().trim().min(3).max(500), idempotencyKey: z.string().min(8).max(64) });
export const balanceHelpResponseSchema = z.object({ reference: z.string() });

// ---------- Staff (counter redemption, lookup, adjustments, refunds) ----------

export const staffRedeemSchema = z
  .object({
    instrumentId: z.uuid(),
    amountCents: cents.positive().max(MAX_CENTS).optional(),
    sessions: z.number().int().positive().max(100).optional(),
    /** Visit or booking reference this was used at. */
    reference: z.string().trim().max(40).optional(),
    /** Required for an unclaimed gift card: the person at the desk presents its code (D-N12-A1). */
    code: z.string().trim().max(40).optional(),
    idempotencyKey: z.string().min(8).max(64),
  })
  .refine((v) => (v.amountCents === undefined) !== (v.sessions === undefined), { message: 'Give an amount or sessions, not both' });
export const staffAdjustSchema = z.object({
  /** Existing instrument, or a customer to issue clinic credit to. */
  instrumentId: z.uuid().optional(),
  customerId: z.uuid().optional(),
  amountCents: cents.min(-MAX_CENTS).max(MAX_CENTS).refine((v) => v !== 0, 'Not zero'),
  /** What the customer sees on the line (e.g. "Late cancellation credit"); the reason is for the audit trail. */
  label: z.string().trim().min(3).max(60).optional(),
  reason: z.string().trim().min(3).max(200),
  idempotencyKey: z.string().min(8).max(64),
});
export const staffRefundSchema = z.object({
  amountCents: cents.positive().max(MAX_CENTS),
  reason: z.string().trim().min(3).max(200),
  idempotencyKey: z.string().min(8).max(64),
});
export const lookupResponseSchema = z.object({
  /** holder = whose Wallet it is in; buyer = who bought an unclaimed gift found by its code (STF-11 "Bought by"). */
  customer: z.object({ id: z.string(), name: z.string().nullable(), phone: z.string(), phoneE164: z.string(), relation: z.enum(['holder', 'buyer']).optional() }).nullable(),
  instruments: z.array(instrumentSchema),
});
