-- NANO-17 phase 1 (CONTENT-IMPORT §2, D-QA-64, D-QA-71): the clinic's own content. Quick facts, "What to expect"
-- steps and "How customers book" on services; a seed key on media so `npm run import:clinic` is idempotent; the
-- before/after pairs (RES-01, STF-48) and the open questions for the clinic (content flags, STF-32).

ALTER TABLE services ADD COLUMN facts jsonb;                         -- {duration, discomfort, sessions, downtime}
ALTER TABLE services ADD COLUMN steps jsonb NOT NULL DEFAULT '[]';   -- TRT-05 "What to expect": [{title, text}]
ALTER TABLE services ADD COLUMN book_via text NOT NULL DEFAULT 'fresha'
  CHECK (book_via IN ('fresha', 'contact'));                          -- D-QA-71: 'contact' = Call or Text, never Fresha
ALTER TABLE media ADD COLUMN key text UNIQUE;                        -- seed key, makes the import idempotent
CREATE TABLE results (
  id text PRIMARY KEY,
  service_id text NOT NULL REFERENCES services (id),
  caption text NOT NULL,
  before_media uuid NOT NULL REFERENCES media (id),
  after_media uuid NOT NULL REFERENCES media (id),
  -- Shown only while true. The import writes true (the clinic confirmed consent, 13 Dec 2026); the Owner can turn a pair off in STF-48.
  consent_confirmed boolean NOT NULL DEFAULT false,
  confirmed_by uuid REFERENCES customers (id),
  confirmed_at timestamptz,
  sort integer NOT NULL
);
CREATE TABLE content_flags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity text NOT NULL,          -- clinic | service | package | professional | media
  entity_id text,
  note text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_by uuid REFERENCES customers (id),
  resolved_at timestamptz
);
