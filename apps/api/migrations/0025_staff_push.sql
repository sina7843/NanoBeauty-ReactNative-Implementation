-- NANO-17 phase 4 (R5-NTF-3, NTF-11 / NTF-12 "Staff (work) · staff device only"): a phone becomes a staff device when
-- its person opens the staff workspace on it; staff notices go only to those phones. A token that moves to another
-- person starts as a customer phone again.
ALTER TABLE push_devices ADD COLUMN staff boolean NOT NULL DEFAULT false;

-- STF-35 sent "{n} phones … will get it later": phones whose send failed are tried again on later runs for up to
-- 12 hours after the send time (the offer's stale window), then dropped. Delivered phones add to sent_count.
ALTER TABLE push_messages ADD COLUMN retry_tokens text[] NOT NULL DEFAULT '{}';
