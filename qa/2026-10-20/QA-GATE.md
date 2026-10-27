# QA gate for NANO-14: design conformance, 100 %

This replaces `qa/2026-10-19/QA-GATE.md`. **The session isn't finished until this gate passes.** NANO-13 skipped it.

**What QA means here:** you match the code against the designs, screen by screen, state by state and
element by element, so that nothing is missed. **You don't run the app, an emulator or a device, and you
don't take screenshots.** The owner brings the app up and does the device tests (D-QA-35). Anything you
can't decide from the code goes on the owner's device-check list (§D).

---

## A. Sources

| What | Where |
| --- | --- |
| Boards (158) | `reference/nano-beauty-dev-handover-v1.2.1/canvas/<ID>.dc.html` (`Main` = HOM-01): markup + `data-props` (states) + `renderVals()` (state-dependent copy). Live copy: https://claude.ai/artifact/5NA9BUxqPEpyu4AjJVLt8C (byte-identical on 20 Oct) |
| Renders | `reference/…/renders/light|dark/<ID>[__<tweak>=<value>].webp`. Open them with the Read tool: it shows images |
| Design system | `reference/…/design-system/components/<Name>/` (README, `bundle.js`, `bundle.css`), `tokens.json`, `guidelines/`. Live: https://claude.ai/artifact/3uT3fESwWqALaQK6UjS3Uj |
| Per-board spec | `qa/2026-10-19/BOARD-SPECS.md` (every text string, component + props, links, states per board) |
| Checklist | `qa/2026-10-20/SCREEN-CHECKLIST.md`: 616 rows (board × state + dark), each listing its open items |
| Decisions | D-QA-01…36 (`qa/2026-10-10`, `qa/2026-10-19`, `qa/2026-10-20` DECISIONS.md), repo `DECISIONS.md`, `docs/deviations.md` |

## B. Automated checks (no device needed; must be green, paste the output tails into the report)

```bash
npm ci
npm run check            # typecheck, lint, all unit/integration tests, config:check, release:audit, md tables
```
- Also run the API tests under Node 22 (tz 2026c, D-QA-13). Use a copy so the host `node_modules` is untouched:
  `docker run --rm -v "$PWD:/src:ro" node:22-bookworm-slim sh -c 'mkdir /w && cd /src && tar --exclude=node_modules -cf - . | tar -xf - -C /w && cd /w && npm ci && npm test -w @nano/api'`.
  If Docker isn't available to you, say so in the report; the owner will run it.
- Every logic fix has the unit test FIX-BRIEF names. List the test names in the report.

## C. Conformance pass, row by row (the core of the gate)

For **every** row of `qa/2026-10-20/SCREEN-CHECKLIST.md`:
1. **Design side:** read the board file (markup, the `data-props` state, `renderVals()` for that state), its
   section in `BOARD-SPECS.md`, the render image, and the README + `bundle.css` of every design-system
   component the board uses.
2. **Code side:** open the route file, every component it renders, the i18n strings (`apps/mobile/src/i18n/*.ts`),
   the theme tokens, and for data-driven parts the API contract/route that feeds them. Trace how the app
   reaches this state (loading, empty, error, offline, role, booking mode, theme).
3. **Compare element by element** and tick each one:
   - **copy:** every string on the board appears exactly (apart from server data), with no extra strings;
   - **components:** the same design-system component, variant, size, tone and icon name as the board's `x-import` props;
   - **typography:** the token type style (Fraunces display / Sora UI faces, size and line height); no system font, native headers included;
   - **colour:** token colours for light AND dark, no hard-coded hex;
   - **layout:** element order, grouping, spacing/radius tokens, header title and back label, sticky footer, FAB, tab bar;
   - **links:** every `href` on the board leads to the same route in the code;
   - **state behaviour:** the condition that shows this state in code matches the board (disabled rules, validation, banners, empty/loading/error/offline);
   - **a11y:** `accessibilityLabel` on icon buttons, roles, touch targets ≥ 48 dp (minHeight or hitSlop).
4. **Write the result** in the row:
   - `PASS`, with the evidence (file:line of the route and the key components) in the Evidence column.
   - `FAIL: <what>`. Fix it now, then re-check the row.
   - `DEVIATION (<decision id>)`: only with an owner decision, or a still-true `docs/deviations.md` row that cites one (D-QA-17, D-QA-32).
   - `GATED`: D-QA-15 rows only.
   - `OWNER-CHECK: <what to look at>`: only when the code is right as far as reading can tell, but the result depends on runtime rendering (iOS back labels, modal timing, keyboard, actual pixel spacing). Add it to §D. It counts as conformant for the gate.
5. A row can't PASS while an item in its "Open items" column is still open.

**Loop:** shared components affect many boards. After any change to a shared component, re-check every row that
uses it (`BOARD-SPECS.md` lists the components per board). Stop only when FAIL = 0 and UNCHECKED = 0.

**Cross-checks once the rows are done:**
- Every design-system component folder has an RN counterpart used where the boards use it. Write a table in the report.
- `tokens.json` (light + dark) matches `packages/design-tokens`, checked value by value.
- Every route in `design-system/export/routes.json` exists, and every board `href` resolves.
- Every NTF board: compare the template text for every channel (push, SMS, email subject/body/CTA, inbox) in `apps/api/src/notifications/templates.ts` with the board.
- WEB-01…04: compare the HTML/CSS served by `apps/api/src/web/**` with the boards.
- Earlier rounds: spot-check 20 items marked fixed in rounds 1–3 and list them.

## D. Owner's device-check list

Write `qa/2026-10-20/OWNER-DEVICE-CHECKS.md`. It lists every `OWNER-CHECK` row and every FIX-BRIEF item marked
"Owner device check", each with:
- the board and state;
- how to reach it in the app (account, steps);
- what to look for (quote the board);
- the platform (iOS / Android / tablet).

The owner runs these on their phone and reports back. Items they report go into the next round. A starting
list is already in that file; extend it.

## E. Pass criteria and report

The gate passes only when **all** of these are true:
- `SCREEN-CHECKLIST.md`: FAIL = 0 and UNCHECKED = 0. Every row is PASS (with code evidence), DEVIATION (with a decision), GATED, or OWNER-CHECK (listed in §D).
- `FIX-BRIEF.md`: every item is `fixed` (all of it), `not a bug: <evidence>`, or `blocked: <question + answer>`. No partial fix is ticked.
- §B is green, with its output.

Write `qa/2026-10-20/QA-REPORT.md` with:
1. The totals table: PASS / DEVIATION / GATED / OWNER-CHECK / FAIL (0) / UNCHECKED (0), and the conformance %
   = (PASS + DEVIATION + GATED + OWNER-CHECK) ÷ all rows.
2. A status for every FIX-BRIEF ID.
3. The commands run, with their output tails.
4. The test names added.
5. The cross-check tables from §C.
6. The deviations used, each with its decision.
7. Questions asked and their answers.
8. Remaining risks.

Then update `IMPLEMENTATION_STATUS.md` and `PROJECT_STATUS.md`.

## F. Asking

When something blocks you (two sources disagree, missing data, a product choice), add it to
`qa/2026-10-20/QA-QUESTIONS.md` (ID, board, what you need, options with your recommendation), ask in the chat,
and keep working on other rows. Never mark the gate passed while a question that affects a row is open.
