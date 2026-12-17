# QA gate: NANO-17.1

Claude Code doesn't report done until every line in A and B is true. Evidence goes in `QA-REPORT-NANO-17.1.md`. Section C is for the developer on a phone after the run; it doesn't gate the report, and Claude Code must not claim it.

## A. Checks
- [ ] `npm run check` exits 0 on Node 22 (as CI). Paste the real output.
- [ ] GitHub Actions "CI" is green on the pushed commit (link).
- [ ] `STATUS.md` has no `todo` row. Every `blocked` / `no-change` row has its reason in the report.

## B. Tests that must exist (new or updated)
- [ ] NF-71: `/book/fresha` with cached `prepay.on = false` and a 409 `PREPAY_REQUIRED` renders the not-paid branch (not a dead button).
- [ ] NF-04: sign-out and session expiry clear the booking basket; the sign-in detour keeps it.
- [ ] NF-03 / NF-50: a pending e-Transfer appears in Redeem with the warning and a disabled Apply; the API still refuses to apply it (409).
- [ ] NF-54: undo sends exactly one "Payment undone" notification with the undone reference.
- [ ] NF-85: a financed `payment_receipt` body has the charged amount and the fee clause; a 0 fee has no fee clause; deposit and full bodies are unchanged.
- [ ] NF-86: the expired PAY-11 copy is used only for requests closed by the expiry job; staff "Not received" keeps its copy; a late "Mark as received" on an expired request still becomes value.
- [ ] NF-81: `/v1/content/home` and TRT-05 list the team in seed order; the migration runs twice without change.
- [ ] NF-06: ACC-11 caption "Version 3 · Updated 13 Dec 2026" (`content.test.ts`).
- [ ] NF-84: the receipt prints `legalName` when set, `name` when not.

## C. Developer phone spot checks (after the run, Expo Go SDK 57, light and dark)
The developer re-checks these on a phone and adds one line each to the report:
- [ ] BKG-08 dead button (NF-71): with prepay switched on after the app loaded settings, "Continue to Fresha" leads to payment.
- [ ] BKG-01 short list (NF-14) and BKG-12 step 1 after a payment and on "Not sure yet" (NF-79, NF-80).
- [ ] PAY-07 cancelled has "Cancel booking" (NF-10).
- [ ] STF-25 pending e-Transfer row (NF-03/NF-50) and the Staff home count after Mark as received (NF-53).
- [ ] 200 % text: Home tiles and quick actions don't break words (NF-73); the staff header tag stays on screen (NF-74); TRT-05 step numbers fit (NF-29).
- [ ] First Home greeting (NF-83) and the team order (NF-81).
