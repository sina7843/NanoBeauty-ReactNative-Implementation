# QA report: NANO-15 (QA round 5, part 1)

- Date: 2026-12-11. Brief: `qa/2026-10-29/FIX-BRIEF.md` (24 items, 4 phases). Gate: `qa/2026-10-29/QA-GATE.md`.
- Commits: pack `7dc5465`; phase 1 `6302bd3`, phase 2 `d84a2de`, phase 3 `a6bc1bf`, phase 4 `ce80253` (includes the D-QA-40 re-tag). The regression-check fix and this report are uncommitted at the time of writing.
- No app, emulator or device was run and no screenshots were taken (D-QA-35). Device checks for the owner: `qa/2026-10-29/OWNER-DEVICE-CHECKS.md`.

## Items

| Item | Phase | Status | Test |
| --- | --- | --- | --- |
| R5-HOM-1 · HOM-03 | 1 | fixed | `navigation/booking.test.tsx` › R5-HOM-1 (HOM-03 "Welcome back, Maria"; HOM-02 time-of-day greeting, mocked clock) |
| R5-BKG-1 · BKG-08 | 1 | fixed: banner and `fresha.backup.*` keys deleted, deviations row removed | `navigation/booking.test.tsx` › NG-BV-1 (no "Backup path") |
| R5-STF-1 · STF-24/26/27/25/11/28 | 1 | fixed (owner answer: Call only dials) | `apps/api/src/staff/ops.test.ts` (request detail, R5-STF-1 customers/profile, Editor 403); `apps/api/src/app.test.ts` › R5-STF-1 redactUrl; `apps/api/src/wallet/wallet.test.ts` lookup `phone`/`phoneE164`; `navigation/staffOps.test.tsx` › R5-STF-1 Call dials |
| R5-NTF-1 · NTF-04 | 2 | fixed | `apps/api/src/notifications/templates.test.ts` › R5-NTF-1; `apps/api/src/visits/visits.test.ts` › R5-NTF-1 |
| R5-AUT-1 · AUT-03/04 | 2 | fixed (owner: Back opens the dialog on both) | `navigation/auth-flow.test.tsx` › R5-AUT-1 |
| R5-DARK-1 · ACC-03/06, every Switch | 2 | fixed | `components/components.test.tsx` › R5-DARK-1 (ACC-03 test in `account.test.tsx` presses the drawn switch) |
| R5-API-1 · STF-42/41/04 | 2 | fixed: category guard in `publishRow` (every service publish path); an Owner import row whose category still waits is kept as a draft | `apps/api/src/staff/staff.test.ts` › R5-API-1 and the updated editor-import test |
| R5-STF-2 · STF-01 | 2 | fixed per owner answers (Owner: Customers under People, no Front desk section, keeps Redeem and Value lookup in the Today grid; Editors keep Home layout, Professionals, Policies) | `navigation/staff.test.tsx` › R5-STF-2 |
| R5-STF-7 · STF-23 | 2 | fixed | `navigation/staffOps.test.tsx` › R5-STF-7 |
| R5-TRT-1 · TRT-07 | 3 | fixed (OfferCard keeps 0.4) | `navigation/discovery.test.tsx` › TRT-07 (photo frame opacity 0.55) |
| R5-WAL-2 · WAL-08 | 3 | fixed (jest has no layout pass: equal cell widths and no flex are checked, not measured width) | `navigation/wallet.test.tsx` › R5-WAL-2 |
| R5-PAY-2 · PAY-01 | 3 | fixed | `navigation/wallet.test.tsx` › R5-PAY-2 |
| R5-PAY-3 · PAY-05/06/07 | 3 | fixed | `navigation/wallet.test.tsx` › R5-PAY-3 (Klarna), package → card → paid ("$1,200.00 package paid with …"), declined (no Reference) |
| R5-ACC-4 · ACC-05 | 3 | fixed | `navigation/account.test.tsx` › ACC-05 visit message ("Next appointment") |
| R5-ACC-7 · ACC-10 | 3 | fixed | `navigation/account.test.tsx` › deletion flow (check-circle, "Deletion requested") |
| R5-DS-8 · SUP-05, VIS-05, WAL-12 | 3 | fixed | `navigation/wallet.test.tsx` balance help sent (paddingTop 8); `navigation/booking.test.tsx` VIS-05 (paddingTop 72, gap 24) and NG-BV-12 (SUP-05 header hidden) |
| R5-DS-6 · AUT-03, WAL-13 | 3 | fixed | `navigation/auth-flow.test.tsx` OTP → consents ("Tick this to continue" ×2, nothing posted); `navigation/wallet.test.tsx` › R5-DS-6 |
| R5-OFR-1 · OFR-01 | 3 | fixed | `navigation/discovery.test.tsx` › R5-OFR-1 |
| R5-X-1 · STF-02/03, TRT-04/05, BKG-01 | 3 | fixed (the DS `PriceTag` still renders `$50 / {unit}`, outside this item) | `booking/booking.test.ts` › priceLabel (R5-X-1) |
| R5-API-2 · STF-09, STF-42 | 4 | fixed | `apps/api/src/staff/staff.test.ts` › R5-API-2 ("Price: $1,250 → $1,100"; "price $55 per area → $50 per area") |
| R5-NTF-2 · NTF-02 | 4 | fixed | `apps/api/src/notifications/templates.test.ts` › R5-NTF-2 |
| R5-STF-8 · STF-23 | 4 | fixed (`today.late` stays only on the STF-24 badge) | `navigation/staffOps.test.tsx` › R5-STF-8 |
| R5-STF-10 · STF-19, STF-15 | 4 | fixed | `apps/api/src/staff/ops.test.ts` › R5-STF-10 (six STF-19 strings; archived package "· 1 owner") |
| R5-DEV-3 · STF-27, STF-30 | 4 | fixed | `apps/api/src/staff/ops.test.ts` › R5-DEV-3; `navigation/staffOps.test.tsx` › R5-DEV-3 |

## Test output, last phase (`ce80253`)

### B.1 `npm run check` (host, Windows)

`npm run typecheck && npm run lint && npm run test && npm run config:check -w @nano/mobile && npm run release:audit`. Tails as logged:

```text
 RUN  v4.1.11 D:/CLaude/NanoBeauty-ReactNative-Implementation/apps/api

 Test Files  15 passed (15)
      Tests  224 passed (224)
   Start at  03:52:07
   Duration  249.92s (transform 484ms, setup 0ms, import 3.69s, tests 244.26s, environment 1ms)
```

```text
PASS src/staff/pushLink.test.ts
A worker process has failed to exit gracefully and has been force exited. This is likely caused by tests leaking due to improper teardown. Try running with --detectOpenHandles to find leaks. Active timers can also cause this, ensure that .unref() was called on them.

Test Suites: 45 passed, 45 total
Tests:       445 passed, 445 total
Snapshots:   0 total
Time:        18.31 s
Ran all test suites.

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

Generated by `node scripts/audit-coverage.mjs`. Requirements: 164 IDs, 164 traced. Routes: 108, 0 missing.
No secrets found in 1721 tracked files.
Decision tables are continuous.
No winter Vancouver wall times in tests.
```

The jest "worker process has failed to exit gracefully" line is a known open-handle warning; all suites passed.

### B.2 API tests on Node 22 (Docker)

The gate's command, run in a copy so the host `node_modules` stays untouched. Image `node:22-bookworm-slim`, Node 22.24.0. Its ICU time-zone data is **2026e**, newer than the 2026c the gate names (the image ships a newer tzdata; nothing pins 2026c). The API tests don't depend on a rule change between 2026c and 2026e.

| Phase | Commit | API result |
| --- | --- | --- |
| 1 | `6302bd3` | 216 passed |
| 2 | `d84a2de` | 219 passed |
| 3 | `a6bc1bf` | 219 passed |
| 4 | `ce80253` | Test Files 15 passed (15), Tests 224 passed (224), Duration 267.22s |

### After the regression fix (uncommitted)

The fix below touched only `apps/api/src/notifications/templates.ts` and its test. Run afterwards on the host: `npm run typecheck` (clean), `npm run lint -w @nano/api` (clean), `npx vitest run src/notifications/templates.test.ts src/visits/visits.test.ts` → Test Files 2 passed (2), Tests 31 passed (31). The full `npm run check` and the Docker run were not repeated after this one-line change.

## Regression check (QA-GATE §D)

Method: every shared file changed in `7dc5465..HEAD` was grepped for consumers across `apps/`, `packages/` and `scripts/` (including the web pages in `apps/api/src/web`); the boards were opened for the states that path renders and the code path was re-read per state.

### Real issue found and fixed

| Shared file | Issue | Fix | Test |
| --- | --- | --- | --- |
| `apps/api/src/notifications/templates.ts` (`INBOX.visit_request_cancel_done`, R5-NTF-1) | ACC-04/05 re-render stored notifications at read time from the row's saved `data` (`account/routes.ts` `toItem`). Rows queued before R5-NTF-1 carry no `service`, so the in-app copy would read "Your undefined visit is cancelled." for any cancel notice already in a database (for example the owner's test API). | Body uses `Your ${service} visit` only when `service` is present, otherwise "Your visit is cancelled. … Reference REQ-…". New rows are unchanged. | `templates.test.ts` › R5-NTF-1, extra assertion: `INBOX.visit_request_cancel_done({ reference: 'REQ-0', visitId: 'v0' }).body === 'Your visit is cancelled. Reference REQ-0.'` |

### Shared files and consumers

| Shared file / change | Consumers (grep) | Boards / states re-read | Result |
| --- | --- | --- | --- |
| `components/Field.tsx` Switch: drawn `.nb-switch` instead of `RNSwitch` (R5-DARK-1) | `account/notifications.tsx` (ACC-03, incl. locked "Booking messages"), `account/privacy.tsx` (ACC-06), `dev/index.tsx`, `components/StaffKit.tsx` (settings toggle row), `staff/campaigns/[id]`, `staff/gift-cards/[id]` (Void dialog refund switch), `staff/home-layout.tsx`, `staff/media.tsx` (×2), `staff/packages/[id]`, `staff/professionals/[id]` (×2), `staff/services/[id]`, `staff/settings/clinic.tsx`, `staff/settings/rules.tsx` (in a Sheet), `staff/support-content/[id]` | ACC-03 (locked + 3 switches, offers off), ACC-06, STF-03, STF-06, STF-16, STF-18, STF-22, STF-31, STF-32, STF-34, STF-36, STF-10 (route → board from `routes.json`) | OK. Props API unchanged (`label`, `detail`, `value`, `onValueChange`, `disabled`, `locked`); every caller passes a boolean `value` and a `(v: boolean)` handler, which now receives `!value`. Locked branch is byte-for-byte unchanged ("Always on" + lock icon, no switch role). Disabled: row dims at `OPACITY_DISABLED` as before and `FocusPressable` is `disabled`. Hit area 52 wide, 32 + 2×8 slop = 48. No test fired the old `valueChange` event. Screen-reader announcement and Reduce Motion → owner device checks. |
| `components/Status.tsx` PhotoFrame `dimOpacity` (R5-TRT-1) | `treatments/[id].tsx` (TRT-07, passes 0.55), `components/Discovery.tsx` OfferCard (`dimmed={inactive}`, default) and every undimmed PhotoFrame | TRT-07, OFR-01 expired/paused cards | OK. Default stays `OPACITY_DISABLED` 0.4, so OfferCard is unchanged. |
| `components/press.tsx` `OPACITY_UNAVAILABLE` | `treatments/[id].tsx` only | TRT-07 | OK (new constant only). |
| `booking/summary.ts` `priceLabel` perUnit (R5-X-1) | `book/service.tsx` (BKG-01 rows + BookingSummary lines via `summarize`), `staff/services/index.tsx` (STF-02), `staff/services/[id]` (STF-03 summary), `treatments/search.tsx` (TRT-04), `treatments/[id].tsx` related rows (TRT-05), `staff/readable.ts` (STF-09 / history price values) | TRT-05 "From $50 per area", STF-02 "from $50 per area", BKG-01 | OK. Other price kinds unchanged. Note: the BKG-01 board itself prints "From $50 / area" while TRT-05 and STF-02 print "per area"; the brief chose one wording → owner device check. |
| `i18n/en.ts` | Added `home.welcomeBack`, `pay.paid.kind.*`, `pay.cancelled.bodyNoProvider`, `aut.consents.required`, `offer.paused.bodyPackages`; changed `pay.paid.body` (+`{kind}`), `pay.cancelled.body` (+`{provider}`); removed `fresha.backup.*` | HOM-02/03, PAY-05/07, AUT-03, OFR-01, BKG-08 | OK. `pay.paid.body` and `pay.cancelled.body` have one consumer each (`pay/status.tsx`), both pass the new params; `order.kind` is `package`/`gift`, matching the two kind keys. `fresha.backup` has no consumer left. `pass.upcoming` is still used (VIS-01 `(tabs)/visits.tsx:175`); only ACC-05 dropped it. |
| `i18n/en.ops.ts` | Added `today.callBack`, `today.inside`; removed `req.callTitle`, `req.callBody` | STF-23, STF-24 | OK. `today.late` is still used (STF-24 badge, `staff/requests/[id].tsx:105`); `req.call*` has no consumer. |
| HOM-03 greeting (round-4 regression) | `(tabs)/home.tsx` | HOM-02 "Good morning, Maria", HOM-03 "Welcome back, Maria" | OK. `home.welcomeBack` is shown exactly when `lastVisit` is set, the same condition that renders the Last visit card (no upcoming visit, a completed past one, sync connected); otherwise the time-of-day greeting. |
| BKG-08 banner (round-4 regression) | `book/fresha.tsx` | BKG-08 `mode_handoff` (no banner) / `mode_inapp` (banner) | OK. Banner gone; the route is hand-off only in v1 (`routes.json`), so the in-app variant never shows. |
| `auth/OnboardingGate.tsx` `useLeaveSignUp().ask` | `auth/consents.tsx`, `auth/profile.tsx` (header Back), Android Back handler unchanged | AUT-03, AUT-04 | OK. Swipe stays off; Back and system Back open the same "Leave sign-up?" dialog. |
| `apps/api/src/notifications/templates.ts` | `visit_request_cancel_done` (sent from `visits/routes.ts` request flow; re-rendered by `account/routes.ts` inbox), `NTF-02.reminder` sms | NTF-04, NTF-02, ACC-04/05 | Issue found and fixed (see above). NTF-02 push body unchanged ("Free changes end on …"); only the sms drops the leading "on ". |
| `apps/api/src/visits/routes.ts` notify data (+`service`, `depositAmount`) | All request-outcome templates (`visit_request_*`) get the extra keys | NTF-03/04 | OK. Extra data keys are ignored by the other templates. |
| `apps/api/src/staff/routes.ts` `publishRow` category guard, `catId` draft categories, `priceText` | Service publish (STF-03/40 confirm), approval approve (STF-09), import publish/submit (STF-42); `priceText` → STF-09 change lines, STF-42 rows | STF-04, STF-08/09, STF-41/42 | OK. Every existing category has `published_at` (migration `0008` backfills; the only other inserts are STF-04 and import, both set it for publishers), so live services keep publishing. `priceText` keeps "from " lower case and the stored unit. |
| `apps/api/src/staff/entities.ts` promo / package subtitles | STF-19 list, STF-15 archived | STF-19 (six states), STF-15 | OK (tested). |
| `apps/api/src/staff/ops.ts` full phone + `phoneE164`, `lastMessageId` | `staff/requests/[id]` (STF-24 Call uses `phoneE164`), `staff/customers/index.tsx` (STF-26), `staff/customers/[id]` (STF-27, Messages → `/staff/inbox/:id`, id is the `support_questions` id the thread route reads), match check (STF-28) | STF-24, STF-26, STF-27, STF-28, STF-30 | OK. Match compare passes the formatted number into the internal `phoneMasked` field of `matchCompare.ts` (name only; STF-28 wants the full number). |
| `apps/api/src/wallet/routes.ts` lookup `phoneMasked` → `phone` + `phoneE164` | `staff/ValueFinder.tsx` (STF-11, STF-25); whole-repo grep incl. `scripts/` and `apps/api/src/web` | STF-11, STF-25 | OK. No consumer of the lookup's `phoneMasked` remains. The remaining `phoneMasked` hits are the Team contract (`packages/contracts/src/staff.ts`, `staff/team/*`, kept masked by the brief) and the internal `matchCompare` argument. |
| `apps/api/src/app.ts` `redactUrl` | Fastify request log serializer and error capture (`app.ts:97`, `:147`) | n/a | OK. The mobile search calls `/v1/staff/customers?q=…` and lookup `/v1/staff/lookup?phone=…`, both redacted; `code=` and other paths unchanged (tested). |
| `packages/contracts/src/staffOps.ts`, `wallet.ts` | `requestDetailSchema`, `customerRowSchema`, `customerProfileSchema` (mobile staff screens above), `lookupResponseSchema` (ValueFinder, wallet tests) | as above | OK. New fields are required strings; every API producer sets them (typecheck + API tests). |

Not settled from code, moved to `OWNER-DEVICE-CHECKS.md`: Switch with VoiceOver/TalkBack and Reduce Motion, Switch on staff screens, Call on a device without a dialer (`Linking.openURL` would reject), BKG-01 "per area" wording against its board, PAY-05/07 copy.

## `docs/deviations.md` changes (`git diff 7dc5465..HEAD -- docs/deviations.md`)

### Rows removed

| Row | Item |
| --- | --- |
| BKG-08 "Backup path" | R5-BKG-1 |
| AUT-03, AUT-04 Back (replaced by a Copy review row, below) | R5-AUT-1 |
| TRT-07 photo | R5-TRT-1 |
| STF-27 Messages | R5-DEV-3 |
| HOM-03 dropped from the "HOM-02 / HOM-03 signed-in Home" greeting sentence (row kept, greeting now HOM-02 only) | R5-HOM-1 |

### Rows rewritten

| Row | Item | Change |
| --- | --- | --- |
| STF-24 hand-off mode | R5-STF-1 | "'Call' asks for confirmation…" sentence dropped; cites D-QA-39 |
| STF-01 | R5-STF-2 | Owner has no Front desk section; Customers under People; Redeem / Value lookup placement |
| STF-42 import | R5-API-1 | "An Editor's import skips rows whose category doesn't exist yet" removed |
| STF-23 Today | R5-STF-7 | Now "With a Fresha read-back, hand-off Today also lists the visits Fresha reports"; Copy review |
| ACC-10 | R5-ACC-7 | "'Requested' uses the hourglass state;" removed |
| OFR-01 paused | R5-OFR-1 | Narrowed to campaigns that don't target packages |

### Rows added (Copy review)

| Row | Item |
| --- | --- |
| AUT-03, AUT-04 Back: Back asks "Leave sign-up?" before signing out | R5-AUT-1 |
| PAY-05 package / gift wording (and PAY-07 provider) | R5-PAY-3 |
| AUT-03 required consent error ("Tick this to continue") | R5-DS-6 |

### D-QA-40 re-tag

Counted with `grep -c` on `docs/deviations.md`: 62 rows tagged "D-QA-32: kept (reason)" at `2e0c4fb` and still 62 at the start of this round (`7dc5465`), matching `D-QA-32-KEPT-ROWS.md`.

| Group (`D-QA-32-KEPT-ROWS.md`) | Rows | Outcome |
| --- | --- | --- |
| A. Missing data, vendor or hosting | 13 | 12 re-tagged "Waiting for data (D-QA-40)"; 1 (STF-23 Today) rewritten by R5-STF-7 instead |
| B. Buildable as the board shows | 17 | 16 left "D-QA-32: kept (reason)" for part 2; 1 (TRT-07 photo) removed by R5-TRT-1 |
| C. Closest truthful copy | 6 | 6 re-tagged "Owner accepted (D-QA-40)" |
| D. Extra behaviour / edge state | 25 | 25 re-tagged "Owner accepted (D-QA-40)" |
| E. No board yet | 1 | 1 left "D-QA-32: kept (reason)" |

At `HEAD`: 17 "D-QA-32: kept" (16 B + 1 E), 12 "Waiting for data (D-QA-40)", 31 "Owner accepted (D-QA-40)"; 17 + 12 + 31 + 1 rewritten + 1 removed = 62.

## Not done, and why

- No app, emulator or device runs, no screenshots (D-QA-35). Owner list: `OWNER-DEVICE-CHECKS.md`.
- The DS `PriceTag` component still renders "$50 / {unit}" as in the design-system bundle; R5-X-1 covers `priceLabel` only.
- R5-STF-2: placing the Owner's Redeem and Value lookup tiles in the Today grid is an interpretation of the owner's answer ("keep them") since their Front desk section is hidden; flagged in the device checks.
- R5-WAL-2: jest has no layout pass, so the WAL-08 test checks equal cell widths and no `flex`, not the measured four-column width.
- Docker used tz 2026e, not 2026c (see B.2).
- The full `npm run check` and the Docker run were not repeated after the one-line regression fix; the affected API test files, typecheck and API lint were.
- Not pushed and not committed (the session runs unattended; the owner commits).

## Final run after the regression fix
The regression check's fix to `visit_request_cancel_done` (older cancel notices without a stored treatment name) was followed by a full re-run on the final tree:

- `npm run check`: exit 0. API `Test Files  15 passed (15)`, `Tests  224 passed (224)`; mobile `Tests: 445 passed, 445 total`; config check ok; release:audit "Requirements: 164 IDs, 164 traced. Routes: 108, 0 missing." / "No secrets found in 1721 tracked files." / "Decision tables are continuous." / "No winter Vancouver wall times in tests."
- Docker `node:22-bookworm-slim` (Node 22.24.0, tz 2026e): API `Test Files 15 passed (15)`, `Tests 224 passed (224)`, duration 265.51s.
