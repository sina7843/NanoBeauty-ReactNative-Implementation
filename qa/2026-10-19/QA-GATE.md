# QA gate: mandatory final conformance pass (NANO-13)

**The work isn't finished until this gate passes.** Ticking items in `FIX-BRIEF.md` is not enough. When
every FIX-BRIEF item has a status, the same Claude Code session (or a fresh one) runs this whole gate:
it re-opens every designed screen, compares it with the new code and the running app, fixes whatever is
still missing, and repeats until conformance is **100 %**. The tech team may also hand you extra
tests to run; run those too and record them in the report.

You may ask the tech team a question whenever something blocks you (see §8). Don't guess on product
questions, and don't mark a row PASS you couldn't actually check.

---

## 0. Inputs

| What | Where |
| --- | --- |
| Designed screens (158 boards) | Live: https://claude.ai/artifact/5NA9BUxqPEpyu4AjJVLt8C · In repo: `reference/nano-beauty-dev-handover-v1.2.1/canvas/<ID>.dc.html` (`Main.dc.html` = HOM-01) |
| Design system | Live: https://claude.ai/artifact/3uT3fESwWqALaQK6UjS3Uj · In repo: `reference/nano-beauty-dev-handover-v1.2.1/design-system/` (`components/<Name>/README.md`, `bundle.js`, `bundle.css`, `tokens.json`, `guidelines/`) |
| Rendered boards | `reference/…/renders/light/<ID>[__<tweak>=<value>].webp` and `renders/dark/` |
| Per-board spec (copy, components, links, states) | `qa/2026-10-19/BOARD-SPECS.md` (generated from the boards; the board file is still the authority) |
| Board × state checklist to fill in | `qa/2026-10-19/SCREEN-CHECKLIST.md` |
| Data for scripts | `qa/2026-10-19/screens.json` (routes, tweaks, renders, sha256 of every board) |
| Decisions | `qa/2026-10-19/DECISIONS.md`, `qa/2026-10-10/DECISIONS.md`, repo `DECISIONS.md`, `docs/deviations.md` |

## 1. Check that the design source hasn't changed

1. If this session can read claude.ai artifact links (an Artifact read tool), open the live screens
   link, list its files, and compare the sha256 of each `project/<ID>.dc.html` with `screens.json → sha256`.
2. If it can't, use the repo copy. It was byte-identical to the live canvas on 19 Oct 2026 (158/158 boards).
3. If any board differs, **stop and ask the tech team** which version wins before you continue.

## 2. Automated gate (all must pass, with real output pasted into the report)

```bash
npm ci
npm run check                     # typecheck, lint, all tests, config:check, release:audit
npm run test -w @nano/api         # run once on Node 22 (tz 2026c) AND once on Node 24 (D-QA-13)
npx expo export --platform android --output-dir /tmp/export-check   # in apps/mobile; bundle compiles
docker compose -f compose.docker.yaml up -d --build && curl -s localhost:4000/health/ready
```

Plus:
- Every logic fix in FIX-BRIEF has a test that fails before the fix and passes after it. List the test names.
- Run any extra tests the tech team gives you and record their result.
- `git diff --stat` shows no edits to protected sources (`reference/`, `Requirements.md`, `IMPLEMENTATION_DECISIONS.md`) except where a decision says so.

## 3. Visual conformance pass (the core of the gate)

**Setup**
- Run the Docker stack (`docs/docker.md`) and load the mock data (`docs/development.md`). NG-DOC-5
  adds an in-repo seed script; use it. The test accounts are listed in `START-HERE.md` of the handover.
- Run the app on an **Android emulator** (Pixel 7 class, 1080×2400, ~411 dp wide) through a development
  build or Expo Go. Use an **iOS simulator** too if a Mac is available; otherwise mark iOS-only checks
  `NEEDS-DEVICE` and list them in the report.
- Tablet boards (TAB-01…07): Android tablet emulator (Pixel Tablet) in landscape, or iPad simulator.
- Web boards (WEB-01…04): Playwright/Chromium at 390×844 against the API's `/gift/:code` and `/delete` pages.
- Notification boards (NTF-01…12): render every template for every channel (push, SMS, email, inbox)
  from `apps/api/src/notifications/templates.ts` in a test or script, and compare the text with the board.
- Motion boards (MOT-01…08): check durations, easing, reduced-motion behaviour and haptics in code and
  on the emulator (Settings → Accessibility → Remove animations).

**For every row of `SCREEN-CHECKLIST.md` (board × state):**
1. Read the board file: the markup, `data-props` and the `renderVals()` script. Copy that depends on a
   state is computed in the script, so read it. Also read the board's section in `BOARD-SPECS.md`.
2. Bring the app into that exact state using mock data, API fixtures, the dev settings, airplane mode
   for offline, a slow or failing API for loading/error, a staff role for the staff boards, and booking
   mode `handoff` unless the row says `inapp`.
3. Take a screenshot: `adb exec-out screencap -p > qa/2026-10-19/evidence/<ID>__<state>.png`
   (or a Maestro flow; reusable flows go in `apps/mobile/maestro/`).
4. Compare the screenshot with the render `renders/light/<ID>__<state>.webp` and the board, element by element:
   - every text string, exactly as written (apart from data that comes from the server);
   - every component, its variant, size, tone and icon (e.g. `Button variant="secondary" icon-after="arrow-square-out"`);
   - order, grouping and position (header/back label, sticky footer, FAB, tab bar), spacing, radius, fonts
     (Fraunces for display, Sora for UI, with no system font anywhere, native headers included);
   - every link/button goes where the board's `href` goes;
   - the state's behaviour: disabled rules, validation, banners, empty, loading and error;
   - accessibility: labels on icon buttons, touch targets ≥ 48 dp, TalkBack reading order.
5. Check **dark theme** once per board (the `theme=dark` row): compare with `renders/dark/`.
6. Mark the row with one result:
   - `PASS`: matches.
   - `FAIL`: fix it now, then re-take the screenshot and re-check. Never leave a FAIL at the end.
   - `DEVIATION`: differs on purpose. Allowed only if a row in `docs/deviations.md` cites an owner
     decision (D-QA-*, D-N12-*, D33…) and the row is still true (D-QA-17). A new deviation needs the
     tech team's written OK (ask, §8).
   - `GATED`: in-app booking boards under D-QA-15 only.
   - `NEEDS-DEVICE`: an iOS-only check with no Mac available. Allowed only if listed in the report and the tech team accepts it.
7. Put the evidence path and a one-line note in the row.

**Loop:** after the pass, fix every FAIL, then re-run the rows those fixes could affect (shared
components affect many boards). Repeat until there are no FAILs.

## 4. Behaviour and truth checks (go through each)

- Hand-off booking: basket → BKG-12 → BKG-08 → Fresha → BKG-09; an interrupted hand-off resumes on relaunch.
- Nothing fakes success: booking, payment, gift delivery, redemption, publish and push all show real server state.
- Payments: method list from settings; cancel, decline and pending all reach the right PAY state; a relaunch during a provider hand-off re-checks the attempt (NG-WP-3).
- Wallet values match the ledger (`npm run reconcile`).
- Staff permissions: each role (Owner, Editor, Front desk) sees exactly its tiles; a forbidden route shows STF-14.
- Offline: every screen with an offline state shows it; writes are blocked with the board's copy.
- Deep links and notification taps open the screen the NTF board names.
- Large text (200 %) and reduced motion on at least one screen per area.

## 5. Pass criteria: 100 %

The gate passes only when **all** of these are true:
- `SCREEN-CHECKLIST.md`: `FAIL = 0` and `UNCHECKED = 0`. Every row is `PASS`, `DEVIATION` (with a cited
  decision), `GATED` (D-QA-15 boards only) or `NEEDS-DEVICE` (accepted by the tech team).
- `FIX-BRIEF.md`: every item is `fixed`, `not a bug` (with a reason) or `blocked` (with the tech team's
  answer quoted). No unexplained ticks; partial fixes stay open.
- §2 automated gate is green, with output.
- §4 behaviour checks are all done.

## 6. Re-verify the earlier rounds

After the gate, spot-check round 1 (`qa/2026-10-10/findings.json`) and round 2 (`qa/2026-10-19/previous/`):
every item marked fixed in an earlier round must still be fixed (regression check). Record any
regression as a new FAIL and fix it.

## 7. Final report

Write `qa/2026-10-19/QA-REPORT.md` with:
1. A totals table: rows PASS / DEVIATION / GATED / NEEDS-DEVICE / FAIL (must be 0) and the conformance %
   = (PASS + DEVIATION + GATED) ÷ (all rows − NEEDS-DEVICE).
2. A per-item status for every FIX-BRIEF ID.
3. The commands you ran, with the tail of their output.
4. The evidence folder list.
5. New deviations and decisions, each with who approved it.
6. Questions asked and the answers (from `QA-QUESTIONS.md`).
7. Remaining risks. Then update `IMPLEMENTATION_STATUS.md` and `PROJECT_STATUS.md`.

## 8. Asking the tech team

When you're blocked (missing data or credentials, an emulator that won't start, two sources that
disagree, a product choice): write the question in `qa/2026-10-19/QA-QUESTIONS.md` (ID, board, what you
need, options with your recommendation), ask it in the chat, and wait for the answer. Carry on with other
rows meanwhile. Never mark the gate passed while a question that affects a row is still open.
