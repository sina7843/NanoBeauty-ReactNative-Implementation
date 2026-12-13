# QA gate: NANO-17

Claude Code doesn't report done until every line below is true. The evidence goes in `QA-REPORT-NANO-17.md`.

## A. Tests and CI
- [ ] `npm run check` exits 0 on Node 22 (as CI). Paste the real output.
- [ ] GitHub Actions "CI" is green on the pushed commit (link).
- [ ] `release:audit` passes:
  - PAY-12, PRC-01, RES-01, STF-48 and NTF-17 are traced;
  - the decision tables are continuous through D-QA-71;
  - no secrets.

## B. Clinic content (phase 1)
- [ ] `import:clinic --dry-run`, then the real run on a fresh database: the counts match CONTENT-IMPORT §1 (paste both outputs). A second run changes 0 rows.
- [ ] Live after the import (D-QA-64), each with a test name:
  - the 23 before/after pairs (RES-01, Home Results section, TRT-05 results row);
  - the 11 old-app covers;
  - the 4 team photos and bios, and the group photo.
- [ ] Turning a pair off in STF-48 hides its photos from customers (404), and turning it on shows them again (200).
- [ ] The 4 `book_via = 'contact'` services show "Free" with Call and Text on TRT-05 (`price=free`), have no Book button, can't be added to a visit, and the API refuses a prepay order with one (400). STF-03 can switch a service between "In Fresha" and "Call or text".
- [ ] `clinic.directionsUrl` is the website's Google Business Profile link, and the Home and Support "Directions" buttons open it.
- [ ] Sample services and packages are archived, not deleted. An existing instrument on one still opens.
- [ ] No customer-facing string from the seed contains "[", "Sample" or "Botox". Searching "botox" finds "Anti-wrinkle injections".
- [ ] The Home concern chips read Pigmentation, Skin tightening, Unwanted hair, Fine lines, Acne and scars, Brows and lashes (R5-HOM-2).

## C. Payments (phase 2)
- [ ] Every row of PAYMENT-RULES §1 has a test: deposit only, full, financed (only from $500, then first), not exact, "Not sure yet", total ≤ deposit, Hydrafacial $175 (no Pay over time), a $0 basket of a free service set back to Fresha (no payment step), and exactness per line (12D HIFU · Full face is exact).
- [ ] `orderTotal()` fee tests (PAYMENT-RULES §2): 6% + $0.30 gives $1,000.00 → $1,064.15 and $550.00 → $585.43; card, wallet, e-Transfer and credit never carry a fee; 0% + $0 or the switch off adds nothing and shows no fee row; the receipt (PAY-09 `ctx=financed`, NTF-05 email) has a "Processing fee" row that adds up; the instrument amount, Wallet and Bill today use the price, not the charged amount.
- [ ] A partial refund of a financed payment returns only the price difference; a full refund returns everything, fee included, and the refund dialog and notice show that amount.
- [ ] Klarna and Affirm are offered nowhere below $500: a $330 package and a $150 gift card list card and wallets only; the $1,299 SQT package lists both at $1,382.24 (sample fee).
- [ ] `settlePrepayment` has tests for:
  - less, with the difference to credit and NTF-17;
  - same;
  - more, with "Collect $X at the POS";
  - Undo reversing both lines;
  - Undo refused once the credit is partly spent;
  - a $25 deposit on a $20 bill: $5.00 to clinic credit.
- [ ] 409 when applying a pending e-Transfer. 409 when ordering a choice PAY-12 doesn't offer.
- [ ] Migration 0023:
  - running it twice changes nothing;
  - an Owner's own STF-46 values survive;
  - `offerFromCAD` takes the 0021 `financingMinCAD` (500), and the fee lands as `{ enabled: true, percent: 0, fixedCAD: 0 }`;
  - the policy guard leaves non-0021 text alone.
- [ ] A grep for `cancellation fee`, `no-show fee` and `keep the deposit` over `apps/` finds nothing customer-facing.

## D. Home and treatment detail (phase 3)
- [ ] The tests in HOME-SPEC §6 pass.
- [ ] `GET /v1/staff/home` has a test per role (Owner, Front desk, Editor).
- [ ] TRT-05 with the 12D HIFU seed shows facts, 11 areas (4 + "See all"), 4 steps, 5 FAQs and the Results row (3 HIFU pairs).

## E. Round 5 part 2 (phase 4)
- [ ] Every row of the BRIEF phase 4 table has a status, with evidence: PASS (test name or note), BUILT, GATED or WAITS (reason).
- [ ] `docs/deviations.md` follows R5-D3: no row still says "D-QA-32: kept" unless it waits for named data, and the reason is in the row.

## F. Boards
- [ ] Every state in `reference/design-v1.4/CHANGES.md` is PASS, or a DEVIATION with a named platform limit.

## G. Regression
- [ ] With `prepay.enabled=false`, booking is exactly as before (BKG-01 → BKG-12 → BKG-08, today's copy).
- [ ] Package and gift card purchases (PAY-01 `ctx=package` → PAY-02 → PAY-05) still work and are labelled correctly.
- [ ] NANO-16 deposit flows still pass their tests: e-Transfer deposit, credit deposit, apply, undo, refund.
- [ ] An app build from before NANO-17 still parses the new bootstrap: `payInFull` and `financing` are optional with defaults, and `financingMinCAD` is still sent for one release.
