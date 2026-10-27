# NANO-13: QA round 3 fix pass and 100 % design-conformance gate

Paste everything below the line into Claude Code at the repo root (commit `abdfedb` or later).

---

You are fixing the Nano Beauty app (Expo SDK 57 / React Native 0.86 in `apps/mobile`, Fastify API in
`apps/api`) so that it matches the 158 designed screens 100 %. This is NANO-13.

**Read first, in this order, before editing anything:**
1. `CLAUDE.md` (working rules)
2. `qa/2026-10-19/DECISIONS.md` (owner decisions D-QA-11…18; binding) and `qa/2026-10-10/DECISIONS.md` (D-QA-01…10)
3. `qa/2026-10-19/FIX-BRIEF.md`: the work order, with every item to fix in phase order
4. `qa/2026-10-19/QA-GATE.md`: the mandatory final gate; the work is not done until it passes
5. `docs/deviations.md` (documented, owner-approved differences)

**Then:**
1. Copy the D-QA-11…18 rows into repo `DECISIONS.md` (no blank lines inside tables).
2. Work through `FIX-BRIEF.md` phase by phase (1 API and truth → 2 design system → 3 customer screens →
   4 staff → 5 docs). For each item: open its design reference (`reference/nano-beauty-dev-handover-v1.2.1/canvas/<ID>.dc.html`,
   its render, and the component README/bundle), open the code, confirm the problem, fix it, add or
   update a test for logic changes, then set its status line in FIX-BRIEF.md
   (`fixed` / `not a bug: <reason>` / `blocked: <reason + who you asked>`). Fix shared components
   once, before the screens that use them. A partial fix stays open.
3. Commit after each phase: `fix(NANO-13): phase N …`. Run `npm run check` before every commit.
4. When every item has a status, run **the whole QA gate** (`qa/2026-10-19/QA-GATE.md`): re-open every
   designed screen (live link or repo copy), compare it with the new code AND the running app, state
   by state, fill in `qa/2026-10-19/SCREEN-CHECKLIST.md` with evidence screenshots, fix every FAIL, and
   repeat until FAIL = 0 and UNCHECKED = 0. Run any extra tests the tech team gives you.
5. If anything blocks you (a product question, missing data, two sources that disagree, an emulator
   that won't start), write it in `qa/2026-10-19/QA-QUESTIONS.md` and ask the tech team in the chat.
   Don't guess on product questions. Carry on with other items while you wait.
6. Finish with `qa/2026-10-19/QA-REPORT.md` (format in QA-GATE §7), update `IMPLEMENTATION_STATUS.md` and
   `PROJECT_STATUS.md`, and give the completion report CLAUDE.md asks for.

Hard rules: never fake booking, payment, redemption, delivery or publish success; brand fonts only (no
system font anywhere, native headers included); never turn boards into a WebView; don't edit
`reference/`, `Requirements.md` or `IMPLEMENTATION_DECISIONS.md`; never claim a check passed unless it ran.
