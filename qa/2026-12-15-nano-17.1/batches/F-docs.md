# Batch F: decisions and docs

Do these after batches A to E, in one commit: `docs(NANO-17.1): decisions D-QA-72..86, deviations, CHANGES`.

1. **DECISIONS.md:** append the rows of `../DECISIONS-ADD.md` after D-QA-71.
2. **reference/design-v1.4/CHANGES.md, TRT-05 row:** "Book this treatment → BKG-01" becomes "Book this treatment → BKG-12 (D-QA-72)". Change nothing else in `reference/`.
3. **docs/deviations.md:**
   - Row "BKG-12 step 1 methods (F16)": add that with `notsure=1` step 1 names only the deposit (D-QA-74), and that with a payment already made step 1 says what was paid (D-QA-73).
   - Row "HOM-01 guest home (NANO-17)": remove the sentence "The team is in name order (the data has no team order)." (D-QA-75).
   - Row "BKG-12" (every hand-off entry point): add "(D-QA-72)".
   - Add rows for the kept differences:
     - STF-25 Redeem extra fields (D-QA-84);
     - PAY-09 shows refunded deposits; WAL-14 refunded states not used (D-QA-85);
     - Editor Staff home tiles (D-QA-86);
     - ACC-11 "Version {n}" label (D-QA-79);
     - NTF-05 financed message shows the amount charged (D-QA-82).
   - Remove any row a batch A–E fix now makes match the board.
4. **Traceability:** if `REQUIREMENTS_TRACEABILITY.md` or `prompts/requirements-traceability.json` lists WAL-14 c06/c09 as required, mark them "dropped (D-QA-85)". Run `npm run release:audit` afterwards.
5. **Copy review table:** every new customer-facing string from batches A–E has a row.
