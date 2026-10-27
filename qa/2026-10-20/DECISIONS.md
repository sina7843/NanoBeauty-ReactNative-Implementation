# QA round 4 decisions (owner, 20 Oct 2026)

Binding for NANO-14. They add to D-QA-01…31 (`qa/2026-10-10/DECISIONS.md`, `qa/2026-10-19/DECISIONS.md`).
Copy every row into the repo-root `DECISIONS.md` table (no blank lines). Never delete a row; mark it superseded.

| ID | Decision | Effect on the code |
| --- | --- | --- |
| D-QA-32 | **The board wins over team-made decisions and deviation rows that the owner never approved.** Where a D-N13-* decision or a `docs/deviations.md` row makes the build differ from a board without an owner answer, build what the board shows. Only where the data truly doesn't exist, keep the closest truthful version and record a "Copy review" row in `docs/deviations.md`. States with no board at all (edge/error states) may get short new copy in the house style, also listed under "Copy review". | Items marked `unapproved-deviation`: R4-PAY-2, R4-PAY-10, R4-ENT-3, R4-BKG-6, R4-STF-14, R4-STF-4. Correct or supersede the affected D-N13 rows (e.g. D-N13-12, D-N13-18). |
| D-QA-33 | **Editors can create, rename and move categories (STF-04) as drafts.** The drafts go live after Owner approval, with the same governance as services: the STF-08/09 approvals queue and the audit log. The board's Editor view is the target. | API: category drafts and submit for the Editor role, publish for the Owner. App: STF-04 for Editors shows the board's actions, with no PermissionNotice. Tests for both roles. Item R4-STF-4. |
| D-QA-34 | **Requests in hand-off mode:** staff change or cancel the visit in Fresha, then tap **Mark as done**. The server records it and, once the Fresha read-back confirms the change, sends the customer NTF-03 "Your change was made" (or the NTF-04 cancel notice), de-duplicated with the read-back. A separate **Close without a message** closes a request settled by phone, with no customer notice. | Item R4-STF-1 (NG-API-2 merged into it). Tests: submitted → done in hand-off sends exactly one notice after the read-back; close-without-message sends none. |
| D-QA-35 | **Claude Code doesn't run the app, an emulator or a device, and takes no screenshots.** The owner brings the app up and does all device testing. QA in NANO-14 means matching the code against the boards and the design system, row by row, so nothing is missed (`QA-GATE.md`). Unit and integration tests (`npm run check`) still run as usual. | Anything that can only be confirmed on a running device goes to `qa/2026-10-20/OWNER-DEVICE-CHECKS.md` with exact steps. |
| D-QA-36 | **Evidence is code evidence.** Every PASS row in `SCREEN-CHECKLIST.md` names the file:line of the route and the key components, so the owner's reviewer can re-check the match independently. A row with no evidence counts as UNCHECKED. | QA-GATE §C, §E. |

## Decisions taken during NANO-14

| Date | ID | Decision | Reason | Affected items |
| --- | --- | --- | --- | --- |
| 2026-10-27 | D-QA-37 | Web pages (WEB-01…04): brand font then only the generic keyword (serif / sans-serif); no named system-font fallback (D-QA-02 stands). | Owner answer to Q-R4-1 in the NANO-14 chat. | R4-ACC-3 |
