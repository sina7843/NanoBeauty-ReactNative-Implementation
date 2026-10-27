-- NANO-14 (QA round 4). R4-STF-1 / D-QA-34: a request closed with "Close without a message" (settled by phone) is
-- recorded as such, so the audit line and the customer-notice logic can tell it apart from "Mark as done".
ALTER TABLE visit_requests ADD COLUMN closed_silently boolean NOT NULL DEFAULT false;
