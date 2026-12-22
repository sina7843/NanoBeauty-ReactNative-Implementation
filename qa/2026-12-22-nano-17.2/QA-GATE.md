# QA gate: NANO-17.2

Claude Code doesn't report done until every line in A and B is true. Evidence goes in `QA-REPORT-NANO-17.2.md`. Section C is for the developer on a phone after the run; it doesn't gate the report, and Claude Code must not claim it.

## A. Checks
- [ ] `npm run check` exits 0 on Node 22 (as CI). Paste the real output.
- [ ] GitHub Actions "CI" is green on the pushed commit (link). If the developer hasn't asked for a push yet, say so instead.
- [ ] `STATUS.md` has no `todo` row. Every `blocked` / `no-change` row has its reason in the report.
- [ ] `mock:load` finishes on an empty database and a second run changes nothing (paste both outputs).

## B. Tests that must exist (new or updated)
- [ ] NF-87: STF-25 opened with an NB code finds the received deposit and applies it by its instrument id.
- [ ] NF-88: «Mark as received» shows on expired and staff-marked requests, and works; a 409 shows the server's sentence.
- [ ] NF-89: `closedByExpiry` is true only for requests closed by the expiry job.
- [ ] NF-39: ended offers free their slot; the lowest free slot is used; two offers still running still give 409.
- [ ] NF-84: the email receipt with name and GST, name only, and neither.
- [ ] NF-78: NTF-15 «$50.00».
- [ ] NF-93: refund wording for `deposit`, `full` and `financed`.
- [ ] NF-67 / NF-15: no button label shrinks to fit.
- [ ] NF-99 / NF-100: both have no effect outside development.

## C. Developer phone spot checks (after the run, Expo Go SDK 57)
Add one line each to the report:
- [ ] Redeem → client with a waiting e-Transfer → Open e-Transfers → Mark as received → back: Apply is ready (NF-87).
- [ ] An expired e-Transfer can be marked as received, and the customer's Wallet shows it (NF-88).
- [ ] Dialog and Wallet buttons at 100 % and 200 % text, light and dark (NF-67, NF-15).
- [ ] STF-01, STF-44 and TRT-05 steps at 200 % text (NF-94, NF-95, NF-29).
- [ ] Home shows «Winter glow (sample)» after `mock:load` (NF-39).
