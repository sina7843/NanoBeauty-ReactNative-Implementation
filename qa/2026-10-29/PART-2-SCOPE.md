# Round 5, part 2 scope (NANO-17, after the client meeting)

Not for NANO-15. Background only, so part 1 doesn't start these. Part 2 runs as one pass together with the clinic's real data (D-QA-38).

## 1. Report items not in part 1 (46)

Four of them already have a full fix entry, written for part 1 and moved here; they are at the end of this file.

| ID | Severity | Boards | Gap |
| --- | --- | --- | --- |
| R5-ACC-3 | Medium | ACC-03, ENT-04, NTF-02 | The reminder timing copy is fixed, while reminders follow settings.reminderHours (48 h and 3 h) _(moved from part 1: depends on who sends reminders (clinic data 7.1))_ |
| R5-DEV-1 | Medium | (all boards) | 62 deviation rows are tagged 'D-QA-32: kept (reason)' by the team itself, with no owner answer |
| R5-DEV-2 | Medium | STF-06, TAB-02 | Campaign editor has no Discount section, and eligible items are free text instead of picked treatments |
| R5-DS-1 | Medium | AUT-01, AUT-02, AUT-03, AUT-04, AUT-05, AUT-06, AUT-07, TRT-04, ENT-02, ENT-03, ENT-04 | Sign-in, search and entry screens are not held to the 560 content column on tablets |
| R5-ENT-1 | Medium | ENT-02, ENT-03 | With no clinic phone the update and maintenance screens have no working way out _(moved from part 1: only shows without a clinic phone or a store ID (clinic data 1.1, 9.1))_ |
| R5-PAY-1 | Medium | PAY-09 | 'Share or save PDF' shares plain text, not a PDF |
| R5-ACC-1 | Low | ACC-04, ACC-05 | Inbox rows always open the message screen instead of the row's destination |
| R5-ACC-2 | Low | ACC-01, ACC-11 | Account adds a 'Booking policy' row and points 'Terms and policies' at the terms instead of ACC-11 |
| R5-ACC-5 | Low | ACC-06 | The privacy intro paragraph is muted instead of ink |
| R5-ACC-6 | Low | ACC-08 | Delete account lists what happens to data as icon-row ListGroups instead of headline and paragraph |
| R5-BKG-2 | Low | BKG-02 | Gated: BKG-02 'Choose a professional' is a 'not built yet' placeholder |
| R5-BKG-3 | Low | BKG-03, BKG-04, BKG-05, BKG-06, BKG-07, BKG-11, VIS-03, VIS-04 | Gated: the in-app time, details, review, result, basket, reschedule and cancel screens don't exist |
| R5-DEV-11 | Low | STF-14 | 'Ask an admin' only shows a toast |
| R5-DEV-12 | Low | STF-06, STF-20, STF-31, STF-35 | Date fields must be typed as '2026-10-31 23:59' instead of showing the board's DateTimeRange values |
| R5-DEV-14 | Low | ACC-03 | 'Notifications are off' banner has an 'Open settings' button the board leaves out |
| R5-DEV-15 | Low | STF-12 | Audit log filters are four time chips and two text fields instead of the board's three chips |
| R5-DEV-4 | Low | STF-34 | Rating-line row doesn't quote the rating |
| R5-DEV-5 | Low | STF-03, STF-06, STF-10, STF-30, STF-33, STF-40 | SimpleTextEditor offers only a bullet list, not bold and links |
| R5-DEV-7 | Low | ACC-04 | Inbox row icons follow the link target, not the message type |
| R5-DS-2 | Low | SUP-05, WAL-12, PAY-05, PAY-06, PAY-07, PAY-08, PAY-09, ACC-02, ACC-07, ACC-08 | Pinned footers are drawn as a surface bar with a top border where the boards draw a plain footer |
| R5-DS-3 | Low | PAY-01, PAY-09, SUP-05 | Stacked footer buttons sit 16 apart instead of 4 |
| R5-DS-4 | Low | TabBar (HOM-01..03, TRT-01/02, VIS-01, WAL-01), TRT-03, VIS-01 | Tab pill, chip and segment fills switch instantly instead of using the duration-state transition |
| R5-DS-5 | Low | TabBar, ListGroup (all list boards), FAQBlock (TRT-05), ACC-03 | The tab bar top border and list dividers are hairlines instead of 1px |
| R5-DS-7 | Low | ACC-01, ACC-11, WAL-01, OFR-01, TRT-05, BKG-10 | Content gaps differ from the boards |
| R5-DS-9 | Low | WAL-04, WAL-07, AUT-05 | Element order and gaps differ on WAL-04, WAL-07 and AUT-05 |
| R5-HOM-2 | Low | HOM-01 | The second Home concern chip reads 'Loose skin' instead of 'Skin tightening' _(moved from part 1: depends on the clinic's concern names (clinic data 3.2))_ |
| R5-ICN-1 | Low | ACC-04 | The 'Booking confirmed' inbox row shows calendar-check instead of check-circle _(moved from part 1: contract + API change, not visible in a demo)_ |
| R5-NTF-3 | Low | NTF-11, NTF-12 | Staff pushes are indistinguishable from customer pushes and go to every device of that person |
| R5-STF-11 | Low | STF-03 | Service form section summaries don't match the board |
| R5-STF-12 | Low | STF-10 | Support content screen order and FAQ group differ from the board |
| R5-STF-13 | Low | STF-29 | Inbox rows always use the chat icon |
| R5-STF-14 | Low | STF-33 | Policy editor adds fields and folds the history into the editor |
| R5-STF-15 | Low | STF-37 | Reports add a sales group and use other empty and loading states |
| R5-STF-3 | Low | STF-08 | 'Recently published' rows don't say what changed and leave out archives |
| R5-STF-4 | Low | STF-24 | Request title and header row don't follow the board |
| R5-STF-5 | Low | STF-04 | Category rename is a modal dialog instead of the board's inline field |
| R5-STF-6 | Low | STF-18 | Voided gift card still shows the card face, and an extra Recipient row is added |
| R5-STF-9 | Low | STF-05, STF-10, STF-33 | Campaigns, Support content and Policies lists add a search field (and filter chips) the boards don't have |
| R5-TRT-2 | Low | TRT-03 | Filters open as a full-height page or a full-screen modal, not the bottom sheet |
| R5-VIS-1 | Low | VIS-02 | 'Change in Fresha' goes through BKG-12 and the booking basket instead of straight to BKG-08 |
| R5-VIS-2 | Low | VIS-02, HOM-03 | Gated: VIS-02 in in-app mode shows the hand-off actions |
| R5-WAL-1 | Low | WAL-01, WAL-02, WAL-03, WAL-04 | The balance-help and 'Package terms' links use label 14 Medium instead of caption 13 semibold |
| R5-WAL-3 | Low | WAL-09, WAL-04 | 'Send on' is a native picker or a pill button, not the board's field |
| R5-WAL-4 | Low | WAL-11 | The gift message is set in Fraunces italic instead of body text |
| R5-WEB-1 | Low | WEB-01 | Gift message card stays on screen in the code and error states |
| R5-WEB-2 | Low | WEB-01 | 'Just keep the code' opens a new 'Keep this text' state that has no board and no Copy review row |

Full detail and file:line for each: `findings.json` and `QA-REPORT-ROUND5.txt` in this folder. Items titled "Gated" belong to in-app booking (D-QA-15) and are built only when that mode is.

## 2. Group B deviation rows to build as the board (D-QA-40), not in part 1 (16)

| deviations.md line | Board | What differs now |
| --- | --- | --- |
| 12 | TopBar `large` | Top-level tabs render a static serif large title in content; it doesn't collapse into the bar on scroll yet. |
| 14 | Motion | React Native `Animated` + token durations/easings instead of Reanimated. The toast and the shared `Reveal` (AsyncStatus results, Banners, the TRT-02 list after a filter change, OFR-04 ended, PublishState) animate as on MOT-01…07; Reduce Motion is an 80 ms fade. Tab, chip and segment fills change instantly (no colour transition): selection is still carried by the check/fill icon, bold label and border. |
| 23 | AUT-03 → AUT-07 order | Consents and profile come before the match; "Create a new account" on AUT-07 finishes sign-up instead of returning to AUT-03. |
| 27 | HOM-01 concern chips | Labels are the catalogue concern names (e.g. "Loose skin" where the board shows "Skin tightening"). |
| 29 | TRT-03 price filter | "Price range" covers from-, range- and per-unit prices; filters open as a native page sheet (iOS) / full modal with Back (Android). |
| 33 | SUP-03 "sent" toast | Not built: "Text" opens the phone's messages app; Call/Text are hidden until the clinic phone exists. |
| 45 | VIS-01 cancelled visits | Cancelled upcoming visits are listed under Past. |
| 51 | ACC-04 icons | Row icons follow the message's destination, not a message type (D-N12-G2). |
| 62 | PAY-09 | GST is shown as "included" at 5% with a Sample badge; "Share or save PDF" shares the receipt as text. |
| 80 | StaffBar back link | Each staff screen shows a "‹ Back" text link under the StaffBar instead of a native header back button. |
| 92 | STF-06 / STF-20 / STF-35 dates | Start/end and send times are typed as clinic time ("2026-10-31 23:59") with validation, not a picker. |
| 106 | SimpleTextEditor toolbar | The toolbar offers Bulleted list ("• " lines) only; Bold and Add link are not shown. |
| 107 | EditConflict "Copy my edits" | Opens the system share sheet (Copy, Notes, Messages…) with the unsaved edits as readable lines, instead of copying straight to the clipboard. |
| 113 | PAY-03 sheet | PAY-03 is a native form sheet sized to its content (iOS page sheet, Android bottom sheet) over PAY-01. |
| 114 | STF-25 done | "Session used" says the client sees it in Wallet ("They’ll see it in Wallet."); the board's "Receipt sent by text." is not used. |
| 115 | STF-35 sent | "Delivered to {sent} of {count}." only; "{n} phones were offline and will get it later" is left out. |

## 3. Clinic data (group A rows and open items)

Arrives from the owner's client meeting: clinic phone, hours and address, team, Fresha service export, concern names, rebook intervals, packages, clinical copy, photos and rights, rules (deposit, change window, no-show, package validity, consultation price), policies and terms, who sends reminders, email sender, payment provider, GST on receipts, store accounts and IDs, link domain, old-app export, Fresha read-back access. Replace every Sample value it covers and remove the matching "Waiting for data (D-QA-40)" rows.

## 4. Not yet audited

- Tablet layouts (TAB-* boards and the 560 content column): round 6.
- STF-32, STF-36, STF-40, STF-42 were checked only lightly in round 5.

## 5. Fix entries already written (moved from part 1)

### R5-ENT-1 · Medium · ENT-02, ENT-03
- **Problem:** `entry/GateScreens.tsx:20-24` (`useClinicCall`) returns null while `clinic.phone` is null (the current state, open-items C7). So:
  - The "Call the clinic" buttons are hidden on ENT-02 (`:51-55`) and ENT-03 (`:71-75`).
  - On iOS, ENT-02 "Update now" is disabled until `app.storeUrl.ios` exists (`:40-48`).
  - Result: iOS ENT-02 shows only a disabled button, and ENT-03 shows no action at all. These gates replace the whole navigator (`app/_layout.tsx:72-80`), so nothing else is reachable.
- **Expected:**
  - `canvas/ENT-02.dc.html`: lg "Update now", plus tertiary `icon="phone"` "Call the clinic" linking to SUP-03.
  - `canvas/ENT-03.dc.html`: secondary `icon="phone"` "Call the clinic" linking to SUP-03.
  - The Button README rule applies: a disabled button explains why nearby.
- **Fix:**
  1. Always render "Call the clinic" (same variants and icons as the boards).
  2. On press, switch the gate to a local `contact` view (useState) that renders the SUP-03 content in place: `SupportContext` (`components/Discovery.tsx:296`) with:
     - `topic={t('support.generalTopic')}`, `hours={hoursLabel(...) ?? t('sup.hoursPending')}`, `response`, `phone`, `textLine` and `sample` from `useSettings()`;
     - no `onAsk`, because there is no navigator or API session in the gate;
     - a tertiary "Back" (`common.back`) button that returns to the gate view.
     A router push to `/support/contact` is impossible here because the navigator is not mounted.
  3. Without a phone, the card must still offer a way out. Add the clinic address (`settings.clinic.address`) with a secondary `map-trifold` "Directions" button (`content/clinic.ts:60` `directionsUrl`). This is new copy: record it as Copy review.
  4. ENT-02 on iOS without `storeUrl.ios`: keep "Update now" disabled and add a caption under it: "The App Store link isn't ready yet. Call the clinic if you need to book." This is new copy (Copy review).
  5. Rewrite `docs/deviations.md:8` (row "ENT-02, ENT-03 Call the clinic"). It must say the button opens SUP-03 content in the gate and must drop the "SUP-03 is built in NANO-03" reason.
- **Product answer needed:** confirm that address + Directions is the acceptable no-phone fallback during maintenance. The App Store ID for `storeUrl.ios` is a release blocker either way.
- **Test:** new `entry/GateScreens.test.tsx`:
  - Maintenance with `phone: null`: "Call the clinic" is present; pressing it shows "Help with …" and "Directions".
  - Update on iOS without `storeUrl.ios`: the button is disabled and the caption is present.
- **Done when:** neither gate can render without at least one enabled control.
- **Device check:** yes. Force maintenance (settings `app.maintenance`) and min version on an iPhone, tap Call the clinic, and check that Back returns to the gate.

### R5-ACC-3 · Medium · ACC-03, ENT-04, NTF-02 (absorbs staff finding R5-ACC-1)
- **Problem:**
  - ACC-03's "Appointment reminders" detail is the fixed `ntf.remindersSub` "24 hours before, by push and text" (`en.ts:97`, used at `app/account/notifications.tsx:105`).
  - ENT-04 says "a reminder the day before" (`en.ts:43`).
  - The settings the app already loads say otherwise. `reminderSender` defaults to `'fresha'`, so the app sends no reminders at all (`notifications/dispatch.ts:61`, `:163`). `reminderHours` defaults to `[48, 3]` (`apps/api/migrations/0010_notifications.sql:6`, `packages/contracts/src/settings.ts:66-68`).
  - The quiet-hours line on the same screen is already built from settings (`notifications.tsx:116`).
- **Expected:** truth first (guideline 09). `canvas/NTF-02.dc.html` "When: 48 hours and 3 hours before the visit". The ACC-03 board copy is a sample.
- **Fix (when `reminderSender === 'app'`):**
  1. Add `reminderTimingLabel(hours: number[])` in `i18n/format.ts`, producing e.g. "48 hours and 3 hours before, by push and text". Add a new key `ntf.remindersSubHours: '{hours} before, by push and text'`.
  2. Use it in `notifications.tsx:105`.
  3. Change ENT-04's `ent.primer.body` to "We'll send a reminder before your visit and your preparation steps. Offers stay off unless you choose them." (drop "the day before").
  4. Add a Copy review row.
- **Product answer needed (when `reminderSender === 'fresha'`, the clinic default):** should the switch stay? It changes nothing, because Fresha sends the reminders.
  - Suggested: keep the row as locked (like "Booking messages"), with detail "Sent by Fresha, the clinic's booking system".
  - Don't build the Fresha case until the owner answers.
- **Test:**
  - `navigation/account.test.tsx`: with settings `reminderSender: 'app', reminderHours: [48, 3]`, the detail reads "48 hours and 3 hours before, by push and text".
  - `i18n/format.test.ts` covers the label for [24] and [48, 3].
- **Done when:** no customer string states a reminder timing that doesn't come from settings.
- **Device check:** no.

---

### R5-HOM-2 · Low · HOM-01
- **Problem:** the sample seed ranks concerns Pigmentation (1), Loose skin (2), Unwanted hair (3) (`apps/api/migrations/0004_content.sql:150-157`), so the second Home chip reads "Loose skin".
- **Expected:** `canvas/Main.dc.html` chips: "Pigmentation", "Skin tightening", "Unwanted hair". "Skin tightening" isn't a concern on the boards (TRT-01 lists "Loose skin"); TRT-02 titled "Skin tightening" shows the skin-tightening category.
- **Product answer needed:** may a Home chip link to a category?
  - **If yes:** add a migration `0018_home_chips.sql` that adds `home_rank` to categories (`skin-tightening` = 2, `loose-skin` home_rank NULL). Return it in `content/routes.ts:115` (category `homeRank`). In `home.tsx:88`, merge concerns and categories sorted by rank; category chips push `/treatments/list?category=…` with label "Skin tightening". The label differs from the category name "Skin tightening and resurfacing", so it needs a short `homeLabel` column.
  - **If no:** keep "Loose skin" and have the owner approve deviations row `:27`.
- **Test:** `navigation/discovery.test.tsx` Home guest: the chips are ['Pigmentation', 'Skin tightening', 'Unwanted hair'].
- **Done when:** the owner's answer is recorded in `DECISIONS.md`, and the code matches it.
- **Device check:** no.

### R5-ICN-1 · Low · ACC-04
- **Problem:** `account/inbox.ts:4-24` picks the row icon from the href only, so "Booking confirmed" (href `/visits/…`) gets `calendar-check`.
- **Expected:** `canvas/ACC-04.dc.html`:
  - "Your visit is tomorrow" → `calendar-check`;
  - "Booking confirmed" → `check-circle`;
  - offers → `ticket`, receipts → `receipt`, gifts → `gift`.
- **Fix:**
  1. Add optional `template: z.string().nullable().optional()` to `inboxItemSchema` (`packages/contracts/src/account.ts:24`).
  2. Return `n.template` in the inbox list and item (`account/routes.ts:250`).
  3. `inboxIcon(href, template)` checks `template === 'NTF-01.booking_confirmed'` → `check-circle` first, then falls back to the href table.
  4. Update both callers (`app/account/inbox/index.tsx:52`, `inbox/[id].tsx:87`).
  5. Delete `docs/deviations.md:51` (row "ACC-04 icons") and mark D-N12-G2 superseded in `DECISIONS.md`.
- **Test:**
  - API `account` test: the inbox item carries `template`.
  - Mobile `navigation/account.test.tsx`: a booking-confirmed row renders the check-circle icon.
- **Done when:** both tests pass, and contracts are built.
- **Device check:** no.
