import { z } from 'zod';

/** Empty (as in .env.example, KEY=) means unset. */
const optionalSecret = z.preprocess((v) => (v === '' ? undefined : v), z.string().min(1).optional());

const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    /** Deployment tier; independent of NODE_ENV so staging runs production builds. */
    APP_ENV: z.enum(['development', 'staging', 'production']).default('development'),
    HOST: z.string().default('127.0.0.1'),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
    /** Postgres URL. Unset = in-process PGlite (development/test only). */
    DATABASE_URL: z.url().optional(),
    /** Only deterministic development adapters exist until vendors are approved (open-items E3–E5). */
    INTEGRATIONS_MODE: z.enum(['dev']).default('dev'),
    /** Fresha hand-off target (D33). No Fresha booking API exists; this is a link only. */
    FRESHA_BOOKING_URL: z.url().optional(),
    /**
     * Number of reverse-proxy hops to trust for the client address (per-IP throttling). 0 = connect directly.
     * Set it to the real hop count behind a load balancer; never "trust all", or X-Forwarded-For is spoofable.
     */
    TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(0),
    /** Local development only: expose sent OTP codes at GET /v1/dev/otp. */
    DEV_OTP_SINK: z.enum(['true', 'false']).default('false').transform((v) => v === 'true'),
    /** Local development only: serve sample old-app records for the account match (AUT-05…07). */
    DEV_SAMPLE_LEGACY: z.enum(['true', 'false']).default('false').transform((v) => v === 'true'),
    /** Local development only: simulate a connected Fresha read-back with sample bookings (NANO-04). */
    DEV_SAMPLE_FRESHA: z.enum(['true', 'false']).default('false').transform((v) => v === 'true'),
    /** Local development only: made-up clinic phone, opening hours and Fresha link (D-QA-06). */
    DEV_SAMPLE_CLINIC: z.enum(['true', 'false']).default('false').transform((v) => v === 'true'),
    /** Local development only: the dev provider keeps refunds pending until /v1/dev/refunds settles them (NF-100). */
    DEV_HOLD_REFUNDS: z.enum(['true', 'false']).default('false').transform((v) => v === 'true'),
    /**
     * Stripe secret key (D-QA-46). Optional: the Stripe adapter (NANO-16 phase 7) is selected only when it is set;
     * until then the dev provider stays. A secret: never logged, never echoed in config errors.
     */
    STRIPE_SECRET_KEY: optionalSecret,
    /** Stripe publishable key, sent to the app with the payment methods (public by design). Required with the secret key. */
    STRIPE_PUBLISHABLE_KEY: optionalSecret,
    /** Stripe webhook signing secret for POST /v1/payments/webhook. Required with the secret key. A secret. */
    STRIPE_WEBHOOK_SECRET: optionalSecret,
    /** App Review demo sign-in (NANO-11): a reviewer-only number and its fixed code. Set only while a review is open. */
    REVIEW_PHONE: z.string().regex(/^\+1\d{10}$/, 'E.164, e.g. +16045550100').optional(),
    REVIEW_CODE: z.string().regex(/^\d{6}$/, '6 digits').optional(),
    /** When the review sign-in stops working (ISO date-time); required with REVIEW_PHONE, at most 60 days ahead. */
    REVIEW_EXPIRES: z.iso.datetime({ offset: true }).optional(),
  })
  .superRefine((env, ctx) => {
    // A production build must state its tier; never fall back to the development default.
    if (env.NODE_ENV === 'production' && env.APP_ENV === 'development') {
      ctx.addIssue({ code: 'custom', path: ['APP_ENV'], message: 'must be staging or production when NODE_ENV=production' });
    }
    if (env.APP_ENV !== 'development' && !env.DATABASE_URL) {
      ctx.addIssue({ code: 'custom', path: ['DATABASE_URL'], message: `required when APP_ENV=${env.APP_ENV}` });
    }
    // The OTP sink is a sign-in bypass by design; it must never be reachable on shared environments.
    for (const flag of ['DEV_OTP_SINK', 'DEV_SAMPLE_LEGACY', 'DEV_SAMPLE_FRESHA', 'DEV_SAMPLE_CLINIC', 'DEV_HOLD_REFUNDS'] as const) {
      if (env.APP_ENV !== 'development' && env[flag]) {
        ctx.addIssue({ code: 'custom', path: [flag], message: 'is a local development switch and is refused outside APP_ENV=development' });
      }
    }
    if (!!env.REVIEW_PHONE !== !!env.REVIEW_CODE || !!env.REVIEW_PHONE !== !!env.REVIEW_EXPIRES) {
      ctx.addIssue({ code: 'custom', path: ['REVIEW_CODE'], message: 'REVIEW_PHONE, REVIEW_CODE and REVIEW_EXPIRES are set together or not at all' });
    }
    // A forgotten review login must not live on: it ends by itself, and can't be set far ahead.
    if (env.REVIEW_EXPIRES && Date.parse(env.REVIEW_EXPIRES) > Date.now() + 60 * 24 * 3600_000) {
      ctx.addIssue({ code: 'custom', path: ['REVIEW_EXPIRES'], message: 'must be within 60 days' });
    }
    if (env.REVIEW_CODE && /^(\d)\1{5}$|^123456$|^654321$/.test(env.REVIEW_CODE)) {
      ctx.addIssue({ code: 'custom', path: ['REVIEW_CODE'], message: 'is too easy to guess' });
    }
    // Stripe (NANO-16 phase 7): all three keys or none, from the same mode (test with test, live with live).
    if (env.STRIPE_SECRET_KEY || env.STRIPE_PUBLISHABLE_KEY || env.STRIPE_WEBHOOK_SECRET) {
      for (const k of ['STRIPE_SECRET_KEY', 'STRIPE_PUBLISHABLE_KEY', 'STRIPE_WEBHOOK_SECRET'] as const) {
        if (!env[k]) ctx.addIssue({ code: 'custom', path: [k], message: 'is required when any STRIPE_* key is set' });
      }
      const mode = (v: string | undefined) => (v?.includes('_live_') ? 'live' : v?.includes('_test_') ? 'test' : null);
      if (env.STRIPE_SECRET_KEY && env.STRIPE_PUBLISHABLE_KEY && mode(env.STRIPE_SECRET_KEY) !== mode(env.STRIPE_PUBLISHABLE_KEY)) {
        ctx.addIssue({ code: 'custom', path: ['STRIPE_PUBLISHABLE_KEY'], message: 'must be from the same Stripe mode (test/live) as STRIPE_SECRET_KEY' });
      }
      if (env.APP_ENV !== 'production' && mode(env.STRIPE_SECRET_KEY) === 'live') {
        ctx.addIssue({ code: 'custom', path: ['STRIPE_SECRET_KEY'], message: 'live Stripe keys are refused outside APP_ENV=production; use test keys' });
      }
    }
    if (env.APP_ENV === 'production' && env.INTEGRATIONS_MODE === 'dev') {
      ctx.addIssue({
        code: 'custom',
        path: ['INTEGRATIONS_MODE'],
        message: 'development adapters must never run in production; approve and wire live providers first',
      });
    }
  });

export type Config = z.infer<typeof schema>;

/** Validates env at startup. Messages name the variable, never its value. */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const result = schema.safeParse(env);
  if (!result.success) {
    const problems = result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Invalid API configuration — ${problems}`);
  }
  return result.data;
}
