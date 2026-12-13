-- NANO-17 phase 2 (PAYMENT-RULES §5, §6; D-QA-59..63, 68): three ways to pay before Fresha, no cancellation or no-show
-- fees, booking policy v2.0. Same guard style as 0021: a value changes only while it still equals the 0021 (or older
-- pack) value, so an Owner's own STF-46 / STF-32 / STF-33 edit is never overwritten and running this again changes
-- nothing. `prepay.enabled` is NOT touched (D-QA-54).

-- A prepayment is still a `deposit` order (one order kind, one instrument kind, PAYMENT-RULES §7) with a plan, and
-- the priced basket it was ordered for (PAY-09 price rows). NULL plan = a NANO-16 deposit.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS plan text,
                   ADD COLUMN IF NOT EXISTS items jsonb;
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_plan_check;
ALTER TABLE orders ADD CONSTRAINT orders_plan_check CHECK (plan IS NULL OR (kind = 'deposit' AND plan IN ('deposit', 'full', 'financed')));

-- Settings. `payInFull` and `financing` are added once (only while absent): `financing.offerFromCAD` takes the 0021
-- `financingMinCAD` (500, the clinic's number), and the fee lands at 0% + $0 until the Owner types the clinic's rate
-- (D-QA-60). `financingMinCAD` stays in the row for one release so older apps still parse the bootstrap.
-- Deposit card / wallets / Klarna / Affirm go off only while all four are still on (the 0018/0021 state, D-QA-68).
UPDATE app_settings s
   SET settings = jsonb_set(s.settings, '{prepay}', n.p),
       version = s.version + 1,
       updated_at = now()
  FROM (SELECT id,
               (settings -> 'prepay')
               || CASE WHEN settings -> 'prepay' ? 'payInFull' THEN '{}'::jsonb
                       ELSE jsonb_build_object('payInFull', jsonb_build_object('enabled', true, 'card', true, 'wallets', true, 'etransfer', true)) END
               || CASE WHEN settings -> 'prepay' ? 'financing' THEN '{}'::jsonb
                       ELSE jsonb_build_object('financing', jsonb_build_object(
                              'enabled', true, 'klarna', true, 'affirm', true,
                              'offerFromCAD', CASE WHEN jsonb_typeof(settings #> '{prepay,financingMinCAD}') = 'number' THEN settings #> '{prepay,financingMinCAD}' ELSE to_jsonb(500) END,
                              'highlightFromCAD', 500,
                              'fee', jsonb_build_object('enabled', true, 'percent', 0, 'fixedCAD', 0))) END
               || CASE WHEN settings #> '{prepay,methods}' = '{"card": true, "wallets": true, "klarna": true, "affirm": true}'::jsonb
                       THEN jsonb_build_object('methods', '{"card": false, "wallets": false, "klarna": false, "affirm": false}'::jsonb)
                       ELSE '{}'::jsonb END AS p
          FROM app_settings
         WHERE id = 1 AND settings ? 'prepay') n
 WHERE s.id = n.id
   AND s.settings -> 'prepay' IS DISTINCT FROM n.p;

-- D-QA-62: no fees for a no-show; the money stays as clinic credit. Only while it is still the pack's `keepDeposit`.
UPDATE app_settings
   SET settings = jsonb_set(settings, '{noShowOutcome}', '"credit"'::jsonb),
       version = version + 1,
       updated_at = now()
 WHERE id = 1
   AND settings -> 'noShowOutcome' = '"keepDeposit"'::jsonb;

-- Booking policy v2.0 (ACC-11, content/clinic-2026-12/seed/policies.json), published as a new version. Only while
-- the live wording is still the 0021 clinic text (with the $25 fee) or the 0004 sample; a staff draft in progress
-- or the clinic's own edit is left alone.
WITH u AS (
  UPDATE policies
     SET sections = '[{"heading":"Deposit","body":"To hold a visit, we ask for a $25 deposit by Interac e-Transfer, or from your clinic credit. It comes off your bill on the day."},{"heading":"Paying ahead","body":"You can also pay for your whole treatment in the app, or pay over time with Klarna or Affirm. If your treatment on the day costs less than you paid, the difference goes to your Wallet as clinic credit. If it costs more, you pay the difference at the clinic."},{"heading":"Changes and cancellations","body":"Please change or cancel at least 24 hours before your visit. There is no cancellation fee and no no-show fee. Your deposit or payment stays in your Wallet as clinic credit for your next visit."},{"heading":"Refunds","body":"Prefer the money back instead of credit? Contact us and we will arrange it. Klarna and Affirm payments are refunded to Klarna or Affirm, who update your plan."},{"heading":"e-Transfers","body":"Send your e-Transfer within 1 day. If it does not arrive by then, the request is cancelled. We check e-Transfers every day."},{"heading":"Questions","body":"Call or text the clinic. We are happy to help."}]'::jsonb,
         version_label = 'v' || ((SELECT COUNT(*) FROM policy_versions WHERE policy_id = 'booking') + 1),
         updated_on = DATE '2026-12-13',
         sample = false,
         version = version + 1,
         updated_at = now()
   WHERE id = 'booking'
     AND sections IN (
       '[{"heading":"","body":"We kindly ask that you cancel or reschedule at least 24 hours before your appointment. Cancellations made within less than 24 hours may be subject to a cancellation fee of $25. No-shows may be charged up to $25 of the scheduled service. Thank you for respecting our time and helping us keep our schedule running smoothly."}]'::jsonb,
       '[{"heading":"Deposits","body":"Treatments over $150 need a $50 deposit when you book. It comes off your bill on the day."},{"heading":"Changes and cancellations","body":"Change or cancel free up to 48 hours before. Later than that, your deposit becomes clinic credit."},{"heading":"Missed visits","body":"If you miss a visit without telling us, the deposit is kept."},{"heading":"Questions","body":"Call or text the clinic. We''re happy to help."}]'::jsonb)
  RETURNING id, version_label, title, sections
)
INSERT INTO policy_versions (policy_id, version_label, title, sections, change_note, published_at)
SELECT id, version_label, title, sections, 'Booking policy v2.0: no fees (13 Dec 2026)', now() FROM u;
