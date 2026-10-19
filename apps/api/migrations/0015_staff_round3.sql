-- NANO-13 QA round 3, phase 4 (staff workspace).
-- N-SEL-5: a package can carry a photo from Media (STF-16 Photo section).
ALTER TABLE packages ADD COLUMN photo text;
