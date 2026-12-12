# QA gate: NANO-16.1

Claude Code doesn't report done until every line below is true, with the evidence in `QA-REPORT-NANO-16.1.md`.

## A. Tests and CI
- [ ] `npm run check` exit 0 on Node 22 (as CI), real output pasted.
- [ ] GitHub Actions "CI" green on the pushed commit (link).
- [ ] No test expects a winter (UTC-8) Vancouver wall time; the audit check catches the pattern used in F1.

## B. Fixes (a test for each where the code allows)
- [ ] F2 to F11: each fixed, with the test name or, for pure layout (F8, F10), the component and a note.
- [ ] F12 to F16: each new board state built and covered by a mobile test.
- [ ] F17: each "already built" state checked against its v1.3.1 board: PASS, or fixed.
- [ ] S1 to S5 fixed.

## C. Boards
- [ ] Every state in `reference/design-v1.3.1-prepay/CHANGES.md`: PASS or DEVIATION with a named platform limit.
- [ ] `docs/deviations.md`: the rows these boards now draw are removed; the five NANO-16 owner sign-off rows updated per D-QA-56.

## D. Regression
- [ ] With `prepay.enabled=false` booking is exactly as before (BKG-01 → BKG-12 → BKG-08, today's copy).
- [ ] Package and gift card purchase (PAY-01 → PAY-02 → PAY-05) still label the order correctly after F2.
- [ ] Staff screens that use `StaffScreen` footers still fit on a 390×844 phone and in the tablet two-column layout after F8.
