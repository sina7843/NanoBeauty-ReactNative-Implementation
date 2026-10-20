# NANO-13 fix brief: QA round 3 (19 Oct 2026)

The work order for one Claude Code session. Read it all before you edit anything; it was written for Claude Code.

- Repo: `sina7843/NanoBeauty-ReactNative-Implementation` at `abdfedb` (NANO-12). Line numbers are from `abdfedb` and may drift.
- Audit scope: all 158 designed boards and every state (`data-props` tweaks), the design system (68 components, tokens, fonts, motion), the API, the notification templates and the web pages.
- **188 open items: 2 High, 79 Medium, 107 Low.** 98 are carried over from QA round 2 (re-checked on 19 Oct; all still open, 3 of them regressions) and 90 are new in round 3.
- Earlier items still open from round 1: DS-12 (partially-fixed), DS-21 (partially-fixed), FE-2 (partially-fixed), ISSUE-2 (regressed), ST-24 (partially-fixed), ST-25 (not-fixed), WEB-4 (partially-fixed), WP-18 (partially-fixed), WP-29 (partially-fixed). Each one is covered by an item below.
- Owner decisions: `qa/2026-10-19/DECISIONS.md` (D-QA-11…18) + `qa/2026-10-10/DECISIONS.md` (D-QA-01…10). Binding.
- Data: `qa/2026-10-19/findings.json`. Comparison with earlier rounds: `qa/2026-10-19/COMPARISON.md`.
- **Done means the QA gate passes:** `qa/2026-10-19/QA-GATE.md`, 100 % board-state conformance.

## Rules for this pass

1. Obey `CLAUDE.md`, except where the D-QA decisions override it.
2. Order of authority for "what is correct": D-QA-* → D-N12-* / repo `DECISIONS.md` → `IMPLEMENTATION_DECISIONS.md` → `Requirements.md` → board `reference/nano-beauty-dev-handover-v1.2.1/canvas/<ID>.dc.html` (markup + `data-props` + `renderVals()`), its render `renders/light|dark/<ID>__<state>.webp`, the component spec `design-system/components/<Name>/` (README, `bundle.js`, `bundle.css`) → repo conventions.
3. For each item: open the board/state and the code, confirm the problem, fix it, then set its status line. If it turns out not to be a bug, write `not a bug: <one line why>`. Fixes that need a product answer go to `QA-QUESTIONS.md` and the chat (QA-GATE §8). Never write `fixed` for a partial fix.
4. Build shared components once (phase 2) before the screens that use them.
5. Truth first: never fake booking, payment, redemption, delivery or publish success.
6. Every logic fix gets a test (API: vitest on PGlite; mobile: jest-expo + RNTL). Visual fixes are verified in the QA gate with screenshots.
7. A new intentional difference goes in `docs/deviations.md` only with a cited decision or the tech team's OK. Out-of-date rows are corrected (D-QA-17).
8. Paths: `app/`, `components/`, `staff/`, `i18n/`, `theme/`… are under `apps/mobile/src/`; `apps/api/…` and `packages/…` are from the repo root.
9. Status line values: `open` → `fixed` | `not a bug: …` | `blocked: … (asked …, answer …)`.

## How to run

- `npm ci` · `docker compose -f compose.docker.yaml up -d --build` (Postgres, API :4000, Metro :8081; `docs/docker.md`) · mock data: `qa/2026-10-19/load_mock_data.py` (port it into the repo, see NG-DOC-5).
- Sign-in codes: `GET http://localhost:4000/v1/dev/otp?phone=<10 digits>`. Test numbers and staff roles: see `START-HERE.md` in the handover, or the docstring of `load_mock_data.py`.
- Gate before each commit: `npm run check`. Run the API tests on Node 22 and Node 24 (D-QA-13).

## Phases

1. **Phase 1: API, data truth and test gate**: 26 items (1 High, 15 Medium, 10 Low)
2. **Phase 2: Design-system components, fonts, tokens, motion, tablet layout**: 17 items (1 High, 5 Medium, 11 Low)
3. **Phase 3: Customer screens**: 67 items (0 High, 15 Medium, 52 Low)
4. **Phase 4: Staff workspace**: 71 items (0 High, 42 Medium, 29 Low)
5. **Phase 5: Docs, decisions and handover records**: 7 items (0 High, 2 Medium, 5 Low)
6. **QA gate**: `QA-GATE.md` in full. Loop until 100 %.
7. **Report**: `QA-REPORT.md`, status docs, and the CLAUDE.md completion format.

## Index

| ID | Sev | Screens | Title | Phase |
| --- | --- | --- | --- | --- |
| [NG-API-1](#ng-api-1) | H | STF-25 | Desk redemption of an unclaimed gift needs no code | 1 |
| [N-ACC-1](#n-acc-1) | M | NTF-01, NTF-02, NTF-03, NTF-04, NTF-05, NTF-06, NTF-07, NTF-08, NTF-10 | No per-channel copy: SMS and email get the push title/body, with no email subject or CTA label | 1 |
| [N-ACC-6](#n-acc-6) | M | NTF-03, NTF-04 | Visit moved/cancelled bodies leave out the deposit outcome; NTF-04 CTA differs | 1 |
| [NG-API-2](#ng-api-2) | M | STF-24, NTF-03 | Customer told "Your change was approved" when nothing was approved | 1 |
| [NG-FE-9](#ng-fe-9) | M | TRT-05 | Promo price state can't be built and isn't documented | 1 |
| [NG-ST-1](#ng-st-1) | M | STF-41/42 | Editor import submit fails completely | 1 |
| [NG-ST-11](#ng-st-11) | M | STF-29 | Older open questions can vanish | 1 |
| [NG-ST-15](#ng-st-15) | M | STF-11 | Searching by code never shows the customer | 1 |
| [NG-ST-16](#ng-st-16) | M | STF-34 | Owner Save publishes Home immediately | 1 |
| [NG-ST-25-open](#ng-st-25-open) | M | STF-38 | ST-25 still open: no Resend invite / Give access again | 1 |
| [NG-ST-9](#ng-st-9) | M | STF-23 | Today counts cancelled visits and shows raw statuses | 1 |
| [NG-WP-2](#ng-wp-2) | M | WAL-01, WAL-04 | A voided gift without refund is labelled "Refunded" to the buyer | 1 |
| [NG-WP-3](#ng-wp-3) | M | PAY-03 | Interrupted Klarna/Affirm or 3-D Secure payments are never checked on relaunch | 1 |
| [NG-WP-4](#ng-wp-4) | M | NTF-10 | Support-reply push opens the inbox list and shows the full staff reply on the lock screen | 1 |
| [NG-WP-5](#ng-wp-5) | M | NTF-07 | Gift text has no sender or amount | 1 |
| [NG-X-1](#ng-x-1) | M | Gate | An API test depends on the Vancouver winter offset | 1 |
| [N-ACC-7](#n-acc-7) | L | NTF-03 | One approved move can send NTF-03 twice | 1 |
| [NG-API-10](#ng-api-10) | L | STF-05/06 | Template can duplicate this year's campaign | 1 |
| [NG-API-11](#ng-api-11) | L | — | Contract drift | 1 |
| [NG-API-4](#ng-api-4) | L | — | Customer writes the onboarding gate misses | 1 |
| [NG-API-5](#ng-api-5) | L | STF-25 | gift.orderId and the gift message reach staff | 1 |
| [NG-API-8](#ng-api-8) | L | STF-25 | Staff can redeem a gift sent to them | 1 |
| [NG-API-9](#ng-api-9) | L | — | 400 vs 409 for business refusals | 1 |
| [NG-WP-12](#ng-wp-12) | L | WAL-01 | After desk use of an unclaimed gift, the buyer sees the spend | 1 |
| [NG-WP-6](#ng-wp-6) | L | NTF-02, NTF-05, NTF-09, NTF-11, NTF-12, NTF-01 | Notification copy still off the boards | 1 |
| [NG-WP-9](#ng-wp-9) | L | WAL-04 mine | Gift recipient sees the buyer's purchase line and order reference | 1 |
| [NG-DS-1](#ng-ds-1) | H | WAL-13 | Gift design grid stretches the last tile | 2 |
| [NG-DS-18](#ng-ds-18) | M | STF-03/06/16/22/23/29/31/32/36/37 | Design-system components not built | 2 |
| [NG-DS-2](#ng-ds-2) | M | All pushed screens | Native header titles and back labels use the system font | 2 |
| [NG-DS-3](#ng-ds-3) | M | WAL-03 | PackageBalance badges sit next to the label instead of the right edge | 2 |
| [NG-DS-5](#ng-ds-5) | M | All small buttons | Small buttons use weight 500 instead of 600 | 2 |
| [NG-FE-4](#ng-fe-4) | M | TRT, OFR, Home | Prices show cents ("$250.00") | 2 |
| [N-DS-1](#n-ds-1) | L | MOT-01, MOT-03, MOT-04, MOT-05, MOT-06, MOT-07 | Only the toast animates: no state/reveal transitions from the motion boards | 2 |
| [N-DS-2](#n-ds-2) | L | MOT-03, MOT-04, PAY-04, PAY-05, BKG-09 | Success/error haptics are defined but never fired | 2 |
| [N-DS-4](#n-ds-4) | L | TAB-01, TAB-02, TAB-03, TAB-04, TAB-05, TAB-06, TAB-07 | StaffBar tablet layout only widens the side padding | 2 |
| [N-DS-7](#n-ds-7) | L | PAY-01 | WalletPayButton is a custom Pressable in the brand font | 2 |
| [N-DS-8](#n-ds-8) | L | STF-09, MOT-07 | ApprovalItem diff has no muted panel and no second-approval badge | 2 |
| [NG-DS-14](#ng-ds-14) | L | SUP-03, AUT-03 | Nested-text chips lose their shape | 2 |
| [NG-DS-17](#ng-ds-17) | L | Various | Icon set incomplete (58 of 98 design icons) | 2 |
| [NG-DS-8](#ng-ds-8) | L | OfferCard, MemberStatus | Text-link touch targets are 40 dp, not 48 | 2 |
| [NG-DS-9](#ng-ds-9) | L | — | focusRing token unused; literals remain | 2 |
| [NG-DS-other](#ng-ds-other) | L | Various | Smaller component drifts | 2 |
| [NG-FE-18](#ng-fe-18) | L | AUT-02, OFR-01/02/03 | Text links render as tertiary buttons | 2 |
| [N-BKG-2](#n-bkg-2) | M | VIS-01 | Visits FAB reads 'Book appointment' instead of 'Book' | 3 |
| [N-ENT-2](#n-ent-2) | M | HOM-02 | 'Your value' list (packages, gift cards) missing on signed-in Home | 3 |
| [N-ENT-3](#n-ent-3) | M | HOM-02 | 'Before your visit: N steps' care reminder row missing | 3 |
| [N-ENT-4](#n-ent-4) | M | HOM-02, HOM-03 | Messages bell (with unread dot) missing from signed-in Home header | 3 |
| [N-PAY-1](#n-pay-1) | M | PAY-01, PAY-09 | Payment modal's first screen has no Back/Close | 3 |
| [N-PAY-2](#n-pay-2) | M | PAY-03 | Klarna/Affirm hand-off is a full screen, not the designed sheet | 3 |
| [N-TRT-1](#n-trt-1) | M | ACC-01, ACC-07, ACC-08, BKG-10, CAR-01, OFR-01, OFR-03, OFR-04, SUP-02, SUP-03, TRT-02, TRT-05, TRT-06 | iOS back labels don't match the boards | 3 |
| [NG-BV-1](#ng-bv-1) | M | VIS-02, VIS-05, BKG-08 | A hidden treatment in the basket breaks every hand-off | 3 |
| [NG-BV-3](#ng-bv-3) | M | VIS-06 | Early visits are told they are inside 48 hours | 3 |
| [NG-BV-4](#ng-bv-4) | M | BKG-01, BKG-10 | No "Step 1 of 5" stepper | 3 |
| [NG-BV-6](#ng-bv-6) | M | VIS-01 guest | Guest Visits: Sign in is secondary and Book shows | 3 |
| [NG-FE-1](#ng-fe-1) | M | HOM-03 | "Last visit" card missing | 3 |
| [NG-FE-2](#ng-fe-2) | M | HOM-02 offline | Compact pass can't be tapped | 3 |
| [NG-FE-3](#ng-fe-3) | M | OFR-01/04, TRT-05/06/07 | Offline and error banners sit outside the screen gutter | 3 |
| [NG-X-2](#ng-x-2) | M | SUP-01/03, BKG-09, VIS-06 | Sample clinic phone and hours show no Sample badge | 3 |
| [N-ACC-13](#n-acc-13) | L | ACC-03 | Notification switches aren't grouped in a surface card; quiet-hours caption is hard-coded | 3 |
| [N-ACC-14](#n-acc-14) | L | ACC-08, ACC-09 | Deletion CTAs scroll with the content instead of sitting in the pinned footer | 3 |
| [N-ACC-15](#n-acc-15) | L | ACC-09, ACC-10 | Deletion steps share one route: header Back on ACC-09 skips ACC-08, and ACC-10 still shows a header with Back | 3 |
| [N-ACC-16](#n-acc-16) | L | ACC-11 | Policy typography and meta row differ | 3 |
| [N-ACC-18](#n-acc-18) | L | ACC-01 | Staff workspace row value shows role names | 3 |
| [N-BKG-10](#n-bkg-10) | L | VIS-07 | Past visit has no Receipt row; Aftercare hidden on missed | 3 |
| [N-BKG-5](#n-bkg-5) | L | VIS-01 | Empty Past tab is a bare 'Past' EmptyState | 3 |
| [N-BKG-6](#n-bkg-6) | L | BKG-01 | Service picker shows the caption, basket and browse link in every state | 3 |
| [N-BKG-7](#n-bkg-7) | L | BKG-01 | Search with no match leaves an empty bordered box | 3 |
| [N-BKG-9](#n-bkg-9) | L | VIS-05 | Visit cancelled has no refund rows and no deviation row for it | 3 |
| [N-ENT-5](#n-ent-5) | L | HOM-02 | In-app mode pass eyebrow reads 'Next appointment' instead of 'Next visit' | 3 |
| [N-PAY-3](#n-pay-3) | L | PAY-04, PAY-05, PAY-06, PAY-07, PAY-08 | Status screens show a header and inline actions | 3 |
| [N-PAY-4](#n-pay-4) | L | PAY-02 | Bank-verification state is not shown on the card form | 3 |
| [N-PAY-5](#n-pay-5) | L | WAL-01 | Membership row has no "Active" value; package row subtitle lacks the detail | 3 |
| [N-PAY-6](#n-pay-6) | L | WAL-01 | Guest Wallet has no Account button | 3 |
| [N-PAY-7](#n-pay-7) | L | WAL-01 | Small state differences on Wallet | 3 |
| [N-PAY-8](#n-pay-8) | L | WAL-02, WAL-03, WAL-04 | Ledger rows lack plus/minus icons and use another subtitle format | 3 |
| [N-PAY-9](#n-pay-9) | L | WAL-08 | No value is preselected and the preview shows $0 | 3 |
| [N-TRT-2](#n-trt-2) | L | TRT-07, TRT-04, SUP-02 | 'Ask the clinic' / 'No, contact the clinic' open SUP-03 without a topic | 3 |
| [N-TRT-3](#n-trt-3) | L | TRT-03, TRT-05 | Professional names show the full 'Nazanin (Naz)' | 3 |
| [N-TRT-4](#n-trt-4) | L | SUP-01 | Contact card address uses body ink | 3 |
| [N-TRT-5](#n-trt-5) | L | SUP-04, SUP-05 | Blank reply time leaves broken sentences on Ask us and Question sent | 3 |
| [N-TRT-6](#n-trt-6) | L | SUP-02 | 'Did this help?' block styling | 3 |
| [N-TRT-7](#n-trt-7) | L | SUP-04 | Cancelled sign-in leaves a stale Ask us draft and returnTo | 3 |
| [N-TRT-8](#n-trt-8) | L | CAR-01 | Care screen shows the 'Clinic to write' empty state while the catalogue is loading | 3 |
| [NG-API-7](#ng-api-7) | L | WEB-01..04 | Web pages still differ from the boards | 3 |
| [NG-BV-10](#ng-bv-10) | L | BKG-09 | "Not visible" leaves the basket and stale Visits; copy can read "at . " | 3 |
| [NG-BV-11](#ng-bv-11) | L | SUP-03 | Open/closed banner inside the card; empty weekly hours claim "closed" | 3 |
| [NG-BV-12](#ng-bv-12) | L | SUP-03/04/05, VIS-06, BKG-09 | Ask fallback drops the visit/booking reference | 3 |
| [NG-BV-13](#ng-bv-13) | L | SUP-01 | No contact route when reply time and phone are missing | 3 |
| [NG-BV-14](#ng-bv-14) | L | BKG-08 | Not-configured banner repeats the heading and says "Call the clinic" with no Call button | 3 |
| [NG-BV-18](#ng-bv-18) | L | VIS-01 | Past visits still "confirmed" look missed | 3 |
| [NG-BV-5](#ng-bv-5) | L | BKG-12, BKG-08 | No Back/Close when the booking modal opens on these screens | 3 |
| [NG-BV-7](#ng-bv-7) | L | VIS-01 not synced | Upcoming/Past control hidden | 3 |
| [NG-BV-8](#ng-bv-8) | L | VIS-01 offline | Saved copy not checked against the clock | 3 |
| [NG-BV-9](#ng-bv-9) | L | BKG-09, VIS-05 | Status-screen buttons inline instead of a fixed footer | 3 |
| [NG-BV-other](#ng-bv-other) | L | BKG-01, BKG-10, VIS-02/06, SUP-04 | Smaller drifts | 3 |
| [NG-FE-10](#ng-fe-10) | L | AUT-02 | "Use a different number" leaves two phone screens | 3 |
| [NG-FE-11](#ng-fe-11) | L | AUT-03/04 | Each onboarding step may navigate twice | 3 |
| [NG-FE-14](#ng-fe-14) | L | AUT-02 | Opening the code screen without a challenge says "Too many code attempts" | 3 |
| [NG-FE-15](#ng-fe-15) | L | AUT-01/02 | Server errors show as "No connection" | 3 |
| [NG-FE-16](#ng-fe-16) | L | ENT-01 | Dark status-bar icons on the plum splash in light mode | 3 |
| [NG-FE-17](#ng-fe-17) | L | AUT-05..07 | Retry after a failed decision reloads the match | 3 |
| [NG-FE-6](#ng-fe-6) | L | TRT, OFR | iOS back labels likely "(tabs)" or "Back" | 3 |
| [NG-FE-7](#ng-fe-7) | L | TRT-02 | Treatment list has no tab bar | 3 |
| [NG-FE-8](#ng-fe-8) | L | TRT-05 | Empty bordered box when a treatment has no detail rows | 3 |
| [NG-FE-other](#ng-fe-other) | L | AUT-07/08, OFR-01/03/04, TRT-05/07, HOM-02, Main | Smaller screen drifts | 3 |
| [NG-WP-10](#ng-wp-10) | L | WAL-06 | History icons not per item type | 3 |
| [NG-WP-11](#ng-wp-11) | L | WAL-01, WAL-04, WAL-09 | Gift send-time formats inconsistent, no weekday, app vs notifications differ | 3 |
| [NG-WP-14](#ng-wp-14) | L | WAL-12 | Wallet load error shows a skeleton forever | 3 |
| [NG-WP-8](#ng-wp-8) | L | WAL-10 | Review repeats "To" | 3 |
| [NG-WP-other](#ng-wp-other) | L | WAL-04/07/08/11/12, PAY-01/02/09, ACC-02/04/05/06 | Smaller drifts | 3 |
| [N-DS-3](#n-ds-3) | M | MOT-07, STF-09 | Approval result says "Send back" and the send-back flow skips the board's states | 4 |
| [N-DS-5](#n-ds-5) | M | TAB-01, TAB-02, TAB-03, TAB-04, TAB-07 | Tablet aside does not follow the TAB layout (state header, eye preview button, action card grid, column sizes) | 4 |
| [N-DS-6](#n-ds-6) | M | TAB-02, TAB-03, TAB-04 | Tablet previews are text cards instead of the customer components | 4 |
| [N-SEL-1](#n-sel-1) | M | STF-16, STF-22, STF-40 | "This is live" info banners missing or untitled | 4 |
| [N-SEL-12](#n-sel-12) | M | STF-32 | Rules "N unsaved changes" state missing; copy differs | 4 |
| [N-SEL-14](#n-sel-14) | M | STF-35 | Push: no audience choice, no Save draft, scheduled/sent states only as list rows | 4 |
| [N-SEL-16](#n-sel-16) | M | STF-37 | Reports empty state missing | 4 |
| [N-SEL-4](#n-sel-4) | M | STF-15 | Packages empty state is generic | 4 |
| [N-SEL-5](#n-sel-5) | M | STF-16 | Package edit lacks Photo section, Package name/Treatment structure and regular-value helper | 4 |
| [N-SEL-7](#n-sel-7) | M | STF-18 | Gift-card actions: voided/sent states, title, back target and action rows differ | 4 |
| [N-STF-10](#n-stf-10) | M | STF-08 | Approvals list uses plain rows instead of ApprovalItem cards and AuditEntry timeline | 4 |
| [N-STF-11](#n-stf-11) | M | STF-09 | Approval detail actions, reject field and card details differ from ApprovalItem | 4 |
| [N-STF-17](#n-stf-17) | M | STF-23 | Today has no 'Nothing waiting' empty state | 4 |
| [N-STF-18](#n-stf-18) | M | STF-24 | Request detail layout: no AppointmentPass, banner copy, Request group and action hierarchy differ | 4 |
| [N-STF-19](#n-stf-19) | M | STF-26 | Customer search: empty-state copy, result count and row wording | 4 |
| [N-STF-2](#n-stf-2) | M | STF-02, STF-05, STF-10, STF-29 | Staff list filters use SegmentedControl instead of the board's Chip row | 4 |
| [N-STF-22](#n-stf-22) | M | STF-29 | Inbox: no search field and wrong empty state | 4 |
| [N-STF-23](#n-stf-23) | M | STF-30 | Message: failed state lacks 'Not delivered' banner and 'Send by email instead'; copy differs | 4 |
| [N-STF-3](#n-stf-3) | M | STF-02, STF-04, STF-05, STF-10 | Row actions are inline text buttons, not the 'More actions' IconButton / action sheet | 4 |
| [N-STF-4](#n-stf-4) | M | STF-02, STF-05, STF-10, STF-13 | List-screen create buttons sit at the top with the wrong icon and label instead of the bottom bar | 4 |
| [N-STF-6](#n-stf-6) | M | STF-03, STF-06 | Invalid state: banner copy/tone and field-level errors don't match | 4 |
| [N-STF-9](#n-stf-9) | M | STF-07 | Campaign preview has no 'Preview as' Light / Dark / Large text control | 4 |
| [NG-ST-10](#ng-st-10) | M | STF-25 | Promises a receipt by text that never goes out | 4 |
| [NG-ST-12](#ng-st-12) | M | STF-35, TAB-06 | Push has no When control; empty date sends now but says "Scheduled" | 4 |
| [NG-ST-13](#ng-st-13) | M | STF-13/36/41 | Server refusal sentences dropped | 4 |
| [NG-ST-14](#ng-st-14) | M | STF-12 | Audit change lines show raw values | 4 |
| [NG-ST-17](#ng-st-17) | M | STF-16, TAB-03 | No price-vs-regular check | 4 |
| [NG-ST-18](#ng-st-18) | M | STF-17 | Gift presets and designs are raw comma text | 4 |
| [NG-ST-19](#ng-st-19) | M | STF-20 | "Works on" is a raw kind:value field | 4 |
| [NG-ST-2](#ng-st-2) | M | STF-17, STF-18 | Wrong text from i18n key collisions | 4 |
| [NG-ST-20](#ng-st-20) | M | STF-28 | Match is never disabled | 4 |
| [NG-ST-21](#ng-st-21) | M | STF-03/06/16/42 | Phone action buttons stack after the whole form | 4 |
| [NG-ST-22](#ng-st-22) | M | STF-06/07, TAB-02 | No Placement section; templates don't prefill; preview ignores unsaved edits | 4 |
| [NG-ST-23](#ng-st-23) | M | STF-25 | Redeem flow states missing | 4 |
| [NG-ST-24](#ng-st-24) | M | STF-10/18/24/26/27/31/33/37/39, TAB-04 | Other state and copy gaps | 4 |
| [NG-ST-26](#ng-st-26) | M | STF-34/36/38/40/42 | Skeleton forever on load error | 4 |
| [NG-ST-3](#ng-st-3) | M | STF-06, STF-20 | A mistyped date silently keeps the old date | 4 |
| [NG-ST-4](#ng-st-4) | M | STF-03/06 | Network failure on save shows "Offline: read only" while online | 4 |
| [NG-ST-5](#ng-st-5) | M | STF-17/31/32 | Settings 400s hide the server reason | 4 |
| [NG-ST-6](#ng-st-6) | M | STF-03/06/16 | Publish/Submit stay disabled after fixing missing fields until Save draft | 4 |
| [NG-ST-7](#ng-st-7) | M | STF-06 | Pause/Resume/End throw away unsaved edits | 4 |
| [NG-ST-8](#ng-st-8) | M | STF-06 | Campaign header shows the wrong lifecycle state | 4 |
| [N-DS-10](#n-ds-10) | L | TAB-06 | Push tablet: no audience choice, no Save draft, preview not a notification mock | 4 |
| [N-DS-11](#n-ds-11) | L | TAB-07 | Import review tablet: count tiles in the main column and no table | 4 |
| [N-DS-9](#n-ds-9) | L | TAB-05 | Rules aside copy differs from TAB-05 | 4 |
| [N-SEL-10](#n-sel-10) | L | STF-22 | Professional edit: consent banner and visibility copy | 4 |
| [N-SEL-11](#n-sel-11) | L | STF-31 | Clinic info: no "Text line" field | 4 |
| [N-SEL-13](#n-sel-13) | L | STF-33 | Policies: list intro and Sample-text warning missing | 4 |
| [N-SEL-15](#n-sel-15) | L | STF-36 | Media: empty state, upload icon, rights tone and status labels | 4 |
| [N-SEL-17](#n-sel-17) | L | STF-38 | Team member: banner titles, badge tone and roles visibility | 4 |
| [N-SEL-18](#n-sel-18) | L | STF-39 | Editors cannot archive although the board shows the Editor archive dialog | 4 |
| [N-SEL-19](#n-sel-19) | L | STF-40 | FAQ editor: Sample badge, FAQBlock preview and Add question style | 4 |
| [N-SEL-2](#n-sel-2) | L | STF-16, STF-17, STF-20, STF-22, STF-31, STF-32, STF-33, STF-34, STF-35, STF-40 | Header row: PublishState detail and "Preview as a customer" eye button missing | 4 |
| [N-SEL-20](#n-sel-20) | L | STF-41 | Import file step: heading, file row and duration banner tone | 4 |
| [N-SEL-21](#n-sel-21) | L | STF-42 | Import review: back label, conflicts footer, reference and row links | 4 |
| [N-SEL-3](#n-sel-3) | L | STF-15, STF-19, STF-21, STF-33 | List chrome differs: SegmentedControl filters, inline action buttons, generic search, New button at top with pencil icon | 4 |
| [N-SEL-6](#n-sel-6) | L | STF-17 | Gift-card settings: no up-front offline read-only, wrong labels and saved copy | 4 |
| [N-SEL-8](#n-sel-8) | L | STF-20, STF-19 | Promo edit: field-level errors and labels | 4 |
| [N-SEL-9](#n-sel-9) | L | STF-21 | Professionals list: footnote, Paused label and service count missing | 4 |
| [N-STF-1](#n-stf-1) | L | STF-01 | Staff home tiles: wrong icons where the board glyph exists, wrong radius/count colour, extra gift tile | 4 |
| [N-STF-12](#n-stf-12) | L | STF-11 | Value lookup: search is a TextField + Find button and value rows lack board detail | 4 |
| [N-STF-13](#n-stf-13) | L | STF-12 | Audit entries name items from their ID slug, not the item's real name | 4 |
| [N-STF-14](#n-stf-14) | L | STF-13 | Team list: roles as text instead of RoleBadge; Invited badge tone and date | 4 |
| [N-STF-15](#n-stf-15) | L | STF-14 | No-permission screen title and back button variant | 4 |
| [N-STF-16](#n-stf-16) | L | STF-01, STF-03, STF-04, STF-12, STF-23, STF-24 | Count strings have no singular form ('1 things missing', 'Last 1 days') | 4 |
| [N-STF-20](#n-stf-20) | L | STF-27 | Customer profile order and contact rows differ; clinical-notes caption missing | 4 |
| [N-STF-21](#n-stf-21) | L | STF-28 | Account match: missing heading/intro, reject state and button labels | 4 |
| [N-STF-5](#n-stf-5) | L | STF-02 | Archived service rows lack 'Archived {date} · N visits kept'; restore note above the list | 4 |
| [N-STF-7](#n-stf-7) | L | STF-03 | Service edit header and copy differ: Badge instead of PublishState, absolute 'Saved' time, price types, Editor banner title, FAQ summary | 4 |
| [N-STF-8](#n-stf-8) | L | STF-04 | Categories: move is inline chips (not a Sheet), rename copy differs, New category styling, no error state | 4 |
| [NG-ST-other](#ng-st-other) | L | Various | Smaller drifts | 4 |
| [NG-DOC-1](#ng-doc-1) | M | Handover | Missing handover records | 5 |
| [NG-DOC-2](#ng-doc-2) | M | D-QA-02 | Stale "optional fonts / system fallback" text | 5 |
| [NG-DOC-3](#ng-doc-3) | L | D-QA-09 | Outdated deviation rows remain | 5 |
| [NG-DOC-5](#ng-doc-5) | L | D-QA-06 | No in-repo mock data path | 5 |
| [NG-DOC-6](#ng-doc-6) | L | — | Decision tables broken by blank lines | 5 |
| [NG-DOC-7](#ng-doc-7) | L | — | Wrong tz version in docs | 5 |
| [NG-DOC-9](#ng-doc-9) | L | FIX-BRIEF | Statuses not fully honest | 5 |

## Phase 1: API, data truth and test gate

### NG-API-1

**Desk redemption of an unclaimed gift needs no code** · High · Round 2 (still open)

- [x] **Status:** fixed — redemption of an unclaimed gift needs its `code` (403 none, 409 wrong, rate-limited per instrument); STF-25 sends the searched reference or asks for 'Gift card code' (D-N13-02; wallet.test API-5, staffOps NG-ST-15/NG-API-1).
- **Screens:** STF-25
- **Design:** canvas/STF-25.dc.html, canvas/STF-11.dc.html (state=reference); DECISIONS D-N12-A1
- **Expected:** D-N12-A1: an unclaimed gift card is redeemed at the desk only by its code - the person at the desk must present the code; knowing the internal instrument id (listable via GET /v1/staff/gifts) is not enough.
- **Actual:** POST /v1/staff/redemptions takes only instrumentId; Front desk can list every unclaimed gift id via GET /v1/staff/gifts. Live: $10 redeemed from an unclaimed gift with no code. D-N12-A1 says redeem "by its code".
- **Re-checked 19 Oct:** apps/api/src/wallet/routes.ts:924-930 accepts any unclaimed gift by instrumentId without a code; GET /v1/staff/gifts (:1056) lists ids.
- **Code:** `apps/api/src/wallet/routes.ts:924-931, 1056`
- **Fix:** 1. packages/contracts (staffRedeemSchema): add `code: z.string().trim().max(40).optional()`. 2. apps/api/src/wallet/routes.ts:924-931 POST /v1/staff/redemptions: when `!row.customer_id && row.kind === 'gift_card'` require `body.code` and check `hashCode(body.code) === row.code_hash` (same hash as lookupGift); otherwise throw `HttpError(403, 'forbidden', 'Enter the gift card code to use an unclaimed card.')` (wrong code -> 409 'That code doesn’t match this gift card.'). Rate-limit wrong codes per instrument (reuse throttled). 3. apps/mobile/src/staff/ValueFinder.tsx: keep the searched code in state when the lookup was by code and send it as `code` in the redemption body (:65); when a gift was found by phone and is unclaimed, ask for the code in the picked Card (TextField 'Gift card code'). 4. GET /v1/staff/gifts (:1056) stays for 'giftcard.actions' but its rows must not be usable to redeem without the code (covered by 2).
- **Done when:** wallet.test.ts: extend 'API-5: an unclaimed gift can be used at the desk by its code' - POST /v1/staff/redemptions with instrumentId only -> 403; with the wrong code -> 409; with the right code -> 200 and ledger -amount. Mobile staff test: redeem after code lookup sends `code`.

### N-ACC-1

**No per-channel copy: SMS and email get the push title/body, with no email subject or CTA label** · Medium · Round 3 (new)

- [x] **Status:** fixed — `renderChannels()` gives push/text/email (subject, body, button) per template from the NTF boards; dispatch sends channel-specific data (`text`, `subject`, `cta`) (D-N13-04; templates.test.ts, notifications.test 'per-channel copy'). Screenshots: QA gate.
- **Screens:** NTF-01, NTF-02, NTF-03, NTF-04, NTF-05, NTF-06, NTF-07, NTF-08, NTF-10
- **Design:** canvas/NTF-01.dc.html … NTF-10.dc.html (Text message / Email panels)
- **Expected:** Each board defines separate copy per channel. SMS: 'Nano Beauty: you’re booked for 12D HIFU, Thu 16 Oct, 2:30 pm with Naz. Details and prep: [short link]'. Email subject: 'You’re booked: 12D HIFU on Thu 16 Oct' (NTF-03 'Your visit moved to Tue 20 Oct', NTF-05 'Receipt PAY-88213: $50.00 deposit', NTF-06 'Your $50 refund is on its way', NTF-08 'Your gift for Sara is scheduled', NTF-10 'We replied to your question'). Email CTA: 'View your visit' / 'See your credit' / 'View receipt' / 'See history' / 'View gift' / 'Read the reply'.
- **Actual:** render() returns a single {title, body, href}, and send() hands every channel the same data {title, body, href, link, recipient}. There is no SMS text, no email subject and no CTA label; hrefLabel is not passed. The vendor adapter would have to invent the copy.
- **Code:** `apps/api/src/notifications/templates.ts:195-202, apps/api/src/notifications/dispatch.ts:68-69`
- **Fix:** Extend the template registry so each template returns {push:{title,body}, sms:{text}, email:{subject, body, cta}} (SMS prefixed 'Nano Beauty: ' and ending with the link). Copy the board wording for NTF-01..10, pass the channel-specific fields in send() (data.subject, data.cta, data.text), and add a unit test per template and channel.
- **Done when:** Board state matches (sms, email): screenshot vs canvas/NTF-01.dc.html … NTF-10.dc.html (Text message / Email panels); logic changes covered by a test.
- **Related:** NG-WP-6, WP-29

### N-ACC-6

**Visit moved/cancelled bodies leave out the deposit outcome; NTF-04 CTA differs** · Medium · Round 3 (new)

- [x] **Status:** fixed — `deposit`/`depositAmount` passed from the read-back; NTF-03 adds 'Your deposit carries over.'; NTF-04 'Your {service} visit is cancelled.' and states no deposit outcome the server doesn't know (so no 'See your credit'; deviations row 'NTF-04 deposit outcome', D-N13-04).
- **Screens:** NTF-03, NTF-04
- **Design:** canvas/NTF-03.dc.html, canvas/NTF-04.dc.html
- **Expected:** NTF-03: 'Your visit moved to Tue 20 Oct at 10:00 am. Your deposit carries over.' NTF-04: 'Your 12D HIFU visit is cancelled. Your $50 deposit is now clinic credit.' with email CTA 'See your credit'.
- **Actual:** NTF-03.visit_changed reads 'Your visit moved to {when}. {service}.' with no deposit sentence. NTF-04 reads '{service}, {when}, was cancelled. Any deposit follows the clinic’s policy.' with hrefLabel 'See what happens next'. visits.deposit_cad is synced but isn't passed to the notification data. (NTF-01 professional and the NTF-03 'approved' wording are covered by NG-WP-6 and NG-API-2.)
- **Code:** `apps/api/src/notifications/templates.ts:118-129, apps/api/src/visits/routes.ts:181-182`
- **Fix:** Add deposit (deposit_cad) to the data at visits/routes.ts:182. NTF-03: add 'Your deposit carries over.' when deposit > 0. NTF-04: use 'Your {service} visit is cancelled.', state the deposit outcome only when the server knows it (truth first), and use hrefLabel 'See your credit' when credit was issued.
- **Done when:** Board state matches (push, sms, email, inbox): screenshot vs canvas/NTF-03.dc.html, canvas/NTF-04.dc.html; logic changes covered by a test.

### NG-API-2

**Customer told "Your change was approved" when nothing was approved** · Medium · Round 2 (still open)

- [x] **Status:** fixed — only done-after-approved notifies; the server reads Fresha first (one NTF-03 'Your visit moved to …' when the read-back shows it, else 'Your change was made'); cancel → 'visit_request_cancel_done'; done from an open status sends nothing (D-N13-03; visits.test NG-API-2 / N-ACC-7).
- **Screens:** STF-24, NTF-03
- **Design:** canvas/NTF-03.dc.html, canvas/STF-24.dc.html (mode=handoff, done)
- **Expected:** NTF-03 'Your visit moved' / 'Your visit moved to Tue 20 Oct at 10:00 am. Your deposit carries over.' is sent only when a change was actually approved and made; a cancel request settled by phone or a request closed as 'done' without approval never tells the customer 'Your change was approved'.
- **Actual:** In hand-off mode done maps to the approved notice, and done is allowed straight from submitted/in_progress/call_needed (incl. cancel requests settled by phone).
- **Re-checked 19 Oct:** visits/routes.ts:32-35 still allow done from submitted/in_progress/call_needed; HANDOFF_OUTCOME (:51) maps done → 'approved' → 'NTF-03.visit_request_approved' (:46, :383-390) for any request type, including cancel requests settled by phone. The copy 'Your change was approved' (templates.ts:21-26) also differs from the NTF-03 board ('Your visit moved to …'). Related new issue: N-ACC-7 (the later Fresha sync also sends NTF-03.visit_changed). apps/api/src/visits/routes.ts:33-35 done allowed from submitted/in_progress/call_needed; :51 HANDOFF_OUTCOME done→'approved' notice also for cancel requests.
- **Code:** `apps/api/src/visits/routes.ts:30-52, 383`
- **Fix:** 1. apps/api/src/visits/routes.ts:32-35 TRANSITIONS: in hand-off mode allow `done` only from `approved` (submitted/in_progress/call_needed -> done becomes `closed` without a customer notice) - simplest: keep the table but in the transition route compute the outcome from the request type and previous status: `const outcome = handoff ? (body.to === 'done' && r.status === 'approved' ? (r.type === 'cancel' ? 'cancelled' : 'approved') : null) : body.to`. 2. :46-51 CUSTOMER_TEMPLATE: add `cancelled: 'visit_request_cancel_done'` with inbox copy 'Your visit was cancelled' / `Reference ${ref}. The clinic cancelled it as you asked.`; keep 'approved' -> NTF-03. 3. apps/api/src/notifications/templates.ts:21-26 'NTF-03.visit_request_approved': title 'Your visit moved', body `Your visit moved to ${d.when}.${d.deposit ? ' Your deposit carries over.' : ''}` - pass the new start time (`when`, formatWhenAt) and deposit flag in the notify data at :383-390; if the new time isn't known yet (hand-off, before sync) use title 'Your change was made' / 'Open your visit to see the new time.' 4. Dedupe with the later Fresha sync NTF-03.visit_changed (N-ACC-7): skip visit_changed when a visit_request_approved for that visit was sent in the last hour.
- **Done when:** apps/api/src/visits/visits.test.ts: hand-off: submitted -> done (cancel request by phone) -> no 'NTF-03.visit_request_approved' notification; approved -> done (change) -> one NTF-03 with 'Your visit moved to …'; cancel request approved -> done -> 'visit_request_cancel_done'.

### NG-FE-9

**Promo price state can't be built and isn't documented** · Medium · Round 2 (still open)

- [x] **Status:** fixed — price kind 'promo' (was, endsAt) computed by /v1/catalog from live campaigns whose eligible line has `serviceId`; STF-06 links lines to a treatment; TRT-05 shows promo + struck price + 'Offer ends 31 Oct'; TRT-02 rows '$320, was $400' (D-N13-07; content.test, discovery.test NG-FE-9).
- **Screens:** TRT-05
- **Design:** canvas/TRT-05.dc.html (price=promo), canvas/TRT-02.dc.html
- **Expected:** TRT-05 price=promo (DISC 07 Must): PriceTag kind 'promo' - promo amount in primary, regular price struck through ('was' $400), note 'Offer ends 31 Oct' (ends-at). Same on TRT-02 list rows.
- **Actual:** No promo kind or was field in the price contract, though the file header claims it is covered.
- **Re-checked 19 Oct:** packages/contracts/src/content.ts:8-14 has no 'promo' kind / was / endsAt; apps/mobile/src/app/treatments/[id].tsx:113 can never render TRT-05 price=promo (DISC 07 Must). No deviations.md row. Fix: add a server-computed promo (amount, was, endsAt) to services from live campaigns and render PriceTag kind='promo' on TRT-05/TRT-02, or document it.
- **Code:** `packages/contracts/src/content.ts:9`
- **Fix:** 1. packages/contracts/src/content.ts:8-14 priceSchema: add 'promo' to kind and optional `was: z.number().nonnegative().optional()`, `endsAt: isoTime.optional()`. 2. Campaign link to services: add optional `serviceId: z.string().optional()` to the offer eligible item schema (content.ts:83) and to the STF-06 eligible editor (apps/mobile/src/app/staff/campaigns/[id]/index.tsx) as a service picker. 3. apps/api/src/content/routes.ts catalog (around :90-108): load live, not paused campaigns (starts_at <= now < ends_at), and for each service with an eligible item where `serviceId === s.id` and `now < was`, return `price: { kind: 'promo', amount: now, was, endsAt: campaign.ends_at }` (server-computed; the base price stays in the DB). 4. apps/mobile/src/app/treatments/[id].tsx:113 already spreads `service.price` into PriceTag - pass `endsAt` formatted with clinicDate(endsAt, zone) (PriceTag expects a formatted string). 5. TRT-02 list row subtitle uses priceLabel(): handle 'promo' ('$320, was $400'). 6. Fix the file-header claim in treatments/[id].tsx and add API test. If the owner prefers not to build it now, instead add a docs/deviations.md row 'TRT-05 promo price not shown; offers show the discount' - but default is to build it.
- **Done when:** API test in apps/api/src/content/content.test.ts 'a live campaign with an eligible service turns its price into promo': seed campaign eligible [{title, serviceId:'svc_laser', was:400, now:320}] -> GET /v1/catalog service svc_laser price {kind:'promo', amount:320, was:400, endsAt}. Mobile components.test 'promo prices announce the regular price' already exists; add discovery.test for TRT-05 showing '$320' and struck '$400'.

### NG-ST-1

**Editor import submit fails completely** · Medium · Round 2 (still open) · regression

- [x] **Status:** fixed — incomplete imported services stay drafts and are returned in `result.keptAsDraft`; the rest is submitted/published; STF-42 result shows the '{n} kept as drafts' banner (D-N13-10; staff.test NG-ST-1).
- **Screens:** STF-41/42
- **Design:** canvas/STF-41.dc.html, canvas/STF-42.dc.html; docs/deviations.md:93
- **Expected:** docs/deviations.md:93: on an Editor import, imported services that are incomplete (e.g. no duration) stay drafts; the rest of the import is submitted. Import submit must never fail as a whole because one row is incomplete.
- **Actual:** The ST-3 completeness check in openApproval now throws 409 for any imported service without a duration, inside the import transaction, so nothing is imported. deviations.md:93 says such rows stay drafts.
- **Re-checked 19 Oct:** apps/api/src/staff/routes.ts:344-348 openApproval throws 409 on missing fields, called for every imported new service on submit at routes.ts:1080-1082 inside the transaction, so an Editor import fails entirely.
- **Code:** `apps/api/src/staff/routes.ts:344-348, 1080-1082`
- **Fix:** 1. apps/api/src/staff/routes.ts: in the import submit handler (around :1080-1082) do NOT call `openApproval` for an imported new service whose completeness check fails. Before calling it, compute the missing fields with the same helper openApproval uses at :344-348 (extract it as `missingFields(service)` if it is inline) and, when non-empty, leave that service in state 'draft' and push `{ id, name, missing }` into a `keptAsDraft` array. 2. Only call openApproval (which may still throw 409 for direct submits from STF-03) for complete rows. 3. Return `keptAsDraft` in the submit response (extend the contract type in packages/contracts staffOps import-submit response). 4. apps/mobile/src/app/staff/import/review.tsx: after submit, if keptAsDraft.length show a Banner tone='warning' title '{n} kept as drafts' with the names and 'Add the missing details, then submit them from Services.' (add keys to i18n/en.ops.ts). 5. Keep openApproval's 409 for single-service submit (STF-03) unchanged.
- **Done when:** Add apps/api test 'Editor import submit keeps incomplete services as drafts and submits the rest' (staff import test file next to routes): import 2 services, one without durationMin, submit as Editor -> 200, complete one has an open approval, incomplete one state 'draft', response.keptAsDraft has its id. Existing STF-03 submit-incomplete 409 test still passes.

### NG-ST-11

**Older open questions can vanish** · Medium · Round 2 (still open)

- [x] **Status:** fixed — GET /v1/staff/inbox filters by status in SQL and pages 50 newest first with a `before` cursor (`{ items, next, total }`); STF-29 queries per filter with 'Show more' (D-N13-06; ops.test NG-ST-11, staffOps NG-ST-11).
- **Screens:** STF-29
- **Design:** canvas/STF-29.dc.html
- **Expected:** STF-29 inbox: each filter (New / In progress / Waiting on client / Done) shows all matching questions, oldest open ones included; the list is paged by the server, not cut to the newest 100 and filtered on the phone.
- **Actual:** App loads status=all and filters locally; the server returns only the newest 100.
- **Re-checked 19 Oct:** inbox/index.tsx:19-20 status=all filtered locally; ops.ts inbox LIMIT 100 newest first.
- **Code:** `app/staff/inbox/index.tsx:19-20 · ops.ts:366`
- **Fix:** 1. apps/api/src/staff/ops.ts:366 GET /v1/staff/inbox: accept `status: z.enum(['new','in_progress','waiting','done','open','all'])` and filter in SQL (`WHERE q.status = $1`), add keyset paging `before` (created_at,id) with LIMIT 50 and return `{ items, next }` (update contract inboxRowSchema list type). 2. apps/mobile/src/app/staff/inbox/index.tsx:19-20: query `/v1/staff/inbox?status=${filter}` with key ['inbox', filter] (useInfiniteQuery for `next`), remove the local filter, add a 'Show more' button when next exists.
- **Done when:** API test: 120 'new' questions -> status=new first page 50 + next cursor; status=waiting returns an old waiting question beyond the newest 100. Mobile test: switching filter requests the server with that status.

### NG-ST-15

**Searching by code never shows the customer** · Medium · Round 2 (still open)

- [x] **Status:** fixed — code lookup returns the holder or, unclaimed, the buyer (`relation`); STF-11/25 have the Phone/Reference SegmentedControl, 'Bought by' header, '$100 of $100 · for Sara M.' and the hand-coins icon (wallet.test API-5, staffOps NG-ST-15).
- **Screens:** STF-11
- **Design:** canvas/STF-11.dc.html (state=phone/reference/notfound)
- **Expected:** STF-11 'Value lookup': SegmentedControl 'Search by' Phone / Reference; searching a gift reference (e.g. 'NB-7K2Q-94') shows ListGroup 'Customer' (holder - or the buyer for an unclaimed gift) and ListGroup 'Value' ('Gift card NB-7K2Q', '$100 of $100 · for Sara M.', value 'Actions'), plus 'Redeem at the desk' (icon hand-coins). Not found: EmptyState 'Nothing found' / 'Check the number or reference. Gift cards bought before 2026 are in the old system.'
- **Actual:** API returns customer null for a code; no Phone/Reference choice.
- **Re-checked 19 Oct:** apps/api/src/wallet/routes.ts:899-903 code lookup returns customer:null; ValueFinder.tsx:74 auto-detects, no Phone/Reference SegmentedControl.
- **Code:** `apps/api/src/wallet/routes.ts:899-903 · staff/ValueFinder.tsx:48`
- **Fix:** 1. apps/api/src/wallet/routes.ts:899-903 (code lookup): load the holder (row.customer_id) or, if unclaimed, the buyer (row.buyer_id) and return `customer: { id, name, phoneMasked, relation: 'holder' | 'buyer' }` (add relation to the lookup contract). 2. apps/mobile/src/staff/ValueFinder.tsx:48,85: replace the regex auto-detect with `<SegmentedControl label={t('lookup.by')} options={[t('lookup.phone'), t('lookup.reference')]} />` driving the param; TextField label/keyboard per mode. 3. Customer group header t(customer.relation === 'buyer' ? 'lookup.boughtBy' : 'lookup.customer') ('Bought by' / 'Customer'). 4. Gift subtitle 'balance of amount · for {recipient}'. 5. Redeem button icon 'hand-coins' (needs NG-DS-17).
- **Done when:** API test: GET /v1/staff/lookup?code=<claimed code> returns customer = holder; unclaimed -> buyer with relation 'buyer'. Staff test: Reference mode sends code=, Phone mode phone=.

### NG-ST-16

**Owner Save publishes Home immediately** · Medium · Round 2 (still open)

- [x] **Status:** fixed — Home layout draft (migration 0013): PUT saves a draft only, POST /publish (Owner, STF-09 confirm) and /submit (Editor → Approvals); STF-34 has PublishState + preview, intro, EmptyState 'No offers on Home', Choose/Replace an offer, 'Also on Home' rating row. ReorderList/SettingRow visuals belong to NG-DS-18 (deviations row STF-34, D-N13-05; ops.test, staffOps NG-ST-16).
- **Screens:** STF-34
- **Design:** canvas/STF-34.dc.html (state=set/empty, role=Owner/Editor)
- **Expected:** STF-34 Home layout: PublishState 'Live' + eye 'Preview as a customer'; intro 'Up to two offers show on Home, in this order. Drag or use the arrows.'; ReorderList of the offers (title + 'Live until 1 Nov'); empty: EmptyState megaphone 'No offers on Home' / 'Home shows treatments only until you add an offer.' + secondary 'Choose an offer' (plus) -> STF-05; set: tertiary 'Replace an offer' (arrows-down-up) -> STF-05; 'Also on Home' overline + SettingRow 'Rating line' / '“4.9 from 357 reviews on Fresha” under the hero. Off until the clinic agrees.'; buttons secondary 'Save draft' and Publish (Owner, via the STF-09 confirm) / Submit (Editor). Saving never goes live by itself.
- **Actual:** Board: Save draft + Publish with confirm, intro, empty state.
- **Re-checked 19 Oct:** apps/mobile/src/app/staff/home-layout.tsx:33,91-95 single Save PUT goes live; also missing intro "Up to two offers show on Home…", EmptyState "No offers on Home", "Replace an offer"/"Choose an offer" → STF-05, rating-line detail copy.
- **Code:** `app/staff/home-layout.tsx:33, 91-95`
- **Fix:** 1. API: store a draft - add `home_layout_draft` (JSONB + version) to app_settings (migration) and change PUT /v1/staff/home-layout to write the draft only; add POST /v1/staff/home-layout/publish (Owner, content.publish; copies draft to live, audit 'published Home layout') and POST /v1/staff/home-layout/submit (Editor -> approval item like other entities). Return `{ live, draft, version, candidates }`. 2. apps/mobile/src/app/staff/home-layout.tsx:33,91-95: 'Save draft' calls PUT; Publish opens the same confirm Dialog as EditorActions ('svc.publishTitle'); Editor sees Submit. 3. Add the intro Text, EmptyState, 'Replace an offer'/'Choose an offer' buttons (router.push('/staff/campaigns')), 'Also on Home' overline and SettingRow for the rating line (NG-DS-18). 4. Replace the 'Up'/'Remove' tertiary buttons with ReorderList (up/down arrow IconButtons for accessibility).
- **Done when:** API test: PUT home-layout then GET /v1/home -> still the old offers until POST publish. Staff test: STF-34 Save draft shows a toast 'Saved' and PublishState still 'Live (draft changes)'; Publish opens a confirm dialog.

### NG-ST-25-open

**ST-25 still open: no Resend invite / Give access again** · Medium · Round 2 (still open)

- [x] **Status:** fixed — POST /v1/staff/team/:id/resend-invite and /restore (team.manage, audited); team() carries invitedAt/expiresAt/removedAt/removedBy/lastRoles; STF-38 shows 'Invite not accepted yet' + Resend invite and 'Access removed … by {name}' + Give access again (D-QA-14, D-N13-11; staff.test, staffOps NG-ST-25).
- **Screens:** STF-38
- **Design:** canvas/STF-38.dc.html (state=active/invited/removed); DECISIONS D-QA-14
- **Expected:** D-QA-14 (in scope now): STF-38 invited state - Badge warning 'Invited', Banner info 'Invite not accepted yet' / 'Sent 23 Sep. The link works for 7 days.' + Button sm secondary icon paper-plane-tilt 'Resend invite'; removed state - Badge neutral 'No access', Banner info 'Access removed' / 'Removed 25 Sep by Naz. Her past actions stay in the audit log.', roles ListGroup 'Roles (one or more)' (ConsentRow Owner 'Everything, including publishing and money', Editor 'Draft and submit content', Front desk 'Appointments, redemption, customers, inbox') and secondary full-width 'Give access again'.
- **Actual:** Blocked on missing API endpoints; not raised as an owner question.
- **Re-checked 19 Oct:** team/[id].tsx:56-57 no Resend invite / Give access again; no API endpoint. apps/mobile/src/app/staff/team/[id].tsx:56-57,84-88 no follow-up actions.
- **Code:** `app/staff/team/[id].tsx:56`
- **Fix:** 1. API apps/api/src/staff/routes.ts (Team section ~:699-765): (a) `POST /v1/staff/team/:id/resend-invite` (pre 'team.manage', throttled): id must be 'invite:<uuid>' of an unaccepted invite; in a transaction revoke it and insert a new staff_invites row with the same phone/roles, created_at now, expires_at now + INVITE_DAYS; audit `invite:<masked>` 'access' 'invited' -> 'invited' reason 'invite resent'; send the 'staff_invite' sms; return team(). (b) `POST /v1/staff/team/:id/restore` body `{ roles: Role[] (min 1) }` (rolesUpdateSchema): only for a customer with no staff_roles and an 'access removed' audit; insert roles under the staff_roles advisory lock, audit 'access' 'removed' -> roles reason 'access given again'; return team(). Refuse with 409 'This person already has access.' if roles exist. 2. team(): add `invitedAt`/`expiresAt` for invites, `removedAt`, `removedBy` (actor first name from the audit row) and `lastRoles` (audit old_value) for removed members; extend teamMemberSchema in packages/contracts. 3. Mobile apps/mobile/src/app/staff/team/[id].tsx:56-88: invited -> Badge tone warning 'Invited', Banner 'Invite not accepted yet' with `t('team.inviteSent', { date: clinicDate(invitedAt), days: 7 })`, Button sm secondary icon 'paper-plane-tilt' 'Resend invite' -> call(`/v1/staff/team/${member.id}/resend-invite`, 'POST', {}, t('team.inviteResent')); removed -> Badge neutral 'No access', Banner 'Access removed' `Removed {date} by {name}. Their past actions stay in the audit log.`, role checkboxes (prefilled with lastRoles) and secondary full-width 'Give access again' -> call(`/v1/staff/team/${member.id}/restore`, 'POST', { roles: current }, t('team.accessGiven')). 4. Remove 'team.followUpBlocked' copy and the ST-25 'blocked' row from docs/deviations.md / FIX-BRIEF; record D-QA-14 in DECISIONS.md.
- **Done when:** API tests (staff team test file): resend-invite revokes the old invite, creates a new one with a fresh expiry and sends an sms; restore gives roles back and writes the audit; restore on an active member -> 409; non-Owner -> 403. Staff test: STF-38 invited shows 'Resend invite', removed shows 'Give access again' and posts the selected roles.

### NG-ST-9

**Today counts cancelled visits and shows raw statuses** · Medium · Round 2 (still open)

- [x] **Status:** fixed — /v1/staff/today excludes cancelled and no-show visits (clinic day); STF-23 shows readable status words. No 'Here' badge: the contract has no checked-in status (deviations row 'STF-23 Today "Here" badge'; ops.test NG-ST-9, staffOps NG-ST-9).
- **Screens:** STF-23
- **Design:** canvas/STF-23.dc.html (mode=inapp, state=ready)
- **Expected:** STF-23 'Today · 6 appointments' lists only today's (clinic time zone) visits that are still on (not cancelled), each 'HH:MM · Name' with caption '{service} · {professional} · checked in' using readable status words and a 'Here' success badge when checked in.
- **Actual:** No status filter; status printed raw.
- **Re-checked 19 Oct:** apps/api/src/staff/ops.ts:178-181 no status filter on visits; today.tsx:26 prints v.status raw.
- **Code:** `apps/api/src/staff/ops.ts:180-183 · app/staff/today.tsx:26`
- **Fix:** 1. apps/api/src/staff/ops.ts:178-181: restrict to today in the clinic zone (start = local midnight via tz, end = next midnight) and `AND v.status NOT IN ('cancelled')` (keep noshow? board shows only active - exclude 'cancelled' and 'noshow'). 2. apps/mobile/src/app/staff/today.tsx:26: replace raw `v.status` with `t(`today.visitStatus.${v.status}`)` (add keys: confirmed '' (omit), pending 'Waiting for confirmation', checked_in 'checked in', completed 'done') and render `<Badge tone='success'>Here</Badge>` for checked-in. 3. Count in the header comes from the filtered list.
- **Done when:** API test (staff ops test): visits today incl. one cancelled and one tomorrow -> /v1/staff/today returns only today's non-cancelled. Mobile: today screen shows no raw 'confirmed'/'cancelled' tokens.

### NG-WP-2

**A voided gift without refund is labelled "Refunded" to the buyer** · Medium · Round 2 (still open)

- [x] **Status:** fixed — buyer's `gift.outcome` refunded/cancelled from the ledger; the void notifies the buyer ('Your gift card for {name} was cancelled', refund sentence only when refunded); GiftCard 'Cancelled' badge and line (D-N13-02; wallet.test NG-WP-2, templates.test, payments.test, components.test).
- **Screens:** WAL-01, WAL-04
- **Design:** canvas/WAL-01.dc.html, canvas/WAL-04.dc.html (role=sent)
- **Expected:** Truth-first: the buyer's GiftCard badge says 'Refunded' only when money actually went back to them; a gift voided without a refund reads 'Cancelled' ('Gift for Sara was cancelled'). The buyer is also told when the clinic cancels their gift (push+email 'A gift card was cancelled'), not only the recipient.
- **Actual:** Any voided status returns 'refunded'; staff can void without refunding. The buyer also gets no notice of the void (truth-first).
- **Re-checked 19 Oct:** apps/mobile/src/payments/InstrumentView.tsx:82 maps any voided status to 'refunded'; apps/api/src/wallet/routes.ts:1131 notifies only the card holder (customer_id), never the buyer of a voided gift. Notification side only: wallet/routes.ts:1131 queues gift_voided only to locked.customer_id (the recipient, if claimed); the buyer gets no notice of the void. Labelling part is outside my boards.
- **Code:** `payments/InstrumentView.tsx:82 · apps/api/src/wallet/routes.ts:1118-1131`
- **Fix:** 1. API apps/api/src/wallet/routes.ts toInstrument (:150-180): add to the sender's `gift` object `outcome: row.status === 'voided' ? (refundedCents > 0 ? 'refunded' : 'cancelled') : null` - compute refundedCents from the refunds joined on the gift's paid attempt (add it to the walletFor query) and add `outcome: z.enum(['refunded','cancelled']).nullable()` to the gift schema in packages/contracts/src/wallet.ts. 2. Void route (:1118-1131): after the transaction also `notify(... customerId: g.buyer_id, template: 'gift_voided', data: { instrumentId: id, name: g.recipient_name, refunded: body.refund ? '1' : '' })` when buyer_id != customer_id. 3. templates.ts gift_voided: title 'Your gift card for {name} was cancelled', body refunded ? 'The clinic cancelled it and refunded you. Refunds take 5 to 10 business days.' : 'The clinic cancelled it. Contact them if you have questions.'; href `/wallet/gift-cards/${d.instrumentId}` for the buyer. 4. Mobile apps/mobile/src/payments/InstrumentView.tsx:82 sentGiftStatus: `if (i.status === 'voided' || g.delivery === 'cancelled') return g.outcome === 'refunded' ? 'refunded' : 'cancelled';` add `cancelled: ['neutral','giftui.status.cancelled']` to GIFT_STATUS (components/Wallet.tsx:101) with 'giftui.status.cancelled': 'Cancelled'; InstrumentView :71 summary uses 'wal.giftCancelled' for cancelled and a new 'wal.giftRefunded' 'Refunded to you' for refunded.
- **Done when:** API test in apps/api/src/wallet/wallet.test.ts: void without refund -> buyer GET /v1/wallet gift.outcome 'cancelled' and a gift_voided notification row for buyer_id; void with refund -> 'refunded'. Mobile components test: sentGiftStatus returns 'cancelled' for voided+outcome cancelled and the badge reads 'Cancelled'.

### NG-WP-3

**Interrupted Klarna/Affirm or 3-D Secure payments are never checked on relaunch** · Medium · Round 2 (still open)

- [x] **Status:** fixed — relaunch resumes `requires_action` as well as `processing`; PAY-04 timeout offers Check again and Choose another method. GET /v1/payments/attempts/:id already asks the provider for every open attempt (reconcile) (D-N13-09; payments.test, wallet navigation NG-WP-3).
- **Screens:** PAY-03
- **Design:** canvas/PAY-03.dc.html (caption 'If the app closes during payment…'), canvas/PAY-04.dc.html
- **Expected:** PAY-03 caption promise: 'If the app closes during payment, we’ll check the result next time you open it.' - an interrupted Klarna/Affirm or 3-D Secure attempt (server status requires_action) is checked on relaunch, not dropped.
- **Actual:** Those attempts stay requires_action; launch resume drops everything except processing, contradicting the PAY-03 promise.
- **Re-checked 19 Oct:** apps/mobile/src/payments/pendingPayment.ts:37-49 resumes only 'processing'; a Klarna/Affirm or 3-D Secure attempt left in requires_action is dropped at launch (matches D-N12-F1 wording but breaks the PAY-03 caption promise).
- **Code:** `payments/pendingPayment.ts:204-206`
- **Fix:** 1. apps/mobile/src/payments/pendingPayment.ts:37-49 resumablePayment: `if (status === 'processing' || status === 'requires_action') return p;` (keep dropping settled/unknown). 2. apps/mobile/src/app/index.tsx:44-48 already routes to '/pay/status' - status.tsx polls requires_action (:45) and shows the 'Confirm with your bank'/provider waiting state; make sure status.tsx offers 'Check again' and 'Choose another method' for requires_action after a timeout. 3. API: GET /v1/payments/attempts/:id should call reconcileById for a requires_action attempt older than 60 s so the provider result is fetched (wallet/routes.ts reconcile helper). 4. Update payments.test.ts:52 (currently expects requires_action -> null) and the D-N12-F1 wording in DECISIONS.md.
- **Done when:** payments.test.ts 'relaunch resumes processing and requires_action, drops settled': resumablePayment(async () => 'requires_action') returns the marker; 'succeeded' -> null. Navigation test: relaunch with marker + requires_action -> '/pay/status' pushed.

### NG-WP-4

**Support-reply push opens the inbox list and shows the full staff reply on the lock screen** · Medium · Round 2 (still open)

- [x] **Status:** fixed — dispatch renders with the notification id (href /account/inbox/<id>); push/text/email name only the topic ('about laser'); ACC-05 hides a button that links to itself (notifications.test, templates.test, account navigation NG-WP-4).
- **Screens:** NTF-10
- **Design:** canvas/NTF-10.dc.html, canvas/ACC-05.dc.html
- **Expected:** NTF-10 push: title 'New reply from Nano Beauty', body 'Nano Beauty replied to your question about laser. Tap to read.' (topic only, never the staff message on the lock screen); opens ACC-05 for that message (nanobeauty://inbox/<id>). Text: 'Nano Beauty: we replied to your question about laser. Read it: [short link]'. Email subject 'We replied to your question'. In ACC-05 the item does not show a 'Read the reply' button linking to itself.
- **Actual:** The message id is only injected for the in-app inbox; the push body is "Reference … {staff message}".
- **Re-checked 19 Oct:** dispatch.ts:97 calls render(n.template, str(n.data)) with no id, so templates.ts:87 href = '/account/inbox' (list); the inbox injects id only at account/routes.ts:248. Push body is templates.ts:86 'Reference {ref}. {message}' (full reply on the lock screen; board: 'Nano Beauty replied to your question about laser. Tap to read.'). Extra: in ACC-05 the NTF-10 item shows a 'Read the reply' button pointing at itself (inbox/[id].tsx:59-63). Fix: render(..., {...str(n.data), id: n.id}); separate push body with topic from ops.ts:414; hide the self-link button.
- **Code:** `apps/api/src/notifications/dispatch.ts:97 · templates.ts:86-87 · account/routes.ts:249`
- **Fix:** 1. apps/api/src/notifications/dispatch.ts:97: `const msg = render(n.template, { ...str(n.data), id: n.id })` so href is `/account/inbox/<id>`. 2. templates.ts: split NTF-10 into inbox copy (keeps 'Reference {ref}. {message}' for ACC-05 body) and push copy: add a `PUSH_COPY` map (or a `push` variant in render(template, data, channel)) with 'NTF-10.support_reply': title 'New reply from Nano Beauty', body `Nano Beauty replied to your question${d.topic ? ` about ${d.topic.toLowerCase()}` : ''}. Tap to read.`; deliverOne uses the channel-specific copy for push/sms/email (sms: `Nano Beauty: we replied to your question about ${topic}. Read it: ${APP_LINK_BASE}${href}`). 3. apps/api/src/staff/ops.ts:414 (where the reply notification is created): include `topic` (the question topic) in data. 4. apps/mobile/src/app/account/inbox/[id].tsx:59-63: hide the href button when `item.href === `/account/inbox/${item.id}``. 5. account/routes.ts:248 keeps injecting id for the inbox.
- **Done when:** API test (notifications test file): staff reply to a 'Laser' question -> delivered push body 'Nano Beauty replied to your question about laser. Tap to read.' and href '/account/inbox/<notificationId>'; the push body does not contain the staff message. Mobile test: ACC-05 for an NTF-10 item renders no 'Read the reply' button.

### NG-WP-5

**Gift text has no sender or amount** · Medium · Round 2 (still open)

- [x] **Status:** fixed — the NTF-07 text carries sender first name and amount: 'Nano Beauty: Leila sent you a $100 gift card. Open it: …' plus email subject/body/button in the data (wallet.test NG-WP-5, templates.test).
- **Screens:** NTF-07
- **Design:** canvas/NTF-07.dc.html
- **Expected:** NTF-07 gift text to the recipient: 'Nano Beauty: Leila sent you a $100 gift card. Open it: [short link]'; email subject 'Leila sent you a Nano Beauty gift card', body 'Leila sent you a $100 Nano Beauty gift card. Open it: app.nanobeautystar.com/gift/7K2Q' with button 'Open your gift'.
- **Actual:** Data is {name, code, link} only; board: "Leila sent you a $100 gift card".
- **Re-checked 19 Oct:** wallet/routes.ts:454 sends data {name: recipient_name, code, link}: the recipient's name, not the buyer's, and no amount. No NTF-07 entry exists in templates.ts, so no copy is rendered at all.
- **Code:** `apps/api/src/wallet/routes.ts:454`
- **Fix:** 1. apps/api/src/wallet/routes.ts:454 deliverGift: load the buyer's first name (`SELECT first_name FROM customers WHERE id = target.buyer_id`) and the gift amount (order amount_cents or the issue ledger line); send data `{ sender: buyerFirst ?? 'Someone', amount: money(amountCents), recipient: target.recipient_name ?? '', code, link }`. 2. Add an 'NTF-07.gift_received' entry to the copy registry in apps/api/src/notifications/templates.ts (sms + email renderers): sms `Nano Beauty: ${d.sender} sent you a ${d.amount} gift card. Open it: ${d.link}`; email subject `${d.sender} sent you a Nano Beauty gift card`, body `${d.sender} sent you a ${d.amount} Nano Beauty gift card. Open it: ${d.link}`, button 'Open your gift'. 3. Make integrations.messages.send render through that template (check integrations.ts message sink for how template ids are used).
- **Done when:** wallet.test.ts: after paying a gift from Leila for Sara ($100), the dev message sink received sms text 'Nano Beauty: Leila sent you a $100 gift card. Open it: https://…/gift/<code>'.

### NG-X-1

**An API test depends on the Vancouver winter offset** · Medium · Round 2 (still open)

- [x] **Status:** fixed — WP-4 test uses the summer instant 2027-06-24T16:00Z ('Thu 24 Jun, 9:00 am'); new templates tests use Oct 2025/2026 instants; NB-20533 sample is -07:00; rule D-N13-01. `apps/api` vitest ran green on node:22-bookworm-slim (v22.23.3, tz 2026c, 185 tests, Docker api-build stage) and on Node 24.13.1 (tz 2025c) locally; the old winter instant gives 10:00 vs 9:00 between them.
- **Screens:** Gate
- **Design:** n/a (test gate); DECISIONS.md D-N12-C9, D-QA-13
- **Expected:** D-QA-13: the app follows official tz data (BC on permanent UTC-7 from Nov 2026). Tests and fixtures must give the same result on any tz version (D-N12-C9 rule), so `npm run check` passes on node:22 (tz 2026c) and Node 24 (tz 2025b).
- **Actual:** wallet.test.ts:502 expects "Thu 24 Dec, 9:00 am"; node:22 (tz 2026c, BC on permanent UTC-7) gives 10:00 am. npm run check fails on the project's own Docker base, and the API-2/3/4 assertions after it never run there. Breaks the team's own rule D-N12-C9.
- **Re-checked 19 Oct:** apps/api/src/wallet/wallet.test.ts:502 still hard-codes "Thu 24 Dec, 9:00 am" for 2026-12-24T17:00Z, so the result depends on the tzdata (UTC-8 vs permanent UTC-7) of the runtime. Not re-run on node:22 here.
- **Code:** `apps/api/src/wallet/wallet.test.ts:493-502`
- **Fix:** 1. apps/api/src/wallet/wallet.test.ts:500-502 ('WP-4 / API-2 / API-3 / API-4' test): replace the winter instant with a summer one that is UTC-7 under every tz version and within the 365-day send window of the fixed test clock (2026-10-06T17:00Z): `gift({ sendAt: '2027-06-24T16:00:00.000Z' })` and `expect(scheduled!.data.when).toBe('Thu 24 Jun, 9:00 am')` (24 Jun 2027 is a Thursday). Keep the comment 'WP-28 house style, clinic time; summer instant so the result does not depend on BC tz data (D-QA-13)'. 2. grep the repo tests for other winter Vancouver instants (`rg "T1[0-9]:00:00.000Z|-08:00" apps/*/src --glob '*.test.*'`) and either move them to Apr-Oct dates or assert in America/Toronto like staff/dates.test.ts. 3. apps/api/src/integrations.ts:182 sample visit NB-20533 `startsAt: '2026-11-13T11:00:00-08:00'` -> `'2026-11-13T11:00:00-07:00'` so the sample shows 11:00 am under the new tz data (see NG-BV-other). 4. Add a one-line rule to DECISIONS.md under D-QA-13: 'Tests never assert a Vancouver wall time between Nov and Mar'.
- **Done when:** Run `npm run check` in the node:22 Docker image (compose.docker.yaml) and on Node 24 locally: wallet.test.ts passes on both, and the API-2/3/4 assertions after line 502 run. `TZ=UTC npx vitest run apps/api/src/wallet/wallet.test.ts` green.

### N-ACC-7

**One approved move can send NTF-03 twice** · Low · Round 3 (new) · confidence: Likely

- [x] **Status:** fixed — a read-back NTF-03/NTF-04 is skipped when the request's own notice was sent within 24 h, and done-after-approved skips its notice when the read-back already told the customer (D-N13-03; visits.test NG-API-2 / N-ACC-7).
- **Screens:** NTF-03
- **Design:** canvas/NTF-03.dc.html (When)
- **Expected:** One 'visit moved' notice per change.
- **Actual:** Marking a hand-off request done queues NTF-03.visit_request_approved. When the next Fresha sync sees the new starts_at, it also queues NTF-03.visit_changed (dedupe key changed:<id>:<starts_at>), so push, text and email can go out twice.
- **Code:** `apps/api/src/visits/routes.ts:46, 190`
- **Fix:** When queuing visit_changed, skip it if a visit_request_approved for the same visit was queued in the last N hours (or share a dedupe key 'moved:<visitId>:<startsAt>' once the new time is known). Check with an integration test: approve → done → sync.
- **Done when:** Board state matches (change request done + next Fresha sync): screenshot vs canvas/NTF-03.dc.html (When); logic changes covered by a test.

### NG-API-10

**Template can duplicate this year's campaign** · Low · Round 2 (still open)

- [x] **Status:** fixed — the campaign template always moves at least one year (`years = 1`); Duplicate already adds a year (ops.test NG-API-10).
- **Screens:** STF-05/06
- **Design:** canvas/STF-05.dc.html (view=menu 'Duplicate'), canvas/STF-06.dc.html (Template)
- **Expected:** STF-05/06 'Duplicate' / template ('Reuse for next year: dates move forward'): the template never returns the same dates as an existing campaign; dates always move at least one year past the source.
- **Actual:** Before the source campaign starts, the template returns the same dates.
- **Re-checked 19 Oct:** entities.ts:684-693 years loop starts at 0; before the source starts it returns the same dates. apps/api/src/staff/entities.ts:684-693 years stays 0 when the source start is in the future, returning the same dates.
- **Code:** `apps/api/src/staff/entities.ts:684-693`
- **Fix:** 1. apps/api/src/staff/entities.ts:684-693: start `let years = 1;` and keep the loop `while (start + years < now()) years++` so a source that is still upcoming this year moves to next year. 2. Same rule for the STF-05 'Duplicate' action if it reuses this code.
- **Done when:** Add a test in the staff entities test file: source campaign starts in the future (this year) -> GET /v1/staff/campaign-templates/halloween returns startsAt = source + 1 year; a source from 2 years ago -> moved to the first future year.

### NG-API-11

**Contract drift** · Low · Round 2 (still open)

- [x] **Status:** fixed — `orderMethodsQuerySchema` (used by the API and by the app's PAY-01 query) and `appliesTo` validated as `offer|service|package|category:<id>` (content.test NG-API-11).
- **Screens:** —
- **Design:** n/a (contracts)
- **Expected:** packages/contracts describes every query and value the API accepts: the `?platform=ios|android` query of GET /v1/orders/:id/methods and the `offer:<id>` form of promo `appliesTo`.
- **Actual:** ?platform= and appliesTo offer:<id> aren't described in packages/contracts.
- **Re-checked 19 Oct:** packages/contracts/src/content.ts:110-114: appliesTo is a free string with no mention of 'offer:<id>'; no ?platform= query is described in the contracts.
- **Code:** `packages/contracts/src/content.ts:112`
- **Fix:** 1. packages/contracts (wallet/payments contracts): add `export const orderMethodsQuerySchema = z.object({ platform: z.enum(['ios','android']).optional() })` with a doc comment (Apple Pay only on iOS, Google Pay only on Android; omitted = all) and use it in apps/api/src/wallet/routes.ts:602 instead of the inline schema; the mobile caller (app/pay/method.tsx) builds the query from it. 2. packages/contracts/src/content.ts:110-114 promoValidateRequestSchema.appliesTo: document and validate the accepted forms with a regex `^(offer:[\w-]+|(service|package|category):[\w-]+)$` (or a z.union) and a comment 'offer:<campaignId> = from an offer page (OFR-01); kind:value = what is being bought'. 3. Run the contract drift check (scripts/audit-coverage.mjs or the existing check) and docs/api section if there is one.
- **Done when:** Contract unit test: orderMethodsQuerySchema.parse({platform:'web'}) throws; promoValidateRequestSchema accepts 'offer:cmp_1' and 'package:laser', rejects 'foo'. `npx tsc -b` passes.

### NG-API-4

**Customer writes the onboarding gate misses** · Low · Round 2 (still open)

- [x] **Status:** fixed — devices, analytics consent, data requests and wallet help use requireOnboarded (device removal stays signed-in only); the app registers push only after sign-up (D-N13-10; security.test NG-API-4).
- **Screens:** —
- **Design:** n/a (API rule); Requirements AUTH onboarding gate
- **Expected:** Every customer write that should wait for finished sign-up (consents + profile) is refused with 'onboarding_required' before it: device registration, analytics consent, data requests, wallet balance help - like preferences, orders and gift claim already are.
- **Actual:** Data requests, devices, analytics consent and wallet help return 200 before consents.
- **Re-checked 19 Oct:** account/routes.ts:273 (devices), :290 (analytics consent), :324 (data-requests) and wallet/routes.ts:828 (wallet help) use requireAuth (signedIn) only; requireOnboarded is applied to preferences (:178), orders and gift claim.
- **Code:** `apps/api/src/account/routes.ts · wallet/routes.ts:828`
- **Fix:** 1. apps/api/src/account/routes.ts:273 (POST /v1/me/devices), :283 (devices/remove - keep signedIn so sign-out can always remove a device), :290 (PUT /v1/me/consents/analytics), :324 (POST /v1/me/data-requests): change `signedIn` to `{ preHandler: kit.requireOnboarded }` (keep `...throttled` where present). 2. apps/api/src/wallet/routes.ts:828 (wallet help POST): `preHandler: kit.requireOnboarded`. 3. Mobile: check the app doesn't call these before onboarding (push token registration in the notifications setup should wait for me.next === 'done'); apps/mobile/src/auth/OnboardingGate already handles 'onboarding_required' refusals.
- **Done when:** Add apps/api/src/security.test.ts case 'customer writes need finished onboarding': a signed-in customer with me.next 'consents' -> POST /v1/me/devices, PUT /v1/me/consents/analytics, POST /v1/me/data-requests, POST wallet help all return 403 onboarding_required; after onboarding -> 200.

### NG-API-5

**gift.orderId and the gift message reach staff** · Low · Round 2 (still open)

- [x] **Status:** fixed — `toInstrument` takes an explicit viewer; staff views carry no gift.orderId or message (D-N13-02; wallet.test API-5).
- **Screens:** STF-25
- **Design:** canvas/STF-25.dc.html, canvas/STF-11.dc.html
- **Expected:** Staff responses never carry a customer's private purchase data: the buyer's order id and the gift message are visible only to the buyer (and the message to the recipient), not in staff lookup/redemption responses.
- **Actual:** "sender" means anyone not the holder, so staff redemption responses include the buyer's order id.
- **Re-checked 19 Oct:** wallet/routes.ts:153 sender = viewer isn't holder; staff redemption passes row.customer_id (null for unclaimed) so gift.orderId and message (:172,178) reach staff.
- **Code:** `apps/api/src/wallet/routes.ts:153, 178`
- **Fix:** 1. apps/api/src/wallet/routes.ts:153 toInstrument: replace the `viewerId` parameter with an explicit `viewer: { kind: 'customer', id } | { kind: 'staff' }`; `sender = viewer.kind === 'customer' && row.customer_id !== viewer.id`; for staff: `orderId: null`, `message: null` (:172-178), role 'owner'-like view without buyer data. 2. Update callers: staff lookup (:899-903, :915), redemption (:931, :950) pass `{ kind: 'staff' }`; customer routes pass `{ kind: 'customer', id }`.
- **Done when:** wallet.test.ts: staff lookup by code of an unclaimed gift and the redemption response -> instrument.gift.orderId null and gift.message null; the buyer's GET /v1/wallet still has orderId.

### NG-API-8

**Staff can redeem a gift sent to them** · Low · Round 2 (still open)

- [x] **Status:** fixed — redemption, adjustment and void refuse an unclaimed gift sent to the staff member's own number (wallet.test NG-API-8).
- **Screens:** STF-25
- **Design:** canvas/STF-25.dc.html
- **Expected:** A staff member can never redeem value that is (or is about to be) their own: besides the holder and the buyer, an unclaimed gift sent to the staff member's own phone number is refused ('Another staff member must redeem your own value.').
- **Actual:** Only the buyer is blocked.
- **Re-checked 19 Oct:** wallet/routes.ts:929 blocks holder or buyer only; an unclaimed gift sent to the staff member's own number is redeemable by them.
- **Code:** `apps/api/src/wallet/routes.ts:929`
- **Fix:** 1. apps/api/src/wallet/routes.ts:929: load the staff member's phone (`SELECT phone_e164 FROM customers WHERE id = $1`, ctx.customerId) and also refuse when `!row.customer_id && row.recipient_phone === staffPhone` with the same 403 message. 2. Apply the same check in the void/adjust routes for gift cards where the staff member is the recipient (wallet/routes.ts:1121 already checks buyer/customer).
- **Done when:** wallet.test.ts: staff Owner with phone X; Maria sends an unclaimed gift to X; Owner redeems with the right code -> 403 'Another staff member must redeem your own value.'; another staff member -> 200.

### NG-API-9

**400 vs 409 for business refusals** · Low · Round 2 (still open)

- [x] **Status:** fixed — card:false and a past / too-far scheduled push time are 409 conflict with the sentence; a scheduled push without a time stays 400 (D-N13-08; ops.test).
- **Screens:** —
- **Design:** DECISIONS D-N12-C1; canvas/STF-32.dc.html, canvas/STF-35.dc.html
- **Expected:** D-N12-C1: business refusals are 409 'conflict' with the server's sentence; 400 'validation_failed' is only for malformed input. 'Card payments are always on.' and 'Choose a send time in the future.' / 'Choose a send time within the next 90 days.' are business refusals -> 409.
- **Actual:** card:false and past sendAt return 400; D-N12-C1 lists them as 409.
- **Re-checked 19 Oct:** staff/ops.ts:94 (card:false) and :441-442 (past/too-far sendAt) throw HttpError(400,'validation_failed'); D-N12-C1 lists them as 409.
- **Code:** `apps/api/src/staff/ops.ts`
- **Fix:** 1. apps/api/src/staff/ops.ts:94: `throw new HttpError(409, 'conflict', 'Card payments are always on.')`. 2. ops.ts:441-442 (push sendAt rules): 409 'conflict' with the same sentences. 3. Grep for other 400s with business sentences in apps/api/src/staff and wallet (`rg "HttpError\(400, 'validation_failed', '[A-Z]" apps/api/src`) and move the ones listed in D-N12-C1 to 409. 4. Mobile: staff/api.ts problemOf already maps a non-version 409 to 'refused' with the message - check push.tsx and rules.tsx show it. Update API tests that expect 400.
- **Done when:** Update apps/api tests: PUT rules with card:false -> 409 conflict 'Card payments are always on.'; POST /v1/staff/push scheduled with a past time -> 409. `npm run check` green.

### NG-WP-12

**After desk use of an unclaimed gift, the buyer sees the spend** · Low · Round 2 (still open)

- [x] **Status:** fixed — a buyer never gets a gift's balance (claimed or not) but `gift.amountCents`; WAL-01/WAL-04 sent show the value bought (D-N13-02; wallet.test API-5).
- **Screens:** WAL-01
- **Design:** canvas/WAL-01.dc.html, canvas/WAL-04.dc.html (role=sent)
- **Expected:** A buyer never sees how the recipient spends the gift, claimed or not (desk use of an unclaimed gift, D-N12-A1, is the recipient's spending). The buyer's card shows the gift value they bought.
- **Actual:** The sender's balance is hidden only once claimed_at is set.
- **Re-checked 19 Oct:** apps/api/src/wallet/routes.ts:160 hides balance from the sender only when claimed_at is set, so desk redemption of an unclaimed gift (D-N12-A1) shows the spend to the buyer.
- **Code:** `apps/api/src/wallet/routes.ts:161`
- **Fix:** 1. apps/api/src/wallet/routes.ts:160 toInstrument: `balanceCents: reconciling || row.kind === 'package' || row.kind === 'membership' || (sender && row.kind === 'gift_card') ? null : s.amount`. 2. Add `amountCents` (the original gift value from the order / issue line) to the sender's gift object (contract packages/contracts/src/wallet.ts gift schema) so the app can show 'Gift value $100'. 3. apps/mobile/src/app/wallet/gift-cards/[id].tsx:74: `const amountCents = receipt?.totalCents ?? g.amountCents` (never i.balanceCents for a sender); payments/InstrumentView.tsx:22 for role sender show the gift value, not balance.
- **Done when:** wallet.test.ts: unclaimed gift redeemed $10 at the desk -> buyer GET /v1/wallet gift instrument balanceCents null and gift.amountCents 10000.

### NG-WP-6

**Notification copy still off the boards** · Low · Round 2 (still open)

- [x] **Status:** fixed — NTF-01 'Thu 16 Oct at 2:30 pm with Naz', NTF-02 'Tomorrow at 2:30 pm' / free-change deadline / inbox 'Your visit is tomorrow', NTF-05 '$50 deposit for …' without a doubled 'for' and D-QA-11 money, NTF-09 count before name, NTF-11 'Inside 48 hours.' without the reference, NTF-12 change kind + /staff/approvals/<id>. NTF-11's time stays the house style (D-N12-A9) (templates.test).
- **Screens:** NTF-02, NTF-05, NTF-09, NTF-11, NTF-12, NTF-01
- **Design:** canvas/NTF-01.dc.html, NTF-02.dc.html, NTF-05.dc.html, NTF-09.dc.html, NTF-11.dc.html, NTF-12.dc.html; ACC-04.dc.html, ACC-05.dc.html
- **Expected:** Board copy per template: NTF-01 push 'You’re booked: 12D HIFU, Thu 16 Oct at 2:30 pm with Naz. See details and prep in the app.'; NTF-02 push title 'Tomorrow at 2:30 pm', body 'Reminder: 12D HIFU tomorrow at 2:30 pm. Free changes end today at 2:30 pm.' and in-app (ACC-04/05) title 'Your visit is tomorrow'; NTF-05 'Receipt: $50 deposit for 12D HIFU. Reference PAY-88213.' (whole dollars per D-QA-11, no double 'for'); NTF-09 '1 SQT session used today. 1 of 4 left, valid until Mar 2027.'; NTF-11 'New request: Jenna T. wants to move Thu 11:30. Inside 48 hours.'; NTF-12 'Maria submitted a price change for 12D HIFU. Review before it goes live.' opening /staff/approvals/<id>.
- **Actual:** NTF-02 title/free-change line; NTF-09 repeats the label; NTF-05 double "for" and $50 vs $50.00; NTF-12 no change type; NTF-01 no professional; NTF-11 lacks "Inside 48 hours".
- **Re-checked 19 Oct:** templates.ts:112-117 NTF-02 title 'Visit reminder' (board 'Tomorrow at 2:30 pm'), body has no free-change deadline; in-app the board title is 'Your visit is tomorrow' (ACC-04/05). :41 NTF-05 'Receipt: $100 for Gift card for Sara.' (orderTitle wallet/routes.ts:132 gives a double 'for'; money() at wallet/routes.ts:60 drops .00). :74 NTF-09 '{label}: 1 session used today'. :136 NTF-11 lacks 'Inside 48 hours.' and appends 'Reference …'. :139 NTF-12 has no change kind (summary is computed at staff/routes.ts:350 and entities.ts:478 but not passed) and href '/staff/approvals' instead of /staff/approvals/:id (route exists: app/staff/approvals/[id].tsx). :108 NTF-01 has no 'with {professional}' (visits.professional_name synced, not in data at visits/routes.ts:182).
- **Code:** `apps/api/src/notifications/templates.ts`
- **Fix:** All in apps/api/src/notifications/templates.ts unless noted: 1. NTF-01 (:108): body `You’re booked: ${d.service}, ${d.when}${d.professional ? ` with ${d.professional}` : ''}. See details and prep in the app.` and make formatWhen output 'Thu 16 Oct at 2:30 pm' for this template (add `formatWhenAt`); pass `professional` (visits.professional_name) in data at apps/api/src/visits/routes.ts:182 and dispatch.ts:163. 2. NTF-02 (:112-117): inbox title 'Your visit is tomorrow' (or 'Your visit is today' for the 3 h reminder); push title `${relativeDay} at ${time}` ('Tomorrow at 2:30 pm'), body `Reminder: ${d.service} ${relativeDay.toLowerCase()} at ${time}. Free changes end ${freeEnd}.` where freeEnd = start - freeChangeHours formatted relative ('today at 2:30 pm'); compute in dispatch.ts:163 and add to data. 3. NTF-05 (:41): body `Receipt: ${d.amount} ${d.item}. Reference ${d.reference}.` and make `itemName` (wallet/routes.ts:132 orderTitle) return 'deposit for 12D HIFU' / 'SQT Bio-Microneedling · 4 sessions' / 'gift card for Sara' without a leading 'for' duplication; money per NG-FE-4. 4. NTF-09 (:74): title 'Session used', body `${d.sessions || 1} ${d.label} session${s} used today.${left ? ` ${d.left} of ${d.total} left${d.until ? `, valid until ${d.until}` : ''}.` : ''}` (label after the count, no 'label:' prefix). 5. NTF-11 (:136): body `New request: ${who} wants to ${what} ${when}.${d.late ? ' Inside 48 hours.' : ''}` without 'Reference …'; pass `late` (isLate on the visit) from visits/routes.ts:332. 6. NTF-12 (:139): body `${who} submitted ${d.change ?? 'a change'} for ${d.item}. Review before it goes live.` with change = the summary already computed at apps/api/src/staff/routes.ts:350 / entities.ts:478 ('a price change'); href `/staff/approvals/${d.approvalId}` (route app/staff/approvals/[id].tsx exists).
- **Done when:** Add apps/api/src/notifications/templates.test.ts with one snapshot per template using the board sample data (Maria/12D HIFU/Thu 16 Oct 2:30 pm/Naz, PAY-88213 $50, SQT 1 of 4 Mar 2027, Jenna T. move Thu 11:30 late, Maria price change 12D HIFU) asserting the exact board strings above.

### NG-WP-9

**Gift recipient sees the buyer's purchase line and order reference** · Low · Round 2 (still open)

- [x] **Status:** fixed — a recipient's card history drops the buyer's purchase/refund lines and shows one 'Gift from {buyer}' line (wallet.test NG-WP-9).
- **Screens:** WAL-04 mine
- **Design:** canvas/WAL-04.dc.html (role=mine)
- **Expected:** WAL-04 (role mine) History shows only what happened to the recipient's card: 'Used at your visit' '12 Sep · NB-19877' '−$20', 'Brought over from the old app'/'Gift from Leila' - never the buyer's purchase line or NB-O order reference.
- **Actual:** Live: Maria's card shows Leila's NB-O-… order line.
- **Re-checked 19 Oct:** apps/api/src/wallet/routes.ts:757-763 returns every ledger line to the owner, including the buyer's 'Gift card bought' purchase line with its NB-O order reference.
- **Code:** `apps/api/src/wallet/routes.ts:759-763`
- **Fix:** 1. apps/api/src/wallet/routes.ts:757-763 GET /v1/wallet/instruments/:id: when `row.kind === 'gift_card' && row.buyer_id && row.buyer_id !== customerId`, exclude kind 'purchase' (and 'refund') lines from `lines`, and add one synthetic line `{ kind: 'issue', label: `Gift from ${buyerFirst}`, amountCents: <initial amount>, reference: null, createdAt: claimed_at ?? sent_at }`. 2. Apply the same filter in /v1/wallet/history (:786-790, already excludes purchase/refund for moves - check the recipient doesn't see the buyer's order row: orders are filtered by o.customer_id, OK).
- **Done when:** wallet.test.ts: Leila buys a gift, Maria claims it -> Maria's GET /v1/wallet/instruments/:id lines contain no 'purchase' kind and no reference starting 'NB-O'; Leila's view unchanged.

## Phase 2: Design-system components, fonts, tokens, motion, tablet layout

### NG-DS-1

**Gift design grid stretches the last tile** · High · Round 2 (still open) · regression

- [x] **Status:** fixed (GiftDesignPicker cells take an exact measured width via the shared `useColumns(3, 8)` hook, no flexGrow; test in components.test.tsx)
- **Screens:** WAL-13
- **Design:** canvas/WAL-13.dc.html (state=selected, state=loading); design-system/components/GiftDesignPicker (.nb-gdp)
- **Expected:** WAL-13 GiftDesignPicker is a fixed 3-column grid (.nb-gdp: grid-template-columns repeat(3, minmax(0,1fr)), gap var(--space-2)=8). Every face has the same size (aspect-ratio 1.58) whatever the number of designs; the 4 seeded designs 'Thank you', 'Birthday', 'Holidays', 'With love' render as 3 + 1, the 4th tile one column wide.
- **Actual:** Gift.tsx:84 gives each cell width 31.5% and flexGrow 1, so with the 4 seeded designs the 4th face fills the whole row and is about 3x taller. Design: fixed 3-column grid (.nb-gdp). Confirmed on the phone (Samsung S21 FE, 19 Oct): with "With love" selected, its tile fills the row and is about 3x taller than the others.
- **Re-checked 19 Oct:** apps/mobile/src/components/Gift.tsx:84 cell { width:'31.5%', flexGrow:1 } — with 4 designs the 4th cell grows to full row width (aspectRatio makes it ~3x taller). Fix: drop flexGrow (or compute width (containerWidth - 2*gap)/3 via onLayout). apps/mobile/src/components/Gift.tsx:84 cell { width: "31.5%", flexGrow: 1 } still stretches a lone last tile.
- **Code:** `apps/mobile/src/components/Gift.tsx:84`
- **Fix:** 1. apps/mobile/src/components/Gift.tsx (GiftDesignPicker): remove `flexGrow: 1` from `styles.cell` (line 84). 2. Make the width exact instead of a % guess: add `const [w, setW] = useState(0)` and `onLayout={(e) => setW(e.nativeEvent.layout.width)}` on the grid View; give each cell `style={[styles.cell, w ? { width: Math.floor((w - 2 * space['2']) / 3) } : null]}`; keep `width: '31.5%'` only as the pre-layout fallback (without flexGrow). 3. Keep `styles.face` aspectRatio 1.58, padding 3 / radius md / border 2 on `styles.item`. 4. Update the comment above `cell` to say 'fixed 3 columns, never grows'.
- **Done when:** Add to apps/mobile/src/components/components.test.tsx: 'GiftDesignPicker keeps a lone last tile one column wide' - render with the 4 seeded designs, fire layout {width: 350} on the radiogroup, expect every cell style width === Math.floor((350-16)/3) and no flexGrow. Manual: WAL-13 on an Android phone, select 'With love' -> tile same size as the others, sitting alone in column 1 of row 2 (compare renders/light/WAL-13.webp).

### NG-DS-18

**Design-system components not built** · Medium · Round 2 (still open)

- [x] **Status:** fixed (components/StaffKit.tsx: EditConflict, FormSection, ImagePicker, MediaTile, SettingRow, ReorderList (+ drag handle), SimpleTextEditor, StatTile, QueueItem, DateTimeRange, exported from components/index.ts, one render test each, all in the /dev gallery. In use: EditConflict on every staff editor and settings screen (409 now carries changedBy/changedAt, D-N13-16), QueueItem on STF-23/STF-29, ReorderList on STF-34 and STF-40, SimpleTextEditor (max 280) and DateTimeRange on STF-06/STF-20. The remaining board adoptions are their own phase-4 items: FormSection N-SEL-5/NG-ST-19/N-STF-6, SettingRow NG-ST-2/NG-ST-18/N-SEL-6/N-DS-9, StatTile NG-ST-24/N-SEL-16/N-DS-11, ImagePicker/MediaTile N-SEL-15/N-DS-6, SimpleTextEditor on STF-40 N-SEL-19. Toolbar = Bulleted list only, D-N13-13)
- **Screens:** STF-03/06/16/22/23/29/31/32/36/37
- **Design:** design-system/components/{EditConflict,FormSection,ImagePicker,SettingRow,ReorderList,SimpleTextEditor,StatTile,QueueItem,DateTimeRange}; canvas/STF-03.dc.html (state=conflict), STF-06, STF-16, STF-22, STF-23, STF-29, STF-31, STF-32, STF-36, STF-37
- **Expected:** Design-system components used by the staff boards must exist and be used: EditConflict (Banner tone warning, title '{who} saved this {when}', body 'Your changes aren’t saved yet. Review theirs first so neither version is lost.', actions secondary sm 'Review their changes' + tertiary sm 'Copy my edits'); FormSection (title, summary when collapsed, open, error, complete, columns 2 on tablet); ImagePicker (states empty/uploading/uploaded/small/rights/alt, ratio 16/10) + MediaTile (src, name, rights, alt, selected); SettingRow (label, detail, kind toggle/value/stepper, unit, locked 'Owner only', changed = amber dot 'Changed, not saved'); ReorderList (items {title, subtitle}, drag handle dots-six-vertical, up/down buttons); SimpleTextEditor (label, value, max e.g. 280 for STF-06 body, toolbar Bold/Bulleted list/Add link, counter); StatTile (label, value amount, change with arrow-up/down, period 'vs last month', bars, states ready/empty 'No data yet'/loading); QueueItem (icon, title, subtitle, status new 'New' info / progress 'In progress' warning / waiting 'Waiting on client' neutral / done 'Done' success, since); DateTimeRange (legend 'When it runs', fields 'Starts'/'Ends' with calendar-blank, caption 'Times are Pacific Time (PT), the clinic's time zone', warning Banner).
- **Actual:** EditConflict, FormSection, ImagePicker, SettingRow, ReorderList, SimpleTextEditor, StatTile, QueueItem, DateTimeRange, MediaTile: staff screens render flat rows and fields instead.
- **Re-checked 19 Oct:** No FormSection/EditConflict/QueueItem/ImagePicker/SimpleTextEditor/DateTimeRange in apps/mobile/src/components (grep). Mine: STF-03/06 flat headlines + generic danger conflict Banner (EditorChrome.tsx:27-39) instead of EditConflict (warning, '{who} saved this {when}', 'Review their changes'/'Copy my edits'); STF-23/29 ListRows instead of QueueItem (today.tsx:31-36, inbox/index.tsx:28-33); STF-06 photo as text Chips (campaigns/[id]/index.tsx:143-156), body TextField maxLength 1000 instead of SimpleTextEditor max 280. No FormSection, EditConflict, SettingRow, ReorderList, StatTile, DateTimeRange, SimpleTextEditor, ImagePicker, MediaTile exports in apps/mobile/src/components/index.ts; affects all my editors/settings (STF-16/17/20/22/31/32/34/35/36/37/40). Conflict uses a danger Banner "Someone else changed this" (EditorChrome.tsx:28) instead of EditConflict warning "{who} saved this {when}"; GiftDesignPicker exists but STF-17 does not use it. No FormSection, ImagePicker/MediaTile, DateTimeRange, SettingRow, ReorderList, SimpleTextEditor, StatTile, QueueItem, EditConflict in apps/mobile/src (grep). EditConflict detail: conflict is a danger Banner "Someone else changed this" + "Load the latest version" (staff/EditorChrome.tsx:28-39) vs warning "{who} saved this {when}" + "Review their changes" / "Copy my edits". These block TAB-01..07 fidelity.
- **Code:** `apps/mobile/src/components/ (missing)`
- **Fix:** 1. Add apps/mobile/src/components/Staff.tsx exports (or new files StaffForm.tsx): EditConflict, FormSection, SettingRow, ReorderList, SimpleTextEditor, StatTile, QueueItem, DateTimeRange, ImagePicker, MediaTile, mirroring the props and copy in reference/.../design-system/components/<Name>/README.md + bundle.js/bundle.css; export them from components/index.ts. Use existing Banner, Button, Badge, TextField, Switch, Skeleton, Icon (needs NG-DS-17 icons). 2. EditConflict: replace the danger Banner in apps/mobile/src/staff/EditorChrome.tsx:27-39 (t('stf.conflict') 'Someone else changed this' + 'Load the latest version') with <EditConflict who={conflict.by} when={relative(conflict.at)} onReview={editor.loadLatest} onCopy={copy draft JSON to clipboard/merge} />; the API conflict payload must carry `by` and `at` (add to the 409 body in apps/api staff entities/services if missing). 3. QueueItem: use in app/staff/today.tsx:31-36 and app/staff/inbox/index.tsx:28-33 instead of ListRow, mapping request/question status to new/progress/waiting/done. 4. FormSection: wrap the field groups of EntityEditScreen and services/[id] (STF-03/06/16/20/22) using the section titles on each board. 5. SimpleTextEditor: campaigns/[id]/index.tsx body field (max 280 per STF-06, replace TextField maxLength 1000) and support-content article body. 6. ImagePicker/MediaTile: campaigns photo (replace text Chips at campaigns/[id]/index.tsx:143-156), media.tsx library grid. 7. SettingRow: settings/rules.tsx, gift-cards/settings.tsx (STF-17, also use GiftDesignPicker there), STF-31/32. 8. ReorderList: home-layout.tsx (STF-34) and services FAQ order (STF-40). 9. StatTile: STF-37 reports (see NG-ST-24). 10. DateTimeRange: campaigns and promo codes start/end (with WallTimeField inside).
- **Done when:** components.test.tsx: one render test per new component checking the board copy (e.g. EditConflict who='Naz' when='2 min ago' renders 'Naz saved this 2 min ago', 'Review their changes', 'Copy my edits'; QueueItem status='waiting' renders 'Waiting on client'; StatTile state='empty' renders 'No data yet'). apps/mobile/src/app/dev/index.tsx gallery shows each. Visual compare with STF-03 conflict state, STF-23, STF-29, STF-06, STF-37.

### NG-DS-2

**Native header titles and back labels use the system font** · Medium · Round 2 (still open)

- [x] **Status:** fixed (navigation/headerOptions.ts `stackHeader(colors)`: title Sora-SemiBold 18 ink, back label Sora-Regular 15, from typography tokens; used by the root, auth, book, pay and dev stacks; headerOptions.test.ts)
- **Screens:** All pushed screens
- **Design:** design-system/components/TopBar (bundle.js TopBar: h1.nb-topbar__title.headline, back span.body); canvas/BKG-01.dc.html, canvas/VIS-02.dc.html
- **Expected:** D-QA-02 brand fonts everywhere. TopBar (design-system TopBar): title is `.nb-topbar__title.headline` = Sora-SemiBold 18/24, colour ink; iOS back label is `.body` (Sora-Regular 15/22) in primary. Applies to every pushed screen ('Book' on BKG-01/08/10/12, 'Visit', 'Change your visit', 'Visit cancelled' on VIS-02/05/06/07, 'Send a gift' WAL-13...).
- **Actual:** headerTitleStyle only sets a colour in every layout; TopBar title should be Sora-SemiBold 18/24 (D-QA-02: brand fonts everywhere).
- **Re-checked 19 Oct:** book/_layout.tsx:183-190 headerTitleStyle sets only color; affects the 'Book' title on BKG-01/08/10/12 and 'Visit'/'Change your visit'/'Visit cancelled' on VIS-02/05/06/07 (root _layout). apps/mobile/src/app/_layout.tsx:86, book/_layout.tsx:21, pay/_layout.tsx:21, dev/_layout.tsx:16 headerTitleStyle only { color }; no fontFamily Sora-SemiBold 18 and no headerBackTitleStyle. Same root as TopBar coverage row.
- **Code:** `apps/mobile/src/app/_layout.tsx:82-88 · book/_layout.tsx:21 · pay/_layout.tsx:21 · dev/_layout.tsx:16`
- **Fix:** 1. Create a shared helper in apps/mobile/src/navigation/headerOptions.ts: `export function stackHeader(colors) { return { contentStyle: { backgroundColor: colors.bg }, headerStyle: { backgroundColor: colors.bg }, headerTintColor: colors.primary, headerTitleStyle: { color: colors.ink, fontFamily: 'Sora-SemiBold', fontSize: 18 }, headerBackTitleStyle: { fontFamily: 'Sora-Regular', fontSize: 15 }, headerShadowVisible: false } }` (take family/size from `typography.headline` and `typography.body` in @nano/design-tokens instead of literals). 2. Use it in apps/mobile/src/app/_layout.tsx:82-88 (keep headerBackButtonDisplayMode 'default'), app/book/_layout.tsx:17-23, app/pay/_layout.tsx:~17-23, app/dev/_layout.tsx:~12-18 and app/auth/_layout.tsx if it sets header options. 3. Android: headerTitleAlign stays left (TopBar android = left aligned), no change.
- **Done when:** Add apps/mobile/src/navigation/headerOptions.test.ts: stackHeader(lightColors).headerTitleStyle has fontFamily 'Sora-SemiBold', fontSize 18, and headerBackTitleStyle.fontFamily 'Sora-Regular'. grep `headerTitleStyle: { color` returns nothing in apps/mobile/src/app. Visual: VIS-02 title 'Visit' in Sora on device.

### NG-DS-3

**PackageBalance badges sit next to the label instead of the right edge** · Medium · Round 2 (still open) · regression

- [x] **Status:** fixed (Wallet.tsx `styles.top` alignSelf stretch; test)
- **Screens:** WAL-03
- **Design:** canvas/WAL-03.dc.html; design-system/components/PackageBalance (.nb-pkg > .nb-pass__top)
- **Expected:** WAL-03 PackageBalance (.nb-pkg): the top row (.nb-pass__top) is full width (`.nb-pkg > .nb-pass__top { width: 100% }`), so 'PACKAGE' sits left and the Sample / 'Expiring soon' badges sit at the right edge.
- **Actual:** pkg alignItems flex-start and the top row has no full width, so Sample / Expiring soon badges hug "PACKAGE".
- **Re-checked 19 Oct:** apps/mobile/src/components/Wallet.tsx:282 pkg alignItems:'flex-start' so the Top row (281, space-between) shrinks to content and badges hug 'PACKAGE'. Fix: alignSelf:'stretch' on top or remove alignItems on pkg. apps/mobile/src/components/Wallet.tsx:282 pkg alignItems flex-start and styles.top (:281) has no alignSelf stretch/width, so badges sit next to "PACKAGE".
- **Code:** `apps/mobile/src/components/Wallet.tsx:17, 281-282`
- **Fix:** 1. apps/mobile/src/components/Wallet.tsx: in `Top` (line ~17) or in PackageBalance where `<Top>` is rendered, give the top row `alignSelf: 'stretch'` - simplest: change `styles.top` (line ~281) to include `alignSelf: 'stretch'`. 2. Keep `styles.pkg.alignItems: 'flex-start'` (it mirrors justify-items:start for the dots and button). 3. Check CreditRow/MemberStatus/GiftCard that also use `styles.top` still look right (they are not flex-start containers, so stretch is a no-op).
- **Done when:** components.test.tsx: 'PackageBalance top row spans the card' - render PackageBalance with sample and status 'expiring', assert the Top View style includes alignSelf 'stretch'. Visual: WAL-03 badges flush right as in renders/light/WAL-03.webp.

### NG-DS-5

**Small buttons use weight 500 instead of 600** · Medium · Round 2 (still open)

- [x] **Status:** fixed (Button sm renders label metrics 14/18 in the semibold face; test)
- **Screens:** All small buttons
- **Design:** design-system/components/Button (bundle.css .nb-btn font-weight 600, .nb-btn--sm 14/18); canvas/BKG-01.dc.html header Close
- **Expected:** `.nb-btn` is font-weight 600 at every size; size sm is 14/18 (bundle.css .nb-btn--sm). So small buttons ('Close' on BKG-01/09, 'Add to calendar'/'Manage' on AppointmentPass, staff back links and row actions, retry) use Sora-SemiBold 14/18.
- **Actual:** Button size sm uses the label variant (Sora-Medium); .nb-btn is 600 at every size.
- **Re-checked 19 Oct:** components/Button.tsx:81 uses Text variant 'label' for size sm; on my boards this hits the BKG-01 and BKG-09 header 'Close' buttons, the AppointmentPass 'Add to calendar'/'Manage' (components/Booking.tsx:81-88) and the VIS-01 error retry. components/Button.tsx:81 sm uses 'label' (Sora-Medium, tokens index.ts:171); affects every staff back link and row action. apps/mobile/src/components/Button.tsx:81 size sm → variant label (Sora-Medium 500); .nb-btn font-weight 600 at all sizes (bundle.css:35-37).
- **Code:** `apps/mobile/src/components/Button.tsx:157`
- **Fix:** 1. apps/mobile/src/components/Button.tsx:81: keep `variant={size === 'sm' ? 'label' : 'labelLg'}` but add `strong` to the Text (Text.tsx applies the strongFace Sora-SemiBold), or switch to a style override `{ fontFamily: 'Sora-SemiBold' }` for sm. 2. Do the same for any other sm-button-like component that renders 'label' for a button label (grep `variant="label"` in components/Chip/SegmentedControl only if the DS says 600 - SegmentedControl/Chip are not .nb-btn, leave them).
- **Done when:** components.test.tsx: 'small buttons use the semibold face' - render <Button size='sm'>Close</Button>, flatten the Text style, expect fontFamily 'Sora-SemiBold', fontSize 14, lineHeight 18.

### NG-FE-4

**Prices show cents ("$250.00")** · Medium · Round 2 (still open)

- [x] **Status:** fixed (D-QA-11: app `money()` drops cents for whole dollars; `apps/api/src/money.ts` used by wallet, staff entities and staff ops; web app-js same rule; Pay buttons, totals, receipts and ledger keep cents where the boards show them via `moneyExact`/`centsExact`, D-N13-12; format.test.ts, money.test.ts, payments.test.ts)
- **Screens:** TRT, OFR, Home
- **Design:** canvas/TRT-02.dc.html, canvas/TRT-05.dc.html, canvas/BKG-10.dc.html, canvas/OFR-01.dc.html; DS bundle.js money() (minimumFractionDigits 0)
- **Expected:** D-QA-11: whole dollars without cents ('From $250', '$95', '$70', '$150'), cents only when the amount is not whole ('$49.50'); thousands separator kept ('$1,250'). Same rule in app, API notifications, web pages and staff screens. The design-system README sample '$1,250.00' is superseded.
- **Actual:** Boards and the DS money() show "From $250"; format.ts uses default fraction digits. The design-system README says "$1,250.00": owner decision needed.
- **Re-checked 19 Oct:** i18n/format.ts:4-9 Intl currency with default 2 fraction digits ('$95.00'). No price is currently rendered on HOM-01..03, but the HOM-02 'Your value' gift row (N-ENT-2, board '$95') will inherit it; owner decision pending. Not listed for my boards but the same root cause shows here: money() (i18n/format.ts:4-9) prints '$70.00' on BKG-10 tiles/total (components/Booking.tsx:228,246,261) and BKG-01 basket lines, where the boards show '$70' / '$150'. Covered by NG-FE-4's owner decision; no separate finding. apps/mobile/src/i18n/format.ts:4 default fraction digits → "$250.00"; DS bundle money() uses minimumFractionDigits 0 → "$250". Needs owner decision (README sample "$1,250.00").
- **Code:** `apps/mobile/src/i18n/format.ts:4`
- **Fix:** 1. apps/mobile/src/i18n/format.ts:4-9: replace CAD with two formatters - `WHOLE = new Intl.NumberFormat(locale, { style: 'currency', currency: 'CAD', minimumFractionDigits: 0, maximumFractionDigits: 0 })` and the existing 2-digit one; `money(amount) = (Number.isInteger(Math.round(amount*100)/100) ? WHOLE : CAD).format(amount).replace(/^CA\$/, '$')`. Update the doc comment to '"$1,250", "$49.50" (D-QA-11)'. 2. apps/mobile/src/i18n/format.test.ts:6-7: expect money(1250) '$1,250', money(50) '$50', add money(49.5) '$49.50'. 3. API: create apps/api/src/money.ts `export const money = (cents) => new Intl.NumberFormat('en-CA', {style:'currency', currency:'CAD', minimumFractionDigits: cents % 100 ? 2 : 0}).format(cents/100).replace('CA$','$')` and use it in wallet/routes.ts:60, staff/entities.ts:78, staff/ops.ts:292 (currently always 2 decimals). 4. apps/api/src/web/app-js.ts:8: same rule (minimumFractionDigits cents%100?2:0). 5. Fix any snapshot/test text with '.00' (`rg "\$[0-9,]+\.00" apps --glob '*.test.*'`). 6. DECISIONS.md: add D-QA-11 row; note in docs/deviations.md that the DS README '$1,250.00' sample is superseded.
- **Done when:** format.test.ts updated cases pass; new apps/api/src/money.test.ts (12500 -> '$125', 4950 -> '$49.50', 125000 -> '$1,250'). Visual: TRT-02 'From $250', BKG-10 tiles '$70', HOM-02 gift row '$95'.

### N-DS-1

**Only the toast animates: no state/reveal transitions from the motion boards** · Low · Round 3 (new)

- [x] **Status:** fixed (components/Reveal.tsx: opacity + 8 pt rise over duration-reveal/state, ease-enter, Reduce Motion 80 ms fade; used by AsyncStatus (keyed on state), Banner, TRT-02 filtered list, OFR-04 ended, PublishState; OfferCard "· {n} h left" in the last day from server time, absolute only under Reduce Motion; tab/chip fills stay instant, documented in deviations "Motion" row, D-N13-14; tests for timing and time left)
- **Screens:** MOT-01, MOT-03, MOT-04, MOT-05, MOT-06, MOT-07
- **Design:** canvas/MOT-01..07.dc.html (enterStyle/reveal), design-system/guidelines/06-motion.md, components/AsyncStatus/README.md, renders/light/MOT-0x__motion=reduced.webp
- **Expected:** MOT boards + guideline 06 + component READMEs: tab/chip/slot fill change over duration-feedback/state (120/180 ms, ease-state); filtered list/tab panel fades in with 8pt rise over duration-state; results (AsyncStatus, success/info Banners, ended offer, PublishState badge) reveal with opacity + translateY(8) over duration-reveal 240 ms ease-enter; Reduce Motion = 80 ms opacity only. AsyncStatus README: icon/title cross-fade duration-state. Offer: "time left" text updates from server time (Reduce Motion: absolute time only).
- **Actual:** useReducedMotion/motion tokens are only used by Toast (and Dialog animationType). Every other change is instant in both modes; OfferCard shows absolute end time only. Truth rules (no count-up, no fake progress, no bounce) are respected.
- **Code:** `apps/mobile/src/theme/motion.ts:22-25, apps/mobile/src/components/Overlay.tsx:179-195, apps/mobile/src/components/Status.tsx:84-113, apps/mobile/src/components/Field.tsx:309-342, apps/mobile/src/components/Chrome.tsx:55-58, apps/mobile/src/components/Discovery.tsx:102`
- **Fix:** Add a small `Reveal` wrapper (Animated.View, opacity 0->1 + translateY 8->0, duration motion.duration.reveal|state, easing motion.ease.enter; when useReducedMotion() → opacity only, duration.reduced, no translate) and use it for AsyncStatus result content (key on state), result Banners on MOT-type screens, the Treatments list after a filter change, and the offer ended state. Animate Chip/TabBar pill background with Animated.timing(duration.state, ease.state) or accept instant (document it). Keep docs/deviations.md "Motion" row in sync (it currently only covers the library choice).
- **Done when:** Board state matches (motion=normal): screenshot vs canvas/MOT-01..07.dc.html (enterStyle/reveal), design-system/guidelines/06-motion.md, components/AsyncStatus/README.md, renders/light/MOT-0x__motion=reduced.webp; logic changes covered by a test.

### N-DS-2

**Success/error haptics are defined but never fired** · Low · Round 3 (new)

- [x] **Status:** fixed (pay/status: haptics.confirmed() once on a provider-confirmed success, haptics.failed() once on a decline, ref-guarded; book/fresha-return: confirmed() once on the evidence-backed "booked" state; wallet.test.tsx asserts both)
- **Screens:** MOT-03, MOT-04, PAY-04, PAY-05, BKG-09
- **Design:** design-system/guidelines/06-motion.md (Haptics), canvas/MOT-04.dc.html
- **Expected:** Guideline 06 Haptics: success notification haptic only when a booking or payment is confirmed; error haptic on a failed payment.
- **Actual:** haptics.confirmed() and haptics.failed() have no callers; only haptics.selection() (Switch, dev screen) is used. Payment success/failed and the Fresha return "booked" state are silent.
- **Code:** `apps/mobile/src/platform/haptics.ts:14-23, apps/mobile/src/app/pay/status.tsx:87,108, apps/mobile/src/app/book/fresha-return.tsx`
- **Fix:** Call haptics.confirmed() once when pay/status first renders the server-confirmed success state (and when fresha-return reaches its confirmed "booked" state); call haptics.failed() once when the payment attempt becomes failed/declined. Guard with a ref so refetches do not repeat it.
- **Done when:** Board state matches (success / failed): screenshot vs design-system/guidelines/06-motion.md (Haptics), canvas/MOT-04.dc.html; logic changes covered by a test.

### N-DS-4

**StaffBar tablet layout only widens the side padding** · Low · Round 3 (new)

- [x] **Status:** fixed (StaffBar tablet: title and "Signed in as {role}" share a row, role right-aligned at the bottom, padding 16/32; test)
- **Screens:** TAB-01, TAB-02, TAB-03, TAB-04, TAB-05, TAB-06, TAB-07
- **Design:** canvas/TAB-01.dc.html, design-system/components/bundle.css .nb-staffbar.is-tablet
- **Expected:** .nb-staffbar.is-tablet: grid "title | role", role caption right-aligned on the title row (align end), padding 16/32.
- **Actual:** layout="tablet" changes paddingHorizontal to 32 only; role caption stays under the title, top padding 12.
- **Code:** `apps/mobile/src/components/Staff.tsx:114-166, 191-196, apps/mobile/src/staff/StaffScreen.tsx:41`
- **Fix:** For layout tablet render title and "Signed in as {role}" in a row (flex-direction row, justify space-between, align flex-end, role textAlign right) below the workspace/env row, and use paddingTop insets.top + space[4].
- **Done when:** Board state matches (all): screenshot vs canvas/TAB-01.dc.html, design-system/components/bundle.css .nb-staffbar.is-tablet; logic changes covered by a test.

### N-DS-7

**WalletPayButton is a custom Pressable in the brand font** · Low · Round 3 (new)

- [x] **Status:** not a bug: D-QA-02 (brand fonts everywhere, no system font) outranks the WalletPayButton README's system-font label, so the label stays Sora-SemiBold 18/22; the drawn button until the provider SDK's native buttons exist is now a documented deviation (D-N13-15, docs/deviations.md)
- **Screens:** PAY-01
- **Design:** design-system/components/WalletPayButton/README.md, bundle.css .nb-wpay
- **Expected:** README: in the built app use the platforms' own buttons (PKPaymentButton, Google Pay button); reference label is 600 18/22 system font (-apple-system / Roboto), never recoloured.
- **Actual:** Custom Pressable with Phosphor apple/google logo and Sora-SemiBold 18/22 label.
- **Code:** `apps/mobile/src/components/Payment.tsx:75-105`
- **Fix:** When the payment provider is chosen, swap to the provider SDK's native Apple Pay / Google Pay buttons; until then set the label fontFamily to the platform system font (undefined fontFamily, fontWeight "600") and add a deviations.md row stating the simulated button.
- **Done when:** Board state matches (all): screenshot vs design-system/components/WalletPayButton/README.md, bundle.css .nb-wpay; logic changes covered by a test.

### N-DS-8

**ApprovalItem diff has no muted panel and no second-approval badge** · Low · Round 3 (new)

- [x] **Status:** fixed (ApprovalItem: `.nb-diff` surface-muted panel, radius-sm, padding 12, one row per "Label: from → to" line, "to" in body semibold; `risk` swaps the header to the warning "Second approval" badge (shield-check), passed on STF-09 when the second approver is on and the approval has high-risk fields; Governance.test.tsx)
- **Screens:** STF-09, MOT-07
- **Design:** design-system/components/ApprovalItem/README.md, bundle.css .nb-diff, canvas/MOT-07.dc.html
- **Expected:** .nb-diff: surface-muted panel, radius-sm, padding 12, rows of dt caption muted / dd body with struck "from", caret, semibold "to"; header badge "Second approval" (warning, shield-check) when risk.
- **Actual:** Diff rendered directly on the card (no panel), "to" in label 14/500; only one change line supported; header always PublishState review.
- **Code:** `apps/mobile/src/staff/Governance.tsx:231-266, 304-306`
- **Fix:** Wrap the diff in a View {backgroundColor: colors.surfaceMuted, borderRadius: radius.sm, padding: space[3], gap: space[2]}, render "to" as <Text variant="body" strong>, and accept a `risk` prop that swaps the header badge for <Badge tone="warning" icon="shield-check">Second approval</Badge>.
- **Done when:** Board state matches (review): screenshot vs design-system/components/ApprovalItem/README.md, bundle.css .nb-diff, canvas/MOT-07.dc.html; logic changes covered by a test.
- **Related:** N-STF-11

### NG-DS-14

**Nested-text chips lose their shape** · Low · Round 2 (still open)

- [x] **Status:** fixed (SupportContext reference and ConsentRow tag are real chip Views with radius xs and padding, no padding spaces; test)
- **Screens:** SUP-03, AUT-03
- **Design:** canvas/SUP-03.dc.html, canvas/AUT-03.dc.html, canvas/VIS-06.dc.html; bundle.css .nb-ref, .nb-consent__tag
- **Expected:** Chips keep their shape: SupportContext reference is `.nb-ref.nb-mono` (inline-block, padding 2px 8px, radius xs, background surface-muted, Sora SemiBold tabular) after 'Your reference '; ConsentRow tag `.nb-consent__tag` (margin-left 4, padding 0 8, radius xs; Required = surface-tint/on-tint, Optional = surface-muted/ink-muted).
- **Actual:** SupportContext reference and ConsentRow tag are nested Text with radius and padding, which RN ignores: square highlights padded with spaces.
- **Re-checked 19 Oct:** components/Auth.tsx:148-152 ConsentRow 'Required'/'Optional' tag is a nested Text with radius/background padded with spaces (RN ignores radius/padding on nested Text). apps/mobile/src/components/Discovery.tsx:296,421 — reference is a nested <Text> with borderRadius/background and ' ' padding; RN ignores radius/padding on nested Text. Same nested-Text reference chip (components/Discovery.tsx:293-297) renders on VIS-06, which passes reference={visit.ref} (late-change.tsx:103); padded with spaces, radius ignored. Discovery.tsx:296/421 and Auth.tsx:148-152 radius/padding on nested <Text> (ignored by RN; padded with spaces).
- **Code:** `Discovery.tsx:296, 421 · Auth.tsx:148-152`
- **Fix:** 1. apps/mobile/src/components/Discovery.tsx:293-297 (SupportContext) and :421 (styles.ref): change the reference line to a row `<View style={{flexDirection:'row', flexWrap:'wrap', alignItems:'center', gap: 4}} accessible accessibilityLabel={t('support.yourReference',{reference})}>` containing `<Text variant='body'>{t('support.yourReference',{reference:''}).trim()}</Text>` and a `<View style={[styles.refChip,{backgroundColor: colors.surfaceMuted}]}><Text variant='body' selectable style={styles.ref}>{reference}</Text></View>` (refChip: paddingVertical 2, paddingHorizontal space['2'], borderRadius radius.xs). Remove the ' ' padding spaces. 2. apps/mobile/src/components/Auth.tsx:146-153 (ConsentRow): render label and tag in a wrapping row View; tag = View with paddingHorizontal space['2'], borderRadius radius.xs, marginLeft space['1'], background surfaceTint/surfaceMuted, containing Text variant caption tone onTint/inkMuted; remove the template-string spaces and `styles.tag` on Text. 3. Do the same anywhere else a nested Text has borderRadius (grep `style={\[styles\.(ref|tag)` and `borderRadius` on Text).
- **Done when:** components.test.tsx: 'reference chip is a View with radius' - render SupportContext reference='NB-20418', find text 'NB-20418', expect its parent View style borderRadius 6 (radius.xs) and the text has no leading/trailing spaces; same for ConsentRow 'Required'. Visual: SUP-03 and AUT-03 chips rounded.

### NG-DS-17

**Icon set incomplete (58 of 98 design icons)** · Low · Round 2 (still open)

- [x] **Status:** fixed (Icon.tsx covers all 98 bundle.js names, *-fill names draw the base glyph with the fill weight; ICONS exported; test against the DS list; board icons restored on STF-01 tiles, ACC-06 Consents/data copy and WAL-04 Resend)
- **Screens:** Various
- **Design:** design-system/components/Icon (bundle.js ICONS); canvas/ICN-01.dc.html
- **Expected:** Design-system Icon set = 98 Phosphor Regular icons (bundle.js ICONS). Missing in the app: arrow-counter-clockwise, arrow-down, arrow-up, arrows-down-up, calendar-dots, chart-bar, chat-circle, clock-clockwise, copy, device-tablet, dots-six-vertical, dots-three, envelope, eye-slash, file-arrow-up, gear, hand-coins, image, link, list-bullets, list-checks, megaphone, minus, note-pencil, paper-plane-tilt, pause, plus, qr-code, stop, tag, text-b, text-italic, tray, upload-simple, users, warning-diamond (+ fill variants house-fill, compass-fill, calendar-blank-fill, wallet-fill, user-circle-fill, star-fill, which the app may cover with weight='fill').
- **Actual:** Missing include copy, gear, link, tag, eye-slash, qr-code, pause, stop, arrow-up/down; screens fall back to near icons.
- **Re-checked 19 Oct:** apps/mobile/src/components/Icon.tsx ICONS has 58 entries; missing e.g. upload-simple, image, dots-six-vertical, arrow-up/down, plus, minus, text-b, list-bullets, link, tray needed by the missing staff components.
- **Code:** `apps/mobile/src/components/Icon.tsx`
- **Fix:** 1. apps/mobile/src/components/Icon.tsx: add a per-icon import `import { XIcon } from 'phosphor-react-native/src/icons/X'` and an ICONS entry for each missing name above (PascalCase of the kebab name, e.g. 'paper-plane-tilt' -> PaperPlaneTiltIcon, 'qr-code' -> QrCodeIcon, 'text-b' -> TextBIcon). 2. For the *-fill names, map to the base icon and render with weight='fill' (check how TabBar renders its selected icon today and reuse). 3. Replace the 'near' fallbacks now used where the board names a missing icon: WAL-04 Resend -> 'paper-plane-tilt'; ACC-06 Consents -> 'list-checks'; STF tablet/staff screens that need plus/minus/arrow-up/down/dots-six-vertical/upload-simple/image/tray (used by NG-DS-18 components). 4. Add a test that every name in the DS list is present.
- **Done when:** Add components.test.tsx 'Icon covers the design-system set': a hard-coded array of the 98 DS names (copied from bundle.js ICONS) -> each `ICONS[name]` defined (export ICONS or an `iconNames` array). `npx tsc` passes.

### NG-DS-8

**Text-link touch targets are 40 dp, not 48** · Low · Round 2 (still open)

- [x] **Status:** fixed (shared TextLink: 24 dp visual, 48 dp target via hitSlop; used by OfferCard and MemberStatus; test)
- **Screens:** OfferCard, MemberStatus
- **Design:** design-system/components/OfferCard, MemberStatus (bundle.css .nb-textlink min-height 24)
- **Expected:** Text links (.nb-textlink, min-height 24) keep a 48 dp touch target (guideline: touch-min 48). OfferCard 'Terms and exclusions'/terms link and MemberStatus 'Questions about your membership?' link.
- **Actual:** minHeight 24 + hitSlop 8; the comment claims 48.
- **Re-checked 19 Oct:** Discovery.tsx:134 hitSlop 8 + :394 minHeight 24; Wallet.tsx:268 hitSlop 8 + :295 minHeight 24 → 40dp.
- **Code:** `Discovery.tsx:133-134, 394 · Wallet.tsx:268, 295`
- **Fix:** 1. apps/mobile/src/components/Discovery.tsx:134 and Wallet.tsx:268: replace `hitSlop={8}` with `hitSlop={hitSlopFor(24)}` from components/press.ts (gives 12 top/bottom -> 48) plus `{ left: 8, right: 8 }`, i.e. `hitSlop={{ ...hitSlopFor(24), left: 8, right: 8 }}`. 2. Keep minHeight 24 (Discovery.tsx:394 textLink, Wallet.tsx:295 link). 3. Fix the comment at Discovery.tsx:133 to say '24 dp visual, 48 dp target via hitSlop'. 4. Create a shared `TextLink` component (see NG-FE-18) and use it here so the rule lives in one place.
- **Done when:** components.test.tsx: 'text links keep a 48 dp target' - render OfferCard and MemberStatus with onQuestions, find the link Pressable by role 'link', expect hitSlop.top + hitSlop.bottom + 24 >= 48.

### NG-DS-9

**focusRing token unused; literals remain** · Low · Round 2 (still open)

- [x] **Status:** fixed (press.tsx `useFocusRing()` + `FocusPressable`: 2 dp violet-600/violet-300 outline 2 dp outside the control while keyboard/switch focused; used by Button, IconButton, ListRow, Card, Chip, SegmentedControl, GiftDesignPicker, AreaPicker, TRT-01 tiles and the StaffKit controls (native Switch keeps the OS focus); TRT-01 tiles use the pressed-overlay token; GiftCard ring uses onBrand; tests incl. a no-#FBF8F4 check)
- **Screens:** —
- **Design:** design-system/tokens.json (shadow focus-ring, opacity-pressed-overlay); canvas/TRT-01.dc.html; design-system/components/GiftCard
- **Expected:** tokens.json shadow focus-ring: 2px ground gap then 2px focus colour (light ring violet-600, dark violet-300) on every focusable control for keyboard/switch access; photo tiles use the pressed overlay token (opacity-pressed-overlay 0.08 ink), not opacity 0.85; GiftCard decorative ring uses onBrand, not a hex literal.
- **Actual:** No keyboard/switch focus ring; TRT-01 tile press uses opacity 0.85; GiftCard ring uses #FBF8F4 instead of onBrand.
- **Re-checked 19 Oct:** focusRing (packages/design-tokens/src/local.ts:15) has no consumer; (tabs)/treatments.tsx:60 opacity 0.85; Wallet.tsx:287 borderColor #FBF8F4.
- **Code:** `theme/local.ts:15 · (tabs)/treatments.tsx:60 · Wallet.tsx:287`
- **Fix:** 1. packages/design-tokens/src/local.ts focusRing: add a hook `useFocusRing()` in apps/mobile/src/components/press.ts returning `{ onFocus, onBlur, style }` (state focused -> `{ borderWidth: focusRing.width, borderColor: ring, padding: 2 }` or an absolutely positioned outline View with gap colour). Apply it in Button, IconButton, ListRow, Chip, SegmentedControl, Switch, GiftDesignPicker items, AreaPicker tiles (Pressable supports onFocus/onBlur on Android TV/keyboard and iOS full keyboard access). 2. apps/mobile/src/app/(tabs)/treatments.tsx:60: replace `pressed && { opacity: 0.85 }` with a pressed overlay `<View style={[StyleSheet.absoluteFill, { backgroundColor: colors.ink, opacity: OPACITY_PRESSED_OVERLAY }]} />` rendered when pressed (iOS) and keep android_ripple. 3. apps/mobile/src/components/Wallet.tsx:287 `ring.borderColor '#FBF8F4'` -> set at render time `{ borderColor: colors.onBrand }` and remove the literal. 4. Add an eslint/grep check in scripts (or a unit test) that `#FBF8F4` does not appear in apps/mobile/src/components.
- **Done when:** Unit test press.test.ts: useFocusRing returns ring colour violet-600 in light, violet-300 in dark when focused. `rg "#FBF8F4|opacity: 0.85" apps/mobile/src` -> no hits. Manual: Android with a keyboard, Tab through TRT-01 tiles shows the ring.

### NG-DS-other

**Smaller component drifts** · Low · Round 2 (still open)

- [x] **Status:** fixed (a AreaPicker and b TRT-01 grids use exact measured column widths; c OfferCard body gap 8 / padding 16, actions gap 12 / margin-top 4; d ServiceCard row body 12/16 gap 4, stacked gap 8, meta gap 12; e AppointmentPass when gap 12; f MemberStatus tier in ink, benefits on-tint; g ServiceBasket total below the box (padding 0 4); h ConsentRow link and OTP Resend are TextLinks, ConsentRow error has the warning-circle icon; i AsyncStatus 28 dp spinner, alert role for results, "Reference " + mono value; j GiftCard label on the face only; k RatingSummary star gap 1 / 8, CareTimeline text gap 2, FAQ row gap 12; tests in components.test.tsx)
- **Screens:** Various
- **Design:** design-system/components/{AreaPicker,ServiceCard,OfferCard,AppointmentPass,MemberStatus,ServiceBasket,ConsentRow,OTPInput,AsyncStatus,GiftCard,RatingSummary,CareTimeline,FAQBlock}; canvas/BKG-10.dc.html (set=men), BKG-01.dc.html (state=several), TRT-01.dc.html, BKG-09.dc.html, VIS-05.dc.html
- **Expected:** Split into explicit sub-points (all from design-system bundle.css/bundle.js): (a) AreaPicker `.nb-areas__grid` repeat(2, minmax(0,1fr)) - odd last tile stays half width ('Chest and abdomen' on BKG-10 men); (b) TRT-01 category grid: odd last tile stays half width; (c) OfferCard `.nb-offer__body` gap 8 padding 16, `.nb-offer__actions` gap 12, margin-top 4; (d) ServiceCard row body padding 12/16 (`.nb-svc--row .nb-svc__body` padding var(--space-3) var(--space-4), gap 4), stacked body gap 8 padding 16, `.nb-svc__meta` gap 12; (e) AppointmentPass `.nb-pass__when` gap 12; (f) MemberStatus tier: `.nb-credit .title-md { color: var(--ink) }` overrides .nb-display, so the tier name is ink, not inkDisplay; benefit body text on-tint (`.nb-credit` color); (g) ServiceBasket `.nb-basket__total` sits BELOW the bordered list (padding 0 4), not inside it; (h) ConsentRow link is a .nb-textlink caption 600 underline, error line has warning-circle icon 16 + caption danger; OTPInput 'Resend code' is a .nb-textlink; (i) AsyncStatus: pending spinner size 28, role 'status' for pending and 'alert' otherwise, reference as caption muted 'Reference ' + `.nb-mono` value; (j) GiftCard: aria-label 'Gift card, balance {money}' on the card, but the footer ('For {name}', Sample, status badge) stays readable; (k) RatingSummary: stars group gap 1 then gap 8 to the number/count; CareTimeline step text gap 2; FAQBlock question row gap 12, head uses ListGroup header style (padding 0 16), first item can start open.
- **Actual:** AreaPicker / TRT-01 odd last tile grows; OfferCard/ServiceCard body spacing; AppointmentPass when-gap 8 (12); MemberStatus tier ink; ServiceBasket total inside the box; ConsentRow/OTP links as buttons, error without icon; AsyncStatus spinner size, reference style, no alert role; GiftCard hides its footer from screen readers; RatingSummary/CareTimeline/FAQ spacing.
- **Re-checked 19 Oct:** On my boards: AreaPicker tiles flexBasis 47% + flexGrow 1 (components/Booking.tsx:289) → BKG-10 men 'Chest and abdomen' tile stretches full width (board: half width); ServiceBasket total row inside the bordered box (Booking.tsx:163-168; board BKG-01 several shows it below); AsyncStatus spinner/reference style (Status.tsx:95,105-108) on BKG-09/VIS-05. Confirmed: AppointmentPass when gap space-2 (Booking.tsx:277, design 12); ServiceBasket total inside box (Booking.tsx:163); ServiceCard row body padding 12 all sides vs 12/16 and stacked gap 4 vs 8, meta gap 8 vs 12 (Discovery.tsx:385-390); OfferCard actions gap 8/marginTop 8 vs 12/4 (Discovery.tsx:396); MemberStatus titleMd → inkDisplay not ink (Wallet.tsx:248); ConsentRow link tertiary button, error without icon (Auth.tsx:161-172); AsyncStatus reference plain caption, no alert role (Status.tsx:93,105-108).
- **Code:** `components/Booking.tsx, Discovery.tsx, Wallet.tsx, Auth.tsx, Status.tsx`
- **Fix:** 1. (a) apps/mobile/src/components/Booking.tsx:289 `area`: drop flexGrow, use width computed from onLayout `(w - space['2'])/2` (same pattern as NG-DS-1) or `flexBasis: '48%', flexGrow: 0` plus `justifyContent:'space-between'` on grid. 2. (b) apps/mobile/src/app/(tabs)/treatments.tsx:87 `tile`: remove flexGrow, width `(w - space['3'])/2` via onLayout. 3. (c) Discovery.tsx:396 `offerActions`: gap space['3'], marginTop space['1']; stacked offer body gap space['2'], padding space['4']. 4. (d) Discovery.tsx:385-390: `body` (row) -> `{ flex:1, gap: space['1'], paddingVertical: space['3'], paddingHorizontal: space['4'] }`; `stackedBody` -> `{ padding: space['4'], gap: space['2'] }`; `meta` gap space['3']. 5. (e) Booking.tsx:277 `when` gap space['3']. 6. (f) Wallet.tsx:248 MemberStatus tier: `<Text variant='titleMd' tone='ink'>` (bundle.css `.nb-credit .title-md { color: var(--ink) }`); also check the CreditRow amount uses ink (`.nb-credit__fig`). 7. (g) Booking.tsx:163-168 ServiceBasket: move the total row out of `styles.box` into a sibling `<View style={{flexDirection:'row', justifyContent:'space-between', alignItems:'baseline', paddingHorizontal: space['1']}}>`. 8. (h) Auth.tsx:161-172 ConsentRow: replace tertiary Button with the shared TextLink (NG-FE-18); error -> row with `<Icon name='warning-circle' size={16} tone='danger'/>` + caption danger; Auth.tsx:99 OTP 'Resend code' -> TextLink. 9. (i) Status.tsx:95 ActivityIndicator -> a 28 dp spinner (`size={28}` via a Spinner component or style width/height 28); outer View `accessibilityRole={state==='pending' ? undefined : 'alert'}` and keep liveRegion polite; reference (105-108): `<Text variant='caption' tone='inkMuted'>{t('async.referenceLabel')} <Text style={monoStyle}>{reference}</Text></Text>` with 'Reference ' label. 10. (j) Wallet.tsx:136: move `accessible accessibilityLabel` from the outer View to the face View (`styles.giftFace`) so footer texts/badges stay separate a11y elements. 11. (k) Discovery.tsx RatingSummary: wrap the 5 stars in `<View style={{flexDirection:'row', gap: 1}}>`, outer row gap space['2']; CareTimeline text View style `{ flex:1, gap: 2 }`; FAQBlock `faqQ` gap space['3'], justifyContent 'space-between', and accept an `initiallyOpen` index (TRT-05 board opens the first).
- **Done when:** Add components.test.tsx cases: AreaPicker with 5 areas -> last tile width equals others; ServiceBasket total row is not a child of the bordered box; AsyncStatus state='failed' has accessibilityRole 'alert' and reference text 'Reference NB-…'; GiftCard footer text 'For Sara' is reachable by getByText with accessibility (not merged into the card label). Visual check vs renders/light BKG-10 (men), BKG-01 (several), TRT-01, OFR-01 OfferCard, WAL-03/04.

### NG-FE-18

**Text links render as tertiary buttons** · Low · Round 2 (still open)

- [x] **Status:** fixed (TextLink in components/Button.tsx replaces the tertiary buttons on AUT-02 "Use a different number" and "Resend code", AUT-03 "Read the terms", OFR-01 "Terms and exclusions", OFR-02 "Read the booking policy", OFR-03 "See current offers"; test)
- **Screens:** AUT-02, OFR-01/02/03
- **Design:** canvas/AUT-02.dc.html, canvas/AUT-03.dc.html, canvas/OFR-01.dc.html, canvas/OFR-02.dc.html, canvas/OFR-03.dc.html; bundle.css .nb-textlink
- **Expected:** Text links are .nb-textlink: caption 600, primary colour, underlined, left aligned, min-height 24, not buttons: AUT-02 'Use a different number' and 'Resend code', AUT-03 'Read the terms', OFR-01 'Terms and exclusions', OFR-02 'Read the booking policy', OFR-03 'See current offers'.
- **Actual:** Boards use .nb-textlink (caption 600, underlined); OfferCard already does it right.
- **Re-checked 19 Oct:** code.tsx:103 'Use a different number' and Auth.tsx:99 'Resend code', Auth.tsx:163 'Read the terms' are tertiary sm Buttons, not .nb-textlink caption-600 links (left-aligned). apps/mobile/src/app/offers/[id]/index.tsx:121-123 (Terms and exclusions), app/offers/[id]/terms.tsx:39 (Read the booking policy), app/promo.tsx:118 (See current offers) are tertiary Buttons; boards use caption primary 600 text links.
- **Code:** `code.tsx:103 · Auth.tsx:99, 163 · offers/[id]/index.tsx:121 · terms.tsx:39 · promo.tsx:118`
- **Fix:** 1. Add `TextLink` to apps/mobile/src/components/Button.tsx (export from components/index.ts): `<Pressable accessibilityRole='link' hitSlop={{...hitSlopFor(24), left: 8, right: 8}} style={{ alignSelf: 'flex-start', minHeight: 24, justifyContent: 'center' }} onPress><Text variant='caption' strong tone='primary' style={{ textDecorationLine: 'underline' }}>{children}</Text></Pressable>`; reuse it in OfferCard (Discovery.tsx:133-137) and MemberStatus (Wallet.tsx:268). 2. Replace tertiary sm Buttons: app/auth/code.tsx:103, components/Auth.tsx:99 (Resend code) and :163 (ConsentRow link), app/offers/[id]/index.tsx:121-123, app/offers/[id]/terms.tsx:39, app/promo.tsx:118.
- **Done when:** components.test.tsx 'TextLink renders an underlined caption link' (role link, fontFamily Sora-SemiBold 13, textDecorationLine underline). grep `variant="tertiary"` in those six places returns none.

## Phase 3: Customer screens

### N-BKG-2

**Visits FAB reads 'Book appointment' instead of 'Book'** · Medium · Round 3 (new)

- [x] **Status:** fixed
- **Screens:** VIS-01
- **Design:** canvas/VIS-01.dc.html, renders/light/VIS-01.webp
- **Expected:** Floating Button icon=calendar-plus labelled 'Book' (same as HOM-02 and TRT-01).
- **Actual:** Uses t('home.book') = 'Book appointment'; Home tab and Treatments already use t('home.bookShort') = 'Book'.
- **Code:** `apps/mobile/src/app/(tabs)/visits.tsx:25, apps/mobile/src/i18n/en.ts:30, apps/mobile/src/i18n/en.ts:660`
- **Fix:** Change visits.tsx:25 to `{t('home.bookShort')}`.
- **Done when:** Board state matches (all signed-in states): screenshot vs canvas/VIS-01.dc.html, renders/light/VIS-01.webp; logic changes covered by a test.

### N-ENT-2

**'Your value' list (packages, gift cards) missing on signed-in Home** · Medium · Round 3 (new)

- [x] **Status:** fixed
- **Screens:** HOM-02
- **Design:** canvas/HOM-02.dc.html, renders/light/HOM-02.webp
- **Expected:** ListGroup header 'Your value' with ListRow icon=package 'Laser package' subtitle 'Underarm, 6 sessions' value '3 left' -> WAL-03, ListRow icon=gift 'Gift card' value '$95' -> WAL-04 (DISC 11: 'relevant value' follows the next appointment).
- **Actual:** No value section. docs/deviations.md row 27 defers it to NANO-06 ('Balances are the wallet'), but the Wallet (useWallet, /v1/wallet, WAL-03/04 routes) is now built, so the deviation's reason no longer holds (D-QA-09: out-of-date deviation rows are to be corrected).
- **Code:** `apps/mobile/src/app/(tabs)/home.tsx:75-83, apps/mobile/src/payments/queries.ts:39, docs/deviations.md:27`
- **Fix:** Under the pass (signed-in only) render ListGroup header t('home.yourValue')='Your value' from useWallet() instruments: active packages (icon package, title, subtitle, value '{n} left') -> /wallet/packages/[id]; own gift cards with balance (icon gift, value money) -> /wallet/gift-cards/[id]; optionally clinic credit (icon wallet) -> /wallet/credit. Show at most 2-3 rows, hide the group when empty or while loading; keep Sample badge rules for legacy items. Then update docs/deviations.md row 27 to drop 'Your value' from the deviation.
- **Done when:** Board state matches (all): screenshot vs canvas/HOM-02.dc.html, renders/light/HOM-02.webp; logic changes covered by a test.

### N-ENT-3

**'Before your visit: N steps' care reminder row missing** · Medium · Round 3 (new)

- [x] **Status:** fixed
- **Screens:** HOM-02
- **Design:** canvas/HOM-02.dc.html, renders/light/HOM-02.webp
- **Expected:** Tinted row (surface-tint bg, on-tint text, radius 14, padding 12/16, gap 12): Icon calendar-check 20, body semibold 'Before your visit: 2 steps', Icon caret-right 20; opens CAR-01 for the next visit.
- **Actual:** Not rendered. VIS-02 already computes the same count (careBeforeCount on the service's care steps) and links /care/[visitId]; Home doesn't. Deviation row 27 lists 'care reminder' as not built yet, with revisit NANO-05/06, which are done.
- **Code:** `apps/mobile/src/app/(tabs)/home.tsx:185-210, apps/mobile/src/app/visits/[id]/index.tsx:125-130, apps/mobile/src/booking/visits.ts:90, docs/deviations.md:27`
- **Fix:** After the AppointmentPass in NextVisit, when the next visit's service (useCatalog by serviceId) has care steps with careBeforeCount > 0, render a Pressable row: backgroundColor colors.surfaceTint, radius 14 (radius.md), paddingVertical space3, paddingHorizontal space4, Icon calendar-check size 20 tone onTint, Text body + strongFace 'Before your visit: {count} steps' (new key home.careBefore, singular variant for 1), Icon caret-right 20; onPress router.push(`/care/${next.id}`). accessibilityRole button. Remove 'care reminder' from deviations row 27.
- **Done when:** Board state matches (state=ready / offline (any state with a pass)): screenshot vs canvas/HOM-02.dc.html, renders/light/HOM-02.webp; logic changes covered by a test.

### N-ENT-4

**Messages bell (with unread dot) missing from signed-in Home header** · Medium · Round 3 (new)

- [x] **Status:** fixed
- **Screens:** HOM-02, HOM-03
- **Design:** canvas/HOM-02.dc.html, canvas/HOM-03.dc.html, renders/light/HOM-02.webp, renders/light/HOM-03.webp
- **Expected:** Header right group (gap 4): IconButton icon=bell label 'Messages' -> ACC-04 (badge dot when unread, HOM-02 shows badge, HOM-03 none), then IconButton user-circle 'Account' variant tonal -> ACC-01.
- **Actual:** Only the Account IconButton is rendered. Deviation row 27 defers the bell to NANO-05 (Inbox), but the Inbox (/account/inbox, useInbox with `unread`) exists and IconButton supports `badge`.
- **Code:** `apps/mobile/src/app/(tabs)/home.tsx:52-62, apps/mobile/src/account/queries.ts (useInbox), apps/mobile/src/components/Button.tsx:105, docs/deviations.md:27`
- **Fix:** In the signed-in header wrap in a row View (flexDirection row, gap space1): <IconButton icon='bell' label={t('inbox.title')} badge={(useInbox().data?.unread ?? 0) > 0} onPress={() => router.push('/account/inbox')} /> before the existing Account IconButton. Remove 'Messages bell' from deviations row 27.
- **Done when:** Board state matches (all): screenshot vs canvas/HOM-02.dc.html, canvas/HOM-03.dc.html, renders/light/HOM-02.webp, renders/light/HOM-03.webp; logic changes covered by a test.

### N-PAY-1

**Payment modal's first screen has no Back/Close** · Medium · Round 3 (new) · confidence: Likely

- [x] **Status:** fixed
- **Screens:** PAY-01, PAY-09
- **Design:** canvas/PAY-01.dc.html, canvas/PAY-09.dc.html
- **Expected:** PAY-01 TopBar with back label "Review"; PAY-09 TopBar with back label "Wallet" (PAY-09 opened from WAL-04/WAL-06 is the first screen of the pay modal).
- **Actual:** The pay stack is presented as a modal (root _layout `pay` presentation:'modal', headerShown false) and neither /pay/method nor /pay/receipt/[id] sets headerLeft. On iOS the first screen of a nested modal stack shows no back button, so the only way out is swipe-down/Android back. The booking modal solved the same thing with an explicit Close (app/book/service.tsx:47-53).
- **Code:** `apps/mobile/src/app/_layout.tsx:94, apps/mobile/src/app/pay/method.tsx:25, apps/mobile/src/app/pay/receipt/[id].tsx:19, apps/mobile/src/app/book/service.tsx:47-53`
- **Fix:** In app/pay/method.tsx and app/pay/receipt/[id].tsx set Stack.Screen headerLeft (only when the screen is the modal root, i.e. !navigation.canGoBack() within the pay stack) to a tertiary Button with chevron-left labelled with the board's back label: "Review" on PAY-01 (router.back()), "Wallet" on PAY-09 (router.dismissTo('/wallet') or back). Check on an iOS simulator: open Buy a package → Continue to payment, and Wallet → Receipts and history → a row.
- **Done when:** Board state matches (all): screenshot vs canvas/PAY-01.dc.html, canvas/PAY-09.dc.html; logic changes covered by a test.
- **Related:** NG-BV-5

### N-PAY-2

**Klarna/Affirm hand-off is a full screen, not the designed sheet** · Medium · Round 3 (new)

- [x] **Status:** fixed
- **Screens:** PAY-03
- **Design:** canvas/PAY-03.dc.html, renders/light/PAY-03.webp
- **Expected:** Sheet titled "Paying with Klarna" over the scrim: body text first ("Klarna opens in a secure window…"), then a ListGroup with ListRow icon=package title="SQT Bio-Microneedling · 4 sessions" value="$1,200.00" and ListRow icon=clock "Nothing is charged until Klarna approves" (no chevrons), caption "If the app closes during payment…", buttons "Continue to Klarna" (lg, icon-after arrow-square-out) and tertiary "Choose another method".
- **Actual:** Pushed full-screen route with header title, a Card (title + amount), then an info Banner titled "Nothing is charged until Klarna approves" with the body text, then the caption; buttons in the screen footer.
- **Code:** `apps/mobile/src/app/pay/provider.tsx:18, apps/mobile/src/app/pay/provider.tsx:59-89, apps/mobile/src/app/_layout.tsx:94`
- **Fix:** Present /pay/provider as a sheet: in app/pay/_layout.tsx add <Stack.Screen name="provider" options={{ presentation:'formSheet', sheetAllowedDetents:'fitToContents' (or [0.6]), sheetGrabberVisible:true, headerShown:false }} /> and render the Sheet title as a titleMd header inside. Content order: body text (t('pay.provider.body')), ListGroup with ListRow icon="package" title=order.title(+detail) value=cents(amount) chevron={false} and ListRow icon="clock" title=t('pay.provider.nothing') chevron={false}, caption t('pay.provider.closes'), then the two buttons. Remove the Card and Banner.
- **Done when:** Board state matches (all): screenshot vs canvas/PAY-03.dc.html, renders/light/PAY-03.webp; logic changes covered by a test.

### N-TRT-1

**iOS back labels don't match the boards** · Medium · Round 3 (new) · confidence: Likely

- [x] **Status:** fixed
- **Screens:** ACC-01, ACC-07, ACC-08, BKG-10, CAR-01, OFR-01, OFR-03, OFR-04, SUP-02, SUP-03, TRT-02, TRT-05, TRT-06
- **Design:** canvas/TRT-02, TRT-05, TRT-06, OFR-01, OFR-03, SUP-02, SUP-03, SUP-04, CAR-01 TopBar back-label
- **Expected:** Back labels: TRT-02 'Treatments', TRT-05/TRT-07 'Treatments', TRT-06 '12D HIFU', OFR-01/OFR-04 'Home', OFR-03 'Offer', SUP-02 'Help', SUP-03 'Visit', SUP-04 'Help', CAR-01 'Visit'.
- **Actual:** No screen in this group sets headerBackTitle; the root stack uses headerBackButtonDisplayMode 'default', so iOS shows the previous screen's title. The (tabs) screen has no title (likely shows '(tabs)' or 'Back' on TRT-02/OFR-01/OFR-04), and TRT-05, OFR-01, SUP-02 and CAR-01's predecessor set title '' (so TRT-06, OFR-03, SUP-03 read 'Back'); SUP-01 → children read 'Help and contact'. Only the gift screens set headerBackTitle. [Merged N-ACC-17: No headerBackTitle is set. The iOS label is the previous screen's title: the (tabs) route has no title (can show '(tabs)' or 'Back'), and ACC-07/08 inherit 'Privacy and data' (may truncate to 'Back'). Check on an iOS device.] [Merged N-BKG-14: No headerBackTitle set; iOS shows the previous screen's title 'Book' (BKG-01's title).]
- **Code:** `apps/mobile/src/app/_layout.tsx:82-89, apps/mobile/src/app/treatments/[id].tsx:40, apps/mobile/src/app/offers/[id]/index.tsx:24, apps/mobile/src/app/support/[article].tsx:18, apps/mobile/src/app/care/[visitId].tsx:21, apps/mobile/src/app/wallet/gift/design.tsx:17 · apps/mobile/src/app/_layout.tsx:99, apps/mobile/src/app/(tabs)/_layout.tsx:7, apps/mobile/src/app/account/data-request.tsx:22, apps/mobile/src/app/account/delete.tsx:28 · apps/mobile/src/app/book/areas.tsx:20`
- **Fix:** Give the (tabs) Stack.Screen a title per focused tab (or set headerBackTitle on pushed screens), and set headerBackTitle on each screen per its board: list 'Treatments', [id] 'Treatments' (or the list title), professionals 'Back to treatment name', offers 'Home', promo 'Offer', support/[article] & ask 'Help', support/contact & care 'Visit' when opened from a visit. Verify on an iOS simulator. Also: Set headerBackTitle on the pushed screens as on the gift flow: account/index → t('tab.home'), data-request and delete → 'Privacy', legal → default 'Back'. Or give the (tabs) Stack.Screen a title. Also: Set `headerBackTitle: t('bkg.step.service')` (or a 'Service' key) in areas.tsx's Stack.Screen options. Check on iOS.
- **Done when:** Board state matches (all (iOS)): screenshot vs canvas/TRT-02, TRT-05, TRT-06, OFR-01, OFR-03, SUP-02, SUP-03, SUP-04, CAR-01 TopBar back-label; logic changes covered by a test.
- **Related:** NG-FE-6

### NG-BV-1

**A hidden treatment in the basket breaks every hand-off** · Medium · Round 2 (still open)

- [x] **Status:** fixed
- **Screens:** VIS-02, VIS-05, BKG-08
- **Design:** canvas/VIS-02.dc.html, canvas/VIS-05.dc.html, canvas/BKG-08.dc.html, canvas/BKG-10.dc.html, canvas/BKG-12.dc.html
- **Expected:** A treatment that is no longer live never enters the basket from VIS-02 'Change in Fresha' or VIS-05 'Book another time'; BKG-08 posts only live basket lines, and a per-area (laser) service always goes through BKG-10 'Choose your areas' before BKG-08. If nothing bookable is left, the person lands on BKG-01 'Book' with the picker (never a generic 'Something went wrong').
- **Actual:** "Change in Fresha" and "Book another time" add the visit's service without checking it is live; summarize hides it but go() posts it, the API answers 409 and BKG-08 shows a generic error.
- **Re-checked 19 Oct:** visits/[id]/index.tsx:64 and visits/[id]/cancelled.tsx:35 still pass the visit's serviceId without a live check; how-it-works.tsx:25 / service.tsx:32 basket.ensure() it; summary.ts:44 hides non-live lines but fresha.tsx:155 posts every basket item; apps/api/src/visits/routes.ts:232-233 answers 409 → generic error banner fresha.tsx:207-211. Extra: a per-area (laser) visit also reaches BKG-08 with no areas picked because the BKG-12 entry skips BKG-10.
- **Code:** `app/visits/[id]/index.tsx:64 · cancelled.tsx:35 · book/fresha.tsx:64 · booking/summary.ts:45`
- **Fix:** 1. Add `bookableService(catalog, serviceId)` in apps/mobile/src/booking/summary.ts (returns the service only if status==='live'). 2. apps/mobile/src/app/visits/[id]/index.tsx:64 ('Change in Fresha'): pass `params: { service }` only when `service?.status === 'live'` (service already comes from useVisitState) - otherwise push '/book/how-it-works' without a service. 3. apps/mobile/src/app/visits/[id]/cancelled.tsx:35 ('Book another time'): use useCatalog; pass the service param only if live, else push '/book/service'. 4. apps/mobile/src/app/book/how-it-works.tsx:25 and book/service.tsx:32: call `basket.ensure(service)` only when the id is live in the catalog; for a perArea service without areas route to '/book/areas?service=<id>' (BKG-10) before '/book/fresha'. 5. apps/mobile/src/app/book/fresha.tsx:64 go(): build items from `summarize(items, catalog).lines` (live only) and drop the rest with `basket.remove(id)`; if a line `needsAreas`, push '/book/areas' instead of posting. 6. fresha.tsx error handling (:207-211): on ApiError 409 'conflict' from /v1/bookings/handoffs refetch the catalog, remove non-live items and show Banner tone='warning' title t('fresha.removed.title')='A treatment isn’t bookable right now' body 'We took it out of your visit. Pick another treatment or continue with the rest.' (add keys).
- **Done when:** booking.test.tsx: (a) 'Change in Fresha for a hidden treatment does not add it to the basket' - visit.serviceId archived -> after press, basket empty, BKG-08 POST never sent with that id; (b) 'laser visit goes to BKG-10 first' - perArea service -> route '/book/areas'; (c) 409 from handoffs -> warning banner with 'isn’t bookable right now', not 'Something went wrong'.

### NG-BV-3

**Early visits are told they are inside 48 hours** · Medium · Round 2 (still open)

- [x] **Status:** fixed
- **Screens:** VIS-06
- **Design:** canvas/VIS-06.dc.html (late), canvas/VIS-02.dc.html (early footer link)
- **Expected:** VIS-06 'Change your visit' says 'Your visit is less than 48 hours away' with the outcome rows ('If you cancel now' / 'If you miss the visit') ONLY for a visit inside the free-change window. An early visit (reached from VIS-02 'Within 48 hours? Ask the clinic') must not be told it is late or that it loses its deposit.
- **Actual:** The late-change screen always shows the late heading and credit outcome, even when cancelling is free.
- **Re-checked 19 Oct:** late-change.tsx:89-99 always renders late.heading ('less than {hours} hours away') and the cancel/miss outcome rows; VIS-02 early footer links here via 'Within 48 hours? Ask the clinic' (visits/[id]/index.tsx:68) without any isLate check.
- **Code:** `app/visits/[id]/late-change.tsx:89-99`
- **Fix:** 1. apps/mobile/src/app/visits/[id]/late-change.tsx: compute `const late = isLate(visit, hours, now)` (import from booking/visits.ts, now from useState(Date.now)). 2. If late: keep the current heading/body/ListGroup (:89-99). 3. If not late: heading t('late.early.heading')='Ask the clinic about your visit', body t('late.early.body')='Your visit is more than {hours} hours away, so you can still change or cancel it in Fresha at no charge. You can also ask the clinic here.', no outcome ListGroup, plus a secondary Button iconAfter='arrow-square-out' t('visit.changeFresha') that goes to '/book/how-it-works' with the live service (see NG-BV-1). Keep SupportContext and the Composer. 4. Add the keys to i18n/en.ts.
- **Done when:** booking.test.tsx 'VIS-06 for an early visit has no late heading or deposit outcome': visit 5 days ahead -> queryByText(/less than 48 hours/) null, queryByText('If you cancel now') null, getByText('Ask the clinic about your visit'). Late visit (2 h ahead) still shows 'Your visit is less than 48 hours away'.

### NG-BV-4

**No "Step 1 of 5" stepper** · Medium · Round 2 (still open)

- [x] **Status:** fixed
- **Screens:** BKG-01, BKG-10
- **Design:** canvas/BKG-01.dc.html, canvas/BKG-10.dc.html (BookingStepper current=0)
- **Expected:** BKG-01 and BKG-10 show BookingStepper current 0: overline 'Step 1 of 5', headline 'Service', 5-segment track (DS default steps 'Service', 'Professional', 'Time', 'Details', 'Review').
- **Actual:** Renders show BookingStepper; only BKG-08 has a deviation row.
- **Re-checked 19 Oct:** No BookingStepper in service.tsx (content starts at :75) or areas.tsx (:56); BookingStepper exists in components/Booking.tsx:102 and is used only by the gift flow. Same as my audit; I'd rate it Medium (visible element on every hand-off render of BKG-01/10). Fix: add <BookingStepper current={0}> with 5 step names (Service…Review) or add a deviations row next to deviations.md:40 (BKG-08 stepper).
- **Code:** `app/book/service.tsx:75 · areas.tsx:56`
- **Fix:** 1. apps/mobile/src/app/book/service.tsx: render `<BookingStepper steps={BOOKING_STEPS} current={0} />` as the first child of Screen (before SearchField, :75). 2. apps/mobile/src/app/book/areas.tsx: same at the top (:56). 3. Define `BOOKING_STEPS = [t('bkg.step.service'), t('bkg.step.professional'), t('bkg.step.time'), t('bkg.step.details'), t('bkg.step.review')]` in apps/mobile/src/booking/steps.ts with keys 'Service','Professional','Time','Details','Review' in en.ts. 4. Leave BKG-08 without a stepper (documented at docs/deviations.md:40).
- **Done when:** booking.test.tsx: BKG-01 and BKG-10 render getByText('Step 1 of 5') and progressbar accessibilityLabel 'Step 1 of 5: Service'.

### NG-BV-6

**Guest Visits: Sign in is secondary and Book shows** · Medium · Round 2 (still open)

- [x] **Status:** fixed
- **Screens:** VIS-01 guest
- **Design:** canvas/VIS-01.dc.html (state=guest)
- **Expected:** VIS-01 guest: EmptyState icon calendar-blank 'Your visits live here' / 'Sign in with your mobile number to see and manage your visits.' then a full-width PRIMARY Button 'Sign in'; no floating Book button for guests (Book only when signed in).
- **Actual:** Board: primary Sign in, no Book.
- **Re-checked 19 Oct:** (tabs)/visits.tsx:35 Sign in variant='secondary'; :23-27 fab passed regardless of auth status. Board VIS-01 guest: primary 'Sign in', FAB only when signedIn. I'd rate Medium (wrong button variant on a primary entry).
- **Code:** `app/(tabs)/visits.tsx:23-35`
- **Fix:** 1. apps/mobile/src/app/(tabs)/visits.tsx:35: remove `variant="secondary"` from the Sign in Button (primary default). 2. :23-27: `fab={status === 'signedIn' ? <Button icon='calendar-plus' …>{t('home.bookShort')}</Button> : undefined}` (board label 'Book' = 'home.bookShort', not 'home.book' 'Book appointment').
- **Done when:** Add to apps/mobile/src/navigation/booking.test.tsx (or visits test) 'VIS-01 guest shows a primary Sign in and no Book': guest -> Sign in button style uses primary background; queryByRole('button',{name:'Book'}) null.

### NG-FE-1

**"Last visit" card missing** · Medium · Round 2 (still open)

- [x] **Status:** fixed
- **Screens:** HOM-03
- **Design:** canvas/HOM-03.dc.html (mode=handoff, mode=inapp)
- **Expected:** HOM-03 (returning, no upcoming visit): under 'Welcome back, Maria' a card with overline 'Last visit', headline '{service}, {d Mon}' (e.g. 'Laser Hair Removal, 28 Aug'), body 'Next session usually due in 4 to 6 weeks.' (only when a rebook interval exists), and full-width Button icon calendar-plus 'Book again' - handoff: icon-after arrow-square-out, goes to BKG-12 (how-it-works); inapp: goes to BKG-03. Then the OfferCard. No floating Book button on this board.
- **Actual:** Returning Home with no upcoming visit shows nothing; the board has the Last visit card with Book again (and no FAB). Not covered by a deviation.
- **Re-checked 19 Oct:** apps/mobile/src/app/(tabs)/home.tsx:185-193 NextVisit returns null with no upcoming visit; visits.past unused; FAB passed for every signed-in state (home.tsx:44-50). Extra detail: card = overline 'Last visit', headline '{service}, {d Mon}', body interval line only if a rebook interval exists (no contract field today: omit and document), Button calendar-plus 'Book again' (reuse t('visit.bookAgain'), en.ts:993) — handoff iconAfter arrow-square-out -> basket + /book/how-it-works (D-N12-E1), inapp -> BKG-03; hide the FAB when this card shows.
- **Code:** `app/(tabs)/home.tsx:44-50, 192-193`
- **Fix:** 1. apps/mobile/src/app/(tabs)/home.tsx NextVisit (185-193): when `visits.upcoming[0]` is undefined and `visits.past` has a completed visit, return a new `<LastVisit visit={visits.past[0]} zone mode />` instead of null. 2. LastVisit (same file or components/Booking.tsx): Card with `Text variant='overline' tone='inkMuted'` t('home.lastVisit')='Last visit', `Text variant='headline'` `${visit.serviceName}, ${clinicDate(visit.startsAt, zone)}`, optional body (omit: no rebook-interval field in the contract today - add a deviations.md row 'HOM-03 rebook interval line not shown until the catalogue has an interval'), `<Button icon='calendar-plus' iconAfter={mode==='handoff' ? 'arrow-square-out' : undefined} fullWidth>` t('visit.bookAgain'). 3. onPress: only if the service is live in the catalog (useCatalog; see NG-BV-1) - handoff: `basket.ensure(serviceId)` then `router.push('/book/how-it-works')` (D-N12-E1); inapp: `router.push({ pathname: '/book/service', params: { service: serviceId } })` (BKG-03 path used by VIS-02 'Book again', visits/[id]/index.tsx:44). Hide the button when the service is not live. 4. home.tsx:44-50: compute `showLastVisit` and pass `fab={signedIn && !showLastVisit ? ... : undefined}`. 5. Add 'home.lastVisit': 'Last visit' to i18n/en.ts.
- **Done when:** Add apps/mobile/src/navigation/home.test.tsx (or extend router.test.tsx) 'HOM-03 shows Last visit with Book again and no FAB': visits {upcoming: [], past: [NB-19877 completed]} -> getByText('Last visit'), getByText('Laser Hair Removal, 28 Aug'), getByRole('button',{name:'Book again'}); queryByRole('button',{name:'Book'}) null; press in handoff -> router.push('/book/how-it-works') and basket has svc_laser. Compare renders/light/HOM-03.webp.

### NG-FE-2

**Compact pass can't be tapped** · Medium · Round 2 (still open)

- [x] **Status:** fixed
- **Screens:** HOM-02 offline
- **Design:** canvas/HOM-02.dc.html (state=offline)
- **Expected:** HOM-02 offline: the compact AppointmentPass (no meta/actions) is itself a link to VIS-02 (`<a href="VIS-02.dc.html">` wraps the pass).
- **Actual:** Compact mode drops Manage and the container has no onPress; the board links the pass to VIS-02.
- **Re-checked 19 Oct:** components/Booking.tsx:43-47,64-93 compact pass renders no actions and the container View has no onPress; home.tsx:202 passes compact offline. Wrap compact pass in a Pressable to /visits/[id] (accessibilityRole button).
- **Code:** `components/Booking.tsx:45, 64`
- **Fix:** 1. apps/mobile/src/components/Booking.tsx AppointmentPass: add prop `onPress?: () => void`; when `compact && onPress`, wrap the card in `<Pressable accessibilityRole='button' accessibilityLabel={`${service}, ${date} at ${time}, ${t(label)}`} accessibilityHint={t('pass.openHint')} onPress={onPress} {...pressFeedback(...)}>` (keep the same card styles). 2. apps/mobile/src/app/(tabs)/home.tsx:195-206: pass `onPress={() => router.push(`/visits/${next.id}`)}` (same target as onManage). 3. Add 'pass.openHint': 'Opens the visit' to en.ts.
- **Done when:** components.test.tsx: 'compact pass opens the visit' - render AppointmentPass compact with onPress, press getByRole('button',{name:/12D HIFU/}) -> onPress called. Home test: offline -> pressing the pass pushes '/visits/<id>'.

### NG-FE-3

**Offline and error banners sit outside the screen gutter** · Medium · Round 2 (still open)

- [x] **Status:** fixed
- **Screens:** OFR-01/04, TRT-05/06/07
- **Design:** canvas/OFR-01.dc.html, canvas/OFR-04.dc.html, canvas/TRT-05.dc.html, canvas/TRT-06.dc.html, canvas/TRT-07.dc.html (offline/error states; screen padding 0 20px)
- **Expected:** Offline ('You’re offline', 'Showing the copy saved on this phone…') and error banners sit inside the screen content column, inside the 20 px gutter, as the first block under the header (OFR-01/04, TRT-05/06/07).
- **Actual:** ContentGate renders them as siblings above the child's Screen, flush to the edges.
- **Re-checked 19 Oct:** apps/mobile/src/content/ContentGate.tsx:28-52 — offline/error Banner rendered as a sibling before the child's <Screen> (e.g. app/treatments/[id].tsx:41-46, app/offers/[id]/index.tsx:25-29, app/professionals/[id].tsx:24), so outside the 20 px gutter.
- **Code:** `content/ContentGate.tsx:26-52`
- **Fix:** 1. apps/mobile/src/components/Chrome.tsx Screen: add a React context `ScreenNoticeContext` (exported) and render `const notice = useContext(ScreenNoticeContext)` as the first child inside `styles.column` (before title). 2. apps/mobile/src/content/ContentGate.tsx:26-52: wrap the data branch in `<ScreenNoticeContext.Provider value={offlineBanner && query.data.source === 'cache' ? <Banner tone='offline' .../> : null}>{children(query.data.data)}</ScreenNoticeContext.Provider>` instead of rendering the Banner as a sibling. 3. Error branch: return `<Screen topInset={false}><Banner tone='danger' .../></Screen>` so it is inside the gutter (callers that already pass a Screen skeleton keep working). 4. Check callers that render ContentGate inside an existing Screen (e.g. support/index.tsx:30) - for them the context is consumed by the outer Screen too late; add a prop `inline` that keeps the old sibling render for that case (it is already inside the column).
- **Done when:** Add a test in apps/mobile/src/navigation/discovery.test.tsx 'offline banner is inside the screen column': cached catalog -> getByText('You’re offline') has an ancestor with the Screen column style (padding 20). Visual: TRT-05 offline banner aligned with the photo edges.

### NG-X-2

**Sample clinic phone and hours show no Sample badge** · Medium · Round 2 (still open)

- [x] **Status:** fixed
- **Screens:** SUP-01/03, BKG-09, VIS-06
- **Design:** canvas/SUP-03.dc.html (state=closed/open), canvas/SUP-01.dc.html, canvas/BKG-09.dc.html (state=notyet), canvas/VIS-06.dc.html
- **Expected:** D-QA-06: every sample value carries the Sample badge. When settings.sample is true, the made-up clinic phone '(604) 555-0100' and weekly hours shown on SUP-01 ('Contact the clinic'), SUP-03 SupportContext, BKG-09 (notyet) and VIS-06 must show a Sample badge; values written by devSample must not survive after DEV_SAMPLE_CLINIC is turned off.
- **Actual:** D-QA-06 requires sample values to carry the Sample badge. settings.sample is true but SupportContext and the help screens never read it. Values written by devSample stay after the switch is turned off.
- **Re-checked 19 Oct:** apps/mobile/src/components/Discovery.tsx:266-285 — SupportContext has no sample prop; apps/mobile/src/app/support/index.tsx:21,76-78 and app/support/contact.tsx:30-32 show sample phone/hours without reading settings.sample. SupportContext (components/Discovery.tsx:266-285) has no sample prop; fresha-return.tsx:84-90 and late-change.tsx:101-108 pass hours/phone without reading settings.sample → no Sample badge on BKG-09 notyet / VIS-06. apps/mobile/src/components/Discovery.tsx:266-333 SupportContext has no sample prop/badge; support screens only badge sample articles (app/support/[article].tsx:26).
- **Code:** `apps/mobile/src/components/Discovery.tsx:266-330 · app/support/*.tsx · apps/api/src/devSample.ts`
- **Fix:** 1. apps/mobile/src/components/Discovery.tsx SupportContext (266-333): add prop `sample?: boolean`; when true render `<SampleBadge />` in a row next to the overline 'Help with {topic}' (row: flexDirection row, justifyContent space-between, like `.nb-pass__top`). 2. Pass `sample={!!settings?.settings.sample}` from every caller: app/support/contact.tsx:27, app/book/fresha-return.tsx:84-90, app/visits/[id]/late-change.tsx:101-108. 3. app/support/index.tsx: in the 'Contact the clinic' card (around :74) put `<SampleBadge />` next to the headline when `settings?.settings.sample`. 4. apps/api/src/devSample.ts: record what was filled - write `settings.devSampleFilled = { phone: boolean, hours: boolean }`; add `revertDevSampleClinic(db)` that, when DEV_SAMPLE_CLINIC is false and devSampleFilled exists, sets clinic.phone/settings.clinicHours back to null for the parts it filled, removes devSampleFilled and sets sample false only if nothing else is sample. 5. apps/api/src/server.ts:17: `if (config.DEV_SAMPLE_CLINIC) await applyDevSampleClinic(db); else await revertDevSampleClinic(db);`.
- **Done when:** Tests: (a) apps/mobile/src/navigation/discovery.test.tsx 'SUP-03 shows the Sample badge for sample clinic contact' with settings.sample true -> getByText('Sample') inside SupportContext; false -> no badge. (b) apps/api test 'dev sample clinic values are removed when the switch is off' - apply, then revert -> clinic.phone null, clinicHours null. Visual: SUP-03 closed state with Sample badge.

### N-ACC-13

**Notification switches aren't grouped in a surface card; quiet-hours caption is hard-coded** · Low · Round 3 (new)

- [x] **Status:** fixed
- **Screens:** ACC-03
- **Design:** canvas/ACC-03.dc.html, renders/light/ACC-03.webp
- **Expected:** The four Switch rows sit in one card (surface background, 1px line border, radius 14, horizontal padding 16). Caption 'No messages between 9 pm and 8 am Pacific Time.' reflects the clinic's quiet hours.
- **Actual:** The switches are in a plain View with gap 8, no card. The caption is a fixed string while quiet hours come from settings.quietHours (DECISIONS 2026-10-07).
- **Code:** `apps/mobile/src/app/account/notifications.tsx:96-104, 110`
- **Fix:** Wrap the switches in a View with the surface background, line border, radius 14 and paddingHorizontal 16 (gap 0, with row dividers as ListGroup does). Build the caption from settings.quietHours and the clinic timezone label.
- **Done when:** Board state matches (all): screenshot vs canvas/ACC-03.dc.html, renders/light/ACC-03.webp; logic changes covered by a test.

### N-ACC-14

**Deletion CTAs scroll with the content instead of sitting in the pinned footer** · Low · Round 3 (new)

- [x] **Status:** fixed
- **Screens:** ACC-08, ACC-09
- **Design:** canvas/ACC-08.dc.html, canvas/ACC-09.dc.html
- **Expected:** ACC-08: 'Talk to the clinic first' (secondary) in the content; destructive lg 'Continue to delete' in the bottom bar. ACC-09: destructive 'Delete my account' + tertiary 'Keep my account' in the bottom bar.
- **Actual:** Both buttons are inline in the scrolling content (delete.tsx actions View; CodeStep renders the submit button under the OTP). The comment at line 111 says 'footer action' but Screen footer isn't used.
- **Code:** `apps/mobile/src/app/account/delete.tsx:29, 87-89, 111-119, apps/mobile/src/account/CodeStep.tsx:98-113`
- **Fix:** Lift the flow's primary actions into <Screen footer>. Make DeleteAccount pass a footer from Flow (state lifted, or render Screen inside Flow): ACC-08 footer = Continue to delete; ACC-09 footer = submit + Keep my account (let CodeStep expose the submit handler or render the button via a render prop).
- **Done when:** Board state matches (all): screenshot vs canvas/ACC-08.dc.html, canvas/ACC-09.dc.html; logic changes covered by a test.

### N-ACC-15

**Deletion steps share one route: header Back on ACC-09 skips ACC-08, and ACC-10 still shows a header with Back** · Low · Round 3 (new)

- [x] **Status:** fixed
- **Screens:** ACC-09, ACC-10
- **Design:** canvas/ACC-09.dc.html, canvas/ACC-10.dc.html
- **Expected:** ACC-09 'Back' returns to ACC-08. ACC-10 is a full-screen status with only 'Done' (secondary).
- **Actual:** ACC-09 is local state in /account/delete, so the header and Android Back leave to ACC-06. ACC-10 renders under the 'Delete account' Stack header with a back arrow to screens that are signed out now. Done is size lg primary, not secondary.
- **Code:** `apps/mobile/src/app/account/delete.tsx:28, 63-91, 191-195`
- **Fix:** While a challenge is open, intercept back (usePreventRemove / beforeRemove) to return to the explanation. When showing Status, set Stack options {headerShown:false, gestureEnabled:false} and use <Button variant="secondary" fullWidth>Done</Button>.
- **Done when:** Board state matches (confirm / requested): screenshot vs canvas/ACC-09.dc.html, canvas/ACC-10.dc.html; logic changes covered by a test.

### N-ACC-16

**Policy typography and meta row differ** · Low · Round 3 (new)

- [x] **Status:** fixed
- **Screens:** ACC-11
- **Design:** canvas/ACC-11.dc.html, renders/light/ACC-11.webp
- **Expected:** Section headings 'title-md' (serif display ink), body 'body'. The version caption and Sample badge are spread apart (justify space-between).
- **Actual:** Headings use variant 'headline', body 'bodyLg'. The meta row is start-aligned with gap 8.
- **Code:** `apps/mobile/src/app/legal/[doc].tsx:22-41, 52`
- **Fix:** Use <Text variant="titleMd"> for headings and variant="body" for the text, and set meta style justifyContent: 'space-between'.
- **Done when:** Board state matches (online, offline): screenshot vs canvas/ACC-11.dc.html, renders/light/ACC-11.webp; logic changes covered by a test.

### N-ACC-18

**Staff workspace row value shows role names** · Low · Round 3 (new)

- [x] **Status:** fixed
- **Screens:** ACC-01
- **Design:** canvas/ACC-01.dc.html
- **Expected:** Value 'Staff'.
- **Actual:** Value is me.roles.join(' + '), e.g. 'Owner + Editor'.
- **Code:** `apps/mobile/src/app/account/index.tsx:109`
- **Fix:** Use a 'Staff' string (add 'acc.staffValue': 'Staff'), or document the role display as a deviation.
- **Done when:** Board state matches (staff): screenshot vs canvas/ACC-01.dc.html; logic changes covered by a test.

### N-BKG-10

**Past visit has no Receipt row; Aftercare hidden on missed** · Low · Round 3 (new)

- [x] **Status:** not a bug: owner decision D-QA-24 (Q-5-1) — VIS-07 keeps no Receipt row and no Aftercare on a missed visit (deviations row "VIS-07 Receipt / Aftercare").
- **Screens:** VIS-07
- **Design:** canvas/VIS-07.dc.html, renders/light/VIS-07.webp, renders/light/VIS-07__state=missed.webp
- **Expected:** ListGroup: Aftercare (first-aid-kit) → CAR-01, 'Receipt' (receipt, value '$70.00') → PAY-09, Get help — in both completed and missed states.
- **Actual:** No Receipt row (Visit contract has no order/receipt link; payments for Fresha visits happen in Fresha); Aftercare row only when status === 'completed'. Not covered in docs/deviations.md.
- **Code:** `apps/mobile/src/app/visits/[id]/index.tsx:133-141, packages/contracts/src/visits.ts:26-42`
- **Fix:** Add a deviations.md row 'VIS-07 Receipt: not shown in hand-off mode; visit payments happen in Fresha (D33/PAY 05)'. Keeping Aftercare off for missed visits is sensible — record it in the same row.
- **Done when:** Board state matches (completed, missed): screenshot vs canvas/VIS-07.dc.html, renders/light/VIS-07.webp, renders/light/VIS-07__state=missed.webp; logic changes covered by a test.

### N-BKG-5

**Empty Past tab is a bare 'Past' EmptyState** · Low · Round 3 (new)

- [x] **Status:** fixed
- **Screens:** VIS-01
- **Design:** canvas/VIS-01.dc.html (state=past)
- **Expected:** No board state; should read as a real empty state (e.g. title 'No past visits' with a short body), consistent with the Upcoming empty state.
- **Actual:** `<EmptyState icon="clock-counter-clockwise" title={t('vis.past')} />` — title is just 'Past', no body.
- **Code:** `apps/mobile/src/app/(tabs)/visits.tsx:178`
- **Fix:** Add i18n keys `vis.pastEmpty.title` ('No past visits') and `vis.pastEmpty.body` ('Visits you’ve had show up here.') and use them; add a deviations row (copy review) since the board has no such state.
- **Done when:** Board state matches (past (no past visits)): screenshot vs canvas/VIS-01.dc.html (state=past); logic changes covered by a test.

### N-BKG-6

**Service picker shows the caption, basket and browse link in every state** · Low · Round 3 (new)

- [x] **Status:** fixed
- **Screens:** BKG-01
- **Design:** canvas/BKG-01.dc.html, renders/light/BKG-01.webp, renders/light/BKG-01__state=several.webp
- **Expected:** state=one: caption 'Pick one or more…', no basket, text link 'Browse all treatments' below the list; state=several: no caption, compact ServiceBasket (compact = no remove buttons per ServiceBasket README), no browse link.
- **Actual:** Caption always shown; ServiceBasket appears as soon as ONE item is picked and carries remove (x) IconButtons; 'Browse all treatments' is a tertiary Button with caret-right, shown in every state. (Legend/badge placement is NG-BV-other, see round2.)
- **Code:** `apps/mobile/src/app/book/service.tsx:76-78, apps/mobile/src/app/book/service.tsx:82-90, apps/mobile/src/app/book/service.tsx:152-154`
- **Fix:** Show the caption and browse link only while fewer than 2 lines are picked; render ServiceBasket only for 2+ lines and without onRemove; render the browse link as a plain primary-coloured label link without the caret.
- **Done when:** Board state matches (one / several): screenshot vs canvas/BKG-01.dc.html, renders/light/BKG-01.webp, renders/light/BKG-01__state=several.webp; logic changes covered by a test.

### N-BKG-7

**Search with no match leaves an empty bordered box** · Low · Round 3 (new)

- [x] **Status:** fixed
- **Screens:** BKG-01
- **Design:** canvas/BKG-01.dc.html
- **Expected:** Some feedback when 'Search treatments' matches nothing (no board state; e.g. a caption 'No treatments match “{q}”').
- **Actual:** `live` becomes empty and the surface box with border renders with no rows.
- **Code:** `apps/mobile/src/app/book/service.tsx:102-114`
- **Fix:** When `live.length === 0 && q`, render a caption (new key `bkg.noMatch`) instead of the empty box.
- **Done when:** Board state matches (search with no match): screenshot vs canvas/BKG-01.dc.html; logic changes covered by a test.

### N-BKG-9

**Visit cancelled has no refund rows and no deviation row for it** · Low · Round 3 (new)

- [x] **Status:** fixed
- **Screens:** VIS-05
- **Design:** canvas/VIS-05.dc.html, renders/light/VIS-05.webp
- **Expected:** ListGroup under the status: 'Refund of $50.00 · To Visa •••• 4242 · up to 5 business days · Processing' and 'Refund receipt' → PAY-09.
- **Actual:** No refund/receipt rows. In hand-off mode the deposit is paid and refunded in Fresha, so the rows can't be truthful — but docs/deviations.md only covers the VIS-05 body copy (line 103). (Header bar / inline buttons are NG-BV-9, see round2.)
- **Code:** `apps/mobile/src/app/visits/[id]/cancelled.tsx:29-45, docs/deviations.md:103`
- **Fix:** Add a docs/deviations.md row 'VIS-05 refund rows: not shown in hand-off mode; refunds happen in Fresha (PAY 05 / D33)'. No code change.
- **Done when:** Board state matches (default): screenshot vs canvas/VIS-05.dc.html, renders/light/VIS-05.webp; logic changes covered by a test.

### N-ENT-5

**In-app mode pass eyebrow reads 'Next appointment' instead of 'Next visit'** · Low · Round 3 (new)

- [x] **Status:** fixed
- **Screens:** HOM-02
- **Design:** canvas/HOM-02.dc.html (mode=inapp), renders/light/HOM-02__mode=inapp.webp
- **Expected:** AppointmentPass eyebrow 'Next visit' when mode=inapp ('Booked in Fresha' in handoff).
- **Actual:** Uses t('pass.next') = 'Next appointment'.
- **Code:** `apps/mobile/src/app/(tabs)/home.tsx:82, apps/mobile/src/i18n/en.ts:961`
- **Fix:** Add 'pass.nextVisit': 'Next visit' and use it for the inapp eyebrow in home.tsx:82 (leave pass.next for other callers that rely on the DS default).
- **Done when:** Board state matches (mode=inapp): screenshot vs canvas/HOM-02.dc.html (mode=inapp), renders/light/HOM-02__mode=inapp.webp; logic changes covered by a test.
- **Related:** FE-2

### N-PAY-3

**Status screens show a header and inline actions** · Low · Round 3 (new)

- [x] **Status:** fixed
- **Screens:** PAY-04, PAY-05, PAY-06, PAY-07, PAY-08
- **Design:** canvas/PAY-04..08.dc.html
- **Expected:** No top bar (status-bar spacer only); AsyncStatus in the body; actions in a bottom footer (Continue + tertiary View receipt, etc.).
- **Actual:** Stack header with title "Payment" is shown (only back hidden); AsyncStatus renders the action buttons directly under the text, not pinned to the bottom.
- **Code:** `apps/mobile/src/app/pay/status.tsx:26-27, apps/mobile/src/components/Status.tsx:110`
- **Fix:** In status.tsx set headerShown:false (keep gestureEnabled:false) and use the Screen footer for actions: give AsyncStatus an option to return actions separately, or render <Screen footer={actions}> with AsyncStatus without actions. Keep the 96 px top padding feel (content starts lower, not vertically centred for PAY-05..08; PAY-04 centred).
- **Done when:** Board state matches (all): screenshot vs canvas/PAY-04..08.dc.html; logic changes covered by a test.

### N-PAY-4

**Bank-verification state is not shown on the card form** · Low · Round 3 (new)

- [x] **Status:** fixed
- **Screens:** PAY-02
- **Design:** canvas/PAY-02.dc.html (state=verify), renders/light/PAY-02__state=verify.webp
- **Expected:** PAY-02 verify: card form stays, info Banner "Confirm with your bank" replaces the secure note and the Pay button shows loading "Paying…".
- **Actual:** After confirm the app replaces the route with /pay/status, which shows AsyncStatus pending "Confirm with your bank" (no form, no Banner).
- **Code:** `apps/mobile/src/app/pay/card.tsx:63, apps/mobile/src/app/pay/status.tsx:151-156`
- **Fix:** Either keep the person on PAY-02 while the attempt is requires_action (poll the attempt; show <Banner tone="info" title={t('pay.verify.title')}>{t('pay.verify.body')}</Banner> instead of the secure note and keep the Button loading) and move to /pay/status when it leaves requires_action, or record the relocation in docs/deviations.md.
- **Done when:** Board state matches (verify): screenshot vs canvas/PAY-02.dc.html (state=verify), renders/light/PAY-02__state=verify.webp; logic changes covered by a test.

### N-PAY-5

**Membership row has no "Active" value; package row subtitle lacks the detail** · Low · Round 3 (new)

- [ ] **Status:** partly fixed: membership row value "Active" is built. Left: package rows keep the package name as the title; the owner's Q-5-2 answer (D-QA-25) added treatment/professional to ledger lines, not an area line on the instrument, so the "Underarm · use by …" split stays a deviation ("WAL-01 package row").
- **Screens:** WAL-01
- **Design:** canvas/WAL-01.dc.html (member=yes), renders/light/WAL-01__member=yes.webp
- **Expected:** Membership ListRow value "Active"; package row subtitle "Underarm · use by 28 Feb 2027".
- **Actual:** Membership balanceCents is null from the API, so InstrumentRow has no value; package subtitle is only "Use by 28 Feb 2027" (capitalised, no area/detail).
- **Code:** `apps/mobile/src/payments/InstrumentView.tsx:15-34, apps/api/src/wallet/routes.ts:160`
- **Fix:** In InstrumentRow: membership with status active → value t('walletui.active') ('Active'). For packages compose subtitle from the package detail (area) when the API supplies it, joined with a lower-case 'use by {date}' (add 'wal.useByLower'); if the contract has no area, add an optional `detail` to the instrument contract.
- **Done when:** Board state matches (member=yes / full): screenshot vs canvas/WAL-01.dc.html (member=yes), renders/light/WAL-01__member=yes.webp; logic changes covered by a test.

### N-PAY-6

**Guest Wallet has no Account button** · Low · Round 3 (new)

- [x] **Status:** fixed
- **Screens:** WAL-01
- **Design:** canvas/WAL-01.dc.html (state=guest), renders/light/WAL-01__state=guest.webp
- **Expected:** Header row: "Wallet" + IconButton user-circle "Account" (tonal) in every state including guest.
- **Actual:** trailing IconButton is only rendered when status==='signedIn'.
- **Code:** `apps/mobile/src/app/(tabs)/wallet.tsx:18`
- **Fix:** Always render the Account IconButton; for guests route it to the sign-in flow (setReturnTo('/wallet'); router.push('/auth/phone')) or to the guest Account screen used by the other tabs.
- **Done when:** Board state matches (guest): screenshot vs canvas/WAL-01.dc.html (state=guest), renders/light/WAL-01__state=guest.webp; logic changes covered by a test.

### N-PAY-7

**Small state differences on Wallet** · Low · Round 3 (new)

- [x] **Status:** fixed
- **Screens:** WAL-01
- **Design:** canvas/WAL-01.dc.html (state=empty/reconciling/offline)
- **Expected:** empty: EmptyState + the two buttons only. reconciling: the note sits inside the CreditRow; no extra banner. offline: "Balances as of today, 9:41 am."
- **Actual:** empty also shows a 'Receipts and history' ListGroup; any reconciling non-credit instrument adds a separate info Banner 'Checking' (doubling the CreditRow note when credit also reconciles); offline time renders as "19 Oct, 9:41 am" (no 'today').
- **Code:** `apps/mobile/src/app/(tabs)/wallet.tsx:90, apps/mobile/src/app/(tabs)/wallet.tsx:93-97, apps/mobile/src/app/(tabs)/wallet.tsx:121`
- **Fix:** Drop the history group in the empty state (or keep and note it as a deviation); remove the extra reconciling Banner (row value already says Checking…, CreditRow carries the note) or show it only when no CreditRow is reconciling; format savedAt as 'today, 9:41 am' when it is today (clinicDay-style helper).
- **Done when:** Board state matches (empty / reconciling / offline): screenshot vs canvas/WAL-01.dc.html (state=empty/reconciling/offline); logic changes covered by a test.

### N-PAY-8

**Ledger rows lack plus/minus icons and use another subtitle format** · Low · Round 3 (new)

- [x] **Status:** fixed — plus/minus icons, "12 Sep · NB-…" dates and "Session n"; ledger lines now record the visit's treatment and professional (migration 0016, `visitFor`; owner D-QA-25, Q-5-2), so WAL-02/04 redemptions read "{treatment} · 28 Aug" and WAL-03 "28 Aug with Anna" (wallet.test API + mobile).
- **Screens:** WAL-02, WAL-03, WAL-04
- **Design:** canvas/WAL-02.dc.html, canvas/WAL-03.dc.html, canvas/WAL-04.dc.html (role=mine)
- **Expected:** WAL-02/04 history rows have icon minus/plus, subtitle "Laser Hair Removal · 28 Aug" / "12 Sep · NB-19877". WAL-03 'Used' rows: "Session 3", subtitle "28 Aug with Anna", no value.
- **Actual:** LedgerLines passes no icon on WAL-02/WAL-04 (icon undefined); subtitle is "28 Aug 2026 · REF" (always with year); WAL-03 shows the ledger label ('Used at your visit') with value '−1'.
- **Code:** `apps/mobile/src/payments/InstrumentView.tsx:126-141, apps/mobile/src/app/wallet/credit.tsx:43, apps/mobile/src/app/wallet/gift-cards/[id].tsx:51, apps/mobile/src/app/wallet/packages/[id].tsx:65`
- **Fix:** In LedgerLines default icon to amount/sessions sign (>0 'plus', <0 'minus'); use clinicDate (year only when not current) for the subtitle. For WAL-03 render 'Session {n}' (n counted from oldest redeem) with subtitle date (+ ' with {provider}' if the ledger carries it) and no value.
- **Done when:** Board state matches (all): screenshot vs canvas/WAL-02.dc.html, canvas/WAL-03.dc.html, canvas/WAL-04.dc.html (role=mine); logic changes covered by a test.

### N-PAY-9

**No value is preselected and the preview shows $0** · Low · Round 3 (new)

- [x] **Status:** fixed
- **Screens:** WAL-08
- **Design:** canvas/WAL-08.dc.html (state=preset/error)
- **Expected:** Preset state: $100 tile selected and the GiftCard preview shows $100; error state preview shows the typed $600 with the error and Continue disabled.
- **Actual:** With a fresh draft no tile is selected (Continue disabled) and the preview shows $0, although WAL-13's preview just showed the first preset; while a typed amount is out of range the preview shows $0.
- **Code:** `apps/mobile/src/app/wallet/gift/value.tsx:35, apps/mobile/src/app/wallet/gift/value.tsx:50, apps/mobile/src/app/wallet/gift/design.tsx:14`
- **Fix:** On mount, if draft.amountCents is null and nothing is typed, set it to the default preset (settings presetsCAD[1] if present to match $100, else [0]) so WAL-13 and WAL-08 agree. Preview: when custom text parses to a number show that number even if out of range (error still blocks Continue); validate live on change so the error and disabled Continue appear as on the board.
- **Done when:** Board state matches (preset): screenshot vs canvas/WAL-08.dc.html (state=preset/error); logic changes covered by a test.

### N-TRT-2

**'Ask the clinic' / 'No, contact the clinic' open SUP-03 without a topic** · Low · Round 3 (new)

- [x] **Status:** fixed — TRT-07 'Ask the clinic' passes topic = treatment name, SUP-02 'No, contact the clinic' topic = article title (+ back 'Help'); TRT-04 keeps the general topic as the brief allows (discovery.test N-TRT-2).
- **Screens:** TRT-07, TRT-04, SUP-02
- **Design:** canvas/TRT-07.dc.html, canvas/SUP-02.dc.html, design-system/components/SupportContext/README.md
- **Expected:** SUP-03 carries the context ('Help with this visit' etc.) so the person doesn't explain from scratch (SupportContext README).
- **Actual:** These entry points push '/support/contact' with no params, so the card reads 'Help with Nano Beauty' instead of the treatment or article.
- **Code:** `apps/mobile/src/app/treatments/[id].tsx:226, apps/mobile/src/app/treatments/search.tsx:74, apps/mobile/src/app/support/[article].tsx:38`
- **Fix:** Pass params: { topic: service.name } on TRT-07, { topic: a.title } on SUP-02; for TRT-04 keep the general topic or pass the search term.
- **Done when:** Board state matches (all): screenshot vs canvas/TRT-07.dc.html, canvas/SUP-02.dc.html, design-system/components/SupportContext/README.md; logic changes covered by a test.

### N-TRT-3

**Professional names show the full 'Nazanin (Naz)'** · Low · Round 3 (new)

- [x] **Status:** fixed — shared `knownName()` in i18n/format.ts ('Nazanin (Naz)' → 'Naz'); used by TRT-03 chips, TRT-05 'Who performs it' ('Naz, Maria') and TRT-06 (format.test, discovery.test N-TRT-3).
- **Screens:** TRT-03, TRT-05
- **Design:** canvas/TRT-03.dc.html, canvas/TRT-05.dc.html
- **Expected:** TRT-03 Professional chips 'Naz', 'Maria', 'Anna'; TRT-05 'Who performs it' subtitle 'Naz, Maria'.
- **Actual:** Chips and subtitle use p.name ('Nazanin (Naz)'); TRT-06 already has a shortName() helper.
- **Code:** `apps/mobile/src/app/treatments/list.tsx:192-195, apps/mobile/src/app/treatments/[id].tsx:183, apps/mobile/src/app/professionals/[id].tsx:13`
- **Fix:** Move shortName() to a shared helper and use it for the TRT-03 chips and the TRT-05 performers subtitle.
- **Done when:** Board state matches (all): screenshot vs canvas/TRT-03.dc.html, canvas/TRT-05.dc.html; logic changes covered by a test.

### N-TRT-4

**Contact card address uses body ink** · Low · Round 3 (new)

- [x] **Status:** fixed — SUP-01 address is a muted caption with the 16 px map-pin, card gap 12.
- **Screens:** SUP-01
- **Design:** canvas/SUP-01.dc.html
- **Expected:** Address line is a muted caption with a 16 px map-pin icon.
- **Actual:** Address is Text variant body in ink.
- **Code:** `apps/mobile/src/app/support/index.tsx:70-75`
- **Fix:** Use <Text variant="caption" tone="inkMuted">.
- **Done when:** Board state matches (all): screenshot vs canvas/SUP-01.dc.html; logic changes covered by a test.

### N-TRT-5

**Blank reply time leaves broken sentences on Ask us and Question sent** · Low · Round 3 (new)

- [x] **Status:** fixed — SUP-04/SUP-05 (and SUP-01, WAL-12) use reply-time-free sentences when `supportReplyTime` is null (D-N13-22; copy review Q-3b-6; discovery.test NG-BV-13 / N-TRT-5).
- **Screens:** SUP-04, SUP-05
- **Design:** canvas/SUP-04.dc.html, canvas/SUP-05.dc.html
- **Expected:** 'A specialist replies within 1 business day…' / 'We’ll reply by text within 1 business day…'
- **Actual:** clinic.supportReplyTime is nullable (staff can clear it in STF-31); SUP-04/SUP-05 interpolate '' → 'A specialist replies within . This isn’t…' and 'We’ll reply by text within . You can also…'. (The SUP-01 side of the same gap is NG-BV-13.)
- **Code:** `packages/contracts/src/settings.ts:91, apps/mobile/src/app/support/ask/index.tsx:35,91, apps/mobile/src/app/support/ask/sent.tsx:12,32`
- **Fix:** Add reply-time-free copy variants (e.g. 'A specialist will reply. This isn’t for urgent medical questions.' / 'We’ll reply {how}. You can also see the reply in Inbox.') used when supportReplyTime is null, or make supportReplyTime required in STF-31.
- **Done when:** Board state matches (clinic reply time unset): screenshot vs canvas/SUP-04.dc.html, canvas/SUP-05.dc.html; logic changes covered by a test.

### N-TRT-6

**'Did this help?' block styling** · Low · Round 3 (new)

- [x] **Status:** fixed — block has a 1 px top rule (line) + 8 px padding, heading Text body strong (discovery.test N-TRT-6).
- **Screens:** SUP-02
- **Design:** canvas/SUP-02.dc.html
- **Expected:** Block separated by a 1 px top border with 8 px padding; 'Did this help?' is body weight 600.
- **Actual:** No divider (marginTop 16 only); heading uses Text variant label.
- **Code:** `apps/mobile/src/app/support/[article].tsx:32-40, 50`
- **Fix:** Add borderTopWidth 1 (colors.line) + paddingTop space['2'] to the block and use <Text variant="body" strong>.
- **Done when:** Board state matches (all): screenshot vs canvas/SUP-02.dc.html; logic changes covered by a test.

### N-TRT-7

**Cancelled sign-in leaves a stale Ask us draft and returnTo** · Low · Round 3 (new) · confidence: Likely

- [x] **Status:** fixed — the draft moved to auth/flow.ts `carryDraft/takeDraft`; the auth layout calls `cancelResume()` when the modal closes without signing in (draft + returnTo dropped) (D-N13-23; booking.test N-TRT-7).
- **Screens:** SUP-04
- **Design:** canvas/SUP-04.dc.html
- **Expected:** BV-4 draft is restored once after sign-in and otherwise forgotten.
- **Actual:** send() stores the module-level draft and setReturnTo('/support/ask') before opening sign-in. If the person closes the sign-in modal, neither is cleared: the next fresh Ask us screen restores the old question and a later unrelated sign-in pushes /support/ask.
- **Code:** `apps/mobile/src/app/support/ask/index.tsx:27,36-39,55-58, apps/mobile/src/auth/flow.ts:8-12,32-37`
- **Fix:** Clear draft and returnTo when the auth modal is dismissed without signing in (e.g. in the auth layout's beforeRemove/unmount when status is still guest), or clear the draft when the original AskUs instance regains focus.
- **Done when:** Board state matches (guest send, sign-in cancelled): screenshot vs canvas/SUP-04.dc.html; logic changes covered by a test.

### N-TRT-8

**Care screen shows the 'Clinic to write' empty state while the catalogue is loading** · Low · Round 3 (new)

- [x] **Status:** fixed — CAR-01 content sits in a ContentGate on the catalogue (skeleton, error + retry); 'Clinic to write' only for a loaded treatment without steps (booking.test N-TRT-8).
- **Screens:** CAR-01
- **Design:** canvas/CAR-01.dc.html
- **Expected:** Timeline of the treatment's care steps (or a loading skeleton until known).
- **Actual:** services is undefined until useCatalog resolves (or if it fails), so the screen shows EmptyState 'Clinic to write' and no badge instead of a skeleton/error.
- **Code:** `apps/mobile/src/app/care/[visitId].tsx:16, 24, 35-39`
- **Fix:** Wrap the content in ContentGate for the catalog query (skeleton while loading, error/retry on failure) and only show the no-care fallback when the loaded service has no steps.
- **Done when:** Board state matches (loading / catalogue error): screenshot vs canvas/CAR-01.dc.html; logic changes covered by a test.

### NG-API-7

**Web pages still differ from the boards** · Low · Round 2 (still open)

- [ ] **Status:** partly fixed: logo SVG (shared LOGO_PATHS), Fraunces/Sora @font-face from /web/fonts (CSP font-src 'self'), gift face colour, recipient title, message card only with a message + 'From …', helper, 'Sent to …', board wrong-code sentence, tertiary 'Just keep the code', WEB-02 status + reference + store buttons (shown when links exist; deviations row), WEB-03 two rows + 'Mobile number on your account', WEB-04 three-step timeline + Sample note, stale NANO-11 rows fixed (D-N13-24; web.test NG-API-7). The boards' in-page browser address bar is not drawn (owner D-QA-26, Q-3b-1). Left: the code step is a single field, not the segmented OTPInput.
- **Screens:** WEB-01..04
- **Design:** canvas/WEB-01.dc.html (state=ready/code/error), WEB-02.dc.html, WEB-03.dc.html (state=phone/code/error), WEB-04.dc.html
- **Expected:** WEB-01..04 (D-QA-05 gift face, D-QA-02 brand fonts): Logo (height 34) instead of a text wordmark; Fraunces for headings (title-lg) and Sora for body; lock + 'app.nanobeautystar.com/gift' address caption; WEB-01 'Sara, you have a gift', GiftCard face in the chosen design colour, message card with accent-italic message and caption 'From Leila' (hidden when there is no message), field 'Your mobile number' helper 'We’ll text a code to add it to your account', OTP 'Sent to …', wrong code 'That code doesn’t match. Try again or get a new code.', 'Just keep the code' as a TERTIARY button; WEB-02 AsyncStatus 'Gift card claimed' + reference, '$100 is ready to use at Nano Beauty. Show your code at the desk or sign in to the app with (604) 555-0188.', headline 'Book and track it in the app' with secondary icon buttons 'Get the app for iPhone' (apple-logo) / 'Get the app for Android' (google-logo) and the address caption; WEB-03 title-lg 'Delete your account', ListRows 'What we delete' / 'Your profile, sign-in, saved details and messages' (trash) and 'What we must keep' / 'Receipts and treatment records, as the law requires' (receipt), field 'Mobile number on your account', destructive 'Request deletion'; WEB-04 AsyncStatus 'Deletion requested' + 'DEL-…', CareTimeline 'Today' 'Request received' (done) / 'Within 30 days' 'Account and personal details deleted' 'You’ll get a text when it’s done' / 'Kept by law' 'Receipts and treatment records' 'Stored securely, not used for marketing', Sample badge + 'Changed your mind? Sign in within 30 days to cancel the request. The clinic confirms this period in its privacy policy.'
- **Actual:** Text wordmark instead of the logo; Georgia/system fonts instead of Fraunces/Sora; gift face ignores the design colour (D-QA-05); WEB-03/04 content and copy; [Legal to confirm.] without a Sample badge. Not in deviations.md.
- **Re-checked 19 Oct:** web/routes.ts:39 text wordmark '<div class=brand>Nano Beauty</div>' in Georgia (:18,:24), system font body (:17); no Logo. WEB-03 (:77-78): bulleted 'We delete' / 'We keep, without your name' card instead of the two rows 'What we delete' / 'What we must keep', and label 'Your mobile number' (board 'Mobile number on your account'). WEB-04 (:81-82, app-js.ts:98-101): steps 'Request received / Waiting period… / Account deleted', no when-labels, no 'Kept by law' step, no Sample badge or policy sentence. Extra detail: no 'Sent to …' line on either code step (:62, :79); wrong code shows the API's 'That code didn’t match.' (auth/routes.ts:196) instead of 'That code doesn’t match. Try again or get a new code.'; 'Just keep the code' is outlined (button.secondary, :23) not tertiary; WEB-01 message card renders empty when there is no message (:60); WEB-02 store entries are plain hidden links, no icon buttons in a card (:64-65). docs/deviations.md:59 and :70 still say 'the web page itself is NANO-11' (stale), as does account/routes.ts:447.
- **Code:** `apps/api/src/web/*`
- **Fix:** 1. apps/api/src/web/routes.ts:17-24 CSS: add @font-face for Fraunces and Sora served from new routes `/web/fonts/<file>.woff2` (copy the woff2 files the mobile app uses, apps/mobile/assets/fonts, or the design-system fonts) and allow `font-src 'self'` in CSP (:10); body `font-family: Sora`, h1 `Fraunces 400 26px/32px` (title-lg), use token sizes. 2. :39 replace `<div class=brand>Nano Beauty</div>` with the inline SVG logo built from apps/mobile/src/components/logo-paths.ts (export the path data to a shared module or duplicate in web/logo.ts) at height 34, plus the lock/address caption. 3. WEB-01 (:44-62): gift face `.gc` background = giftTone(design) colour (move GIFT_TONES to packages/design-tokens or contracts so API and app share it), recipient title `${name}, you have a gift`, message card only when message exists (:60), 'From {buyer}' caption, helper text, 'Sent to {masked}' line on the code step (:62, :79), map the API 'code_wrong' error to 'That code doesn’t match. Try again or get a new code.' in app-js.ts (do not show auth/routes.ts:196 text), 'Just keep the code' class tertiary (new `.tertiary` style: transparent, primary text, no border). 4. WEB-02 (:63-65): AsyncStatus-like block with reference and the body sentence, two secondary buttons with Apple/Google icons (inline SVG) shown when store URLs exist, address caption. 5. WEB-03 (:77-78): replace the bulleted 'We delete' / 'We keep, without your name' card with the two rows using DELETION_PLAN summaries (titles 'What we delete' / 'What we must keep'), label 'Mobile number on your account'. 6. WEB-04 (:81-82 + app-js.ts:98-101): three-step timeline with when-labels and texts above, Sample badge and policy sentence. 7. docs/deviations.md:59 and :70 and apps/api/src/account/routes.ts:447 comment: remove 'the web page itself is NANO-11' (shipped). Add a deviations row only for anything intentionally left (e.g. store buttons hidden until URLs exist).
- **Done when:** Add apps/api/src/web/web.test.ts: GET /gift/<code> HTML contains the svg logo, '@font-face' for Sora and Fraunces is in /web/app.css, CSP has font-src 'self'; GET /delete contains 'What we delete', 'What we must keep', 'Mobile number on your account'. Manual: open http://localhost:4000/gift/<code> in states ready/code/error and /delete, compare with renders/light WEB-01..04.

### NG-BV-10

**"Not visible" leaves the basket and stale Visits; copy can read "at . "** · Low · Round 2 (still open)

- [x] **Status:** fixed — 'notvisible' clears the hand-off and basket and refreshes Visits like 'confirmed'; leave() also invalidates visits; no check time → 'ret.notvisible.bodyNoTime' (booking.test NG-BV-10).
- **Screens:** BKG-09
- **Design:** canvas/BKG-09.dc.html (state=notvisible)
- **Expected:** BKG-09 notvisible 'Go to Visits' leaves the hand-off cleanly: basket cleared, Visits refetched. Copy: 'Fresha confirmed it, but it can take up to 15 minutes to show in Visits. We’ll check again at 2:45 pm. Don’t book again.' - and without a check time: '… to show in Visits. Don’t book again.' (never 'at . ').
- **Actual:** Go to Visits doesn't clear the basket or refresh; null checkAgainAt breaks the sentence.
- **Re-checked 19 Oct:** fresha-return.tsx:62-68 clears basket and invalidates ['visits'] only for 'confirmed'; leave('/visits') (:79-82) does neither; :129 passes time '' when checkAgainAt is null → 'We’ll check again at . Don’t book again.'
- **Code:** `book/fresha-return.tsx:62-68, 124, 129`
- **Fix:** 1. apps/mobile/src/app/book/fresha-return.tsx:62-68: treat 'notvisible' like 'confirmed' (both are booked): `if (state === 'confirmed' || state === 'notvisible') { clearPendingHandoff(); basket.clear(); queryClient.invalidateQueries({ queryKey: ['visits'] }); }`. 2. leave() (:79-82): also `queryClient.invalidateQueries({ queryKey: ['visits'] })`. 3. :129: `at ? t('ret.notvisible.body', { time: clinicTime(at, zone) }) : t('ret.notvisible.bodyNoTime')`; add 'ret.notvisible.bodyNoTime': 'Fresha confirmed it, but it can take up to 15 minutes to show in Visits. Don’t book again.' to en.ts.
- **Done when:** booking.test.tsx: handoff status notvisible with checkAgainAt null -> text has no 'at .'; pressing 'Go to Visits' -> basket empty and visits query invalidated (mock queryClient spy).

### NG-BV-11

**Open/closed banner inside the card; empty weekly hours claim "closed"** · Low · Round 2 (still open)

- [x] **Status:** fixed — Banner removed from SupportContext; `OpenNowBanner` renders after the card on SUP-03; `isOpenNow` returns null for empty weekly hours (clinic.test, discovery.test NG-BV-11).
- **Screens:** SUP-03
- **Design:** canvas/SUP-03.dc.html (state=closed/open)
- **Expected:** SUP-03: the open/closed Banner sits BELOW the SupportContext card (closed: tone info 'The clinic is closed now' / 'Texts sent after hours are answered the next business morning.'; open: tone success 'The clinic is open now' / 'Usually replies within an hour during clinic hours.'). With no published weekly hours nothing is claimed.
- **Actual:** Board puts the banner below the card.
- **Re-checked 19 Oct:** apps/mobile/src/components/Discovery.tsx:325-329 — open/closed Banner inside the card; apps/mobile/src/content/clinic.ts:29-33 isOpenNow returns false (closed) when weekly hours are an empty array.
- **Code:** `components/Discovery.tsx:325-329 · content/clinic.ts:24-29`
- **Fix:** 1. apps/mobile/src/components/Discovery.tsx:325-329: remove the Banner (and the `open` prop) from SupportContext. 2. Add an exported `OpenNowBanner({ open })` (same copy keys support.open.*/support.closed.*) and render it after <SupportContext> in app/support/contact.tsx (and late-change/fresha-return only if their boards show it - they don't, so only contact.tsx). 3. apps/mobile/src/content/clinic.ts:24-29 isOpenNow: `if (!hours || hours.weekly.length === 0) return null;` (closures alone don't prove the clinic is closed).
- **Done when:** Add apps/mobile/src/content/clinic.test.ts: isOpenNow({weekly: [], closures: []}, tz, now) === null. discovery.test: SUP-03 with hours -> banner rendered as a sibling after the card (not inside the card View).

### NG-BV-12

**Ask fallback drops the visit/booking reference** · Low · Round 2 (still open)

- [x] **Status:** fixed — contract `reference` on the question (+ `about` on STF-29/30 rows, migration 0014); SUP-03 / VIS-06 / BKG-09 push topic, reference and `from`; SUP-04 shows 'About NB-…' and sends it; SUP-05 Done → `from` (validated by `returnPathParam`) (D-N13-23; ops.test, booking.test NG-BV-12, headerOptions.test).
- **Screens:** SUP-03/04/05, VIS-06, BKG-09
- **Design:** canvas/SUP-03.dc.html, canvas/SUP-04.dc.html, canvas/SUP-05.dc.html, canvas/VIS-06.dc.html, canvas/BKG-09.dc.html (state=notyet)
- **Expected:** The 'Ask the clinic a question' fallback keeps the context: from SUP-03/VIS-06/BKG-09 the question form is prefilled with the topic and the reference (e.g. 'NB-20418'), and the question sent to staff carries that reference. SUP-05 'Done' returns to where the person came from (the visit / booking / help screen), not always SUP-01.
- **Actual:** Plain /support/ask; SUP-05 Done always lands on SUP-01.
- **Re-checked 19 Oct:** apps/mobile/src/app/support/contact.tsx:34 onAsk pushes plain '/support/ask' (topic/reference dropped); apps/mobile/src/app/support/ask/sent.tsx:22 Done always dismissTo('/support'). fresha-return.tsx:89 and late-change.tsx:107 both call router.push('/support/ask') with no reference/topic params (VIS-06 has visit.ref at hand).
- **Code:** `support/contact.tsx:34 · late-change.tsx:60 · fresha-return.tsx:89 · ask/sent.tsx:171`
- **Fix:** 1. packages/contracts/src/content.ts:149 supportQuestionRequestSchema: add `reference: z.string().regex(/^[A-Z0-9-]{4,24}$/).optional()`; apps/api support question route stores it (add column `reference_context` or put it in the message metadata) and shows it in the STF-29 inbox item. 2. apps/mobile/src/app/support/contact.tsx:34, app/visits/[id]/late-change.tsx:60 (onAsk), app/book/fresha-return.tsx:89: `router.push({ pathname: '/support/ask', params: { reference, topic, from } })` where from = current path. 3. app/support/ask/index.tsx: read params; show a caption 'About {reference}' under the heading and send `reference` in the POST body; pass `from` on to sent. 4. app/support/ask/sent.tsx:22: Done -> `from ? router.dismissTo(from) : router.dismissTo('/support')`.
- **Done when:** API test: POST /v1/support/questions with reference 'NB-20418' -> stored and returned in staff inbox. Mobile support test: from VIS-06 press 'Ask the clinic a question' -> ask screen shows 'NB-20418', POST body has reference; Done on SUP-05 returns to /visits/<id>/late-change.

### NG-BV-13

**No contact route when reply time and phone are missing** · Low · Round 2 (still open)

- [x] **Status:** fixed — SUP-01 always shows the Ask us card (no-time copy) and, without a phone, 'Ask the clinic a question' in the contact card (D-N13-22; discovery.test).
- **Screens:** SUP-01
- **Design:** canvas/SUP-01.dc.html, canvas/SUP-04.dc.html, canvas/SUP-05.dc.html
- **Expected:** SUP-01 always offers a contact route: the 'Not sure which treatment?' / 'Ask us. A specialist replies within 1 business day.' card links to SUP-04 even when the reply time is not set (copy without the time), and 'Contact the clinic' offers 'Ask the clinic a question' when there is no phone. SUP-04/05 copy never prints an empty '{time}'.
- **Actual:** Same dead end as Issue 3, outside D-QA-03's SUP-03 scope.
- **Re-checked 19 Oct:** apps/mobile/src/app/support/index.tsx:41 hides the Ask us card when supportReplyTime is null and :79 hides Call/Text without a phone — no contact route left. Related SUP-04/05 broken copy with a null reply time is new finding N-TRT-5.
- **Code:** `app/support/index.tsx:80, 118`
- **Fix:** 1. apps/mobile/src/app/support/index.tsx:41: always render the Ask card; body `reply ? t('sup.askBody', { time: reply }) : t('sup.askBodyNoTime')` with 'sup.askBodyNoTime': 'Ask us. A specialist will reply as soon as they can.'. 2. :79 contact card: when `!phone` render `<Button variant='secondary' icon='chat-circle-text' fullWidth onPress={() => router.push('/support/ask')}>{t('sup.askClinic')}</Button>` with the t('sup.noPhone') caption. 3. app/support/ask/index.tsx:91 and ask/sent.tsx: use 'ask.bodyNoTime' ('A specialist will reply. This isn’t for urgent medical questions.') and 'ask.sent.bodyNoTime' ('We’ll reply {how}. You can also see the reply in Inbox.') when supportReplyTime is null.
- **Done when:** discovery.test: settings with supportReplyTime null and phone null -> SUP-01 still shows 'Not sure which treatment?' and 'Ask the clinic a question'; no text contains '{time}' or 'within .'.

### NG-BV-14

**Not-configured banner repeats the heading and says "Call the clinic" with no Call button** · Low · Round 2 (still open)

- [x] **Status:** fixed — banner title 'Online booking isn’t set up yet'; body 'Call the clinic to book.' only with a phone, else 'Send the clinic a question…' + 'Ask the clinic a question' action (booking.test NG-BV-14).
- **Screens:** BKG-08
- **Design:** canvas/BKG-08.dc.html (mode=handoff)
- **Expected:** BKG-08: h1 'Book with Fresha', body 'Nano Beauty takes bookings through Fresha. It takes about a minute.', primary 'Continue to Fresha' (icon-after arrow-square-out) and tertiary phone button 'Call the clinic instead'. When Fresha is not configured, the notice must not repeat the heading and must only tell people to call when a Call button exists.
- **Actual:** 
- **Re-checked 19 Oct:** fresha.tsx:203-205 banner title t('fresha.title') = 'Book with Fresha' repeats the h1 (:192); body 'Online booking isn’t set up yet. Call the clinic to book.' (en.ts:1018) while the Call button is hidden when clinic.phone is null (:183-187).
- **Code:** `app/book/fresha.tsx:92, 112`
- **Fix:** 1. apps/mobile/src/app/book/fresha.tsx:203-205 (notConfigured Banner): title t('fresha.notConfigured.title')='Online booking isn’t set up yet' (not t('fresha.title')). 2. Body: `clinic.phone ? t('fresha.notConfigured.call') : t('fresha.notConfigured.ask')` with 'Call the clinic to book.' / 'Send the clinic a question and they’ll help you book.'; when no phone, add Banner action `<Button variant='secondary' size='sm' onPress={() => router.push('/support/ask')}>{t('sup.askClinic')}</Button>`. 3. Keep the tertiary 'Call the clinic instead' button only when clinic.phone exists (:183-187, already).
- **Done when:** booking.test.tsx: FRESHA url null + phone null -> banner title 'Online booking isn’t set up yet', text does not contain 'Call the clinic', 'Ask the clinic a question' button present; with phone -> 'Call the clinic to book.' and the Call button.

### NG-BV-18

**Past visits still "confirmed" look missed** · Low · Round 2 (still open)

- [x] **Status:** fixed — past rows map completed → Done, noshow → Missed, cancelled → Cancelled, not-yet-updated → hourglass + "Awaiting clinic" (`pastRowState`; booking.test), confirmed by the owner (D-QA-27, Q-3b-2); deviations row "BKG past rows Awaiting clinic".
- **Screens:** VIS-01
- **Design:** canvas/VIS-01.dc.html (state=past)
- **Expected:** VIS-01 past list rows: completed -> icon check-circle, value 'Done'; no-show -> icon calendar-x, value 'Missed'. A past visit the sync still reports as confirmed/pending must not look missed or confirmed.
- **Actual:** calendar-x icon with "Confirmed"; the board has Done or Missed only.
- **Re-checked 19 Oct:** (tabs)/visits.tsx:102 icon is calendar-x for any non-completed status and :105 value t(`status.${v.status}`) → a past 'confirmed'/'pending' visit reads 'Confirmed' with a missed-style icon.
- **Code:** `app/(tabs)/visits.tsx:102, 105`
- **Fix:** 1. apps/mobile/src/app/(tabs)/visits.tsx:98-106 pastRow: map status -> [icon, value]: completed ['check-circle','status.done'], noshow ['calendar-x','status.noshow' (Missed)], cancelled ['calendar-x','status.cancelled'], confirmed/pending/changed (start in the past, not yet updated) ['hourglass-medium', 'status.awaitingUpdate'] with new key 'status.awaitingUpdate': 'Waiting for the clinic' (truth-first: the clinic hasn’t marked it yet). 2. Add a docs/deviations.md row 'VIS-01 past rows not yet updated by the clinic show “Waiting for the clinic” (board has only Done/Missed)'. NOTE (lead auditor): any label or copy proposed here that is NOT on a board (e.g. "Waiting for the clinic" for NG-BV-18, read-only copy for STF-04 in NG-ST-other f) is a suggestion only. Ask the tech team in QA-QUESTIONS.md before shipping it.
- **Done when:** Visits test: past list with a confirmed visit -> row value 'Waiting for the clinic' and icon hourglass-medium; completed -> 'Done'; noshow -> 'Missed'.

### NG-BV-5

**No Back/Close when the booking modal opens on these screens** · Low · Round 2 (still open)

- [x] **Status:** fixed — `useModalClose()` (navigation/modalClose.tsx) draws a 'Close' on BKG-12 / BKG-08 when they are the booking modal's first screen; back leaves the modal (booking.test NG-BV-5). Device check (iOS swipe / Android back) remains part of the QA gate.
- **Screens:** BKG-12, BKG-08
- **Design:** canvas/BKG-12.dc.html (TopBar back-label Back), canvas/BKG-08.dc.html
- **Expected:** Every first screen of the booking modal has a visible way out: BKG-12 TopBar 'Book' with back label 'Back'/Close, BKG-08 TopBar 'Book' back 'Back'. When BKG-12 or BKG-08 is the first screen of the modal (opened from NotSynced 'Open Fresha', VIS-02 'Change in Fresha', HOM-03 'Book again'), it shows a Close that dismisses the modal.
- **Actual:** New BV-5 entry points push straight in; the first screen of the modal has no header back. Check on device.
- **Re-checked 19 Oct:** app/_layout.tsx:94 presents `book` as a modal; NotSynced.tsx:207 and visits/[id]/index.tsx:64 push /book/how-it-works as the stack's first screen, which sets no headerLeft (how-it-works.tsx:47), and the dismissed path Redirects to /book/fresha (how-it-works.tsx:32), also with no headerLeft (fresha.tsx:120). Only BKG-01 adds a Close (service.tsx:50-54). Device check still advised (iOS swipe-down works, no visible control).
- **Code:** `booking/NotSynced.tsx:25 · how-it-works.tsx:32`
- **Fix:** 1. Create `useModalClose()` in apps/mobile/src/navigation/modalClose.tsx returning header options: when `!navigation.canGoBack()` (first screen in the book stack) -> `headerLeft: () => <Button variant='tertiary' size='sm' onPress={() => router.canDismiss() ? router.dismiss() : router.replace('/home')}>{t('common.close')}</Button>`; else undefined (native back). 2. Use it in apps/mobile/src/app/book/how-it-works.tsx (:47 Stack.Screen options) and app/book/fresha.tsx (:120 Stack.Screen options). 3. BKG-01 service.tsx:50-54 can switch to the same helper. 4. Check on iOS (modal swipe) and Android (hardware back).
- **Done when:** booking.test.tsx: open '/book/how-it-works' as the first modal screen (push from visits) -> getByRole('button',{name:'Close'}) exists and pressing it dismisses; same for '/book/fresha' after the BKG-12 redirect.

### NG-BV-7

**Upcoming/Past control hidden** · Low · Round 2 (still open)

- [x] **Status:** fixed — tab state and SegmentedControl lifted into SignedIn, shown above NotSynced and the lists (booking.test NG-BV-7).
- **Screens:** VIS-01 not synced
- **Design:** canvas/VIS-01.dc.html (sync=notsynced)
- **Expected:** VIS-01 not synced (handoff, sync=notsynced): the Upcoming/Past SegmentedControl stays at the top (shown for every signed-in state), then the 'Your bookings are in Fresha' card with 'Open Fresha'.
- **Actual:** NotSynced replaces the lists that hold the control.
- **Re-checked 19 Oct:** (tabs)/visits.tsx:67 renders <NotSynced/> instead of <Lists/>, and the SegmentedControl lives in Lists (:119-124).
- **Code:** `app/(tabs)/visits.tsx:67`
- **Fix:** 1. apps/mobile/src/app/(tabs)/visits.tsx: lift `tab` state and the SegmentedControl (currently in Lists :119-124) into SignedIn; render it before both branches; pass `tab` to Lists. 2. For not_connected render `<SegmentedControl …/>` then `<NotSynced />` (:67) for both tabs.
- **Done when:** Visits test 'not synced keeps the Upcoming/Past control': sync 'not_connected' -> getByRole for SegmentedControl 'Upcoming' and getByText('Your bookings are in Fresha').

### NG-BV-8

**Saved copy not checked against the clock** · Low · Round 2 (still open)

- [x] **Status:** fixed — 'vis.offlineDay' names the day for an older copy; `byClock()` moves passed upcoming visits to Past on VIS-01 and Home (booking.test NG-BV-8, booking/booking.test).
- **Screens:** VIS-01 offline
- **Design:** canvas/VIS-01.dc.html (state=offline)
- **Expected:** VIS-01 offline: Banner 'You’re offline' / 'Showing visits saved at 9:41 am. Changes need a connection.' - for a copy from another day it must name the day ('saved Tue 14 Oct, 9:41 am'); a saved visit whose start time has passed is never shown as the next/upcoming appointment.
- **Actual:** Banner shows only a time for copies up to 7 days old; past visits can still show as Next appointment.
- **Re-checked 19 Oct:** booking/visits.ts:12,19 accepts a cache up to 7 days old; (tabs)/visits.tsx:64 banner shows only clinicTime(savedAt) (no day); :111 takes data.upcoming[0] as 'Next appointment' without comparing startsAt to now.
- **Code:** `app/(tabs)/visits.tsx:64, 111`
- **Fix:** 1. apps/mobile/src/app/(tabs)/visits.tsx:64: when savedAt is not today in the clinic zone use a new key 'vis.offlineDay': 'Showing visits saved {day}, {time}. Changes need a connection.' with day=clinicDay(savedAt, zone); keep 'vis.offline' for today. Reuse the same helper as home.tsx signedInOffline. 2. Lists (:111): `const now = Date.now(); const upcoming = data.upcoming.filter(v => Date.parse(v.startsAt) > now); const stale = data.upcoming.filter(v => Date.parse(v.startsAt) <= now);` use `upcoming` for next/later and append `stale` to the Past list (rendered per NG-BV-18). 3. Apply the same filter in home.tsx NextVisit (upcoming[0]).
- **Done when:** Visits test: cache savedAt 2 days ago -> banner contains the weekday; cached upcoming visit in the past -> not rendered as AppointmentPass 'Next appointment', listed under Past.

### NG-BV-9

**Status-screen buttons inline instead of a fixed footer** · Low · Round 2 (still open)

- [x] **Status:** fixed — BKG-09 confirmed/notvisible/checking are headerless with the button in the Screen footer; notyet keeps its documented header Close (D-N12-E2) with Check again in the footer after the help card; VIS-05 headerless with both buttons in the footer (Screen footer testID 'screen-footer'; booking.test).
- **Screens:** BKG-09, VIS-05
- **Design:** canvas/BKG-09.dc.html (state=checking/confirmed/notyet/notvisible), canvas/VIS-05.dc.html
- **Expected:** BKG-09 and VIS-05 are full-screen status screens with NO top bar; their buttons sit in a fixed bottom bar: BKG-09 confirmed 'Done', notyet 'Check again' (icon arrow-clockwise) under the SupportContext 'Help with this booking', notvisible 'Go to Visits'; VIS-05 'Book another time' (primary) + tertiary 'Back to visits'.
- **Actual:** Board: bottom bar, no top bar; VIS-05 shows a header title.
- **Re-checked 19 Oct:** fresha-return.tsx:105-109,123-127,150-158 and cancelled.tsx:33-42 pass buttons as AsyncStatus actions (components/Status.tsx:110 renders them inline); on BKG-09 notyet 'Check again' sits above the SupportContext. cancelled.tsx:17 sets a header title duplicating the status title. Fix: move buttons to Screen footer; headerShown false on VIS-05.
- **Code:** `book/fresha-return.tsx:104-158 · visits/[id]/cancelled.tsx:17, 32-42`
- **Fix:** 1. apps/mobile/src/app/book/fresha-return.tsx:104-158: wrap each state in `<Screen topInset={false} footer={<Button …/>}>` and stop passing the buttons as AsyncStatus `actions`; for notyet put SupportContext in the scroll body below AsyncStatus and 'Check again' in the footer; keep the header Close for notyet (deviation already explained there) or move it into the footer as a tertiary 'Close' if the header is hidden. 2. Set `<Stack.Screen options={{ headerShown: false }} />` for confirmed/notvisible/checking. 3. apps/mobile/src/app/visits/[id]/cancelled.tsx:17: `<Stack.Screen options={{ headerShown: false }} />`; :32-42 use `<Screen footer={<><Button size='lg' fullWidth …>{t('cancelled.again')}</Button><Button variant='tertiary' fullWidth …>{t('cancelled.back')}</Button></>}>` with AsyncStatus in the body.
- **Done when:** booking.test.tsx: BKG-09 notyet renders 'Check again' after the SupportContext in the tree and inside the Screen footer (testID 'screen-footer'); VIS-05 Stack options headerShown false. Visual vs renders/light/BKG-09__state=notyet.webp and VIS-05.webp.

### NG-BV-other

**Smaller drifts** · Low · Round 2 (still open)

- [x] **Status:** fixed — (a) legend screen-reader only, Sample prices badge with the browse link in state one; (b) AreaPicker '(maximum)' only at max; (c) '1 step' / no row for 0; (d) VIS-06 prohibit + ink body; (e) pass title service only; (f) SUP-04 title-md + muted caption; (g) done in phase 1 (D-N13-01) (booking/components/discovery tests). BKG-01 rows keep the duration label only (owner D-QA-28, Q-3b-3; deviations row).
- **Screens:** BKG-01, BKG-10, VIS-02/06, SUP-04
- **Design:** canvas/BKG-01.dc.html (state=one/several), BKG-10.dc.html (set=men), VIS-02.dc.html, VIS-06.dc.html, VIS-07.dc.html, SUP-04.dc.html
- **Expected:** Sub-points: (a) BKG-01: the legend 'Treatments for this visit' is screen-reader only (fieldset legend .nb-sr); the 'Sample prices' badge sits BELOW the list next to the label link 'Browse all treatments' (state one); row subtitles '{detail} · 60 min', per-area 'Choose areas next', consultation '30 min · credited to your treatment'; the caption 'Pick one or more. We’ll fit them into one visit.' and the browse link/badge only in state one (empty basket); (b) AreaPicker total reads '{n} of {max} areas (maximum)' only when n >= max (DS `t>=n`), so men 3/3 of max 4 reads '3 of 4 areas'; (c) VIS-02 care row 'Preparation and aftercare' / '2 steps before your visit' pluralised ('1 step', no row for 0); (d) VIS-06 'If you miss the visit' icon prohibit, and the late body in default ink; (e) VIS-02/VIS-07 pass title is the service only ('12D HIFU'), not 'service · detail'; (f) SUP-04 heading title-md 'Ask us about a treatment' and intro as caption muted 'A specialist replies within 1 business day. This isn’t for urgent medical questions.'; (g) sample visit NB-20533 time must not depend on tz data (D-QA-13).
- **Actual:** BKG-01 legend/badge/subtitle; AreaPicker "(maximum)" too early; "1 steps"/"0 steps"; VIS-06 icon and body tone; VIS-02 title adds detail; SUP-04 heading/intro styles; sample visit time depends on tz data (fixture).
- **Re-checked 19 Oct:** SUP-04 part re-confirmed: apps/mobile/src/app/support/ask/index.tsx:87-92 heading titleLg (board title-md) and intro body (board caption muted). All BKG/VIS parts confirmed: BKG-01 visible 'Treatments for this visit' label + Sample prices badge above the list (service.tsx:107-112; board: sr-only legend, badge below with browse link); AreaPicker '(maximum)' when selected >= min(max, areas.length) (components/Booking.tsx:202,259) vs DS bundle `t>=n` → men set 3/3 reads '3 of 4 areas (maximum)'; 'visit.careSub' '{count} steps' unpluralised (en.ts:981, visits/[id]/index.tsx:129, careBeforeCount can be 0/1 booking/visits.ts:90); VIS-06 'If you miss the visit' icon warning-circle vs board prohibit (late-change.tsx:98) and late.body tone inkMuted vs default ink (:92); VIS-02/07 pass title `${serviceName} · ${detail}` (visits/[id]/index.tsx:95). Extra not in the round-2 note: BKG-01 caption/basket/browse link shown in every state is logged separately as N-BKG-6.
- **Code:** `see reviewer notes`
- **Fix:** 1. (a) apps/mobile/src/app/book/service.tsx:107-112: replace the visible legend Text with `accessibilityLabel` on the group only (already set) and remove the Text; move the Sample prices Badge below the list in a row with a 'Browse all treatments' link (TextLink, router.push('/treatments')) and render that row + the caption t('bkg.pickHint') only when the basket is empty; Picker row subtitle: `[item.detail, s.durationMin ? `${s.durationMin} min` : s.durationLabel].filter(Boolean).join(' · ')`. 2. (b) apps/mobile/src/components/Booking.tsx:202: `const atMax = selected.length >= max;` (keep the note logic for 'all'); :259 unchanged. 3. (c) en.ts:981: add 'visit.careSub.one': '1 step before your visit' and keep '{count} steps before your visit' as other; use a `tPlural` helper (i18n/index.ts: `tPlural(base, count, params)` choosing `${base}.one` via Intl.PluralRules('en-CA')); visits/[id]/index.tsx:129 hide the row when careBeforeCount(...) === 0. 4. (d) apps/mobile/src/app/visits/[id]/late-change.tsx:98 icon 'prohibit'; :92 late.body Text without tone (default ink). 5. (e) visits/[id]/index.tsx:95 `service={visit.serviceName}` (the detail already appears elsewhere; if needed show it in the meta line). 6. (f) app/support/ask/index.tsx:87-92: heading `variant='titleMd'`, intro `variant='caption' tone='inkMuted'`. 7. (g) apps/api/src/integrations.ts:182 NB-20533 startsAt '2026-11-13T11:00:00-07:00' (BC permanent UTC-7, D-QA-13); check any mobile fixture copying it.
- **Done when:** Tests: booking.test 'BKG-01 empty basket shows caption and Sample prices below the list; with items it does not'; components.test 'AreaPicker 3 of 4 is not maximum'; visits test 'one care step reads 1 step before your visit'; late-change test icon prohibit; support test SUP-04 heading style titleMd. Visual vs renders/light BKG-01 (one/several), BKG-10 (men), VIS-02, VIS-06, SUP-04.

### NG-FE-10

**"Use a different number" leaves two phone screens** · Low · Round 2 (still open)

- [x] **Status:** fixed — 'Use a different number' goes back (router.back) to the same AUT-01, number kept (auth-flow.test NG-FE-10).
- **Screens:** AUT-02
- **Design:** canvas/AUT-02.dc.html, canvas/AUT-01.dc.html
- **Expected:** AUT-02 'Use a different number' returns to the one AUT-01 phone screen (with the number still typed); the modal stack never holds two phone screens, so Close dismisses in one tap.
- **Actual:** router.replace pushes a second AUT-01; Close needs two taps.
- **Re-checked 19 Oct:** app/auth/code.tsx:103 router.replace('/auth/phone') -> [phone, phone]; phone.tsx:45 Close then router.back()s to the first AUT-01 and the typed number is lost. Use router.back() when canGoBack().
- **Code:** `app/auth/code.tsx:103`
- **Fix:** 1. apps/mobile/src/app/auth/code.tsx:103: `onPress={() => (router.canGoBack() ? router.back() : router.replace('/auth/phone'))}`. 2. Check apps/mobile/src/app/auth/phone.tsx keeps its `phone` state (it is still mounted when we go back) and that SessionExpired (code.tsx:~121) keeps router.replace (it is entered without a phone screen below).
- **Done when:** auth-flow.test.tsx: 'Use a different number goes back to the same phone screen' - start at phone, type number, continue to code, press 'Use a different number' -> phone field still shows the number, and pressing Close once leaves /auth (router.back called once, no second phone screen in history).

### NG-FE-11

**Each onboarding step may navigate twice** · Low · Round 2 (still open)

- [x] **Status:** fixed — `continueSignUp()`: after a step the caller navigates only for 'done' or when /v1/me could not be read; OnboardingGate owns step-to-step replaces (auth-flow.test NG-FE-11).
- **Screens:** AUT-03/04
- **Design:** canvas/AUT-03.dc.html, canvas/AUT-04.dc.html
- **Expected:** AUT-03 -> AUT-04 -> AUT-05..07: each step transition happens exactly once (one replace per step).
- **Actual:** OnboardingGate replaces on me.next change and goToNext replaces again.
- **Re-checked 19 Oct:** auth/OnboardingGate.tsx:73-79 replaces when me.next changes (refreshMe in consents.tsx:32 / profile.tsx:140 updates me first) and goToNext (auth/flow.ts:37) replaces again right after.
- **Code:** `auth/OnboardingGate.tsx:15-20 · auth/flow.ts:37`
- **Fix:** 1. Make OnboardingGate (apps/mobile/src/auth/OnboardingGate.tsx:15-20) the single owner of step-to-step navigation: it already replaces when me.next changes. 2. apps/mobile/src/auth/flow.ts:37 goToNext: keep the 'done' branch; for a non-done step do nothing when called after refreshMe (the gate navigates). Simplest: change callers - app/auth/consents.tsx:32 and app/auth/profile.tsx:140 stop calling goToNext(next) after `await refreshMe()` unless next === 'done'; app/auth/code.tsx (after completeSignIn) likewise. 3. If a caller cannot rely on the gate (me not refreshed), keep goToNext but guard: `if (STEP_HREF[next] === lastPushed) return;` in flow.ts with `lastPushed` reset on navigation.
- **Done when:** auth-flow.test.tsx: spy on router.replace; complete consents -> router.replace called exactly once with '/auth/profile'; complete profile -> once with '/auth/match'.

### NG-FE-14

**Opening the code screen without a challenge says "Too many code attempts"** · Low · Round 2 (still open)

- [x] **Status:** fixed — no challengeId → Redirect to /auth/phone; only `limited` shows AUT-08 (auth-flow.test NG-FE-14).
- **Screens:** AUT-02
- **Design:** canvas/AUT-02.dc.html, canvas/AUT-08.dc.html (state=limited)
- **Expected:** AUT-02 opened without a challenge (bad deep link / lost params) is not the 'Too many code attempts' AUT-08 limited state; it goes back to AUT-01 to request a code.
- **Actual:** Missing challengeId is treated as the limited state.
- **Re-checked 19 Oct:** app/auth/code.tsx:22 `if (limited || !params.challengeId) return <Limited />`.
- **Code:** `app/auth/code.tsx:22`
- **Fix:** 1. apps/mobile/src/app/auth/code.tsx:22: split the condition: `if (limited) return <Limited />; if (!params.challengeId) return <Redirect href='/auth/phone' />;` (import Redirect from expo-router).
- **Done when:** auth-flow.test.tsx: 'code screen without a challenge goes to the phone screen' - render route '/auth/code' with no params -> phone screen title shown, 'Too many code attempts' not shown.

### NG-FE-15

**Server errors show as "No connection"** · Low · Round 2 (still open)

- [x] **Status:** fixed — startCode maps only `network` to 'network', else 'failed'; AUT-01/02 show 'Something went wrong' for server errors (auth-flow.test NG-FE-15).
- **Screens:** AUT-01/02
- **Design:** canvas/AUT-01.dc.html (state=network), canvas/AUT-02.dc.html
- **Expected:** Truth-first errors: only a real connection failure shows 'No connection' / 'We couldn’t reach Nano Beauty. Check your connection and try again; no code was sent.'; a server error (5xx/unknown code) shows the generic Banner 'Something went wrong' / 'Please try again.'.
- **Actual:** Any other ApiError maps to the network banner (truth-first).
- **Re-checked 19 Oct:** app/auth/code.tsx:69 any other ApiError -> setNetwork(true) ('No connection'); auth/flow.ts:56 maps every non-validation/non-429 ApiError to kind 'network', so AUT-01 shows 'no code was sent… check your connection' for a 5xx.
- **Code:** `app/auth/code.tsx:69 · auth/flow.ts:56`
- **Fix:** 1. apps/mobile/src/auth/flow.ts:56: `return { ok: false, kind: error.code === 'network' ? 'network' : 'failed' }` and add 'failed' to StartResult kind. 2. app/auth/phone.tsx: handle 'failed' with `<Banner tone='danger' title={t('error.title')}>{t('error.body')}</Banner>`. 3. app/auth/code.tsx:69: `else if (e.code === 'network') setNetwork(true); else setFailed(true);` with a `failed` state rendering the same danger Banner; also in resend(): map 'failed'.
- **Done when:** auth-flow.test.tsx: mock /v1/auth/otp/start -> 500 internal -> 'Something went wrong' shown, 'No connection' not shown; network throw -> 'No connection'. Same for /otp/verify on AUT-02.

### NG-FE-16

**Dark status-bar icons on the plum splash in light mode** · Low · Round 2 (still open)

- [x] **Status:** fixed — the entry route draws its own StatusBar (light on the plum splash, themed on ENT-04); the root bar is omitted on '/' (router.test NG-FE-16).
- **Screens:** ENT-01
- **Design:** canvas/ENT-01.dc.html
- **Expected:** ENT-01 splash is plum (surface-brand) with the light logo; status-bar icons are light in both themes while the splash shows.
- **Actual:** Root StatusBar follows the theme over the plum entry screen.
- **Re-checked 19 Oct:** app/_layout.tsx:107 StatusBar follows scheme (dark icons in light theme); app/index.tsx Splash (plum surfaceBrand) sets no StatusBar style='light'.
- **Code:** `app/_layout.tsx:107 · app/index.tsx:62`
- **Fix:** 1. apps/mobile/src/app/index.tsx Splash (~:62): render `<StatusBar style='light' />` (expo-status-bar) inside the Splash View. The root StatusBar in app/_layout.tsx:107 keeps following the theme for the other screens (the last mounted StatusBar wins while the splash is up). 2. Do the same for any other surfaceBrand full screen (NotificationPrimer if plum - check ENT-04 board).
- **Done when:** router.test.tsx: render '/' while auth is loading -> a StatusBar with style 'light' is rendered (mock expo-status-bar and assert props). Device: light theme splash shows white status icons.

### NG-FE-17

**Retry after a failed decision reloads the match** · Low · Round 2 (still open)

- [x] **Status:** fixed — the failed decision is kept; Try again re-sends it, load errors still reload (auth-flow.test NG-FE-17).
- **Screens:** AUT-05..07
- **Design:** canvas/AUT-05.dc.html, canvas/AUT-06.dc.html, canvas/AUT-07.dc.html
- **Expected:** AUT-05..07 decision failure: the error Banner's 'Try again' re-sends the same decision (Looks right / Not me / etc.), it does not reload the match.
- **Actual:** Instead of retrying the decision.
- **Re-checked 19 Oct:** app/auth/match.tsx:73-74 decision failure sets `failed`; the Banner retry (match.tsx:77) calls load() (re-fetches the match) instead of re-sending the decision.
- **Code:** `app/auth/match.tsx:66, 77`
- **Fix:** 1. apps/mobile/src/app/auth/match.tsx: store the failing decision - `const [failedDecision, setFailedDecision] = useState<'primary'|'secondary'|null>(null)`; in decide() catch: `setFailedDecision(which)` (keep `failed` for load errors only). 2. Banner action (:77): `onPress={() => failedDecision ? (setFailedDecision(null), decide(failedDecision)) : (setFailed(false), load())}`. 3. Keep the AccountMatch visible (result is still set) while the decision error shows.
- **Done when:** auth-flow.test.tsx: 'decision retry re-sends the decision' - first POST /v1/me/legacy-match/decision -> 500, press 'Try again' -> second POST with the same body, GET /v1/me/legacy-match not called again.

### NG-FE-6

**iOS back labels likely "(tabs)" or "Back"** · Low · Round 2 (still open)

- [x] **Status:** fixed — by N-TRT-1 in phase 3a (D-N13-21): (tabs) title = focused tab, TRT-05/07 'Treatments', OFR-01/04 'Home', OFR-03 'Offer', TRT-06 the treatment (headerOptions.test tabsBackTitle). iOS simulator screenshot remains part of the QA gate.
- **Screens:** TRT, OFR
- **Design:** canvas/TRT-05.dc.html (back-label Treatments), canvas/OFR-01.dc.html (back-label Home), canvas/OFR-03.dc.html (back-label Offer), canvas/OFR-04.dc.html
- **Expected:** iOS back labels follow the boards: TRT-05/TRT-07 'Treatments', TRT-06 'Treatments' (or the treatment), OFR-01/OFR-04 'Home', OFR-03 'Offer', never '(tabs)' or a blank/'Back' label.
- **Actual:** Detail screens set title '' and no headerBackTitle; boards show Treatments / Home / Offer. Check on iOS.
- **Re-checked 19 Oct:** Spot-checked by lead auditor: code unchanged at abdfedb, still open.
- **Code:** `app/_layout.tsx:92 · treatments/[id].tsx:40 · offers/[id]/index.tsx:24`
- **Fix:** 1. apps/mobile/src/app/_layout.tsx:89-107: give the `(tabs)` screen a title used only for back labels: `options={{ headerShown: false, title: t('nav.home') }}` is wrong for other tabs, so instead add a helper apps/mobile/src/navigation/backTitle.ts `useBackTitle()` that reads `useNavigationState` (previous route; if it is '(tabs)', read its nested state's active tab name -> t('tab.home'|'tab.treatments'|'tab.visits'|'tab.wallet'), 'treatments/list' -> 'Treatments', 'offers/[id]/index' -> 'Offer'). 2. Use it in app/treatments/[id].tsx:40, app/offers/[id]/index.tsx:24, app/professionals/[id].tsx and app/promo.tsx: `<Stack.Screen options={{ title: '', headerBackTitle: useBackTitle() }} />`. 3. Run on an iOS simulator and check each detail screen.
- **Done when:** Unit test backTitle.test.ts: previous route '(tabs)' with active 'treatments' -> 'Treatments'; '(tabs)' active 'home' -> 'Home'; 'offers/[id]/index' -> 'Offer'. iOS simulator screenshot of TRT-05 shows '< Treatments'.

### NG-FE-7

**Treatment list has no tab bar** · Low · Round 2 (still open)

- [x] **Status:** fixed — (tabs)/treatments is a Stack folder (index + list, initialRouteName index); /treatments/list keeps the TabBar, TRT-05 stays a root screen (router.test NG-FE-7).
- **Screens:** TRT-02
- **Design:** canvas/TRT-02.dc.html (TabBar value=treatments)
- **Expected:** TRT-02 treatment list shows the TabBar (value 'treatments') under the list.
- **Actual:** /treatments/list is a root stack screen; the board shows the TabBar.
- **Re-checked 19 Oct:** apps/mobile/src/app/_layout.tsx:89-107 — /treatments/list is a root-stack screen; no tab bar (board TRT-02 shows TabBar value treatments). Same issue found independently; not duplicated.
- **Code:** `app/_layout.tsx:92`
- **Fix:** 1. Move the route into the tab: convert apps/mobile/src/app/(tabs)/treatments.tsx into a folder `(tabs)/treatments/` with `_layout.tsx` (a Stack using the shared stackHeader options from NG-DS-2, index header hidden), `index.tsx` (current treatments.tsx content) and `list.tsx` (move app/treatments/list.tsx here). URLs '/treatments' and '/treatments/list' stay the same. 2. Remove the `treatments/list` root screen config from app/_layout.tsx (around :92) if listed, and delete app/treatments/list.tsx. 3. Make sure app/treatments/[id].tsx (root stack, no tab bar - TRT-05 board has no TabBar) is still resolved for '/treatments/<id>' (expo-router picks the static 'list' first). 4. Update navigation/routes.ts if it lists '/treatments/list'.
- **Done when:** router.test.tsx: navigate to '/treatments/list?category=laser' -> the TabBar (getByRole('tab',{name:'Treatments'}) selected) is rendered; '/treatments/svc_laser' still renders TRT-05 without the tab bar.

### NG-FE-8

**Empty bordered box when a treatment has no detail rows** · Low · Round 2 (still open)

- [x] **Status:** fixed — the ListGroup renders only with at least one row (discovery.test NG-FE-8).
- **Screens:** TRT-05
- **Design:** canvas/TRT-05.dc.html (view=standard)
- **Expected:** TRT-05: the bordered ListGroup (Preparation / Is it right for me? / Who performs it) appears only when it has at least one row; no empty box.
- **Actual:** ListGroup always renders.
- **Re-checked 19 Oct:** apps/mobile/src/app/treatments/[id].tsx:156-187 — <ListGroup> renders even when care, suitabilityArticle and performers are all empty.
- **Code:** `app/treatments/[id].tsx:156-187`
- **Fix:** 1. apps/mobile/src/app/treatments/[id].tsx:156-187: compute `const hasRows = service.care.length > 0 || !!service.suitabilityArticle || performers.length > 0;` and render `{hasRows ? <ListGroup>…</ListGroup> : null}`.
- **Done when:** discovery.test.tsx: 'treatment without care, suitability or performers shows no empty list box' - catalog service with care [], suitabilityArticle null, performers [] -> queryByText('Preparation') null and no ListGroup container (testID 'list-group') rendered.

### NG-FE-other

**Smaller screen drifts** · Low · Round 2 (still open)

- [x] **Status:** fixed — (a) AUT-08 headerless; (b) AUT-07 centred; (c) OFR-03 CTA below the banner; (d) OFR-01 caption time line, badge right, hero ratio by state, 'buy from 1 Oct at 9:00 am PT' (`clinicDateAtTime`); (e) an offer ending on the device refetches once for alternatives; (f) PriceTag md, hero 16/5 with FAQ, consultation caption muted, FAQ first open, one 'Who performs it' row; (g) archived Banner neutral + muted 'Similar treatments'; (h) HOM-02 offline banner after the greeting; (i) oldlink banner without dismiss (clears on blur); (j) Screen `gap` prop: Main 20, OFR-01 12, OFR-03 20; (k) ENT-02 deviations row corrected (discovery/router/format tests).
- **Screens:** AUT-07/08, OFR-01/03/04, TRT-05/07, HOM-02, Main
- **Design:** canvas/AUT-07.dc.html, AUT-08.dc.html (state=expired/limited), OFR-01.dc.html (state=live/upcoming/paused/returning), OFR-03.dc.html (state=valid/invalid), OFR-04.dc.html, TRT-05.dc.html (view=faq/perarea, price=consultation), TRT-07.dc.html (state=archived), HOM-02.dc.html (state=offline), Main.dc.html (state=oldlink)
- **Expected:** Sub-points: (a) AUT-08 has no top bar - full screen centred EmptyState; (b) AUT-07 (AccountMatch state notfound) is vertically centred (board container justify-content:center); (c) OFR-03 valid: Banner success 'GLOW25 applied' / '15% off … You'll see the discount before you pay.' and BELOW it a separate full-width primary Button 'Choose a package' (not inside the banner); invalid states: 'Apply code' button then caption link 'See current offers'; (d) OFR-01: time line is a caption with clock 16 ('Ends 31 Oct, 11:59 pm PT' / 'Starts 1 Oct, 9:00 am PT'); Sample badge on its own after the overline; hero ratio by state live 16/9, upcoming 16/4.4, paused 16/6, returning 16/7; upcoming banner 'You can see what’s included now and buy from 1 Oct at 9:00 am PT.'; (e) OFR-04: when an offer expires while open on the device, still show the 'Current offer' OfferCard; (f) TRT-05: PriceTag default size (md, headline), hero ratio 16/5 in FAQ view and 16/10 otherwise, per-area ListRow 'Choose your areas' / 'From $50 per area · see a running total' with chevron, consultation caption muted with Sample badge 'Consultation $20, credited to your treatment', FAQ first item open, one 'Who performs it' row with names joined ('Naz, Maria'); (g) TRT-07 archived: Banner tone neutral 'No longer offered'; 'Similar treatments' is a muted body paragraph above a header-less ListGroup; (h) HOM-02 offline: greeting first, then the offline Banner, then the compact pass (guest Main keeps its own banner position); (i) Main oldlink Banner 'Link not found' / 'That link is old or no longer available, so we brought you Home.' has no dismiss X; (j) screen content gaps per board: Main 20, HOM-02 16, OFR-01 14 (use 12), OFR-03 20, OFR-04/TRT-05/TRT-07 16; (k) docs/deviations.md:9 ENT-02 row says Android falls back to market://details but GateScreens.tsx:42 uses https://play.google.com/store/apps/details?id=….
- **Actual:** AUT-08 shows a native header; AUT-07 not centred; OFR-03 CTA inside the banner; OFR-01 caption/badge/hero ratios/upcoming copy; OFR-04 no current-offer card when expiring on device; TRT-05 PriceTag size, hero ratio, areas row, consultation tone, FAQ open, repeated performer rows; TRT-07 archived banner tone and similar header; HOM-02 offline banner order; Main oldlink dismiss X; screen gaps; deviations.md ENT-02 market:// row outdated.
- **Re-checked 19 Oct:** For this group: AUT-07 not centred (app/auth/match.tsx:109 no justifyContent; add center for state notfound); HOM-02 offline banner order (home.tsx:64-68 renders it above the greeting at :75-82, board puts it between greeting and pass; keep guest position); AUT-08 native header (CenteredState in code.tsx sets Stack.Screen title '' but header stays shown — set headerShown:false); Main oldlink Banner has onDismiss X (home.tsx:70) not on the board; deviations.md ENT-02 row says market:// but GateScreens.tsx:42 uses https://play.google.com/store/apps/details?id=… Re-confirmed the parts in this group: OFR-03 CTA inside Banner (app/promo.tsx:98-112); OFR-01 time line uses body not caption (offers/[id]/index.tsx:79-84) and upcoming copy 'buy from 1 Oct, 9:00 am PT' vs board '1 Oct at 9:00 am PT' (index.tsx:87, en.ts:743); TRT-05 hero 16/9 when FAQ exists (treatments/[id].tsx:102), consultation caption not muted (:134), repeated 'Who performs it' rows (:169-178); TRT-07 archived Banner tone info vs board neutral (:246-249) and 'Similar treatments' as ListGroup header vs muted body text (:251-262).
- **Code:** `see reviewer notes`
- **Fix:** 1. (a) app/auth/code.tsx CenteredState (~:142): `<Stack.Screen options={{ headerShown: false }} />` instead of title ''. 2. (b) app/auth/match.tsx:109 styles.body: add `justifyContent: result?.state === 'notfound' ? 'center' : 'flex-start'` (style array). 3. (c) app/promo.tsx:98-112: remove `action` from the success Banner and render `{cta ? <Button fullWidth onPress=…>{cta.label}</Button> : null}` after it; keep the invalid branch; 'See current offers' becomes TextLink (NG-FE-18). 4. (d) app/offers/[id]/index.tsx:79-84: `<Icon name='clock' size={16} tone='inkMuted'/><Text variant='caption' tone='inkMuted'>`; :67 PhotoFrame ratio `{ live:'16 / 9', upcoming:'16 / 4.4', paused:'16 / 6' }[state]` and '16 / 7' when offer.audience==='returning'; en.ts:743 'offer.upcoming.body' -> 'You can see what’s included now and buy from {when}.' with when = `${clinicDate(startsAt)} at ${clinicTime(startsAt)} ${timeZoneLabel(zone)}` (add helper clinicDateAtTime in i18n/format.ts). 5. (e) offers/[id]/index.tsx OfferScreen: when effectiveState flips to 'expired' but `data.alternatives` is empty and the server still said live, call `query.refetch()` once (useEffect on state) so the server returns alternatives; fallback: pick the first non-expired offer from useHome(). 6. (f) app/treatments/[id].tsx:113 `<PriceTag {...service.price} />` (drop size='lg'); :102 ratio `service.faq.length ? '16 / 5' : '16 / 10'`; per-area row (:140-147) add `chevron`; :134 `<Text variant='caption' tone='inkMuted'>`; pass `initiallyOpen={0}` to FAQBlock (needs NG-DS-other k); :169-186 render one ListRow 'Who performs it' with `performers.map(p=>p.name).join(', ')`, onPress -> first profile (or a picker sheet when several have profiles). 7. (g) treatments/[id].tsx:246-249 archived Banner tone='neutral'; :251-262 replace `ListGroup header` with `<Text variant='body' tone='inkMuted'>{t('trt.similar')}</Text><ListGroup>`. 8. (h) app/(tabs)/home.tsx:64-68: move the signed-in offline Banner below the greeting (:75-82) and above NextVisit; guest branch keeps it before the hero. 9. (i) home.tsx:70 remove `onDismiss` from the oldlink Banner (clear the notice param on blur instead). 10. (j) components/Chrome.tsx Screen: add `gap?: number` prop (default space['4']) and pass gap 20 on Main/home guest, 12 on offers/[id], 20 on promo. 11. (k) docs/deviations.md:9: change 'market://details?id=<package>' to 'https://play.google.com/store/apps/details?id=<package>'.
- **Done when:** Per sub-point: auth-flow.test 'AUT-08 has no header' (Stack options headerShown false); discovery.test 'OFR-03 valid shows Choose a package outside the banner'; offer test 'upcoming banner says 1 Oct at 9:00 am PT'; TRT-05 test 'one Who performs it row lists Naz, Maria'; home test 'oldlink banner has no Dismiss button'. Visual compare with renders/light AUT-07, AUT-08 (expired, limited), OFR-01 (all 4 states), OFR-03 (valid), OFR-04, TRT-05 (faq, perarea, consultation), TRT-07 (archived), HOM-02 (offline), Main (oldlink).

### NG-WP-10

**History icons not per item type** · Low · Round 2 (still open)

- [x] **Status:** fixed — `itemKind` on history items (contract + API: orders gift → gift_card / package, ledger → instrument kind, refunds null); WAL-06 `historyIcon()` gift/package/arrow-clockwise/receipt (wallet.test API + mobile NG-WP-10).
- **Screens:** WAL-06
- **Design:** canvas/WAL-06.dc.html
- **Expected:** WAL-06 history icons per item type: gift card purchase/use -> 'gift', package -> 'package', deposit/other payment -> 'receipt', refund -> 'arrow-clockwise'.
- **Actual:** All purchases use receipt; board uses gift/package.
- **Re-checked 19 Oct:** apps/mobile/src/app/wallet/history.tsx:64 ICON by entry type (receipt/arrow-clockwise/wallet); board uses gift/package per item.
- **Code:** `app/wallet/history.tsx:64`
- **Fix:** 1. packages/contracts/src/wallet.ts:170 historyItemSchema: add `itemKind: z.enum(['gift_card','package','credit','deposit','other']).nullable()`. 2. apps/api/src/wallet/routes.ts:792-… set itemKind: orders -> o.kind ('gift' -> 'gift_card', 'package'); refunds -> null; moves -> the instrument kind (join w.kind). 3. apps/mobile/src/app/wallet/history.tsx:32/64: `icon = historyKind(h) === 'refund' ? 'arrow-clockwise' : h.itemKind === 'gift_card' ? 'gift' : h.itemKind === 'package' ? 'package' : 'receipt'`.
- **Done when:** wallet.test.tsx WAL-06: a gift purchase row has icon 'gift', a package row 'package', a refund 'arrow-clockwise' (assert Icon name prop). API test: history item for a gift order has itemKind 'gift_card'.

### NG-WP-11

**Gift send-time formats inconsistent, no weekday, app vs notifications differ** · Low · Round 2 (still open)

- [x] **Status:** fixed — clinicTime always shows minutes; `clinicDayTime()` "Wed 24 Dec, 9:00 am PT" on WAL-04, WAL-01, WAL-09, WAL-10, and the NTF-08 gift-scheduled notification now uses the same style via `formatWhenZoned` (owner D-QA-29, Q-3b-4; format.test, wallet.test, notifications.test).
- **Screens:** WAL-01, WAL-04, WAL-09
- **Design:** canvas/WAL-04.dc.html (role=sent: 'Wed 24 Dec, 9:00 am PT'), canvas/WAL-01.dc.html, canvas/WAL-09.dc.html
- **Expected:** One house style for send times everywhere (app and notifications): 'Wed 24 Dec, 9:00 am PT' - weekday, day, month, minutes always shown, zone label; boards also show '11:00 am' (VIS-01), '9:00 am PT' (OFR-01).
- **Actual:** "Sends 18 Oct 2026, 10 am" vs "18 Oct, 10 am PT" vs server "10:00 am"; board "Wed 24 Dec, 9:00 am PT".
- **Re-checked 19 Oct:** gift-cards/[id].tsx:132 clinicDateTime (no weekday, '9 am'); InstrumentView.tsx:73 'Sends {clinicDateLong}, {time}' with year; i18n/format.ts:14-18 drops ':00'. Board 'Wed 24 Dec, 9:00 am PT'.
- **Code:** `payments/InstrumentView.tsx:211 · gift-cards/[id].tsx:132 · i18n/format.ts:18`
- **Fix:** 1. apps/mobile/src/i18n/format.ts:14-18 clinicTime: always `${hour}:${minute} ${period}` (drop the ':00' stripping); update format.test.ts and any test expecting '9 am'/'11 pm'. 2. Add `clinicDayTime(iso, zone)` = `${clinicDay(iso, zone)}, ${clinicTime(iso, zone)} ${timeZoneLabel(zone)}` ('Wed 24 Dec, 9:00 am PT'). 3. Use it in app/wallet/gift-cards/[id].tsx:132 (Sends/Sent/Claimed rows), payments/InstrumentView.tsx:73 ('Sends {when}' - change en key 'wal.giftScheduled' to 'Sends {date}' with the new helper, no year unless outside the current year - clinicDay already adds the year), app/wallet/gift/review.tsx (Sends row) and the WAL-09 send-time picker summary. 4. API templates.ts formatWhen already gives 'Thu 24 Dec, 9:00 am' - append ' PT' via a timeZoneLabel map so the gift_scheduled notice matches.
- **Done when:** format.test.ts: clinicTime('2026-07-24T16:00:00Z','America/Vancouver') === '9:00 am'; clinicDayTime(...) === 'Fri 24 Jul, 9:00 am PT' (use a summer date per D-QA-13). wallet.test.tsx WAL-04 sent: Sends row 'Wed 24 Dec, 9:00 am PT' style text.

### NG-WP-14

**Wallet load error shows a skeleton forever** · Low · Round 2 (still open)

- [x] **Status:** fixed — wallet error → danger Banner with Try again; heading title-lg; sent body names the item ('your gift card'…) and the reply time (D-N13-22 when unset); nb-provider OptionRow rows (wallet.test NG-WP-14).
- **Screens:** WAL-12
- **Design:** canvas/WAL-12.dc.html (state=form, state=sent)
- **Expected:** WAL-12 'Balance help': heading title-lg 'Which balance looks wrong?'; if the Wallet can't load, show the standard error Banner with Retry (not a skeleton forever); sent state AsyncStatus 'Sent to the clinic' / 'We’re checking your gift card against our records and will text you within 1 business day.' naming the chosen item ('your gift card', 'your package', 'your clinic credit').
- **Actual:** No retry banner; heading style and sent body differ.
- **Re-checked 19 Oct:** apps/mobile/src/app/wallet/help.tsx:72-78 skeleton also on wallet.isError (no retry); heading is variant 'label' (help.tsx:88) not title-lg; sent body generic 'your balance' (en.ts:374) vs board 'your gift card'.
- **Code:** `app/wallet/help.tsx:72-88`
- **Fix:** 1. apps/mobile/src/app/wallet/help.tsx:72-78: `if (wallet.isError) return <Screen topInset={false}><Banner tone='danger' title={t('error.title')} action={<Button variant='secondary' size='sm' onPress={() => wallet.refetch()}>{t('error.retry')}</Button>}>{t('error.body')}</Banner></Screen>;` before the skeleton branch. 2. :88 `<Text variant='titleLg' accessibilityRole='header'>{t('help.which')}</Text>` and set en 'help.which' to 'Which balance looks wrong?'. 3. en.ts:374 'help.sentBody' -> 'We’re checking {item} against our records and will text you within {time}.' with item = 'your gift card' / 'your package' / 'your clinic credit' by the chosen instrument kind, time = supportReplyTime ?? '1 business day' fallback copy without time. 4. Footer caption under the field: 'We check against the clinic’s records within 1 business day. Your balance won’t change while we look.'
- **Done when:** wallet.test.tsx: wallet query error -> 'Something went wrong' + 'Try again' on WAL-12; sent for a gift card -> body contains 'your gift card'.

### NG-WP-8

**Review repeats "To"** · Low · Round 2 (still open)

- [x] **Status:** fixed — WAL-10 key/value summary card ('Sara · (604) 555-0157' once, new key 'gift.recipientLine', which also ends the NG-ST-2 key collision), hairline, Total headline + amount (wallet.test NG-WP-8).
- **Screens:** WAL-10
- **Design:** canvas/WAL-10.dc.html
- **Expected:** WAL-10 review is a key/value summary: rows 'To' -> 'Sara · (604) 555-0157', 'Message' -> '“Happy birthday! Treat yourself.”', 'Sends' -> 'Now, by text', 'Expiry' -> 'None', then a divider and 'Total' (headline) -> '$100' (amount style). No repeated 'To'.
- **Actual:** Row title "To" plus subtitle "To Sara · …"; summary rows use title/subtitle instead of label/value.
- **Re-checked 19 Oct:** apps/mobile/src/app/wallet/gift/review.tsx:78-84 + i18n/en.ts:343 ('To {name} · {phone}' under title 'To'); Total is a plain ListRow without divider or headline/amount. Fix: key/value Card like the receipt rows, 'gift.recipient' = '{name} · {phone}'.
- **Code:** `app/wallet/gift/review.tsx:78-84 · en.ts:343`
- **Fix:** 1. apps/mobile/src/i18n/en.ts:343 rename the customer key to 'gift.recipientLine': '{name} · {phone}' (also fixes the NG-ST-2 collision) and use it in apps/mobile/src/app/wallet/gift/review.tsx:79. 2. review.tsx:78-84: replace the ListGroup of title/subtitle rows with a key/value Card like the PAY-09 receipt rows (reuse the receipt row component in app/pay/receipt/[id].tsx if exported, else add `SummaryRow({label, value})`: body label left, body value right, wraps) for To/Message/Sends/Expiry; then a hairline divider; then `<View row><Text variant='headline'>{t('gift.total')}</Text><Text variant='amount'>{cents(amount)}</Text></View>`. 3. 'Sends' value: 'Now, by text' (t('gift.sendsNow')) or the scheduled time with weekday (see NG-WP-11).
- **Done when:** wallet.test.tsx: WAL-10 renders getByText('Sara · (604) 555-0157') exactly once and no 'To Sara'; 'Total' uses the headline style and '$100' the amount style.

### NG-WP-other

**Smaller drifts** · Low · Round 2 (still open)

- [x] **Status:** fixed — (b) shared `OptionRow` on WAL-07 (Back soon caption, price kept, disabled) and WAL-12; (c) shared `OrderSummary` (overline, display-md, caption; API gift caption 'For Sara · sent by text'), 'Or pay with' overline; (d) PAY-01 none footer Call / Ask + Try again; (e) 'Share or save PDF' + footer; (f) ACC-02 order, phone icon, error after fields, info Banner; (g) ACC-06 order + own Delete group; (h) WAL-08 back 'Wallet'; (i) ACC-05 visit pass + See preparation steps + Need to change it?, caption 'Wed 15 Oct, 2:30 pm', no title; (j) ACC-04 '2 h ago' / 'yesterday' (`messageWhen`); (k) WAL-11 footer per state, serif italic message; (l) financing notes from the board (wallet/components/account/API tests). (a) Resend icon was already paper-plane-tilt; the receipt keeps '$100.00' as the WAL-04 board shows (D-N13-12). The sender's 'Something's wrong' link stays on SUP-03 (owner D-QA-30, Q-3b-5; deviations row).
- **Screens:** WAL-04/07/08/11/12, PAY-01/02/09, ACC-02/04/05/06
- **Design:** canvas/WAL-04.dc.html, WAL-07.dc.html, WAL-08.dc.html, WAL-11.dc.html (state=valid/invalid/claimed/notfound), WAL-12.dc.html, PAY-01.dc.html (ctx=deposit/package/none), PAY-02.dc.html, PAY-09.dc.html, ACC-02.dc.html (state=view/phone/error), ACC-04.dc.html, ACC-05.dc.html, ACC-06.dc.html
- **Expected:** Sub-points: (a) WAL-04 sent: Resend button icon paper-plane-tilt; 'Something’s wrong with this gift card' caption link opens WAL-12 (balance help), receipt value '$100'; (b) WAL-07 and WAL-12 option rows are `.nb-provider` radio rows: title body-strong + caption muted, trailing price (WAL-07) then a trailing `.nb-radio` (22 dp, 2 px line-strong ring; selected 7 px primary ring), selected row border 2 px primary + surface-tint background, no leading icon; WAL-07 'Back soon' is the caption and the price stays ('$1,350'), row disabled at opacity 0.55; (c) PAY-01/PAY-02 summary: overline ('Deposit'/'Package'/'Gift card'), display-md amount ('$1,200'), caption ('SQT Bio-Microneedling · 4 sessions', 'For Sara · sent by text', '12D HIFU · Thu 16 Oct, 2:30 pm'), on the page background, not a tinted panel; 'Or pay with'/'Pay with' as overline; (d) PAY-01 none state: footer primary 'Call the clinic' (icon phone) + tertiary 'Try again' (arrow-clockwise); without a phone, primary 'Ask the clinic a question'; (e) PAY-09 secondary button 'Share or save PDF' (icon arrow-square-out) and tertiary 'Something’s wrong? Get help' in the footer; (f) ACC-02 field order First name, Last name, Mobile number (icon phone, helper 'Changing it sends a new code to the new number.'), Email (optional); error Banner 'We couldn’t save' after the fields; info Banner 'We only ask for what we need to book you. No medical details are stored in the app.'; (g) ACC-06: 'Your choices' (Consents icon list-checks, Notifications bell), 'Your data' (Request a copy of my data icon receipt, then Privacy policy), and Delete my account (trash, destructive) in its own group; (h) WAL-08 back label 'Wallet'; (i) ACC-05: caption 'Wed 15 Oct, 2:30 pm' (weekday), title-lg title, body-lg, compact AppointmentPass linking to VIS-02, secondary 'See preparation steps' (calendar-check) -> CAR-01, tertiary 'Need to change it?' -> VIS-02, header title empty; (j) ACC-04 subtitles end with relative time ('2 h ago', 'yesterday', then '2 Oct'); groups 'New' / 'Earlier'; (k) WAL-11 per state: valid footer 'Add to my Wallet', invalid footer 'Try again', claimed/notfound no footer button but SupportContext 'Help with a gift card'; message in serif italic; (l) WP-18 financing notes: Klarna '4 interest-free payments of $300' (package), Affirm 'Monthly payments, subject to approval', unavailable 'Available for purchases over $100'.
- **Actual:** WAL-04 Resend icon and help target; WAL-07/12 option rows; PAY-01/02 summary styles, method label, none-state button; PAY-09 "Share" label; ACC-02 field order and note; ACC-06 grouping; WAL-08 back title; ACC-05 no AppointmentPass or actions, no weekday; ACC-04 relative times; WAL-11 buttons per state; WP-18 financing copy.
- **Re-checked 19 Oct:** All parts touching my boards confirmed in code: WAL-04 Resend has no paper-plane-tilt icon and sender help link opens SUP-03 (gift-cards/[id].tsx:112-114,158); WAL-07/WAL-12 rows use a leading icon, no trailing .nb-radio and no surface-tint selected background, WAL-07 'Back soon' replaces the price with a Badge (buy-package.tsx:89-102; help.tsx:94-111); PAY-01/02 summary is a surfaceTint panel with 'amount' (Sora 22) + body text instead of overline/display-md/caption, and the caption content differs too ('Gift card for Sara · Sends now, by text' from routes.ts:132,230; packages lack '· 4 sessions') (method.tsx:124-130, card.tsx:81-89); 'Or pay with' uses variant label not overline (method.tsx:157); PAY-01 none-state Call is secondary inline and hidden without a phone, Try again inline, not in footer (method.tsx:116-144); PAY-09 label 'Share' vs 'Share or save PDF' (en.ts:236) and buttons inline; WAL-08 back title is 'Send a gift' (no headerBackTitle 'Wallet', value.tsx:39); WAL-11 invalid keeps 'Check code', claimed/notfound show 'Try again' footer, message not serif italic (claim.tsx:106-118,128); WP-18 financing copy unchanged: server notes 'Subject to approval by the provider' / 'Not offered for this amount' (routes.ts:612-615) vs board '4 interest-free payments of $300', 'Monthly payments, subject to approval', 'Available for purchases over $100'. ACC parts confirmed. ACC-02 (profile.tsx:137-171): order First, Last, Email, Mobile (board: Mobile before Email); also no icon='phone' on the phone field, the info note is a caption not Banner tone=info, and the error Banner sits above the fields (board: after them). ACC-06 (privacy.tsx:46-48, 91-95): Delete is in the 'Your data' group, not its own; also Privacy policy comes before 'Request a copy of my data' (board reverse), export icon is 'archive' (board receipt), and Consents icon is 'seal-check' (board list-checks). ACC-05 (inbox/[id].tsx:50-65): no AppointmentPass, no 'See preparation steps' / tertiary 'Need to change it?'; caption clinicDateTime → '15 Oct, 2:30 pm PT' (board 'Wed 15 Oct, 2:30 pm'); also header title is 'Messages' (board empty, :19). ACC-04 (inbox/index.tsx:54): clinicDate only, no relative times.
- **Code:** `see reviewer notes`
- **Fix:** 1. (a) apps/mobile/src/app/wallet/gift-cards/[id].tsx:112-114 Resend Button icon='paper-plane-tilt' (needs NG-DS-17); :158 HelpLink -> router.push('/wallet/help'); receipt value via money (D-QA-11). 2. (b) Create `OptionRow` in components/Payment.tsx (or reuse PaymentMethodRow styling): Pressable radio, border 1.5 line / selected 2 primary + surfaceTint bg, title body strong, caption muted, optional trailing `value` (body strong), trailing radio View (22x22, borderRadius full, borderWidth 2 lineStrong; selected borderWidth 7 primary); use it in app/wallet/buy-package.tsx:89-102 (caption 'Back soon' when unavailable, keep price, disabled opacity 0.55) and app/wallet/help.tsx:94-111 (drop the leading wallet/check-circle icon). 3. (c) app/pay/method.tsx:124-130 and app/pay/card.tsx:81-89: replace the tinted View with `<Text variant='overline' tone='inkMuted'>{kindLabel}</Text><Text variant='displayMd'>{money}</Text><Text variant='caption' tone='inkMuted'>{caption}</Text>`; caption from the API order.detail: change apps/api/src/wallet/routes.ts:132/230 detail to 'For Sara · sent by text' (gift) and '{name} · {n} sessions' (package); method.tsx:157 'Or pay with' as `variant='overline' tone='inkMuted'`. 4. (d) method.tsx:116-144: move Call/Try again into the Screen footer: `footer = available.length ? continueBtn : <>{digits ? <Button size='lg' icon='phone' fullWidth>{t('pay.callClinic')}</Button> : <Button size='lg' fullWidth onPress={() => router.push('/support/ask')}>{t('sup.askClinic')}</Button>}<Button variant='tertiary' icon='arrow-clockwise' fullWidth>{t('pay.tryAgain')}</Button></>`. 5. (e) en.ts:236 'Share' -> 'Share or save PDF'; app/pay/receipt/[id].tsx: move both buttons into `footer`. 6. (f) app/account/profile.tsx:137-171: reorder fields First, Last, Mobile (icon='phone', helper), Email (optional); render the error Banner after the fields; info note as `<Banner tone='info'>{t('profile.note')}</Banner>`. 7. (g) app/account/privacy.tsx:46-48, 91-95: Consents icon 'list-checks', export icon 'receipt', order 'Request a copy of my data' before 'Privacy policy', and put 'Delete my account' in a third ListGroup with no header. 8. (h) app/wallet/gift/value.tsx:39 `options={{ title: t('gift.title'), headerBackTitle: t('wal.title') }}`. 9. (i) app/account/inbox/[id].tsx:19-65: Stack title ''; caption clinicDayTime without zone ('Wed 15 Oct, 2:30 pm'); for visit items (data.visitId) render a compact AppointmentPass (fetch the visit via useVisits) wrapped to open /visits/<id>, then secondary 'See preparation steps' -> `/care/<visitId>` and tertiary 'Need to change it?' -> `/visits/<id>`; NTF-02 inbox title per NG-WP-6. 10. (j) app/account/inbox/index.tsx:54: subtitle time = relative for < 48 h ('2 h ago', 'yesterday') else clinicDate; group into 'New' (unread) and 'Earlier' (read). 11. (k) app/wallet/claim.tsx:106-118: footer only for valid ('Add to my Wallet') and invalid ('Try again'); claimed/notfound: no footer, SupportContext topic 'a gift card' with the reference; :128 message `<Text variant='accentItalic'>` (Fraunces-Italic). 12. (l) apps/api/src/wallet/routes.ts:612-615 notes: klarna available -> `4 interest-free payments of ${money(o.amount_cents/4)}`; affirm available -> 'Monthly payments, subject to approval'; unavailable -> `Available for purchases over ${money(pay.financingMinimum(m))}` (expose the threshold from the payment integration).
- **Done when:** One test per sub-point in apps/mobile/src/navigation/wallet.test.tsx / account.test.tsx: WAL-04 Resend icon paper-plane-tilt and help link -> '/wallet/help'; WAL-07 'Back soon' row still shows '$1,350' and is disabled; PAY-01 summary 'Package' overline + '$1,200' displayMd; PAY-01 none -> footer 'Call the clinic' + 'Try again'; PAY-09 'Share or save PDF'; ACC-02 label order [First name, Last name, Mobile number, Email]; ACC-06 Delete in its own group; ACC-05 shows 'See preparation steps'; WAL-11 claimed has no 'Try again'. API test: methods for a $1,200 package -> klarna note '4 interest-free payments of $300'.

## Phase 4: Staff workspace

### N-DS-3

**Approval result says "Send back" and the send-back flow skips the board's states** · Medium · Round 3 (new)

- [x] **Status:** fixed — MOT-07/STF-09: Request changes / Approve inside the card; rejecting = "Reason for changes" + Cancel + destructive Send back; after a decision the card stays, its badge changes in place ("Just now" / "Sent back") with the Published / Sent back banner; buttons lock.
- **Screens:** MOT-07, STF-09
- **Design:** canvas/MOT-07.dc.html, renders/light/MOT-07.webp
- **Expected:** MOT-07: rejecting mode shows the required reason field with "Cancel" + destructive "Send back"; after success the PublishState badge changes in place (Live "Just now" / Changes requested "Sent back") with a Banner "Published — Customers see it from its scheduled start…" or "Sent back to {name} — {name} sees your reason and the change goes back to draft. Nothing was published."; buttons lock.
- **Actual:** After a decision the whole screen is replaced by AsyncStatus whose title is t('appr.reject') = "Send back" (the verb) for a rejection, with no body; the reject confirm is a secondary button, there is no Cancel to leave rejecting mode, and "Approve and publish" stays active while the reason field is open.
- **Code:** `apps/mobile/src/app/staff/approvals/[id].tsx:53-58, 78-86, apps/mobile/src/i18n/en.ts:499-500`
- **Fix:** Add copy keys appr.sentBack.title "Sent back to {name}" / appr.sentBack.body and appr.published.body; on reject success show that (state success/info) with the reason recorded; in rejecting mode render [Cancel (secondary)] [Send back (destructive)] and hide/disable Approve; on approve success show "Published" + body. Optionally keep the ApprovalItem with PublishState switched to live/rejected instead of a bare AsyncStatus.
- **Done when:** Board state matches (send back / published): screenshot vs canvas/MOT-07.dc.html, renders/light/MOT-07.webp; logic changes covered by a test.
- **Related:** N-STF-11

### N-DS-5

**Tablet aside does not follow the TAB layout (state header, eye preview button, action card grid, column sizes)** · Medium · Round 3 (new)

- [x] **Status:** fixed — StaffScreen tablet: aside fixed 360, main flexible, gap 24, each column scrolls on its own; editors put PublishState + "Saved …" + eye in the aside's first card and Save draft | Publish as a two-column card.
- **Screens:** TAB-01, TAB-02, TAB-03, TAB-04, TAB-07
- **Design:** canvas/TAB-01.dc.html … TAB-04/07, renders/light/TAB-01.webp, TAB-01__role=Editor.webp
- **Expected:** Right column fixed 360 wide (main flexible, gap 24, padding 16/32), scrolling independently of the form; first aside card: PublishState + "Saved 2 min ago" + outline eye IconButton "Preview as a customer", then the preview; second card: 2-column grid [Save draft (secondary, full width)] [Publish | Submit (primary, full width)].
- **Actual:** Columns are flex 3:2 with main capped at 560 (≈448/298 at 834pt portrait), both inside one ScrollView; PublishState and saved time sit at the top of the form column; Save draft / Publish are auto-width buttons stacked vertically with no card; no eye icon button.
- **Code:** `apps/mobile/src/staff/StaffScreen.tsx:51-55, 78-81, apps/mobile/src/staff/EntityEditScreen.tsx:52-79, apps/mobile/src/app/staff/services/[id]/index.tsx:55-79, apps/mobile/src/staff/EditorChrome.tsx:101-124`
- **Fix:** In StaffScreen tablet branch: aside width 360 (flexShrink 0), main flex 1; put each column in its own ScrollView. In EntityEditScreen/ServiceEdit move PublishState + saved caption into an aside Card header with an outline IconButton icon="eye" label=t("svc.preview") (opens the preview route), and wrap EditorActions in a Card with a row of two flex:1 fullWidth buttons on tablet (keep phone layout as is; see NG-ST-21 for the phone footer).
- **Done when:** Board state matches (all): screenshot vs canvas/TAB-01.dc.html … TAB-04/07, renders/light/TAB-01.webp, TAB-01__role=Editor.webp; logic changes covered by a test.

### N-DS-6

**Tablet previews are text cards instead of the customer components** · Medium · Round 3 (new)

- [x] **Status:** fixed — TAB-02 OfferCard from the unsaved form, TAB-03 PackageBalance, TAB-04 ImagePicker ("Profile photo", 4/3) + "Photo consent on file" in the aside.
- **Screens:** TAB-02, TAB-03, TAB-04
- **Design:** canvas/TAB-02.dc.html, TAB-03.dc.html, TAB-04.dc.html
- **Expected:** TAB-02 aside: OfferCard (eyebrow, title, summary, ends, photo, CTA) as customers see it; TAB-03: PackageBalance (dots, "4 of 4 sessions left", Use by, Sample); TAB-04: ImagePicker (Profile photo, 4/3, alt text line) + Switch "Photo consent on file".
- **Actual:** All three pass PreviewCard (overline + title-lg + caption lines). TAB-04 photo is chosen with chips in the main column and consent is a main-column Switch. (TAB-01 summary card is a documented STF-03 deviation.)
- **Code:** `apps/mobile/src/app/staff/campaigns/[id]/index.tsx:61-69, apps/mobile/src/app/staff/packages/[id].tsx:33, apps/mobile/src/app/staff/professionals/[id].tsx:26, apps/mobile/src/staff/EntityEditScreen.tsx:87-101`
- **Fix:** Render <OfferCard offer={draftAsOffer} timeZone={tz} onOpen={noop} onTerms={noop}/> for campaigns, <PackageBalance name total=sessions used={0} expires sample/> for packages, and a PhotoFrame/ImagePicker of the selected media plus the consent Switch in the professional aside. Build from the unsaved form values.
- **Done when:** Board state matches (all): screenshot vs canvas/TAB-02.dc.html, TAB-03.dc.html, TAB-04.dc.html; logic changes covered by a test.

### N-SEL-1

**"This is live" info banners missing or untitled** · Medium · Round 3 (new)

- [x] **Status:** fixed — liveNote banners for packages / professionals / FAQ ("These answers are live"); missing banner is danger "Some details are missing" + "Fix {count} fields before you publish." with the list.
- **Screens:** STF-16, STF-22, STF-40
- **Design:** canvas/STF-16.dc.html (state=live, invalid), canvas/STF-22.dc.html (state=live), canvas/STF-40.dc.html (state=live)
- **Expected:** STF-16 live: Banner info "This package is live" / "Edits make a new draft. Owners of this package keep their terms." STF-22 live: "This profile is live" / "Edits make a new draft. The live profile stays until you publish." STF-40 live: title "These answers are live" + body "Edits make a new draft. Clients keep seeing the live answers." Also STF-16 invalid: Banner danger "Some details are missing" / "Fix 2 fields before you publish."
- **Actual:** EntityEditScreen/EditorBanners render no live banner for packages or professionals. FAQ shows the body sentence as the Banner title with no body. Invalid shows "{count} things missing" + the joined server list.
- **Code:** `apps/mobile/src/staff/EntityEditScreen.tsx:73-79, apps/mobile/src/staff/EditorChrome.tsx:56-60, apps/mobile/src/app/staff/services/[id]/faq.tsx:42`
- **Fix:** Add an optional `liveNote {title, body}` prop to EntityEditScreen shown when service.state is live/unavailable (has a published version). Use the board copy for packages and professionals, and add i18n keys for "These answers are live" (title) with faq.liveNote as the body. Use "Some details are missing" / "Fix {count} fields before you publish." as the missing-banner title/body; list the fields under it.
- **Done when:** Board state matches (live): screenshot vs canvas/STF-16.dc.html (state=live, invalid), canvas/STF-22.dc.html (state=live), canvas/STF-40.dc.html (state=live); logic changes covered by a test.

### N-SEL-12

**Rules "N unsaved changes" state missing; copy differs** · Medium · Round 3 (new)

- [x] **Status:** fixed — "{n} unsaved changes" banner from a diff of the form against live settings, each changed row says "Changed"; "Save rules"; board second-approver detail. The visit count clause is dropped (the API can't count visits by rule), as the brief allows.
- **Screens:** STF-32
- **Design:** canvas/STF-32.dc.html (state=changed)
- **Expected:** When edited: Banner info "2 unsaved changes" / "Changes apply to new bookings only. The 14 visits already booked keep the rules they were booked under." and changed rows marked; Button "Save rules"; Second approver detail "Price, policy and offer terms need a second person before they go live".
- **Actual:** No changed-state banner or row markers (only a static summary note in the aside); Button "Save"; detail "Price, policy and offer-term changes need someone other than the person who made them."
- **Code:** `apps/mobile/src/app/staff/settings/rules.tsx:78, 81-96, 179`
- **Fix:** Diff `form` against `s.settings` to count changed fields; when >0 show the info Banner with the count (and the upcoming visit count if the API can return it, else drop that clause) above the form and mark changed rows. Rename button "Save rules"; use the board detail copy.
- **Done when:** Board state matches (changed): screenshot vs canvas/STF-32.dc.html (state=changed); logic changes covered by a test.

### N-SEL-14

**Push: no audience choice, no Save draft, scheduled/sent states only as list rows** · Medium · Round 3 (new)

- [x] **Status:** fixed — Audience Everyone / Past {category} clients with counts, Save draft (stored drafts), When Now / Schedule, scheduled banner with Edit / Cancel (edit until sendAt via PUT), sent AsyncStatus "Delivered to {sent} of {count}.", offline read only (D-N13-29). (via deviation: docs/deviations.md "STF-35 sent")
- **Screens:** STF-35
- **Design:** canvas/STF-35.dc.html (state=scheduled, sent, offline)
- **Expected:** Audience SegmentedControl "Everyone opted in" / "Past facial clients" with count "1,240 people" under "Only people who turned on offers"; Save draft + Schedule; scheduled: Banner info "Scheduled" / "Sends Tue 20 Oct at 10:00 to 1,240 people. You can edit until then."; sent: AsyncStatus success "Sent 20 Oct, 10:00" / "Delivered to 1,198 of 1,240. 42 phones were offline and will get it later." (Schedule disabled); offline: read-only banner, Schedule disabled.
- **Actual:** One audience (all opted in) shown as an info Banner; no draft save; after scheduling only a toast and a list row (status · time · count) that cancels on one tap; no delivered count; no offline handling (Schedule enabled offline).
- **Code:** `apps/mobile/src/app/staff/push.tsx:39-46, 78-80, 87-89, 98-108`
- **Fix:** Add an audience segment to pushCreateSchema/API (segment of opted-in customers with past visits of a category) or document a deviation; add draft save (or document); after create, show the scheduled Banner with the server sendAt/audienceCount and allow editing until sendAt; for sent messages show AsyncStatus with delivered/total from the delivery rows; gate the form on useIsOnline.
- **Done when:** Board state matches (ready, scheduled, sent, offline): screenshot vs canvas/STF-35.dc.html (state=scheduled, sent, offline); logic changes covered by a test.
- **Related:** N-DS-10, NG-ST-12

### N-SEL-16

**Reports empty state missing** · Medium · Round 3 (new)

- [x] **Status:** fixed — Empty sentence per period instead of Campaign results; campaigns are one "Campaign results" group, one row each with "Not measured" and "{code} × {uses}".
- **Screens:** STF-37
- **Design:** canvas/STF-37.dc.html (state=empty)
- **Expected:** With no bookings: StatTiles in empty state and the sentence "No bookings yet this month. Numbers show here once clients start booking through the app." instead of Campaign results; "Campaign results" rows "412 views · 61 taps · 18 bookings" with value "HALLO26 × 38".
- **Actual:** Always renders the zero rows and an empty promo group ("Nothing here yet."); campaigns are separate groups of three rows each.
- **Code:** `apps/mobile/src/app/staff/reports.tsx:21-42`
- **Fix:** When bookingsStarted, gift, package and promo counts are all 0, show the board empty sentence (period-specific) and hide Campaign results; render campaigns as one ListGroup "Campaign results" with a single row per campaign (subtitle joined metrics, "Not measured" where unavailable per DECISIONS NANO-08).
- **Done when:** Board state matches (empty): screenshot vs canvas/STF-37.dc.html (state=empty); logic changes covered by a test.

### N-SEL-4

**Packages empty state is generic** · Medium · Round 3 (new)

- [x] **Status:** fixed — EntityList `empty` and `archivedNote` props with the board copy; archived package subtitle "Archived 2 Sep · 14 owners still using it" from the server.
- **Screens:** STF-15
- **Design:** canvas/STF-15.dc.html (view=empty, archived)
- **Expected:** EmptyState icon="package" title "No packages yet" body "Bundle sessions of one treatment at a lower price. Customers buy them in Wallet."; archived view caption "Owners keep using an archived package until it expires. Restore puts it back as a draft."; archived rows "Archived 2 Sep · 14 owners still using it".
- **Actual:** EmptyState with no icon, title "Nothing here yet." for every list; archived caption "Restore brings it back as a draft."; archived rows keep the price subtitle.
- **Code:** `apps/mobile/src/staff/EntityList.tsx:86-87, 130-134, apps/api/src/staff/entities.ts:103-106`
- **Fix:** Add `empty={{icon,title,body}}` and `archivedNote` props to EntityList and pass the board copy from packages/index.tsx (and per-screen copy for promo codes/professionals). Have the package subtitle for archived rows return "Archived {d MMM} · {n} owners still using it" (owners count already computed in facts).
- **Done when:** Board state matches (empty): screenshot vs canvas/STF-15.dc.html (view=empty, archived); logic changes covered by a test.

### N-SEL-5

**Package edit lacks Photo section, Package name/Treatment structure and regular-value helper** · Medium · Round 3 (new)

- [x] **Status:** fixed — Sections Treatment (Treatment, Package name), Sessions and price (Price (CAD), Regular value with "{n} × $350", Saving shown), Validity, Terms, Photo (new `photo` field + migration 0015). The extra "On sale" switch is kept and documented (Q-4-3). (via deviation: docs/deviations.md "STF-16 On sale")
- **Screens:** STF-16
- **Design:** canvas/STF-16.dc.html, renders/light/STF-16.webp
- **Expected:** Sections: Treatment (Treatment, Package name), Sessions and price (Sessions, Price (CAD), Regular value with helper "4 × $350", Saving shown disabled), Validity (summary "12 months from purchase"), Terms, Photo ("treatment-facial.webp · alt text added").
- **Actual:** Flat fields: "Name", treatment chips, Sessions, "Valid for (months, optional)", "Price ($)", "Regular price ($, optional)", terms textarea, an extra "On sale" switch; no photo at all (PackageDraft has no photo field); labels say ($) not (CAD).
- **Code:** `apps/mobile/src/app/staff/packages/[id].tsx:37-63, packages/contracts/src/staffOps.ts:16-25`
- **Fix:** Add `photo` (media ref) to packageDraftSchema/API and a Photo section using the media picker; relabel to "Package name", "Price (CAD)", "Regular value" with helper "{sessions} × {single price}"; order fields into the board sections (FormSection component per NG-DS-18). Saving line/validation is NG-ST-17.
- **Done when:** Board state matches (all): screenshot vs canvas/STF-16.dc.html, renders/light/STF-16.webp; logic changes covered by a test.

### N-SEL-7

**Gift-card actions: voided/sent states, title, back target and action rows differ** · Medium · Round 3 (new)

- [x] **Status:** fixed — Title "Gift card", back "‹ Value lookup", GiftCard face, "Bought by … on … · sent …" / "Not claimed yet", action rows with captions and icons, voided danger banner "Card voided" with date, who, refund and code (server `voidedAt/voidedBy/refundedCents`), per-action toasts.
- **Screens:** STF-18
- **Design:** canvas/STF-18.dc.html (state=sent, voided)
- **Expected:** Title "Gift card"; back "‹ Value lookup" (STF-11); line "Bought by Leila K. on 20 Sep · sent 21 Sep 9:00" / "Not claimed yet"; action list rows with captions and icons (Change recipient "Before it’s claimed only" pencil-simple, Void card "Owner only · refund goes to the buyer" prohibit). Voided: Banner danger "Card voided" body "Voided 25 Sep by Naz. $100 refunded to the buyer’s card. Code NB-7K2Q-94 no longer works." Sent: Toast success "Sent again to Sara M. by text and email."
- **Actual:** Title/back "Gift cards" → /staff/gift-cards; reference as titleLg + ListRows; secondary Buttons "Resend with a new code" / "Change recipient" and tertiary "Void"; voided = warning Banner titled "Voided" with no body; every action toasts "Done".
- **Code:** `apps/mobile/src/app/staff/gift-cards/[id].tsx:42, 53-80, apps/mobile/src/i18n/en.ops.ts:145-156`
- **Fix:** Title t("gift.card")="Gift card"; back label from where it was opened (Value lookup when from STF-11). Replace buttons with a ListGroup of ListRows (title, caption, trailing icon) per board. Voided: danger Banner "Card voided" with "Voided {date} by {name}. {amount} refunded to the buyer’s card. Code {code} no longer works." (needs voidedAt/voidedBy/refunded in staffGiftSchema). Per-action success toasts, e.g. "Sent again to {name} by text." (text only per WAL-09 deviation).
- **Done when:** Board state matches (sent, voided, found): screenshot vs canvas/STF-18.dc.html (state=sent, voided); logic changes covered by a test.

### N-STF-10

**Approvals list uses plain rows instead of ApprovalItem cards and AuditEntry timeline** · Medium · Round 3 (new)

- [x] **Status:** fixed — Waiting items are ApprovalItem cards (kind, change, "Submitted by Maria · Today 09:12", Second approval), header "Waiting for a second approver · n" when on; Recently published is an AuditEntry timeline.
- **Screens:** STF-08
- **Design:** renders/light/STF-08__approver=on.webp, renders/light/STF-08.webp
- **Expected:** approver=on: header 'Waiting for a second approver · 2', ApprovalItem cards (kind overline, title, before→after change, 'Submitted by Maria · Today 09:12', 'Second approval' badge when risk). approver=off: 'Recently published' as AuditEntry lines ('Naz published 12D HIFU price: $320 → $250 · Today 10:02').
- **Actual:** Waiting rows are ListRows 'name' + 'summary · by Maria' (no time, no diff, no risk badge); header 'Waiting for approval · {count}'; recent items are ListRows 'item' + 'by X · date'.
- **Code:** `apps/mobile/src/app/staff/approvals/index.tsx:47-67, apps/mobile/src/i18n/en.ts:492`
- **Fix:** Render waiting items with the existing Governance ApprovalItem (hide actions) wrapped in a Pressable to STF-09, add `at` (createdAt) and the risk badge; render recent entries with Governance AuditEntry in a timeline; use header 'Waiting for a second approver · {count}' when secondApprover is on.
- **Done when:** Board state matches (approver=on / approver=off): screenshot vs renders/light/STF-08__approver=on.webp, renders/light/STF-08.webp; logic changes covered by a test.

### N-STF-11

**Approval detail actions, reject field and card details differ from ApprovalItem** · Medium · Round 3 (new)

- [x] **Status:** fixed — ApprovalItem takes `at`, `result` and actions; rejecting field "Reason for changes" with placeholder and "A reason is required to send this back"; Approve opens "Publish {name}?"; submission AuditEntry below.
- **Screens:** STF-09
- **Design:** renders/light/STF-09__mode=review.webp, renders/light/STF-09__mode=rejecting.webp
- **Expected:** Inside the card: secondary 'Request changes' (icon x) + primary 'Approve' (icon check); rejecting: TextField 'Reason for changes' placeholder 'Tell the editor what to fix', error 'A reason is required to send this back', buttons Cancel + destructive 'Send back'; 'Submitted by Maria · Today 09:12'; 'Second approval' warning badge (shield-check) for risky items; AuditEntry 'Maria submitted for approval · Today 09:12' below.
- **Actual:** Separate full-width 'Approve and publish' and secondary 'Send back'; reason field 'Reason for the submitter' and its error repeats the label; no Cancel; card shows 'by Maria' without time and always the 'In review' state; no submission AuditEntry.
- **Code:** `apps/mobile/src/app/staff/approvals/[id].tsx:108-110, apps/mobile/src/app/staff/approvals/[id].tsx:134-159, apps/mobile/src/staff/Governance.tsx:34-70, apps/mobile/src/i18n/en.ts:499-501`
- **Fix:** Extend Governance.ApprovalItem with at, risk and actions (Request changes / Approve; rejecting → TextField label 'Reason for changes', placeholder, error 'A reason is required to send this back', Cancel + destructive Send back); show the submission AuditEntry under it.
- **Done when:** Board state matches (review / rejecting): screenshot vs renders/light/STF-09__mode=review.webp, renders/light/STF-09__mode=rejecting.webp; logic changes covered by a test.
- **Related:** N-DS-8, N-DS-3

### N-STF-17

**Today has no 'Nothing waiting' empty state** · Medium · Round 3 (new)

- [x] **Status:** fixed — EmptyState tray "Nothing waiting" with the board body.
- **Screens:** STF-23
- **Design:** renders/light/STF-23__state=empty.webp
- **Expected:** EmptyState icon tray, title 'Nothing waiting', body 'New requests from the app show up here. You’ll also get a notification.'
- **Actual:** Empty requests only add that sentence as the ListGroup footer under the 'Open requests · 0' header; no EmptyState/title.
- **Code:** `apps/mobile/src/app/staff/today.tsx:29-38`
- **Fix:** When d.requests is empty render <EmptyState icon='tray' title='Nothing waiting'>{t('today.noRequests')}</EmptyState> (add tray icon) instead of the empty group.
- **Done when:** Board state matches (state=empty): screenshot vs renders/light/STF-23__state=empty.webp; logic changes covered by a test.

### N-STF-18

**Request detail layout: no AppointmentPass, banner copy, Request group and action hierarchy differ** · Medium · Round 3 (new)

- [x] **Status:** fixed — Badge New primary, Banner "Booked in Fresha" + body, compact AppointmentPass "Current booking", ListGroup "Request" with user-circle / chat-circle-text / clock rows ("Sent from the app 12 min ago"), footer with Mark as done primary, Decline + Call (phone) side by side.
- **Screens:** STF-24
- **Design:** renders/light/STF-24.webp, renders/light/STF-24__mode=inapp.webp
- **Expected:** Badge 'New' tone primary; Banner title 'Booked in Fresha' body 'This visit was booked in Fresha. Move it in Fresha, then mark this request done.'; compact AppointmentPass eyebrow 'Current booking'; ListGroup header 'Request' with icon rows: customer (user-circle) '(604) … · 4 past visits', message (chat-circle-text) quoted + 'Sent from the app 12 min ago', rule (clock) 'Inside the free-change window (48 h)' / 'Late-change rule from Rules: …'; footer: 'Open in Fresha' secondary (icon after), 'Mark as done' PRIMARY, then 'Decline' and 'Call' (icon phone) secondary side by side.
- **Actual:** Badge tone info; Banner whose title is the whole hand-off sentence with no body; message as loose body text; late rule as its own Banner; ungrouped ListRows without icons for customer and visit; in hand-off mode every button is secondary/tertiary (no primary), Call/Decline tertiary; actions follow the content, not a footer.
- **Code:** `apps/mobile/src/app/staff/requests/[id].tsx:119-157, apps/mobile/src/i18n/en.ops.ts:166`
- **Fix:** Rebuild per board: Badge tone primary for new; Banner title 'Booked in Fresha' with req.handoff as body; AppointmentPass compact eyebrow 'Current booking'; ListGroup header 'Request' with the three icon rows (relative 'Sent from the app {n} ago'); footer via StaffScreen footer with Mark as done as the primary and Decline + Call (phone icon) as a secondary row.
- **Done when:** Board state matches (pending): screenshot vs renders/light/STF-24.webp, renders/light/STF-24__mode=inapp.webp; logic changes covered by a test.

### N-STF-19

**Customer search: empty-state copy, result count and row wording** · Medium · Round 3 (new)

- [x] **Status:** fixed — "Name or phone", "{n} results", "· last visit 20 Sep" in the clinic zone, EmptyState magnifying-glass "No one found" + body.
- **Screens:** STF-26
- **Design:** renders/light/STF-26.webp, renders/light/STF-26__state=none.webp
- **Expected:** Placeholder 'Name or phone'; overline '2 results'; rows '(604) 555-0199 · last visit 20 Sep'; none: EmptyState icon magnifying-glass 'No one found' / 'Check the spelling or search by phone. People who booked only in Fresha appear after their first sync.'
- **Actual:** Placeholder 'Name or mobile number'; no count; subtitle shows the date without 'last visit'; none: EmptyState default calendar icon, title 'No customers match.' and no body.
- **Code:** `apps/mobile/src/app/staff/customers/index.tsx:18-28, apps/mobile/src/i18n/en.ops.ts:198-199`
- **Fix:** Change cust.search to 'Name or phone', cust.none to 'No one found' with the board body and icon magnifying-glass, add an overline '{n} results' and prefix 'last visit '.
- **Done when:** Board state matches (none / results): screenshot vs renders/light/STF-26.webp, renders/light/STF-26__state=none.webp; logic changes covered by a test.

### N-STF-2

**Staff list filters use SegmentedControl instead of the board's Chip row** · Medium · Round 3 (new)

- [x] **Status:** fixed — Chip rows with check in EntityList, services and inbox; STF-05 has no status filter (List / Calendar only).
- **Screens:** STF-02, STF-05, STF-10, STF-29
- **Design:** canvas/STF-02.dc.html, canvas/STF-29.dc.html, renders/light/STF-02__role=Editor.webp
- **Expected:** Filter row of NanoBeauty.Chip (selected chip with check): STF-02 All/Live/Draft/Archived, STF-29 New/In progress/Waiting/Done; STF-05 has no status filter at all (only List/Calendar).
- **Actual:** EntityList, services and inbox render a SegmentedControl for filters; campaigns show both the status SegmentedControl and the List/Calendar SegmentedControl.
- **Code:** `apps/mobile/src/staff/EntityList.tsx:75, apps/mobile/src/app/staff/services/index.tsx:86, apps/mobile/src/app/staff/inbox/index.tsx:23, apps/mobile/src/app/staff/campaigns/index.tsx:63-72`
- **Fix:** Render filters as a horizontal wrap of <Chip selected onPress> (components/Field.tsx Chip) in EntityList, services and inbox. On STF-05 hide the status filter (pass a single 'all' filter or a prop) so only the List/Calendar SegmentedControl shows, or document the extra filter.
- **Done when:** Board state matches (all): screenshot vs canvas/STF-02.dc.html, canvas/STF-29.dc.html, renders/light/STF-02__role=Editor.webp; logic changes covered by a test.
- **Related:** N-SEL-3

### N-STF-22

**Inbox: no search field and wrong empty state** · Medium · Round 3 (new)

- [x] **Status:** fixed — SearchField "Search messages" (server `q` over name, topic, message, references); EmptyState tray "Inbox is clear" + body.
- **Screens:** STF-29
- **Design:** renders/light/STF-29.webp, renders/light/STF-29__state=empty.webp
- **Expected:** SearchField 'Search messages' above the chips; empty: EmptyState icon tray 'Inbox is clear' / 'Replies usually go out within one working day. New messages show here.'
- **Actual:** No search; empty shows EmptyState with default calendar icon and 'No messages.' only.
- **Code:** `apps/mobile/src/app/staff/inbox/index.tsx:22-38, apps/mobile/src/i18n/en.ops.ts:220`
- **Fix:** Add SearchField filtering by customer/topic/reference (server q param or local filter); empty state title 'Inbox is clear' with the board body and tray icon.
- **Done when:** Board state matches (list / empty): screenshot vs renders/light/STF-29.webp, renders/light/STF-29__state=empty.webp; logic changes covered by a test.

### N-STF-23

**Message: failed state lacks 'Not delivered' banner and 'Send by email instead'; copy differs** · Medium · Round 3 (new)

- [x] **Status:** fixed — Badge tones (New primary, in progress warning, Waiting on client info, done success, "Not sent" danger), danger "Not delivered" banner with "Send by email instead" (same text, new key), "In app", "Send reply" with paper-plane-tilt, "· prefers text".
- **Screens:** STF-30
- **Design:** renders/light/STF-30__state=failed.webp, renders/light/STF-30.webp
- **Expected:** Status Badge New (primary) / 'Waiting on client' (info) / 'Not sent' (danger); failed: danger Banner 'Not delivered' 'The text didn’t go through. Check the number or send by email instead.' + secondary 'Send by email instead'; channels 'Text / Email / In app'; button 'Send reply' (paper-plane-tilt); caption '… · prefers text' and 'Open profile' link.
- **Actual:** Badge tone info except done; failed reply shows a warning Banner 'Didn’t send. Try again or call the client.' inside the reply card, no email fallback action; channel label 'App only'; button 'Send'; 'Waiting for client'.
- **Code:** `apps/mobile/src/app/staff/inbox/[id].tsx:98-139, apps/mobile/src/i18n/en.ops.ts:222-233`
- **Fix:** When the latest reply failed show the danger Banner with the board copy and a secondary 'Send by email instead' that resends the text with channel 'email' (new idempotency key); badge tones/labels per board ('Not sent' when last reply failed); rename inbox.channel.app 'In app', inbox.send 'Send reply' with icon, inbox.status.waiting 'Waiting on client'.
- **Done when:** Board state matches (failed / draft / sent): screenshot vs renders/light/STF-30__state=failed.webp, renders/light/STF-30.webp; logic changes covered by a test.

### N-STF-3

**Row actions are inline text buttons, not the 'More actions' IconButton / action sheet** · Medium · Round 3 (new)

- [x] **Status:** fixed — IconButton dots-three "More actions for {name}" → ActionSheet on EntityList, services, categories and campaigns (Pause / Resume, End now with confirm, Duplicate "Reuse for next year: dates move forward", Archive); inline text buttons removed.
- **Screens:** STF-02, STF-04, STF-05, STF-10
- **Design:** canvas/STF-05.dc.html (view=menu), renders/light/STF-05__view=menu.webp, renders/light/STF-02.webp
- **Expected:** Each row: PublishState + IconButton dots-three labelled 'More actions for {name}' opening STF-39; STF-05 view=menu shows a Sheet titled with the campaign: Pause, End now, Duplicate ('Reuse for next year: dates move forward'), Archive (destructive).
- **Actual:** Rows show tertiary 'Archive' / 'Restore' / 'Delete draft' (and 'Rename' on STF-04) buttons under each row; no dots-three button; campaign Pause/End now/Duplicate exist only on the edit screen; copy key 'stf.more' is defined but unused.
- **Code:** `apps/mobile/src/staff/EntityList.tsx:95-110, apps/mobile/src/app/staff/services/index.tsx:109-124, apps/mobile/src/app/staff/taxonomy.tsx:61-78, apps/mobile/src/i18n/en.ts:425`
- **Fix:** Add an IconButton (icon dots-three, add to Icon set) with accessibilityLabel t('stf.more',{name}) on each row next to PublishState that opens a Sheet of the row's allowed actions (Archive/Restore/Delete draft via ConfirmDialog = STF-39; for campaigns also Pause/Resume, End now with confirm, Duplicate 'Reuse for next year: dates move forward'). Remove the inline text buttons.
- **Done when:** Board state matches (view=menu (STF-05), all): screenshot vs canvas/STF-05.dc.html (view=menu), renders/light/STF-05__view=menu.webp, renders/light/STF-02.webp; logic changes covered by a test.
- **Related:** N-SEL-3

### N-STF-4

**List-screen create buttons sit at the top with the wrong icon and label instead of the bottom bar** · Medium · Round 3 (new)

- [x] **Status:** fixed — Create buttons are the StaffScreen footer with icon plus: STF-02 Import list (file-arrow-up) + New, STF-05 New campaign, STF-10 New question, STF-13 Invite someone, STF-15/19/21.
- **Screens:** STF-02, STF-05, STF-10, STF-13
- **Design:** renders/light/STF-02.webp, renders/light/STF-05.webp, renders/light/STF-10.webp, renders/light/STF-13.webp
- **Expected:** Bottom bar, full width: STF-02 'Import list' (secondary, file-arrow-up) + 'New' (primary, plus); STF-05 'New campaign' (plus); STF-10 'New question' (plus); STF-13 'Invite someone' (plus).
- **Actual:** Buttons render at the top of the scroll content with icon pencil-simple (services/entities), archive (Import list) or user-gear (Invite); STF-02 label 'New service' instead of 'New'.
- **Code:** `apps/mobile/src/app/staff/services/index.tsx:87-94, apps/mobile/src/staff/EntityList.tsx:77-83, apps/mobile/src/app/staff/team/index.tsx:93-95`
- **Fix:** Pass these buttons through StaffScreen's existing `footer` prop (fullWidth, primary last), use icon 'plus' (add to Icon set) and 'file-arrow-up' for Import list, and label the STF-02 primary t('stf.new') ('New').
- **Done when:** Board state matches (all): screenshot vs renders/light/STF-02.webp, renders/light/STF-05.webp, renders/light/STF-10.webp, renders/light/STF-13.webp; logic changes covered by a test.
- **Related:** N-SEL-3, NG-ST-21

### N-STF-6

**Invalid state: banner copy/tone and field-level errors don't match** · Medium · Round 3 (new)

- [x] **Status:** fixed — Danger tone, per-kind titles ("things missing" / "things to fix", singular too), one sentence from the blockers; server returns `missingFields` and editors mark Duration "Required", photo "Alt text", Ends "Ends before it starts"; campaigns require eligible items (D-N13-26).
- **Screens:** STF-03, STF-06
- **Design:** canvas/STF-03.dc.html (state=invalid), renders/light/STF-03__state=invalid.webp, renders/light/STF-06__state=invalid.webp
- **Expected:** Danger Banner '2 things missing' / 'Add a duration and alt text for the photo before you publish.' (STF-06: '2 things to fix' / 'Pick eligible treatments and fix the end date.'); Duration field error 'Required'; FormSection error 'Alt text'; DateTimeRange error 'Ends before it starts'.
- **Actual:** Warning-tone Banner titled '{count} things missing' (also on campaigns) with the server's missing strings joined by ' · '; no field shows an error; campaign 'missing' never checks eligible items.
- **Code:** `apps/mobile/src/staff/EditorChrome.tsx:55-59, apps/mobile/src/i18n/en.ts:450, apps/api/src/staff/entities.ts:197-203`
- **Fix:** Use tone='danger'; return machine codes with the server's missing list (e.g. {field:'durationMin'}) and map them to field errors ('Required' under Duration, 'Ends before it starts' under Ends, error on the photo section); per-type title ('things missing' for services, 'things to fix' for campaigns) with singular/plural; add 'Pick eligible treatments' when eligible is empty in the campaign missing() rule.
- **Done when:** Board state matches (invalid): screenshot vs canvas/STF-03.dc.html (state=invalid), renders/light/STF-03__state=invalid.webp, renders/light/STF-06__state=invalid.webp; logic changes covered by a test.

### N-STF-9

**Campaign preview has no 'Preview as' Light / Dark / Large text control** · Medium · Round 3 (new)

- [x] **Status:** fixed — "Preview as" Light / Dark / Large text over the OfferCard via a PreviewTheme (brand fonts kept, Large text scales 1.3).
- **Screens:** STF-07
- **Design:** canvas/STF-07.dc.html, renders/light/STF-07.webp
- **Expected:** SegmentedControl label 'Preview as' options Light, Dark, Large text above the OfferCard.
- **Actual:** Only the info Banner, OfferCard, body and terms; the card is rendered in the current app theme only.
- **Code:** `apps/mobile/src/app/staff/campaigns/[id]/preview.tsx:20-37`
- **Fix:** Add the SegmentedControl; render the OfferCard inside a ThemeProvider override for Light/Dark and with a larger font scale for Large text (e.g. a scale prop/context on Text).
- **Done when:** Board state matches (all): screenshot vs canvas/STF-07.dc.html, renders/light/STF-07.webp; logic changes covered by a test.

### NG-ST-10

**Promises a receipt by text that never goes out** · Medium · Round 2 (still open)

- [x] **Status:** fixed — Confirm copy "…sees this in Wallet right away." / unclaimed "…isn’t in anyone’s Wallet yet, so no one is notified."; done "{name} has {left} left. They’ll see it in Wallet."; deviations row added; no "receipt by text" left in the app. (via deviation: docs/deviations.md "STF-25 done")
- **Screens:** STF-25
- **Design:** canvas/STF-25.dc.html (BookingSummary policy, state=done)
- **Expected:** Truth-first: STF-25 never promises a receipt by text (notifications are push/inbox only and nothing is sent for an unclaimed gift). Board policy line: 'The client sees this in Wallet right away.'
- **Actual:** Notifications are push-only and unclaimed gifts send nothing (truth-first).
- **Re-checked 19 Oct:** en.ops.ts:189 'The client gets a receipt by text.' still shown (ValueFinder.tsx:154,165).
- **Code:** `i18n/en.ops.ts:189`
- **Fix:** 1. apps/mobile/src/i18n/en.ops.ts:189 'redeem.confirmBody' -> 'The balance changes only when you confirm. The client sees this in Wallet right away.'; for an unclaimed gift card (instrument has no owner - check `picked.role`/customer null) use 'redeem.confirmBodyUnclaimed': 'The balance changes only when you confirm. This gift card isn’t in anyone’s Wallet yet, so no one is notified.'. 2. Done state copy (see NG-ST-23): '{name} has {left} left. They’ll see it in Wallet.' instead of 'Receipt sent by text.' 3. Add a docs/deviations.md row: 'STF-25 done: no receipt by text (push/inbox only); board text "Receipt sent by text" not used'.
- **Done when:** rg "receipt by text" apps/mobile/src -> no hits; staff test: redeem confirm dialog shows 'The client sees this in Wallet right away.'

### NG-ST-12

**Push has no When control; empty date sends now but says "Scheduled"** · Medium · Round 2 (still open)

- [x] **Status:** fixed — When Now / Schedule (Send at only for Schedule), toast "Sending to n people now" vs "Scheduled for …", cancel asks first ("Cancel this message?"), Opens is a picker (Home / offers / treatments, "Offer: …"), Save draft.
- **Screens:** STF-35, TAB-06
- **Design:** canvas/STF-35.dc.html (state=ready/scheduled/sent/noaudience), canvas/TAB-06.dc.html
- **Expected:** STF-35/TAB-06 Push: FormSection 'When' with SegmentedControl 'Now' / 'Schedule'; 'Send at' field only for Schedule; button 'Schedule' (or 'Send now'); banners: scheduled info 'Scheduled' / 'Sends Tue 20 Oct at 10:00 to 1,240 people. You can edit until then.'; sent AsyncStatus 'Sent 20 Oct, 10:00' / 'Delivered to 1,198 of 1,240…'; 'Opens' is a destination picker ('Offer: Halloween glow'), not free text; cancelling a scheduled message asks first; 'Save draft' secondary button.
- **Actual:** Opens is free text; scheduled messages cancel in one tap.
- **Re-checked 19 Oct:** apps/mobile/src/app/staff/push.tsx:39 scheduled: sendAt!==null, :40 toast "Scheduled for…" even when sent now; :98-108 one-tap cancel. Audience/Save draft/sent-state gaps added as N-SEL-14.
- **Code:** `app/staff/push.tsx:39-40, 78-80, 100-107`
- **Fix:** 1. apps/mobile/src/app/staff/push.tsx: add `const [mode, setMode] = useState<'now'|'schedule'>('now')` with `<SegmentedControl label={t('push.when')} options={[t('push.now'), t('push.schedule')]} />`; render WallTimeField only for schedule and send `scheduled: mode === 'schedule'`, `sendAt: mode === 'schedule' ? sendAt : null`; disable the button when schedule && (!sendAt || !dateOk). 2. :40 toast: `mode === 'now' ? t('push.sentNow', { count }) : t('push.scheduledFor', { when: clinicDateTime(p.sendAt, tz), count })`. 3. :98-108 cancel: open a Dialog 'Cancel this message?' / body 'It won’t be sent. This is recorded in the audit log.' confirm 'Cancel message' (destructive) before calling cancel(). 4. Replace the 'Opens' TextField with a picker (Sheet with live offers from /v1/staff/campaigns and treatments) that stores the path (`/offers/<id>`, `/treatments/<id>`) and shows 'Offer: <title>'. 5. Audience SegmentedControl / Save draft / sent state are tracked in N-SEL-14; add the Save draft button if the API supports push drafts, else note it in deviations.md.
- **Done when:** staffOps.test.tsx: mode Now -> POST body scheduled false, sendAt null and toast 'Sending to 12 people now' (not 'Scheduled'); mode Schedule with empty date -> button disabled; pressing Cancel on a scheduled row opens a confirm dialog and only the confirm calls /cancel.

### NG-ST-13

**Server refusal sentences dropped** · Medium · Round 2 (still open)

- [x] **Status:** fixed — Team invite, media upload ("Photo not uploaded" + server sentence) and import file show the server's own sentence.
- **Screens:** STF-13/36/41
- **Design:** canvas/STF-13.dc.html, canvas/STF-36.dc.html, canvas/STF-41.dc.html
- **Expected:** STF-13 invite, STF-36 media upload and STF-41 import show the server's own refusal sentence (e.g. 'Enter a 10-digit Canadian mobile number', 'This person already has access. Change their roles instead.', the media/import validation messages) instead of a generic hint.
- **Actual:** Media upload, import and invite errors show generic hints instead of the server message.
- **Re-checked 19 Oct:** team/index.tsx:37-38 a 400 shows the generic phone hint instead of the server sentence (STF-13 part). media.tsx:44-45,61 generic error; import/index.tsx:38 generic; team/index.tsx invalid → aut.phone.invalid.
- **Code:** `media.tsx:43-61 · import/index.tsx:37-38 · team/index.tsx:37-38`
- **Fix:** 1. apps/mobile/src/app/staff/team/index.tsx:37-38: `setError(p.message ?? (p.kind === 'invalid' ? t('aut.phone.invalid') : problemText(e)))`. 2. apps/mobile/src/app/staff/media.tsx:44-45,61: replace `problemOf(e); setFailed(true)` with `setFailed(problemText(e))` (string state) and render `<Banner tone='danger' title={t('media.uploadFailed')}>{failed}</Banner>` ('media.uploadFailed': 'Photo not uploaded'). 3. apps/mobile/src/app/staff/import/index.tsx:37-38: `setError(p.message ?? (p.kind === 'invalid' ? t('imp.missingBody') : t('error.body')))`.
- **Done when:** staffOps.test.tsx: invite returns 409 'This person already has access. Change their roles instead.' -> that sentence shown; media POST 400 'Photos must be 1,050 px wide or more.' -> shown; import 400 message -> shown.

### NG-ST-14

**Audit change lines show raw values** · Medium · Round 2 (still open)

- [x] **Status:** fixed — Audit API returns `action` and `itemName` and drops old == new lines; the app shows "Maria edited 12D HIFU" + "Price: ~~$900~~ → $800" via fieldLabel / fieldValue.
- **Screens:** STF-12
- **Design:** canvas/STF-12.dc.html; design-system/components/AuditEntry
- **Expected:** STF-12 audit log uses AuditEntry: '<strong>Naz</strong> published 15% off laser packages'; edits: 'Maria edited 12D HIFU' + caption 'Price: ~~From $350~~ → From $320' (old value struck through, values in human form); 'Reason: “End date must match the terms”'; time 'Today, 11:05 am'. Never raw field keys, cents, JSON or no-op lines like 'State: live → live'.
- **Actual:** "PriceCents: 90000 → 80000", raw JSON, "State: live → live", no verb, no strike.
- **Re-checked 19 Oct:** audit.tsx:51 humanize(field) with raw old/new values; AuditEntry has no action verb ('Naz published …' on the board). Item names from id slug tracked as N-STF-13.
- **Code:** `app/staff/audit.tsx:51 · staff/readable.ts:2-5`
- **Fix:** 1. API: add `action` (verb phrase) to the audit entry view in apps/api/src/staff (the audit list route): map (field,new_value,reason) -> 'published', 'submitted', 'requested changes on', 'archived', 'restored', 'edited', 'voided', 'redeemed from', 'logged a note on'; drop rows where old === new; also return `itemName` (see NG-ST-other l). Update the contract (packages/contracts staffOps audit schema). 2. apps/mobile/src/staff/readable.ts: add `fieldLabel(field)` (priceCents -> 'Price', durationMin -> 'Duration', state -> 'Status', …) and `fieldValue(field, raw)` (cents -> money(), price JSON -> priceLabel(), arrays -> joined names, booleans -> 'On'/'Off', ISO -> clinicDateTime). 3. apps/mobile/src/app/staff/audit.tsx:51: `<AuditEntry actor action={e.action} item={e.itemName} field={fieldLabel(e.field)} from={fieldValue(e.field, e.oldValue)} to={fieldValue(e.field, e.newValue)} reason time={relativeClinicTime(e.at, tz)} />` and update the AuditEntry component (apps/mobile/src/staff/Governance.tsx) to render the from value with textDecorationLine 'line-through' and 'Reason: “…”'.
- **Done when:** readable.test.ts: fieldValue('priceCents','90000') === '$900'; fieldLabel('priceCents') === 'Price'. Staff test: audit row for a price edit renders 'Maria edited 12D HIFU' and a struck '$900'. API test: no audit view row where oldValue === newValue.

### NG-ST-17

**No price-vs-regular check** · Medium · Round 2 (still open)

- [x] **Status:** fixed — Saving shown "$200 (14%)" / error "Price must be lower than regular value" blocks Save/Publish; the server refuses it as a missing item.
- **Screens:** STF-16, TAB-03
- **Design:** canvas/STF-16.dc.html (Sessions and price, error state), canvas/TAB-03.dc.html
- **Expected:** STF-16 'Sessions and price': Price (CAD) '1,200', Regular value '1,400' (helper '4 × $350'), read-only 'Saving shown' '$200 (14%)'; when price >= regular, 'Saving shown' shows error 'Price must be lower than regular value' and the section error; publishing a package priced above its regular value is refused by the server.
- **Actual:** No saving line or error; the server publishes a price above regular.
- **Re-checked 19 Oct:** No price<regular check: packages/[id].tsx:56-57, entities.ts:123-131; no "Saving shown" field.
- **Code:** `app/staff/packages/[id].tsx:54-61 · entities.ts:123-131`
- **Fix:** 1. apps/mobile/src/app/staff/packages/[id].tsx:54-61: add a disabled TextField label t('pkg.saving') ('Saving shown') value `regular && price < regular ? `${money((regular-price)/100)} (${Math.round((regular-price)/regular*100)}%)` : ''` and `error={regular && price >= regular ? t('pkg.savingError') : undefined}` ('Price must be lower than regular value'); helper on Regular value `${sessions} × ${money(service price)}` when the service has a fixed price. 2. Block Save/Publish via EntityEditScreen `blocked` (NG-ST-3) while the error shows. 3. apps/api/src/staff/entities.ts:123-131 missing(): `if (d.regularCents != null && d.priceCents >= d.regularCents) out.push('Price must be lower than regular value');`.
- **Done when:** API test: package with priceCents 150000, regularCents 140000 -> publish 409 with missing including 'Price must be lower than regular value'. Staff test: entering those values shows the error and disables Publish; 1,200/1,400 shows '$200 (14%)'.

### NG-ST-18

**Gift presets and designs are raw comma text** · Medium · Round 2 (still open)

- [x] **Status:** fixed — Preset chips with remove + Add, Minimum / Maximum MoneyFields, GiftDesignPicker where a tap hides a face, locked Expiry row and Refund window stepper; server refuses unknown or no designs (`GIFT_DESIGN_KEYS`).
- **Screens:** STF-17
- **Design:** canvas/STF-17.dc.html (state=ready/invalid), design-system/components/GiftDesignPicker, SettingRow
- **Expected:** STF-17: 'Preset amounts' as Chips ($50 $100 $150 $200 + 'Add' with plus); 'Custom amount' Minimum/Maximum fields; 'Designs' = GiftDesignPicker of the known designs with caption 'Customers choose one before the amount (WAL-13). Tap a design to hide it.'; Terms: SettingRow 'Expiry' locked 'Always off', SettingRow stepper 'Refund window' 14 days. No free-text design keys; a blank refund window is an error, not 0.
- **Actual:** Any design key is accepted, so a typo puts an unknown face on WAL-13; blank refund window saves 0.
- **Re-checked 19 Oct:** apps/mobile/src/app/staff/gift-cards/settings.tsx:30-40 comma text; refundDays parseInt||0.
- **Code:** `app/staff/gift-cards/settings.tsx:30-40`
- **Fix:** 1. apps/mobile/src/app/staff/gift-cards/settings.tsx:30-40: presets -> Chip list with remove on tap and an 'Add' Chip opening a MoneyField; designs -> GiftDesignPicker over `Object.keys(GIFT_TONES)` (components/Gift.tsx) where tapping toggles hidden (render hidden ones at opacity 0.4 with 'Hidden' caption); refund window -> SettingRow kind='stepper' unit 'days' (or an integer field with error 'Enter the number of days' when blank). 2. Save body: `designs: visibleKeys`, `giftRefundDays: Number(f.refundDays)` only when it is an integer >= 0. 3. API settings validation (apps/api/src/staff gift settings PUT): reject unknown design keys (`designs.every(k => GIFT_DESIGN_KEYS.includes(k))`, export the key list from a shared place in packages/contracts) with 400 field 'gift.designs' 'Unknown design', and reject an empty designs list ('Keep at least one design').
- **Done when:** API test: PUT gift settings designs ['birthday','bday'] -> 400 'Unknown design'. Staff test: STF-17 shows four design faces, tapping 'With love' marks it hidden and the PUT body omits 'love'; clearing refund window shows an error and disables Save.

### NG-ST-19

**"Works on" is a raw kind:value field** · Medium · Round 2 (still open)

- [x] **Status:** fixed — "Eligible items" section: Treatments (categories) / Packages / Gift cards / Any, then pick one; `appliesTo` and the label are set from the pick. One target per code (contract unchanged).
- **Screens:** STF-20
- **Design:** canvas/STF-20.dc.html, canvas/OFR-03.dc.html (state=noteligible)
- **Expected:** STF-20 'Eligible items' FormSection (summary 'Facials: OxyGeneo facial, SQT, Signature facial') - staff pick what the code works on from the catalogue; no raw 'kind:value' or label fields.
- **Actual:** Board: Eligible items section.
- **Re-checked 19 Oct:** apps/mobile/src/app/staff/promo-codes/[id].tsx:58-59 raw appliesTo/appliesLabel fields.
- **Code:** `app/staff/promo-codes/[id].tsx:58-59`
- **Fix:** 1. apps/mobile/src/app/staff/promo-codes/[id].tsx:58-59: replace the appliesTo/appliesLabel TextFields with a FormSection 'Eligible items' that opens a Sheet: SegmentedControl 'Treatments' / 'Packages' / 'Gift cards' / 'Any', then a checklist (ConsentRow-style checkboxes) of /v1/staff/services (grouped by category) or /v1/staff/packages; store `appliesTo` as `service:<id>` / `package:<id>` / `category:<id>` / '' and set `appliesLabel` automatically (`${category}: ${names.join(', ')}`); collapsed summary = appliesLabel. 2. If several items are needed, change the contract to `appliesTo: string[]` (packages/contracts content.ts:110-114 + promo_codes column) and make apps/api/src/content/routes.ts matchesTarget accept any of them; update OFR-03 'noteligible' text to use appliesLabel ('It works on laser packages.').
- **Done when:** Staff test: choose Packages > 'Laser · Underarms' -> saved draft appliesTo 'package:pkg_laser_underarms' and summary text shows the name. API test: promo validate with appliesTo matching one of several targets -> valid.

### NG-ST-2

**Wrong text from i18n key collisions** · Medium · Round 2 (still open)

- [x] **Status:** fixed — Staff key renamed (giftops.*); `enCustomer` exported and keys.test.ts guards that the two files never share a key.
- **Screens:** STF-17, STF-18
- **Design:** canvas/STF-17.dc.html (Terms section), canvas/STF-18.dc.html, canvas/WAL-08.dc.html, canvas/WAL-10.dc.html
- **Expected:** STF-17 Terms: SettingRow 'Expiry' / detail 'BC law: gift cards can’t expire' / locked 'Always off' (staff copy, not the customer line). STF-18 recipient row label 'Recipient' with value 'Sara M. · (604) •••-••57'. Customer WAL-08 helper keeps 'No expiry. Can be used for any treatment.' and WAL-10 keeps '{name} · {phone}'.
- **Actual:** en.ts overrides en.ops.ts: STF-18 shows the literal "To {name} · {phone}", STF-17 shows customer copy. Pre-existing.
- **Re-checked 19 Oct:** apps/mobile/src/i18n/en.ts:5 spreads enOps first, so en.ts:331 gift.noExpiry ("No expiry. Can be used for any treatment.") shows on STF-17 and en.ts:343 gift.recipient ("To {name} · {phone}") is the STF-18 row label.
- **Code:** `apps/mobile/src/i18n/en.ts:5, 331, 343`
- **Fix:** 1. apps/mobile/src/i18n/en.ts:5 spreads enOps first, so customer keys win. Rename the colliding staff keys in apps/mobile/src/i18n/en.ops.ts: 'gift.noExpiry' -> 'giftops.noExpiry', 'gift.recipient' -> 'giftops.recipient' (and any other key present in both files). 2. Update callers: app/staff/gift-cards/settings.tsx:29 and app/staff/gift-cards/[id].tsx:62. 3. Add a guard test so this can't recur: in apps/mobile/src/i18n/format.test.ts (or new i18n/keys.test.ts) `expect(Object.keys(enOps).filter(k => k in enCustomer)).toEqual([])` - export the customer object separately from en.ts (e.g. `const customer = {...}; export const en = { ...enOps, ...customer }`).
- **Done when:** New apps/mobile/src/i18n/keys.test.ts 'staff and customer copy never share a key' passes; staff test renders STF-17 with 'BC law: gift cards can’t expire' and STF-18 with label 'Recipient'.

### NG-ST-20

**Match is never disabled** · Medium · Round 2 (still open)

- [x] **Status:** fixed — Server compares Phone / Name / Email / Balance with verdicts and `partial`; table with Same / Different / Missing badges; "Match these accounts" disabled while partial and refused by the server (409). Partial body copy confirmed by the owner (D-QA-20, Q-4-2).
- **Screens:** STF-28
- **Design:** canvas/STF-28.dc.html (state=match/partial/reject)
- **Expected:** STF-28 'Same person?' / 'Compare the old app record with the new one. Only match if you’re sure.': a table with columns 'Old app' / 'New app' and rows Phone, Name, Email, Balance, each new value with a Badge Same (success) / Different (warning) / Missing (neutral); partial state: Banner warning 'Only partly the same' / 'The phone numbers differ. Call the client on the old number before you match.' and 'Match these accounts' DISABLED; tertiary 'Not the same person'; reject result Banner info 'Kept separate' / 'The records stay separate. The old app balance stays on hold until the client calls.'
- **Actual:** Partial state should disable Match; no per-field table.
- **Re-checked 19 Oct:** match.tsx:58,68 no per-field Old/New table with Same/Different/Missing badges; 'Match' never disabled in partial. Heading/reject copy tracked separately in N-STF-21.
- **Code:** `app/staff/customers/[id]/match.tsx:58, 68`
- **Fix:** 1. API (legacy match detail route used by app/staff/customers/[id]/match.tsx): return per-field comparison `fields: [{ field: 'phone'|'name'|'email'|'balance', old, new, verdict: 'same'|'different'|'missing' }]` and `partial = fields.some(f => f.verdict !== 'same' && f.field !== 'balance')`. 2. apps/mobile/src/app/staff/customers/[id]/match.tsx:40-80: replace the two cards + sameName banner with a compare table (3 columns: label caption, old caption, new caption + Badge), headline title-md 'Same person?' + body intro; partial -> warning Banner and `disabled={partial || reason.trim().length < 3}` on the match button labelled 'Match these accounts'; reject button tertiary 'Not the same person'. 3. Server: refuse POST resolve 'confirmed' when partial unless an override reason is given (409 'The phone numbers differ. Call the client first.').
- **Done when:** Staff test: partial comparison -> 'Match these accounts' disabled and 'Only partly the same' shown; all Same -> enabled. API test: confirm on partial -> 409.

### NG-ST-21

**Phone action buttons stack after the whole form** · Medium · Round 2 (still open)

- [ ] **Status:** partly fixed: Editors, services, FAQ, rules, clinic, gift settings, push, request detail, lists and import use the fixed footer (tablet: aside card). Left: the STF-25 redeem CTA still sits inside the picked card.
- **Screens:** STF-03/06/16/42
- **Design:** canvas/STF-03.dc.html, STF-06.dc.html, STF-16.dc.html, STF-24.dc.html, STF-25.dc.html (bottom bar), canvas/TAB-01.dc.html
- **Expected:** On phones the editor actions are a fixed bottom bar: secondary 'Save draft' + 'Publish' (or 'Submit'), always visible above the inset, not stacked after the whole form (TAB layouts keep the right-hand column). Same for STF-24 request actions, STF-25 CTA and STF-31/32 'Save settings'.
- **Actual:** Save/Publish passed as aside instead of a fixed footer.
- **Re-checked 19 Oct:** StaffScreen.tsx:56-61 aside stacked after form; EntityEditScreen/services pass actions as aside; footer prop unused by editors (also STF-24 actions, STF-25 CTA). apps/mobile/src/staff/EntityEditScreen.tsx:55 and settings/rules.tsx:99, push.tsx aside: actions after the form on phones (StaffScreen.tsx:56-61); only import/index uses footer.
- **Code:** `staff/StaffScreen.tsx:56-61`
- **Fix:** 1. apps/mobile/src/staff/EntityEditScreen.tsx:55: on phone (`!tablet`, use the same hook StaffScreen uses) pass `<EditorActions/>` + extraActions through StaffScreen `footer` (row of two buttons, flex 1 each) and keep only preview + facts in `aside`; on tablet keep them in aside. 2. Same change in services/[id] screen (useServiceEditor) and app/staff/settings/rules.tsx:99, push.tsx (aside Button), requests/[id].tsx actions, ValueFinder confirm CTA (redeem.tsx), gift-cards/settings.tsx, home-layout.tsx. 3. StaffScreen.tsx:56-61 unchanged (footer already supported).
- **Done when:** Staff test (phone width): STF-03 'Save draft' and 'Publish' are rendered inside the StaffScreen footer (testID 'staff-footer'); on tablet width they are in the aside column.

### NG-ST-22

**No Placement section; templates don't prefill; preview ignores unsaved edits** · Medium · Round 2 (still open)

- [x] **Status:** fixed — Template chips prefill from GET campaign-templates (asks before replacing edits), caption, "Own offer"; Placement section (Show on Home "Slot n of 2", Send a push message); preview shows the unsaved form (D-N13-28).
- **Screens:** STF-06/07, TAB-02
- **Design:** canvas/STF-06.dc.html, canvas/STF-07.dc.html, canvas/TAB-02.dc.html
- **Expected:** STF-06: Template chips 'Halloween', 'Canada Day', 'Black Friday', 'Holidays', 'Own offer' with caption 'Fills in the image, wording and dates from last time. You can change everything.'; choosing one prefills from GET /v1/staff/campaign-templates/:template; FormSection 'Placement' with Switch 'Show on Home' / detail 'Slot 1 of 2' and Switch 'Send a push message' / 'Only to people who turned on offers'; STF-07/TAB-02 preview shows the unsaved edits.
- **Actual:** 
- **Re-checked 19 Oct:** campaigns/[id]/index.tsx:108-115 template chips only set template (no prefill, no caption 'Fills in the image, wording and dates from last time…', label 'Your own' vs 'Own offer'); no Placement switches (Show on Home 'Slot 1 of 2', Send a push message); preview.tsx:178 reads saved draft. 'Preview as' control tracked as N-STF-9.
- **Code:** `app/staff/campaigns/[id]/index.tsx:108-114 · preview.tsx:13-16`
- **Fix:** 1. apps/mobile/src/app/staff/campaigns/[id]/index.tsx:108-115: on chip press fetch `/v1/staff/campaign-templates/${k}` and `editor.setForm({ ...template, template: k })` (ask with a Dialog first if the form is dirty: 'Replace your text with the template?'); add the caption t('cmp.templateHint'); en key 'cmp.template.own' -> 'Own offer'. 2. Add FormSection 'Placement': Switch 'Show on Home' (detail 'Slot {n} of 2' from the home-layout view; on -> adds the campaign to the home layout draft after publish), Switch 'Send a push message' (on -> after publish route to /staff/push with opens=/offers/<id> prefilled). Persist as `placement: { home: boolean, push: boolean }` in the campaign draft (contract + API) and apply on publish in apps/api/src/staff/entities.ts. 3. app/staff/campaigns/[id]/preview.tsx:13-16/178: read the in-memory form - pass it through a small store (e.g. `previewDraft.set(form)` before router.push) or read the local edit copy useEntityEditor writes (AsyncStorage localKey(plural, id)) before the server draft.
- **Done when:** Staff test: tap 'Halloween' -> title/body/dates filled from the template endpoint; Placement switches render with 'Slot 1 of 2'; edit title then open preview -> preview shows the edited title. API test: publish with placement.home -> campaign appears in home layout.

### NG-ST-23

**Redeem flow states missing** · Medium · Round 2 (still open)

- [x] **Status:** fixed — "Choose what to use" with Use 1 / Use amount, Using / Left after rows with the policy line, Amount due + "Not enough on the card" + "Use $40 and take the rest", done AsyncStatus "Session used" with RED- reference and "Next client".
- **Screens:** STF-25
- **Design:** canvas/STF-25.dc.html (state=found/notenough/done)
- **Expected:** STF-25 'Redeem at the desk': search field 'Leila K. · (604) 555-0199'; ListGroup 'Choose what to use' with rows 'SQT, 4 sessions' / '2 of 4 left · expires Mar 2027' value 'Use 1' and 'Gift card NB-7K2Q' / 'Balance $100' value 'Use amount'; found: BookingSummary rows 'Using' '1 SQT session', 'Left after' '1 of 4', policy 'The client sees this in Wallet right away.' + button 'Use 1 session'; notenough: subtitle 'Balance $40 · needed $210', value 'Use $40', Banner warning 'Not enough on the card' / 'The gift card has $40. Take $40 from it and the other $170 by card at the desk.', button 'Use $40 and take the rest'; done: AsyncStatus success 'Session used' reference 'RED-2041' + secondary 'Next client'.
- **Actual:** No "not enough" state; done lacks reference and Next client.
- **Re-checked 19 Oct:** ValueFinder.tsx: no notenough Banner ('Not enough on the card' … 'Use $40 and take the rest'), no 'Choose what to use' list with 'Use 1'/'Use amount' values, no BookingSummary (Using / Left after, 'The client sees this in Wallet right away.'), done is a Card 'Receipt' (:89-97) not AsyncStatus 'Session used' with reference and 'Next client'.
- **Code:** `staff/ValueFinder.tsx:58, 89-97, 148`
- **Fix:** 1. apps/mobile/src/staff/ValueFinder.tsx: (a) header the picker list t('redeem.choose')='Choose what to use' with values 'Use 1' (package) / 'Use amount' (balance); (b) after picking show BookingSummary (components) rows Using / Left after computed from qty, policy line (NG-ST-10); (c) amount field: add 'Amount due' input; if due > balance show the notenough Banner with `t('redeem.notEnough', { have: money(bal), rest: money(due - bal) })` and CTA 'Use {have} and take the rest' (redeems the balance); (d) replace the receipt Card (:89-97) with `<AsyncStatus state='success' title={pkg ? t('redeem.doneSession') : t('redeem.doneAmount')} reference={result.reference}>` and a secondary 'Next client' button that clears q/result/picked. 2. API: return the redemption `reference` (RED-xxxx) from POST /v1/staff/redemptions (wallet/routes.ts ~:930; generate with ref('RED') and store it on the ledger line).
- **Done when:** Staff test: pick package -> 'Using 1 SQT session' / 'Left after 1 of 4'; due $210 on a $40 card -> 'Not enough on the card'; confirm -> 'Session used' with a RED- reference and 'Next client' resets the screen. API test: redemption response has reference /^RED-/.

### NG-ST-24

**Other state and copy gaps** · Medium · Round 2 (still open)

- [ ] **Status:** partly fixed: (a) GiftCard face + voided banner, (b) done AuditEntry from request history, (c) closure overlap is a warning banner, (d) "Check match" badge and "Possible old-app match" banner, (e) Contact details group, (f) policy history as AuditEntry, (g) periods and StatTiles, (h) STF-39 affects lists, (i) Services performed. Left in (d): old-app-only rows, there is no searchable old-app list (Q-4-5).
- **Screens:** STF-10/18/24/26/27/31/33/37/39, TAB-04
- **Design:** canvas/STF-18.dc.html, STF-24.dc.html (mode=handoff/inapp, done), STF-31.dc.html, STF-26.dc.html, STF-27.dc.html, STF-10.dc.html, STF-33.dc.html, STF-37.dc.html, STF-39.dc.html, STF-22.dc.html, TAB-04.dc.html
- **Expected:** Sub-points: (a) STF-18 shows the GiftCard face (amount/balance, recipient 'Sara M.', status, code 'NB-7K2Q-94', Sample) and voided Banner danger 'Card voided' / 'Voided 25 Sep by Naz. $100 refunded to the buyer’s card. Code NB-7K2Q-94 no longer works.'; (b) STF-24 done adds an AuditEntry 'Naz moved it in Fresha to Tue 6 Oct, 10:00 and marked the request done' (handoff) / 'approved and moved to Tue 6 Oct, 10:00' (in-app); (c) STF-31 holiday closure overlap is a WARNING Banner 'Closure overlaps bookings' / '3 visits are booked on 24 Dec. Closing doesn’t cancel them; contact each client first.' (not the green saved notice); (d) STF-26 rows with a possible old-app match show Badge warning 'Check match' and old-app-only people '(778) 555-0123 · old app, not matched'; STF-27 shows Banner warning 'Possible old-app match' / 'An old-app account with the same name may be hers. Check before she signs in.' with action 'Check the match' -> STF-28; (e) STF-10 has ListGroup 'Contact details': 'Phone and text', 'Hours' ('Not set'), 'Reply time' ('1 business day') and Banner warning 'Clinic hours are missing' / 'Clients see “Hours to be confirmed” until you add them.'; (f) STF-33 history uses AuditEntry ('Naz published Refund v2', '12 Sep 2026'), not ISO facts; (g) STF-37 Period 'This month' / 'Last month' / 'Year', four StatTiles 'Bookings started', 'Bookings completed', 'Gift cards sold', 'Packages sold' with change and bars, Badge 'Sample numbers', ListGroup 'Campaign results'; (h) STF-39 ConfirmDialog lists what it affects, e.g. archive: '2 booked visits keep it', 'Old links show “no longer offered”', 'Packages that include it stay usable'; restore: 'Comes back as a draft, not live'; and 'This is recorded in the audit log.'; (i) TAB-04/STF-22 professional editor has FormSection 'Services performed'.
- **Actual:** STF-18 no GiftCard face; STF-24 done not audited; STF-31 overlap notice in green banner; STF-26/27 match cases not surfaced; STF-10 no contact group; STF-33 ISO history; STF-37 wrong periods, no StatTiles; STF-39 affects never filled; TAB-04 services performed missing.
- **Re-checked 19 Oct:** STF-10: no 'Contact details' group (Phone and text, Hours, Reply time) (support-content/index.tsx:31-49); STF-24 done: no AuditEntry ('Naz moved it in Fresha … and marked the request done') (requests/[id].tsx:130); STF-26: no 'Check match' warning badge / 'old app, not matched' row (customerRowSchema has no match info); STF-27 legacy: ListRow 'Old app account check' instead of warning Banner 'Possible old-app match' + 'Check the match' (customers/[id]/index.tsx:73-77). STF-18 ListRows not GiftCard (gift-cards/[id].tsx:59-65); STF-31 overlap only as success notice (ops.ts:78-84, SettingsChrome.tsx:37); STF-33 history = ISO facts (entities.ts:352-355); STF-37 periods week/month/all (contracts staffOps.ts:286) and ListRows; STF-39 EntityList.tsx:135 passes no affects. Same TAB-04 gap on STF-22: no "Services performed" section.
- **Code:** `see reviewer notes`
- **Fix:** 1. (a) apps/mobile/src/app/staff/gift-cards/[id].tsx:59-65: render `<GiftCard amount balance recipient status code sample />` (components/Wallet.tsx) above the rows; voided -> Banner with voidedAt/voidedBy/refundCents (add to giftView in apps/api/src/wallet/routes.ts ~:1040 from the audit row and refunds). 2. (b) apps/mobile/src/app/staff/requests/[id].tsx:130: after done, show the latest AuditEntry for `request:<id>` (fetch /v1/staff/audit?item=request:<id>), and make the API write the audit with action text 'moved it in Fresha to {when} and marked the request done' when bookingMode is handoff. 3. (c) apps/api/src/staff/ops.ts:78-84 return `warning` separately from `notice`; staff/SettingsChrome.tsx:37 render `warning` as Banner tone='warning' title t('rules.overlapTitle')='Closure overlaps bookings'. 4. (d) packages/contracts customerRowSchema: add `match: 'none'|'check'|'oldOnly'`; API customers list computes it from legacy match status; app/staff/customers/index.tsx shows `<Badge tone='warning'>Check match</Badge>` / subtitle '· old app, not matched'; customers/[id]/index.tsx:73-77 replace the ListRow with the warning Banner + action Button 'Check the match' -> match screen. 5. (e) app/staff/support-content/index.tsx:31-49: add ListGroup t('sc.contact')='Contact details' with the three rows from settings (phone masked, hoursLabel or 'Not set', supportReplyTime) linking to STF-31; warning Banner when clinicHours is null. 6. (f) apps/api/src/staff/entities.ts:352-355 policies facts -> return versions as audit-style entries {actor, action: `published ${label}`, at}; render with AuditEntry in the policy editor. 7. (g) packages/contracts staffOps.ts:286 period enum -> ['this_month','last_month','year'] (API reports route computes ranges in clinic tz, returns change vs previous period and 6 bars); app/staff/reports.tsx renders StatTile x4 (NG-DS-18) + 'Sample numbers' badge + 'Campaign results' ListGroup. 8. (h) apps/mobile/src/staff/EntityList.tsx:135: compute affects per kind (archive: booked visits count from the row/facts, 'Old links show “no longer offered”', 'Packages that include it stay usable' for services; restore: 'Comes back as a draft, not live') and pass `affects` to ConfirmDialog; make ConfirmDialog render the list with info icons and the audit caption. 9. (i) app/staff/professionals/[id].tsx: add FormSection 'Services performed' with a checklist of services saving `services: string[]` on the professional draft (contract + API).
- **Done when:** Staff tests per sub-point: STF-18 renders GiftCard and 'Card voided'; STF-31 overlap shows a warning Banner 'Closure overlaps bookings'; STF-26 row shows 'Check match'; STF-10 shows 'Contact details'; STF-37 renders 4 StatTiles and period options This month/Last month/Year; STF-39 archive dialog lists '2 booked visits keep it'. API tests for reports periods and customers match field.

### NG-ST-26

**Skeleton forever on load error** · Medium · Round 2 (still open)

- [x] **Status:** fixed — Shared StaffLoad (error Banner + Try again) on home layout, media, FAQ, team member and import review.
- **Screens:** STF-34/36/38/40/42
- **Design:** canvas/STF-34.dc.html, STF-36.dc.html, STF-38.dc.html, STF-40.dc.html, STF-42.dc.html
- **Expected:** STF-34/36/38/40/42: a failed load shows the standard error Banner ('Something went wrong' / 'Please try again.') with a secondary sm 'Try again' (retry), never an endless Skeleton.
- **Actual:** 
- **Re-checked 19 Oct:** home-layout.tsx:51/101, media.tsx:62-69, services/[id]/faq.tsx:21-27, team/[id].tsx:29, import/review.tsx:43 render Skeleton with no error branch.
- **Code:** `home-layout.tsx:51 · media.tsx:62 · services/[id]/faq.tsx:21-27 · team/[id].tsx:29 · import/review.tsx:43`
- **Fix:** 1. Add a shared `StaffLoad({ query, children, skeleton })` in apps/mobile/src/staff/StaffScreen.tsx (or reuse ContentGate's error branch): data -> children; isError -> Banner tone danger with action Button variant secondary size sm t('error.retry') onPress query.refetch(); else skeleton. 2. Use it in app/staff/home-layout.tsx:51/101, app/staff/media.tsx:62-69, app/staff/services/[id]/faq.tsx:21-27, app/staff/team/[id].tsx:29, app/staff/import/review.tsx:43.
- **Done when:** Staff test for each of the five screens: mock the GET to 500 -> 'Something went wrong' and 'Try again' rendered; pressing retry refetches.

### NG-ST-3

**A mistyped date silently keeps the old date** · Medium · Round 2 (still open)

- [x] **Status:** fixed — Campaign and promo dates report validity; a mistyped date blocks Save draft / Publish / Submit through EntityEditScreen `blocked`.
- **Screens:** STF-06, STF-20
- **Design:** canvas/STF-06.dc.html (Dates, DateTimeRange), canvas/STF-20.dc.html (Dates)
- **Expected:** STF-06/STF-20 Dates (DateTimeRange 'Starts'/'Ends', 'Times are Pacific Time (PT), the clinic's time zone'): a mistyped date shows its field error and Save draft / Publish / Submit are disabled until it is fixed - never silently keep the old date (same rule as STF-35 Push, ST-4).
- **Actual:** The ST-4 fix was applied to Push only; Save/Publish stay enabled.
- **Re-checked 19 Oct:** campaigns/[id]/index.tsx:120-121 WallTimeField without onValidity; field shows error but Save/Publish stay enabled and keep the old date. apps/mobile/src/app/staff/promo-codes/[id].tsx:60-61 WallTimeField without onValidity; Save/Publish stay enabled.
- **Code:** `app/staff/campaigns/[id]/index.tsx:120-121 · promo-codes/[id].tsx:60-61`
- **Fix:** 1. apps/mobile/src/app/staff/campaigns/[id]/index.tsx:120-121 and app/staff/promo-codes/[id].tsx:60-61: add `const [startOk, setStartOk] = useState(true); const [endOk, setEndOk] = useState(true);` and pass `onValidity={setStartOk}` / `onValidity={setEndOk}` to the two WallTimeFields. 2. Add a `blocked?: boolean` prop to EntityEditScreen (staff/EntityEditScreen.tsx) forwarded to EditorActions (staff/EditorChrome.tsx) where `off = editor.readOnly || … || blocked` disables Save draft, Publish and Submit. 3. Pass `blocked={!startOk || !endOk}` from both screens. 4. Also onChange: stop ignoring null (`v && editor.setForm(...)` at campaigns:120) - keep the old value only while the field shows its error.
- **Done when:** Add apps/mobile/src/navigation/staffOps.test.tsx 'a mistyped campaign date disables Save and Publish': type '32 Oct' into Ends -> field error shown, Save draft and Publish disabled; fix it -> enabled. Same for promo codes.

### NG-ST-4

**Network failure on save shows "Offline: read only" while online** · Medium · Round 2 (still open)

- [x] **Status:** fixed — problemOf: a network error while online is "failed" (Couldn’t save the draft), only a real offline device is "offline"; api.test covers both.
- **Screens:** STF-03/06
- **Design:** canvas/STF-03.dc.html (state=savefailed, state=offline), canvas/STF-06.dc.html
- **Expected:** STF-03/STF-06: a failed save while online shows Banner danger 'Couldn’t save the draft' / 'Your edits are kept on this phone. Try again; nothing was published.'; only a real offline device shows Banner offline 'Offline: read only' / 'You can read this, but changes wait until you’re back online.'
- **Actual:** problemOf maps network errors to offline; the savefailed banner never shows.
- **Re-checked 19 Oct:** staff/api.ts:60 network → 'offline'; EditorChrome shows 'Offline: read only' after any failed request.
- **Code:** `staff/api.ts:60 · staff/EditorChrome.tsx:41-45`
- **Fix:** 1. apps/mobile/src/staff/api.ts:60 problemOf: `if (error.code === 'network') return { kind: onlineManager.isOnline() ? 'failed' : 'offline', message: null };` (import onlineManager from @tanstack/react-query). 2. useEntityEditor.ts already forces 'offline' when online === false, so the offline banner still appears on a real outage. 3. Confirm the 'failed' branch in EditorChrome.tsx:51-55 shows t('stf.saveFailed')/t('stf.saveFailedBody').
- **Done when:** apps/mobile/src/staff/api.test.ts: problemOf(new ApiError('network', null, null)) with onlineManager online -> kind 'failed'; offline -> 'offline'. Editor test: mocked fetch rejection while online -> 'Couldn’t save the draft' shown, 'Offline: read only' not shown.

### NG-ST-5

**Settings 400s hide the server reason** · Medium · Round 2 (still open)

- [x] **Status:** fixed — Error envelope `field`; settings show "Check the highlighted fields" with the server sentence, the field marks it (Maximum "Must be more than the minimum"), local check too; failed copy for settings no longer claims edits are kept on the phone.
- **Screens:** STF-17/31/32
- **Design:** canvas/STF-17.dc.html (state=invalid, state=savefailed), canvas/STF-31.dc.html, canvas/STF-32.dc.html
- **Expected:** STF-17 invalid: the server's reason shows next to the field - Maximum (CAD) error 'Must be more than the minimum' and the 'Custom amount' FormSection error 'Check range'; STF-31/32 likewise show the server sentence. The generic save-failed copy ('edits are kept on this phone') is used only for a real failure and must be true for settings screens.
- **Actual:** Falls to "Couldn't save… edits kept on this phone", which is also untrue.
- **Re-checked 19 Oct:** apps/mobile/src/staff/SettingsChrome.tsx:29-33 any non-conflict/offline/refused problem (incl. invalid) shows "Couldn’t save the draft"; STF-17 invalid needs inline "Must be more than the minimum".
- **Code:** `staff/SettingsChrome.tsx:176-179`
- **Fix:** 1. apps/mobile/src/staff/SettingsChrome.tsx:29-33: add a branch `problem === 'invalid' ? <Banner tone='danger' title={t('stf.checkFields')}>{message ?? t('error.body')}</Banner>` before the generic one ('stf.checkFields': 'Check the highlighted fields'). 2. API: make settings validation errors carry the field: in the settings PUT handlers (apps/api/src/staff/routes.ts / ops.ts) throw `new HttpError(400, 'validation_failed', 'Must be more than the minimum', { field: 'gift.customRangeCAD.1' })`; add `field?: string` to ErrorEnvelope in packages/contracts and to ApiError.info in apps/mobile/src/api/client.ts. 3. useSettingsSave.ts: expose `field` from problemOf; gift-cards/settings.tsx shows `error={s.field === 'gift.customRangeCAD.1' ? s.message : undefined}` on Maximum. Also validate locally: max <= min -> inline 'Must be more than the minimum' and Save disabled. 4. Settings screens don't keep edits on the phone: use 'stf.saveFailedSettings': 'Your changes are still on this screen. Try again; nothing was saved.' in SettingsBanners.
- **Done when:** staffOps.test.tsx: STF-17 with max 20 < min 25 -> 'Must be more than the minimum' under Maximum and Save disabled; server 400 with field -> same inline error, no 'kept on this phone' text. API test: PUT gift settings with max<min -> 400 with error.field.

### NG-ST-6

**Publish/Submit stay disabled after fixing missing fields until Save draft** · Medium · Round 2 (still open)

- [x] **Status:** fixed — Publish / Submit are disabled by the blocker list only until the person edits; Publish saves first and opens the confirm only when nothing is missing any more.
- **Screens:** STF-03/06/16
- **Design:** canvas/STF-03.dc.html (missing state), canvas/STF-16.dc.html (state with 'Some details are missing')
- **Expected:** STF-03/06/16/20/22: once the person fills the missing fields (e.g. '2 things missing' / 'Add a duration and alt text for the photo before you publish.'), Publish (Owner) / Submit (Editor) are enabled without first pressing Save draft; publishing saves first and the server re-checks.
- **Actual:** Both use the last saved server missing list.
- **Re-checked 19 Oct:** EditorChrome.tsx:111,117 disable Publish/Submit on server s.missing from last save. apps/mobile/src/staff/EditorChrome.tsx:112,118 (file lines 255,261) disable on server s.missing from the last save (STF-16/20/22).
- **Code:** `staff/EditorChrome.tsx:56-60, 112, 118`
- **Fix:** 1. apps/mobile/src/staff/EditorChrome.tsx:112 and :118: change the disabled rule to `off || (!editor.dirty && !!s?.missing.length)` (Publish) and `off || s?.state === 'review' || (!editor.dirty && !!s?.missing.length)` (Submit). publish()/submit() already call saveIfNeeded(), which returns the fresh `missing` list; if it is still non-empty, keep the Banner and do not open the confirm dialog (check `editor.service.missing` after save in the onPress before setConfirming(true)). 2. Optional: compute a client-side missing list for services (duration, photo alt) in useServiceEditor to show the count live.
- **Done when:** staffOps.test.tsx: service with missing duration -> Publish disabled; type a duration (dirty) -> Publish enabled; press -> PUT draft then publish call order.

### NG-ST-7

**Pause/Resume/End throw away unsaved edits** · Medium · Round 2 (still open)

- [x] **Status:** fixed — useEntityEditor.action saves unsaved edits first and posts the saved version.
- **Screens:** STF-06
- **Design:** canvas/STF-06.dc.html, canvas/STF-05.dc.html (view=menu)
- **Expected:** STF-06 campaign actions (STF-05 menu: 'Pause', 'End now', 'Duplicate', 'Archive') never discard unsaved edits.
- **Actual:** action() posts base.version and replaces the form.
- **Re-checked 19 Oct:** useEntityEditor.ts action() posts base.version and apply() replaces the form, discarding unsaved edits.
- **Code:** `staff/useEntityEditor.ts:142-146`
- **Fix:** 1. apps/mobile/src/staff/useEntityEditor.ts:142-146 action(): `const saved = editor.dirty ? await saveIfNeeded() : base; if (!saved) return null;` then post with `saved.version`; after `apply(next)` keep any local form fields that are newer (call mergeDraft if needed). 2. Alternatively, if saving first is undesirable, show a Dialog 'Save your changes first?' with 'Save and pause' / 'Cancel' in campaigns/[id]/index.tsx before calling action('pause'|'resume'|'end').
- **Done when:** staffOps.test.tsx: edit the campaign title (dirty), press Pause -> PUT draft sent before /pause, and the new title is still in the form after the response.

### NG-ST-8

**Campaign header shows the wrong lifecycle state** · Medium · Round 2 (still open)

- [x] **Status:** fixed — Entity view carries `phase`; the editor header PublishState shows Live / Scheduled / Paused / Ended.
- **Screens:** STF-06
- **Design:** canvas/STF-06.dc.html, canvas/STF-05.dc.html (PublishState live/scheduled/expired)
- **Expected:** Campaign header PublishState shows the lifecycle phase: 'Live', 'Scheduled', 'Paused', 'Ended'/'Expired' (STF-05 list: live / scheduled / expired), not the content state.
- **Actual:** Paused reads "Not bookable"; scheduled and ended read "Live".
- **Re-checked 19 Oct:** EntityEditScreen.tsx:73 <PublishState state={s.state}/> without phase.
- **Code:** `staff/EntityEditScreen.tsx:73`
- **Fix:** 1. apps/mobile/src/staff/EntityEditScreen.tsx:73: `<PublishState state={s.state} phase={s.phase ?? null} />` - the list row schema in packages/contracts/src/staffOps.ts:104 already has `phase`; make sure the single-entity view returned to the editor carries it too - if not, add `phase` to the entity view in apps/api/src/staff/entities.ts for campaigns (scheduled when starts_at > now, ended when ends_at <= now, paused when paused, else live). 2. Make sure Governance.tsx PUB has tones for each phase (scheduled info, paused warning, ended neutral).
- **Done when:** staffOps.test.tsx: paused campaign editor header reads 'Paused'; future campaign 'Scheduled'; ended 'Ended'.

### N-DS-10

**Push tablet: no audience choice, no Save draft, preview not a notification mock** · Low · Round 3 (new)

- [x] **Status:** fixed — Audience control, Save draft, notification-style preview (plum app tile, "Nano Beauty · now", text) and Save draft | Schedule.
- **Screens:** TAB-06
- **Design:** canvas/TAB-06.dc.html, renders/light/TAB-06.webp
- **Expected:** Audience SegmentedControl "Everyone opted in" / "Past facial clients" with "1,240 people · only those who turned on offers"; Message as two columns (Text with n/110, Opens); aside preview styled as a notification (32px plum app tile, "Nano Beauty · now", text) and actions [Save draft] [Schedule].
- **Actual:** Audience is a Banner with the count only; single Schedule button; preview is a plain Card with label/body/caption. (When control: NG-ST-12.)
- **Code:** `apps/mobile/src/app/staff/push.tsx:62-90`
- **Fix:** Add the audience SegmentedControl if the API supports a second audience (else document it), render the preview row with a 32x32 radius 8 surfaceBrand tile + caption strong "Nano Beauty · now" + caption text on surfaceMuted radius 18, and add a secondary Save draft (or document that push has no drafts).
- **Done when:** Board state matches (role=Owner): screenshot vs canvas/TAB-06.dc.html, renders/light/TAB-06.webp; logic changes covered by a test.
- **Related:** N-SEL-14, NG-ST-12

### N-DS-11

**Import review tablet: count tiles in the main column and no table** · Low · Round 3 (new)

- [x] **Status:** fixed — Tablet: StatTiles and the duplicates banner move to the aside; rows are a table card (Service, Category, Price, Time, Status) on a muted header row.
- **Screens:** TAB-07
- **Design:** canvas/TAB-07.dc.html, renders/light/TAB-07.webp
- **Expected:** Main: filter chips then a table card (header row on surface-muted: Service, Category, Price, Time, Status; rows body-semibold name, caption cells, status Badge). Aside: three StatTiles (New, Changed, Duplicates) + warning Banner "Resolve duplicates first", then Save draft | Publish {n} / Submit.
- **Actual:** Tiles (Card + caption + headline number) sit above the chips in the main column; rows are ListRows with category/detail subtitle and a Badge below; aside holds only banner + stacked buttons.
- **Code:** `apps/mobile/src/app/staff/import/review.tsx:92-158`
- **Fix:** On useTablet(): move the tiles into the aside (amount-size values), and render rows as a 5-column flex row table (flex 2 / 1.2 / 1 / 90 / 130) with a muted header row; keep the phone layout.
- **Done when:** Board state matches (all): screenshot vs canvas/TAB-07.dc.html, renders/light/TAB-07.webp; logic changes covered by a test.

### N-DS-9

**Rules aside copy differs from TAB-05** · Low · Round 3 (new)

- [x] **Status:** fixed — Aside "What changes" with the board sentence and the "Used by BKG, VIS, PAY" info banner; Save rules full width in the aside card; sections two per row on tablets; Sample badge.
- **Screens:** TAB-05
- **Design:** canvas/TAB-05.dc.html, renders/light/TAB-05.webp
- **Expected:** Aside card: overline "What changes", body "New bookings use these rules. Visits already booked keep the rules they were booked under." and info Banner "Used by BKG, VIS, PAY — Customers read these values on booking, visits and payment screens. Nothing is hard-coded."; second card full-width "Save rules"; main: 2x2 grid of FormSections (Booking, Payment methods, Deposit, Approvals) with a Sample badge.
- **Actual:** Aside card overline "Summary" with three computed lines and a "Changes apply to new bookings only…" caption; no banner; save button not full width; main is one stacked column.
- **Code:** `apps/mobile/src/app/staff/settings/rules.tsx:81-99, apps/mobile/src/i18n/en.ops.ts:342-347`
- **Fix:** Retitle to "What changes", use the board sentence, add the info Banner, make the save button fullWidth inside its own Card; on tablet lay the sections out two per row (after FormSection/SettingRow exist, NG-DS-18).
- **Done when:** Board state matches (role=Owner): screenshot vs canvas/TAB-05.dc.html, renders/light/TAB-05.webp; logic changes covered by a test.

### N-SEL-10

**Professional edit: consent banner and visibility copy** · Low · Round 3 (new)

- [x] **Status:** fixed — Warning banner "Photo consent missing" with the board body (no pronoun, D-N13-34); "Photo consent on file" / "Signed form, kept by the clinic", "Show in the app" / "Hidden professionals can’t be chosen when booking", "Short bio".
- **Screens:** STF-22
- **Design:** canvas/STF-22.dc.html (state=consent)
- **Expected:** Consent state: Banner warning "Photo consent missing" body "Maria hasn’t confirmed she agrees to her photo in the app. You can save a draft, but not publish."; Switch "Photo consent on file" detail "Signed form, kept by the clinic"; Switch "Show in the app" detail "Hidden professionals can’t be chosen when booking"; field "Short bio".
- **Actual:** A warning Badge "Photo consent missing" at the top plus the server-missing banner after save; switch labels "Signed photo and profile consent on file" / "Shown to customers" (no detail); label "Bio".
- **Code:** `apps/mobile/src/app/staff/professionals/[id].tsx:30-48, apps/mobile/src/i18n/en.ops.ts:115-119`
- **Fix:** Replace the Badge with the board warning Banner when (photo||bio) && !consent; use the board switch labels/details and "Short bio".
- **Done when:** Board state matches (consent, ready): screenshot vs canvas/STF-22.dc.html (state=consent); logic changes covered by a test.

### N-SEL-11

**Clinic info: no "Text line" field** · Low · Round 3 (new)

- [x] **Status:** fixed — `textLine` in clinic settings and the PUT; Phone and Text line side by side; SupportContext texts the text line when set.
- **Screens:** STF-31
- **Design:** canvas/STF-31.dc.html
- **Expected:** Address and contact: Address, Phone and Text line side by side, Parking.
- **Actual:** Address, Phone, Parking, Support reply time; no text-line number (clinic schema has none).
- **Code:** `apps/mobile/src/app/staff/settings/clinic.tsx:48-51, packages/contracts/src/staffOps.ts:134-140`
- **Fix:** Add `textLine` (nullable phone) to clinic settings/contracts and the PUT; render it beside Phone. If texts always go to the same number, document it in deviations.md instead.
- **Done when:** Board state matches (all): screenshot vs canvas/STF-31.dc.html; logic changes covered by a test.

### N-SEL-13

**Policies: list intro and Sample-text warning missing** · Low · Round 3 (new)

- [x] **Status:** fixed — List intro, "Sample text" warning while the policy is sample (entity `sample`), "What changed (for the history)", title "Policies".
- **Screens:** STF-33
- **Design:** canvas/STF-33.dc.html (view=list, editor)
- **Expected:** List intro "Customers see the live version. Older versions stay in the history."; editor Banner warning "Sample text" / "Wording comes from the clinic and its lawyer. This is sample text."; field "What changed (for the history)"; StaffBar title stays "Policies".
- **Actual:** No intro; no sample warning; label "What changed (shown in the history)"; editor title "Policy".
- **Code:** `apps/mobile/src/app/staff/policies/index.tsx:9, apps/mobile/src/app/staff/policies/[id].tsx:1-50, apps/mobile/src/i18n/en.ops.ts:120, 125`
- **Fix:** Pass an intro `header` to EntityList; show the warning Banner while the policy row is `sample`; fix the label; title "Policies".
- **Done when:** Board state matches (list, editor): screenshot vs canvas/STF-33.dc.html (view=list, editor); logic changes covered by a test.

### N-SEL-15

**Media: empty state, upload icon, rights tone and status labels** · Low · Round 3 (new)

- [x] **Status:** fixed — EmptyState image "No photos yet" + body, Upload photo (upload-simple) in the footer, danger rights banner, tile status "Ready" / "Alt text"; the upload shows "Uploading {name}" without a made-up percentage.
- **Screens:** STF-36
- **Design:** canvas/STF-36.dc.html (state=empty, uploading, rights)
- **Expected:** EmptyState icon="image" "No photos yet" body "Upload photos once and pick them in services, offers and profiles. JPG or PNG, 1,050 px wide or more."; Button icon="upload-simple" "Upload photo" at the bottom; uploading tile "Uploading prp-before.jpg" with progress; rights Banner tone danger; tile status "Ready" / "Alt text".
- **Actual:** EmptyState icon="eye" with title only; intro text always shown and says "pick them in services" only; Button icon arrow-square-out at the top with a loading label; rights Banner tone warning; status Badge "Live"/"Draft".
- **Code:** `apps/mobile/src/app/staff/media.tsx:53-66, 111, 121-125, apps/mobile/src/i18n/en.ts:531`
- **Fix:** Use EmptyState icon="image" with the board body (move the intro into it); add upload-simple/image to Icon.tsx; Banner tone="danger"; label usable media "Ready" and missing-alt "Alt text" (warning). Grid/progress tile is NG-DS-18 MediaTile/ImagePicker.
- **Done when:** Board state matches (empty, uploading, rights, library): screenshot vs canvas/STF-36.dc.html (state=empty, uploading, rights); logic changes covered by a test.

### N-SEL-17

**Team member: banner titles, badge tone and roles visibility** · Low · Round 3 (new)

- [ ] **Status:** partly fixed: Invited: warning badge, "Invite not accepted yet" / "Sent {date}…", roles shown as RoleBadges, Remove access; Removed: neutral "Access removed" with date and who, roles listed for Give access again. Left: an invite's roles can't be edited (no API for it).
- **Screens:** STF-38
- **Design:** canvas/STF-38.dc.html (state=invited, removed)
- **Expected:** Invited: Badge warning "Invited"; Banner info "Invite not accepted yet" / "Sent {date}. The link works for 7 days."; roles editable with Save roles + Remove access. Removed: Banner "Access removed" / "Removed {date} by {name}. Her past actions stay in the audit log."; roles still listed; "Give access again".
- **Actual:** Badge tone info; Banner titles "Invited"/"No access" with generic bodies (no dates or who); roles list and Save only for active members; invited shows "Cancel invite".
- **Code:** `apps/mobile/src/app/staff/team/[id].tsx:55-88`
- **Fix:** Badge tone warning; board titles with invitedAt/removedAt/removedBy (add to teamMemberSchema); show the roles list in all states (read-only when removed). Resend/Give access again remain NG-ST-25-open.
- **Done when:** Board state matches (invited, removed): screenshot vs canvas/STF-38.dc.html (state=invited, removed); logic changes covered by a test.
- **Related:** NG-ST-25-open

### N-SEL-18

**Editors cannot archive although the board shows the Editor archive dialog** · Low · Round 3 (new) · confidence: Likely

- [x] **Status:** not a bug: owner decision D-QA-19 (Q-4-1) — archiving stays with the Owner (publish role); Editors delete never-published drafts only. Deviations row "STF Editors archive".
- **Screens:** STF-39
- **Design:** canvas/STF-39.dc.html (role=Editor)
- **Expected:** STF-39 role=Editor shows the same "Archive 12D HIFU?" dialog, reached from the dots-three menu.
- **Actual:** EntityList offers Archive/Restore only with the publish permission; the API requires content.publish / *.publish for archive/restore.
- **Code:** `apps/mobile/src/staff/EntityList.tsx:97-109, apps/api/src/staff/routes.ts:397, 410`
- **Fix:** Confirm with the owner whether Editors may archive (D36). If not, add a deviations.md row; if yes, allow archive with the draft permission (or route it through approvals).
- **Done when:** Board state matches (role=Editor): screenshot vs canvas/STF-39.dc.html (role=Editor); logic changes covered by a test.

### N-SEL-19

**FAQ editor: Sample badge, FAQBlock preview and Add question style** · Low · Round 3 (new)

- [x] **Status:** fixed — Sample badge while the service is sample, FAQBlock "Shown on {name}" preview, one "Question n (editing)" section with SimpleTextEditor (400), Add question tertiary with plus.
- **Screens:** STF-40
- **Design:** canvas/STF-40.dc.html
- **Expected:** Badge sample "Sample answers · clinic to approve"; FAQBlock "Shown on 12D HIFU" previewing all answers; one FormSection "Question 3 (editing)" with SimpleTextEditor (max 400); Button tertiary icon="plus" "Add question".
- **Actual:** faq.sample key exists but is never rendered; plain caption "Shown on {name}"; every question is an editable Card; Button secondary icon pencil-simple.
- **Code:** `apps/mobile/src/app/staff/services/[id]/faq.tsx:39-56, apps/mobile/src/i18n/en.ts:478`
- **Fix:** Render SampleBadge with t("faq.sample") while the service is sample; show the FAQBlock component (already exported) titled t("faq.shownOn") as the preview, tap a question to edit it in a single section; Add question tertiary with plus icon.
- **Done when:** Board state matches (all): screenshot vs canvas/STF-40.dc.html; logic changes covered by a test.

### N-SEL-2

**Header row: PublishState detail and "Preview as a customer" eye button missing** · Low · Round 3 (new)

- [x] **Status:** fixed — StaffScreen `headerRight`: PublishState + relative "Saved n min ago" + outline eye on editors, settings ("Owner only"), home layout and push.
- **Screens:** STF-16, STF-17, STF-20, STF-22, STF-31, STF-32, STF-33, STF-34, STF-35, STF-40
- **Design:** renders/light/STF-16.webp, STF-17.webp, STF-34.webp
- **Expected:** Under the StaffBar, a row with "‹ Back" left and PublishState (e.g. Draft "Saved 1 min ago", Live "Owner only") plus an outline IconButton eye "Preview as a customer" linking to the customer screen (WAL-07, WAL-08, OFR-03, TRT-06, SUP-01, BKG-05, ACC-11, Main, TRT-05).
- **Actual:** Back link sits alone; editors show PublishState + "Saved <medium date, short time>" (absolute) in the content; settings screens show no state; the preview is a summary Card in the aside (deviation only documented for STF-03).
- **Code:** `apps/mobile/src/staff/StaffScreen.tsx:44-50, apps/mobile/src/staff/EntityEditScreen.tsx:73-79, apps/mobile/src/app/staff/gift-cards/settings.tsx:25, apps/mobile/src/app/staff/settings/rules.tsx:99`
- **Fix:** Give StaffScreen a `headerRight` slot rendered on the back-link row; pass PublishState with a relative "Saved {n} min ago" detail and an IconButton icon="eye" label="Preview as a customer" variant="outline" that pushes the customer route. Settings screens pass PublishState live + detail "Owner only". If the summary card stays, add a deviations.md row for all these screens.
- **Done when:** Board state matches (all): screenshot vs renders/light/STF-16.webp, STF-17.webp, STF-34.webp; logic changes covered by a test.

### N-SEL-20

**Import file step: heading, file row and duration banner tone** · Low · Round 3 (new)

- [x] **Status:** fixed — "Import from Fresha" heading, file-arrow-up row "47 rows · uploaded just now" + Change, matched-column badges (success / danger "Not matched"), warning "Duration isn’t matched".
- **Screens:** STF-41
- **Design:** canvas/STF-41.dc.html (state=missing)
- **Expected:** Heading "Import from Fresha"; file row icon file-arrow-up, subtitle "47 rows · uploaded just now", value "Change"; matched columns shown with success Badge (check) / danger "Not matched"; missing: Banner warning "Duration isn’t matched" / "Choose which column holds the duration, or set it later for each service."
- **Actual:** No heading; row icon receipt, subtitle "47 rows", no "Change"; mapping as chip rows; duration Banner tone info titled "Duration (min) isn’t matched".
- **Code:** `apps/mobile/src/app/staff/import/index.tsx:66-94`
- **Fix:** Add the heading; ListRow icon file-arrow-up (add to Icon.tsx), value "Change"; show the matched column as a Badge per field (tap to change via chips/sheet); duration Banner tone="warning" with title "Duration isn’t matched".
- **Done when:** Board state matches (mapped, missing): screenshot vs canvas/STF-41.dc.html (state=missing); logic changes covered by a test.

### N-SEL-21

**Import review: back label, conflicts footer, reference and row links** · Low · Round 3 (new)

- [x] **Status:** fixed — Back "‹ Columns", unresolved duplicates = one footer "Resolve n duplicates" that filters to them, published AsyncStatus with "IMP-000n" and secondary Open services, rows with a match open STF-03.
- **Screens:** STF-42
- **Design:** canvas/STF-42.dc.html (state=conflicts, published)
- **Expected:** Back "‹ Columns"; conflicts: footer primary "Resolve 7 duplicates" replaces Save/Publish; published: AsyncStatus with reference "IMP-0003" and secondary "Open services"; each row opens STF-03.
- **Actual:** Back "‹ Import"; conflicts keep Save draft + disabled Publish with a warning banner; no reference; "Open services" primary; rows not tappable.
- **Code:** `apps/mobile/src/app/staff/import/review.tsx:40, 75-82, 94-113, 139`
- **Fix:** Back label "Columns"; when counts.unresolved>0 show a single Button that filters to Duplicates; pass a job reference (e.g. IMP-000n from the import id/sequence) to AsyncStatus `reference`; Open services variant secondary; make rows with a serviceId open /staff/services/[id].
- **Done when:** Board state matches (conflicts, published, review): screenshot vs canvas/STF-42.dc.html (state=conflicts, published); logic changes covered by a test.

### N-SEL-3

**List chrome differs: SegmentedControl filters, inline action buttons, generic search, New button at top with pencil icon** · Low · Round 3 (new)

- [x] **Status:** fixed — Chip filters, per-list search placeholders, dots-three sheets, footer create buttons with plus, "Add professional".
- **Screens:** STF-15, STF-19, STF-21, STF-33
- **Design:** canvas/STF-15.dc.html, STF-19.dc.html, STF-21.dc.html
- **Expected:** Chip row (All/Live/Draft/Archived; Active/Scheduled/Used up/Archived; All/Visible/Hidden/Archived) with check on selected; SearchField "Search packages" / "Search codes" / "Search professionals"; each row ends with PublishState + IconButton dots-three "More actions for {name}" opening STF-39; full-width primary Button icon="plus" "New package" / "New code" / "Add professional" pinned at the bottom.
- **Actual:** SegmentedControl labelled "All"; placeholder "Search"; tertiary text buttons "Archive"/"Restore"/"Delete draft" under each row; "New package" etc. at the top with icon pencil-simple (plus, dots-three not in the icon set); STF-21 button says "New professional".
- **Code:** `apps/mobile/src/staff/EntityList.tsx:73-83, 95-109, apps/mobile/src/i18n/en.ops.ts:40, 113, apps/mobile/src/components/Icon.tsx:66-110`
- **Fix:** Add plus and dots-three (and upload-simple, image, megaphone, paper-plane-tilt, file-arrow-up, arrows-down-up used by these boards) to Icon.tsx. In EntityList render filters as a horizontal Chip row, take a `searchPlaceholder` prop, replace the inline buttons with an IconButton dots-three (accessibilityLabel t("stf.more",{name})) that opens an action sheet leading to the ConfirmDialog, and render the create Button in StaffScreen `footer` with icon="plus". STF-21 label "Add professional".
- **Done when:** Board state matches (all): screenshot vs canvas/STF-15.dc.html, STF-19.dc.html, STF-21.dc.html; logic changes covered by a test.
- **Related:** N-STF-2, N-STF-3, N-STF-4

### N-SEL-6

**Gift-card settings: no up-front offline read-only, wrong labels and saved copy** · Low · Round 3 (new)

- [x] **Status:** fixed — Offline is read only from the start (useSettingsSave), "Save settings", notice "New purchases use these settings.", Expiry as a locked row with the staff copy.
- **Screens:** STF-17
- **Design:** canvas/STF-17.dc.html (state=offline, saved)
- **Expected:** Offline: Banner "Offline: read only" and "Save settings" disabled. Button "Save settings". Saved: Banner success "Saved" / "New purchases use these settings." Expiry shown as a locked SettingRow "Expiry" detail "BC law: gift cards can’t expire" locked "Always off".
- **Actual:** No useIsOnline check (fields and Save stay enabled until a request fails); button "Save"; notice "Cards already sold keep the amount and terms they were bought with."; expiry is an info Banner.
- **Code:** `apps/mobile/src/app/staff/gift-cards/settings.tsx:26-46, apps/api/src/staff/ops.ts:120`
- **Fix:** Mirror clinic.tsx: `const ro = useIsOnline() === false`, pass problem ro?"offline" and disable fields/Save. Button t("gift.saveSettings")="Save settings". Server notice "New purchases use these settings." Render expiry as a locked row with the board copy (after fixing the gift.noExpiry key collision, NG-ST-2).
- **Done when:** Board state matches (offline, ready): screenshot vs canvas/STF-17.dc.html (state=offline, saved); logic changes covered by a test.

### N-SEL-8

**Promo edit: field-level errors and labels** · Low · Round 3 (new)

- [x] **Status:** fixed — Percent over 100 is a field error and blocks saving, Code editable only before the first save with the server's "Already used by “…”. Pick another.", "Amount", "Per person" / "Total uses", used-up and ended codes read "Expired".
- **Screens:** STF-20, STF-19
- **Design:** canvas/STF-20.dc.html (state=invalid, duplicate)
- **Expected:** Value field error "A percent can’t be more than 100"; Code field in the editor with error "Already used by “Halloween 2025”. Pick another."; Discount type options "Percent"/"Amount" under label "Type"; Limits section "Per person"/"Total uses"; Linked campaign optional text field. List: used-up codes show PublishState "Expired".
- **Actual:** >100% only appears after Save as the generic "1 things missing" banner; Code is read-only in the editor (taken check only in the create dialog: "That code is already used. Pick another."); options "Percent"/"Dollars off"; labels "Total uses (optional)", "Uses per person"; used-up phase badge reads "Used up".
- **Code:** `apps/mobile/src/app/staff/promo-codes/[id].tsx:38-56, 64-69, apps/mobile/src/app/staff/promo-codes/index.tsx:41-43, apps/mobile/src/staff/Governance.tsx:10-20`
- **Fix:** Validate percent ≤ 100 on the client and pass `error` to the Value TextField; rename option to "Amount", labels "Per person"/"Total uses". Use the server message "Already used by “{name}”. Pick another." in the create dialog. Map phase used up/ended to the design "Expired" label (or document).
- **Done when:** Board state matches (invalid, duplicate, all): screenshot vs canvas/STF-20.dc.html (state=invalid, duplicate); logic changes covered by a test.

### N-SEL-9

**Professionals list: footnote, Paused label and service count missing** · Low · Round 3 (new)

- [x] **Status:** fixed — "[Title to confirm] · 4 services" from the server, hidden people read "Paused" (phase), footnote under the list.
- **Screens:** STF-21
- **Design:** canvas/STF-21.dc.html
- **Expected:** Rows "[Title to confirm] · 4 services"; hidden person shows PublishState "Paused"; caption "Paused means hidden from the app. Booked visits keep the name."
- **Actual:** Subtitle "Title to confirm · hidden · no profile consent" (no service count); hidden state renders "Not bookable" (warning prohibit); no caption.
- **Code:** `apps/api/src/staff/entities.ts:286-287, apps/mobile/src/staff/Governance.tsx:28`
- **Fix:** Professional subtitle: "{title} · {n} services" (count services listing the professional); liveState hidden → "paused" (add to PublishState union/labels); add the caption under the list for the All/Visible/Hidden filters.
- **Done when:** Board state matches (all): screenshot vs canvas/STF-21.dc.html; logic changes covered by a test.

### N-STF-1

**Staff home tiles: wrong icons where the board glyph exists, wrong radius/count colour, extra gift tile** · Low · Round 3 (new)

- [x] **Status:** fixed — One "Gift cards" tile → STF-17, FAQ tile, tile radius.md and padding 10/8/10/10, counts in ink-display.
- **Screens:** STF-01
- **Design:** canvas/STF-01.dc.html, renders/light/STF-01.webp
- **Expected:** Board icons: Categories sliders-horizontal, Rules gear, Policies shield-check, Media image, Import file-arrow-up, Services list-checks, Approvals list-checks, Campaigns megaphone, Reports chart-bar, Redeem hand-coins, Customers users, Requests tray; tile radius 14 (radius.md), padding 10/8/10/10, count in ink-display. Owner Selling has ONE 'Gift cards' tile -> STF-17.
- **Actual:** Categories uses check-square and Rules uses sliders-horizontal (swapped: sliders-horizontal is the Categories glyph), Policies seal-check although shield-check is in the set, Media eye, Import archive, Services sparkle, Approvals check-circle; tile radius.lg (20), padding 12, count default ink; two tiles 'Gift cards' (/staff/gift-cards, not a board) and 'Gift card settings' (STF-17).
- **Code:** `apps/mobile/src/app/staff/index.tsx:23-65, apps/mobile/src/app/staff/index.tsx:82, apps/mobile/src/app/staff/index.tsx:148, apps/mobile/src/components/Icon.tsx:65-128`
- **Fix:** Use sliders-horizontal for Categories, shield-check for Policies (both already in ICONS); add phosphor gear, image, file-arrow-up, list-checks, megaphone, chart-bar, hand-coins, users, tray, note-pencil to components/Icon.tsx (any phosphor icon may be added, D-N12-C8 only covers glyphs that are missing) and use the board names. Tile: borderRadius radius.md, padding 10/8/10/10, count Text tone inkDisplay. Make the Selling 'Gift cards' tile open /staff/gift-cards/settings (STF-17) and drop the second tile, or document the extra gift-card list tile in docs/deviations.md.
- **Done when:** Board state matches (all): screenshot vs canvas/STF-01.dc.html, renders/light/STF-01.webp; logic changes covered by a test.

### N-STF-12

**Value lookup: search is a TextField + Find button and value rows lack board detail** · Low · Round 3 (new)

- [x] **Status:** fixed — SearchField with search on Enter, value rows "$100 of $100 · for Sara M." / "2 left · expires Mar 2027" / credit value "$25", hand-coins button.
- **Screens:** STF-11
- **Design:** renders/light/STF-11.webp, renders/light/STF-11__state=reference.webp
- **Expected:** SearchField; value rows: 'Gift card NB-7K2Q' '$100 of $100 · for Sara M.' value 'Actions'; package '2 left · expires Mar 2027'; credit value '$25'; 'Redeem at the desk' button icon hand-coins.
- **Actual:** Labelled TextField 'Mobile number or gift code' + secondary 'Find' button; package subtitle '2/4 left', no expiry; gift rows show balance only; button icon wallet.
- **Code:** `apps/mobile/src/staff/ValueFinder.tsx:15, apps/mobile/src/staff/ValueFinder.tsx:85-88, apps/mobile/src/staff/ValueFinder.tsx:121-131, apps/mobile/src/staff/ValueFinder.tsx:135`
- **Fix:** Use SearchField (submit on enter); subtitles: gift '{balance} of {original} · for {recipient}', package '{remaining} left · expires {Mon YYYY}' (expiresAt is in the instrument), credit as value column; add hand-coins icon.
- **Done when:** Board state matches (phone / reference): screenshot vs renders/light/STF-11.webp, renders/light/STF-11__state=reference.webp; logic changes covered by a test.

### N-STF-13

**Audit entries name items from their ID slug, not the item's real name** · Low · Round 3 (new)

- [x] **Status:** fixed — Audit entries show `itemName` from the server; the id slug is only the fallback.
- **Screens:** STF-12
- **Design:** canvas/STF-12.dc.html
- **Expected:** 'Naz published 15% off laser packages' — the item's current name.
- **Actual:** auditItemName strips the id ('service:svc_new_service_3e48' → 'Treatment · New service'); a renamed service still reads 'New service' and promo/policy names follow the id, not the title.
- **Code:** `apps/mobile/src/staff/readable.ts:23-30, apps/mobile/src/app/staff/audit.tsx:47-55`
- **Fix:** Have GET /v1/staff/audit return itemName (join the current name/title per item type, fall back to the slug) and show it; keep auditItemName only as fallback.
- **Done when:** Board state matches (all): screenshot vs canvas/STF-12.dc.html; logic changes covered by a test.
- **Related:** ST-24, NG-ST-other

### N-STF-14

**Team list: roles as text instead of RoleBadge; Invited badge tone and date** · Low · Round 3 (new)

- [x] **Status:** fixed — RoleBadge per role, warning "Invited" + "invited {date}", error Banner with Try again.
- **Screens:** STF-13
- **Design:** renders/light/STF-13.webp
- **Expected:** Each member row shows RoleBadge(s); invited member has warning Badge 'Invited' and caption '… · invited 23 Sep'.
- **Actual:** Roles joined as text in the subtitle ('Owner + Editor'); Invited Badge tone info, no invite date; on load error the Skeleton stays and a title-only Banner appears at the bottom.
- **Code:** `apps/mobile/src/app/staff/team/index.tsx:53-67, apps/mobile/src/app/staff/team/index.tsx:97, apps/mobile/src/components/Badge.tsx:63`
- **Fix:** Render <RoleBadge role> per role under the name; Badge tone 'warning' for Invited plus 'invited {date}' (add invitedAt to teamMemberSchema if missing); replace the Skeleton with the error Banner + Retry on error.
- **Done when:** Board state matches (all): screenshot vs renders/light/STF-13.webp; logic changes covered by a test.

### N-STF-15

**No-permission screen title and back button variant** · Low · Round 3 (new)

- [x] **Status:** fixed — StaffBar title is the section the person tried (kept by StaffScreen), Back to staff home tertiary full width.
- **Screens:** STF-14
- **Design:** renders/light/STF-14.webp
- **Expected:** StaffBar title is the screen the person tried to open (e.g. 'Campaigns'); 'Back to staff home' tertiary full width.
- **Actual:** StaffBar title 'No permission'; back button variant secondary, not full width.
- **Code:** `apps/mobile/src/app/staff/denied.tsx:94-97`
- **Fix:** Pass the origin screen title as a param to /staff/denied (goDenied can include it) and use it as the StaffBar title (fallback 'No permission'); Button variant tertiary fullWidth.
- **Done when:** Board state matches (all): screenshot vs renders/light/STF-14.webp; logic changes covered by a test.

### N-STF-16

**Count strings have no singular form ('1 things missing', 'Last 1 days')** · Low · Round 3 (new)

- [x] **Status:** fixed — t() picks `.one` variants via Intl.PluralRules for `{count}`; singular keys added ("1 thing missing", "Today · 1 appointment", "Last 24 hours", …); keys.test covers it.
- **Screens:** STF-01, STF-03, STF-04, STF-12, STF-23, STF-24
- **Design:** canvas/STF-03.dc.html, canvas/STF-12.dc.html
- **Expected:** Correct singular/plural copy.
- **Actual:** t() only substitutes {count}: '{count} things missing', '{count} questions', '{count} treatments', 'Last {days} days' (SPANS includes 1), 'Today · {count} appointments', '{count} past visits', '{count} of your drafts are waiting' all print plural for 1.
- **Code:** `apps/mobile/src/i18n/index.ts:7-9, apps/mobile/src/i18n/en.ts:389, apps/mobile/src/i18n/en.ts:446, apps/mobile/src/i18n/en.ts:450, apps/mobile/src/i18n/en.ts:481, apps/mobile/src/i18n/en.ts:505, apps/mobile/src/i18n/en.ops.ts:158, apps/mobile/src/i18n/en.ops.ts:174, apps/mobile/src/app/staff/audit.tsx:15`
- **Fix:** Add a plural helper using Intl.PluralRules (e.g. t with {count} selecting key.one / key.other) and add '.one' variants for these keys ('1 thing missing', 'Last day' / 'Last 24 hours', '1 appointment', '1 past visit', '1 of your drafts is waiting').
- **Done when:** Board state matches (count = 1): screenshot vs canvas/STF-03.dc.html, canvas/STF-12.dc.html; logic changes covered by a test.
- **Related:** NG-ST-other

### N-STF-20

**Customer profile order and contact rows differ; clinical-notes caption missing** · Low · Round 3 (new)

- [x] **Status:** fixed — Visits (Next + Past visits count) → Value (icons) → Contact (Messages, Account "App account · offers on"), clinical-notes caption.
- **Screens:** STF-27
- **Design:** renders/light/STF-27.webp
- **Expected:** Order: name (+Sample badge), contact caption, Visits ('Next: …' row and 'Past visits' with count), Value (rows with icons), Contact (Messages, Account 'App account · offers on · text on'), caption 'Clinical notes stay in the clinic’s records system, not in this app.'
- **Actual:** Value before Visits; all visits listed individually; offers shown as a Badge instead of the Account row; value rows have no icons; caption missing.
- **Code:** `apps/mobile/src/app/staff/customers/[id]/index.tsx:68-99`
- **Fix:** Reorder to Visits → Value → Contact; summarise visits as Next + Past visits count; add the Account row in the Contact group and the clinical-notes caption; icons per value kind.
- **Done when:** Board state matches (full): screenshot vs renders/light/STF-27.webp; logic changes covered by a test.

### N-STF-21

**Account match: missing heading/intro, reject state and button labels** · Low · Round 3 (new)

- [x] **Status:** fixed — "Same person?" + intro, "Match these accounts" primary / "Not the same person" tertiary, "Kept separate" banner after a reject, "Matched" after a match.
- **Screens:** STF-28
- **Design:** renders/light/STF-28.webp, renders/light/STF-28__state=reject.webp
- **Expected:** Title 'Same person?', body 'Compare the old app record with the new one. Only match if you’re sure.'; buttons 'Match these accounts' (primary) / 'Not the same person' (tertiary); reject: info Banner 'Kept separate' / 'The records stay separate. The old app balance stays on hold until the client calls.'
- **Actual:** Only the case reference caption; buttons 'It’s the same person' / 'Not the same person' (secondary); after a decision only 'Status: {Humanized status}'.
- **Code:** `apps/mobile/src/app/staff/customers/[id]/match.tsx:40-42, apps/mobile/src/app/staff/customers/[id]/match.tsx:64-78, apps/mobile/src/i18n/en.ops.ts:213-214`
- **Fix:** Add the heading and intro, rename match.confirm to 'Match these accounts' and make reject tertiary; when decision is rejected show the 'Kept separate' Banner (and a success banner for confirmed) instead of the status line.
- **Done when:** Board state matches (match / reject): screenshot vs renders/light/STF-28.webp, renders/light/STF-28__state=reject.webp; logic changes covered by a test.

### N-STF-5

**Archived service rows lack 'Archived {date} · N visits kept'; restore note above the list** · Low · Round 3 (new)

- [x] **Status:** fixed — Archived rows "Archived 2 Sep · 2 visits kept" (server `keptVisits`), restore caption under the list.
- **Screens:** STF-02
- **Design:** renders/light/STF-02__view=archived.webp
- **Expected:** Archived rows subtitle 'Archived 2 Sep · 2 visits kept'; caption 'Restore brings a service back as a draft.' below the list.
- **Actual:** Archived rows show category · price; caption is rendered above the list.
- **Code:** `apps/mobile/src/app/staff/services/index.tsx:95-106`
- **Fix:** For state archived, build the subtitle from the archive date (server archivedAt; add to staffServiceRowSchema if absent) and kept-visit count; move the restore caption after the ListGroup.
- **Done when:** Board state matches (view=archived): screenshot vs renders/light/STF-02__view=archived.webp; logic changes covered by a test.

### N-STF-7

**Service edit header and copy differ: Badge instead of PublishState, absolute 'Saved' time, price types, Editor banner title, FAQ summary** · Low · Round 3 (new)

- [x] **Status:** fixed — Header PublishState + relative saved + eye, price types Fixed / From / Range / Consult (Per unit only for a service already priced so), Editor title "You’re submitting a price change", FAQ "n questions · edit in FAQ editor".
- **Screens:** STF-03
- **Design:** renders/light/STF-03.webp, renders/light/STF-03__state=draft.webp, renders/light/STF-03__role=Editor.webp
- **Expected:** PublishState state=draft detail 'Saved 2 min ago' + outline eye IconButton 'Preview as a customer'; price types Fixed/From/Range/Consult; Editor draft banner title 'You’re submitting a price change'; FAQ summary '3 questions · edit in FAQ editor'.
- **Actual:** Plain Badge (tone info for draft) and 'Saved Oct 19, 2026, 2:30 p.m.' formatted in the device zone; options Fixed/From/Range/Per unit/Consultation; price banner title 'Price change' for Editors too; FAQ subtitle '{count} questions'.
- **Code:** `apps/mobile/src/app/staff/services/[id]/index.tsx:16, apps/mobile/src/app/staff/services/[id]/index.tsx:73-78, apps/mobile/src/app/staff/services/[id]/index.tsx:166, apps/mobile/src/staff/EditorChrome.tsx:90-94, apps/mobile/src/i18n/en.ts:451-470`
- **Fix:** Use <PublishState state={s.state}/> plus a relative 'Saved {n} min ago' caption (clinic zone for absolute fallback); label consultation 'Consult' (keep Per unit only if documented in deviations.md); give Editors the title 'You’re submitting a price change' (new key); FAQ subtitle '{count} questions · edit in FAQ editor'.
- **Done when:** Board state matches (ready / draft): screenshot vs renders/light/STF-03.webp, renders/light/STF-03__state=draft.webp, renders/light/STF-03__role=Editor.webp; logic changes covered by a test.

### N-STF-8

**Categories: move is inline chips (not a Sheet), rename copy differs, New category styling, no error state** · Low · Round 3 (new)

- [x] **Status:** fixed — Row sheet (Rename, Move its treatments, Archive / Delete / Restore), "Move {name} to…" sheet with Now / Current, "Rename “{name}”" with the board helper, New category tertiary + plus, error Banner with retry. Concerns view not built (Q-4-4).
- **Screens:** STF-04
- **Design:** renders/light/STF-04__state=move.webp, renders/light/STF-04__state=rename.webp
- **Expected:** state=move: Sheet 'Move 12D HIFU to…' with ListGroup (current row subtitle 'Now', value 'Current', others with chevron); rename TextField 'Rename “Skin tightening”' helper 'Customers see the new name right away after publishing'; 'New category' tertiary with plus.
- **Actual:** Move is a list of Chip rows rendered under the blocked banner; rename Dialog titled 'Rename', field 'Category name', helper 'Customers see the new name right away.'; 'New category' is a primary button with pencil-simple; if the categories query fails a Skeleton shows forever.
- **Code:** `apps/mobile/src/app/staff/taxonomy.tsx:82-89, apps/mobile/src/app/staff/taxonomy.tsx:91-113, apps/mobile/src/app/staff/taxonomy.tsx:115-127, apps/mobile/src/i18n/en.ts:485-489`
- **Fix:** Open a Sheet per treatment (title t('cat.move',{name})) listing categories as ListRows with the current one marked 'Now'/'Current'; rename field label 'Rename “{name}”' with the board helper; make 'New category' variant tertiary icon plus; add the error Banner with Retry like other lists.
- **Done when:** Board state matches (move / rename / list): screenshot vs renders/light/STF-04__state=move.webp, renders/light/STF-04__state=rename.webp; logic changes covered by a test.

### NG-ST-other

**Smaller drifts** · Low · Round 2 (still open)

- [x] **Status:** fixed — (a) IntField for whole numbers; (b) plurals; (c) clinic-zone dates; (d) STF-01 per role; (e) New opens an unsaved editor; (f) read-only notice for roles that can't edit categories (existing PermissionNotice copy); (g) inbox tones and "Waiting on client"; (h) STF-14 title; (i) row sheets; (j) relative "Saved" stamp; (k) STF-30 failed banner and email fallback, STF-36 copy; (l) real item names; (m) STF-03 header.
- **Screens:** Various
- **Design:** canvas/STF-01.dc.html (role=Owner/Editor/Front desk), STF-02.dc.html, STF-03.dc.html, STF-04.dc.html, STF-05.dc.html (view=menu), STF-12.dc.html, STF-14.dc.html, STF-15.dc.html, STF-19.dc.html, STF-29.dc.html, STF-30.dc.html (state=draft/sent/failed), STF-36.dc.html
- **Expected:** Sub-points: (a) whole-number fields (sessions, validity months, per-person/total limits, reminder hours) keep what is typed and show an inline error instead of snapping ('0' must not become empty); (b) counts are pluralised ('1 thing missing', '2 things missing', '1 appointment'); (c) staff dates are clinic-time-zone dates, not UTC `iso.slice(0,10)`; (d) STF-01 per role: non-Editors get the 'Today' tiles (headline count + caption: Visits, Requests, Inbox with icons calendar-check, tray, chat-circle-text); Editors get Banner info 'Submitted' / '2 of your drafts are waiting for the Owner.'; Front desk section 'Redeem' (hand-coins), 'Value lookup' (magnifying-glass), 'Customers' (users); Content section for non Front desk: Services (list-checks), Categories (sliders-horizontal), FAQ (question), Media (image), Import (file-arrow-up), Support text (note-pencil); (e) 'New' / 'New campaign' (icon plus) opens an empty editor and creates the server draft only on 'Save draft'; (f) STF-04 shows a read-only notice when the role can't edit categories; (g) badge tones/labels: STF-30 'New' primary, 'Waiting on client' info, 'Not sent' danger; STF-29/QueueItem 'Waiting on client'; (h) STF-14: StaffBar title is the section the person tried ('Campaigns'), PermissionNotice, tertiary full-width 'Back to staff home'; (i) list rows (STF-02/05/15/19): PublishState badge per row + IconButton dots-three 'More actions for {name}' opening a Sheet ('Pause', 'End now', 'Duplicate' / 'Reuse for next year: dates move forward', 'Archive' destructive); 'Import list' icon file-arrow-up; (j) 'Saved …' stamp in the clinic zone and in the PublishState detail ('Saved 2 min ago'); (k) STF-30: failed Banner danger 'Not delivered' / 'The text didn’t go through. Check the number or send by email instead.', after-send secondary button 'Mark as done' (sent) / 'Send by email instead' (failed), send button icon paper-plane-tilt 'Send reply'; STF-36 media: EmptyState icon image 'No photos yet' / 'Upload photos once and pick them in services, offers and profiles. JPG or PNG, 1,050 px wide or more.', Banner danger 'Rights not confirmed' / '{file} can’t be used until you confirm the clinic owns it or has permission.'; (l) audit and approval item names come from the entity (real name), not the id slug; (m) STF-03 header row: PublishState with detail ('Saved 2 min ago') + outline IconButton eye 'Preview as a customer'.
- **Actual:** Whole-number fields snap; no plurals ("1 things missing"); UTC dates via iso.slice; STF-01 tiles vs role variants; New creates a server draft on tap; STF-04 no read-only notice; badge tones; STF-14 title; list copy; Saved stamp in device zone; ST-22 STF-30 and media copy/tone; ST-24 names from id slugs; STF-03 header badge.
- **Re-checked 19 Oct:** Spot-checked by lead auditor: code unchanged at abdfedb, still open.
- **Code:** `see reviewer notes`
- **Fix:** 1. (a) Add apps/mobile/src/staff/IntField.tsx (raw string state like MoneyField/ListTextField; `onValue(n|null, valid)`; error 'Enter a whole number'); replace `int()` in app/staff/packages/[id].tsx:17, promo-codes/[id].tsx:15 and settings/rules.tsx number inputs; '0' stays '0'. 2. (b) Add `tPlural(base, count, params)` to apps/mobile/src/i18n/index.ts (Intl.PluralRules('en-CA'), keys `${base}.one` / `${base}.other`); convert en.ts:450 'svc.missingTitle' ('1 thing missing' / '{count} things missing'), en.ops.ts:158 'today.appointments', :174 'req.pastVisits', :293/300 push counts, 'redeem.nSessions'. 3. (c) Replace `calendarDate(x.slice(0, 10))` with `clinicDate(x, tz)` in app/staff/customers/[id]/index.tsx:32, customers/index.tsx:23, inbox/[id].tsx:53, inbox/index.tsx:31; API apps/api/src/staff/entities.ts:352 policy facts format with the clinic tz. 4. (d) app/staff/index.tsx: build sections from me.roles per the board (tiles with counts from /v1/staff/summary or today: visits, requests, inbox open count); Editor banner using the summary's submitted-drafts count. 5. (e) app/staff/services/index.tsx:50-80 and staff/EntityList.tsx onCreate: push `/staff/<plural>/new` and let useEntityEditor/useServiceEditor treat id 'new' as a local-only form (POST on first save, then router.replace to the real id); never default visibility 'live' on create. 6. (f) app/staff/taxonomy.tsx: when !me.permissions.includes('content.draft') show `<Banner tone='info' title={t('stf.readOnly')}>{t('stf.readOnlyBody')}</Banner>` ('Read only' / 'Your role can see categories but not change them.') and hide rename/move/archive controls. 7. (g) app/staff/inbox/[id].tsx:51 Badge tones {new: 'primary', in_progress: 'warning', waiting: 'info', done: 'success'}, failed reply -> 'Not sent' danger; en.ops.ts:231 'inbox.status.waiting' -> 'Waiting on client' and :377 'inbox.waiting' -> 'Waiting on client'. 8. (h) app/staff/denied.tsx:18 title = section name from the permission (map permission -> 'Campaigns', 'Services', … ) and button 'Back to staff home' (t('stf.denied.back') = 'Back to staff home', variant tertiary fullWidth). 9. (i) staff/EntityList.tsx:94-110: row = ListRow + PublishState badge (phase for campaigns) + IconButton 'dots-three' label t('stf.moreActions', {name}) opening a Sheet with the actions (archive/delete/restore/pause/end/duplicate - duplicate calls the template endpoint); services list 'Import list' icon 'file-arrow-up', New icon 'plus'. 10. (j) staff/EntityEditScreen.tsx:75: `t('svc.savedAgo', { time: relativeClinicTime(s.updatedAt, tz) })` (clinic tz, 'Saved 2 min ago') passed as PublishState `detail`. 11. (k) app/staff/inbox/[id].tsx:66-95: failed delivery Banner tone danger t('inbox.notDelivered')='Not delivered' body 'The text didn’t go through. Check the number or send by email instead.'; after a send show secondary 'Mark as done' (or 'Send by email instead' when failed, switching channel to email); send Button icon 'paper-plane-tilt'; app/staff/media.tsx: EmptyState icon 'image' with the board body (update en.ts:531/534), rights Banner copy as above (NG-DS-18 MediaTile). 12. (l) API audit list and approvals: join the entity tables to return `itemName` (services.name, campaigns.title, packages.name, …) and use it in staff/readable.ts auditItemName fallback only when missing. 13. (m) EntityEditScreen.tsx:72-78 header: `<PublishState state phase detail={saved} />` + `<IconButton icon='eye' label={t('stf.previewAs')} variant='outline' onPress={openPreview} />` (preview route per entity). NOTE (lead auditor): any label or copy proposed here that is NOT on a board (e.g. "Waiting for the clinic" for NG-BV-18, read-only copy for STF-04 in NG-ST-other f) is a suggestion only. Ask the tech team in QA-QUESTIONS.md before shipping it.
- **Done when:** Tests: IntField.test.tsx ('0' stays '0', '1.5' shows 'Enter a whole number'); i18n tPlural test ('1 thing missing'); staff tests for STF-01 per role (Editor sees 'Submitted' banner; Front desk sees Redeem/Value lookup/Customers), STF-14 title 'Campaigns', STF-30 failed shows 'Not delivered' and 'Send by email instead', list row opens a 'More actions' sheet, 'New' does not POST until Save draft. Visual vs renders/light STF-01 (all roles), STF-02, STF-03, STF-04, STF-05 (menu), STF-14, STF-30 (draft/sent/failed), STF-36.

## Phase 5: Docs, decisions and handover records

### NG-DOC-1

**Missing handover records** · Medium · Round 2 (still open)

- [ ] **Status:** partly fixed: prompts/12-qa-fix-pass.md and 13 are listed in prompts/prompt-manifest.json (`qa_prompts`, the runner's 12-prompt order is unchanged); qa/2026-10-10/STATUS.md has one row per round-1 ID and every round-2/3 ID (generated from both FIX-BRIEFs) plus the owner answers D-QA-11…14 (also rows in DECISIONS.md); PROJECT_STATUS.md / IMPLEMENTATION_STATUS.md name NANO-12 and NANO-13 and drop fonts from the blockers. Left: Android run evidence — qa/2026-10-10/evidence/android-2026-10-19.md says honestly that no device run has happened yet; it is part of the QA gate.
- **Screens:** Handover
- **Design:** qa/2026-10-10/FIX-BRIEF.md (How to finish), DECISIONS.md
- **Expected:** Handover records complete: the NANO-12 prompt in the repo, a final per-ID status table and open-questions list, ST-25 / API-8 raised to the owner (now decided: D-QA-12, D-QA-14), IMPLEMENTATION_STATUS.md and PROJECT_STATUS.md updated, and evidence of the required Android run.
- **Actual:** prompts/12-qa-fix-pass.md never added to the repo; no final per-ID status table or open-questions list (commit message only); ST-25 and the API-8 assumption not raised to the owner; IMPLEMENTATION_STATUS.md / PROJECT_STATUS.md untouched; no evidence of the required Android run.
- **Re-checked 19 Oct:** Spot-checked by lead auditor: code unchanged at abdfedb, still open.
- **Code:** `repo root`
- **Fix:** 1. Add prompts/12-qa-fix-pass.md (copy of the NANO-12 prompt from the round-1 handover zip, qa/2026-10-10 brief references) and list it in prompts/prompt-manifest.json. 2. Create qa/2026-10-10/STATUS.md (or a section at the end of FIX-BRIEF.md) with one row per ID: id, status (fixed / partial / not a bug / deviation - see NG-DOC-9), commit, evidence (test name or screenshot). Include this round's NG-* items when done. 3. Add 'Open questions' to that file and record the owner answers of 19 Oct: D-QA-11 (prices), D-QA-12 (promo check-only, API-8 stays a documented deviation), D-QA-13 (BC tz), D-QA-14 (ST-25 in scope) - also as rows in DECISIONS.md. 4. IMPLEMENTATION_STATUS.md / PROJECT_STATUS.md: 'Last completed item' -> NANO-12 + this pass, brand fonts bundled (not 'await owner files'), remaining blockers. 5. Android run evidence: add qa/2026-10-10/evidence/android-<date>.md with device, build, and screenshots of HOM-02, WAL-13, STF-01 (or state honestly that it was not run).
- **Done when:** Files exist: prompts/12-qa-fix-pass.md, qa/2026-10-10/STATUS.md with every FIX-BRIEF id and every NG id; DECISIONS.md has D-QA-11..14 rows; PROJECT_STATUS.md mentions NANO-12. Reviewer check: `rg -c "NG-" qa/2026-10-10/STATUS.md` >= 98.

### NG-DOC-2

**Stale "optional fonts / system fallback" text** · Medium · Round 2 (still open)

- [x] **Status:** fixed — docs/development.md, README_START_HERE_FA.md, IMPLEMENTATION_STATUS.md, PROJECT_STATUS.md and REQUIREMENTS_TRACEABILITY.md now say the fonts are bundled and required; the 2026-10-06 font row in DECISIONS.md is marked superseded. IMPLEMENTATION_DECISIONS.md still carries the old wording, but it is protected source (CLAUDE.md, NANO-13 prompt) and D-QA-02 overrides it.
- **Screens:** D-QA-02
- **Design:** DECISIONS D-QA-02
- **Expected:** D-QA-02: brand fonts (Fraunces + Sora) are bundled and required everywhere; no doc may still say fonts are optional / owner-supplied with system fallback.
- **Actual:** docs/development.md:95-97, README_START_HERE_FA.md:13-15, IMPLEMENTATION_STATUS.md:15, PROJECT_STATUS.md:22, REQUIREMENTS_TRACEABILITY.md:23; DECISIONS.md:18 not marked superseded.
- **Re-checked 19 Oct:** Spot-checked by lead auditor: code unchanged at abdfedb, still open.
- **Code:** `docs + root md`
- **Fix:** 1. docs/development.md:95-97: replace the 'Fonts (optional, owner-supplied)…' bullet with 'Fonts: Fraunces and Sora are bundled in apps/mobile/assets/fonts (OFL); a failed load is an error in every build (D-N12-B1, D-QA-02).' 2. README_START_HERE_FA.md:13-15: rewrite the font note in Persian to say the fonts are included in the repo and required. 3. IMPLEMENTATION_STATUS.md:15: 'optional owner fonts with system fallback' -> 'brand fonts bundled (Fraunces, Sora)'. 4. PROJECT_STATUS.md:22: remove 'fonts' from the blockers list. 5. REQUIREMENTS_TRACEABILITY.md:23: 'Done (brand fonts await owner files)' -> 'Done (brand fonts bundled, D-QA-02)'. 6. DECISIONS.md:18 (2026-10-06 runtime font loading with fallback): append '— superseded by D-QA-02 / D-N12-B1 (fonts bundled, no fallback)'.
- **Done when:** `rg -n "optional.*font|fallback to system|await owner files|owner-supplied" docs *.md` returns nothing except the superseded note in DECISIONS.md.

### NG-DOC-3

**Outdated deviation rows remain** · Low · Round 2 (still open)

- [x] **Status:** fixed — Rows describing shipped work rewritten or removed (Imagery, ACC-03, ACC-04/05, STF-03, the old STF-04 row); every Revisit cell that pointed at a finished prompt now names the real remaining dependency; this pass's new rows are in (STF-25 receipt, STF-35 sent, STF-37 sample, STF-16 On sale, STF-04 concerns, VIS-07, VIS-05, WAL-01, WAL-02/03).
- **Screens:** D-QA-09
- **Design:** docs/deviations.md; DECISIONS D-QA-09
- **Expected:** D-QA-09: docs/deviations.md lists only differences that still exist.
- **Actual:** deviations.md:37, 51, 52, 59, 70 describe things that have since shipped.
- **Re-checked 19 Oct:** Spot-checked by lead auditor: code unchanged at abdfedb, still open.
- **Code:** `docs/deviations.md`
- **Fix:** 1. docs/deviations.md:37 (Imagery: 'Media storage arrives with STF-36') - STF-36 media shipped: reword to the current truth (bundled website photos still used as sample content until the clinic uploads its own; rights R07) or delete. 2. :51 (ACC-03 'delivery is NANO-09') - NANO-09 shipped: delete or keep only what still differs. 3. :52 (ACC-04/05 'receipts, reminders and offers appear once those features send them') - they now send: delete. 4. :59 (WEB-03/04 'the web page itself is NANO-11') and :70 (WAL-11/WEB-01 same) - pages shipped: remove the NANO-11 clause (see NG-API-7). 5. While there, fix :9 market:// (NG-FE-other k) and add the new rows created by this pass (HOM-03 rebook interval, VIS-01 'Waiting for the clinic', STF-25 no text receipt, API-8 check-only under D-QA-12).
- **Done when:** Reviewer reads each deviations.md row against the code; `rg -n "NANO-11|NANO-09|arrives with STF-36" docs/deviations.md` returns nothing stale.

### NG-DOC-5

**No in-repo mock data path** · Low · Round 2 (still open)

- [x] **Status:** fixed — `npm run mock:load` (scripts/load-mock-data.mjs, Node only, idempotent) creates the same people and value as the QA script through the API; the role grant and the known gift code use dev-only routes `/v1/dev/staff-role` and `/v1/dev/gift-code`, guarded like `/v1/dev/otp` (DEV_OTP_SINK, refused outside APP_ENV=development). docs/development.md and docs/docker.md document it. Run against the Docker stack on 2026-10-20: the first run created everything, the second skipped every step ("already there"), and `npm run reconcile` says the ledger reconciles.
- **Screens:** D-QA-06
- **Design:** DECISIONS D-QA-06; docs/development.md, docs/docker.md
- **Expected:** D-QA-06: sample/mock data can be loaded from inside the repo with one documented command (customers Maria/Leila, credit, gift card, package, scheduled gift, staff Owner/Editor/Front desk), not only via an external script and a manual SQL Owner grant.
- **Actual:** Wallet and staff test data come from a script outside the repo; docs give only an SQL Owner grant.
- **Re-checked 19 Oct:** Spot-checked by lead auditor: code unchanged at abdfedb, still open.
- **Code:** `docs/development.md:128 · docs/docker.md`
- **Fix:** 1. Port the external script (QA copy: test-setup/load_mock_data.py) into the repo as scripts/load-mock-data.mjs (Node, no Python dependency): same flow through the API (sign in via /v1/dev/otp, onboard, staff adjustments, package purchase + redemptions, gift from Leila with a known code, scheduled gift to Sara), plus the staff role grants via `docker compose exec db psql` or a dev-only API route `POST /v1/dev/staff-role` guarded like /v1/dev/otp (APP_ENV=development only). Idempotent (check before create). After NG-API-1, pass the gift code when redeeming unclaimed gifts. 2. package.json: `"mock:load": "node scripts/load-mock-data.mjs"`. 3. docs/development.md:128 and docs/docker.md: replace the lone SQL grant with 'Load sample data: `npm run mock:load` (stack up). Creates …' listing the accounts and phone numbers.
- **Done when:** On a fresh `docker compose -f compose.docker.yaml up -d`, `npm run mock:load` completes twice in a row without errors; signing in as (604) 555-0123 shows $40 credit, $95 gift card, package 3 of 6.

### NG-DOC-6

**Decision tables broken by blank lines** · Low · Round 2 (still open)

- [x] **Status:** fixed — The three blank lines in DECISIONS.md and the empty row and two blank lines in qa/2026-10-10/DECISIONS.md are gone; scripts/check-md-tables.mjs (run by `npm run check` via release:audit) fails on a split table.
- **Screens:** —
- **Design:** DECISIONS.md, qa/2026-10-10/DECISIONS.md
- **Expected:** Markdown decision tables render as one table each (no blank lines splitting them, no empty rows).
- **Actual:** Repo DECISIONS.md after G4 and E7; qa DECISIONS.md before D1 and F1, plus an empty row.
- **Re-checked 19 Oct:** Spot-checked by lead auditor: code unchanged at abdfedb, still open.
- **Code:** `DECISIONS.md · qa/2026-10-10/DECISIONS.md`
- **Fix:** 1. DECISIONS.md: delete the blank line at :145 (after the D-N12-G4 row, before D-N12-D1) and at :159 (after D-N12-E7, before D-N12-F1). 2. qa/2026-10-10/DECISIONS.md: delete the empty row `| | | | | |` at :30, and the blank lines at :58 (after D-N12-G4, before D-N12-D1) and :72 (after D-N12-E7, before D-N12-F1). 3. Add a tiny check to scripts/audit-coverage.mjs (or a new scripts/check-md-tables.mjs run in `npm run check`) that fails when a line starting with '|' is followed by a blank line and then another '| 20' row in DECISIONS files.
- **Done when:** Preview both files on GitHub/VS Code: each decisions table is continuous. `awk` check (blank line between two table rows) returns nothing.

### NG-DOC-7

**Wrong tz version in docs** · Low · Round 2 (still open)

- [x] **Status:** fixed — docs/docker.md and D-N12-C9 (both decision files) say Node 24.13 builds ship tz 2025b or 2025c, how to check (`node -p process.versions.tz`; this machine reports 2025c, so the brief's "2025b" is not universal), and that the rule covers API tests too (D-QA-13, D-N13-01).
- **Screens:** —
- **Design:** DECISIONS D-N12-C9, D-QA-13
- **Expected:** Docs state the real tz versions and the D-QA-13 rule: Node 24.13 bundles tz 2025b (not 2025c); Node 22.23 bundles 2026c; tests never depend on BC winter time (mobile AND API tests).
- **Actual:** docker.md and D-N12-C9 say Node 24.13 ships tz 2025c; it reports 2025b. C9 covers only the mobile test.
- **Re-checked 19 Oct:** Spot-checked by lead auditor: code unchanged at abdfedb, still open.
- **Code:** `docs/docker.md`
- **Fix:** 1. docs/docker.md:27-29: 'Node 24.13 (tz 2025c)' -> 'Node 24.13 (tz 2025b)'; add 'Check with `node -p process.versions.tz`.' 2. DECISIONS.md:130 and qa/2026-10-10/DECISIONS.md:43 (D-N12-C9): same version fix and extend the rule: 'applies to API tests too (wallet.test.ts), see D-QA-13'. 3. Add the D-QA-13 decision row (follow official tz data; BC permanent UTC-7 from Nov 2026; fixtures and tests use summer or non-BC instants).
- **Done when:** `rg -n "2025c" docs DECISIONS.md qa` returns nothing; DECISIONS.md has a D-QA-13 row.

### NG-DOC-9

**Statuses not fully honest** · Low · Round 2 (still open)

- [x] **Status:** fixed — qa/2026-10-10/FIX-BRIEF.md: API-8 is "not a bug: documented deviation D-N12-A2 … confirmed in D-QA-12", WEB-4 and WP-29 are "partially fixed" with what was left. In this brief the round-3a lines that rested on the fix pass's own assumption are now honest: N-BKG-10 "not a bug: via deviation" (asked Q-5-1), N-PAY-5 and N-PAY-8 "partly fixed" (Q-5-2).
- **Screens:** FIX-BRIEF
- **Design:** qa/2026-10-10/FIX-BRIEF.md
- **Expected:** FIX-BRIEF statuses use only the allowed values (open -> fixed / not a bug / partially fixed, per the brief's own instructions) and say when a fix relies on a deviation; WEB-4 and WP-29 are marked partial with what is left.
- **Actual:** "fixed as documented deviation" isn't an allowed status; WEB-4 and WP-29 ticked fixed but partial; several fixes rest on new deviations not mentioned in the status line.
- **Re-checked 19 Oct:** Agrees with this audit: WEB-4 and WP-29 are partially fixed (see 'previous').
- **Code:** `qa/2026-10-10/FIX-BRIEF.md`
- **Fix:** 1. qa/2026-10-10/FIX-BRIEF.md:457 'fixed as documented deviation' -> use the allowed status the brief defines (line ~36 lists them) e.g. 'not a bug (documented deviation D-N12-A2, confirmed by owner D-QA-12)'. 2. :1057 WEB-4 -> 'partially fixed: logo, brand fonts, gift design colour, WEB-03/04 copy and timeline open (NG-API-7)'. 3. WP-29 (:651-660) -> 'partially fixed: NTF-02/07/10 copy open (NG-WP-4, NG-WP-5, NG-WP-6)'. 4. Scan every '[x] **Status:** fixed' whose fix added a new docs/deviations.md row and append '(via deviation: <row>)'. 5. Once this pass lands, update the statuses to the final result and link STATUS.md (NG-DOC-1).
- **Done when:** `rg -n "fixed as documented deviation" qa/2026-10-10/FIX-BRIEF.md` -> none; WEB-4 and WP-29 status lines say 'partially fixed' with the remaining items.

## Final report

Use the CLAUDE.md completion format, plus `QA-REPORT.md` (QA-GATE §7): every ID here with its final status, the decisions you added, the questions you asked and their answers, and the filled-in `SCREEN-CHECKLIST.md` totals (FAIL = 0).
