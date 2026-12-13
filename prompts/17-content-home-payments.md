# NANO-17: clinic content, new home, three ways to pay, round 5 part 2

You are working in the Nano Beauty repo. Follow `CLAUDE.md`.

## 1. Check the base
- `git log --oneline -8` shows `fix(NANO-16.1)` (`9fb14a1`). If it doesn't, stop and say so.
- Expo SDK stays 57 (D-QA-41). Don't upgrade dependencies, except the two Expo modules phase 4 names (`expo-print`, `expo-sharing`, installed with `npx expo install`).

## 2. Read first
Read these in full before you change code:
- `qa/2026-12-13-nano-17/BRIEF.md`;
- `qa/2026-12-13-nano-17/PAYMENT-RULES.md`;
- `qa/2026-12-13-nano-17/CONTENT-IMPORT.md`;
- `qa/2026-12-13-nano-17/HOME-SPEC.md`;
- `qa/2026-12-13-nano-17/DECISIONS.md`;
- `reference/design-v1.4/CHANGES.md`.

Then the boards:
- **Location:** `reference/design-v1.4/boards/`. They replace the same IDs in `reference/design-v1.3.1-prepay/boards/`, `reference/design-v1.3-prepay/boards/` and `reference/nano-beauty-dev-handover-v1.2.1/canvas/`.
- **Renders:** one contact sheet per board in `reference/design-v1.4/renders/`, light row on top, dark below.
- **Precedence (D-QA-69):** `PAYMENT-RULES.md` beats the board fixtures.

## 3. Work the phases
Work BRIEF phases 1 to 5 in order. The content comes from `content/clinic-2026-12/`: don't scrape the websites.

After each phase:
- run tests, typecheck and lint for the changed workspaces;
- fix failures before moving on (D-QA-42).

## 4. Decisions and docs
- Append D-QA-59 to D-QA-71 to `DECISIONS.md`.
- Update `docs/deviations.md`:
  - remove the rows the v1.4 boards and phase 4 now match;
  - re-tag the rest per R5-D3;
  - keep only real platform limits and rows waiting for named clinic data.
- Add a Copy review row for every new customer-facing string.

## 5. Report
Pass every line of `qa/2026-12-13-nano-17/QA-GATE.md`. Then write `qa/2026-12-13-nano-17/QA-REPORT-NANO-17.md` with:
- real command output;
- the GitHub Actions run link;
- the phase 4 status table;
- answers to Q1 to Q3 of the brief.

## 6. Commit
- One commit per phase is fine: `feat(NANO-17): …`.
- Push when the developer asks. The CI run on the pushed commit must be green.

Report at the end in the `CLAUDE.md` completion format.
