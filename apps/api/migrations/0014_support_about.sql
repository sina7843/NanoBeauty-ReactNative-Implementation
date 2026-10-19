-- NANO-13 QA round 3 (NG-BV-12): an Ask us question keeps the visit / booking / payment reference it is about.
ALTER TABLE support_questions ADD COLUMN about_reference text;
