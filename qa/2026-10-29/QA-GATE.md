# QA gate for NANO-15 (round 5, part 1)

The session isn't finished until every point below is done. You don't run the app, an emulator or a device, and you take no screenshots (D-QA-35). The owner tests on the phone with `OWNER-DEVICE-CHECKS.md`.

## A. Before you start
```bash
npm ci
npm run check
```
It must be green on the starting commit. If it isn't, stop and report it before editing anything.

## B. After every phase (D-QA-42)
1. `npm run check` green. Paste the last lines into the report.
2. The API tests on Node 22 with the 2026c time-zone data, in a copy so the host `node_modules` stays untouched:
   ```bash
   docker run --rm -v "$PWD:/src:ro" node:22-bookworm-slim sh -c 'mkdir /w && cd /src && tar --exclude=node_modules -cf - . | tar -xf - -C /w && cd /w && npm ci && npm test -w @nano/api'
   ```
   If Docker isn't available to you, say so in the report; the owner will run it.
3. Commit: `fix(NANO-15): phase N …`.

## C. Per item
For every FIX-BRIEF item:
1. Open the board (`reference/nano-beauty-dev-handover-v1.2.1/canvas/<ID>.dc.html`, its render in `renders/light|dark/`) and the design-system component (`design-system/components/<Name>/`).
2. Confirm the problem in the code, follow **Fix**, add the **Test**, then check **Done when** by reading the code again.
3. Set an honest status line under the item: `fixed`, or `partly fixed: <what is left>`. Never `fixed` with a point left.
4. If the item has **Device check: yes**, make sure its line is in `OWNER-DEVICE-CHECKS.md`.

## D. Regression check (new this round)
Round 4 changed shared code and broke two boards that had passed (HOM-03 greeting, BKG-08 banner). After the last phase:
1. List every shared file you changed (components, theme, i18n, notification templates, API serializers).
2. For each, find every screen that uses it (`grep`), open those boards and re-read the code path for each state. Write the list and the result in the report.
3. Anything you can't settle from the code goes to `OWNER-DEVICE-CHECKS.md`.

## E. Report
Write `qa/2026-10-29/QA-REPORT.md`:
- Each item: status line and the test name.
- Test output tails (B.1 and B.2) for the last phase.
- The regression check list (D).
- `docs/deviations.md` changes: rows removed, rows re-tagged (D-QA-40).
- Anything you couldn't do and why.

Then update `IMPLEMENTATION_STATUS.md` and `PROJECT_STATUS.md`, push, and give the CLAUDE.md completion report.
