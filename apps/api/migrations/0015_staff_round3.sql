-- NANO-13 QA round 3, phase 4 (staff workspace).
-- N-SEL-5: a package can carry a photo from Media (STF-16 Photo section).
ALTER TABLE packages ADD COLUMN photo text;
-- N-SEL-14 / NG-ST-12: push drafts, a "past clients of a category" audience, and edits until the send time.
ALTER TABLE push_messages ADD COLUMN audience_category text;
ALTER TABLE push_messages DROP CONSTRAINT push_messages_status_check;
ALTER TABLE push_messages ADD CONSTRAINT push_messages_status_check CHECK (status IN ('draft', 'scheduled', 'cancelled', 'sent'));
