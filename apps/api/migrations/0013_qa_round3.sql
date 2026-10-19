-- NANO-13 QA round 3.
-- NG-ST-16: STF-34 "Save draft" stores the Home layout as a draft; Publish (Owner) or an approved Submit (Editor) makes it live.
ALTER TABLE app_settings ADD COLUMN home_layout_draft jsonb;
ALTER TABLE approvals DROP CONSTRAINT approvals_item_type_check;
ALTER TABLE approvals ADD CONSTRAINT approvals_item_type_check CHECK (item_type IN ('service', 'package', 'campaign', 'promo', 'professional', 'policy', 'article', 'home_layout'));
