# Batch E: Design system, accessibility and 200 % text

Items: 6. Work them top to bottom. Line numbers are for commit `8001d68`; if a line moved, grep for the quoted code or key.
Shots named in backticks are in `../evidence/` (JPEG); other shot names are for our records. Open one only when the text alone is not enough.

## NF-29 · low · TRT-05 c00 What to expect; Main (HOM-01) c00 How booking works (200 % text)
- **What's wrong:** Step numbers sit in fixed 26×26 / 28×28 circles. The `label` text inside isn't capped, so at 200 % text the digit outgrows the circle.
- **Expected:** The digit stays inside the circle at any text size.
- **Where:** `apps/mobile/src/app/treatments/[id].tsx:462`; `apps/mobile/src/home/GuestHome.tsx:444`.
- **Fix:** Use `minWidth`/`minHeight` instead of `width`/`height`, or `maxFontSizeMultiplier={1.3}` on the digit (the cap `Text` already applies to `displayLg`/`displayMd`, `apps/mobile/src/theme/Text.tsx:8`, `:23`).
- **Source:** device-confirmed 2026-12-15 at 200 % text: on TRT-05 "What to expect" the "2" fills the circle edge to edge (shots `TRT05-200pct-steps-L/D`). HOM-01 uses the same pattern and was not re-shot.

## NF-73 · low · Main (HOM-01) and HOM-02 at 200 % text
- **Wrong:** the two-column grids break words in the middle: "Treatmen·ts", "Non-s·urgical", "Person·alized", "Biomicronee·dling" on the guest Home, and "Price·s", "Resul·ts" in the signed-in quick actions. Shots: `cmp-F200-HOM01`, `cmp-F200-PAY12` (frames 1–4 are HOM-02).
- **Where:** `apps/mobile/src/home/GuestHome.tsx:434-435` (`half` / `pillar`, `flexBasis: '47%'`), used at `:129`, `:160`, `:396`, `:403`. Quick actions: `apps/mobile/src/home/MemberHome.tsx:243-249`, `:331`. Neither reads `fontScale`.
- **Fix:** go to one column (and a 2×2 grid for the quick actions) when `useWindowDimensions().fontScale >= 1.5`. Or cap these labels with `maxFontSizeMultiplier`.

## NF-74 · low · Staff header at 200 % text (every staff screen)
- **Wrong:** the environment tag runs off the right edge ("DEVELOPM…"; "PRODUCTION" is longer still). Shot: `cmp-F200-STF25`.
- **Where:** `apps/mobile/src/components/Staff.tsx:61-79` (`styles.row`, `styles.env` `:123`). The row has no wrap or shrink.
- **Fix:** `flexWrap: 'wrap'` on the row, or `maxFontSizeMultiplier` on the tag.

## NF-30 · low · DS (TextField)
- **What's wrong:** The new tappable TextField copies the input's raw `{ fontSize: 16, lineHeight: 22 }` (the same literal is at `:89`). It isn't a typography variant.
- **Expected:** A type-scale variant.
- **Where:** `apps/mobile/src/components/Field.tsx:59`, `:89`.
- **Fix:** Add an `input` variant (16/22) to the type scale, or a shared `inputType` constant in `theme`, and use it in both places.
- **Source:** static (Part 1).

## NF-31 · low · DS (tab pill, compact top bar)
- **What's wrong:** The tab pill fill uses `radius={15}`, off the radius scale. The compact top bar uses `minHeight: 52`.
- **Expected:** `radius.full`, as Field's StateFill already uses (`apps/mobile/src/components/Field.tsx:209`), and a token for the bar height.
- **Where:** `apps/mobile/src/components/Chrome.tsx:64`, `:233`.
- **Fix:** `radius={radius.full}`; add a `size.topBar` (52) token.
- **Source:** static (Part 1).

## NF-32 · low · DS (on-scale literals)
- **What's wrong:** On-scale values are written as literals: 20 for `space['5']` and 2 for `space['0-5']`. The filter-sheet grabber uses a raw `opacity: 0.5`.
- **Expected:** Tokens.
- **Where:**
  - `apps/mobile/src/app/(tabs)/treatments/list.tsx:291` (gap 20), `:289` (opacity).
  - `gap: 2` at:
    - `apps/mobile/src/app/prices.tsx:115`
    - `apps/mobile/src/app/results.tsx:107`
    - `apps/mobile/src/app/staff/home-layout.tsx:442`
    - `apps/mobile/src/app/staff/index.tsx:288`
    - `apps/mobile/src/app/staff/results.tsx:87`
    - `apps/mobile/src/app/treatments/[id].tsx:459`
    - `apps/mobile/src/home/GuestHome.tsx:437`, `:445`
  - `marginTop: 2` at `apps/mobile/src/app/pay/choose.tsx:212`.
- **Fix:** Use `space['5']` / `space['0-5']`; add a 50 % opacity token or reuse the existing opacity set.
- **Source:** static (Part 1).
