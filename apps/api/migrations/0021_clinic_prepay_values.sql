-- NANO-16 step 4 (D-QA-54): the clinic's answers of 10 Dec 2026 (qa/2026-12-10-prepay/CLIENT-ANSWERS.md) as setting
-- values. Each value is replaced only while it still equals the pack default from 0018 / 0001 / 0004, so an Owner's own
-- edit (STF-46, STF-34 rules, STF-33 policy) is never overwritten. `prepay.enabled` is NOT touched: it stays false until
-- the Owner switches it on in STF-46 (D-QA-45 safety rule). Methods are already all on (= the clinic's answer).
-- No surcharge (Form 1B pending). Running it again changes nothing.

UPDATE app_settings s
   SET settings = jsonb_set(s.settings, '{prepay}', n.p),
       version = s.version + 1,
       updated_at = now()
  FROM (SELECT id,
               (settings -> 'prepay')
               || jsonb_strip_nulls(jsonb_build_object(
                    'amountCAD',          CASE WHEN settings #> '{prepay,amountCAD}' = '50'::jsonb THEN '25'::jsonb END,
                    'financingMinCAD',    CASE WHEN settings #> '{prepay,financingMinCAD}' = '200'::jsonb THEN '500'::jsonb END,
                    'remindUnbookedDays', CASE WHEN settings #> '{prepay,remindUnbookedDays}' = '2'::jsonb THEN '1'::jsonb END))
               || jsonb_build_object('etransfer', (settings #> '{prepay,etransfer}') || jsonb_strip_nulls(jsonb_build_object(
                    'email',      CASE WHEN settings #> '{prepay,etransfer,email}' = 'null'::jsonb THEN '"nanobeauty7@gmail.com"'::jsonb END,
                    'gate',       CASE WHEN settings #> '{prepay,etransfer,gate}' = '"confirm"'::jsonb THEN '"none"'::jsonb END,
                    'expireDays', CASE WHEN settings #> '{prepay,etransfer,expireDays}' = '3'::jsonb THEN '1'::jsonb END))) AS p
          FROM app_settings
         WHERE id = 1 AND settings ? 'prepay') n
 WHERE s.id = n.id
   AND s.settings -> 'prepay' IS DISTINCT FROM n.p;

-- The clinic's policy says 24 hours; PAY-01's line reads freeChangeHours. Only while the Rules were never saved
-- (a Rules save sets settings.sample = false) and the value is still the sample 48.
UPDATE app_settings
   SET settings = jsonb_set(settings, '{freeChangeHours}', '24'::jsonb),
       version = version + 1,
       updated_at = now()
 WHERE id = 1
   AND settings -> 'freeChangeHours' = '48'::jsonb
   AND settings -> 'sample' = 'true'::jsonb;

-- Booking policy (ACC-11): the clinic's cancellation text, verbatim, as a published version (no Sample badge).
-- Only while the live wording is still the 0004 sample; a staff draft in progress is left alone.
WITH u AS (
  UPDATE policies
     SET sections = '[{"heading":"","body":"We kindly ask that you cancel or reschedule at least 24 hours before your appointment. Cancellations made within less than 24 hours may be subject to a cancellation fee of $25. No-shows may be charged up to $25 of the scheduled service. Thank you for respecting our time and helping us keep our schedule running smoothly."}]'::jsonb,
         version_label = 'v' || ((SELECT COUNT(*) FROM policy_versions WHERE policy_id = 'booking') + 1),
         updated_on = DATE '2026-12-10',
         sample = false,
         version = version + 1,
         updated_at = now()
   WHERE id = 'booking'
     AND sections = '[{"heading":"Deposits","body":"Treatments over $150 need a $50 deposit when you book. It comes off your bill on the day."},{"heading":"Changes and cancellations","body":"Change or cancel free up to 48 hours before. Later than that, your deposit becomes clinic credit."},{"heading":"Missed visits","body":"If you miss a visit without telling us, the deposit is kept."},{"heading":"Questions","body":"Call or text the clinic. We''re happy to help."}]'::jsonb
  RETURNING id, version_label, title, sections
)
INSERT INTO policy_versions (policy_id, version_label, title, sections, change_note, published_at)
SELECT id, version_label, title, sections, 'Clinic cancellation policy (clinic answers, 10 Dec 2026)', now() FROM u;
