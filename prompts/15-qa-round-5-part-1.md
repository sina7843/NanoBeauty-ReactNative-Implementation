# NANO-15: QA round 5, part 1 (short fix pass before the client demo)

Paste everything below the line into Claude Code at the repo root (commit `2e0c4fb` or later).

---

You are fixing the Nano Beauty app (Expo SDK 57 / React Native 0.86 in `apps/mobile`, Fastify API in `apps/api`). This is NANO-15, the first and short part of QA round 5. The owner will demo the app to the clinic after this pass, so it must be stable: fix exactly the listed items, nothing else, and don't break what already works.

**You don't run the app, an emulator or a device, and you take no screenshots (D-QA-35).** Tests run after every phase (D-QA-42).

**Read first, in full, before editing anything:**
1. `CLAUDE.md`
2. Owner decisions, all binding: `qa/2026-10-29/DECISIONS.md` (D-QA-38…42), then `qa/2026-10-20/DECISIONS.md` (D-QA-32…37), `qa/2026-10-19/DECISIONS.md` (D-QA-11…31), `qa/2026-10-10/DECISIONS.md` (D-QA-01…10)
3. `qa/2026-10-29/FIX-BRIEF.md`: the items for this pass, each with problem, expected, fix steps, test and done-when
4. `qa/2026-10-29/QA-GATE.md`: what has to be green and checked before you finish
5. `qa/2026-10-29/PART-2-SCOPE.md`: what is **not** in this pass (background only)

**Work order:**
0. Copy D-QA-38…42 into the repo-root `DECISIONS.md`. Run `npm ci` and `npm run check` (must be green before you start).
1. Fix `FIX-BRIEF.md` phase by phase, in its order. For each item follow QA-GATE §C and set an honest status line. Run QA-GATE §B and commit after each phase: `fix(NANO-15): phase N …`.
2. Re-tag `docs/deviations.md` as D-QA-40 says (C and D rows accepted, A rows waiting for data).
3. Do the regression check (QA-GATE §D).
4. Write `qa/2026-10-29/QA-REPORT.md` (QA-GATE §E), finish `OWNER-DEVICE-CHECKS.md`, update `IMPLEMENTATION_STATUS.md` and `PROJECT_STATUS.md`, push, and give the CLAUDE.md completion report.

If an item needs a product answer, write it in `qa/2026-10-29/QA-QUESTIONS.md`, ask in the chat and carry on with the others.

Hard rules:
- Only the FIX-BRIEF items. No refactors, no new native dependencies, no Part 2 work.
- Never fake booking, payment, redemption, delivery or publish success.
- Brand fonts only, native headers included.
- Don't edit `reference/`, `Requirements.md` or `IMPLEMENTATION_DECISIONS.md`.
- Never claim a check passed unless it ran.
