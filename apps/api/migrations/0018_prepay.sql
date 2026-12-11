-- NANO-16 phase 1 (D-QA-43..52): pay a deposit in the app before the Fresha hand-off.
-- Guards (IF EXISTS / IF NOT EXISTS / NOT settings ? 'prepay') keep a re-run harmless.

-- A deposit is an order for one treatment (BKG-01 → PAY-01); the label is kept as ordered.
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_kind_check;
ALTER TABLE orders ADD CONSTRAINT orders_kind_check CHECK (kind IN ('package', 'gift', 'deposit'));
ALTER TABLE orders ADD COLUMN IF NOT EXISTS service_id text REFERENCES services (id),
                   ADD COLUMN IF NOT EXISTS service_label text;

-- D-QA-47: Interac e-Transfer is a manual method; staff record what arrived (D-QA-48: short = still unpaid).
ALTER TABLE payment_attempts DROP CONSTRAINT IF EXISTS payment_attempts_method_check;
ALTER TABLE payment_attempts ADD CONSTRAINT payment_attempts_method_check CHECK (method IN ('card', 'apple_pay', 'google_pay', 'klarna', 'affirm', 'etransfer'));
ALTER TABLE payment_attempts ADD COLUMN IF NOT EXISTS amount_received_cents integer CHECK (amount_received_cents IS NULL OR amount_received_cents >= 0),
                             ADD COLUMN IF NOT EXISTS confirmed_by uuid REFERENCES customers (id),
                             ADD COLUMN IF NOT EXISTS confirmed_at timestamptz,
                             ADD COLUMN IF NOT EXISTS customer_sent_at timestamptz;
-- The e-Transfer reference code lives in provider_ref: NB- + 4 chars, no 0/O/1/I/L.
ALTER TABLE payment_attempts DROP CONSTRAINT IF EXISTS payment_attempts_etransfer_ref;
ALTER TABLE payment_attempts ADD CONSTRAINT payment_attempts_etransfer_ref CHECK (method <> 'etransfer' OR provider_ref ~ '^NB-[2-9ABCDEFGHJKMNPQRSTUVWXYZ]{4}$');
CREATE UNIQUE INDEX IF NOT EXISTS payment_attempts_etransfer_reference ON payment_attempts (provider_ref) WHERE method = 'etransfer';

-- D-QA-49: a paid deposit is a Wallet instrument (one per paid deposit order via the existing UNIQUE order_id).
ALTER TABLE wallet_instruments DROP CONSTRAINT IF EXISTS wallet_instruments_kind_check;
ALTER TABLE wallet_instruments ADD CONSTRAINT wallet_instruments_kind_check CHECK (kind IN ('credit', 'package', 'gift_card', 'membership', 'deposit'));

-- D-QA-45: every clinic choice is a setting, off by default. The old deposit amount carries over once; `deposit`
-- itself stays in the row for one release so older apps still parse the bootstrap, but nothing reads it any more.
UPDATE app_settings
   SET settings = settings || jsonb_build_object('prepay', jsonb_build_object(
         'enabled', false,
         'amountCAD', CASE WHEN jsonb_typeof(settings #> '{deposit,amountCAD}') = 'number' AND (settings #>> '{deposit,amountCAD}')::numeric > 0
                           THEN settings #> '{deposit,amountCAD}' ELSE to_jsonb(50) END,
         'methods', jsonb_build_object('card', true, 'wallets', true, 'klarna', true, 'affirm', true),
         'etransfer', jsonb_build_object('enabled', true, 'email', NULL, 'gate', 'confirm', 'expireDays', 3),
         'financingMinCAD', 200,
         'remindUnbookedDays', 2)),
       version = version + 1,
       updated_at = now()
 WHERE NOT settings ? 'prepay';
