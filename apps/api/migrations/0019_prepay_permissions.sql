-- NANO-16 phase 3 (D-QA-47): Front desk and Owner confirm Interac e-Transfers (STF-43/44). Phase 5's
-- "Apply deposit" permission (STF-25 kind=deposit, D-QA-49) is seeded here too so roles change in one place.
-- A new file, not an edit to 0018: that one may already be applied. ON CONFLICT keeps a re-run harmless.
INSERT INTO role_permissions (role, permission) VALUES
  ('Owner', 'prepay.etransfer.confirm'), ('Front desk', 'prepay.etransfer.confirm'),
  ('Owner', 'prepay.deposit.apply'), ('Front desk', 'prepay.deposit.apply')
ON CONFLICT DO NOTHING;
