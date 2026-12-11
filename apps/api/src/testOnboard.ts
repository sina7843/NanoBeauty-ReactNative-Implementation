import { PREPAY_DEFAULTS } from '@nano/contracts';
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
 * Test helper: puts `prepay` back to the pack defaults the boards draw (MANIFEST: $50, gate confirm, 3 days...), which
 * migration 0021 replaced with the clinic's values on a fresh database (D-QA-54; tested in prepay.test.ts).
 */
export async function packPrepayDefaults(db: Queryable): Promise<void> {
  await db.query(`UPDATE app_settings SET settings = jsonb_set(settings, '{prepay}', $1::jsonb) WHERE id = 1`, [JSON.stringify(PREPAY_DEFAULTS)]);
}
