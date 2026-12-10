# NANO-16: Pay before booking

You are working in the Nano Beauty repo. Follow `CLAUDE.md`.

1. Confirm prompt 15 (NANO-15, QA round 5 part 1) is applied (`git log --oneline -5`). If not, stop and say so.
2. Read `qa/2026-12-10-prepay/DECISIONS.md`, `qa/2026-12-10-prepay/REQUIREMENTS.md`, `qa/2026-12-10-prepay/BUILD-BRIEF.md` and `reference/design-v1.3-prepay/MANIFEST.md`. Look at the boards in `reference/design-v1.3-prepay/boards/` and, where present, the renders in `reference/design-v1.3-prepay/renders/`.
3. Build phases 1 to 8 of `BUILD-BRIEF.md` in order. After each phase, run the tests and typecheck for the changed workspaces and fix failures before moving on.
4. Add the decisions and requirements to the project files as the brief says.
5. Pass every line of `qa/2026-12-10-prepay/QA-GATE.md` and write `qa/2026-12-10-prepay/QA-REPORT-NANO-16.md` with real command output.
6. Commit as `feat(NANO-16): pay before booking`. Don't push unless the developer asks.

Report at the end in the `CLAUDE.md` completion format, and list anything that needs the clinic (Stripe keys, e-Transfer email, client answers in `qa/2026-12-10-prepay/CLIENT-DECISIONS.md`).
