# Batch D: Content, Home, treatments, prices and account

Items: 21. Work them top to bottom. Line numbers are for commit `8001d68`; if a line moved, grep for the quoted code or key.
Shots named in backticks are in `../evidence/` (JPEG); other shot names are for our records. Open one only when the text alone is not enough.

## NF-05 · med · ACC-11 c00 (single state)
- **What's wrong:** Booking policy v2.0 ends with "Questions: Call or text the clinic…" but gives no way to do it. The screen has no footer and no button.
- **Expected (v1.4 board):** A secondary `phone` button "Call the clinic" (`tel:`) under the sections.
- **Where:** `apps/mobile/src/app/legal/[doc].tsx:20` (the `Screen`, no `footer`).
- **Fix:** `footer={<Button variant="secondary" icon="phone" fullWidth onPress={() => Linking.openURL('tel:' + digits)}>{t('pay.callClinic')}</Button>}`. Take the phone number from settings, as TRT-05 free does (`apps/mobile/src/app/treatments/[id].tsx:316-317`). Show the button for the booking policy only (this route also serves terms).
- **Source:** device-confirmed (check 20).

## NF-06 · med · ACC-11 c00 (version caption)
- **What's wrong:** The caption reads "Version v3 · updated 13 Dec 2026".
- **Expected (owner decision D-QA-79):** «Version 3 · Updated 13 Dec 2026».
- **Where:**
  - `apps/api/migrations/0023_prepay_v2.sql:53` builds `version_label = 'v' || (count + 1)`, which gives "v3".
  - The seed says `"version": "2.0"` (`content/clinic-2026-12/seed/policies.json:5`).
  - The test asserts "v3" (`apps/api/src/content/content.test.ts:195`).
  - The STF-33 publish path also numbers by count: `label = v{count + 1}` (`apps/api/src/staff/entities.ts:470`), and the draft subtitle strips non-digits (`:455`). A one-off "2.0" would therefore become "v4" on the next publish, and STF-33 would show "v21 draft" (`'2.0'` → `20` + 1).
  - The lower-case "updated" is in `apps/mobile/src/i18n/en.ts:1110`.
- **Fix (owner decision D-QA-79):** keep numbering versions by publish count, but show it clean: «Version 3 · Updated 13 Dec 2026». Change `legal.version` to "Version {version} · Updated {date}" and pass only the number (strip the leading "v" from `version_label`, or store the number). Make STF-33 use the same number so customer and staff match. No new migration is needed for the label rule; update `content.test.ts:195` to the new caption.
- **Source:** device-confirmed (check 20).

## NF-09 · med · TRT-05 c05 `price=consultation`
- **What's wrong:** With prepay on and the STF-32 switch "Ways to pay on treatments" on, a consultation-priced treatment shows two consultation lines: the pay line "Starts with a $20 consultation, taken off a treatment booked the same day", then the older "Consultation $20, credited to your treatment". On the phone, with the switch off after mock:load (F-TRT05-1), only the old line shows.
- **Expected (board):** One line, the pay line.
- **Where:** `apps/mobile/src/app/treatments/[id].tsx:143` (pay line) and `:151-160` (old line, rendered whatever `payLine` is). Minor: the footer icon is `chat-circle-text` where the board has `chat-circle` (`:106`).
- **Fix:** Render the old consultation line only when `payLine` is null (prepay off, or the switch off). The `wallet` icon on the pay line is accepted (deviation row 158).
- **Source:** device-confirmed 2026-12-15 (Mesotherapy with "Ways to pay on treatments" on: both lines show; shot `cmp-TRT05-c05-meso-on`). The pay line also has the NF-55 icon-on-its-own-line problem.

## NF-15 · med · Main (HOM-01) c01 Find us; WAL-01 c03 `state=empty`
- **What's wrong:** At font scale 1.0 on a 411 dp wide Android phone, two side-by-side secondary buttons don't fit their labels. Find us "Directions" breaks mid-word ("Direction / s"), and Wallet "Buy a package" wraps to two lines.
- **Expected (board):** One-line labels.
- **Where:** `apps/mobile/src/home/GuestHome.tsx:396-399` (`half` at `:434`); `apps/mobile/src/app/(tabs)/wallet.tsx:60-61` (`actions` at `:169`); button padding at `apps/mobile/src/components/Button.tsx:58`.
- **Fix:** Check the button size, padding and icon gap against the board for these pairs. If a label still can't fit, stack the pair (or drop the icon) rather than breaking a word. Test at 411 dp, at 1.0 and at large text.
- **Source:** device-confirmed (shot Main-c01-7-L; WAL01-c03-1).

## NF-19 · med · PRC-01 c00 (treatment name → TRT-05)
- **What's wrong:** The treatment name is a bare `Text onPress` with `accessibilityRole="link"`. Its target is the text box only (about 24 pt tall), with no hit slop and nothing that shows it opens a page.
- **Expected:** A 48 pt target and a visible cue (DS target-size rule).
- **Where:** `apps/mobile/src/app/prices.tsx:83`.
- **Fix:** Make the service row a pressable row, or wrap the name in `FocusPressable` with `minHeight` 48 / `hitSlopFor(24)`. Add a chevron or primary tint.
- **Source:** static, device check pending (screen reader and target size).

---

## NF-81 · low · Team order (HOM-01 Meet the team, TRT-05 Who performs it) · owner decision D-QA-75
- **Wrong:** the API sorts professionals by name (Anna, Ati, Maria, Nazanin; TRT-05 «Maria, Naz»).
- **Expected:** the owner's order Naz, Maria, Anna, Ati (the order of `content/clinic-2026-12/seed/professionals.json`); TRT-05 «Naz and Maria».
- **Where:** `apps/api/src/content/routes.ts:108` and `:201` (`ORDER BY name`); table `professionals` (`apps/api/migrations/0004_content.sql:22`).
- **Fix:** new migration adding `professionals.sort int`, filled from the seed order by the content import; `ORDER BY sort, name`. Let STF professionals reorder if that screen already has drag/sort, otherwise import order is enough. Retire `docs/deviations.md` row 154 (batch F).

## NF-82 · low · Search helper echoes "Botox" · owner decision D-QA-77
- **Wrong:** searching «botox» shows «Botox is listed as “Anti-wrinkle injections”, the name the clinic uses.» — the brand word is echoed (D-QA-66).
- **Fix:** `search.aliasBody` → «Listed as “{name}”, the name the clinic uses.» (no `{term}`).
- **Where:** `apps/mobile/src/i18n/en.ts:943` and its caller.

## NF-83 · low · HOM-02 greeting on the first visit · owner decision D-QA-78
- **Wrong:** a brand-new account sees «Welcome back, Test» on its first Home (shot `HOM02-c03-1-L`).
- **Fix:** the first time an account opens Home, show «Welcome, {name}»; after that «Welcome back, {name}». Keep a per-account "home seen" flag on the device in AsyncStorage (already used by BKG-12 "Don’t show this again", `how-it-works.tsx:43`), keyed by customer id; a new key `home.welcome`.
- **Where:** `apps/mobile/src/home/MemberHome.tsx:62`, `apps/mobile/src/i18n/en.ts:897`.

## NF-55 · low · TRT-05 c00 pay line with "Ways to pay on treatments" ON (STF-32)
- **Wrong:** the wallet icon sits alone on its own line, and "Pay a $25 deposit, pay in full, or pay over time with Klarna or Affirm." wraps underneath it, starting at the left edge. Shot: `cmp-TRT05-c00-waystopay-on`.
- **Expected (board TRT-05 c00):** icon on the left, text beside it in one column; wrapped lines align with the first line, not under the icon.
- **Where:** `apps/mobile/src/app/treatments/[id].tsx:144-148` uses `styles.inline` (`:454`), which has `flexWrap: 'wrap'`; the text only has `flexShrink`.
- **Fix:** give this row its own style, `{ flexDirection: 'row', alignItems: 'flex-start', gap: space['2'] }` with no wrap, and `flex: 1` on the text (nudge the icon 2 dp down so it lines up with the first line).

## NF-59 · low · TRT-05 c06 `price=promo`
- **Wrong:** "$383 $450": the struck price starts with a space, so the strike line runs under the space too, and the two prices look joined. Shot: `cmp-TRT05-c06-promo`.
- **Where:** `apps/mobile/src/components/Status.tsx:219` (`` {` ${money(was)}`} `` inside `styles.struck`).
- **Fix:** put the gap outside the struck text: a `gap`/`marginLeft` on the struck `Text`, or a plain space in its own unstyled `Text`.

## NF-23 · low · PRC-01 c02 `cat=laser` (a `from` area)
- **What's wrong:** Option rows print "{area} · $X" whatever `area.kind` is, so a `from` area would read "$30" instead of "From $30". Every seed area is `fixed` today, so nothing shows yet.
- **Expected:** "From $X", as TRT-05 prints it.
- **Where:** `apps/mobile/src/catalog/prices.ts:37`, `:40` (TRT-05 does it at `apps/mobile/src/app/treatments/[id].tsx:235`).
- **Fix:** Use the same `kind === 'from'` label as TRT-05.
- **Source:** static (Part 1).

## NF-24 · low · PRC-01 c00 (row spacing)
- **What's wrong:** The price row list has no gap. On the phone, option rows come out about 41 dp tall where the board's are about 45.
- **Expected (board):** `gap: 4px` between rows.
- **Where:** `apps/mobile/src/app/prices.tsx:53`.
- **Fix:** `style={{ gap: space['1'] }}` on the row list.
- **Source:** static (Part 1). The device note (rows about 4 dp shorter than the board's) fits this, but the gap itself wasn't measured.

## NF-26 · low · TRT-05 c00 (What to expect)
- **What's wrong:** Text is coloured with `style={{ color: colors.onTint / onPrimary }}` instead of the Text `tone` prop. It is themed, so dark mode works, but it bypasses the DS API.
- **Expected:** The DS `tone` prop.
- **Where:** `apps/mobile/src/app/treatments/[id].tsx:269`, `:275`, `:280`, `:283`.
- **Fix:** `tone="onTint"` / `tone="onPrimary"`.
- **Source:** static (Part 1).

## NF-33 · low · Main (HOM-01) c00 hero
- **What's wrong:** The hero is a hand-built `View` with `surfaceBrand` and `radius.xl` (28).
- **Expected (board):** `Card tone="brand"` with the photo on top. The DS card radius is `radius-lg` (20).
- **Where:** `apps/mobile/src/home/GuestHome.tsx:95` (style `:427`).
- **Fix:** Use `Card tone="brand"` with its `photo` slot. If the render really shows 28 px, add it as a Card variant instead.
- **Source:** static (Part 1).

## NF-34 · low · Main (HOM-01) c03 `state=offline`
- **What's wrong:** Offline, or on an old link, the hero switches to a `16 / 5.6` crop. That crop comes from the v1.2.1 board.
- **Expected (v1.4 board):** `16 / 10` in every state.
- **Where:** `apps/mobile/src/home/GuestHome.tsx:37` (set from `apps/mobile/src/app/(tabs)/home.tsx:90`).
- **Fix:** Always use `16 / 10`, and remove the `compactHero` prop if nothing else needs it.
- **Source:** static, device check pending (needs a network toggle).

## NF-35 · low · HOM-02 c00 Clinic list
- **What's wrong:** The hours subtitle reads "Mon to Fri 10 am–6 pm · Sat 9 am–4 pm" (en dash). HOM-01 Find us uses "to", so the two homes show the same hours in two styles. The en dash is accepted for TRT-05 only.
- **Expected (board):** "Mon to Fri 10 am to 6 pm · Sat 9 am to 4 pm".
- **Where:** `apps/mobile/src/home/MemberHome.tsx:316` → `apps/mobile/src/content/clinic.ts:59`.
- **Fix:** Use "to" in `hoursLabel()` for HOM-02, or reuse the API's `hoursLines()` style.
- **Source:** static (Part 1).

## NF-38 · low · TRT-05 related rows; c07 `price=free`
- **What's wrong:** The "Is it right for me?" row uses the `first-aid-kit` icon (the v1.2.1 icon). On the free state, "Free" is `headline` in `ink`.
- **Expected (v1.4 board):** The `question` icon, and "Free" in `--ink-display`.
- **Where:** `apps/mobile/src/app/treatments/[id].tsx:197` (icon), `:351` ("Free").
- **Fix:** `icon="question"`; give "Free" the display ink tone.
- **Source:** static (Part 1). The seed has no suitability row to see it on the phone.

## NF-39 · low · Main (HOM-01) c06 / HOM-02 c10 offers; TRT-05 pay line (test data)
- **What's wrong:**
  - After import + mock:load, `/v1/content/home` returns `offers: []` (no live offer), so the Offers sections and owner check 16 can't be seen.
  - mock:load also leaves `settings.financingLine.on` false, so no treatment shows the ways-to-pay line.
- **Expected:** The mock data shows every board section the owner is asked to check.
- **Where:** `scripts/load-mock-data.mjs:207-224` (settings stage; no offer step).
- **Fix:** Add one live sample offer to mock:load, and turn STF-32 "Ways to pay on treatments" on there (or state in the test notes that the owner must turn it on).
- **Source:** device-confirmed (data).

## NF-43 · low · WAL-01 c04 `guest`
- **What's wrong:** The Sign in / Send a gift card buttons sit about 39 dp from the screen edge (narrower buttons).
- **Expected (board):** About 20 dp, the screen margin.
- **Where:** The `EmptyState` adds its own `paddingHorizontal: space['5']` inside the screen padding (`apps/mobile/src/components/Status.tsx:294`); used at `apps/mobile/src/app/(tabs)/wallet.tsx:23`.
- **Fix:** Drop the inner horizontal padding for the actions (or for EmptyState inside a padded Screen).
- **Source:** device-confirmed.

## NF-44 · low · Main (HOM-01) c01 "Find your way"
- **What's wrong:** The tiles in row 1 have unequal heights (the Prices card is shorter than Treatments).
- **Expected (board):** Equal-height tiles per row.
- **Where:** `apps/mobile/src/home/GuestHome.tsx:160` (tile wrapper `half`, `:434`; grid `:432`).
- **Fix:** Let the Card fill its wrapper (`flex: 1` / `alignSelf: 'stretch'` on the Card in each `half`).
- **Source:** device-confirmed.

---

## NF-56 · to verify · Home content after a change outside Home layout (check 16)
- **Wrong:** after the Owner publishes Home layout (or an offer goes live), an open app keeps showing the old guest Home. Reopening the app from its link didn't help; the new content appeared only after Expo Go was force-stopped. `/v1/content/home` already returned the new data. Customers won't see a Publish until they restart the app.
- **Where:** the Home content query in `apps/mobile/src/home/` (`useHomeOffers` / home content hook, keyed by `savedAt`); look for a long `staleTime` or a persisted cache with no refetch on focus.
- **Fix:** refetch Home content on app foreground or screen focus, or cap `staleTime` to a few minutes.
- **Narrowed on 2026-12-15:** a real Home layout Publish (Offers off, then on) reached the open app without a restart. The stale case only happened after the offer was changed directly in the database (no Publish, so `savedAt` didn't change). Check whether a campaign published from the offers editor refreshes Home before fixing.
- **To verify only** (not a confirmed bug): publish a campaign from the offers editor while the app is open; if Home doesn't refresh without a restart, apply the fix above.
