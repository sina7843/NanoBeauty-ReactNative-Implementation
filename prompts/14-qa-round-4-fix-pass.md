# NANO-14: QA round 4 fix pass and the mandatory 100 % design-conformance gate

Paste everything below the line into Claude Code at the repo root (commit `27f66de` or later).

---

You are finishing the Nano Beauty app (Expo SDK 57 / React Native 0.86 in `apps/mobile`, Fastify API in
`apps/api`) so it matches the 158 designed screens and the design system 100 %. This is NANO-14. The previous
pass (NANO-13) ticked items as fixed that weren't finished and never ran the conformance gate. This pass must
finish the work and prove, row by row in the code, that nothing is missed.

**You don't run the app, an emulator or a device, and you take no screenshots (D-QA-35).** The owner brings the
app up and does all device testing. Unit and integration tests (`npm run check`) run as usual.

**Read first, in full, before editing anything:**
1. `CLAUDE.md`
2. Owner decisions, all binding: `qa/2026-10-20/DECISIONS.md` (D-QA-32…36), `qa/2026-10-19/DECISIONS.md` (D-QA-11…31), `qa/2026-10-10/DECISIONS.md` (D-QA-01…10)
3. `qa/2026-10-20/FIX-BRIEF.md`: 92 open items, each self-contained (expected, exact fix steps, test, acceptance)
4. `qa/2026-10-20/QA-GATE.md`: the conformance gate (code vs boards and design system, 616 rows)
5. `qa/2026-10-20/VERIFICATION.md`: what round 4 found for each round 3 item (background)

**Work order:**
0. Copy D-QA-32…36 into repo `DECISIONS.md`. Run `npm ci` and `npm run check` (must be green before you start).
1. Fix `qa/2026-10-20/FIX-BRIEF.md` phase by phase (1 API → 2 design system → 3 customer → 4 staff → 5 docs).
   For each item: open the board/state (`reference/nano-beauty-dev-handover-v1.2.1/canvas/<ID>.dc.html`, its render
   image, and the design-system component README + `bundle.css`) and the code, confirm the problem, follow
   its Fix steps, add its Test, check its "Done when" by reading the code, then set an **honest** status line:
   `fixed` only when every point is done; otherwise `partly fixed: <what is left>`. Anything that can only be
   confirmed on a running device goes to `qa/2026-10-20/OWNER-DEVICE-CHECKS.md`.
   Run `npm run check` and commit after each phase: `fix(NANO-14): phase N …`.
2. Don't invent copy or deviations. The board wins (D-QA-32). If something truly can't follow the board, or needs a
   product answer, write it in `qa/2026-10-20/QA-QUESTIONS.md` and ask in the chat. Carry on with other items while you wait.
3. **Run the whole conformance gate** (`qa/2026-10-20/QA-GATE.md` §C). For **every** row of
   `qa/2026-10-20/SCREEN-CHECKLIST.md`, compare the board (markup, state, `renderVals()`, render image) and its design-system
   components with the code that renders that state, element by element: copy, component/variant/icon, typography,
   token colours (light + dark), layout, links, state rules and a11y. Write PASS with file:line evidence, or fix the
   FAIL and re-check. Re-check every row a shared-component change touches. Repeat until FAIL = 0 and UNCHECKED = 0.
   Then do the cross-checks in §C (component coverage, tokens, routes, NTF channels, web pages).
4. Write `qa/2026-10-20/QA-REPORT.md` (QA-GATE §E) and finish `OWNER-DEVICE-CHECKS.md`. Update
   `IMPLEMENTATION_STATUS.md` and `PROJECT_STATUS.md`. Push, and give the CLAUDE.md completion report with the conformance %.

Hard rules:
- Never fake booking, payment, redemption, delivery or publish success.
- Brand fonts only, native headers included.
- Never put boards in a WebView.
- Don't edit `reference/`, `Requirements.md` or `IMPLEMENTATION_DECISIONS.md`.
- Never claim a check passed unless it ran. Never mark a checklist row PASS without code evidence.
