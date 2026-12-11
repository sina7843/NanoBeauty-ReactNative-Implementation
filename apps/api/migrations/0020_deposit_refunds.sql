-- NANO-16 phase 5 (D-QA-53, clinic answer 10 Dec, changes D-QA-49 "Owner only"): Owner and Front desk refund
-- deposits. Its own permission, so Front desk doesn't also get `payments.refund` (packages, gift cards).
-- A new file, not an edit to 0018/0019: those may already be applied. ON CONFLICT keeps a re-run harmless.
INSERT INTO role_permissions (role, permission) VALUES
  ('Owner', 'prepay.deposit.refund'), ('Front desk', 'prepay.deposit.refund')
ON CONFLICT DO NOTHING;
