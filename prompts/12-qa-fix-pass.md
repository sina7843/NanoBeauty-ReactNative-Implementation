# NANO-12 — QA fix pass (10 Oct 2026 handover)

Copy only the fenced block into Claude Code.

```text
You are implementing NANO-12 for the Nano Beauty React Native project: fix every issue from the 10 Oct 2026 QA pass in this one session.

Read and obey, in this order: qa/2026-10-10/DECISIONS.md (owner decisions, binding, they override older rules where they conflict), qa/2026-10-10/FIX-BRIEF.md (the work order), CLAUDE.md, IMPLEMENTATION_DECISIONS.md, Requirements.md, docs/deviations.md, and the referenced boards under reference/nano-beauty-dev-handover-v1.2.1. Confirm at least one Git commit exists before editing.

Work through FIX-BRIEF.md in its phase order:
0. Setup: make sure the handover files are in place (apps/mobile/assets/fonts/*.ttf + OFL.txt + FONTS.md, Dockerfile, .dockerignore, compose.docker.yaml, docker/expo-go/, docs/docker.md, qa/2026-10-10/). Copy the D-QA-* rows into DECISIONS.md.
1. F-1 (brand fonts required, no system fallback) and every High item.
2. Shared design-system components (U-1..U-4, GiftDesignPicker, BookingStepper, GiftCard, SupportContext, DS-*), then the screens that use them.
3. Medium items by area, then 4. Low items by area.
For each item: open the design reference and the code location, confirm the bug, fix it, add or update tests for logic changes, and tick its Status line in FIX-BRIEF.md (fixed / not a bug + why / blocked + reason). Use the two verified patches in qa/2026-10-10/patches/ for ISSUE-1 and U-4 (git apply) or an equivalent fix.

Constraints: keep truth-first behaviour (no fake booking, payment, redemption or delivery success); keep documented deviations; clinic content stays as decided in D-QA-06 (development-only sample values where necessary, blank otherwise); never download or substitute fonts other than the six supplied; Prefer Expo-compatible modules. Record any new decision or assumption in both DECISIONS.md and the "Decisions taken during NANO-12" table in qa/2026-10-10/DECISIONS.md; record new intentional differences in docs/deviations.md.

Before finishing: npm run check must pass (investigate the known staff/dates.test.ts time-zone failure); run the main customer journey and the staff workspace (Owner, Editor, Front desk) on Android; verify the brand fonts render on device.

Finish with the CLAUDE.md completion format plus a table of every FIX-BRIEF ID and its final status, the decisions you added, and open questions for the owner.
```
