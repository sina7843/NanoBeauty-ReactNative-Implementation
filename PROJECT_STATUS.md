# Nano Beauty Project Status

Mark a prompt complete only after implementation is reviewed, relevant checks pass, and the status change is committed with that prompt.

## Implementation prompts
- [x] NANO-00
- [x] NANO-01
- [x] NANO-02
- [x] NANO-03
- [x] NANO-04
- [x] NANO-05
- [x] NANO-06
- [x] NANO-07
- [x] NANO-08
- [x] NANO-09
- [x] NANO-10
- [x] NANO-11

## QA fix passes
- [x] NANO-12 — QA round 1 fix pass (`qa/2026-10-10/FIX-BRIEF.md`, commit `abdfedb`; per-ID record in `qa/2026-10-10/STATUS.md`)
- [x] NANO-13 — QA rounds 2 and 3 fix pass (`qa/2026-10-19/FIX-BRIEF.md`): all 188 items worked (phases 1–5); its QA gate is replaced by the round-4 gate below (NG-DOC-9)
- [x] NANO-14 — QA round 4 fix pass (`qa/2026-10-20/FIX-BRIEF.md`, 92 items) and the conformance gate (`qa/2026-10-20/QA-GATE.md`): 616 checklist rows, FAIL 0, UNCHECKED 0; report `qa/2026-10-20/QA-REPORT.md`; device checks for the owner in `qa/2026-10-20/OWNER-DEVICE-CHECKS.md` (D-QA-35)
- [x] NANO-15 — QA round 5 part 1 (`qa/2026-10-29/FIX-BRIEF.md`, 24 items in 4 phases, commits `6302bd3`, `d84a2de`, `a6bc1bf`, `ce80253`): all 24 fixed, deviations re-tagged per D-QA-40, regression check (QA-GATE §D) done; report `qa/2026-10-29/QA-REPORT.md`; device checks for the owner in `qa/2026-10-29/OWNER-DEVICE-CHECKS.md` (D-QA-35)
- [x] NANO-16 — pay before booking (`prompts/16-pay-before-booking.md`, design v1.3, 8 phases: commits `7e45a56`, `d8ac6d6`, `32a12f5`, `446405f`, `faa4317`, `7ced1f7`, `2119efb`, `de6a192`, `c191059` and the finish commit): 27 boards built (12 open deviations in `docs/deviations.md`, 5 need owner sign-off); clinic answers applied as setting values by `0021_clinic_prepay_values.sql`, prepay stays off until the Owner switches it on (D-QA-54); report `qa/2026-12-10-prepay/QA-REPORT-NANO-16.md`; device checks for the owner in `qa/2026-12-10-prepay/OWNER-DEVICE-CHECKS.md` (D-QA-35); live payments wait for the clinic's Stripe keys
- [ ] NANO-17 — QA round 5 part 2 (`qa/2026-10-29/PART-2-SCOPE.md`): waits for clinic data

## Current work
- Active item: none. Next eligible: none until clinic data arrives (`NANO-17`, round 5 part 2). Owner device runs before the client demo: `qa/2026-10-29/OWNER-DEVICE-CHECKS.md` and `qa/2026-12-10-prepay/OWNER-DEVICE-CHECKS.md`. Clinic to supply for NANO-16: Stripe keys and webhook, Apple merchant ID, Google Pay production access, Klarna/Affirm enablement in Stripe, Fresha deposit policy "No policy", Form 1B answers, e-Transfer Autodeposit confirmation.
- Last completed item: `NANO-16` (2026-12-11, pay before booking); before it `NANO-15` (2026-12-11, QA round 5 part 1), `NANO-14` (2026-10-27), `NANO-13` (2026-10-20) and `NANO-12` (2026-10-11)
- Release blockers (external): Expo/EAS account and project ID, Apple Developer and Google Play accounts, official app IDs, hosted API and link domain, privacy/terms/support URLs, App Review demo sign-in values, device QA. Open: reminder sender decision (E6; Fresha by default), push/email/analytics/crash vendors (E5) and the EAS project ID for push tokens, deep-link domain and universal/app links, payment provider and merchant accounts (R03, A5; dev provider until then), Expo SDK patch updates flagged by expo-doctor, legal review of deletion/retention wording and export fulfilment process, deletion web page host (NANO-11), Fresha prefill/read-back and booking URL (E2; app shows "not synced" states), real clinic content and photo rights (C5, R07), clinic hours/phone/parking (C7), terms/privacy text (R1), SMS vendor (E3), old-app export (C3), on-device smoke test, app IDs, API hosting, EAS account.
