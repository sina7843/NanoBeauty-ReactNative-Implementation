-- NANO-13 (owner answer Q-5-2, D-QA-29): a redemption line names the treatment and who performed it, so WAL-02/03
-- rows read "Laser Hair Removal · 28 Aug" and "28 Aug with Anna". Nullable: older lines and lines without a visit keep none.
ALTER TABLE ledger_entries ADD COLUMN treatment text, ADD COLUMN professional text;
