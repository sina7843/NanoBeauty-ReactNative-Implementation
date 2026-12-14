# NANO-17 phase 4: round 5 part 2, status

One row per item in the BRIEF phase 4 table. Status: PASS (already matched, evidence given), BUILT (changed in this phase, test or file:line given), GATED (in-app booking, D-QA-15), WAITS (reason given).
Test names are jest (`apps/mobile`) or vitest (`apps/api`) test titles; mobile test files are under `apps/mobile/src/`, API test files under `apps/api/src/`.

## Closed in phases 1 to 3, approved, and the four §5 fix entries

| Item | Status | Evidence |
| --- | --- | --- |
| R5-HOM-2 | PASS | Closed in phase 1. `content/clinicImport.test.ts` "live after the import (D-QA-64)…" (the home chips are Pigmentation, Skin tightening, Unwanted hair…); `navigation/home.test.tsx` R5-HOM-2. The deviations row "HOM-01 concern chips" is gone. |
| R5-DEV-4 | PASS | Closed in phase 3. `navigation/staffOps.test.tsx` R5-DEV-4: the rating row reads "4.9 from 324 reviews on Fresha, under the hero". |
| R5-ACC-2 | PASS | Kept as built (D-QA-67). The deviations row "ACC-01 Booking policy" is retagged "Approved (D-QA-67, R5-ACC-2)". |
| R5-ENT-1 | BUILT | `entry/GateScreens.test.tsx` "R5-ENT-1: ENT-02 / ENT-03 always have a working way out" (3 tests: no phone gives SUP-03 in the gate with the address and Directions, and Back returns; with a phone, Call and Text and Android back; iOS without a store link, Update now is disabled with its caption). New copy is a Copy review row; the device check is in OWNER-DEVICE-CHECKS. |
| R5-ACC-3 (`reminderSender = app`) | BUILT | `i18n/format.test.ts` "R5-ACC-3: the ACC-03 reminder detail follows settings.reminderHours" ([24] and [48, 3]); `navigation/r5customer.test.tsx` "when the app sends reminders, the detail is the clinic's reminderHours…". The ENT-04 `ent.primer.body` no longer says "the day before". |
| R5-ACC-3 (`reminderSender = fresha`) | WAITS | The clinic hasn't said who sends reminders (CLIENT-OPEN-ITEMS). The detail stays "24 hours before, by push and text" (`app/account/notifications.tsx:82`); the deviations row "ACC-03" says it waits. |
| R5-ICN-1 | BUILT | `account/account.test.ts` (inbox items carry `template`); `account/inbox.test.ts` "R5-ICN-1: the message type picks the ACC-04 icon first"; `navigation/r5customer.test.tsx` "row icons follow the message type". D-N12-G2 is marked superseded in `DECISIONS.md`. |
| R5-PAY-1 (PDF) | BUILT | `navigation/wallet.test.tsx` "R5-PAY-1: "Share or save PDF" writes a real PDF of the receipt rows and opens the share sheet; a failure says so". Code: `payments/receiptPdf.ts`, `app/pay/receipt/[id].tsx`. `expo-print` ~57.0.2 and `expo-sharing` ~57.0.27 were added with `npx expo install`, plus the `expo-sharing` config plugin. |
| R5-PAY-1 (GST half) | WAITS | GST on receipts waits for the clinic's accountant (CLIENT-OPEN-ITEMS). The deviations row "PAY-09" says so. |
| R5-DEV-1 | BUILT | `docs/deviations.md` follows R5-D3: no row says "D-QA-32: kept". Group B is below. Groups C and D (tagged "Owner accepted (D-QA-40)" in part 1) now read "Approved by the owner, 28 Oct 2026 (R5-D3, D-QA-40)" (30 rows). Group A #15 Imagery: rewritten; test `content/clinicImport.test.ts` "Group A #15 Imagery: after the import no live customer content points at a photo bundled in the app". Group A #32 WAL-07: row removed; test `navigation/wallet.test.tsx` "Group A #32 / R5-DS-9: WAL-07 lists the clinic's imported packages with no Sample line…". The Group A rows that still wait name their data (store IDs, Fresha, email vendor, hosting, domain, rebook interval, terms text, check-in status). Group E biometrics: "Waiting for design". |
| R5-BKG-2 | GATED | In-app booking (D-QA-15): BKG-02 "Choose a professional". Not built. |
| R5-BKG-3 | GATED | In-app booking (D-QA-15): BKG-03…07, BKG-11, VIS-03/04. Not built. |
| R5-VIS-2 | GATED | In-app booking (D-QA-15): VIS-02 in in-app mode. Not built. |

## Every other §1 item

| Item | Status | Evidence |
| --- | --- | --- |
| R5-DEV-2 | BUILT | API: `staff/r5campaigns.test.ts` "R5-DEV-2 campaign discount and picked treatments" (4 tests), migration `0024_campaign_discount.sql`. Mobile: `navigation/r5staffContent.test.tsx` "Discount summary with the linked code, eligible items picked from fixed-price treatments with was / now, then Audience, Dates and Placement" and "no eligible items: … Required error". |
| R5-DS-1 | BUILT | `navigation/r5flows.test.tsx` "AUT-01 and TRT-04 (guest) centre a 560 column…" and "AUT-03 (signed in, sign-up pending) holds the same column"; `entry/GateScreens.test.tsx` "R5-DS-1: the entry column is held to the 560 content width". |
| R5-DS-2 | BUILT | `components/r5ds.test.tsx` "R5-DS-2/3 plain footer"; PAY-09 in `navigation/wallet.test.tsx` R5-PAY-1. The plain footer is on SUP-05, WAL-12, PAY-05…09, ACC-02, ACC-07 and ACC-08. |
| R5-DS-3 | BUILT | `components/r5ds.test.tsx` "stacks the footer buttons 4 apart on the page background"; `app/pay/method.tsx:203` (PAY-01 none). |
| R5-DS-4 | BUILT | `components/r5ds.test.tsx` "a chip fill fades in over duration-state instead of switching" and "Reduce Motion: the repo's 80 ms rule"; `components/Chrome.tsx:62` (tab pill). |
| R5-DS-5 | BUILT | `components/r5ds.test.tsx` "list dividers and the tab bar top border are 1 px, not hairlines" and "tab bar: 1 px top border…". |
| R5-DS-7 | BUILT | Gaps as the boards: `app/(tabs)/wallet.tsx:20` (WAL-01), `app/account/index.tsx:20` (ACC-01 20), `app/offers/[id]/index.tsx:61` (OFR-01 14, footer 4), `app/treatments/[id].tsx:452` (TRT-05 16), `app/legal/[doc].tsx:19` (ACC-11), `app/book/areas.tsx:78` (BKG-10 12). Style only; no test. |
| R5-DS-9 | BUILT | AUT-05: `navigation/r5flows.test.tsx` "R5-DS-9: AUT-05 content starts 16 under the status area with a 12 gap". WAL-07: `navigation/wallet.test.tsx` "Group A #32 / R5-DS-9…". WAL-04: `app/wallet/gift-cards/[id].tsx` row gap 8. |
| R5-ACC-1 | BUILT | `account/inbox.test.ts` "R5-ACC-1: a row opens its destination…"; `navigation/r5customer.test.tsx` "a row opens its destination and marks the message read; the visit reminder opens ACC-05"; `navigation/account.test.tsx`. |
| R5-ACC-5 | BUILT | `app/account/privacy.tsx:42`: the intro is body in ink. Style only; no test. |
| R5-ACC-6 | BUILT | `navigation/account.test.tsx` R5-ACC-6: "What we delete" and "What the law says we keep" are headers, each followed by one paragraph. |
| R5-DEV-5 | BUILT | `components/richText.test.tsx` "R5-DEV-5 SimpleTextEditor toolbar (DS: Bold, Bulleted list, Add link)", "R5-DEV-5 markup parser" and "R5-DEV-5 RichText" (customer screens render bold and links; only https and in-app links). |
| R5-DEV-7 | BUILT | Same fix as R5-ICN-1: icons follow the message type (`account/inbox.ts:5`). |
| R5-DEV-11 | BUILT | API: `staff/r5staffOps.test.ts` "R5-DEV-11 STF-14 "Ask an admin"" (audited, Owners notified, once a day, 409, customer refused). Mobile: `navigation/r5staffOps.test.tsx` "sends the access request and says only what the server confirmed". |
| R5-DEV-12 | BUILT | `staff/WallTimeField.test.tsx` "WallTimeField (R5-DEV-12, DateTimeRange)" (3 tests: the board value in clinic time, the iOS inline and Android dialog pickers in the clinic zone, the weekday for STF-35, Clear date); STF-31 closure days: `navigation/staffOps.test.tsx` closure check (picked days). |
| R5-DEV-14 | BUILT | `navigation/account.test.tsx` and `navigation/r5customer.test.tsx`: the ACC-03 off banner has no "Open settings" button. |
| R5-DEV-15 | BUILT | `navigation/r5staffOps.test.tsx` "R5-DEV-15 STF-12 audit filters are the board's three chips". |
| R5-NTF-3 | BUILT | API: `notifications/notifications.test.ts` "R5-NTF-3: a staff notice is not sent to a customer-only phone; a customer notice still is; only staff can mark a phone" and the updated staff-notices test (staff marker in the push data); migration `0025_staff_push.sql`. Mobile: `navigation/r5staffOps.test.tsx` "R5-NTF-3 staff device only (NTF-11/12)" (3 tests, including the Android "Staff" channel). |
| R5-STF-3 | BUILT | API: `staff/r5staffOps.test.ts` "a price publish carries the change; a campaign publish its kind; an archive is an archive". Mobile: `navigation/r5staffOps.test.tsx` "reads what changed, the campaign by kind, and archives". |
| R5-STF-4 | BUILT | `navigation/r5staffOps.test.tsx` "‹ Today and the status badge share one row; the title is title-md; lateness is the window row, not a badge". |
| R5-STF-5 | BUILT | `navigation/r5staffOps.test.tsx` "Rename opens the field above the list, with the pencil on that row; Save sends the new name". |
| R5-STF-6 | BUILT | `navigation/r5staffOps.test.tsx` "R5-STF-6 STF-18 voided" (2 tests). |
| R5-STF-9 | BUILT | `navigation/r5staffContent.test.tsx` "R5-STF-9 lists without the search field the boards don't have" (STF-05, STF-10, STF-33). |
| R5-STF-11 | BUILT | `navigation/r5staffEditor.test.tsx` "category · concerns, before · after care, the clinic deposit rule and visibility read as the board" and "a draft that is not bookable says so". The deposit summary leaves out "over $150" (no threshold exists, D-QA-45; row "STF-03 summaries"). |
| R5-STF-12 | BUILT | `navigation/r5staffContent.test.tsx` "Contact details, FAQ (n) with Live / Draft values, the hours warning, then New question". |
| R5-STF-13 | BUILT | `navigation/r5staffOps.test.tsx` "Ask us → chat, Payment → receipt, Gift card → gift". |
| R5-STF-14 | BUILT | `navigation/r5staffContent.test.tsx` "R5-STF-14 STF-33 policy editor" (2 tests; the history is its own route `staff/policies/[id]/history`). |
| R5-STF-15 | BUILT | `navigation/r5staffOps.test.tsx` "loading shows the four tiles loading, not a generic skeleton"; the existing `navigation/staffOps.test.tsx` R5-STF-15 tests (no sales group, the board's empty sentence). |
| R5-TRT-2 | BUILT | `navigation/r5flows.test.tsx` "filters open as a bottom sheet over the scrim, sized to its content; the scrim closes it". |
| R5-VIS-1 | BUILT | `navigation/booking.test.tsx` "R5-VIS-1: Change in Fresha opens BKG-08 directly; a no-longer-live or laser treatment is not put in the basket". |
| R5-WAL-1 | BUILT | `components/r5ds.test.tsx` "balance help and Package terms are caption 13 semibold in primary". |
| R5-WAL-3 | BUILT | `navigation/r5flows.test.tsx` "R5-WAL-3: WAL-09 / WAL-04 "Send on" field" (2 tests: the board TextField in clinic time; the iOS inline and Android date then time pickers in the clinic zone). |
| R5-WAL-4 | BUILT | `navigation/wallet.test.tsx` R5-WAL-4: body 15/22 in the serif italic, as the WAL-11 board's `<p class="body" style="font-family: var(--font-serif); font-style: italic">`. |
| R5-WEB-1 | BUILT | `web/web.test.ts` "R5-WEB-1 / R5-WEB-2: the gift message card leaves with the ready state…". |
| R5-WEB-2 | BUILT | Same test; the "Keep this text" state is now a Copy review in the deviations row "WAL-11 / WEB-01". |

## §2 Group B rows (D-QA-40)

| Item | Status | Evidence |
| --- | --- | --- |
| TopBar `large` | BUILT | `components/r5ds.test.tsx` "the compact title shows once the large title has scrolled out; screen readers get one header". Row removed. |
| Motion | BUILT | Tab and chip fills use the `duration-state` transition (R5-DS-4 tests). The row is rewritten: it now states only the RN `Animated` implementation, with no board difference. |
| AUT-03 → AUT-07 order | BUILT | `navigation/r5flows.test.tsx` "AUT-07 "Create a new account" returns to AUT-03 with the recorded choices, then AUT-04, then Home". Row removed. |
| HOM-01 concern chips | PASS | Closed in phase 1 (R5-HOM-2); the row was already deleted. |
| TRT-03 price filter | BUILT | `navigation/r5flows.test.tsx` R5-TRT-2 tests (bottom sheet; the five price kinds map onto the board's three groups). The row is rewritten with no board difference left (the data mapping only). |
| SUP-03 "sent" toast | BUILT | `navigation/r5flows.test.tsx` "Done on SUP-05 returns to Get help with the board toast naming the server reference" and "no toast when the question started elsewhere". Row removed. |
| VIS-01 cancelled visits | BUILT | `navigation/r5customer.test.tsx` "a cancelled visit still ahead shows under Upcoming as a Cancelled pass (not the next visit) and opens VIS-05" and "with only a cancelled visit ahead…". Row removed. |
| ACC-04 icons | BUILT | R5-ICN-1 / R5-DEV-7 tests. Row removed. |
| PAY-09 (PDF half) | BUILT | R5-PAY-1 test. |
| PAY-09 (GST half) | WAITS | GST on receipts waits for the clinic (CLIENT-OPEN-ITEMS); the row is kept with that reason. |
| StaffBar back link | BUILT | The STF boards (STF-04, 08, 12, 18, 24; v1.4 STF-25, STF-44) draw "‹ {parent}" as a caption 600 primary link under the StaffBar; it is now that link (`staff/StaffScreen.tsx`). Test `navigation/r5staffOps.test.tsx` "is a caption link with an accessible name, not a button chrome; it goes back". Row removed. |
| STF-06 / STF-20 / STF-35 dates | BUILT | R5-DEV-12 tests: the DateTimeRange values in clinic time and the native picker in the clinic zone. Row removed. |
| SimpleTextEditor toolbar | BUILT | R5-DEV-5 tests. Row removed. |
| EditConflict "Copy my edits" | BUILT | `navigation/r5staffEditor.test.tsx` "copies the unsaved edits straight to the clipboard and confirms with a toast" (`expo-clipboard`, already a dependency). Row removed. |
| PAY-03 sheet | BUILT | `app/pay/_layout.tsx` (the `provider` screen): a bottom sheet sized to its content with the grabber, radius-xl corners, `surface-raised` and the screen behind dimmed (`sheetLargestUndimmedDetentIndex: 'none'`), as `.nb-sheet` over `.nb-scrim`. Native option only; no jest test (jest doesn't draw native sheets). Row removed. |
| STF-25 done | PASS | The v1.4 STF-25 board (line 68) reads "…They'll see it in Wallet.", which is what the app says; only the older handover board has "Receipt sent by text." Existing test: `navigation/staffOps.test.tsx` "nothing changes until confirmed…". Row removed. |
| STF-35 sent | BUILT | Failed phones are tried again for 12 hours. API: `notifications/notifications.test.ts` "STF-35 sent: a phone whose send failed is tried again on the next run; after 12 hours it is dropped". Mobile: `navigation/r5staffOps.test.tsx` "says how many phones were offline and will get it later; nothing when none are left". Row removed. |

## §4

| Item | Status | Evidence |
| --- | --- | --- |
| §4 tablet audit (TAB-* boards; STF-32, STF-36, STF-40, STF-42 checked lightly) | WAITS | Round 6, after NANO-17 (BRIEF). R5-DS-1 (the 560 column) is built above. |

## Counts

- Every row: 13 + 35 + 17 + 1 = 66.
- PASS 5 (R5-HOM-2, R5-DEV-4, R5-ACC-2, HOM-01 concern chips, STF-25 done).
- BUILT 54.
- GATED 3 (R5-BKG-2, R5-BKG-3, R5-VIS-2).
- WAITS 4:
  - R5-ACC-3 `fresha`: who sends reminders;
  - R5-PAY-1 GST half and PAY-09 GST half (the same open item): GST on receipts;
  - §4: round 6.

## Not in the items, seen while checking
- STF-25 done: the v1.4 board reads "Leila has 1 SQT session left."; the app reads "{name} has 1 session left." with no short treatment name, because the instrument carries no short name.
- The staff push marker (Android channel "staff", iOS subtitle "Staff") rides in the push data. A production push adapter must copy it into Expo's `channelId` / `subtitle`; today there is only the development message sender.
