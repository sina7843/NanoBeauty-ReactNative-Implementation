# QA round 3 decisions (owner, 19 Oct 2026)

Binding for NANO-13. They add to `qa/2026-10-10/DECISIONS.md` (D-QA-01…10 still apply) and override
older text in `CLAUDE.md`, `docs/deviations.md`, `DECISIONS.md` and the design-system README where
they conflict.

**Keeping this file current:** NANO-13 copies every row below into the repo-root `DECISIONS.md` table
(same date, ID in the Decision column, no blank lines inside the table). Any new decision or documented
assumption taken while fixing goes BOTH into repo `DECISIONS.md` and into "Decisions taken during
NANO-13" at the end of this file. Never delete a row; mark it superseded.

| ID | Decision | Effect on the code |
| --- | --- | --- |
| D-QA-11 | **Prices show whole dollars without cents** ("From $250", "$95", "$1,250"). Cents appear only when the amount is not a whole dollar ("$49.50"). The screen boards win over the design-system README's "$1,250.00". | `apps/mobile/src/i18n/format.ts` money formatter: `minimumFractionDigits: 0` for whole amounts, 2 otherwise. Same rule in API-rendered text (notifications, web pages, receipts). Receipts/ledger may keep cents only if the board for that screen shows cents (check PAY-09, WAL-06). Item NG-FE-4. |
| D-QA-12 | **Promo codes stay check-only.** OFR-03 validates a code and explains it; the discount is applied at the clinic, not to in-app purchases. | Keep current behaviour (API-8). Make sure `docs/deviations.md` has a correct row for it and OFR-03 copy never promises an in-app discount. |
| D-QA-13 | **British Columbia time follows the official tz data** (America/Vancouver on permanent UTC−7 from November 2026). | Fix tests and fixtures so no test depends on the runtime's tz version: assert instants in a zone whose rules are stable, or compute the expected string with the same `Intl` call. `npm run check` must pass on Node 22 (tz 2026c) AND Node 24 (tz 2025b/c). Item NG-X-1, NG-DOC-7. |
| D-QA-14 | **ST-25 is in scope now.** Build the API endpoints and STF-38 actions "Resend invite" (invited member) and "Give access again" (removed member), permission-checked and audited like the other team actions. | Items NG-ST-25-open, N-SEL-17. Add tests. |
| D-QA-15 | **In-app booking stays gated (D33).** BKG-02…07, BKG-11, VIS-03, VIS-04 and MOT-02 are not built in this pass because no booking provider is chosen. They are excluded from the 100 % gate and listed as `GATED` in `SCREEN-CHECKLIST.md`. Every hand-off-mode variant of the other booking/visit boards IS in scope. | No code for the gated screens. Keep the routes unreachable. |
| D-QA-16 | **Live chat is out of scope** (owner, round 2; requirements v1.2 list it out of v1). **Customer profile photo** is not in the boards or requirements; it is not part of this pass unless the owner adds boards for it. Do not add either. | — |
| D-QA-17 | **A documented deviation only counts if it is still true and still needed.** Rows that describe something that has since shipped, or that defer to a milestone that is done (e.g. HOM-02 "Your value / care reminder / Messages bell — NANO-05/06"), are out of date: build the board version and delete or correct the row. | Items NG-DOC-3, N-ENT-2/3/4 and any row QA finds out of date. |
| D-QA-18 | **Definition of done = the QA gate** in `qa/2026-10-19/QA-GATE.md`: every in-scope board and every state reaches PASS (or an owner-approved deviation), plus all automated checks green. A ticked checkbox without evidence does not count. | Follow QA-GATE.md at the end of the session. |

## Decisions taken during NANO-13

| Date | ID | Decision | Reason | Affected items |
| --- | --- | --- | --- | --- |
