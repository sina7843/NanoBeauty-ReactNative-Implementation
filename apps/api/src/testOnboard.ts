import { FINANCING_DEFAULTS, PAY_IN_FULL_DEFAULTS, type Prepay } from '@nano/contracts';
import type { Queryable } from './db';

/**
 * Test helper: finishes sign-up (terms + transactional consents, a first name) for a number, so customer writes pass
 * the API-14 onboarding gate. Consents are dated in the past so a test's own consent records stay the latest.
 */
export async function onboard(db: Queryable, e164: string): Promise<void> {
  await db.query(
    `WITH c AS (UPDATE customers SET first_name = COALESCE(first_name, 'Client') WHERE phone_e164 = $1 RETURNING id)
     INSERT INTO consents (customer_id, purpose, granted, version, channel, recorded_at)
     SELECT c.id, p, true, 'test', 'app', '2000-01-01' FROM c, unnest(ARRAY['terms', 'transactional']) AS p`,
    [e164],
  );
}

/**
 * The NANO-16 pack defaults the v1.3 boards draw (migration 0018: $50, every deposit method on, gate confirm, 3 days),
 * with the NANO-17 `payInFull` / `financing` defaults (0023). 0021 and 0023 replaced these with the clinic's values on
 * a fresh database (D-QA-54, D-QA-68; tested in prepay.test.ts); the NANO-16 tests still run on these.
 */
export const PACK_PREPAY: Prepay = {
  enabled: false,
  amountCAD: 50,
  methods: { card: true, wallets: true, klarna: true, affirm: true },
  payInFull: PAY_IN_FULL_DEFAULTS,
  financing: FINANCING_DEFAULTS,
  etransfer: { enabled: true, email: null, gate: 'confirm', expireDays: 3 },
  financingMinCAD: 200,
  remindUnbookedDays: 2,
};

/** Test helper: puts `prepay` back to `PACK_PREPAY`. */
export async function packPrepayDefaults(db: Queryable): Promise<void> {
  await db.query(`UPDATE app_settings SET settings = jsonb_set(settings, '{prepay}', $1::jsonb) WHERE id = 1`, [JSON.stringify(PACK_PREPAY)]);
}
