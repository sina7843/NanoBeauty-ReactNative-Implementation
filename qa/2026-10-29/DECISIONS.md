# QA round 5 decisions (owner, 28–29 Oct 2026)

Binding for NANO-15 (part 1) and NANO-17 (part 2). They add to D-QA-01…37 (`qa/2026-10-10`, `qa/2026-10-19`, `qa/2026-10-20` DECISIONS.md).
Copy every row into the repo-root `DECISIONS.md` table (no blank lines). Never delete a row; mark it superseded.

| ID | Decision | Effect on the code |
| --- | --- | --- |
| D-QA-38 | **Round 5 runs in two parts.** Part 1 (NANO-15) is the short list in `qa/2026-10-29/FIX-BRIEF.md`: the High item, the regressions, the important Medium items and small items that show in a client demo. Part 2 (NANO-17) is everything else in the round 5 report plus the clinic's real data, in one pass after the owner's client meeting. | Fix only the FIX-BRIEF items in NANO-15. Don't start Part 2 items (`qa/2026-10-29/PART-2-SCOPE.md`), even if they look small. |
| D-QA-39 | **Staff see the client's full mobile number.** As on STF-24, STF-26 and STF-27: staff screens show the full number and Call phones the client. Masking stays in audit and request logs. | Item R5-STF-1. |
| D-QA-40 | **The 62 rows tagged "D-QA-32: kept (reason)" in `docs/deviations.md`.** Group B (17 rows: buildable, the board wins) is built as the board shows, in Part 2, except the ones in the Part 1 FIX-BRIEF. Group A (13: needs clinic or vendor data) stays until the data arrives. Groups C (6: closest truthful copy) and D (25: additions where the board is silent) are **accepted by the owner**. Group E (biometrics) waits for a design. Grouping: `qa/2026-10-29/D-QA-32-KEPT-ROWS.md`. | Part 1: re-tag the C and D rows in `docs/deviations.md` from "D-QA-32: kept (reason)" to "Owner accepted (D-QA-40)", and the A rows to "Waiting for data (D-QA-40)". Leave B rows for Part 2 unless the FIX-BRIEF removes them. |
| D-QA-41 | **Expo SDK stays on 57** for now. | No upgrade in NANO-15, NANO-16 (pay before booking) or NANO-17. |
| D-QA-42 | **Tests run after every phase, and the API tests run on Node 22 / tz 2026c too.** D-QA-35 still stands (no app, emulator or device runs, no screenshots), but a phase isn't done until `npm run check` is green and the Docker Node 22 API run in `QA-GATE.md` is green. Round 4 shipped two regressions that the tests and a careful re-read would have caught. | `qa/2026-10-29/QA-GATE.md`. |
