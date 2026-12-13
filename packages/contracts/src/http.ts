import { z } from 'zod';
import { prepayStatusSchema } from './wallet';

export const errorCodeSchema = z.enum([
  'bad_request',
  'validation_failed',
  'unauthorized',
  'forbidden',
  'not_found',
  'conflict',
  'rate_limited',
  /** A customer write while sign-up is unfinished; `nextStep` says where to send the person (consents or profile). */
  'onboarding_required',
  /** POST /v1/orders: the idempotency key was already used for a different order. */
  'idempotency_mismatch',
  /** AUT-02: wrong code; `attemptsLeft` says how many tries remain. */
  'code_wrong',
  /** AUT-02: code expired or already used; request a new one. */
  'code_expired',
  /** Access token expired: refresh and retry. */
  'token_expired',
  /** Session ended (30-day limit, sign-out elsewhere, or replayed refresh token): sign in again (AUT-08). */
  'session_expired',
  /** STF-46: prepay can't be turned on without a real way to pay (Stripe connected, or e-Transfer with an email). */
  'NO_PAYMENT_METHOD',
  /** POST /v1/prepay/*: pay before booking is switched off (or the booking mode isn't the Fresha hand-off). */
  'PREPAY_OFF',
  /** POST /v1/bookings/handoffs: the deposit isn't paid yet (D-QA-44 UX gate); `prepay` carries GET /v1/prepay/status. */
  'PREPAY_REQUIRED',
  /** POST /v1/prepay/use-credit: clinic credit is less than the deposit (D-QA-51). */
  'NOT_ENOUGH_CREDIT',
  /** POST /v1/prepay/orders/:id/etransfer: e-Transfer is switched off or the clinic hasn't given the email (STF-46). */
  'ETRANSFER_OFF',
  /** A new payment on a deposit order while the customer's e-Transfer is marked sent and waiting for the clinic. */
  'ETRANSFER_PENDING',
  /** POST /v1/staff/deposits/:id/undo: the 10 minutes to undo "Apply deposit" have passed (STF-25 hides Undo). */
  'UNDO_EXPIRED',
  /** NANO-17 Undo of a settlement: part of the clinic credit it issued is already spent ("Ask the Owner", D-QA-61). */
  'CREDIT_USED',
  /** NANO-17 POST /v1/prepay/orders: the PAY-12 choice (deposit / full / financed) isn't offered for this basket. */
  'CHOICE_NOT_OFFERED',
  'internal_error',
  'service_unavailable',
]);
export type ErrorCode = z.infer<typeof errorCodeSchema>;

/** Every non-2xx API response uses this envelope. `message` is safe to log; never a stack trace. */
export const errorEnvelopeSchema = z.object({
  error: z.object({
    code: errorCodeSchema,
    message: z.string(),
    requestId: z.string(),
    details: z.array(z.object({ path: z.string(), message: z.string() })).optional(),
    /** With `rate_limited`: when the person may try again. Read as time, not blame. */
    retryAfterSeconds: z.number().int().nonnegative().optional(),
    /** With `code_wrong`. */
    attemptsLeft: z.number().int().nonnegative().optional(),
    /** With `onboarding_required`: the sign-up step still to do. */
    nextStep: z.enum(['consents', 'profile']).optional(),
    /** With `forbidden`: the permission the caller lacks. */
    missingPermission: z.string().optional(),
    /** With a stale-version `conflict`: who saved the newer version (first name) and when (EditConflict, NG-DS-18). */
    changedBy: z.string().optional(),
    changedAt: z.string().optional(),
    /** With `validation_failed` on a settings screen: the form field the sentence is about (NG-ST-5). */
    field: z.string().optional(),
    /** With `PREPAY_REQUIRED`: the customer's prepay status, so BKG-08 can show `notpaid` / pending without another call. */
    prepay: prepayStatusSchema.optional(),
  }),
});
export type ErrorEnvelope = z.infer<typeof errorEnvelopeSchema>;

export const REQUEST_ID_HEADER = 'x-request-id';

export const livenessSchema = z.object({ status: z.literal('ok') });

export const readinessSchema = z.object({
  status: z.enum(['ready', 'not_ready']),
  checks: z.object({ database: z.enum(['ok', 'fail']) }),
});
export type Readiness = z.infer<typeof readinessSchema>;
