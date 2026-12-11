# QA report: NANO-16 pay before booking

**Date:** 11 Dec 2026 · **Scope:** `prompts/16-pay-before-booking.md` phases 1–8, `qa/2026-12-10-prepay/QA-GATE.md`, the 27 boards in `reference/design-v1.3-prepay/MANIFEST.md`, and step 4 of the pack (the clinic's answers, `CLIENT-ANSWERS.md`).
**Commits:** `7e45a56` (P1 data, settings, contracts), `d8ac6d6` (P2 deposit order and gate), `32a12f5` (P3 e-Transfer), `446405f` (P4a booking and payment screens), `faa4317` (P4b e-Transfer screens, BKG-08/09, HOM-02), `7ced1f7` (P5a staff queue, STF-46), `2119efb` (P5b Wallet deposits, apply, refunds), `de6a192` (P6 notifications, reminder, mock data), `c191059` (P7 Stripe), and the finish commit (this report, docs, migration 0021).

## Summary
- Every API behaviour line of §B is covered by a test that ran green on Windows (Node 24) and in the Node 22 Docker container.
- Migrations 0018–0021 apply on a fresh Postgres 17 and on one at 0017; a re-run applies nothing.
- `npm run mock:load` ran twice without errors or duplicates.
- §C (boards): 27 boards built. Every state is PASS or a DEVIATION listed in `docs/deviations.md`. Five deviations have no platform limit and are marked **needs owner sign-off**.
- §C light/dark, iOS/Android and 200 % text size were **not checked on a device** (D-QA-35: no app, emulator or device runs here). They are in `OWNER-DEVICE-CHECKS.md` for the owner.
- Live payments are **untested**: there are no Stripe keys. The Stripe adapter is tested with a mocked client only.

## Step 4: the clinic's answers (D-QA-54)
Applied as **setting values** by `apps/api/migrations/0021_clinic_prepay_values.sql`. Each value changes only while it still equals the pack default, so an Owner's later edit is never overwritten. Running the file again changes nothing.

| Item | Pack default | Now (fresh DB or untouched DB) | Note |
|---|---|---|---|
| `prepay.enabled` | false | **false** (unchanged) | D-QA-45 safety rule and QA-GATE §D. The Owner turns it on in STF-46; with the e-Transfer email set, the save is accepted (`NO_PAYMENT_METHOD` doesn't apply). |
| `prepay.amountCAD` | 50 | 25 | Client Q1, Q10 |
| `prepay.methods` card / wallets / klarna / affirm | all on | all on | Client Q2 (already the default) |
| `prepay.etransfer` | on, email null, gate `confirm`, 3 days | on, `nanobeauty7@gmail.com`, gate `none`, 1 day | Client Q2c, Q7 |
| `prepay.financingMinCAD` | 200 | 500 | Form 1B pending; until-confirmed value |
| `prepay.remindUnbookedDays` | 2 | 1 | Client Q5 |
| `settings.freeChangeHours` | 48 | 24, only while the Rules were never saved (`settings.sample` still true) | The clinic's policy says 24 hours. PAY-01's line reads this value (the board also says 24 h). |
| Booking policy (ACC-11) | sample v1.0 | the clinic's text verbatim, published as v2 on 10 Dec, `sample = false`, history row added | Only while the live wording is still the 0004 sample; a staff draft is left alone |
| PAY-01 policy line badge | follows `settings.sample` | hidden once the booking policy is published (not sample); shown while it's still sample or not loaded | `apps/mobile/src/app/pay/method.tsx`, test "PAY-01 policy line: no Sample badge once the clinic's booking policy is published (D-QA-54)" |
| Deposit refunds for Front desk | — | already done in 0020 (D-QA-53), checked on real Postgres below | |
| Surcharge for Klarna / Affirm | — | **not built** | `CLIENT-ANSWERS.md`: not in the design, Form 1B pending |
| `npm run mock:load` | — | still sets the manifest sample values ($50, `payments@nanobeauty.ca`, gate `confirm`) for local QA | It compares before saving, so it stays idempotent after 0021 (run below) |

Tests (`apps/api/src/prepay.test.ts`, describe "migration 0021_clinic_prepay_values (D-QA-54)"):
- "fresh database: the clinic values, prepay still off, 24 h window, the clinic policy published without Sample"
- "database at 0020: applies once and bumps the settings version; running the file again changes nothing"
- "never overwrites an Owner's edit: edited prepay values, saved Rules and a published policy stay"

The 0018 tests now migrate only up to 0018 (a copy of the folder), so they still prove the pack defaults. API tests whose fixtures are the board values ($50, gate `confirm`) reset `prepay` to `PREPAY_DEFAULTS` after migrating (`packPrepayDefaults()` in `apps/api/src/testOnboard.ts`). Four existing expectations moved to the new values: `staff/ops.test.ts` (policy history, rules save, STF-46 defaults, late rule "24 h") and `content/content.test.ts` (policy v2).

Follow-up: PAY-01 shows the board's one-line sentence, not the clinic's four sentences. The full text is on the booking policy screen. Putting all four sentences in the pay footer needs a board change first, because of the 200 % text size.

## §A Tests and build

| Gate line | Result | Evidence |
|---|---|---|
| `npm test` in every changed workspace, typecheck and lint, 0 failures | PASS | `npm run check` (PowerShell, repo root), output below |
| Migration 0018 on a fresh DB and on a DB at 0017 (Postgres, Node 22) | PASS | Temporary `postgres:17-alpine` (host port 55433) and `node:22-bookworm-slim`, output below. Also in tests: `prepay.test.ts` "applies on a fresh database…" / "applies on a database at 0017…" |
| `npm run mock:load` twice without errors or duplicates | PASS | Run against the built API on that Postgres after 0021, output below |
| No secret values in the diff; `.env.example` only has empty Stripe keys | PASS | `node scripts/scan-secrets.mjs` and `git diff e67885c -- .env.example`, output below |

### `npm run check` (Windows, Node 24, PowerShell)
```
> npm run typecheck && npm run lint && npm run test && npm run config:check -w @nano/mobile && npm run release:audit
...
> @nano/api@0.0.0 typecheck
> tsc --noEmit
> @nano/mobile@1.0.0 typecheck
> tsc --noEmit
> @nano/contracts@0.0.0 typecheck
> tsc --noEmit
> @nano/design-tokens@0.0.0 typecheck
> tsc --noEmit
...
> @nano/api@0.0.0 lint
> eslint .
> @nano/mobile@1.0.0 lint
> expo lint
...
> @nano/api@0.0.0 test
 Test Files  20 passed (20)
      Tests  301 passed (301)
...
> @nano/mobile@1.0.0 test
...
Test Suites: 47 passed, 47 total
Tests:       517 passed, 517 total
...
> @nano/design-tokens@0.0.0 test
> node scripts/check-sync.mjs

Design tokens match the handover export.

> @nano/mobile@1.0.0 config:check
> node scripts/check-config.mjs

ok development: Nano Beauty Dev (com.nanobeauty.app.dev)
ok staging: Nano Beauty Staging (com.nanobeauty.app.staging)
ok production: Nano Beauty (com.nanobeauty.app)
ok eas development: development → com.nanobeauty.app.dev, android apk
ok eas qa: staging → com.nanobeauty.app.staging, android apk
ok eas testflight: staging → com.nanobeauty.app.staging, android app-bundle
ok eas production: production → com.nanobeauty.app, android app-bundle
ok staging: refuses to build without EXPO_PUBLIC_API_URL
ok staging: refuses a plain-http API URL
ok production: refuses to build without EXPO_PUBLIC_API_URL
ok production: refuses a plain-http API URL
ok production: permissions, backup, privacy manifest, push mode, usage strings
ok brand fonts: six files, fonts.ts require map, expo-font plugin

> nano-beauty@0.0.0 release:audit
> node scripts/audit-coverage.mjs --check && node scripts/scan-secrets.mjs && node scripts/check-md-tables.mjs && node scripts/check-tz-tests.mjs

Generated by `node scripts/audit-coverage.mjs`. Requirements: 164 IDs, 164 traced. Routes: 114, 0 missing.
No secrets found in 1748 tracked files.
Decision tables are continuous.
No winter Vancouver wall times in tests.
EXIT=0
```
(typecheck: four workspaces, no errors; lint: no problems. Passing suites also print console lines: analytics info, and one React "error boundary" warning. No test failed.)

### Node 22 Docker API run
`docker run --rm -v "D:/CLaude/NanoBeauty-ReactNative-Implementation:/src:ro" node:22-bookworm-slim sh -c '… npm ci …; npm test -w @nano/api 2>&1 | tail -8'` (Git Bash, `MSYS_NO_PATHCONV=1`), colour codes removed:
```
22.24.0 tz 2026e
 ✓ src/staff/periods.test.ts (3 tests) 15ms
 ✓ src/money.test.ts (2 tests) 11ms

 Test Files  20 passed (20)
      Tests  301 passed (301)
   Start at  04:53:32
   Duration  321.36s (transform 661ms, setup 0ms, import 3.47s, tests 316.19s, environment 1ms)
```

### Migrations on real Postgres 17 (fresh, and at 0017 → 0018–0021 → re-run)
`postgres:17-alpine` (PostgreSQL 17.11) on `127.0.0.1:55433` and `node:22-bookworm-slim` (node 22.24.0, tz 2026e) on a private Docker network. The repo's `migrate()` ran through a scratch script. The URL was passed on the command line; no `.env` was read or copied. The containers, network and scratch files were removed afterwards.
```
=== 1. fresh database: all migrations
applied: 0001_app_settings.sql, … 0017_qa_round4.sql, 0018_prepay.sql, 0019_prepay_permissions.sql, 0020_deposit_refunds.sql, 0021_clinic_prepay_values.sql
settings.version: 6 | freeChangeHours: 24 | deposit: {"overCAD":150,"amountCAD":50}
prepay: {"enabled":false,"methods":{"card":true,"affirm":true,"klarna":true,"wallets":true},"amountCAD":25,"etransfer":{"gate":"none","email":"nanobeauty7@gmail.com","enabled":true,"expireDays":1},"financingMinCAD":500,"remindUnbookedDays":1}
booking policy: {"version_label":"v2","sample":false,"updated_on":"2026-12-10","head":"We kindly ask that you cancel or reschedule at least 24 hour"}
prepay permissions: Front desk:prepay.deposit.apply, Owner:prepay.deposit.apply, Front desk:prepay.deposit.refund, Owner:prepay.deposit.refund, Front desk:prepay.etransfer.confirm, Owner:prepay.etransfer.confirm
last migration: 0021_clinic_prepay_values.sql
=== 2. database at 0017, then 0018-0021, then a re-run
applied: 0001_app_settings.sql, … 0017_qa_round4.sql
settings.version: 3 | freeChangeHours: 48 | deposit: {"overCAD":150,"amountCAD":50}
prepay: null
booking policy: {"version_label":"1.0","sample":true,"updated_on":"2026-09-25","head":"Treatments over $150 need a $50 deposit when you book. It co"}
prepay permissions: (none)
last migration: 0017_qa_round4.sql
applied: 0018_prepay.sql, 0019_prepay_permissions.sql, 0020_deposit_refunds.sql, 0021_clinic_prepay_values.sql
settings.version: 6 | freeChangeHours: 24 | deposit: {"overCAD":150,"amountCAD":50}
prepay: {"enabled":false,…,"amountCAD":25,"etransfer":{"gate":"none","email":"nanobeauty7@gmail.com","enabled":true,"expireDays":1},"financingMinCAD":500,"remindUnbookedDays":1}
booking policy: {"version_label":"v2","sample":false,"updated_on":"2026-12-10",…}
prepay permissions: (the same six rows)
last migration: 0021_clinic_prepay_values.sql
applied: (none)
settings.version: 6 | freeChangeHours: 24 | …   (re-run: nothing applied, nothing changed)
```
(The "…" marks lines shortened here. The full list of 21 files was printed.)

### `npm run mock:load` twice (Node 22 container, API built with tsup on the migrated Postgres)
`tsx` can't start the API server (`@nano/design-tokens` export error in `web/app-js.ts`, on Node 22 and 24). This is the same known issue Phase 6 hit, and it is unrelated to NANO-16, so the API ran from `npm run build -w @nano/api` (`node apps/api/dist/server.js`, `APP_ENV=development`, `DEV_OTP_SINK=true`). Run 1 had to save the prepay settings, because they were the 0021 clinic values, not the manifest's. Run 2 found everything in place.
```
--- mock:load run 1
…
Pay before booking settings
  on: $50, e-Transfer payments@nanobeauty.ca (sample), gate confirm, financing from $200
Maria's unused deposit
  $50 for 12D HIFU, Visa •••• 4242, paid Thu 10 Dec 2:14 pm (receipt #R-10482)
Leila's e-Transfer NB-3P9X
  $50 for 12D HIFU, sent 3 h ago, waiting for the clinic
Emma's e-Transfer NB-9D2M
  $50 for 12D HIFU, sent 27 h ago, waiting for the clinic
…
Done. Sign-in codes: http://localhost:4000/v1/dev/otp?phone=<10 digits>
--- mock:load run 2
…
Clinic credit
  already there
Laser package
  already there
Gift card from Leila
  already there
Scheduled gift Maria sent to Sara
  already there
Pay before booking settings
  already set
Maria's unused deposit
  already there
Leila's e-Transfer NB-3P9X
  already there; sent time moved to 3 h ago
Emma's e-Transfer NB-9D2M
  already there; sent time moved to 27 h ago
…
Done. Sign-in codes: http://localhost:4000/v1/dev/otp?phone=<10 digits>
--- prepay after (manifest sample values for local QA):
{"enabled":true,"amountCAD":50,"methods":{"card":true,"wallets":true,"klarna":true,"affirm":true},"etransfer":{"enabled":true,"email":"payments@nanobeauty.ca","gate":"confirm","expireDays":3},"financingMinCAD":200,"remindUnbookedDays":2}
--- duplicates check: deposit instruments and e-Transfer attempts
[{"deposits":1,"etransfers":2,"open_etransfers":2}]
```
Phase 6 ran it twice before this, against a temporary `postgres:17` on 127.0.0.1:55432 with the same results.

### Secrets
```
$ node scripts/scan-secrets.mjs
No secrets found in 1748 tracked files.
exit=0
$ git diff e67885c -- .env.example
@@ -34,6 +34,14 @@ DEV_SAMPLE_CLINIC=false
+# Stripe (D-QA-46, NANO-16 phase 7). Leave all three EMPTY to keep the dev payment provider. Set all three or none,
+# from the same mode (test keys outside production). Get them from the clinic's Stripe dashboard; never commit them.
+# Secret key (server only):
+STRIPE_SECRET_KEY=
+# Publishable key (public; the API passes it to the app with the payment methods):
+STRIPE_PUBLISHABLE_KEY=
+# Webhook signing secret for POST /v1/payments/webhook (from the dashboard endpoint or `stripe listen`):
+STRIPE_WEBHOOK_SECRET=
```
The scan covers tracked files. The finish commit's new files (migration 0021, this report) hold no keys, only the clinic's public e-Transfer address.

## §B Behaviour (API tests)

| Gate line | Result | Test (file › name) |
|---|---|---|
| Gate matrix: prepay off → Fresha link | PASS | `apps/api/src/wallet/prepay.test.ts` › "prepay off: the hand-off answers exactly as before (id, url, expiresAt only)" |
| on + no deposit → 409 `PREPAY_REQUIRED`; unused deposit → link | PASS | same file › "on + nothing paid: 409 PREPAY_REQUIRED with the status; an unused deposit opens it" |
| e-Transfer pending + gate `confirm` → 409; + gate `none` → link | PASS | same file › "e-Transfer sent: gate confirm keeps it closed, gate none opens it; not received stays closed" |
| Deposit created exactly once (webhook replay, double tap, poll + webhook race) | PASS | same file › "card success creates one unused deposit + ledger purchase; webhook replay and a repeat confirm change nothing", "double tap: two parallel confirms pay once and create one deposit", "status poll and webhook racing on the same success create one deposit"; `payments/stripe.test.ts` › "card attempt returns the client secret once; a signed webhook settles it once; replay ignored; bad signature 400 and nothing processed" |
| Credit ≥ deposit moves atomically; < deposit refused | PASS | `wallet/prepay.test.ts` › "credit equal to the deposit moves atomically into a deposit instrument; a retry moves nothing more", "credit below the deposit is refused with NOT_ENOUGH_CREDIT and nothing moves; prepay off is PREPAY_OFF" |
| e-Transfer reference unique and readable | PASS | `wallet/etransfer.test.ts` › "is NB- + 4 characters from the unambiguous alphabet, and spread out", "retries on a code already taken (seeded duplicate) and returns a fresh one"; `prepay.test.ts` (0018 unique index and format check) |
| "sent" doesn't pay; confirm pays | PASS | `etransfer.test.ts` › "\"I've sent it\" never pays: pending, gate closed (confirm), no deposit; NTF-16 to Front desk + Owner once", "confirm the exact amount: paid, one deposit, NTF-13, audit; a second confirm changes nothing" |
| Short amount → mismatch, gate closed | PASS | `etransfer.test.ts` › "a short amount is a mismatch: deposit unpaid, gate closed; the full amount later pays (D-QA-48)" |
| Not received → NTF-14; expiry job | PASS | `etransfer.test.ts` › "not received: declined, NTF-14 once, audit; it can be paid another way after", "cancels open e-Transfers expireDays after sending (not a moment before) with NTF-14 once" |
| Apply at visit: ledger redeem; undo within 10 min; none after | PASS | `wallet/deposits.test.ts` › "apply → ledger redeem, Applied, RED- reference, customer notified, audit; a retry changes nothing; the gate closes", "undo within 10 minutes → Unused again (and gone from history); after 10 minutes → 409 UNDO_EXPIRED" |
| Editor gets 403 on every staff prepay route | PASS | `deposits.test.ts` › "Editors and customers get 403 on every staff deposit route; staff never handle their own deposit"; `etransfer.test.ts` › "Editors (and customers) get 403 on every staff e-Transfer route"; `staff/ops.test.ts` › "pay before booking (STF-46): owner-only, versioned, validated; never on without a real way to pay" (Editor and Front desk 403) |
| Settings validation (e-Transfer without email, amount ≤ 0) | PASS | `staff/ops.test.ts` › "pay before booking (STF-46): …" (422 per field, 422 `NO_PAYMENT_METHOD`, 409 on an old version) |
| Stripe adapter (mocked): signature, status mapping, refunds; dev provider without keys | PASS | `payments/stripe.test.ts` › "verifies the Stripe-Signature over the raw body; maps payment intents and refunds; refuses anything else", "getStatus reads the card brand and last four from the expanded payment method", "refunds.create with the payment intent, amount and idempotency key; statuses mapped", "keeps the dev provider (live false) without STRIPE_SECRET_KEY", "selects the Stripe adapter (live true) when the keys are set" |
| (extra) Deposit refunds Owner + Front desk (D-QA-53) | PASS | `deposits.test.ts` › "card deposit: Front desk refunds it through the provider; the Owner can too; an applied deposit is refused until undone", "e-Transfer deposit: recorded only, with a required note; no provider call", "a deposit paid with clinic credit goes back to that credit" |
| (extra) Unbooked reminder once, no expiry | PASS | `deposits.test.ts` › "once per deposit after remindUnbookedDays, not before; a second run queues nothing; never expires the deposit", "not when the deposit was applied or refunded, a visit was booked since, or prepay is off" |

## §C Boards
Mobile tests: `apps/mobile/src/navigation/prepay.test.tsx` (customer), `staffPrepay.test.tsx` (staff), `wallet.test.tsx`, `links.test.ts`. API copy: `apps/api/src/notifications/templates.test.ts`. Amounts, the email, the code and the BNPL minimum come from settings or the API, never from constants: the tests serve them through the mocked API, and `i18n` takes them as parameters. DEVIATION rows are in `docs/deviations.md` ("(NANO-16)" rows).

### Agent A: customer booking and payment (12)

| Board | State / tweak | Result | Evidence / reason |
|---|---|---|---|
| BKG-01 | `prepay=deposit` (one) | PASS | `app/book/service.tsx`; test "deposit: BKG-01 line → BKG-12 three steps → PAY-01 deposit header, e-Transfer row, Klarna/Affirm under the minimum, policy line" |
| BKG-01 | `prepay=credit` | PASS | test "credit ≥ deposit: \"Use credit and continue\" spends it, then BKG-12 → BKG-08 without PAY-01"; "credit under the deposit is not offered: deposit line instead" |
| BKG-01 | `prepay=off` | PASS | test "prepay off: today's copy and route, and no prepay call at all" |
| BKG-01 | `state=several` | PASS | test "several treatments: one deposit covers the visit" |
| BKG-01 | `mode=inapp` | PASS | unchanged (in-app gate closed); API test "in-app booking mode is unaffected…" |
| BKG-01 (BKG-10 laser path) | deposit | PASS | `app/book/areas.tsx`; test "laser path (BKG-10) reaches the same deposit step before Fresha" |
| BKG-12 | `prepay=deposit`, first | PASS | `app/book/how-it-works.tsx`; the 3 steps in the BKG-01 test above |
| BKG-12 | `prepay=off` | PASS | "prepay off: today's copy and route…" |
| BKG-12 | dontshow | PASS / DEVIATION | dismissed → straight to PAY-01 (test "BKG-12 dismissed: the deposit step still comes before Fresha (straight to PAY-01)"). DEVIATION: still shown when credit would cover the deposit, so credit is never spent without a tap. **No platform limit: needs owner sign-off.** |
| PAY-01 | `ctx=deposit` | PASS | `app/pay/method.tsx`; header, e-Transfer row, policy line (BKG-01 test above) |
| PAY-01 | `bnpl=hidden` | PASS | Klarna/Affirm disabled with the note (same test); API "PAY-01 for a deposit: Klarna/Affirm disabled with the note below financingMinCAD, enabled at or above it (D-QA-52)" |
| PAY-01 | `bnpl=shown` | PASS | API test above (at or above the minimum, enabled) |
| PAY-01 | `wallets` on/off | PASS / DEVIATION | wallet button per platform (existing tests). DEVIATION: with Stripe, Apple/Google Pay show only where the device supports them (never in Expo Go). Platform limit named: Apple Pay / Google Pay need a development build and a supported device. |
| PAY-01 | `ctx=package` / `none` | PASS | unchanged; existing `wallet.test.tsx` / payment tests green |
| PAY-01 | policy line | PASS / DEVIATION | Board sentence with `freeChangeHours` (24). Badge follows the published policy (D-QA-54): tests "PAY-01 policy line: no Sample badge once the clinic's booking policy is published (D-QA-54)" and the BKG-01 test (sample: badge shown). DEVIATION: no separate policy-line content; the full clinic text is on ACC-11. |
| PAY-02 (card entry) | with Stripe keys | DEVIATION | Card data goes in Stripe's PaymentSheet, not the drawn fields. Platform/legal limit named: PCI DSS (`mobile/src/payments/stripe.ts`) |
| PAY-05 | `ctx=deposit` | PASS | `app/pay/status.tsx`; tests "PAY-05: Deposit paid, amount · method, Book in Fresha → BKG-08", "PAY-05: Book later → Home" |
| PAY-05 | `ctx=other` | PASS | unchanged; existing payment tests |
| PAY-06 | `ctx=deposit` | PASS | test "PAY-06: declined adds the deposit line"; "PAY-06 \"Try another method\" returns to the PAY-01 that created the deposit order, never a second one" |
| PAY-06 | `ctx=other` | PASS | existing tests (D-QA-40 copy) |
| PAY-07 | `ctx=deposit` | PASS | test "PAY-07: cancelled says nothing was charged; Pay the deposit / Back to Home" |
| PAY-07 | `ctx=other` | PASS | existing tests |
| PAY-09 | `ctx=deposit`, status unused / applied / refunded | PASS | `app/pay/receipt/[id].tsx`; `it.each` in describe "NANO-16 PAY-09 ctx=deposit" |
| PAY-09 | `ctx=other` | PASS | existing receipt tests |
| PAY-10 | `autodeposit=on` | PASS | `app/pay/etransfer/index.tsx`; test "renders amount, email and code from the API; copy buttons use the clipboard with a \"Copied\" toast; \"I've sent it\" posts sent → PAY-11"; error paths "409 ETRANSFER_OFF…", "409 on \"I've sent it\" (code closed)…" |
| PAY-10 | `autodeposit=off` | DEVIATION | Never reached: the API always answers `autodeposit: true` (no setting; the clinic hasn't confirmed Autodeposit). Data limit, **not a platform limit: needs owner sign-off.** |
| PAY-11 | pending + wait | PASS | `app/pay/etransfer/status.tsx`; test "pending + gate confirm: waiting, details, and Book in Fresha locked with the note" |
| PAY-11 | pending + continue | PASS | test "pending + gate none: \"You can book now\", Book in Fresha → BKG-08 pay=pending" |
| PAY-11 | received | PASS | test "received: Deposit confirmed, amount · Interac e-Transfer, Book in Fresha / Book later" |
| PAY-11 | notreceived | PASS | test "not received (expired): explains, \"Pay another way\" → PAY-01" |
| PAY-11 | Android back | DEVIATION | Hardware back → PAY-01 (board silent; listed as a copy-review addition) |
| BKG-08 | `pay=paid` | PASS | `app/book/fresha.tsx`; test "paid: success banner, Wallet row, skip row with the Fresha-settings badge, Continue to Fresha" |
| BKG-08 | `pay=pending` | PASS | "pending + gate none…" (PAY-11) and "pending with gate confirm can't open Fresha: goes to PAY-11" |
| BKG-08 | `pay=notpaid` | PASS | tests "notpaid: warning banner and \"Pay $50 deposit\" → PAY-01; Fresha is never offered", "409 PREPAY_REQUIRED from the hand-off: switches to notpaid without opening Fresha" |
| BKG-08 | `pay=off` | PASS | test "off: today's screen, no prepay call" |
| BKG-08 | `mode` | PASS | in-app unchanged |
| BKG-09 | notyet | PASS | `app/book/fresha-return.tsx`; tests "notyet with an unused deposit: Wallet line and \"Open Fresha again\"", "notyet without a deposit (prepay off): today's copy only" |
| BKG-09 | confirmed | PASS | test "confirmed with a deposit: adds the bill line and ends HOM-02 \"unbooked\" for that deposit" |
| HOM-02 | `prepay=unbooked` | PASS / DEVIATION | `app/(tabs)/home.tsx`; tests "unbooked: \"You've paid a $50 deposit\" → Book in Fresha (BKG-08)", "booked on BKG-09 since paying: no card". DEVIATION: unbooked is a per-device flag. Platform limit named: Fresha has no API (D-QA-44, E2). |
| HOM-02 | `prepay=pending` | PASS | test "pending: \"e-Transfer waiting for the clinic\" → PAY-11" |
| HOM-02 | `prepay=none` | PASS | test "prepay off: no card and no prepay call" |

### Agent B: wallet, staff, notifications (15)

| Board | State / tweak | Result | Evidence / reason |
|---|---|---|---|
| WAL-01 | `deposit=unused` | PASS | `app/(tabs)/wallet.tsx`; test "unused: \"Booking deposit · 12D HIFU · Unused · $50.00\" → WAL-14" |
| WAL-01 | `deposit=pending` | PASS | test "pending: \"e-Transfer · Waiting for the clinic\" → WAL-14 pending, even with nothing else in the Wallet" |
| WAL-01 | `deposit=none` | PASS | existing Wallet tests (`wallet.test.tsx`) |
| WAL-06 | deposit, applied, e-Transfer rows | PASS / DEVIATION | `app/wallet/history.tsx`; test "\"Deposit applied · at your visit\" without a sign, \"e-Transfer deposit · NB-7K4Q · Waiting for the clinic\", \"Deposit · 12D HIFU\" −$50.00". DEVIATION: the applied row has no chevron (the history item has no instrument id). **No platform limit: needs owner sign-off.** |
| WAL-14 | unused | PASS | `app/wallet/deposits/[id].tsx`; tests "unused: amount, Unused badge, rows, \"How it's used\"; Book in Fresha → BKG-08; Ask for a refund → SUP-03 with the deposit", "unused: Book in Fresha opens BKG-08" |
| WAL-14 | pending | PASS | test "pending: \"Waiting\" badge, sent time and code, the banner, \"View e-Transfer details\" → PAY-10; no refund or Fresha" |
| WAL-14 | applied / refunded | PASS | same screen; API `deposits.test.ts` (statuses), PAY-09 `it.each` (applied / refunded wording) |
| STF-01 | role Front desk / Owner / Editor | PASS / DEVIATION | `app/staff/index.tsx`; test "Front desk and Owner see the count and the overdue hint; an Editor does not". DEVIATION: when there is nothing to confirm, the tile shows "· 0" with Done instead of hiding. **No platform limit: needs owner sign-off.** |
| STF-43 | pending (Front desk / Owner) | PASS | `app/staff/etransfers/index.tsx`; test "pending rows oldest first with ages and the overdue badge; the other views and empty" |
| STF-43 | confirmed / notreceived | PASS / DEVIATION | same test. DEVIATION: grouped by day, sent time instead of "marked by" (no data field), no Sample on live rows (board silent) |
| STF-43 | empty | PASS | test "no pending e-Transfers shows the empty state" |
| STF-43 | Editor | PASS | test "an Editor deep link opens STF-14" |
| STF-43 | fixture NB-9D2L | DEVIATION | NB-9D2M in mock data. Named limit: the code alphabet has no L (0018 check constraint) |
| STF-44 | pending | PASS | `app/staff/etransfers/[reference].tsx`; test "pending: full phone with tap to call; Mark as received with the deposit amount → confirmed from the server" |
| STF-44 | confirmed | PASS | same test |
| STF-44 | mismatch | PASS | test "a short amount comes back as a mismatch: the deposit stays unpaid" |
| STF-44 | notreceived | PASS / DEVIATION | test "Not received asks first, then shows what the server returned". DEVIATION: the amount dialog and the not-received confirm aren't drawn. **No platform limit: needs owner sign-off.** |
| STF-27 | Deposits section (unused, pending) | PASS | `staff/DepositsSection.tsx`; tests "STF-27: the deposit row with \"Apply to today's visit\" → STF-25 kind=deposit", "STF-27: the pending row opens STF-44; without the permissions the server sends null and the section is gone" |
| STF-27 | refund (addition) | DEVIATION | Clinic answer Q8 / D-QA-53; tests "refund (D-QA-53): Front desk refunds an e-Transfer deposit with the note; the note is required", "refund: hidden without prepay.deposit.refund" |
| STF-25 | `kind=deposit` found / done / undo | PASS | `staff/DepositApply.tsx`; tests "STF-25 kind=deposit: found → Apply deposit → done with RED- reference, \"Maria was notified\" and Undo; Undo posts and returns to found", "… Undo disappears when the server's window closes; not notified says \"They'll see it in Wallet.\"", "… a late Undo (409 UNDO_EXPIRED) hides the button and says why" |
| STF-25 | `kind=credit` | PASS | unchanged; existing redeem tests |
| STF-32 | "Pay before booking" row; Deposit section removed | PASS | `app/staff/settings/rules.tsx`; test "STF-32 row summarises prepay (Affirm off globally) and opens STF-46" |
| STF-46 | ready / changed | PASS | `app/staff/settings/prepay.tsx`; test "saves with the version; a field refusal marks the field; NO_PAYMENT_METHOD and 409 show their banners" |
| STF-46 | off | PASS | test "switched off: the form below the master switch is disabled" |
| STF-46 | role (non-Owner) | PASS | test "Front desk and Editor are denied (STF-14)" |
| NTF-05 | `ctx=deposit` | PASS | `notifications/templates.test.ts` › "NTF-05 ctx=deposit: push opens WAL-14, email \"Deposit paid: $50.00 · receipt #R-10482\" opens PAY-09"; links test "NANO-16 notification taps: …" |
| NTF-05 | `ctx=other` | PASS | existing template tests |
| NTF-13 | — | PASS | "NTF-13 e-Transfer confirmed: push and email" |
| NTF-14 | — | PASS | "NTF-14 e-Transfer not received: push and email" |
| NTF-15 | — | PASS | "NTF-15 deposit paid, not booked: push and email, opens WAL-14; follows the reminders switch" |
| NTF-16 | — | PASS | "NTF-16 staff e-Transfer to confirm: push only, opens STF-44" |

### §C remaining lines

| Gate line | Result | Note |
|---|---|---|
| Light and dark, iOS and Android, text scaling to 200 % without clipped buttons | **Not checked (device)** | D-QA-35/42: no app, emulator or device runs in this environment. Owner checks 11 and 13–17 in `OWNER-DEVICE-CHECKS.md`. Components are the shared DS ones (tokens, light/dark) used in earlier passes. |
| Copy matches the boards (amounts and email from settings / API) | PASS | Board copy asserted in the tests above; amounts and email are parameters (`i18n/en.ts`, `en.ops.ts`); the API sends them (`wallet/etransfer.ts`, `prepay.ts`) |

**Deviations without a named platform limit (needs owner sign-off):** BKG-12 credit, PAY-10 autodeposit off, STF-01 empty tile, STF-44 dialogs, WAL-06 applied row. The other NANO-16 deviations name a limit (PCI DSS, Expo Go / device support for Apple / Google Pay, no Fresha API, the code alphabet) or are additions where the board is silent (copy review).

## §D Regression

| Gate line | Result | Evidence |
|---|---|---|
| Gift card and package purchases still work (`ctx=package/gift`) | PASS | `apps/api/src/wallet/wallet.test.ts` (whole file green), `apps/mobile/src/navigation/wallet.test.tsx` |
| `prepay.enabled=false` → booking flow exactly as before | PASS | mobile "prepay off: today's copy and route, and no prepay call at all", "off: today's screen, no prepay call", "prepay off: no card and no prepay call"; API "prepay off: the hand-off answers exactly as before (id, url, expiresAt only)" |
| `prepay.enabled` defaults to false; dev-provider methods never offered outside dev/test; saving `true` with no keys and no email → 422 `NO_PAYMENT_METHOD` | PASS | `prepay.test.ts` (0018 defaults; 0021 keeps `enabled` false on real Postgres too, output above), "dev-provider methods are offered only in local development/tests; e-Transfer still works in production"; `ops.test.ts` STF-46 test (`NO_PAYMENT_METHOD`); mobile STF-46 banner test |
| Deposit methods = global ∧ `prepay.methods` ∧ provider; old `settings.deposit` migrated, not read | PASS | `prepay.test.ts` › "a method off globally is off for deposits; the deposit switch narrows further; wallets covers both", "only what the provider can really take", "applies on a database at 0017, migrating deposit.amountCAD once…" |
| QA round 5 part 1 fixes (prompt 15) still pass | PASS | full API and mobile suites green (`npm run check` above), the NANO-15 tests included |

## Needs the clinic
- Stripe secret key, publishable key and webhook signing secret (and the webhook endpoint `POST /v1/payments/webhook` in the Stripe dashboard).
- Apple Pay: Apple merchant ID (and a development / store build); Google Pay: production access.
- Klarna and Affirm enabled in the clinic's Stripe account (Canada, CAD).
- Fresha's own deposit policy set to "No policy" (or card capture only) for online bookings (client Q9: "We can't turn it off").
- Form 1B: late cancel / no-show outcome, Klarna / Affirm minimum, surcharge amount (none is built).
- e-Transfer Autodeposit confirmation for `nanobeauty7@gmail.com` (PAY-10 assumes it's on).
- Owner sign-off on the five deviations above.
- The Owner switches prepay on in STF-46 when ready (it stays off until then).

## Remaining risks
- **UX gate only (D-QA-44):** Fresha's link is public, so anyone with it can book without paying. The app can't see or attach Fresha bookings.
- **Live payments untested:** Stripe, Apple Pay, Google Pay, Klarna and Affirm are tested only with a mocked client. A first live test payment and refund with the clinic's test keys is needed before switching prepay on with card methods. e-Transfer alone works without Stripe.
- **Per-device unbooked flag:** HOM-02 "paid, not booked" ends from BKG-09 on that device. Another device still shows the card, and NTF-15 is server-side and sent once.
- **Klarna CA range assumed:** financing eligibility uses constants (Affirm from $50 CAD). Klarna's Canadian range isn't confirmed by Stripe for this account. With the clinic's $500 minimum, a $25 deposit always shows them disabled.
- The clinic's real e-Transfer address is now in the repo (migration 0021) and in the settings row. It is meant to be shown to customers (PAY-10), but it is no longer a sample.
- `tsx` can't start the API server on this machine (Node 24) or in the Node 22 container (`@nano/design-tokens` export). The built API (`tsup`, as the Docker image runs it) is unaffected. Not caused by NANO-16: `apps/api/src/web/app-js.ts` was last changed in NANO-14 (`8e1c88b`). It needs its own fix (`npm run dev -w @nano/api` uses tsx).

## Addendum: API dev server and final run
- `npx tsx src/server.ts` (the `npm run dev -w @nano/api` path) failed on Node 22/24 with "The requested module '@nano/design-tokens' does not provide an export named 'giftFaceDefault'" (pre-existing since NANO-14). Cause: `packages/design-tokens/package.json` had no `"type": "module"`, unlike `@nano/contracts`. Added it; the dev server now starts ("Server listening at http://127.0.0.1:4000", "payments":"dev").
- Final `npm run check` on the committed tree: exit 0. API `Test Files 20 passed (20)`, `Tests 301 passed (301)`; mobile `Tests: 517 passed, 517 total`; release:audit "Requirements: 164 IDs, 164 traced. Routes: 114, 0 missing." / "No secrets found in 1748 tracked files." / "Decision tables are continuous." / "No winter Vancouver wall times in tests."
