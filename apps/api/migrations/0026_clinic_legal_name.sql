-- NANO-17.1 NF-84 (D-QA-80): `clinic.legalName` / `clinic.gstNumber` are now printed on receipts. The content import
-- used to copy the seed's trade name ("Nano Beauty Star") into `legalName`; the registered name will come from the
-- clinic, so that copied value goes and receipts fall back to `clinic.name`. Only the imported value is removed.
UPDATE app_settings SET clinic = clinic - 'legalName' WHERE clinic->>'legalName' = 'Nano Beauty Star';
