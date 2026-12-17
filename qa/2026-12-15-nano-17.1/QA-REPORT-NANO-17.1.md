# QA report: NANO-17.1

Commits on top of `8001d68`: A `9c4776d`, B `603cb10`, C `855feda`, D `af4c9d7`, E `0c26d60`, F `70b727e`.

GitHub Actions: https://github.com/sina7843/NanoBeauty-ReactNative-Implementation/actions/runs/50104418103 (commit ea3d8ce, green)

## STATUS counts (`STATUS.md`, 82 items)
| Status | Count |
|---|---|
| done | 77 |
| no-change | 4 |
| blocked | 1 |
| todo | 0 |

## Blocked
- **NF-16** (12D HIFU real length, TRT-05 / PAY-12): needs the clinic to confirm the real session length. The seed has `duration_min` 10 while the labels say "10 to 60 min" and the facts "15 to 45 min"; 8 of the 10 range-priced services store only the low end of their range. Nothing was changed because any value would be a guess.

## No-change
- **NF-65** (WAL-14 refunded states c06/c09): decided by D-QA-85. A refunded deposit opens the PAY-09 receipt, so the states are dropped from the board. Traceability note added.
- **NF-17** (WAL-14 plan=full "Paid on" time, to verify): the check passed, so nothing changed.
- **NF-56** (Home content after a change outside Home layout, to verify): the Home query is stale after 5 min and refetches on foreground (`focusManager` in `lib/network.ts`), so the check passed.
- **NF-68** (STF-25 package redeem as Owner): decided by D-QA-84. Redeem keeps CUSTOMER, "Sessions to use" and "Visit reference (optional)"; design adds them to the board.

## Owner decisions and assumptions flagged by the batches
- NF-79: the title reads "1. Your payment is saved". The "1." is not in the decision text; it matches the other step titles.
- NF-62: the "Booked, but not showing yet" screen (BKG-09 c03) is not drawn. The API never returns `notvisible`, so it would be a guess. The deviation row was retired.
- NF-51: "Paying over time" is used, not "Paid over time", to keep one word for financed across Wallet and staff.
- NF-52: the details card is dropped for deposits too.
- NF-67: dialog buttons shrink below 1.3x text and wrap at larger sizes.
- NF-50: a typed link `/staff/redeem?kind=deposit&...` showing "Link not found": the cause was not found.
- NF-83: the first-Home flag is stored per device in AsyncStorage.
- NF-35: only the HOM-02 hours use "10 am to 6 pm".
- NF-84: `legalName` and `gstNumber` ship empty. Migration 0026 clears the name that the import copied.
- PAY-11: the pending icon is shown after the expiry job (assumption: no board for this state).
- Dev-only tester pages exist for Klarna/Affirm and for refunds. They are served only with `APP_ENV=development`.
- Batch E: NF-73 uses `fontScale >= 1.5` (one column; quick actions 2x2). New tokens: `opacity.grabber` and `sizeLocal.topBar` in `packages/design-tokens/src/local.ts`, `inputType` in `theme/fonts.ts`. Batch E has no new customer copy.
- Batch F: `prompts/requirements-traceability.json` does not list WAL-14 c06/c09, so it is unchanged. The note went on the `REQUIREMENTS_TRACEABILITY.md` PREPAY 07 row. Deviation rows retired: BKG-09 "Booked, but not showing yet" (NF-62) and STF-43 not received (NF-66 now matches the board). Deviation rows added for D-QA-79, 82, 84, 85 and 86.
- QA-GATE B lists NF-06 under `content.test.ts`. The ACC-11 caption is rendered by the mobile screen, so the test is in `apps/mobile/src/navigation/discovery.test.tsx`.

## Commands (real output)
`npm run check` (Node as on this PC, from PowerShell; exit code 0). It ran typecheck, lint, all tests, `config:check` and `release:audit` once at the end.
```
API (vitest):    Test Files  25 passed (25)   Tests  385 passed (385)
Mobile (jest):   Test Suites: 60 passed, 60 total   Tests: 709 passed, 709 total
Design tokens:   Design tokens match the handover export.
release:audit:   Requirements: 164 IDs, 164 traced. Routes: 118, 0 missing.
                 No secrets found in 2082 tracked files.
                 Decision tables are continuous.
                 No winter Vancouver wall times in tests.
exit=0
```
The API suite passed at the default 5000 ms timeout, so no `--testTimeout` rerun was needed. The `console.error` lines in the mobile log come from tests that expect an error boundary.

## QA-GATE section A
- [x] `npm run check` exits 0 (above).
- [x] GitHub Actions green: https://github.com/sina7843/NanoBeauty-ReactNative-Implementation/actions/runs/50104418103
- [x] `STATUS.md` has no `todo` row; every blocked / no-change row has its reason above.

## QA-GATE section B (test names)
- [x] NF-71: `prepay.test.tsx` "NF-71: cached prepay.on=false and a 409 PREPAY_REQUIRED renders notpaid, not a dead button".
- [x] NF-04: `apps/mobile/src/auth/basketReset.test.tsx` "sign-out clears the basket", "a session the server ended clears the basket", "the sign-in detour keeps the basket".
- [x] NF-03 / NF-50: `staffPrepay.test.tsx` "NF-03 / NF-50 / NF-51: Redeem → client lists the waiting e-Transfer … a disabled \"Apply deposit\""; the API refusal is in `payWays.test.ts` "409 ETRANSFER_PENDING while sent but not received; once marked received it applies like any prepayment".
- [x] NF-54: `payWays.test.ts` "NF-54 (D-QA-81): Undo sends exactly one \"Payment undone · RED-…\" naming the undone apply; the earlier messages stay".
- [x] NF-85: `payWays.test.ts` "pay over time with Klarna: $1,064.15 …" (financed body with the fee clause) and "NF-85: a financed message without a fee has no fee clause; deposit and full messages are unchanged".
- [x] NF-86: `prepay.test.tsx` "expired by the expiry job (NF-86): the NTF-14 words, \"Pay another way\" → PAY-12" and "marked not received by staff (NF-86): keeps today's text"; `etransfer.test.ts` "NF-86: a late \"Mark as received\" on an expired e-Transfer still becomes value".
- [x] NF-81: `clinicImport.test.ts` "live after the import (D-QA-64) …" (Naz, Maria, Anna, Ati in `/v1/content/clinic` and `/v1/content/home`, then migration 0027 run again).
- [x] NF-06: `discovery.test.tsx` "ACC-11 (NF-06): policy caption reads \"Version 3 · Updated 13 Dec 2026\", and a saved copy is labelled when offline".
- [x] NF-84: `payV2.test.tsx` "NF-84: PAY-09 prints the clinic name when no registered name is set" and "NF-84: PAY-09 prints the registered business name and GST number when set".

## QA-GATE section C
This is the developer's phone check (Expo Go SDK 57, light and dark). It was not run and is not claimed.
