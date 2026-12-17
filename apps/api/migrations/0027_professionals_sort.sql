-- NANO-17.1 NF-81 (D-QA-75): the team shows in the owner's order (Naz, Maria, Anna, Ati), not by name. The content
-- import now writes `sort` from the seed order; this fills it for rows that exist already. Safe to run twice.
ALTER TABLE professionals ADD COLUMN IF NOT EXISTS sort integer NOT NULL DEFAULT 1000;
UPDATE professionals SET sort = 0 WHERE id = 'stf_naz' AND sort = 1000;
UPDATE professionals SET sort = 1 WHERE id = 'stf_maria' AND sort = 1000;
UPDATE professionals SET sort = 2 WHERE id = 'stf_anna' AND sort = 1000;
UPDATE professionals SET sort = 3 WHERE id = 'stf_ati' AND sort = 1000;
