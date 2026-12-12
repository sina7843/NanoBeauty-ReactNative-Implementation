# QA report: NANO-16.1 (phone test fixes)

Date: 2026-12-13. Base: `d755067` (NANO-16). Commits: `cc9b985` (pack), `5477bff` (phases 1, 2, 4), `bb9f43f` (phase 3), `ecd0a74` (decisions), `20fc229` (real-Postgres test isolation), `4ed9f59` (expo-doctor), plus this report's commit.
No app, emulator or device runs (D-QA-35): device behaviour is in `OWNER-DEVICE-CHECKS.md`.

## A. Tests and CI

### Why CI was red since October (F1)
CI stops at the first failing step, so each fix exposed the next one. The CI logs showed four separate causes:

| Step | Cause | Fix |
|---|---|---|
| Tests (mobile, jest) | 4 failures in `navigation/prepay.test.tsx`: expected "2:14 pm" / "2:20 pm" for `2026-12-10T22:14Z`; Node 22 tzdata 2026e keeps Vancouver at UTC-7 in December, so the app shows 3:14 pm | Fixtures moved to September instants (`2026-09-10T21:14Z`), expectations "Thu 10 Sep, 2:14 pm" |
| Tests (mobile, jest) | 5 failures in `navigation/booking.test.tsx` (60 s timeouts, N-TRT-8, NG-BV-10, NG-BV-8 ×2, NG-BV-other a) since NANO-15: the R5-HOM-1 greeting test used `jest.useFakeTimers({ now })`, which hung the tests after it on the Linux runner (reproduced in `node:22-bookworm-slim`: same 9 failures) | The test pins only `Date.now` (what `useNow` reads) with `jest.spyOn`, never later than the real clock |
| API tests against real Postgres | 41 failures: every test shared one persistent database, so rows and migrations leaked between tests (PGlite gives each `openDb()` a fresh in-memory DB) | Under vitest with `TEST_DATABASE_URL` (`NANO_TEST_FRESH_DB`, set only in `apps/api/vitest.config.ts`), each `openDb()` creates and later drops its own database (`apps/api/src/db.ts`). Also found: `/v1/policies/:id` turned the DATE `updated_on` into a local-midnight JS Date and then `toISOString()`, a day early on a non-UTC server; it now reads `updated_on::text` |
| Expo dependency health | expo-doctor: 10 SDK 57 patch mismatches (expo 57.0.26 → ~57.0.34 and nine modules) | Listed in `apps/mobile/package.json` `expo.install.exclude` (Expo's documented switch); the bump itself is a follow-up row in `docs/release/readiness.md` (an in-place `expo install --fix` on the flaky network left a duplicate `react`, so the tested lockfile was kept). SDK stays 57 (D-QA-41) |

Also fixed: the `scripts/load-mock-data.mjs` comment and instant ("PST, UTC-8" → permanent UTC-7, paid `2026-12-10T21:14Z` = 2:14 pm). `scripts/check-tz-tests.mjs` now also flags an expectation of a rendered winter wall time (`getByText('Thu 10 Dec, 2:14 pm')` style); checked against the old lines (caught) and a hard-coded input string (`templates.test.ts:111`, not flagged).

### Local runs (real output)
- `npm run check` equivalents on Windows/Node 24 after each phase (sub-reports): API 302/302, mobile 539/539 after phase 3; typecheck and lint clean.
- API on real Postgres 17 (`postgres:17-alpine`, `TEST_DATABASE_URL`) after the isolation fix: `Test Files 2 failed | 18 passed (20)`, `Tests 2 failed | 300 passed (302)` (was 41 failed on CI); after the `updated_on::text` fix the two failing files: `Test Files 2 passed (2)`, `Tests 54 passed (54)`. The full real-Postgres step is green on GitHub Actions (below).
- `npx expo-doctor`: `21/21 checks passed. No issues detected!`
- `npm run config:check -w @nano/mobile`: all `ok`.
- `npx expo export --platform android --platform ios`: `Exported: ../../.ci-export`.
- `npm run build -w @nano/api`: `ESM dist\server.js 520.77 KB`, `Build success`.
- `npm run release:audit`: "Requirements: 164 IDs, 164 traced. Routes: 114, 0 missing." / "No secrets found in 1795 tracked files." / "Decision tables are continuous." / "No winter Vancouver wall times in tests."

### GitHub Actions
See "CI run" at the end of this file.

## B. Fixes

| Item | Status | Evidence |
|---|---|---|
| F2 PAY-02 deposit label | fixed | `orderKindLabel` / `orderCaption` in `payments/queries.ts`; tests "F2: PAY-02 for a deposit reads "Deposit"…" (prepay), "F2: PAY-01/02 summary labels — package and gift card unchanged…" (wallet) |
| F3 WAL-12 live balances only | fixed | `wallet/help.tsx` drops $0 deposits (applied, refunded); test "F3: WAL-12 lists only live balances" |
| F4 WAL-06 "Deposit applied" → WAL-14 | fixed | history item `instrumentId` (contract + `wallet/routes.ts`); API deposits test checks it; mobile "F4: "Deposit applied" has a chevron and opens WAL-14…"; deviations row removed (D-QA-56 rejected → fixed) |
| F5 PAY-09 back | fixed | receipt pushed from PAY-05; tests "F5: PAY-05 "View receipt" pushes PAY-09; its back returns to PAY-05", "F5: "View receipt" opens PAY-09; its Wallet back returns to WAL-14" |
| F6 badge tones | fixed | PAY-09 Unused primary; Refunded neutral on PAY-09 and WAL-14 (D-QA-55); assertions in the PAY-09 status and WAL-14 tests |
| F7 "From $50 per area" | fixed | one helper `perUnitPrice` (`i18n/format.ts`) used by `priceLabel` and `PriceTag`; test "F7: per-unit prices read "From $50 per area"…" |
| F8 StaffScreen footers | fixed (layout) | `staff/StaffScreen.tsx` footer is a column; `FooterRow` pairs kept side by side; STF-14 primary moved on top. Note: asserted through styles (STF-44 test: column, "Mark as received" above "Not received"), not visually |
| F9 STF-46 money fields | fixed | `MoneyField` `exact` option; STF-46 test reads "$50.00" / "$200.00" |
| F10 one back control | fixed (layout) | `navigation/headerOptions.ts` `stackHeader` draws `StackBack` (`navigation/HeaderBack.tsx`): caret-left in ink on both platforms, iOS label kept; `headerOptions.test` + HeaderBack colour tests in `components.test`. TopBar README line 7 replaced with the D-QA-58 text |
| F11 BKG-01 credit line | fixed | `PrepayNote`: ink text, success wallet icon, amount in nested strong Text; assertion in the credit test |
| F12 BKG-12 `prepay=credit` | built | "1. Your $50 deposit is paid from your credit" / "We moved $50 of your clinic credit into a deposit. It's in your Wallet." → BKG-08; tests "credit ≥ deposit…", "F12: BKG-12 reached with credit not yet spent…" |
| F13 BKG-01 `prepay=pending` | built | gate none → "Continue in Fresha" → BKG-08; gate confirm → "See e-Transfer status" → PAY-11; BKG-10 shares it; BKG-12 skipped while a transfer waits. Tests "F13 BKG-01 prepay=pending, gate none / confirm", "F13 BKG-10 shares the pending bottom bar" |
| F14 BKG-08 `pay=pending` | built | skip row "Skip it. Your e-Transfer covers it."; test "F14 pending (gate none)…" |
| F15 "Stripe" | fixed | `pay.secure`, `pay.deposit.secure` (only occurrences); covered in "deposit:" |
| F16 methods follow switches | built | BKG-12 step 1 from global ∧ deposit switch ∧ financing minimum ∧ e-Transfer email (`depositMethodNames`); PAY-01 already used the API list (global ∧ deposit ∧ provider). Tests "deposit:", "F16: BKG-12 step 1 follows the switches". Limit: before PAY-01 there is no order, so BKG-12 can't know provider/device wallet support (deviations row "BKG-12 step 1 methods (F16)") |
| F17 already built, now drawn | PASS / fixed | PASS: PAY-11 `staffnotreceived`, WAL-14 `credit`, WAL-06 "Used for a booking deposit", STF-01 `queue` + Owner Redeem/Value lookup, STF-27 refund dialog, STF-32, STF-44 dialogs + inline mismatch, STF-46 `globaloff`, Sample badges hug (`Badge` `alignSelf: flex-start`), BKG-12 checkbox without "Optional". Fixed: BKG-09 `notyet` back caret → BKG-08 and note "Your $50 deposit stays in your Wallet." (test "F17 (v1.3.1 BKG-09 notyet)…") |
| S1 Persian/Arabic digits | fixed | `toAsciiDigits` in `packages/contracts/src/phone.ts` (app and API); tests in `auth/phone.test.ts`, auth-flow "S1: …", API `auth.test.ts` "S1: …" |
| S2 PAY-10 toast | fixed | it did overlap (toast 80 dp above inset, footer ~130 dp): per-toast `bottomOffset` (`components/Overlay.tsx`), PAY-10 passes its footer height; PAY-10 "Copied" test checks `bottom ≥ 148` |
| S3 Ask us keyboard (Android) | fixed in code | `support/ask/index.tsx` `KeyboardAvoidingView behavior="padding"` on both platforms (edge-to-edge Android no longer resizes); device check 8-style on the owner's list |
| S4 STF-27 refund feedback | fixed | toast existed; copy now "Deposit refunded", dialog closes first; tests in `staffPrepay.test.tsx` |
| S5 "#R-10482" | fixed | `receiptRef` adds "#" to `R-` receipts only (PAY-09 row + share text, WAL-14); tests in `prepay.test.tsx` |

## C. Boards and deviations
- Every state in `reference/design-v1.3.1-prepay/CHANGES.md`: PASS or built as above; no new DEVIATION except the F16 data limit.
- `docs/deviations.md`: removed WAL-06 no-chevron (fixed), BKG-09 "not yet" exit, STF-32 no Preview eye, STF-01 e-Transfers tile, STF-44 dialogs, STF-27 deposit refund, and the Owner Redeem/Value lookup sentence. Updated per D-QA-56: BKG-12 credit (owner accepted; copy review only for the pre-tap body "Tap below to move $50 of your clinic credit into a deposit. It's saved in your Wallet."), PAY-10 Autodeposit off (accepted until Form 1B), BKG-12 general row (also skipped while an e-Transfer waits), STF-43 (data limit, see Q2). Added "BKG-12 step 1 methods (F16)".
- D-QA-55 to D-QA-58 are in `DECISIONS.md`; the D-QA-57 release step is in `docs/release/readiness.md`.

## D. Regression
- Prepay off: the booking flow tests from NANO-16 ("prepay off: today's flow, and no prepay request at all") and every pre-existing booking test pass unchanged.
- Package and gift card purchase labels after F2: "F2: PAY-01/02 summary labels — package and gift card unchanged…" and the existing wallet flow tests pass.
- StaffScreen footers after F8: all consumers checked (campaigns, etransfers/[reference], gift-cards/settings, home-layout, import, import/review, inbox/[id], media, packages, professionals, promo-codes, push, requests/[id], services, services/[id]/faq, services/[id], settings/clinic, settings/prepay, settings/rules, support-content, team/[id], team, DepositApply, EntityEditScreen, PreviewFrame, ValueFinder); three used `flexBasis: '100%'` and now use `alignSelf: 'stretch'`. Phone 390×844 and tablet two-column fit is a device check (owner).

## Answers
- **Q1 (STF-46 Sample badges):** yes, correct. STF-46 shows them only while `settings.sample` is true (`app/staff/settings/prepay.tsx:48`, `:107`, `:152`); saving Rules sets it false (`apps/api/src/staff/ops.ts:143`), saving prepay doesn't touch it (`ops.ts:173`). STF-32 reads the same flag (`rules.tsx:236`), so a badge seen on STF-32 in that run came from a copy rendered before the save.
- **Q2 (STF-43 Confirmed / Not received):** the Confirmed tab matches `reference/design-v1.3-prepay/renders/STF-43.png` ("Today", "NB-7K4Q · by Farah · 2:41 pm", badge, note). Not received matches except its row reads "{code} · {time sent}": the board's "by Farah · 2:41 pm" needs who/when for not-received, which the API doesn't store (`app/staff/etransfers/index.tsx:24-28`). The deviations row now says this (data limit).

## Not done / remaining risks
- No device runs: F8/F10 layout, S2/S3 keyboard and toast, iOS back label colour (D-QA-58 doesn't say; kept primary as the DS TopBar), loss of the iOS long-press back menu with a drawn back.
- SDK 57 patch bump deferred (readiness row).
- Waiting for the clinic (Form 1B): PAY-10 without Autodeposit, Klarna/Affirm surcharge, late-cancel copy, Klarna/Affirm minimum; Stripe keys, webhook, Apple merchant ID, Google Pay production access.

## CI run
**Green:** https://github.com/sina7843/NanoBeauty-ReactNative-Implementation/actions/runs/49033779403 (commit `4ed9f59`, Node 22, ubuntu-latest), every step passed in 10m38s. From its log:
- API on PGlite: `Test Files 20 passed (20)`; mobile jest: `Tests: 539 passed, 539 total`
- API against real Postgres: `Test Files 20 passed (20)`
- expo-doctor: `21/21 checks passed. No issues detected!`
- Mobile bundle: `Exported: ../../.ci-export`; API build: `Build success`
- release:audit: "Requirements: 164 IDs, 164 traced. Routes: 114, 0 missing." / "No secrets found in 1795 tracked files." / "Decision tables are continuous." / "No winter Vancouver wall times in tests."

Earlier runs in this pass, each exposing the next red step: 49025212605 (tests green, real Postgres red), 49026614124 (real Postgres green, expo-doctor red).
