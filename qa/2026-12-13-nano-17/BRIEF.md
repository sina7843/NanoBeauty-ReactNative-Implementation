# NANO-17 brief: clinic content, new home, three ways to pay, round 5 part 2

**Base:** `9fb14a1` (NANO-16.1; CI green on `4ed9f59`).
**Rules:**
- Expo SDK 57 stays (D-QA-41).
- Run tests, typecheck and lint for the changed workspaces after every phase (D-QA-42).
- No app, emulator or device runs (D-QA-35): device checks are ours, `OWNER-DEVICE-CHECKS.md`.

**Sources, in order of precedence (D-QA-69):**
1. `PAYMENT-RULES.md`;
2. `CONTENT-IMPORT.md` and `HOME-SPEC.md`;
3. `DECISIONS.md` (D-QA-59 to D-QA-71);
4. the boards in `reference/design-v1.4/boards/` (what changed: `reference/design-v1.4/CHANGES.md`; every state rendered in `renders/`).

Where a spec is silent, the board decides. Where the board is silent, keep what is built.

## Phase 1: clinic content (`CONTENT-IMPORT.md`)

**API and data:**
1. **Migration `0022_content_v2.sql`:** `services.facts`, `services.steps`, `services.book_via`, `media.key`, the `results` and `content_flags` tables.
2. **Contracts:**
   - `facts`, `steps` and `bookVia` on the service DTOs and the STF-03 form;
   - a results DTO;
   - a content-flag DTO.
3. **Import command:** `npm run import:clinic -w apps/api` from `content/clinic-2026-12/`. It is idempotent, has `--dry-run`, needs `--owner` and writes one audit entry. Everything lands live: the clinic confirmed consent and licences (D-QA-64, CONTENT-IMPORT §3 "Consent fields").
4. **Customer-facing rules:**
   - Draft media returns 404 to customers, and a service whose cover is not active has `photo: null` (after the import none is draft; the rule protects pairs the Owner turns off).
   - `GET /v1/results` returns pairs with `consent_confirmed = true` (all 23 after the import).
   - Owner-only `PUT /v1/staff/results/:id/consent` to turn a pair off or on, with an audit entry.
   - A professional without `profile_consent` has no photo or bio in customer DTOs (all 4 have it after the import).
   - A `book_via = 'contact'` service can't be part of a visit: the order endpoint refuses it (400).

**New screens, from the v1.4 boards:**
- **PRC-01 Prices**, `/prices`: every live service and package by category, option rows, "Book a visit".
- **RES-01 Before and after**, `/results`: the 23 pairs; empty state if the Owner turns them all off.
- **The switch shows or hides the photos:** turning a pair on in STF-48 sets both of its media rows to `rights_confirmed = true, status = 'active'`, in the same transaction; turning it off sets them to `draft`. Test: a customer GET of the after photo is 404 while off and 200 while on.
- **STF-48 Results**, `/staff/results`: a consent switch per pair, all on after the import. Only the Owner changes them; the Editor sees the info line.

**Changed screens:**
- **TRT-05:** 2×2 facts grid, "What to expect" steps, and the Before and after row (pairs for that service that are on). A `book_via = 'contact'` service uses the `price=free` state: "Free", Call and Text, no Book button (D-QA-71).
- **STF-03:** "Quick facts" and "What to expect" sections, and "How customers book": In Fresha / Call or text (D-QA-71).
- **STF-32:** the clinic section lists open `content_flags` with "Mark as checked".
- **AreaPicker (BKG-10):** one list with no Women/Men switch when `men` is empty. Respect `maxAreasPerVisit`.

**Concerns:** set `home_rank` 1 to 6 as the import says. This closes R5-HOM-2: the second chip reads "Skin tightening" (the concern `loose-skin` renamed; no category chips, D-QA-65). Delete the `docs/deviations.md` row "HOM-01 concern chips".

**Tests:** `CONTENT-IMPORT.md` §8.

## Phase 2: three ways to pay (`PAYMENT-RULES.md`)

**API and data:**
1. **Migration `0023_prepay_v2.sql`** (PAYMENT-RULES §5 and §6):
   - the new `prepay` keys: `financing.offerFromCAD` takes the 0021 `financingMinCAD` (500), and `financing.fee` lands as `{ enabled: true, percent: 0, fixedCAD: 0 }`;
   - deposit Klarna/Affirm off;
   - `noShowOutcome` → `credit`;
   - booking policy v2.0 (guarded like 0021).
2. **Contracts:**
   - `prepaySchema` gains `payInFull` and `financing` (with `fee`); `financingMinCAD` and STF-32's `financingLine.minCAD` are deprecated;
   - the prepayment gains `plan: 'deposit' | 'full' | 'financed'`; the payment row gains `feeCAD` and `chargedCAD`;
   - update `PREPAY_DEFAULTS`.
3. **API functions:**
   - `orderTotal(basket, method)`: the only place a total is computed, the processing fee included for Klarna and Affirm (D-QA-60, PAYMENT-RULES §2).
   - `exactTotal(basket)`: the total, or null (PAYMENT-RULES §1).
   - one Klarna/Affirm gate for every amount: price ≥ `offerFromCAD` and the provider range on the charged amount, for prepayments, packages and gift cards alike (replaces the deposit-only AND in `payments/stripe.ts`, PAYMENT-RULES §1).
   - `prepayChoices(basket, settings)`: which of deposit, full and financed are offered (financed only from `offerFromCAD`, $500), whether financing is highlighted, and each choice's amount (financed = charged, fee included). PAY-12 draws it, and the order endpoint refuses a choice it doesn't offer (409).
4. **Payment routes:**
   - **Pay in full:** card and wallets through the NANO-16 provider path, for the full total. e-Transfer creates an `NB-XXXX` request for the exact total, `plan: 'full'`.
   - **Pay over time:** Klarna and Affirm through Stripe (redirect, as NANO-16 built for deposits), for the charged amount (price + processing fee). Stripe decides which provider shows for the amount. The app never computes instalments.
5. **`settlePrepayment(instrument, billCents)`** (D-QA-61), for deposits too (STF-25 `kind=deposit` gets the same Bill today field):
   - when the bill is less than what was paid: redeem the bill, then `credit_issue` the difference (NTF-17);
   - when it is the same: redeem it all;
   - when the bill is more: redeem everything, then "Collect $X at the POS";
   - Undo reverses every line, and refuses when part of the credit is spent.
6. **Apply guard:** applying an e-Transfer that is not marked received returns 409 `ETRANSFER_PENDING`.
7. **Refunds:** a financed plan is refunded to its provider. A partial refund of a difference is allowed on request (D-QA-53) and returns only the price difference; a full refund returns the fee too (PAYMENT-RULES §2).

**Mobile screens:**
- **PAY-12 (new):** route `/pay/choose`. Deposit with e-Transfer only goes straight to PAY-10.
- **BKG-01:** the footer line and "Not sure yet? Hold a visit with a $25 deposit" both go to PAY-12.
- **BKG-12:** the new steps, then PAY-12.
- **PAY-01:** `ctx` full, financed (the fee-inclusive total), deposit. In `ctx=package` the total and the pay button follow the selected method (fee only with Klarna or Affirm).
- **PAY-05:** `ctx` full, financed (the charged amount).
- **PAY-09:** `ctx=financed` (new state): the price rows, a "Processing fee" row, "Total paid" = charged, and "$1,000.00 comes off your bill at your visit." The NTF-05 email receipt has the same rows.
- **PAY-10, PAY-11, STF-43, STF-44:** `plan` deposit or full.
- **WAL-14:** `plan` deposit, full or financed.
- **STF-25:** kind `full`, the Bill today field and summary, `paid=pending` with Apply disabled.
- **STF-46:** rebuilt to the board, with "Offer from" ($500), "Show it first from" ($500), "Add the processing fee", "Fee rate" and "Fixed fee" (Owner only; the `fee=off` state hides the two fields).
- **STF-32:** the `financingLine.on` switch is relabelled "Ways to pay on treatments", detail "A line on each treatment: deposit, pay in full, pay over time". Its "From" amount field goes; the line uses `offerFromCAD`.
- **TRT-05:** the pay line is built from settings. The Klarna/Affirm part shows only when the price is at least `offerFromCAD`. Consultation-priced treatments show "Starts with a $20 consultation, taken off a treatment booked the same day" (amount from `settings.consultation.priceCAD`; the clinic's consultation text says the fee comes off a treatment booked the same day).

**Notices:** add NTF-17, and give NTF-05, NTF-13, NTF-14 and NTF-15 their full and financed wording (PAYMENT-RULES §7).

**Copy:** apply the i18n changes in PAYMENT-RULES §5, and add a Copy review row for every new string.

**Tests:**
- every row of PAYMENT-RULES §1, "Small totals" included;
- `orderTotal()` with the sample fee: $1,000.00 → $1,064.15, $550.00 → $585.43; no fee for card, wallets, e-Transfer or credit; no fee row when the fee is off or 0;
- exactness per line: 12D HIFU · Full face is exact although the service price is `from`; Mesotherapy is not; a $0 basket of a free service set back to Fresha skips payment;
- a $25 deposit applied to a $20 bill leaves $5.00 in clinic credit;
- each branch of `settlePrepayment` and its Undo;
- the 409 on a pending e-Transfer;
- 0023 run twice changes nothing;
- an Owner's own STF-46 values survive 0023.

## Phase 3: home and treatment detail (`HOME-SPEC.md`, D-QA-70)

**Homes:**
- **HOM-01 guest home:** sections in the fixed order, each from live data and left out when empty.
- **HOM-02 signed-in home:** the paid card per `plan`. "Last visit" is hidden while a prepayment is unused.
- **STF-01 staff home:**
  - the Today hero and "Needs you", from one endpoint `GET /v1/staff/home`, filtered by role;
  - Missing photos counts live services with no active photo (9 after the import).

**Staff and contracts:**
- **STF-34 Home layout:**
  - the hero sheet;
  - 11 section switches (3 locked on; Results on, locked only if every pair is turned off);
  - Popular treatments ReorderList (8 at most);
  - the rating row quotes "4.9 from 324 reviews on Fresha" (closes R5-DEV-4).
- **`homeLayoutSchema`** and **`homeContentSchema`**: extend them as HOME-SPEC §5 says. The Home stays one call.

**Treatment detail:** **TRT-05** is one scroll (D-QA-70). The board's `view` and `financing` tweaks are gone. The as-built area picker and FAQ open/close stay.

**Tests:** HOME-SPEC §6.

## Phase 4: round 5 part 2 (`qa/2026-10-29/PART-2-SCOPE.md`)

Details and file:line for every item are in `qa/2026-10-29/findings.json` and `QA-REPORT-ROUND5.txt`. Where a v1.4 board replaces a board an item names (TRT-05, ACC-11, STF-34, STF-01, HOM-01/02), use the v1.4 board.

| Item | What to do |
|---|---|
| R5-HOM-2, R5-DEV-4 | Closed in phases 1 and 3. Nothing more |
| R5-ACC-2 | Keep as built; the deviation row is approved (D-QA-67) |
| R5-ENT-1 | Build the fix entry in §5. The clinic phone now comes from the import, so the gate fallback (address + Directions) only shows if the phone is removed. Record it as Copy review; we check it on the device |
| R5-ACC-3 | Build the fix entry for `reminderSender === 'app'`. The `fresha` case waits: the clinic hasn't said who sends reminders (CLIENT-OPEN-ITEMS) |
| R5-ICN-1 | Build the fix entry in §5 |
| R5-PAY-1 | Make "Share or save PDF" share a real PDF (`expo-print` + `expo-sharing`, Expo SDK 57 modules installed with `npx expo install`). The GST half of deviations line 62 waits for the clinic |
| R5-DEV-1 | Apply the owner decision of 28 Oct (R5-D3, `qa/2026-10-29/D-QA-32-KEPT-ROWS.md`) to the 17 rows still tagged "D-QA-32: kept":<br>- **Group B:** built in this phase (§2 below).<br>- **Groups C and D:** approved. Change the tag to "Approved by the owner, 28 Oct 2026 (R5-D3)".<br>- **Group A, data now here:** check each row against the imported content. #15 Imagery: the imported media replaces the bundled photos. #32 WAL-07: the real package list replaces the sample one. Fix the code, then remove or rewrite the row.<br>- **Group A, still waiting:** keep the tag for rows that still wait (store IDs, Fresha API, email vendor, hosting, domain, rebook intervals, terms text).<br>- **Group E (biometrics):** waits for a design, not in NANO-17 |
| R5-BKG-2, R5-BKG-3, R5-VIS-2 | Gated: in-app booking (D-QA-15). Not built |
| Every other §1 item: R5-DEV-2, R5-DS-1/2/3/4/5/7/9, R5-ACC-1/5/6, R5-DEV-5/7/11/12/14/15, R5-NTF-3, R5-STF-3/4/5/6/9/11/12/13/14/15, R5-TRT-2, R5-VIS-1, R5-WAL-1/3/4, R5-WEB-1/2 | Build as the board, with a test where the code allows. Some may already be fixed since October; check each, and report PASS with the evidence |
| §2 Group B rows (16) | Build as the board (D-QA-40), except "HOM-01 concern chips" (closed) and the GST half of "PAY-09" (waits). The line numbers in PART-2-SCOPE are from October and have moved: find each row by board and text. Remove each row from `docs/deviations.md` once its board is matched |
| §4 (tablet audit; STF-32, STF-36, STF-40, STF-42 checked lightly) | Round 6, after NANO-17. R5-DS-1 (the 560 column) is in §1 and is built |

## Phase 5: phone-test data and release checks

**Mock data:** extend `scripts/load-mock-data.mjs`.

Order of `npm run mock:load`:
1. create the staff accounts as today;
2. run the clinic import with Olivia (Owner) as `--owner`;
3. add customers and prepayments, on the imported service ids.

In production, the import runs once with the clinic Owner's own account.

New prepayments:
- Maria Chen: $550.00 paid in full with Apple Pay for 12D HIFU · Full face, visit today at 2:30 pm;
- set the sample processing fee in STF-46 settings: `financing.fee = { enabled: true, percent: 6, fixedCAD: 0.30 }`;
- a new mock customer, Nina Patel (604) 555-0171: a $750.00 Klarna plan for 12D HIFU · Face and neck (charged $798.20, fee $48.20), not booked yet;
- Leila Karimi: her NANO-16 $50 e-Transfer (NB-3P9X) becomes a $550.00 full e-Transfer for 12D HIFU · Full face, still pending;
- Emma Wilson keeps her e-Transfer sent 27 hours ago, now a $25.00 deposit;
- re-point the existing mock items to imported ids. For example, Maria's laser package becomes `pkg_laser_underarms_6`, and her past visits use real services.

**Release checks:**
- `release:audit` passes, with the new IDs traced: PAY-12, PRC-01, RES-01, STF-48, NTF-17.
- Append D-QA-59 to D-QA-71 to `DECISIONS.md`; the tables stay continuous.
- Update `docs/deviations.md`.

**Report:**
- Pass `QA-GATE.md`.
- Write `qa/2026-12-13-nano-17/QA-REPORT-NANO-17.md` with real command output, the green GitHub Actions link, and answers to Q1 to Q3.

## Questions to answer in the report
- **Q1:** Do pay-in-full and financed payments reuse the NANO-16 deposit order and PaymentIntent path, or did they need a new order kind? Which, and why?
- **Q2:** How long does `import:clinic` take on the Docker stack, and how much does the database grow (103 images in `media.bytes`)?
- **Q3:** List anything in `content/clinic-2026-12/seed/` the schema could not hold. Report it; don't drop it silently.
