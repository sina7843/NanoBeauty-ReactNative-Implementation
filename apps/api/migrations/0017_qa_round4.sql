-- NANO-14 (QA round 4). R4-STF-1 / D-QA-34: a request closed with "Close without a message" (settled by phone) is
-- recorded as such, so the audit line and the customer-notice logic can tell it apart from "Mark as done".
ALTER TABLE visit_requests ADD COLUMN closed_silently boolean NOT NULL DEFAULT false;

-- R4-STF-4 / D-QA-33: Editors create, rename and move categories as drafts that go live after the Owner approves.
ALTER TABLE categories ADD COLUMN draft_name text, ADD COLUMN in_review boolean NOT NULL DEFAULT false;
ALTER TABLE approvals DROP CONSTRAINT approvals_item_type_check;
ALTER TABLE approvals ADD CONSTRAINT approvals_item_type_check CHECK (item_type IN ('service', 'package', 'campaign', 'promo', 'professional', 'policy', 'article', 'home_layout', 'category'));
