# The 62 deviation rows tagged "D-QA-32: kept (reason)"

Source: `docs/deviations.md` at `2e0c4fb` (NANO-14). The team added the tag itself; none of these rows has an owner answer.
**Owner decision 28 Oct 2026 (R5-D3): build group B as the board shows; group A waits for the data; groups C and D are accepted; E waits for a design.**

Grouping is the QA reviewer's reading of each row's deviation and reason (28 Oct 2026). Line = line in `docs/deviations.md`.

| Group | Rows |
| --- | --- |
| A. Blocked by missing clinic data, a vendor or a hosting choice (owner/clinic must supply it) | 13 |
| B. Buildable as the board shows: the team chose a different version (to be fixed, owner decision 28 Oct) | 17 |
| C. Closest truthful copy where the fact does not exist (allowed by D-QA-32) | 6 |
| D. Extra behaviour or edge state the board does not define (team addition, needs owner nod) | 25 |
| E. Requirement with no board yet (needs a design first) | 1 |

## A. Blocked by missing clinic data, a vendor or a hosting choice (owner/clinic must supply it) (13)

| # | Line | Board | What differs | Team's reason |
| --- | --- | --- | --- | --- |
| 1 | 9 | ENT-02 "Update now" | Disabled on iOS until the server supplies `app.storeUrl.ios`. Android falls back to `https://play.google.com/store/apps/details?id=<package>`. | The App Store ID doesn't exist yet. |
| 7 | 19 | AUT-03 "Read the terms" | Opens `/legal/terms` (ACC-11), still a placeholder. | Real terms/privacy text is release blocker R1 (AUTH 10). |
| 15 | 36 | Imagery | The nine approved website photos are bundled in the app and referenced by key; the clinic's own photos go through Media (STF-36) and replace them item by item. | Sample content until the clinic uploads its own; rights still to confirm (R07). |
| 17 | 38 | BKG-08 prefill | Nothing is passed to Fresha: the link opens the clinic's Fresha page and the basket is not carried over; the board's "What we try to carry over" list stays with its Assumption badge. "Continue to Fresha" is disabled with an explanation when `FRESHA_BOOKING_URL` isn't configured. | What Fresha accepts is unconfirmed (E2); inventing URL parameters would be guessing an API. |
| 26 | 53 | ACC-07 | The request is tracked with a reference and staff are notified; the export file is prepared by the clinic (no automatic export yet). | No export tooling or email vendor yet. |
| 32 | 65 | WAL-07 | Package list and prices are the board's sample list (Sample badge); "Full leg and feet" shows "Back soon" and can't be bought. | Clinic's package list pending. |
| 33 | 66 | WAL-09 | Delivery is by text only; the board's "Send it by" shows Text with no other choice. Time is picked with the native date and time pickers. | Email delivery needs an email vendor (E3). |
| 34 | 67 | WAL-11 / WEB-01 | Claim accepts the code with or without dashes and in any case; "Just keep the code" (WEB-01) needs no API. WEB-02's store buttons (and their card) appear only once `app.storeUrl` has the store links. | Store IDs don't exist yet; a button to nowhere would be a dead end. |
| 42 | 87 | STF-36 | Photos are stored in the API database for development; a production object store is a hosting decision. Thumbnails show only for usable photos. | Hosting not decided. |
| 46 | 93 | STF-23 Today | Without a Fresha read-back the appointments list shows only visits the app knows, with "Bookings live in Fresha". | No Fresha booking or diary API (E2). |
| 50 | 98 | NTF boards "[short link]" | Text and email links use `https://app.nanobeautystar.com/<path>`; the app opens them only once universal/app links are configured. | Domain not confirmed (spec 3). |
| 53 | 103 | STF-23 Today "Here" badge | Not shown; visit rows carry readable status words only. | The visit contract has no checked-in status (NG-ST-9). |
| 57 | 109 | HOM-03 rebook line | The Last visit card has no "Next session usually due in 4 to 6 weeks." line. | The catalogue has no rebook interval per treatment; inventing one would be advice the clinic hasn't given (NG-FE-1, D-N13-18). |

## B. Buildable as the board shows: the team chose a different version (to be fixed, owner decision 28 Oct) (17)

| # | Line | Board | What differs | Team's reason |
| --- | --- | --- | --- | --- |
| 3 | 12 | TopBar `large` | Top-level tabs render a static serif large title in content; it doesn't collapse into the bar on scroll yet. | Native large titles can't use the serif token on Android; collapse behaviour lands with the real tab screens. |
| 5 | 14 | Motion | React Native `Animated` + token durations/easings instead of Reanimated. The toast and the shared `Reveal` (AsyncStatus results, Banners, the TRT-02 list after a filter change, OFR-04 ended, PublishState) animate as on MOT-01…07; Reduce Motion is an 80 ms fade. Tab, chip and segment fills change instantly (no colour transition): selection is still carried by the check/fill icon, bold label and border. | Avoids a native dependency; RN `Animated` can't animate a background colour on the native driver (N-DS-1, D-N13-14). |
| 8 | 22 | TRT-07 photo | Dimmed with `opacity-disabled` (0.4) via PhotoFrame `dimmed`; the board uses 0.55. | One token for inactive imagery (DS layer). |
| 9 | 23 | AUT-03 → AUT-07 order | Consents and profile come before the match; "Create a new account" on AUT-07 finishes sign-up instead of returning to AUT-03. | The name is needed to compare with the old record; consents are already recorded. |
| 12 | 27 | HOM-01 concern chips | Labels are the catalogue concern names (e.g. "Loose skin" where the board shows "Skin tightening"). | Chips come from server content (concern `homeRank`), not constants. |
| 13 | 29 | TRT-03 price filter | "Price range" covers from-, range- and per-unit prices; filters open as a native page sheet (iOS) / full modal with Back (Android). | Board offers three price groups for five price kinds. |
| 14 | 33 | SUP-03 "sent" toast | Not built: "Text" opens the phone's messages app; Call/Text are hidden until the clinic phone exists. | In-app messaging is the Inbox (ACC-04/05, NANO-05). |
| 19 | 45 | VIS-01 cancelled visits | Cancelled upcoming visits are listed under Past. | Upcoming lists only visits that will happen. |
| 24 | 51 | ACC-04 icons | Row icons follow the message's destination, not a message type (D-N12-G2). | The inbox contract has no type field. |
| 29 | 62 | PAY-09 | GST is shown as "included" at 5% with a Sample badge; "Share or save PDF" shares the receipt as text. | Tax lines follow the clinic's accountant; no PDF library yet. |
| 35 | 80 | StaffBar back link | Each staff screen shows a "‹ Back" text link under the StaffBar instead of a native header back button. | The StaffBar is the header (ADMIN 01/07); native Back and swipe-back still work. |
| 45 | 92 | STF-06 / STF-20 / STF-35 dates | Start/end and send times are typed as clinic time ("2026-10-31 23:59") with validation, not a picker. | Times must be clinic-local regardless of the phone's zone; the native picker works in device time. |
| 54 | 106 | SimpleTextEditor toolbar | The toolbar offers Bulleted list ("• " lines) only; Bold and Add link are not shown. | Customer screens render plain text, so bold/link markup would show up as stray characters (NG-DS-18, D-N13-13). |
| 55 | 107 | EditConflict "Copy my edits" | Opens the system share sheet (Copy, Notes, Messages…) with the unsaved edits as readable lines, instead of copying straight to the clipboard. | No clipboard dependency in the app; the share sheet's Copy does the same (D-N13-13). |
| 58 | 113 | PAY-03 sheet | PAY-03 is a native form sheet sized to its content (iOS page sheet, Android bottom sheet) over PAY-01. | Board sheet over the scrim; same structure (N-PAY-2). |
| 59 | 114 | STF-25 done | "Session used" says the client sees it in Wallet ("They’ll see it in Wallet."); the board's "Receipt sent by text." is not used. | No receipt text is sent for a redemption (notifications are push/inbox only, NG-ST-10, D-N13-31). |
| 60 | 115 | STF-35 sent | "Delivered to {sent} of {count}." only; "{n} phones were offline and will get it later" is left out. | Failed pushes are not retried, so the second sentence would be untrue (D-N13-29). |

## C. Closest truthful copy where the fact does not exist (allowed by D-QA-32) (6)

| # | Line | Board | What differs | Team's reason |
| --- | --- | --- | --- | --- |
| 10 | 24 | AUT-05…07 without the old app | The match step is skipped rather than showing "We couldn’t find a past account". | No search happened; claiming "not found" would be untrue (C3 export pending). |
| 18 | 40 | BKG-09 failed check | A network failure while checking shows the "not yet" state with Check again and help. | No evidence either way: neither "booked" nor "failed" would be true. |
| 27 | 60 | PAY-06/07 "your time is still held" | Removed. | No slot is held in hand-off mode; packages and gifts have no hold. |
| 51 | 99 | VIS-05 body | "{service} on {date} is cancelled." without "We've told the clinic." | In hand-off mode the cancellation happened in Fresha; the app didn't tell the clinic anything. |
| 56 | 108 | EditConflict without who/when | Staff editors and settings screens name who saved and when from the server's 409 (latest audit entry); a clash the editor finds in the shared cache, or a 409 without an audit entry, says "Someone else saved this while you were editing" (new copy). | The cache carries no author or time; the board's "Another editor … just now" default would be a guess (NG-DS-18). |
| 61 | 116 | STF-37 | No "Sample numbers" badge. | Report tiles are real server counts (D-N13-30). |

## D. Extra behaviour or edge state the board does not define (team addition, needs owner nod) (25)

| # | Line | Board | What differs | Team's reason |
| --- | --- | --- | --- | --- |
| 2 | 11 | ENT-04 timing | Shown once after first launch, only while the OS notification permission is undetermined. | Board doesn't specify timing; avoids repeated prompts. |
| 4 | 13 | Badge text | Uses `overline` size/weight in sentence case. | Badge spec is 12/16 semibold; `overline` is the only 12 px token. |
| 6 | 15 | Storybook | Dev-only route `/dev` (component showcase with light/dark/system switch) instead of Storybook. | Storybook for React Native adds a second app entry and native config for little gain here. |
| 16 | 37 | BKG-01 basket total | The total reads "From $…" whenever any line has a starting price; consultation lines use `settings.consultation.priceCAD`; the 3-hour limit is a constant (`MAX_VISIT_MINUTES`). | Fresha sets the final price and what fits; no setting exists for the visit limit. |
| 20 | 46 | Visits offline copy | Visits are cached in AsyncStorage (`nano.private.visits`), wiped on sign-out and session expiry. | VIS-01 "offline" state; secure storage is too small for a list. Contains treatment names and times only, no tokens. |
| 21 | 47 | Add to calendar | iOS asks for write-only calendar access before showing the system sheet; Android uses the insert intent with no permission. A denied or failed calendar shows a short toast. | No broad calendar read permission (guideline 08). |
| 22 | 48 | ACC-02 | Names are required (as at sign-up); saving a changed number first saves the other fields, then asks for the code. | Matches the AUT-04 contract; the number is the identity and changes only after its code. |
| 23 | 49 | ACC-03 | The OS permission is not requested here, only explained with "Open settings"; switches are stored preferences that the dispatcher reads. | Asking at a moment of intent (ENT-04) is the platform guidance. |
| 25 | 52 | ACC-06 Consents | Tapping "Consents" shows the full consent history inline instead of a separate screen. | No board or route exists for the history; PRIV 02 asks for it to be auditable. |
| 28 | 61 | PAY-08 | Shown after 30 seconds without an answer, with Check again; the server keeps asking the provider every minute and on each check. | Board doesn't define the timeout. |
| 30 | 63 | WAL-01 | Gift cards you sent appear under "Gifts you sent"; reconciling instruments show "Checking" instead of a value. | Board shows only owned value; sent gifts need a place for WAL-04 "sent". |
| 31 | 64 | WAL-04 sender | "Change send time" before sending; "Resend" after sending (a new code replaces the old one, which stops working). A sender never sees the balance of a claimed card. | Codes are stored only as hashes, so a resend must issue a new code. |
| 36 | 81 | STF-03 | All board sections are built; "Preparation and aftercare" and "Deposit rule" are read-only summaries (care copy is clinical content, R04; the deposit is set once in Rules), and "Per unit" pricing stays only for a service already priced that way. | R04 clinical content; one deposit rule for all treatments (STF-32). |
| 37 | 82 | STF-03 unsaved-changes prompt | Not added; a failed save keeps the edits on the phone instead (savefailed state). | Board defines savefailed, not a leave prompt. |
| 38 | 83 | STF-08 "Open rules" | Linked from the "Second approver is off" banner for people who can change rules. | Corrected in NANO-12 (ST-22). |
| 39 | 84 | STF-09 | Owner self-publish is the confirm dialog on STF-03/40; STF-09 is the review screen for queued items (approve, or send back with a reason). | Same decision, one dialog per edit screen. |
| 40 | 85 | STF-12 | Filters by time span (1, 7, 30, 90 days), person and item text; shows up to 500 entries. | Board shows the three filters only. |
| 41 | 86 | STF-13/38 | Invites go to a mobile number (identity is the phone, A6), not an email; access starts when that number signs in; the invite lasts 7 days. Staff titles ("[Title to confirm]") are not shown. | Sign-in is phone-only; titles live with professionals (STF-22, NANO-08). |
| 43 | 88 | STF-41 | Import reads a CSV export (e.g. Fresha's) chosen from Files; Excel files must be saved as CSV first. Unknown categories are created on publish (audited). | No spreadsheet library; Fresha exports CSV. |
| 44 | 89 | STF-42 | A new service without a duration stays a draft (listed in the result as "kept as drafts", NG-ST-1) to be finished in STF-03 while the rest of the import is published or submitted; "Import both" creates a second service with the same name. Rows for a service with unpublished edits or a waiting approval show "Has unpublished edits" and are skipped. An Editor's import skips rows whose category doesn't exist yet (only Owners create categories). | Publish rules require a duration; drafts in progress are never overwritten; categories are customer-visible. |
| 47 | 95 | STF-34 Home layout | "Save draft" stores a draft only; an Owner publishes it (STF-09 confirm), an Editor submits it to Approvals. Offers are reordered with the shared ReorderList (drag handle, Move up / Move down) and removed with a bin button; the rating-line row says "The Fresha rating under the hero" instead of quoting the numbers. | NG-ST-16 / D-N13-05; the rating values are clinic content not shown on this screen. |
| 48 | 96 | STF-01 "Support text" (STF-10) | Built in NANO-10; the tile opens STF-10. | Corrected in NANO-12 (ST-14). |
| 49 | 97 | ACC-06 analytics opt-in | "Help improve the app" switch added to the privacy hub. | Spec 4 needs an analytics consent; AUT-03's board has exactly three choices, so it isn't added there. |
| 52 | 100 | STF-10 | Support questions use the shared draft/publish editor (question, answer paragraphs, on-hub switch). | Same governance as other content (ADMIN 05). |
| 62 | 137 | STF-36 photo details | Alt text, rights and Save / Archive / Restore / Delete are edited under the grid for the selected photo. | The board shows selection only; these controls are needed to make a photo usable (R07; N-SEL-15). |

## E. Requirement with no board yet (needs a design first) (1)

| # | Line | Board | What differs | Team's reason |
| --- | --- | --- | --- | --- |
| 11 | 25 | AUTH 07 biometrics | Not implemented. | "Should" requirement with no board or copy; to be designed with ACC-03 (NANO-05). |
