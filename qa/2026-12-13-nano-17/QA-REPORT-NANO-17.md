# QA report: NANO-17 (clinic content, new home, three ways to pay, round 5 part 2)

Date: 2026-12-14. Base: `9fb14a1` (NANO-16.1). Commits: `2f37051` (phase 1, clinic content import), `08a16a7` (phase 2, three ways to pay), `ab62378` (phase 3, homes and treatment detail), `41c8370` (phase 4, round 5 part 2), plus this report's commit (phase 5: phone-test data, release checks, report).
No app, emulator or device runs (D-QA-35): device behaviour is in `OWNER-DEVICE-CHECKS.md`. Test names below are vitest (`apps/api/src/…`) or jest (`apps/mobile/src/…`) titles.

## Phase 5 changes
- **Mock data** (`scripts/load-mock-data.mjs`, `npm run mock:load`), in the BRIEF order: staff accounts → the clinic import with Olivia (Owner, 778-555-0111) as `--owner` → customers and prepayments on imported ids.
  - Maria Chen: $550.00 paid in full with Apple Pay for 12D HIFU · Full face (receipt R-10517); her Fresha visit NB-20418 is 12D HIFU · Full face **today at 2:30 pm** in the clinic (`SAMPLE_FRESHA` in `apps/api/src/integrations.ts` now reads `today 14:30` against the adapter clock; BC permanent UTC-7). Her laser package is `pkg_laser_underarms_6`; her visits use the imported names ("Laser hair removal"), and the NANO-16 $50 card deposit is gone.
  - Nina Patel (604) 555-0171 (new): $750.00 Klarna plan for 12D HIFU · Face and neck, charged $798.20, fee $48.20, not booked.
  - Leila Karimi: NB-3P9X is now a $550.00 pay-in-full e-Transfer for 12D HIFU · Full face, sent 3 h ago, pending.
  - Emma Wilson: NB-9D2M, a $25.00 deposit e-Transfer sent 27 h ago.
  - Global payment switches (STF-32): card, Apple Pay, Google Pay, Klarna and Affirm on, local/dev only. They are off by default (D-QA-57), and the owner's phone checks 6, 10, 22 and 24 pay with Apple Pay and Klarna on the dev provider.
  - Settings: the clinic's 0021/0023 prepay values switched on, plus the sample fee `financing.fee = { enabled: true, percent: 6, fixedCAD: 0.30 }`, the sample e-Transfer address, and **e-Transfer expiry 2 days** (local/dev only). Reason: with the clinic's 1 day, the API's one-minute expiry job cancels Emma's 27-hour transfer as soon as the script finishes, and the BRIEF and the STF-43 board keep it waiting as "Over 1 day".
  - Paid prepayments at a fixed past time use the existing dev-only route `/v1/dev/sample-deposit`. It now takes `items` + `plan` + `method` (card / apple_pay / klarna / affirm) and writes what the paid flow writes. The value is `exactTotal`, the attempt amount is `orderTotal()`'s charge, and Apple Pay and Klarna have no card brand. No new way to fake a payment: the route exists only with DEV_OTP_SINK (refused outside APP_ENV=development, `security.test.ts`). Test: `wallet/payWays.test.ts` "mock:load phone-test prepayments (dev-only route): Maria $550.00 in full with Apple Pay; Nina $750.00 with Klarna, charged $798.20 (fee $48.20)".
- **Loose end (a), NTF-13:** the code's NTF-IDs map to the right templates. Phase 2 listed NTF-09 (`NTF-09.deposit_applied`, "Payment applied") as an extra. NTF-13 (`NTF-13.etransfer_received`) and NTF-14 never said "deposit": they name the e-Transfer and its amount, and the full plan's amount is its value. So NTF-13 needed no new words. This is now proven by the test `notifications/templates.test.ts` "NTF-13 / NTF-14 for a full e-Transfer (PAYMENT-RULES §7)…" and stated in the deviations row, now "NTF-05 / NTF-09 / NTF-13 / NTF-14 / NTF-15 / NTF-17".
- **Loose end (b), STF-03 "$50":** the summary already came from settings (`svc.depositRule` with `money(prepay.amountCAD)`, `app/staff/services/[id]/index.tsx:261`). The "$50" came from the jest fixture (`amountCAD: 50`) and from the NANO-16 mock loader (`amountCAD: 50`). The fixture is now $25 and the test reads "Uses the clinic rule: $25 deposit" (`navigation/r5staffEditor.test.tsx`), and the mock no longer overrides the clinic's $25. A grep of non-test source in `apps/api/src` and `apps/mobile/src` for `$50` finds no customer or staff copy, only code comments (board quotes such as "From $50 per area" and the Klarna/Affirm range). In `apps/api/migrations` the only hits are the old policy and support texts that 0004 seeded and that 0021/0023 match on and replace.
- **Docs:** D-QA-59 to D-QA-71 appended to `DECISIONS.md`. `REQUIREMENTS_TRACEABILITY.md` has NANO-17 rows (CONTENT-IMPORT, PRC-01, RES-01/STF-48, PAY-12, NTF-17, homes). `docs/deviations.md` final pass (§E below).

## A. Tests and CI

| Line | Status | Evidence |
|---|---|---|
| `npm run check` exits 0 on Node 22 (as CI) | PASS on Node 24 (Windows, full check); API suite PASS on Node 22 (Docker, real Postgres); the full Node 22 check is the CI run | Output below; CI: see "GitHub Actions" |
| GitHub Actions "CI" green on the pushed commit | PASS | https://github.com/sina7843/NanoBeauty-ReactNative-Implementation/actions/runs/49222746902 (commit eae857d, all steps success: typecheck, lint, API PGlite + mobile tests, API on real Postgres, Expo config, expo-doctor, JS bundle Android+iOS, API build, release audit) |
| `release:audit`: PAY-12, PRC-01, RES-01, STF-48, NTF-17 traced; tables continuous through D-QA-71; no secrets | PASS | PAY-12 `/pay/choose`, PRC-01 `/prices`, RES-01 `/results`, STF-48 `/staff/results` are in `apps/mobile/src/navigation/routes.prepay.json` and built ("Routes: 118, 0 missing"). NTF-17 and the others have rows in `REQUIREMENTS_TRACEABILITY.md`. Output below |

### `npm run check` (real output, tails)
Windows, Node 24, on the final tree, `npm run check` exit code 0. Every step's summary line:
```
> npm run typecheck && npm run lint && npm run test && npm run config:check -w @nano/mobile && npm run release:audit
> @nano/api typecheck / @nano/mobile typecheck / @nano/contracts typecheck / @nano/design-tokens typecheck: tsc --noEmit (no errors)
> @nano/api lint: eslint . / @nano/mobile lint: expo lint (no problems)
> @nano/api test: vitest run
 Test Files  25 passed (25)
      Tests  380 passed (380)
   Duration  458.81s
> @nano/mobile test: jest --ci --maxWorkers=2
Test Suites: 59 passed, 59 total
Tests:       678 passed, 678 total
> @nano/design-tokens test
Design tokens match the handover export.
> @nano/mobile config:check
ok development: Nano Beauty Dev (com.nanobeauty.app.dev)
ok staging: Nano Beauty Staging (com.nanobeauty.app.staging)
ok production: Nano Beauty (com.nanobeauty.app)
ok eas development / qa / testflight / production
ok staging / production: refuses to build without EXPO_PUBLIC_API_URL; refuses a plain-http API URL
ok production: permissions, backup, privacy manifest, push mode, usage strings
ok brand fonts: six files, fonts.ts require map, expo-font plugin
> release:audit
Generated by `node scripts/audit-coverage.mjs`. Requirements: 164 IDs, 164 traced. Routes: 118, 0 missing.
No secrets found in 2035 tracked files.
Decision tables are continuous.
No winter Vancouver wall times in tests.
```
(The jest log also has the usual expected `console.error` lines from the error-state tests; no test failed.) The `mock:load` change (the global payment switches step) came after this run. It is a script outside every workspace, so no check covers it, and it was run twice afterwards (below).

### API tests against real Postgres 17 (as the CI step)
`postgres:17-alpine` in Docker (throwaway container), `TEST_DATABASE_URL=postgres://nano:…@127.0.0.1:55499/nano_test npm test -w @nano/api`, Node 24:
```
 Test Files  25 passed (25)
      Tests  380 passed (380)
   Duration  165.50s
```
On PGlite (no `TEST_DATABASE_URL`), the same tree: `Test Files 25 passed (25)`, `Tests 380 passed (380)`.

The same API suite on **Node 22** in a clean `node:22-bookworm-slim` container (`npm ci --workspace @nano/api --include-workspace-root`), against the same Postgres 17. The sources were copied in without `node_modules`:
```
npm-ci-exit=0
v22.24.0
2026e
 Test Files  25 passed (25)
      Tests  380 passed (380)
   Duration  275.66s
```
(`2026e` is `process.versions.tz`: BC on permanent UTC-7, as on CI.) The mobile jest suite ran on Node 24 only, inside `npm run check`; on Node 22 it runs in CI.

### `npm run release:audit`
```
Generated by `node scripts/audit-coverage.mjs`. Requirements: 164 IDs, 164 traced. Routes: 118, 0 missing.
No secrets found in 2035 tracked files.
Decision tables are continuous.
No winter Vancouver wall times in tests.
```

### `npm run mock:load` (throwaway Postgres 17 + the API on the host with the compose dev flags)
First run on a fresh database (the import part is under B):
```
Staff roles
  Olivia: Owner
  Ethan: Editor
  Farah: Front desk
Clinic import (--owner Olivia, 7785550111)
277 rows changed. Consent and licences confirmed by the clinic, 13 Dec 2026.
Maria's Fresha visits
  NB-20418 12D HIFU · Full face 2026-12-13T21:30:00.000Z confirmed
  NB-20533 Laser hair removal 2026-11-13T18:00:00.000Z pending
  NB-19877 Laser hair removal · Underarms 2026-08-28T18:00:00.000Z completed
Clinic credit
  $40 added
Laser package
  Laser · Underarms · 6 sessions bought, 3 used at the desk
Gift card from Leila
  $95 claimed by Maria (code NB95-GFTC-ARD5)
Scheduled gift Maria sent to Sara
  $50 to Sara, sends 2026-12-19T17:00:00.000Z
Payment methods (STF-32)
  card, Apple Pay, Google Pay, Klarna and Affirm on (dev provider, local only)
Pay before booking settings
  on: $25 deposit, pay in full, pay over time from $500 with the sample fee 6% + $0.30; e-Transfer payments@nanobeauty.ca (sample), gate none, expiry 2 days
Maria's payment in full
  $550.00 for 12D HIFU · Full face, Apple Pay, paid Thu 10 Dec 2:14 pm (receipt #R-10517); visit today 2:30 pm
Nina's Klarna plan
  $750.00 for 12D HIFU · Face and neck, Klarna, charged $798.20 (fee $48.20), paid Fri 11 Dec 11:05 am; not booked
Leila's e-Transfer NB-3P9X
  $550.00 in full for 12D HIFU · Full face ($550), sent 3 h ago, waiting for the clinic
Emma's e-Transfer NB-9D2M
  $25.00 deposit for 12D HIFU ($25), sent 27 h ago, waiting for the clinic
  Maria: full $550 12D HIFU · Full face · Apple Pay · unused
  Nina: financed $750 12D HIFU · Face and neck · Klarna · charged $798.2 (fee $48.2) · unused
```
(21:30Z on 13 Dec is 2:30 pm in Vancouver; the run was on the evening of 13 Dec in Vancouver.) A second run printed "Nothing to change: the database already has this content." for the import and "already there" for every step, and moved the e-Transfer sent times to 3 h / 27 h ago again. The resulting `GET /v1/staff/home` (Owner):
```
kpis [{"key":"visitsToday","value":1},{"key":"etransfersPending","value":2},{"key":"paidAheadCAD","value":550}]
needs {"key":"etransfers","count":2,…,"overdueName":"Emma Wilson"}
needs {"key":"applyAtCheckout","count":1,…,"first":{…,"name":"Maria Chen","amountCAD":550,"plan":"full","visitAt":"2026-12-13T21:30:00.000Z"}}
needs {"key":"paidNotBooked","count":1,"since":"2026-12-11T18:05:00.000Z",…,"remindDays":1}
needs {"key":"missingPhotos","count":9}
needs {"key":"clinicDetails","count":2}
```
STF-43 pending: NB-9D2M Emma Wilson $25 `deposit`, overdue; NB-3P9X Leila Karimi $550 `full`, "12D HIFU · Full face".
On the final script (fresh database, then a second run), PAY-12 for a new customer (owner checks 6 and 7) and Nina's receipt (check 19):
```
PAY-12 12D HIFU · Full face [["financed",585.43,true,"klarna/affirm"],["full",550,false,"apple_pay/google_pay/card/etransfer"],["deposit",25,false,"etransfer"]]
PAY-12 Hydrafacial [["deposit",25,false,"etransfer"],["full",175,false,"apple_pay/google_pay/card/etransfer"]]
Nina receipt {"lines":[{"label":"12D HIFU · Face and neck","amountCents":75000},{"label":"Processing fee","amountCents":4820,"kind":"fee"}],"totalCents":79820,"valueCents":75000,"feeCents":4820,"methodLabel":"Klarna","plan":"financed","reference":"R-10523"}
```

## B. Clinic content (phase 1)

| Line | Status | Evidence |
|---|---|---|
| `import:clinic --dry-run`, then the real run on a fresh database: counts match CONTENT-IMPORT §1; a second run changes 0 rows | PASS | Real Postgres output below. Inserted + updated: categories 10, concerns 13, professionals 4, media 103, services 53 (+1 sample archived), packages 6 (+2 archived), results 23, support articles 8 (+1 archived), content blocks 4. Test `content/clinicImport.test.ts` "import into a fresh database: the counts match §1; --dry-run writes nothing; a second run changes 0 rows; one audit entry" |
| Live after the import: the 23 pairs (RES-01, Home Results, TRT-05 row), the 11 old-app covers, the 4 team photos and bios and the group photo | PASS | `content/clinicImport.test.ts` "live after the import (D-QA-64): all 23 pairs, all 103 images, the 11 old-app covers, the 4 team profiles and the group photo"; `content/home.test.ts` "with the seed: every section in order… team photos, Find us and the Results tile"; `navigation/clinicContent.test.tsx` "12D HIFU shows the 2×2 facts grid, the 4 "What to expect" steps and the Before and after row"; `navigation/home.test.tsx` "with the seed, the Results tile, the Results section and the team photos show…" |
| STF-48 off → photos 404, on → 200 | PASS | `content/clinicImport.test.ts` "STF-48: turning a pair off hides it from RES-01 and TRT-05 and its two photos 404 to customers; on again returns 200 (Owner only, audited)" |
| The 4 `book_via = 'contact'` services: Free with Call and Text, no Book, not in a visit, prepay order 400; STF-03 can switch | PASS | `content/clinicImport.test.ts` "the 4 book_via = contact services: Free, never in a visit; the API refuses a prepay order (400) and a hand-off that contains one (400)" and "STF-03 switches a service between "In Fresha" and "Call or text""; `navigation/clinicContent.test.tsx` "price=free (book_via contact)…" and "Call-or-text services never enter a visit (D-QA-71)" |
| `clinic.directionsUrl` is the GBP link; Home and Support Directions open it | PASS | `navigation/home.test.tsx` "Directions open clinic.directionsUrl (QA-GATE B)": "Home "Find us" Directions and Call", "Support (SUP-01) Directions" |
| Sample services and packages archived, not deleted; an instrument on one still opens | PASS | `content/clinicImport.test.ts` "sample services and packages are archived, not deleted; an instrument on a sample package still opens in Wallet" |
| No customer string from the seed contains "[", "Sample" or "Botox"; "botox" finds "Anti-wrinkle injections" | PASS | `content/clinicImport.test.ts` "seed copy (CONTENT-IMPORT §4, D-QA-66)": "no customer-facing string from the seed contains "["…" |
| Home concern chips (R5-HOM-2) | PASS | `navigation/home.test.tsx` "the concern chips read Pigmentation, Skin tightening, Unwanted hair, Fine lines, Acne and scars, Brows and lashes (R5-HOM-2)" |

Dry run, then the real run, then a second run, on `postgres:17-alpine` (`npm run import:clinic -w apps/api -- --dir ../../content/clinic-2026-12 --owner 7785550111`, Owner inserted first):
```
Clinic content import 2026-12 (dry run: nothing written)
table              inserted  updated  archived
categories                5        5         0
concerns                  6        7         0
professionals             1        3         0
media                   103        0         0
services                 46        7         1
packages                  4        2         2
results                  23        0         0
support_articles          6        2         1
content_blocks            1        3         0
app_settings              0        1         0
content_flags            48        0         0
277 rows would change. Consent and licences confirmed by the clinic, 13 Dec 2026.
Not stored:
- category beauty: photo media:svc-lash-lift is not in media.json (left empty)
- clinic hours: "Sun: Hours vary" (clinicHours has no per-day note; the day is shown closed)
Took 0.4 s. Image bytes read: 5.01 MB; media table 0.02 → 5.38 MB.

Clinic content import 2026-12
(the same table)
277 rows changed. Consent and licences confirmed by the clinic, 13 Dec 2026.
Took 0.4 s. Image bytes read: 5.01 MB; media table 5.38 → 10.66 MB.

Clinic content import 2026-12
categories                0        0         0
… (every table 0 0 0)
Nothing to change: the database already has this content.
Took 0.3 s. Image bytes read: 5.01 MB; media table 10.66 → 10.66 MB.
```
The dry run's rolled-back rows leave dead space in `media` until vacuum. That is why the media table reads 5.38 MB after the dry run and 10.66 MB after the real run. `VACUUM FULL media` brings it back to 5.39 MB. The clean numbers are in Q2.

## C. Payments (phase 2)

| Line | Status | Evidence |
|---|---|---|
| Every row of PAYMENT-RULES §1 has a test | PASS | `wallet/payWays.test.ts` "prepayChoices(): every row of PAYMENT-RULES §1 (PAY-12)": "$1,000.00 exact basket: Pay over time first and highlighted at $1,064.15…", "financed only from $500, then first…", "not exact…: the deposit only, reason notexact", ""Not sure yet"…: the deposit only, reason notsure", "an exact total at or below the deposit…: Pay in full only", "Hydrafacial $175: the deposit and Pay in full only, no Pay over time", "a $0 basket of a free service the Owner set back to Fresha: no payment step"; "exactness per basket line": "12D HIFU · Full face is exact ($550) although the service price is "from $150"; Mesotherapy and Permanent eyeliner are not". Mobile: `navigation/payV2.test.tsx` "NANO-17 PAY-12…" (big, small, not exact, Not sure yet, ≤ deposit, skipPayment) |
| `orderTotal()` fee tests, receipt rows, value = price | PASS | `wallet/payWays.test.ts` "6% + $0.30 with Klarna or Affirm: $1,000.00 → $1,064.15, $550.00 → $585.43, $750.00 → $798.20, $1,299.00 → $1,382.24…", "card, Apple Pay, Google Pay, e-Transfer and clinic credit never carry a fee", "the fee switched off, or 0% + $0…: charged = price, no fee", "pay over time with Klarna: $1,064.15 (fee included) goes to the provider; the receipt has a Processing fee row that adds up; the value stays $1,000.00" (NTF-05 email rows asserted there); `navigation/payV2.test.tsx` "PAY-09 ctx=financed: price row + "Processing fee" row…" and "PAY-09: no fee row when the fee is 0 or absent" |
| Partial refund of a financed payment = price difference; full refund = everything, dialog and notice say so | PASS | `wallet/payWays.test.ts` "a full refund returns everything charged, the fee included ($1,064.15), and the result and notice say that amount", "a partial refund of the difference returns only the price difference…"; `navigation/payV2.test.tsx` "WAL-14 plan=financed refunded: … "Refunded to Klarna · $1,382.24"" |
| Klarna/Affirm nowhere below $500: $330 package and $150 gift card card + wallets only; $1,299 SQT both at $1,382.24 | PASS | `wallet/payWays.test.ts` "a $330 package and a $150 gift card list card and wallets only; the $1,299 SQT package lists both at $1,382.24 and charges that"; `navigation/payV2.test.tsx` "ctx=package $1,299…", "ctx=package $330 (below $500)…" |
| `settlePrepayment` tests (less + NTF-17, same, more, undo, undo refused, $25 on $20 → $5) | PASS | `wallet/payWays.test.ts` "settlePrepayment(): Bill today at STF-25": "bill less than paid… NTF-17…", "bill the same as paid…", "bill more than paid: everything applied, STF-25 "Collect $200.00 at the POS"…", "Undo within 10 minutes reverses every line, the clinic credit included", "Undo is refused once part of that credit is spent…", "a $25 deposit on a $20 bill…: $5.00 to clinic credit" |
| 409 applying a pending e-Transfer; 409 ordering a choice PAY-12 doesn't offer | PASS | `wallet/payWays.test.ts` "409 ETRANSFER_PENDING while sent but not received…", "409 CHOICE_NOT_OFFERED for a choice PAY-12 does not offer…"; mobile `navigation/staffPrepay.test.tsx` "paid=pending: the warning, "Open e-Transfers" (→ STF-43) and Apply disabled; nothing is sent" |
| Migration 0023: twice = no change; Owner values survive; offerFromCAD 500 and fee 0% + $0; policy guard | PASS | `prepay.test.ts` "migration 0023_prepay_v2": "fresh database: offerFromCAD takes the 0021 financingMinCAD (500), the fee lands as 0% + $0…", "0023 run twice changes nothing…", "an Owner's own STF-46 values survive…", "the policy guard replaces only the 0021 clinic text or the 0004 sample…" |
| No customer-facing `cancellation fee` / `no-show fee` / `keep the deposit` in `apps/` | PASS | `wallet/payWays.test.ts` "no cancellation or no-show fee copy (PAYMENT-RULES §5, D-QA-62, QA-GATE C)" (greps `apps/`) |

## D. Home and treatment detail (phase 3)

| Line | Status | Evidence |
|---|---|---|
| HOME-SPEC §6 tests pass | PASS | `content/home.test.ts` (HOME-SPEC §5 contracts, HOM-01 from the seed, STF-34, STF-01) and `navigation/home.test.tsx` (HOM-01 order, chips, Results/consent, sections off, Directions, TRT-05); all green in the runs above |
| `GET /v1/staff/home` per role | PASS | `content/home.test.ts` "Owner: Today KPIs and every Needs-you row, Missing photos · 9 and Clinic details · 2", "Front desk: the payment rows and KPIs…", "Editor: Drafts waiting, Need a photo and Live treatments; only Missing photos · 9 in Needs you" |
| TRT-05 with the 12D HIFU seed: facts, 11 areas (4 + See all), 4 steps, 5 FAQs, Results row (3 HIFU pairs) | PASS | `navigation/home.test.tsx` "TRT-05 one scroll with the 12D HIFU seed (D-QA-70, QA-GATE D)": "facts, 11 areas (4 + "See all 11 areas"…" |

## E. Round 5 part 2 (phase 4)

| Line | Status | Evidence |
|---|---|---|
| Every BRIEF phase 4 row has a status with evidence | PASS | `qa/2026-12-13-nano-17/PHASE-4-STATUS.md` (one row per item, test names and file:line). Counts: 66 rows; PASS 5, BUILT 54, GATED 3 (R5-BKG-2, R5-BKG-3, R5-VIS-2: in-app booking, D-QA-15), WAITS 4 (R5-ACC-3 `fresha`: who sends reminders; R5-PAY-1 GST half and PAY-09 GST half: GST on receipts; §4 tablet audit: round 6) |
| `docs/deviations.md` follows R5-D3 | PASS | No row says "D-QA-32: kept" (grep: 0). Rows that wait name their data (store IDs, Fresha read-back, email vendor E3, hosting, link domain, rebook interval, terms text, check-in status, GST, Form 1B Autodeposit, who sends reminders). Phase 5 pass: the "Imagery" row is removed (live content and `mock:load` data use only library photos, test "Group A #15 Imagery"). "SUP-03 no-phone fallback" no longer waits (the import set the phone). "VIS-02 late banner" lost its "keep deposit" variant (D-QA-62). "BKG-12 step 1 methods (F16)" was rewritten for the v1.4 "Choose how to pay". The NTF row now covers NTF-13. Every new NANO-17 customer string has a Copy review row (rows "PRC-01 …" to "ACC-03 / ENT-04 / SUP-03 / PAY-09 customer copy"). Phase 5 adds no customer string |

## F. Boards (`reference/design-v1.4/CHANGES.md`)
Checked against code and jest/vitest tests, not on a device (D-QA-35). "PASS" means the state's content, order and rules are asserted in a test. Layout and visual fidelity on a phone are the owner's device checks.

| Board | State(s) | Status | Evidence / named limit |
|---|---|---|---|
| HOM-01 (`Main`) | ready, sections in order, `consent` on/off, `offers`, rating, pay-over-time "from $500" | PASS | `navigation/home.test.tsx` HOM-01 tests; `content/home.test.ts` "How booking works step 2 is built from the prepay settings…" |
| HOM-01 | `state=loading/offline` | PASS (as built) | Existing skeleton and offline states (`home/GuestHome.tsx`); not re-asserted in NANO-17 tests |
| PAY-12 | `cart` big / small / notexact / none, `pick`, Continue → PAY-10 / PAY-01 | PASS | `navigation/payV2.test.tsx` "NANO-17 PAY-12…" (8 tests) |
| PRC-01 | tabs, option rows, "Free · Call or text", Book a visit | PASS | `navigation/clinicContent.test.tsx` "PRC-01 Prices" |
| RES-01 | pairs, captions, `state=empty` | PASS | `navigation/clinicContent.test.tsx` "RES-01 Before and after" (2 tests) |
| ACC-11 | policy v2.0, 6 sections, no fees | PASS | `prepay.test.ts` "fresh database: … policy v2.0 published"; served by `/v1/policies/booking` |
| STF-48 | Owner switches; Editor info line | PASS | `content/clinicImport.test.ts` STF-48 test; `apps/mobile/src/app/staff/results.tsx` (Editor line), Copy review row "STF-48 Results (NANO-17)" |
| HOM-02 | paid card per plan, pending e-Transfer, Last visit hidden while unused | PASS / DEVIATION | `navigation/prepay.test.tsx` "HOM-02 paid card…" (deposit / full / financed). DEVIATION "HOM-02 / BKG-09 unbooked": the card ends per device, because Fresha has no API (E2, D-QA-44) |
| STF-01 | Today hero, KPIs by role, Needs you rows, `queue=done` | PASS | `navigation/staffPrepay.test.tsx` "STF-01 Today hero and Needs you"; `content/home.test.ts` per role |
| STF-34 | hero sheet, 11 switches (3 locked), Results lock, ReorderList, rating 4.9 · 324 | PASS | `navigation/staffOps.test.tsx` "STF-34 v1.4…", "the Results tile locks…", "Popular treatments is a ReorderList…", "STF-34 hero sheet…" |
| TRT-05 | one scroll, facts, areas (4 + See all 11), steps, Results row, FAQ, `price=free`, ways-to-pay line | PASS | `navigation/home.test.tsx` TRT-05; `navigation/clinicContent.test.tsx` TRT-05; `navigation/payV2.test.tsx` "NANO-17 TRT-05 ways-to-pay line" |
| BKG-01 | footer → PAY-12, "Not sure yet? … $25 deposit", no Sample prices badge | PASS | `navigation/payV2.test.tsx` "BKG-01 "Not sure yet? Hold a visit with a {deposit} deposit" → BKG-12 → PAY-12…" (the amount is from settings; the fixture is $50); `navigation/booking.test.tsx` "…there is no Sample prices badge (NANO-17)" |
| BKG-12 | "1. Choose how to pay", "3. We settle it at your visit" → PAY-12 | PASS / DEVIATION | `navigation/payV2.test.tsx` BKG-01 → BKG-12 → PAY-12. DEVIATION "BKG-12 step 1 methods (F16)": before PAY-12 there is no order, so provider and device support aren't known (data limit) |
| PAY-01 | `ctx` full / financed / deposit / package | PASS / DEVIATION | `navigation/payV2.test.tsx` "ctx=financed…", "ctx=full…", "ctx=package…". DEVIATION "WalletPayButton (PAY-01)" and "PAY-01 / PAY-02 with Stripe": platform limit, the native Apple Pay / Google Pay sheets replace the drawn buttons |
| PAY-05 | `ctx` full / financed / deposit | PASS | `navigation/payV2.test.tsx` "PAY-05 ctx=full…", "PAY-05 ctx=financed…" |
| PAY-09 | `ctx=financed` rows, address #132, $25 deposit by e-Transfer | PASS / DEVIATION | `navigation/payV2.test.tsx` PAY-09 tests. DEVIATION "PAY-09": GST waits for the clinic's accountant (named data, CLIENT-OPEN-ITEMS), and the Android print renderer can't embed the app fonts (platform limit) |
| PAY-10 | `plan` deposit / full, expiry line, "Choose another way to pay" → PAY-12 | PASS / DEVIATION | `navigation/payV2.test.tsx` "PAY-10 plan=full…". DEVIATION "PAY-10 `autodeposit` off": waits for Form 1B |
| PAY-11 | `gate`, `plan`, 1-day expiry, wording | PASS | `navigation/prepay.test.tsx` PAY-11 tests; Copy review row "PAY-10 / PAY-11 / WAL-14 (NANO-17)" |
| STF-25 | `kind=full` bill less / same / more, done text, `paid=pending`, deposit Bill today | PASS | `navigation/staffPrepay.test.tsx` "NANO-17 STF-25 Bill today (D-QA-61), kind=full" and "paid=pending…"; API `wallet/payWays.test.ts` settlePrepayment |
| STF-43 | Leila "Paid in full" $550 row, copy | PASS / DEVIATION | `navigation/staffPrepay.test.tsx` "STF-43: a full e-Transfer row reads "NB-3P9X · Paid in full · 3 h ago"…". DEVIATION "STF-43 not received": who marked it isn't stored (data limit). DEVIATION "STF-43 fixtures": NB-9D2L can't exist (code alphabet). The board's Emma waits 27 h under a 1-day expiry; the rules win (D-QA-69), so mock data uses 2 days |
| STF-44 | `plan` deposit / full, amount, short-amount warning | PASS | `navigation/staffPrepay.test.tsx` STF-44 tests; API `wallet/payWays.test.ts` "pay in full by e-Transfer…" (short then full confirm) |
| STF-46 | rebuilt, `fee` on/off, fee fields Owner only | PASS | `navigation/staffPrepay.test.tsx` "STF-46: the fee switch off hides Fee rate and Fixed fee…", "a refused fee rate… is marked on its field"; API "STF-46 save…" |
| STF-32 | "Ways to pay on treatments" | PASS | `navigation/staffPrepay.test.tsx` "STF-32: the rules screen reads "Ways to pay on treatments"…" |
| WAL-14 | `plan` deposit / full / financed, pending | PASS | `navigation/payV2.test.tsx` "WAL-14 plan=full…", "WAL-14 plan=financed refunded…", "WAL-14 pending e-Transfer (plan=full)…"; `navigation/prepay.test.tsx` "NANO-16 WAL-14 Booking deposit" |
| NTF-14 | trigger "or 1 day passes", expiry wording | PASS | `wallet/payWays.test.ts` "NTF-14 from the expiry job says "We haven’t matched your e-Transfer yet"…"; `notifications/templates.test.ts` NTF-14 |
| BKG-08, BKG-09, NTF-05, NTF-13, NTF-15, NTF-16, STF-27, WAL-01, WAL-06 | amounts only, $50 → $25; "From $30 per area" | PASS | The amounts come from `prepay.amountCAD` (clinic $25, 0021) and the imported prices (laser "per area" from $30), never from copy. Some older jest fixtures still use $50 as their setting value, and that amount comes from settings, not from copy |
| PAY-06, PAY-07 | unchanged | PASS | Unchanged since v1.3.1 (NANO-16.1 report) |

## G. Regression

| Line | Status | Evidence |
|---|---|---|
| `prepay.enabled=false`: BKG-01 → BKG-12 → BKG-08 as before | PASS | `navigation/payV2.test.tsx` "prepay off: BKG-01 → BKG-12 → BKG-08 exactly as before (today’s copy, no prepay call, no PAY-12) (QA-GATE G)"; `navigation/prepay.test.tsx` "prepay off: today’s copy and route, and no prepay call at all" |
| Package and gift card purchases still work and are labelled | PASS | `wallet/payWays.test.ts` "package purchase still works and is labelled (PAY-01 ctx=package → PAY-02 → PAY-05)…"; mobile `navigation/wallet.test.tsx` flows; `mock:load` bought the package and both gifts through the real API |
| NANO-16 deposit flows (e-Transfer deposit, credit deposit, apply, undo, refund) | PASS | `wallet/deposits.test.ts`, `wallet/etransfer.test.ts`, `wallet/prepay.test.ts` green on PGlite and real Postgres |
| Pre-NANO-17 app parses the new bootstrap | PASS | `wallet/payWays.test.ts` "an app from before NANO-17 still parses the new bootstrap: payInFull and financing are extra keys, financingMinCAD is still sent"; `navigation/payV2.test.tsx` "a cached prepay without payInFull/financing… still parses" |

## Answers

**Q1.** They reuse the NANO-16 deposit path; no new order kind. A full or financed prepayment is an `orders` row with `kind = 'deposit'`. It is paid through the same `/v1/orders/:id/attempts` → PaymentIntent (card, wallets; Klarna/Affirm redirect) or e-Transfer attempt. It becomes the same `wallet_instruments` `kind = 'deposit'` instrument. Migration 0023 added two columns to `orders`:
- `plan` (`deposit | full | financed`; NULL = a NANO-16 deposit), with a check that only a deposit order has a plan;
- `items` (the priced basket, for the PAY-09 price rows).

`orders.amount_cents` is the value. The attempt's `amount_cents` is what `orderTotal()` charges for the method, so Klarna/Affirm carry the processing fee on top. `feeCAD` = charged − value. Why: PAYMENT-RULES §7 says one instrument kind ("What stays the same: apply, undo, refund, the 10-minute window and Wallet history"). So the apply/undo/refund code, the e-Transfer window and its expiry, the Fresha gate, the NTF-15 reminder and the Wallet all work unchanged for every plan. Only `settlePrepayment` (Bill today) and the fee-aware refund amount are new.

**Q2.** On `postgres:17-alpine` in Docker (a throwaway container like the compose stack's; the import CLI ran on the host, Node 24, against it). Fresh database, migrated, Owner inserted, real run with no dry run first:
- **Duration:** the CLI reports "Took 0.4 s" for the import itself. The wall clock for `npm run import:clinic` with npm and tsx start-up was 1.1 s. A second (no-change) run took 0.3 s.
- **Growth:** `pg_database_size` went from 10,163,891 to 15,693,491 bytes (+5.53 MB). `pg_total_relation_size('media')` went from 24,576 to 5,382,144 bytes (+5.36 MB) for 103 rows holding 5,010,300 image bytes (5.01 MB, `sum(octet_length(bytes))`).
- **After a dry run:** the rolled-back rows add about the same again as dead space in `media` (10.66 MB) until autovacuum or `VACUUM FULL`, which gave 5.39 MB.
- **PGlite (phase 1):** about 0.6 s and media +about 5.3 MB, the same picture.

**Q3.** What `content/clinic-2026-12/seed/` has that the schema doesn't hold, reported rather than dropped.
- **Not stored, by design (traceability only):**
  - `media.json` `source`, `kind`, `notes`;
  - `results.json` `from_website_frame`;
  - `services.json` per-service `results` lists (a duplicate of `results.service_id`), `_web.benefits`, `_web.areas`, `_web.source`, `_source` (`_flags` → `content_flags` and `_web.visit` → `services.steps` are stored, CONTENT-IMPORT §1).
- **Not stored, schema limit (the import prints both):**
  - `clinic.json` Sunday "Hours vary": clinic hours have no per-day note, so Sunday shows closed;
  - category `beauty` photo `media:svc-lash-lift` is not in `media.json`, so the category has no photo.
- **Stored but incomplete:**
  - 33 of 53 services have no visit steps (`_web.visit` empty), so TRT-05 leaves "What to expect" out for them;
  - `svc_rf` has no `duration_min`, so STF-03 blocks publishing it until the Owner sets one.
- **Stored but not sent to the app:** `clinic.legalName`, `clinic.email`, `clinic.instagram`.
- **Not applied:** `clinic.supportReplyTime` is `null` in the seed, so the existing value stays.
- **Seed edit (D-QA-66, phase 1):** in `services.json`, "where Botox can be placed" became "where the treatment can be placed".

## Not done / remaining risks
- **CI:** green on the pushed commit eae857d: https://github.com/sina7843/NanoBeauty-ReactNative-Implementation/actions/runs/49222746902 (line A2).
- **Local runs:** the full `npm run check` ran on Windows with Node 24. The API suite also ran on Node 22 (Docker) against real Postgres 17. The full Node 22 / ubuntu check (mobile jest, expo-doctor, export, build) is the CI run.
- **No device runs** (D-QA-35): layout, sheets, the PDF share sheet, wallets, keyboard and back behaviour are in `OWNER-DEVICE-CHECKS.md`.
- **Mock data needs a fresh database:**
  - a database loaded by the NANO-16 script keeps its $50 rows (reset with `docker compose -f compose.docker.yaml down -v`);
  - the e-Transfer expiry is 2 days in mock data only (reason above). So `OWNER-DEVICE-CHECKS.md` check 14 will read "2 days", not the clinic's "1 day". Checks 15 and 15a (Emma's waiting 27 h e-Transfer) can't both hold with a 1-day expiry: the expiry job cancels it within a minute. Set STF-46 back to 1 day after check 15 if wanted. A late confirmation still counts (`etransfer.ts` confirm).
- **Waiting for the clinic or vendors:** GST on receipts, who sends reminders, Form 1B Autodeposit, the Klarna fee position (D-QA-60 known risk), Stripe keys and webhook, store IDs, email/push vendors, hosting and link domain.
