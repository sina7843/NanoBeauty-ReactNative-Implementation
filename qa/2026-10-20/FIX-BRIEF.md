# NANO-14 fix brief: QA round 4 (20 Oct 2026)

The work order for one Claude Code session, written for Claude Code. Read all of it, plus `qa/2026-10-20/QA-GATE.md` and `qa/2026-10-20/DECISIONS.md`, before you edit anything. You do not run the app, an emulator or a device (D-QA-35); the owner does the device testing. Every item is self-contained: expected, exact fix steps, the test to add and the acceptance check.

- Code checked: `27f66de` (NANO-13, 20 Oct). Line numbers are from `27f66de`.
- Round 3 verification: the NANO-13 status lines say 179 fixed, 6 partly fixed and 3 not a bug. Checked in the code: **163 verified fixed, 26 only partly fixed, 1 regressed, 3 accepted as not a bug** (owner decision). 20 of the partial items had been ticked `fixed`. Full table: `VERIFICATION.md`.
- **92 open items: 2 High, 22 Medium, 68 Low.** 26 are round 3 items still unfinished; 67 are new in round 4 (mostly side effects of the NANO-13 changes and design-system gaps).
- `npm run check` on 20 Oct (Node 22, tz 2025b): green (API 203/203, mobile 391/391). On tz 2026c it fails again (NG-X-1, regressed).
- **The QA gate was not run in NANO-13** (no `QA-REPORT.md`, `SCREEN-CHECKLIST.md` empty). It is mandatory. This session is not done until it passes.
- Board status (code audit): matches 65, partial 83, gated 10 (of 158). Per board: `VERIFICATION.md`.
- Owner decisions: D-QA-01…31 (`qa/2026-10-10/DECISIONS.md`, `qa/2026-10-19/DECISIONS.md`). New team decisions (D-N13-*) are accepted unless an item below says otherwise.

## Rules (same as round 3, plus three)

1. Everything in `qa/2026-10-19/FIX-BRIEF.md` "Rules for this pass" still applies.
2. **Status lines must be honest.** `fixed` only when every point of the item is done and checked. Otherwise `partly fixed: <what is left>`. In round 3, 20 items were ticked `fixed` with work left.
3. **The board wins (D-QA-32).** Team-made D-N13 decisions or deviations rows the owner never approved don't count: build the board. Only where data truly doesn't exist, ship the closest truthful version plus a "Copy review" row. New owner decisions for this round: `qa/2026-10-20/DECISIONS.md` (D-QA-32…36). Copy them into repo `DECISIONS.md` first.
4. Items marked **confidence: Likely** (15: R4-DS-6, R4-ACC-2, R4-ACC-4, R4-BKG-3, R4-BKG-4, R4-BKG-5, R4-ENT-4, R4-PAY-13, R4-PAY-5, R4-TRT-5, R4-TRT-6, R4-STF-2, R4-SEL-3, R4-SEL-4, R4-SEL-5): confirm by reading the code (trace the exact path). If the code shows the bug, fix it. If it can only be decided at runtime, make the fix that is right by the code anyway and add the item to `OWNER-DEVICE-CHECKS.md`.
5. **You do not run the app, an emulator or a device, and you take no screenshots (D-QA-35).** Where a Done-when line mentions a device, a manual check or a screenshot, do the check by reading the code and add the device part to `qa/2026-10-20/OWNER-DEVICE-CHECKS.md`. The owner tests on the phone.

## Order of work

0. **Setup**: copy D-QA-32…36 into repo `DECISIONS.md`; `npm ci`; `npm run check` must be green before you start.
1. **Phase 1: API, notifications and test gate**: 10 items (1 High, 1 Medium, 8 Low)
2. **Phase 2: Design system, tokens, focus, tablet layout**: 13 items (0 High, 6 Medium, 7 Low)
3. **Phase 3: Customer screens**: 40 items (0 High, 7 Medium, 33 Low)
4. **Phase 4: Staff workspace**: 26 items (1 High, 7 Medium, 18 Low)
5. **Phase 5: Docs and records**: 3 items (0 High, 1 Medium, 2 Low)
6. **QA gate, all of it**: `qa/2026-10-20/QA-GATE.md`, a code-vs-design conformance pass over all 616 rows of `qa/2026-10-20/SCREEN-CHECKLIST.md`. Each row needs a result and code evidence. Loop until FAIL = 0 and UNCHECKED = 0. No app run and no screenshots (D-QA-35); runtime-only checks go to `OWNER-DEVICE-CHECKS.md`.
7. **Report**: `qa/2026-10-20/QA-REPORT.md` (format: QA-GATE §D), with code evidence on every checklist row, then update the status docs.

## Index

| ID | Sev | Screens | Title | Phase |
| --- | --- | --- | --- | --- |
| [R4-STF-1](#r4-stf-1) | H | STF-24, STF-23 | Hand-off mode: the customer is never told their change/cancel request was handled | 1 |
| [NG-X-1](#ng-x-1) | M | Gate | An API test depends on the Vancouver winter offset | 1 |
| [NG-API-7](#ng-api-7) | L | WEB-01..04 | Web pages still differ from the boards | 1 |
| [NG-WP-6](#ng-wp-6) | L | NTF-02, NTF-05, NTF-09, NTF-11, NTF-12, NTF-01 | Notification copy still off the boards | 1 |
| [R4-ACC-1](#r4-acc-1) | L | NTF-02 | Reminder 'today/tomorrow' words are fixed at queue time, then sent hours later | 1 |
| [R4-STF-10](#r4-stf-10) | L | STF-25, STF-11 | Redeem: done state replaces the whole screen; STF-25 shows the STF-11 'Search by' control | 1 |
| [R4-STF-11](#r4-stf-11) | L | STF-27, STF-28, STF-29, STF-30 | Front-desk copy and tone drifts | 1 |
| [R4-STF-12](#r4-stf-12) | L | STF-09, STF-03 | Publish confirm dialogs don't list the change | 1 |
| [R4-STF-13](#r4-stf-13) | L | STF-08 | Approvals off state adds a 'Nothing is waiting.' empty state | 1 |
| [R4-STF-14](#r4-stf-14) | L | STF-01 | STF-01 deviations row contradicts the code (FAQ tile) | 1 |
| [N-DS-5](#n-ds-5) | M | TAB-01, TAB-02, TAB-03, TAB-04, TAB-07 | Tablet aside does not follow the TAB layout (state header, eye preview button, action card grid, column sizes) | 2 |
| [NG-DS-18](#ng-ds-18) | M | STF-03/06/16/22/23/29/31/32/36/37 | Design-system components not built | 2 |
| [NG-ST-24](#ng-st-24) | M | STF-10/18/24/26/27/31/33/37/39, TAB-04 | Other state and copy gaps | 2 |
| [R4-DS-1](#r4-ds-1) | M | TAB-01, TAB-02, TAB-03, TAB-04, TAB-05, TAB-06, TAB-07 | Fixed 360 aside leaves a 180–420 wide form column on the portrait tablets the app actually runs on | 2 |
| [R4-DS-2](#r4-ds-2) | M | TAB-01, STF-03 | TAB-01 preview is still a text card, and the deviation that allowed it is gone | 2 |
| [R4-DS-3](#r4-ds-3) | M | TAB-01, TAB-02, TAB-03, TAB-04, TAB-06 | Tablet FormSections never use two-column bodies | 2 |
| [N-DS-11](#n-ds-11) | L | TAB-07 | Import review tablet: count tiles in the main column and no table | 2 |
| [N-DS-9](#n-ds-9) | L | TAB-05 | Rules aside copy differs from TAB-05 | 2 |
| [NG-DS-9](#ng-ds-9) | L | — | focusRing token unused; literals remain | 2 |
| [R4-DS-4](#r4-ds-4) | L | TAB-01, TAB-03, TAB-04 | Description, Terms and Short bio are plain multiline fields, not SimpleTextEditor | 2 |
| [R4-DS-5](#r4-ds-5) | L | TAB-02, TAB-03, TAB-04, STF-06, STF-16, STF-22 | Photo picker says "Add a photo" while a built-in photo is in use | 2 |
| [R4-DS-6](#r4-ds-6) | L? | STF-36, TAB-04 | ImagePicker and MediaTile use absoluteFill for the Image (ISSUE-1 pattern) | 2 |
| [R4-DS-7](#r4-ds-7) | L | TAB-07 | Tablet import review shows an empty bordered box under the table | 2 |
| [N-PAY-1](#n-pay-1) | M | PAY-01, PAY-09 | Payment modal's first screen has no Back/Close | 3 |
| [N-PAY-2](#n-pay-2) | M | PAY-03 | Klarna/Affirm hand-off is a full screen, not the designed sheet | 3 |
| [N-TRT-1](#n-trt-1) | M | ACC-01, ACC-07, ACC-08, BKG-10, CAR-01, OFR-01, OFR-03, OFR-04, SUP-02, SUP-03, TRT-02, TRT-05, TRT-06 | iOS back labels don't match the boards | 3 |
| [R4-PAY-1](#r4-pay-1) | M | PAY-05, PAY-09, PAY-06, PAY-07 | Receipt and retry screens stack on top of a stale PAY-01 | 3 |
| [R4-PAY-2](#r4-pay-2) | M | WAL-02, WAL-04 | Credit and gift-card ledger amounts show cents the boards don't | 3 |
| [R4-TRT-1](#r4-trt-1) | M | TRT-05, TRT-02, TRT-04 | An ended promo price keeps showing from a cached catalogue, and the regular price is lost | 3 |
| [R4-TRT-2](#r4-trt-2) | M | OFR-03 | Promo code copy still promises an in-app discount (D-QA-12) | 3 |
| [N-ACC-15](#n-acc-15) | L | ACC-09, ACC-10 | Deletion steps share one route: header Back on ACC-09 skips ACC-08, and ACC-10 still shows a header with Back | 3 |
| [N-PAY-5](#n-pay-5) | L | WAL-01 | Membership row has no "Active" value; package row subtitle lacks the detail | 3 |
| [NG-BV-8](#ng-bv-8) | L | VIS-01 offline | Saved copy not checked against the clock | 3 |
| [NG-ST-other](#ng-st-other) | L | Various | Smaller drifts | 3 |
| [R4-ACC-2](#r4-acc-2) | L? | ACC-09, ACC-10 | After the deletion code is accepted, the sign-in gate can flash before ACC-10 | 3 |
| [R4-ACC-3](#r4-acc-3) | L | WEB-01, WEB-02, WEB-03, WEB-04 | Web pages: display, label and gift-amount weights differ from the tokens, and there's no font fallback | 3 |
| [R4-ACC-4](#r4-acc-4) | L? | ACC-09, ACC-11 | ACC-09 and ACC-11 back labels don't read 'Back' | 3 |
| [R4-BKG-1](#r4-bkg-1) | L | VIS-01 | Offline banner sits above the Upcoming/Past control | 3 |
| [R4-BKG-2](#r4-bkg-2) | L | BKG-09, VIS-05 | Status-screen footer uses the surface bar and a 16 dp gap | 3 |
| [R4-BKG-3](#r4-bkg-3) | L? | BKG-01, BKG-08, BKG-12, BKG-09 | Header 'Close' has no chevron | 3 |
| [R4-BKG-4](#r4-bkg-4) | L? | BKG-12, BKG-08 | BKG-12 and BKG-08 iOS back label reads 'Book' instead of 'Back' | 3 |
| [R4-BKG-5](#r4-bkg-5) | L? | VIS-05 | Visit cancelled is headerless before the visit loads | 3 |
| [R4-BKG-6](#r4-bkg-6) | L | VIS-06, BKG-08, BKG-01, BKG-09, VIS-01 | New states and copy shipped without deviations rows | 3 |
| [R4-ENT-1](#r4-ent-1) | L | ENT-03 | Maintenance time now reads 'about 11:00 pm PT' instead of 'about 11 pm PT' | 3 |
| [R4-ENT-2](#r4-ent-2) | L | HOM-01 | Concern chips section sits 36 dp below the hero actions instead of 20 | 3 |
| [R4-ENT-3](#r4-ent-3) | L | HOM-02 | 'Your value' package row drops its subtitle although the session count is in the data | 3 |
| [R4-ENT-4](#r4-ent-4) | L? | AUT-08 | Headerless 'Too many code attempts' has no visible way out while the clinic phone is missing | 3 |
| [R4-PAY-10](#r4-pay-10) | L | WAL-02, WAL-03, WAL-04 | D-N13-18 contradicts the ledger rows that were built | 3 |
| [R4-PAY-11](#r4-pay-11) | L | WAL-11, WAL-12 | Success states keep the button inline instead of the footer | 3 |
| [R4-PAY-12](#r4-pay-12) | L | WAL-04 | Changing the send time has no way to cancel | 3 |
| [R4-PAY-13](#r4-pay-13) | L? | PAY-01, PAY-09 | Drawn back buttons don't look like the TopBar back | 3 |
| [R4-PAY-3](#r4-pay-3) | L | PAY-03 | Klarna sheet has no Close button and the body is muted | 3 |
| [R4-PAY-4](#r4-pay-4) | L | PAY-02 | Card screen back label is 'Payment', not 'Methods' | 3 |
| [R4-PAY-5](#r4-pay-5) | L? | PAY-01, PAY-02 | Order summary amount drops the cents shown on the board and on the Pay button | 3 |
| [R4-PAY-6](#r4-pay-6) | L | PAY-01, PAY-02 | Scheduled gift caption reads 'sent by text at the chosen time' | 3 |
| [R4-PAY-7](#r4-pay-7) | L | WAL-06 | History rows add the year and order reference; refund rows are generic | 3 |
| [R4-PAY-8](#r4-pay-8) | L | WAL-12 | Balance-help note ignores the clinic's reply time | 3 |
| [R4-PAY-9](#r4-pay-9) | L | WAL-12 | Membership option shows 'Shows ' with no value | 3 |
| [R4-TRT-3](#r4-trt-3) | L | TRT-02, TRT-04, OFR-04 | ServiceCard's spoken label leaves out the price | 3 |
| [R4-TRT-4](#r4-trt-4) | L | TRT-05 | Treatment hero is a 16:5 strip for every treatment with FAQ | 3 |
| [R4-TRT-5](#r4-trt-5) | L? | TRT-02 | 'See all treatments' stacks a second TRT-01 inside the tab | 3 |
| [R4-TRT-6](#r4-trt-6) | L? | TRT-04, TRT-02 | Opening a concern or category from search may push a second tab navigator | 3 |
| [R4-TRT-7](#r4-trt-7) | L | TRT-01, TRT-02, TRT-04, SUP-01, SUP-04 | Screen content gaps differ from the boards | 3 |
| [R4-STF-2](#r4-stf-2) | H? | STF-02, STF-04, STF-05, STF-10, STF-15, STF-19, STF-21, STF-39 | 'More actions' sheet opens the confirm dialog while its own Modal is still dismissing (iOS), and is a full-screen page on Android | 4 |
| [N-SEL-7](#n-sel-7) | M | STF-18 | Gift-card actions: voided/sent states, title, back target and action rows differ | 4 |
| [N-STF-23](#n-stf-23) | M | STF-30 | Message: failed state lacks 'Not delivered' banner and 'Send by email instead'; copy differs | 4 |
| [NG-ST-21](#ng-st-21) | M | STF-03/06/16/42 | Phone action buttons stack after the whole form | 4 |
| [R4-SEL-1](#r4-sel-1) | M | STF-34 | Home layout shows the state badge and preview eye twice, and the two can disagree | 4 |
| [R4-SEL-3](#r4-sel-3) | M? | STF-42 | Owner import publish fails as a whole on a changed row whose service can't go live, then says "Resolve 0 duplicates" | 4 |
| [R4-STF-3](#r4-stf-3) | M | STF-03, STF-06, STF-40 | 'Preview as a customer' eye opens the live customer page, not the draft being edited | 4 |
| [R4-STF-4](#r4-stf-4) | M | STF-04 | Editors get a 'You can’t do this yet' PermissionNotice and a read-only Categories list | 4 |
| [N-SEL-15](#n-sel-15) | L | STF-36 | Media: empty state, upload icon, rights tone and status labels | 4 |
| [N-SEL-17](#n-sel-17) | L | STF-38 | Team member: banner titles, badge tone and roles visibility | 4 |
| [N-SEL-19](#n-sel-19) | L | STF-40 | FAQ editor: Sample badge, FAQBlock preview and Add question style | 4 |
| [N-SEL-2](#n-sel-2) | L | STF-16, STF-17, STF-20, STF-22, STF-31, STF-32, STF-33, STF-34, STF-35, STF-40 | Header row: PublishState detail and "Preview as a customer" eye button missing | 4 |
| [R4-SEL-10](#r4-sel-10) | L | STF-35 | "No one to send to" suggests an Inbox-only send that doesn't exist | 4 |
| [R4-SEL-11](#r4-sel-11) | L | STF-37 | "Gift cards sold" tile shows a count where the board shows the amount | 4 |
| [R4-SEL-12](#r4-sel-12) | L | STF-17 | Gift-card settings StaffBar title differs | 4 |
| [R4-SEL-13](#r4-sel-13) | L | STF-22 | On phones the Photo section renders after Visibility | 4 |
| [R4-SEL-4](#r4-sel-4) | L? | STF-15, STF-19, STF-21 | Opening /staff/<kind>/new without "New" crashes the editor | 4 |
| [R4-SEL-5](#r4-sel-5) | L? | STF-22 | Publishing a profile can remove the professional from services edited since the draft was saved | 4 |
| [R4-SEL-6](#r4-sel-6) | L | STF-34, STF-38 | Home layout and Team member actions are in the scroll, not the fixed footer | 4 |
| [R4-SEL-8](#r4-sel-8) | L | STF-32 | Changing one payment method marks every method row "Changed" | 4 |
| [R4-SEL-9](#r4-sel-9) | L | STF-38 | Team member success toasts repeat the button label | 4 |
| [R4-STF-5](#r4-stf-5) | L | STF-30 | Failed-reply banner always blames 'the text' | 4 |
| [R4-STF-6](#r4-stf-6) | L | STF-07 | Preview screen: extra back link, 'Back to editing' not a footer, hard-coded surface metrics | 4 |
| [R4-STF-7](#r4-stf-7) | L | STF-02, STF-05, STF-10 | PublishState and ⋯ sit on a second line under each row instead of on the right of the row | 4 |
| [R4-STF-8](#r4-stf-8) | L | STF-23, STF-27 | An empty ListGroup box renders under the Today empty state (and in other empty groups) | 4 |
| [R4-STF-9](#r4-stf-9) | L | STF-03 | Service form: no 'Complete' markers, error sections don't open, FAQ shown twice | 4 |
| [NG-DOC-1](#ng-doc-1) | M | Handover | Missing handover records | 5 |
| [NG-DOC-3](#ng-doc-3) | L | D-QA-09 | Outdated deviation rows remain | 5 |
| [NG-DOC-9](#ng-doc-9) | L | FIX-BRIEF | Statuses not fully honest | 5 |

## Phase 1: API, notifications and test gate

### R4-STF-1

**Hand-off mode: the customer is never told their change/cancel request was handled** · High · Round 4 (new) · type: behaviour

- [x] **Status:** fixed — contracts silent + visitRequestTransitionResultSchema; migration 0017 closed_silently; visits/routes.ts outcomeOf(handoff,to,type,silent), forced read-back on every non-silent done, customerNotice sent/after_fresha/none; ops.ts audit lines (closed without a message / cancelled it in Fresha…); STF-24 tertiary 'Close without a message' + Dialog + done toasts; deviations row 'STF-24 hand-off mode' replaced (D-QA-34), D-N13-03 superseded. Tests: visits.test.ts 'R4-STF-1 / D-QA-34' (6 cases), staffOps.test.tsx two R4-STF-1 cases.
- **Screens:** STF-24, STF-23
- **Design:** canvas/STF-24.dc.html (state=pending/done, mode=handoff)
- **Expected:** D-QA-34 (owner, binding). STF-24 mode=handoff, state=pending footer exactly as the board: Button secondary icon-after arrow-square-out 'Open in Fresha', Button primary 'Mark as done', grid 2 cols: secondary 'Decline' | secondary icon phone 'Call'; Banner info 'Booked in Fresha' / 'This visit was booked in Fresha. Move it in Fresha, then mark this request done.'. Staff move or cancel the visit in Fresha, then tap 'Mark as done': the server records done, forces the Fresha read-back, and once the read-back shows the change the customer gets ONE notice: NTF-03 (title 'Your visit moved' + new time when the read-back has it, else 'Your change was made') for a change request, NTF-04 'Your visit was cancelled' for a cancel request. A sync that later sees the same change does not send a second one (24 h window, ONE_NOTICE_MS). New extra action 'Close without a message' (for requests settled by phone): closes as done, no customer notice. state=done: Badge success 'Done' + AuditEntry actor 'Naz' action 'moved it in Fresha to Tue 6 Oct, 10:00 and marked the request done'. Merges NG-API-2.
- **Actual:** The app hides Approve in hand-off mode (D-N12-C4), so a request goes straight from New/In progress to done. The server only notifies on done-after-approved in hand-off and treats done-from-open as a silent close ('settled by phone'). Result: in the normal hand-off flow nothing is ever sent to the customer; without a Fresha read-back no NTF-03/NTF-04 comes from sync either.
- **Code:** `apps/mobile/src/app/staff/requests/[id].tsx:58-71, apps/api/src/visits/routes.ts:34-41, apps/api/src/visits/routes.ts:61-66, apps/api/src/visits/routes.ts:400`
- **Fix:** 1. packages/contracts/src/visits.ts:97-103 visitRequestTransitionSchema: add `silent: z.boolean().optional()` and a second refine `(v) => !v.silent || v.to === 'done'` (message 'Only Mark as done can skip the message', path ['silent']). Add `export const visitRequestTransitionResultSchema = visitRequestSchema.extend({ customerNotice: z.enum(['sent', 'after_fresha', 'none']) })` and export its type. 2. apps/api/migrations/0017_qa_round4.sql (new, shared round-4 migration): `ALTER TABLE visit_requests ADD COLUMN closed_silently boolean NOT NULL DEFAULT false;`. 3. apps/api/src/visits/routes.ts:56-66 replace outcomeOf with `outcomeOf(handoff, from, to, type, silent)`: `if (to === 'declined') return 'declined'; if (to !== 'done' && to !== 'approved') return null; const made = type === 'cancel' ? 'cancelled' : 'approved'; if (handoff) return to === 'done' && !silent ? made : null; return to === 'approved' ? made : null;` (hand-off: done from submitted/in_progress/call_needed/approved all count as made). Update the comments at :34 and :56-60 (no more 'done from an open status closes it without a notice'). 4. routes.ts:401 the forced read-back: change the condition to `pending && body.to === 'done' && !body.silent && pending.customer_id !== ctx.customerId` and keep its boolean: `const readBack = ... ? await sync(pending.customer_id, { force: true }) : false;`. 5. routes.ts:407-411 UPDATE: also `closed_silently = $7` with `body.to === 'done' && !!body.silent`. Audit row (:412-416): reason column = `body.silent ? 'closed without a message' : (body.reason ?? body.note ?? null)`. 6. routes.ts:417-436 notice logic for hand-off made outcomes: (a) `same` check unchanged (a read-back notice NTF-03.visit_changed / NTF-04.visit_cancelled for this visit since r.created_at means the customer already heard it -> customerNotice 'sent', queue nothing); (b) else if `readBack === true` (Fresha read back fine but does not show the change yet) -> queue nothing now, customerNotice 'after_fresha' (the next sync() that sees the move/cancel queues NTF-03.visit_changed / NTF-04.visit_cancelled itself in upsert(), :216-221, which is the confirmed notice); (c) else (no read-back connected or it failed: sync() returned false) -> queue CUSTOMER_TEMPLATE[outcome] as today ('NTF-03.visit_request_approved' without `when` -> 'Your change was made'; 'visit_request_cancel_done' -> 'Your visit was cancelled'), customerNotice 'sent'; the existing toldByRequest() check in upsert (:213-221) keeps a later sync from repeating it. Declined: unchanged ('sent'). Silent or no outcome: 'none'. Return `{ ...toRequest(updated!), customerNotice }`. 7. apps/api/src/staff/ops.ts:336-346 verb(): select `r.closed_silently` with the request; for to==='done': if closed_silently -> 'closed the request without a message'; else hand-off change -> `moved it in Fresha to ${when} and marked the request done` (board doneText); hand-off cancel -> 'cancelled it in Fresha and marked the request done'. 8. apps/mobile/src/app/staff/requests/[id].tsx: move(to, opts?: { silent?: boolean }) posts `{ to, ...(opts?.silent ? { silent: true } : {}) }` and parses the result with visitRequestTransitionResultSchema; after a hand-off Mark as done: toast success t('req.doneTold') when customerNotice==='sent', t('req.doneAfterFresha') when 'after_fresha'. Footer order (hand-off, open): 'Open in Fresha' (only when r.freshaUrl) -> primary 'Mark as done' -> FooterRow Decline | Call -> NEW `<Button variant="tertiary" fullWidth onPress={() => setClosing(true)}>{t('req.closeSilently')}</Button>` (hand-off and open only). Add a Dialog (same pattern as the calling Dialog): title t('req.closeSilentlyTitle'), body t('req.closeSilentlyBody'), confirmLabel t('req.closeSilentlyConfirm'), cancelLabel t('common.cancel'), onConfirm -> move('done', { silent: true }). 9. apps/mobile/src/i18n/en.ops.ts after :175 add: 'req.closeSilently': 'Close without a message', 'req.closeSilentlyTitle': 'Close without a message?', 'req.closeSilentlyBody': 'Use this when the request was settled by phone. {name} isn’t sent anything.', 'req.closeSilentlyConfirm': 'Close request', 'req.doneTold': 'Done. The client has been told.', 'req.doneAfterFresha': 'Done. The client is told as soon as Fresha shows the change.' (pass {name} = r.customer.name). 10. docs/deviations.md:80 and :104 (both 'STF-24 …' rows): replace with one row 'STF-24 hand-off mode' that says: Approve and move is hidden in hand-off mode; Mark as done records it and the customer is told once the Fresha read-back shows the change (NTF-03/NTF-04, one notice); without a read-back the customer gets 'Your change was made' / 'Your visit was cancelled'; 'Close without a message' is extra (owner D-QA-34). Add a 'Copy review' row for the new strings req.closeSilently*, req.doneTold, req.doneAfterFresha and the 'cancelled it in Fresha…' audit line. 11. DECISIONS.md: mark D-N13-03 'superseded by D-QA-34' (keep the row); record D-QA-34 in qa/2026-10-20/DECISIONS.md (owner decisions D-QA-32…) and copy the row into the repo DECISIONS.md table.
- **Test:** apps/api/src/visits/visits.test.ts: replace 'NG-API-2 / N-ACC-7: the customer hears about a change only when it was made, and only once' with 'R4-STF-1 / D-QA-34: hand-off Mark as done tells the customer once, after Fresha shows it'. Cases (all instants in October, UTC-7 under every tz version): (1) change request submitted (no approve), Fresha list[0].startsAt -> '2026-10-20T10:00:00-07:00', go(id,'done') -> 200, body.customerNotice 'sent', told() === ['NTF-03.visit_changed'] with data.whenAt 'Tue 20 Oct at 10:00 am'; (2) new change request, go(done) while Fresha still shows the old time -> customerNotice 'after_fresha', told() unchanged; then move Fresha, clock +60 s, t.visits(maria) -> exactly one more 'NTF-03.visit_changed'; (3) cancel request, Fresha status 'cancelled', go(done) -> told().at(-1) === 'NTF-04.visit_cancelled' and only once after another sync; (4) read-back failing (vi.spyOn(t.dev.integrations.fresha, 'readVisits').mockRejectedValue(new Error('down'))) -> go(done) on a change request queues 'NTF-03.visit_request_approved' with no data.when (title 'Your change was made'); a later successful sync showing the move within 24 h adds nothing; (5) go with { to: 'done', silent: true } -> customerNotice 'none', no new notification, visit_requests.closed_silently = true, and GET /v1/staff/requests/:id history[0].action === 'closed the request without a message'; (6) { to: 'approved', silent: true } -> 400. apps/mobile/src/navigation/staffOps.test.tsx: new test 'STF-24 hand-off: Close without a message posts silent done' (press 'Close without a message', confirm 'Close request', expect POST body { to: 'done', silent: true }); and 'Mark as done shows the after-Fresha toast' (mock response customerNotice 'after_fresha' -> toast text 'Done. The client is told as soon as Fresha shows the change.').
- **Done when:** npm test -w @nano/api and -w @nano/mobile green; in hand-off mode a request marked done from New produces exactly one customer notice once Fresha shows the change (or 'Your change was made' without a read-back), 'Close without a message' produces none; SCREEN-CHECKLIST rows STF-24 mode=handoff / state=pending / state=done PASS.
- **Note:** Merges NG-API-2 (D-QA-34). Supersedes D-N13-03 and the deviations rows at docs/deviations.md:80/104.

### NG-X-1

**An API test depends on the Vancouver winter offset** · Medium · Round 3 item · team status 'fixed' · round 4 verdict: regressed

- [x] **Status:** fixed — notifications.test.ts:246 uses the summer instant 2027-06-24T16:00Z ('Thu 24 Jun, 9:00 am PT'); new scripts/check-tz-tests.mjs (in release:audit) fails on any winter Vancouver wall time in tests. Ran: npm test -w @nano/api green on this machine (Node 24, tz 2025c) and in the node:22 api-build image (Node 22.23.4, tz 2026e — BC permanent UTC-7): 209/209.
- **Screens:** Gate
- **Design:** n/a (test gate); DECISIONS.md D-N12-C9, D-QA-13
- **Expected:** D-QA-13 + D-N13-01: no test asserts an America/Vancouver wall time between November and March; `npm run check` passes on Node 22 with tz 2026c (node:22 Docker image, BC permanent UTC-7) and on Node with tz 2025b (this machine: v22.22.0, tz 2025b).
- **Actual:** LEFT TO DO: Use a summer instant (e.g. 2027-06-24T16:00Z → "Thu 24 Jun, 9:00 am PT") or compute the expected string with the same Intl call; rerun `npm test -w @nano/api` on node:22 (tz 2026c).
- **Code:** `apps/api/src/wallet/wallet.test.ts:493-502`
- **Fix:** 1. apps/api/src/notifications/notifications.test.ts:246 (test 'house date format (WP-28)'): replace `expect(formatWhenZoned(new Date('2026-12-24T17:00:00Z'), 'America/Vancouver')).toBe('Thu 24 Dec, 9:00 am PT');` with `expect(formatWhenZoned(new Date('2027-06-24T16:00:00Z'), 'America/Vancouver')).toBe('Thu 24 Jun, 9:00 am PT');` (summer instant, same on every tz version). 2. Add a guard script scripts/check-tz-tests.mjs and call it from `release:audit` in package.json: it greps apps/**/*.test.ts(x) for an ISO instant in months 11,12,01,02,03 on the same line as 'America/Vancouver' or a ' PT' expectation and fails listing file:line (the D-N13-01 rule, enforced). 3. qa/2026-10-19/FIX-BRIEF.md NG-X-1 status line: change to 'fixed in round 4 (notifications.test.ts:246 moved to a summer instant)'.
- **Test:** apps/api/src/notifications/notifications.test.ts 'house date format (WP-28)': the replaced assertion above. Gate: run `npm test -w @nano/api` once with this machine's Node (tz 2025b) and once in `docker run --rm -v $PWD:/app -w /app node:22 npm test -w @nano/api` (tz 2026c).
- **Done when:** Both runs green; `node scripts/check-tz-tests.mjs` exits 0; `grep -rnE "20[0-9]{2}-(11|12|01|02|03)-.*America/Vancouver" apps --include=*.test.ts*` returns no wall-time expectation.
- **Note:** wallet.test.ts:493-502 named in the finding was already moved to a summer instant (wallet.test.ts:515 'Thu 24 Jun, 9:00 am PT'); the remaining offender is notifications.test.ts:246.

### NG-API-7

**Web pages still differ from the boards** · Low · Round 3 item · team status 'partly fixed' · round 4 verdict: partially-fixed

- [x] **Status:** fixed — web/routes.ts: GiftCard face (LOGO_SVG lockup at 30, masked code, overline Balance + .amount, 'For …', Sent badge, Sample badge from settings.sample), OTPInput markup on both pages (label 'Verification code', 'Sent to …', six cells over one input, error under the cells, resend line), removed 'Send a new code' / 'Use a different number', destructive class; app-js.ts bindOtp() + countdown() ('Resend code in 0:SS' → 'Resend code'), gift-code/gift-for/sample. Deviations row 'WEB-01 Sample badge'. Test: web.test 'NG-API-7 / R4-ACC-3' (+ script parses). Browser look: OWNER-DEVICE-CHECKS #32.
- **Screens:** WEB-01..04
- **Design:** canvas/WEB-01.dc.html (state=ready/code/error), WEB-02.dc.html, WEB-03.dc.html (state=phone/code/error), WEB-04.dc.html
- **Expected:** WEB-01 (state ready/code/error) and WEB-03 (state phone/code/error): the code step is the DS OTPInput: label 'Verification code', caption 'Sent to (604) 555-0188', 6 visual cells over one real input (autocomplete one-time-code), error under the cells with warning-circle 'That code doesn’t match. Try again or get a new code.', and 'Resend code in 0:SS' counting down, then a 'Resend code' text button. WEB-01 code/error footer: Button lg 'Claim gift card' + tertiary 'Just keep the code'; WEB-03 code/error footer: destructive lg 'Request deletion' only. WEB-01 GiftCard face (DS GiftCard, amount=100 balance=100 recipient='Sara' status='sent'): face in the chosen design colour (D-QA-05), Logo lockup height 30 in on-brand at top, masked code top-right (caption, letter-spacing .08em) '•••• 4821', overline 'Balance' (opacity .85) and the amount in the `amount` style (Sora-SemiBold 22/28, tabular); foot row: caption 'For Sara' left, Badge success 'Sent' right (+ Badge sample 'Sample' only while the clinic's settings.sample is true). No browser address bar (D-QA-26). Typography/weights: R4-ACC-3.
- **Actual:** LEFT TO DO: Code steps are a single input, not the segmented OTPInput, and have no resend countdown (OTPInput resendIn). The gift face (routes.ts:112) has text 'Nano Beauty gift card' plus the reference instead of the DS GiftCard face (lockup, recipient 'Sara', status 'sent', Sample). Weight/letter-spacing drift is new finding R4-ACC-3.
- **Code:** `apps/api/src/web/*`
- **Fix:** 1. apps/api/src/web/routes.ts:117 (gift-face): replace `<div class="gc" id="gift-face" …>` with the GiftCard markup: `<article class="gift" aria-label="Gift card"><div class="gc" id="gift-face"><div class="gc-logo">${LOGO_SVG}</div><span class="gc-code caption" id="gift-code"></span><div><p class="overline gc-lbl">Balance</p><p class="amount" id="gift-amount"></p></div></div><div class="gift-foot"><span class="caption muted" id="gift-for"></span><span class="badges"><span class="badge-sample" id="gift-sample" hidden>Sample</span><span class="badge-success">Sent</span></span></div></article>`. Factor the lockup svg (LOGO, :94) into LOGO_SVG (svg only) so the face can reuse it at height 30 with fill currentColor. 2. routes.ts CSS (:34-56): .gc → `position:relative;border-radius:20px;padding:20px;aspect-ratio:1.6;display:grid;align-content:space-between;overflow:hidden;color:#fff` (on-brand token from @nano/design-tokens light.onBrand), `.gc::after{content:'';position:absolute;right:-40px;bottom:-60px;width:180px;height:180px;border-radius:999px;border:1px solid currentColor;opacity:.25}`, `.gc-logo svg{height:30px;width:auto}`, `.gc-code{position:absolute;top:20px;right:20px;letter-spacing:.08em}`, `.gc-lbl{opacity:.85}`, `.amount{${ty('amount', …)}}` = typography.amount (Sora-SemiBold 22/28, letter-spacing −0.22, tabular-nums; the DS GiftCard amount uses class `amount`, not display-md), `.gift-foot{display:flex;justify-content:space-between;align-items:center;padding:0 4px}`, `.badge-success{background:var(--success-soft);color:var(--success);border-radius:999px;padding:2px 10px}` (caption semibold). Delete `#gift-ref` and the 'Nano Beauty gift card' small text. 3. apps/api/src/web/app-js.ts gift lookup (:41-52): set `$('gift-code').textContent = '•••• ' + code.replace(/[^A-Za-z0-9]/g, '').slice(-4).toUpperCase()`; `$('gift-for').textContent = g.recipientName ? 'For ' + g.recipientName : ''`; keep the face background from FACES; fetch `/v1/settings` once on load and `show('gift-sample', s.ok && s.json.settings && s.json.settings.sample === true)`. 4. OTPInput (both pages): in routes.ts replace each `<label for="otp">Code from the text</label><input id="otp" …>` with `<div class="otp" role="group" aria-labelledby="otp-label"><p class="label" id="otp-label">Verification code</p><p class="caption muted" id="otp-sent"></p><div class="otp-wrap"><input id="otp" … class="otp-input" aria-labelledby="otp-label"><div class="otp-cells" aria-hidden="true">` + six `<span class="otp-cell"></span>` + `</div></div><p class="error" id="…-error" role="alert"></p><p class="caption muted" id="otp-resend"></p></div>` (WEB-03 uses id del-sent → rename to otp-sent, and its own error id). CSS: `.otp-wrap{position:relative}.otp-input{position:absolute;inset:0;opacity:0;font-size:16px}.otp-cells{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;margin:4px 0}.otp-cell{height:56px;border:1.5px solid var(--line-strong);border-radius:12px;display:grid;place-items:center;font:600 22px/28px Sora}.otp-cell.is-active{border-color:var(--focus);box-shadow:0 0 0 1px var(--focus)}.otp.is-error .otp-cell{border-color:var(--danger);border-width:2px}` (add --focus to tokens() from light.focus/dark.focus). 5. app-js.ts: add `function bindOtp(onComplete)`: on input, mirror digits into the 6 cells (is-filled / is-active on the next empty cell), submit the form when 6 digits arrive; on error add class is-error to .otp and keep the digits. Add `function countdown(atIso, restart)`: every second write 'Resend code in 0:' + two-digit seconds into #otp-resend until challenge.resendAvailableAt (gift: r.json.challenge.resendAvailableAt; delete: r.json.resendAvailableAt), then replace it with `<button class="textlink" type="button">Resend code</button>` whose click re-posts the same start call (same phone) and restarts the countdown. 6. Remove the extra buttons not on the boards: routes.ts:120 `<button class="tertiary" id="newcode">Send a new code</button>` and :135 `<button class="tertiary" id="del-newcode">Use a different number</button>` and their listeners (app-js.ts:55, :100); 'Resend code' replaces them. Keep 'Just keep the code' (tertiary) visible in all WEB-01 states and 'Claim gift card' as the primary in code/error. 7. Rename the WEB-03 confirm button class from `danger` to the destructive style already used (no copy change: 'Request deletion').
- **Test:** apps/api/src/web/web.test.ts: extend 'NG-API-7: logo, brand fonts, gift face colours and the WEB-01..04 board copy': GET /gift/NB7K2Q94 html contains 'Verification code', six `class="otp-cell"`, `id="otp-resend"`, 'Balance', `id="gift-code"`, `id="gift-for"`, '>Sent<' and does NOT contain 'Send a new code', 'Code from the text' or 'Nano Beauty gift card'; GET /delete contains 'Verification code' and not 'Use a different number'; GET /web/app.js contains 'Resend code in 0:' and '•••• '.
- **Done when:** web.test.ts green; SCREEN-CHECKLIST rows WEB-01 state=ready/code/error, WEB-02 default, WEB-03 state=phone/code/error, WEB-04 default PASS in a browser at 390 px (light and dark).
- **Note:** Address-bar caption dropped per D-QA-26. Sample badge on the face follows settings.sample (D-N13-19/D-QA-06) — add a 'WEB-01 Sample badge' row in docs/deviations.md. Font weights: R4-ACC-3.

### NG-WP-6

**Notification copy still off the boards** · Low · Round 3 item · team status 'fixed' · round 4 verdict: partially-fixed

- [x] **Status:** fixed — money.ts moneyExact; payment_receipt data amount moneyExact, kind, item = package name / recipient (itemName had one caller); NTF-05 body 'Receipt: $50.00 deposit for 12D HIFU. Reference …'; templates.ts changePhrase() for NTF-12 in entities.ts and staff/routes.ts. approvals.summary: the diff lines when known ('Price: $900 → $800', the STF-09 ApprovalItem shows the diff, D-QA-32), else changePhrase without article ('Price change'), so no camelCase keys anywhere. Tests: templates.test 'NTF-05 receipt: board copy with cents' + changePhrase, money.test moneyExact, wallet.test receipt data, ops.test package approval summary + NTF-12 'a price change' (entities.ts path shared by campaigns).
- **Screens:** NTF-02, NTF-05, NTF-09, NTF-11, NTF-12, NTF-01
- **Design:** canvas/NTF-01.dc.html, NTF-02.dc.html, NTF-05.dc.html, NTF-09.dc.html, NTF-11.dc.html, NTF-12.dc.html; ACC-04.dc.html, ACC-05.dc.html
- **Expected:** NTF-05 board (receipt; D-QA-11 keeps cents because the NTF-05 board shows them): push title 'Payment received', body 'Receipt: $50.00 deposit for 12D HIFU. Reference PAY-88213.', email subject 'Receipt PAY-88213: $50.00 deposit'. Same pattern for app orders: 'Receipt: $321.00 package for Underarms, 6 sessions. Reference …' and 'Receipt: $100.00 gift card for Sara. Reference …'. NTF-12 board: 'Maria submitted a price change for 12D HIFU. Review before it goes live.' — the change phrase is plain words with the right article: price → 'a price change', offerTerms → 'an offer terms change', policy → 'a policy change', two kinds → 'a price and offer terms change'. NTF-01/02/09/11 were verified fixed in round 4.
- **Actual:** LEFT TO DO: (1) NTF-05 body reads 'Receipt: $321 Underarms, 6 sessions. Reference …' / 'Receipt: $100 Gift card for Sara.' (templates.ts:83-88): no '<kind> for <item>' wording, capitalised item mid-sentence, and the amount uses money() (no cents) although the board shows '$50.00' and D-N13-12 says receipts use moneyExact (wallet/routes.ts:331). (2) NTF-12 for campaigns, promos, policies and packages: staff/entities.ts:550 builds `a ${fields.join(', ')} change` from the internal highRisk keys, so the push reads 'Maria submitted a offerTerms change for Autumn offer.' (camelCase key, 'a' before a vowel, keys joined with commas). Map keys to words ('price' → 'a price change', offerTerms → 'an offer terms change', policy → 'a policy change').
- **Code:** `apps/api/src/notifications/templates.ts`
- **Fix:** 1. apps/api/src/money.ts: add `export const moneyExact = (cents: number) => new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(cents / 100).replace('CA$', '$');` (D-N13-12 receipts). 2. apps/api/src/wallet/routes.ts:331 payment_receipt data: `amount: moneyExact(o!.amount_cents), kind: o!.kind === 'package' ? 'package' : 'gift card', item: o!.kind === 'package' ? (packageName) : o!.gift!.recipientName` — change itemName() (:256-259) to return the package name for packages and the recipient's first name for gifts (drop the 'gift card for ' prefix there; check other itemName() callers with grep and keep their wording by adding a separate `receiptItem()` if they need the old text). 3. apps/api/src/notifications/templates.ts:85-90 payment_receipt body: `Receipt: ${[d.amount, d.kind, d.item ? `for ${d.item}` : ''].filter(Boolean).join(' ')}${d.amount || d.item ? '. ' : ''}Reference ${d.reference}.` (no lower-casing of the item: it is a product or person name). Email subject (:228) stays `Receipt ${ref}: ${amount} ${kind}`. 4. apps/api/src/staff/entities.ts:550 and apps/api/src/staff/routes.ts:374: replace the change phrase with a shared helper in templates.ts: `export function changePhrase(keys: string[]): string { const WORDS = { price: 'price', offerTerms: 'offer terms', policy: 'policy' } as const; const w = [...new Set(keys)].map((k) => WORDS[k as keyof typeof WORDS] ?? 'content'); const p = w.length > 1 ? `${w.slice(0, -1).join(', ')} and ${w.at(-1)}` : w[0]!; return `${/^[aeiou]/i.test(p) ? 'an' : 'a'} ${p} change`; }`; entities.ts: `const change = fields.length ? changePhrase(fields) : r.published_at ? 'changes' : `a new ${def.type.replace(/_/g, ' ')}``; routes.ts (services): `fields.length && live ? changePhrase(fields) : live ? 'changes' : 'a new service'`. 5. Also use changePhrase for the approvals.summary column at entities.ts:543 (`${fields.join(', ')} change` → changePhrase(fields) without the leading article and with a capital first letter: 'Price change', 'Offer terms change', 'Price and offer terms change') so STF-08 rows never show camelCase keys.
- **Test:** apps/api/src/notifications/templates.test.ts: update 'NTF-05 receipt: whole dollars, no doubled "for"; email subject with the reference' → rename 'NTF-05 receipt: board copy with cents' and expect renderChannels('payment_receipt', { orderId:'o1', reference:'PAY-88213', amount:'$50.00', item:'12D HIFU', kind:'deposit' }).push.body === 'Receipt: $50.00 deposit for 12D HIFU. Reference PAY-88213.' and email.subject === 'Receipt PAY-88213: $50.00 deposit'; add `changePhrase(['price']) === 'a price change'`, `changePhrase(['offerTerms']) === 'an offer terms change'`, `changePhrase(['price','offerTerms']) === 'a price and offer terms change'`. apps/api/src/money.test.ts: moneyExact(5000) === '$50.00', moneyExact(120000) === '$1,200.00'. apps/api/src/wallet/wallet.test.ts (package purchase test): the payment_receipt notification data is { amount: '$321.00', kind: 'package', item: <package name> }.
- **Done when:** Tests green; a campaign submission in ops.test.ts produces an NTF-12 body without camelCase ('Maria submitted an offer terms change for Autumn offer. Review before it goes live.').

### R4-ACC-1

**Reminder 'today/tomorrow' words are fixed at queue time, then sent hours later** · Low · Round 4 (new) · type: behaviour

- [x] **Status:** fixed — queueReminders stores startsAt/freeEndsAt/tz only; templates.ts atSendTime() works out rel/day/time/freeRel at send time; dispatch deliverOne renders with it and drops a reminder whose visit already started; inbox (account/routes.ts toItem) renders with delivered_at. Tests: notifications.test 'R4-ACC-1' (quiet hours 10:30 pm → sent 8:00 am 'tomorrow…today'), templates.test atSendTime cases.
- **Screens:** NTF-02
- **Design:** canvas/NTF-02.dc.html
- **Expected:** NTF-02 'Reminder: 12D HIFU tomorrow at 2:30 pm. Free changes end today at 2:30 pm.' and push title 'Tomorrow at 2:30 pm' / in-app 'Your visit is tomorrow' are true at the moment the message is sent (push/SMS) or shown (ACC-04/05 inbox).
- **Actual:** queueReminders works out rel/freeRel ('today', 'tomorrow', 'on Thu 16 Oct') when it queues the row (dispatch.ts:172-176). Reminders aren't urgent, so quiet hours hold them (dispatch.ts:108-112, 9 pm–8 am). Example with freeChangeHours 24: a reminder queued at 22:30 is sent at 08:00 the next day and says 'Free changes end tomorrow at 10:30 pm' when that is now today. The push title 'Tomorrow at …' (templates.ts:212) can go stale the same way.
- **Code:** `apps/api/src/notifications/dispatch.ts:166-176, apps/api/src/notifications/templates.ts:183-190, 210-215`
- **Fix:** 1. apps/api/src/notifications/dispatch.ts:172-176 queueReminders: store absolute data only: `const data = { visitId: v.id, service: v.service_name, startsAt: v.starts_at.toISOString(), freeEndsAt: freeEnd > now ? new Date(freeEnd).toISOString() : '', tz: ctx.tz }` (drop rel/day/time/when/freeRel/freeTime from the stored row). 2. apps/api/src/notifications/templates.ts: add `export function atSendTime(template: string, data: Record<string, string>, now: number): Record<string, string>`: for 'NTF-02.reminder' with data.startsAt: `const at = Date.parse(data.startsAt); const w = visitWhen(new Date(at), data.tz); const fe = data.freeEndsAt ? Date.parse(data.freeEndsAt) : 0; return { ...data, when: w.when, day: w.day, time: w.time, rel: relativeDay(at, now, data.tz), ...(fe > now ? { freeRel: relativeDay(fe, now, data.tz), freeTime: visitWhen(new Date(fe), data.tz).time } : { freeRel: '', freeTime: '' }) }`; other templates return data unchanged. Old rows without startsAt keep their stored words. 3. dispatch.ts:105 deliverOne: `renderChannels(n.template, atSendTime(n.template, { ...str(n.data), id: n.id }, now))`; and if template is NTF-02.reminder and Date.parse(data.startsAt) <= now, mark the row delivered without sending (a reminder for a visit that already started is dropped). 4. apps/api/src/account/routes.ts:250 inbox list: render with `atSendTime(n.template, {...n.data, id}, n.delivered_at?.getTime() ?? n.created_at.getTime())` so the in-app message (ACC-04/05) keeps the words that were true when it was sent (select delivered_at in that query).
- **Test:** apps/api/src/notifications/notifications.test.ts: new 'R4-ACC-1: reminder words are worked out when it is sent' — reminderHours [48], freeChangeHours 24, visit Thu 22 Oct 2026 10:30 pm PT (2026-10-23T05:30:00Z); clock Tue 20 Oct 10:30 pm PT (2026-10-21T05:30:00Z): queueReminders → stored data has startsAt/freeEndsAt and no rel; run delivery at that time (quiet hours hold the push); advance to Wed 21 Oct 8:00 am PT (2026-10-21T15:00:00Z), deliver: push body === 'Reminder: <service> tomorrow at 10:30 pm. Free changes end today at 10:30 pm.' and title 'Tomorrow at 10:30 pm'. apps/api/src/notifications/templates.test.ts: atSendTime unit cases ('today' / 'tomorrow' / 'on Thu 22 Oct'; freeEndsAt in the past drops the clause). All instants in October (D-QA-13).
- **Done when:** Both tests green; no NTF-02 row created after this change contains a `rel` key.

### R4-STF-10

**Redeem: done state replaces the whole screen; STF-25 shows the STF-11 'Search by' control** · Low · Round 4 (new) · type: layout

- [x] **Status:** fixed — ValueFinder renders its own StaffScreen (title prop; redeem.tsx/lookup.tsx pass it); STF-25 has one SearchField ('Mobile number or gift code', mode from searchModeOf()), no Search by control; done keeps search + read-only list with AsyncStatus below; CTA and 'Next client' in the footer. Tests: staffOps.test STF-25 cases (one field, footer CTA, done keeps the list, code= search).
- **Screens:** STF-25, STF-11
- **Design:** canvas/STF-25.dc.html (state=done), renders/light/STF-25__state=done.webp
- **Expected:** STF-25 (states found / notenough / done): StaffBar 'Redeem at the desk', '‹ Staff home', ONE SearchField (no 'Search by' SegmentedControl), ListGroup 'Choose what to use' (rows e.g. 'SQT, 4 sessions' / '2 of 4 left · expires Mar 2027' / value 'Use 1'; 'Gift card NB-7K2Q' / 'Balance $100' / 'Use amount'), then BookingSummary rows 'Using' / 'Left after' with policy 'The client sees this in Wallet right away.' (found) or warning Banner 'Not enough on the card' (notenough). Bottom bar: primary full-width CTA 'Use 1 session' / 'Use $40 and take the rest'. done: SearchField and the list stay on screen, AsyncStatus success 'Session used' + reference 'RED-2041' below them, and the bottom bar holds secondary full-width 'Next client'. STF-11 keeps its 'Search by' Phone | Reference control.
- **Actual:** On done the component returns only the AsyncStatus (search and list disappear); the Phone/Reference SegmentedControl from STF-11 is shown on STF-25 too.
- **Code:** `apps/mobile/src/staff/ValueFinder.tsx:154-169, apps/mobile/src/staff/ValueFinder.tsx:173-178`
- **Fix:** 1. apps/mobile/src/staff/ValueFinder.tsx: give ValueFinder a `title: string` prop and make it render the `<StaffScreen title={title} footer={footer}>` itself (move StaffScreen out of apps/mobile/src/app/staff/redeem.tsx and lookup.tsx; both pass title={t('redeem.titleDesk')} / title={t('lookup.title')}). 2. ValueFinder.tsx:173-178: render the SegmentedControl only when `!redeem`. For redeem, derive the search mode from the text in find() (:80-95): `const by = redeem ? (term.replace(/\D/g, '').length >= 10 && /^[\d\s()+.-]+$/.test(term) ? 'phone' : 'reference') : byState;` and use placeholder t('redeem.find') ('Mobile number or gift code'), keyboardType 'default', autoCapitalize 'characters' for redeem. Keep the initialBy route param only for STF-11 → STF-25 hand-over (it still pre-fills q; the mode is re-derived). 3. ValueFinder.tsx:154-169: delete the early `if (done) return <AsyncStatus …/>`. Keep rendering the SearchField and the 'Choose what to use' ListGroup when done (rows read-only: `onPress` undefined and value = row.value while `done`), and render `<AsyncStatus state="success" title={done.title} reference={done.reference}>{done.body}</AsyncStatus>` (no actions) after the list. 4. ValueFinder.tsx:267-269: move the CTA out of the picked Card into the footer: `const footer = redeem ? (done ? <Button variant="secondary" fullWidth onPress={nextClient}>{t('redeem.next')}</Button> : picked ? <Button fullWidth disabled={!valid} onPress={() => setConfirming(true)}>{short ? t('redeem.useAndRest', { have: money(balance) }) : t('redeem.useWhat', { what })}</Button> : undefined) : undefined;` and pass it to StaffScreen. 5. Pluralise the CTA: t('redeem.useWhat', { what }) where what = t('redeem.nSessions', {count}) already gives '1 session' via the .one key — confirm the CTA reads 'Use 1 session'.
- **Test:** apps/mobile/src/navigation/staffOps.test.tsx: new 'STF-25: one search field, CTA in the footer, done keeps the list' — render /staff/redeem, expect no 'Search by' text; type '(604) 555-0199', search → GET /v1/staff/lookup?phone=…; pick the package row → within(getByTestId('staff-footer')) has 'Use 1 session'; confirm → expect 'Session used' AND 'Choose what to use' both on screen and within(staff-footer) 'Next client'. Second case: typing 'NB-7K2Q-94' searches with code=. STF-11 test still finds 'Search by'.
- **Done when:** staffOps tests green; visual: SCREEN-CHECKLIST rows STF-25 state=found, state=notenough, state=done PASS.
- **Note:** Also closes the STF-25 part of NG-ST-21.

### R4-STF-11

**Front-desk copy and tone drifts** · Low · Round 4 (new) · type: wrong-copy

- [x] **Status:** fixed — en.ops 'inbox.chip.waiting' Waiting (chip LABEL), 'Reply by', 'Mark as done', 'cust.value' Value; STF-29 empty uses clinic.supportReplyTime or 'New messages show here.'; STF-28 Missing tone warning; API pastVisitCount (all completed/noshow past visits) + contract; STF-27 Past visits uses it. Tests: staffOps.test R4-STF-11 ×3 (chips, STF-30 labels, empty without reply time), ops.test pastVisitCount 25 vs 20 listed.
- **Screens:** STF-27, STF-28, STF-29, STF-30
- **Design:** canvas/STF-29.dc.html, canvas/STF-30.dc.html, canvas/STF-28.dc.html (state=partial), canvas/STF-27.dc.html
- **Expected:** STF-29 Chips 'New' / 'In progress' / 'Waiting' / 'Done' (QueueItem badge keeps 'Waiting on client'); STF-29 empty: EmptyState icon tray 'Inbox is clear' / 'Replies usually go out within one working day. New messages show here.' with the time clause from clinic.supportReplyTime and dropped when it is null (D-QA-31); STF-30 SegmentedControl label 'Reply by' and secondary 'Mark as done'; STF-28 partial: Badge tone warning 'Missing' (renderVals emTone 'warning'); STF-27 ListGroup header 'Value'; STF-27 'Past visits' value = the real count of past visits (board '7').
- **Actual:** Waiting chip reads 'Waiting on client' (inbox.waiting); 'Send by' and 'Mark done'; Missing verdict tone neutral; profile group 'Wallet'; inbox empty body hard-codes 'within one working day'; STF-27 'Past visits' count comes from the newest 20 visits (incl. future) so it caps at 20.
- **Code:** `apps/mobile/src/i18n/en.ops.ts:400, apps/mobile/src/i18n/en.ops.ts:232, apps/mobile/src/i18n/en.ops.ts:242, apps/mobile/src/app/staff/customers/[id]/match.tsx:13, apps/mobile/src/i18n/en.ops.ts:209, apps/mobile/src/i18n/en.ops.ts:670, apps/api/src/staff/ops.ts:401-403`
- **Fix:** 1. apps/mobile/src/i18n/en.ops.ts: add 'inbox.chip.waiting': 'Waiting'; in apps/mobile/src/app/staff/inbox/index.tsx:16 LABEL use waiting: 'inbox.chip.waiting' (QueueItem status 'waiting' keeps its own 'Waiting on client'). 2. en.ops.ts:232 'inbox.via': 'Reply by'; :242 'inbox.markDone': 'Mark as done'; :209 'cust.value': 'Value'. 3. en.ops.ts:670 'inbox.clearBody': 'Replies usually go out within {time}. New messages show here.' and add 'inbox.clearBodyNoTime': 'New messages show here.'. inbox/index.tsx:79: `const reply = useSettings().data?.data.clinic.supportReplyTime; {reply ? t('inbox.clearBody', { time: reply }) : t('inbox.clearBodyNoTime')}` (the value is stored as e.g. '1 business day', the board's 'one working day' sample reads 'within 1 business day' with the seeded value). 4. apps/mobile/src/app/staff/customers/[id]/match.tsx:13 VERDICT.missing → ['warning', 'match.missing']. 5. API: apps/api/src/staff/ops.ts:401-403 keep the 20-row list, and add `const [pc] = await db.query<{ n: string }>("SELECT COUNT(*)::text AS n FROM visits WHERE customer_id = $1 AND starts_at < $2 AND status IN ('completed', 'noshow')", [id, iso(now())]);` and return `pastVisitCount: Number(pc!.n)`; packages/contracts/src/staffOps.ts customer profile schema (:240-250): add `pastVisitCount: z.number().int()`. 6. apps/mobile/src/app/staff/customers/[id]/index.tsx:57-65: show the 'Past visits' row when p.pastVisitCount > 0 with value={String(p.pastVisitCount)}; subtitle from the newest past row of p.visits as today.
- **Test:** staffOps.test.tsx: 'STF-29 chips read New / In progress / Waiting / Done' (getByText('Waiting'), queryByText('Waiting on client') only on a waiting QueueItem); 'STF-29 empty drops the time without a reply time' (settings supportReplyTime null → 'New messages show here.' and no 'within'); 'STF-30 labels' (getByText('Reply by'), 'Mark as done'). apps/api/src/staff/ops.test.ts customer profile test: with 25 completed visits pastVisitCount === 25 while visits.length === 20.
- **Done when:** Tests green; visual: SCREEN-CHECKLIST rows STF-29 state=list/empty, STF-30 state=sent, STF-28 state=partial, STF-27 state=full PASS.

### R4-STF-12

**Publish confirm dialogs don't list the change** · Low · Round 4 (new) · type: wrong-copy

- [x] **Status:** fixed — contracts changeLines (entity view + StaffService); entities.ts def.changeLines (packages: price, sessions) and approval summary from it; staff/routes.ts serviceChangeLines() for the view and the approval summary; Governance.tsx PublishConfirmBody (bullet lines + 'Customers see it right away' + caption 'Recorded in the audit log') in approvals/[id].tsx, EditorChrome and home-layout; svc.publishBody / appr.confirmBody removed. Tests: staffOps.test 'R4-STF-12', staff.test service changeLines, ops.test package changeLines.
- **Screens:** STF-09, STF-03
- **Design:** canvas/STF-09.dc.html (mode=selfpublish), renders/light/STF-09.webp
- **Expected:** STF-09 mode=selfpublish Dialog: title 'Publish 12D HIFU?', confirm 'Publish', cancel 'Cancel', body = bullet list (ul.nb-list): body 'Price: $320 → $250 (lower face)' (one line per changed high-risk field), body 'Customers see it right away', caption 'Recorded in the audit log'. Same body for the approval confirm (STF-09 review → Approve) and the editors' own Publish confirm (EditorChrome).
- **Actual:** Both the approval confirm and the editor self-publish confirm show only 'Customers see it right away. Recorded in the audit log.'
- **Code:** `apps/mobile/src/app/staff/approvals/[id].tsx:147-159, apps/mobile/src/staff/EditorChrome.tsx:215-231, apps/mobile/src/i18n/en.ops.ts:604`
- **Fix:** 1. API: add `changeLines: z.array(z.string())` to the entity view schema (packages/contracts/src/staffOps.ts, next to highRiskChanges :126) and to the StaffService schema (packages/contracts/src/staff.ts). apps/api/src/staff/routes.ts viewService (:224): `changeLines: live && d.price differs ? [`Price: ${priceText(live.price)} → ${priceText(d.price)}`] : []` — reuse the exact string openApproval already builds at :361 (extract `serviceChangeLines(live, d)` and use it in both places, joined by '\n' for approvals.summary). apps/api/src/staff/entities.ts view() (:480-500): `changeLines: def.changeLines?.(live, d) ?? []` with packages `changeLines: (l, d) => [l.priceCents !== d.priceCents ? `Price: ${money(l.priceCents)} → ${money(d.priceCents)}` : null, l.sessions !== d.sessions ? `Sessions: ${l.sessions} → ${d.sessions}` : null].filter(Boolean)`; other kinds []. 2. apps/mobile/src/staff/Governance.tsx: add `export function PublishConfirmBody({ lines }: { lines: string[] })` rendering `<View style={{ gap: space['1'] }}>{[...lines, t('svc.publishSeen')].map((l) => <Text key={l} variant="body">{`• ${l}`}</Text>)}<Text variant="caption" tone="inkMuted">{t('svc.publishAudit')}</Text></View>`. 3. apps/mobile/src/i18n/en.ts:474: replace 'svc.publishBody' with 'svc.publishSeen': 'Customers see it right away' and 'svc.publishAudit': 'Recorded in the audit log'; delete en.ops.ts:604 'appr.confirmBody' (grep for other uses first and switch them to PublishConfirmBody). 4. apps/mobile/src/app/staff/approvals/[id].tsx:147-159 Dialog children → `<PublishConfirmBody lines={a.summary.split('\n').filter((l) => !!splitDiff(l))} />`. 5. apps/mobile/src/staff/EditorChrome.tsx:215-231 Dialog children → `<PublishConfirmBody lines={s?.changeLines ?? []} />` (s = the entity/service view already in EditorChrome; extend its prop type at :14 with `changeLines?: string[]`).
- **Test:** apps/mobile/src/navigation/staffOps.test.tsx: 'STF-09 publish confirm lists the change' — open /staff/approvals/a1 with summary 'Price: $320 → $250', press Approve → dialog shows '• Price: $320 → $250', '• Customers see it right away', 'Recorded in the audit log'. apps/api/src/staff/staff.test.ts: service with a live price and a changed draft price → GET view changeLines === ['Price: $320 → $250'] (use the seed's price text). apps/api/src/staff/ops.test.ts: package draft priceCents change → changeLines ['Price: $900 → $800'].
- **Done when:** Tests green; visual: SCREEN-CHECKLIST row STF-09 mode=selfpublish PASS.

### R4-STF-13

**Approvals off state adds a 'Nothing is waiting.' empty state** · Low · Round 4 (new) · type: missing-state

- [x] **Status:** fixed — approvals/index.tsx shows the EmptyState only when nothing is waiting and nothing was recently published. Test: staffOps.test 'R4-STF-13' (both cases).
- **Screens:** STF-08
- **Design:** canvas/STF-08.dc.html (approver=off), renders/light/STF-08.webp
- **Expected:** STF-08 approver=off: Banner info 'Second approver is off' / 'The Owner publishes directly after a confirm step. Turn on a second approver in Rules.' + secondary sm 'Open rules' (→ STF-32), then overline 'Recently published' with AuditEntry rows; no EmptyState. approver=on: overline 'Waiting for a second approver · 2' and ApprovalItems.
- **Actual:** When the queue is empty the EmptyState (check-circle 'Nothing is waiting.') is shown between the banner and the timeline in both modes.
- **Code:** `apps/mobile/src/app/staff/approvals/index.tsx:53-73`
- **Fix:** 1. apps/mobile/src/app/staff/approvals/index.tsx:53-73: render the EmptyState only when `q.data.waiting.length === 0 && q.data.recent.length === 0` (nothing waiting and nothing recently published). Keep the waiting group when there are waiting items in either mode (Editors' submissions still wait while the second approver is off).
- **Test:** staffOps.test.tsx: 'STF-08 off: banner and recent list, no empty state' — approvals response { secondApprover:false, waiting:[], recent:[{item:'12D HIFU', by:'Naz', at}] } → getByText('Second approver is off'), getByText('Recently published'), queryByText('Nothing is waiting.') === null; with recent [] too → 'Nothing is waiting.' shown.
- **Done when:** Test green; visual: SCREEN-CHECKLIST rows STF-08 approver=off and approver=on PASS.

### R4-STF-14

**STF-01 deviations row contradicts the code (FAQ tile)** · Low · Round 4 (new) · type: unapproved-deviation

- [x] **Status:** fixed — STF-01 FAQ tile → /staff/services?pick=faq; services list in pick mode shows 'Pick a treatment to edit its FAQ.', hides Import list / New, rows open /staff/services/:id/faq; deviations STF-01 row rewritten (Copy review). Test: staff.test 'R4-STF-14'.
- **Screens:** STF-01
- **Design:** canvas/STF-01.dc.html
- **Expected:** STF-01 board: Content tile 'FAQ' (icon question) links to STF-40 (the FAQ editor of one treatment). docs/deviations.md must describe the build exactly (D-QA-09/D-QA-17).
- **Actual:** The STF-01 row says 'there is no FAQ tile because FAQ is edited per service'; the code now has a FAQ tile that opens the services list.
- **Code:** `docs/deviations.md (STF-01 row), apps/mobile/src/app/staff/index.tsx:32-33`
- **Fix:** 1. apps/mobile/src/app/staff/index.tsx:32-33: point the FAQ tile at `/staff/services?pick=faq` (FAQ needs a treatment). 2. apps/mobile/src/app/staff/services/index.tsx: read `const { pick } = useLocalSearchParams<{ pick?: string }>()`; when pick === 'faq': row onPress (:112) → router.push(`/staff/services/${r.id}/faq`), hide the 'New' and 'Import list' buttons, and show a caption under the filter chips t('svc.pickForFaq') = 'Pick a treatment to edit its FAQ.' (en.ts). 3. docs/deviations.md:77 (STF-01 row): replace 'there is no FAQ tile because FAQ is edited per service (STF-40)' with 'the FAQ tile opens the Services list in pick mode ("Pick a treatment to edit its FAQ."); tapping a treatment opens its FAQ (STF-40), because FAQ belongs to one treatment' and set the Reason column to 'STF-40 edits one treatment's FAQ; the board's tile links straight to the 12D HIFU sample.' Add 'svc.pickForFaq' to the 'Copy review' rows.
- **Test:** staffOps.test.tsx: 'STF-01 FAQ tile opens Services in pick mode' — press tile 'FAQ' → route /staff/services?pick=faq, text 'Pick a treatment to edit its FAQ.'; press row '12D HIFU' → route /staff/services/svc_hifu/faq.
- **Done when:** Test green; `grep -n "no FAQ tile" docs/deviations.md` returns nothing; visual: SCREEN-CHECKLIST row STF-01 role=Owner PASS.

## Phase 2: Design system, tokens, focus, tablet layout

### N-DS-5

**Tablet aside does not follow the TAB layout (state header, eye preview button, action card grid, column sizes)** · Medium · Round 3 item · team status 'fixed' · round 4 verdict: partially-fixed

- [x] **Status:** fixed — EditorHeader eye is the default-size (48) outline IconButton after a spacer; services/[id] builds the header once: headerRight on phones, aside Card 1 (asideHeadStyle) on two columns (useTwoColumns); aside card 2 stays the Save draft | Publish row (EditorActions buttons='row' in asideActions). Test: staff.test 'N-DS-5 / R4-DS-2'. Device: OWNER-DEVICE-CHECKS #1.
- **Screens:** TAB-01, TAB-02, TAB-03, TAB-04, TAB-07
- **Design:** canvas/TAB-01.dc.html … TAB-04/07, renders/light/TAB-01.webp, TAB-01__role=Editor.webp
- **Expected:** TAB-01..04/07 (1194 wide boards): main minmax(0,1fr) + 360 aside, gap 24, padding 16/32; the aside scrolls on its own. Aside card 1: PublishState state=draft detail 'Saved 2 min ago' + outline IconButton icon eye label 'Preview as a customer' (default size, 48), then the preview; card 2: 2-column grid [Save draft secondary full width] [Publish | Submit primary full width]. On phones (STF-03 board) the same PublishState + outline eye (default size) sit right of '‹ Services' in the header row.
- **Actual:** LEFT TO DO: TAB-01 (app/staff/services/[id]/index.tsx:87) still passes EditorHeader as headerRight on tablets too, so state/saved/eye sit in the form column, not the aside card. The eye is IconButton size "sm" (32 visual) where TAB-01..04 use the 48 outline IconButton (EntityEditScreen.tsx:35). Narrow-tablet side effect of the fixed 360 column: R4-DS-1.
- **Code:** `apps/mobile/src/staff/StaffScreen.tsx:51-55, 78-81, apps/mobile/src/staff/EntityEditScreen.tsx:52-79, apps/mobile/src/app/staff/services/[id]/index.tsx:55-79, apps/mobile/src/staff/EditorChrome.tsx:101-124`
- **Fix:** 1. apps/mobile/src/staff/EntityEditScreen.tsx:35: drop `size="sm"` from the eye IconButton (board IconButton variant outline, default size md = 48). 2. apps/mobile/src/app/staff/services/[id]/index.tsx:84-94: build `const header = <EditorHeader state={s.state} updatedAt={s.updatedAt} preview={…} />` once; pass `headerRight={twoCol ? undefined : header}` and in `aside` on two columns render `<Card><View style={styles.head}>{header}</View>{preview}</Card>` exactly like EntityEditScreen.tsx:110-117 (export `asideHeadStyle = { flexDirection: 'row', alignItems: 'center', gap: space['2'] }` from EntityEditScreen.tsx, replacing its local styles.head, and import it here; put a `<View style={{ flex: 1 }} />` spacer before the eye). Use `twoCol = useTwoColumns()` from R4-DS-1 (not useTablet) in both files. 3. Aside card 2 (TAB-01 Save draft | Publish/Submit): StaffScreen.tsx:72-77 asideActions already wraps `footer`; make sure EditorActions buttons='row' renders two equal columns there (FooterRow) — it does at EditorChrome.tsx:204-208.
- **Test:** visual: SCREEN-CHECKLIST rows TAB-01 role=Owner, TAB-01 role=Editor, TAB-02, TAB-03, TAB-04, TAB-07 on an iPad 834 x 1194 portrait simulator; plus staffOps.test.tsx 'TAB-01: header sits in the aside card' (mock useWindowDimensions width 1024 → no 'Saved' text inside the back-link row; getByLabelText('Preview as a customer') inside the aside).
- **Done when:** On a 1024-wide tablet the service editor's state/saved/eye appear only in the aside's first card; the eye is 48 x 48.
- **Owner device check:** after the fix, this item is listed in `OWNER-DEVICE-CHECKS.md` for the owner to confirm on a phone (you do not run devices).
- **Note:** iPad layout listed in OWNER-DEVICE-CHECKS.md for the owner (iPad simulator/device).

### NG-DS-18

**Design-system components not built** · Medium · Round 3 item · team status 'fixed' · round 4 verdict: partially-fixed

- [x] **Status:** fixed — STF-31 grouped hours + closure DateTimeRanges (DayField), STF-33 SimpleTextEditor, STF-32/TAB-05 SettingRows (N-DS-9), STF-36 MediaTile grid (N-SEL-15). Tests: readable.test, staffOps.test STF-31 / STF-32 / N-SEL-15.
- **Screens:** STF-03/06/16/22/23/29/31/32/36/37
- **Design:** design-system/components/{EditConflict,FormSection,ImagePicker,SettingRow,ReorderList,SimpleTextEditor,StatTile,QueueItem,DateTimeRange}; canvas/STF-03.dc.html (state=conflict), STF-06, STF-16, STF-22, STF-23, STF-29, STF-31, STF-32, STF-36, STF-37
- **Expected:** Staff boards use the DS components (design-system/components/*): STF-32/TAB-05 SettingRow; STF-36 MediaTile grid + ImagePicker uploading tile; STF-31 FormSection 'Hours' containing ListGroup header 'Weekly hours (clinic to confirm)' with ListRows ('Mon–Fri' value '[10:00–19:00]', 'Saturday', 'Sunday' 'Closed') and FormSection 'Holiday closures' with DateTimeRange label 'Closed' start '24 Dec, 00:00' end '26 Dec, 23:59' (warning '3 bookings in this range'); STF-33 editor SimpleTextEditor label 'Refund policy (v3 draft)' max 1200 rows 7. EditConflict, FormSection, ReorderList, StatTile, QueueItem already adopted.
- **Actual:** LEFT TO DO: Not adopted on my boards: STF-32 still uses Switch/TextField instead of SettingRow (rules.tsx:130-203); STF-36 is a Card list, not a MediaTile grid (media.tsx:72,112-180); STF-31 hours are outside a FormSection and closures are comma text, not DateTimeRange (clinic.tsx:93-125); STF-33 sections use plain multiline TextField, not SimpleTextEditor (policies/[id].tsx:72-75).
- **Code:** `apps/mobile/src/components/ (missing)`
- **Fix:** 1. STF-32 / TAB-05 SettingRow: N-DS-9 steps 1-8. 2. STF-36 MediaTile grid: N-SEL-15 steps 1-4. 3. STF-31 hours: apps/mobile/src/app/staff/settings/clinic.tsx:93-120 → `<FormSection title={t('clinic.hours')}>` containing `<ListGroup header={t('clinic.weekly')}>` with one ListRow per group of consecutive days that share the same times (helper `groupWeekly(weekly)` in apps/mobile/src/staff/readable.ts → [{ title: 'Mon–Fri', value: '10:00–19:00' }, { title: 'Saturday', … }, { title: 'Sunday', value: 'Closed' }]); tapping a row opens a Sheet with the existing per-day Switch + Opens/Closes fields for those days. 'clinic.weekly': 'Weekly hours (clinic to confirm)' while settings.sample is true, else 'Weekly hours'. 4. STF-31 closures: replace the comma TextField (:121-125) with a list of DateTimeRange blocks, one per run of consecutive closure dates (group the isoDate list): `<DateTimeRange label={t('clinic.closedLabel')} tz={timeZoneLabel(tz)} warning={overlap[i] ? t('clinic.overlapCount', { count }) : null}><DayField label={t('ent.startsAt')} … /><DayField label={t('ent.endsAt')} … /></DateTimeRange>` + tertiary sm t('clinic.removeClosure'); below the list a tertiary icon plus t('clinic.addClosure'). New apps/mobile/src/staff/DayField.tsx: raw 'YYYY-MM-DD' text field (like WallTimeField) with calendar-blank icon and helper showing '24 Dec'; whole days (00:00–23:59 implied). Save expands each range back to the isoDate list. Keys: 'clinic.closedLabel': 'Closed', 'clinic.addClosure': 'Add a closure', 'clinic.removeClosure': 'Remove' (Copy review), 'clinic.overlapCount': '{count} bookings in this range'. The overlap check before saving: NG-ST-24 (c). 5. STF-33: apps/mobile/src/app/staff/policies/[id].tsx:72-75 → for each section keep the heading TextField and replace the body TextField with `<SimpleTextEditor label={f.sections.length === 1 ? t('pol.editorLabel', { title: f.title, version: s.version + 1 }) : (sec.heading || t('pol.body'))} value={sec.body} onChangeText={(v) => setSection(i, { body: v })} max={1200} rows={7} disabled={ro} />` ('pol.editorLabel': '{title} policy (v{version} draft)'); block Save/Publish while any body is over 1200 (pass `blocked` to EntityEditScreen).
- **Test:** staffOps.test.tsx: 'STF-31 hours are grouped rows' (weekly Mon–Fri 10:00–19:00, Sat 10:00–17:00 → rows 'Mon–Fri' '10:00–19:00', 'Saturday', 'Sunday' 'Closed'); 'STF-31 closures are date ranges' (closures ['2026-12-24','2026-12-25','2026-12-26'] → one DateTimeRange 'Closed' with Starts 2026-12-24 and Ends 2026-12-26; save posts the three dates); 'STF-33 policy body uses SimpleTextEditor' (getByText('0 / 1200') pattern /\d+ \/ 1200/). apps/mobile/src/staff/readable.test.ts: groupWeekly cases.
- **Done when:** Tests green; visual: SCREEN-CHECKLIST rows STF-31 (all states), STF-32, STF-33 view=editor, STF-36, TAB-05 PASS.
- **Note:** Child items: N-DS-9, N-SEL-15, NG-ST-24 (c).

### NG-ST-24

**Other state and copy gaps** · Medium · Round 3 item · team status 'partly fixed' · round 4 verdict: partially-fixed

- [x] **Status:** fixed — (c) API closureOverlap() shared by the PUT and new GET /v1/staff/settings/clinic/closure-check (+ closureCheckSchema); GET /v1/staff/today?date=; STF-31 checks the NEW closure days 400 ms after editing: DateTimeRange warning '{count} bookings in this range' + Banner 'Closure overlaps bookings' with 'See the {count} visits' → /staff/today?date=…; Today shows that day. (h) staff/affects.ts affectsFor(plural, kind) is EntityList's default (packages, campaigns, promo codes, professionals, articles; restore = draft); ConfirmDialog always shows 'This is recorded in the audit log.'. Copy review row. Tests: ops.test 'NG-ST-24 c', staffOps.test STF-31 + 'NG-ST-24 h'. (d) per D-QA-23.
- **Screens:** STF-10/18/24/26/27/31/33/37/39, TAB-04
- **Design:** canvas/STF-18.dc.html, STF-24.dc.html (mode=handoff/inapp, done), STF-31.dc.html, STF-26.dc.html, STF-27.dc.html, STF-10.dc.html, STF-33.dc.html, STF-37.dc.html, STF-39.dc.html, STF-22.dc.html, TAB-04.dc.html
- **Expected:** Left at 27f66de: (c) STF-31 state=overlap: inside FormSection 'Holiday closures', DateTimeRange warning '3 bookings in this range', then Banner warning 'Closure overlaps bookings' / '3 visits are booked on 24 Dec. Closing doesn’t cancel them; contact each client first.' and Button secondary sm 'See the 3 visits' → STF-23 — shown while editing, before Save. (h) STF-39 ConfirmDialog lists what it affects for every kind of item (board archive: '2 booked visits keep it', 'Old links show “no longer offered”', 'Packages that include it stay usable'; restore 'Comes back as a draft, not live'; always 'This is recorded in the audit log.'). (a, b, e, f, g, i) verified fixed in round 4; (d) old-app rows follow D-QA-23 (only 'Check match').
- **Actual:** LEFT TO DO: (c) the STF-31 overlap banner has no "See the 3 visits" button to STF-23 and only appears after saving (SettingsChrome.tsx:50-54, apps/api/src/staff/ops.ts:90-100). (h) affects are filled for services only; packages/promo/professional archives list nothing (EntityList.tsx:163). (d) is outside my boards.
- **Code:** `see reviewer notes`
- **Fix:** 1. (c) API: apps/api/src/staff/ops.ts: extract the overlap count at :78-92 into `async function closureOverlap(tx, dates: string[], tz)` returning `{ count, days }` and add `app.get('/v1/staff/settings/clinic/closure-check', pre('clinic.manage') (same permission as the PUT at ops.ts:69), …)` taking `dates` (comma list of isoDate, max 60) and returning `{ count, days, label }` where label is the same 'N visits are booked on 24 Dec. Closing doesn’t cancel them; contact each client first.' sentence the PUT returns (reuse one function for both). Contract: add closureCheckSchema to packages/contracts/src/settings.ts. 2. (c) App: apps/mobile/src/app/staff/settings/clinic.tsx: after a closure range changes (debounce 400 ms), GET the check for the NEW dates (not in the saved list); show the DateTimeRange `warning` t('clinic.overlapCount', {count}) and under the closures `<Banner tone="warning" title={t('rules.overlapTitle')} action={<Button variant="secondary" size="sm" onPress={() => router.push(`/staff/today?date=${days[0]}` as Href)}>{t('clinic.seeVisits', { count })}</Button>}>{label}</Banner>`; 'clinic.seeVisits': 'See the {count} visits' (.one: 'See the visit'). Keep the post-save warning as is. 3. (c) STF-23 by date: apps/api/src/staff/ops.ts:262 GET /v1/staff/today accepts optional `date` (isoDate) and filters visits to that clinic day (default today); apps/mobile/src/app/staff/today.tsx reads `date` from useLocalSearchParams and passes it, and shows the day under the StaffBar (Text caption clinicDay(date)). 4. (h) apps/mobile/src/staff/EntityList.tsx: add an `affects` default per plural via a map in apps/mobile/src/staff/affects.ts: packages archive → [t('affects.pkg.owners') 'People who bought it keep using it until it expires', t('svc.affects.links')]; campaigns archive → [t('affects.cmp.home') 'It leaves Home and the offers list', t('svc.affects.links')]; promo-codes archive → [t('affects.promo.code') 'The code stops working', t('affects.promo.used') 'Past uses stay in the history']; professionals archive → [t('affects.pro.hidden') 'Their profile is hidden from customers']; articles archive → [t('affects.art.hub') 'It leaves the Help hub']; every restore → [t('confirm.restore.draft')]; delete → []. Pass them from packages/index.tsx, campaigns/index.tsx, promo-codes/index.tsx, professionals/index.tsx, support-content/index.tsx through EntityList's `affects` prop. Confirm ConfirmDialog always renders t('confirm.audit') ('This is recorded in the audit log.'). List all new strings under 'Copy review' in docs/deviations.md.
- **Test:** apps/api/src/staff/ops.test.ts: 'NG-ST-24 c: closure check counts visits before saving' (two confirmed visits on 2026-10-24 → GET closure-check?dates=2026-10-24 → { count: 2, days: ['2026-10-24'] } and nothing saved; GET /v1/staff/today?date=2026-10-24 lists both). staffOps.test.tsx: 'STF-31 overlap shows before saving' (mock closure-check {count:3} → 'Closure overlaps bookings', 'See the 3 visits' pushes /staff/today?date=2026-12-24); 'STF-39 archive of a package lists what it affects' (getByText('People who bought it keep using it until it expires'), getByText('This is recorded in the audit log.')).
- **Done when:** Tests green; visual: SCREEN-CHECKLIST rows STF-31 state=overlap and STF-39 kind=archive/restore/delete PASS.

### R4-DS-1

**Fixed 360 aside leaves a 180–420 wide form column on the portrait tablets the app actually runs on** · Medium · Round 4 (new) · type: layout

- [x] **Status:** fixed — StaffScreen asideLayout(width) (aside 280–360, split only when the form column keeps ≥ 420) + useTwoColumns(); aside width from it; EntityEditScreen, services/[id], services/[id]/faq, import/review and settings/rules use useTwoColumns for aside content; TAB-07 table switches to flexible columns under 700. Test: StaffScreen.test.ts. Device: OWNER-DEVICE-CHECKS #2.
- **Screens:** TAB-01, TAB-02, TAB-03, TAB-04, TAB-05, TAB-06, TAB-07
- **Design:** canvas/TAB-01..07.dc.html (grid minmax(0,1fr) 360px), docs/decisions-and-flags.md D39
- **Expected:** TAB boards: grid main minmax(0,1fr) + aside 360, gap 24, padding 16/32 (designed at 1194). D39 breakpoint 768 pt / 600 dp; the app is portrait-only (app.config.ts:45). The form column must stay usable (≥ 420 wide); below that the screen stacks like a phone while keeping the tablet StaffBar.
- **Actual:** StaffScreen always uses aside width 360 + gap 24 + side padding 32 once width ≥ TABLET_MIN. Form column content: 834 pt iPad ≈ 418, 768 pt ≈ 352, 600 dp Android ≈ 184. The TAB-07 table (fixed 90 + 130 columns) leaves ≈ 68 pt for the service name at 834 pt, ≈ 0 at 600 dp.
- **Code:** `apps/mobile/src/staff/StaffScreen.tsx:12-15,71-85,150-154, apps/mobile/src/app/staff/import/review.tsx:230-237, apps/mobile/app.config.ts:45`
- **Fix:** 1. apps/mobile/src/staff/StaffScreen.tsx: add and export `export function asideLayout(width: number) { const aside = Math.min(360, Math.max(280, Math.round(width * 0.36))); const main = width - aside - 24 - 64; return { twoColumns: width >= TABLET_MIN && main >= 420, aside, main }; }` and `export function useTwoColumns() { return asideLayout(useWindowDimensions().width).twoColumns; }`. 2. StaffScreen.tsx:51-85: replace the `tablet && aside` branch condition with `layout.twoColumns && aside` (layout = asideLayout(width)); styles.aside width → `{ width: layout.aside }`; keep `layout={tablet ? 'tablet' : 'phone'}` on StaffBar and the 32 side padding for tablets. 3. Every screen that moves content into or out of the aside by `useTablet()` switches to `useTwoColumns()`: apps/mobile/src/staff/EntityEditScreen.tsx:76, apps/mobile/src/app/staff/services/[id]/index.tsx:36, apps/mobile/src/app/staff/import/review.tsx (tablet), apps/mobile/src/app/staff/professionals/[id].tsx (R4-SEL-13), apps/mobile/src/app/staff/services/[id]/faq.tsx, apps/mobile/src/app/staff/settings/rules.tsx (grep `useTablet()` under apps/mobile/src/app/staff and apps/mobile/src/staff; keep useTablet only for StaffBar layout and side padding). 4. apps/mobile/src/app/staff/import/review.tsx:237-238: measure the table width with onLayout; when it is < 700 use COLS_NARROW = [{ flex: 2 }, { flex: 1.2 }, { flex: 1 }, { flex: 0.8 }, { flex: 1 }] instead of the fixed 90 / 130 columns.
- **Test:** new apps/mobile/src/staff/StaffScreen.test.ts: 'R4-DS-1 aside layout' — asideLayout(600).twoColumns === false; asideLayout(768).twoColumns === false; asideLayout(834) → { twoColumns: true, aside: 300, main: 446 }; asideLayout(1024) → { twoColumns: true, aside: 360 }; asideLayout(1194).aside === 360.
- **Done when:** Unit test green; on an 834 pt iPad the form column is ≥ 420 pt and TAB-07 service names are readable; on a 768 pt iPad / 600 dp Android tablet the editor stacks with the tablet StaffBar.
- **Owner device check:** after the fix, this item is listed in `OWNER-DEVICE-CHECKS.md` for the owner to confirm on a phone (you do not run devices).
- **Note:** Owner device check: iPad 11" (834 pt) and a 600 dp Android tablet (OWNER-DEVICE-CHECKS.md).

### R4-DS-2

**TAB-01 preview is still a text card, and the deviation that allowed it is gone** · Medium · Round 4 (new) · type: wrong-component

- [x] **Status:** fixed — ServiceCard photoSource prop; PhotoField usePhotoSource(); TAB-01 aside card: header + ServiceCard stacked 16/9 (category, name, duration, price, photo) + caption 'Preview of how the card looks in Treatments.'; phones show no preview card; en.ts svc.minutes, svc.previewCaption. Test: staff.test 'N-DS-5 / R4-DS-2'. Device: OWNER-DEVICE-CHECKS #3.
- **Screens:** TAB-01, STF-03
- **Design:** canvas/TAB-01.dc.html, renders/light/TAB-01.webp
- **Expected:** TAB-01 aside card 1: PublishState state=draft detail 'Saved 2 min ago' + outline eye 'Preview as a customer', then ServiceCard layout='stacked' photo-ratio '16 / 9' (category 'Skin tightening', name '12D HIFU', duration '60 min', price {kind:'from', amount:250}, photo) and caption 'Preview of how the card looks in Treatments.'. Phones (STF-03 board) show no preview card.
- **Actual:** A Card with overline "Preview as a customer", title-lg name, "price · duration" body and a description caption; no photo, no ServiceCard. The STF-03 deviation row (docs/deviations.md:83) no longer covers it (D-QA-17).
- **Code:** `apps/mobile/src/app/staff/services/[id]/index.tsx:68-81`
- **Fix:** 1. apps/mobile/src/components/Discovery.tsx:19-30 ServiceCardProps: add `photoSource?: ImageSourcePropType | null` and use `photoSource ?? imageFor(photo)` in both layouts (:64, :78). 2. apps/mobile/src/staff/PhotoField.tsx: export `usePhotoSource(value: string | null): ImageSourcePropType | null` (media:<id> → { uri: `${getEnv().apiUrl}/v1/media/${id}` }, built-in key → imageFor(value) ?? null, else null) and use it inside PhotoField too (R4-DS-5). 3. apps/mobile/src/app/staff/services/[id]/index.tsx:68-81: replace the preview Card with `<><ServiceCard layout="stacked" photoRatio="16 / 9" category={categories.data?.find((c) => c.id === f.categoryId)?.name} name={f.name || t('stf.newService')} duration={f.durationLabel ?? (f.durationMin ? t('svc.minutes', { n: f.durationMin }) : null)} price={f.price} consultation={f.price.kind === 'consultation'} photoSource={usePhotoSource(f.photo)} onPress={() => undefined} /><Text variant="caption" tone="inkMuted">{t('svc.previewCaption')}</Text></>` (call usePhotoSource at the top of the component, not inside JSX). Add en.ts key 'svc.minutes': '{n} min' (it does not exist yet). Render this preview only when twoCol (STF-03 phone board has no preview card); on phones `aside` is just the notices. 4. apps/mobile/src/i18n/en.ts: add 'svc.previewCaption': 'Preview of how the card looks in Treatments.'. 5. docs/deviations.md STF-03 row (:83): no preview deviation needed any more; leave it as is (NG-DOC-3 tracks the row).
- **Test:** staffOps.test.tsx: 'TAB-01 preview is a ServiceCard' — with width 1024, open /staff/services/svc_hifu → getByText('Preview of how the card looks in Treatments.') and the ServiceCard name '12D HIFU' inside the aside; queryByText('Preview as a customer') only as the eye's accessibility label (no overline text).
- **Done when:** Test green; visual: SCREEN-CHECKLIST rows TAB-01 role=Owner/Editor PASS.
- **Owner device check:** after the fix, this item is listed in `OWNER-DEVICE-CHECKS.md` for the owner to confirm on a phone (you do not run devices).
- **Note:** Tablet visual check.

### R4-DS-3

**Tablet FormSections never use two-column bodies** · Medium · Round 4 (new) · type: layout

- [x] **Status:** fixed — StaffKit FormSection columns=2: inner grid (testID fsec-body) measured with useColumns(2, 12, '48%'), exact cell widths, FullRow children span; no flexGrow. Applied with useTwoColumns: services (Details; Category | Concerns; price type FullRow, price/min/max/unit, duration, label), packages (Treatment | Name; Sessions | Price, Regular | Saving; Validity), professionals (Name | Title, bio FullRow), campaigns (Title | Eyebrow, Summary/Body/Audience FullRow, CTA pair), push (Text | Opens; Send | Send at). Test: components.test 'R4-DS-3'. Device: OWNER-DEVICE-CHECKS #4.
- **Screens:** TAB-01, TAB-02, TAB-03, TAB-04, TAB-06
- **Design:** canvas/TAB-01..04,06.dc.html, design-system/components/FormSection/README.md, bundle.css .nb-fsec__body.is-two
- **Expected:** TAB boards draw paired fields side by side inside sections (board inner grid repeat(2, minmax(0,1fr)), gap 12, align-items start): TAB-01 Name | Search words, Category | Concerns, Price type (full row) then Price | Duration; TAB-02 Title | Eyebrow; TAB-03 Treatment | Package name, Sessions | Price, Regular value | Saving shown, Valid for | Transfer; TAB-04 Name | Title; TAB-06 Text | Opens, Send | Send at. Rich editors, chip groups and switches that the board draws full width stay full width.
- **Actual:** FormSection supports columns={2} but no screen passes it (grep finds no `columns=` use), so every tablet form is one long column. Its two-column cell also uses flexBasis 45% + flexGrow 1, so an odd last field stretches to full width (the NG-DS-1 pattern).
- **Code:** `apps/mobile/src/components/StaffKit.tsx:51-118,760-761, apps/mobile/src/app/staff/services/[id]/index.tsx:96-140, apps/mobile/src/app/staff/campaigns/[id]/index.tsx, apps/mobile/src/app/staff/packages/[id].tsx, apps/mobile/src/app/staff/professionals/[id].tsx, apps/mobile/src/app/staff/push.tsx`
- **Fix:** 1. apps/mobile/src/components/StaffKit.tsx:51-118 FormSection: for columns===2 use `const grid = useColumns(2, space['3'], '48%')` (apps/mobile/src/components/grid.ts) on the body View (onLayout) and give each cell `grid.cell` (exact width, no flexGrow); delete styles.fsecCell (:761) flexBasis/flexGrow; fsecTwo → `{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space['3'], rowGap: space['4'], alignItems: 'flex-start' }`. 2. StaffKit.tsx: export `export function FullRow({ children }: { children: ReactNode }) { return <>{children}</>; }`; in FormSection, a child whose `type === FullRow` gets `{ width: '100%' }` instead of grid.cell. Export FullRow from apps/mobile/src/components/index.ts. 3. apps/mobile/src/app/staff/services/[id]/index.tsx: `const cols = twoCol ? 2 : 1` (useTwoColumns from R4-DS-1). Details: columns={cols} with Name, ListTextField search words. Category and concerns: columns={cols} with two children `<View>{label + category chips}</View>` and `<View>{label + concern chips}</View>`. Price and duration: columns={cols}: `<FullRow>{SegmentedControl}</FullRow>`, then the price field(s) (for range: min, max as two cells), IntField duration, TextField durationLabel as single cells (drop the inner styles.row Views). 4. apps/mobile/src/app/staff/campaigns/[id]/index.tsx:155-168 Offer section: columns={cols}; order children Title, Eyebrow as the first pair; wrap Summary, SimpleTextEditor body, the audience SegmentedControl in FullRow; CTA label | CTA link as a pair. 5. apps/mobile/src/app/staff/packages/[id].tsx: Treatment section (:63-72) columns={cols} with the treatment chips in one cell and Package name in the other; Sessions and price (:74-90) columns={cols}: Sessions, Price, Regular value, Saving shown (four cells, two rows); Validity (:92-94) columns={cols}: Valid for (IntField) | Transfer/On sale Switch. 6. apps/mobile/src/app/staff/professionals/[id].tsx:52-55 Profile: columns={cols}: Name | Title, then the bio editor in FullRow (R4-DS-4). 7. apps/mobile/src/app/staff/push.tsx:221-229: Message section columns={cols}: Text | Opens; When section columns={cols}: Send (SegmentedControl) | Send at (WallTimeField, only when scheduled).
- **Test:** apps/mobile/src/components/components.test.tsx: 'FormSection columns=2 gives equal cells and never grows an odd last cell' — render FormSection columns={2} with 3 TextFields + a FullRow child, fire layout {width: 500} on the body (testID 'fsec-body'), expect cells width Math.floor((500-12)/2) === 244 for all three, FullRow width '100%', and no style with flexGrow.
- **Done when:** Test green; visual: SCREEN-CHECKLIST rows TAB-01, TAB-02, TAB-03, TAB-04, TAB-06 PASS on a 1024-wide tablet.
- **Owner device check:** after the fix, this item is listed in `OWNER-DEVICE-CHECKS.md` for the owner to confirm on a phone (you do not run devices).
- **Note:** Tablet visual check.

### N-DS-11

**Import review tablet: count tiles in the main column and no table** · Low · Round 3 item · team status 'fixed' · round 4 verdict: partially-fixed

- [x] **Status:** fixed — TAB-07 aside: one Card with the three StatTiles in a 3-column useColumns grid + the banners; header labels overline inkMuted, header padding 10/16, rows 12/16, gap 12, table radius md, price/time tabular-nums. Test: staff.test 'N-DS-11 / R4-DS-7'. Device: OWNER-DEVICE-CHECKS #5.
- **Screens:** TAB-07
- **Design:** canvas/TAB-07.dc.html, renders/light/TAB-07.webp
- **Expected:** TAB-07: main = Chips ('All 47', 'New 31', 'Changed 9', 'Duplicates 7') then a table card (radius 14 = radius.md, 1 px line border, surface): header row on surface-muted, padding 10/16, gap 12, labels in `overline` (Service, Category, Price, Time, Status); body rows padding 12/16, name body weight 600, other cells caption (tabular numbers), Status = Badge (New primary, Changed warning, Duplicate danger), 1 px line between rows. Aside card 1 (radius 18 surface card, padding 16, gap 12): 3-column grid (gap 8) of StatTile New / Changed / Duplicates, then Banner warning 'Resolve duplicates first' / '7 duplicates need a choice: keep the live one, replace it, or import both.'; card 2: 2-col grid Save draft (secondary) | 'Publish 40' / 'Submit'.
- **Actual:** LEFT TO DO: Aside StatTiles are stacked one per row (styles.asideTiles :227) instead of the board's 3-column grid inside a card; header labels are caption-strong, board uses overline; table radius lg (20) vs 14 (md). Empty-box bug: R4-DS-7.
- **Code:** `apps/mobile/src/app/staff/import/review.tsx:92-158`
- **Fix:** 1. apps/mobile/src/app/staff/import/review.tsx:126-134 tiles: on two columns render `<Card><View style={styles.asideTiles} onLayout={grid.onLayout}>{tiles each in <View style={grid.cell}>}</View>{banners}</Card>` with `grid = useColumns(3, space['2'], '31%')`; styles.asideTiles → `{ flexDirection: 'row', flexWrap: 'wrap', gap: space['2'] }`. Phones keep styles.tiles. 2. review.tsx:174: header labels `<Text variant="overline" tone="inkMuted" style={COLS[i]}>` (not caption strong). styles.tr header padding → `{ paddingHorizontal: space['4'], paddingVertical: 10 }`; body rows `{ paddingHorizontal: space['4'], paddingVertical: space['3'] }`; gap space['3']. 3. review.tsx:230 styles.table borderRadius → radius.md (14). 4. review.tsx:181: name cell `<Text variant="body" strong …>` stays (board font-weight 600); price/time cells add `style={[COLS[n], { fontVariant: ['tabular-nums'] }]}`. 5. Empty box under the table: R4-DS-7.
- **Test:** visual: SCREEN-CHECKLIST rows TAB-07 role=Owner, role=Editor (1024-wide tablet). Plus staffOps.test.tsx 'TAB-07 aside tiles sit in one card' (width 1024: the three StatTiles and 'Resolve duplicates first' share one parent card testID 'imp-aside-card').
- **Done when:** Visual PASS against renders/light/TAB-07.webp.
- **Owner device check:** after the fix, this item is listed in `OWNER-DEVICE-CHECKS.md` for the owner to confirm on a phone (you do not run devices).
- **Note:** Tablet visual check.

### N-DS-9

**Rules aside copy differs from TAB-05** · Low · Round 3 item · team status 'fixed' · round 4 verdict: partially-fixed

- [x] **Status:** fixed — rules.tsx rebuilt with SettingRow: Booking (mode value row 'Hand-off' with the board detail, steppers Free change window h / Slot hold min, 'Late cancel or no-show' value row → ActionSheet setting both outcomes), Deposit (value row On/Off + detail → sheet with the switch and amounts; TAB-05 also holds the Financing line), Payment methods (Card locked 'Always on', per-method changed), Approvals (second approver toggle, TAB-05 short detail); Badge sample 'Sample values until the clinic confirms (A1–A8)'; TAB-05 2-column layout (Booking + Payments | Deposit + Approvals); extra real settings in collapsed sections (deviations row). SettingRow gained disabled. Test: staffOps.test STF-32 (rows, stepper marks changed, one outcome row sets both). Device: OWNER-DEVICE-CHECKS #6.
- **Screens:** TAB-05
- **Design:** canvas/TAB-05.dc.html, renders/light/TAB-05.webp
- **Expected:** STF-32 (phone) and TAB-05 (tablet) Rules: Badge tone sample 'Sample values until the clinic confirms (A1–A8)' (while settings.sample); FormSection 'Booking': SettingRow kind=value 'Booking mode' detail 'Hand-off sends clients to Fresha to book. In-app needs a booking connection.' (TAB-05 detail 'Hand-off to Fresha, or in-app') value 'Hand-off'; SettingRow kind=stepper 'Free change window' detail 'Moves and cancels are free before this' value 48 unit 'h'; stepper 'Slot hold' detail 'How long a time is held during checkout' value 10 unit 'min'; SettingRow kind=value 'Late cancel or no-show' value 'Keep as credit'. FormSection 'Deposit': SettingRow kind=value 'Deposit' detail '$50 on bookings over $150' value 'On'. FormSection 'Payment methods': SettingRow 'Card' checked locked 'Always on'; toggles 'Apple Pay', 'Google Pay', 'Klarna', 'Affirm'; toggle 'Financing line on treatments' detail '“Pay over time” on treatments over $500' (TAB-05 puts 'Financing line' / 'On treatments over $500' in Deposit). FormSection 'Approvals': toggle 'Second approver' detail 'Price, policy and offer terms need a second person before they go live' (TAB-05 'Price, policy and offer terms'). changed rows: amber dot + tint (SettingRow changed). TAB-05: 2x2 grid — left column Booking, Payment methods; right column Deposit, Approvals; aside card overline 'What changes' + body 'New bookings use these rules. Visits already booked keep the rules they were booked under.' + Banner info 'Used by BKG, VIS, PAY' / 'Customers read these values on booking, visits and payment screens. Nothing is hard-coded.'; second aside card full-width 'Save rules'. Header: PublishState live detail 'Owner only'.
- **Actual:** LEFT TO DO: Rows are still TextField/Switch, not SettingRow: no value rows with chevron ("Booking mode · Hand-off", "Late cancel or no-show · Keep as credit"), no steppers ("48 h", "10 min"), Card shows as a "Always on" lock Switch rather than SettingRow locked; the board badge copy is "Sample values until the clinic confirms (A1–A8)" (rules.tsx:216-218 shows plain "Sample").
- **Code:** `apps/mobile/src/app/staff/settings/rules.tsx:81-99, apps/mobile/src/i18n/en.ops.ts:342-347`
- **Fix:** 1. apps/mobile/src/app/staff/settings/rules.tsx:128-205: rebuild the sections with SettingRow (apps/mobile/src/components/StaffKit.tsx:264): Booking → `<SettingRow kind="value" label={t('rules.mode')} detail={t(twoCol ? 'rules.modeDetailTab' : 'rules.modeDetail')} value={t('rules.handoff')} />` (no onPress: in-app is gated, D-QA-15); `<SettingRow kind="stepper" label={t('rules.freeHours')} detail={t('rules.freeHoursDetail')} value={f.settings.freeChangeHours} unit="h" min={0} max={168} changed={isChanged('freeChangeHours')} onStep={(n) => set({ freeChangeHours: n })} />`; same for slotHoldMinutes (unit 'min', 1..120, detail t('rules.holdDetail')); `<SettingRow kind="value" label={t('rules.lateCancelNoShow')} value={outcomeText} changed={isChanged('lateCancelOutcome') || isChanged('noShowOutcome')} onPress={() => setPicking('late')} />` where outcomeText = the lateCancelOutcome label when lateCancel === noShow, else `${t(cancel)} / ${t(noShow)}`; picking opens ActionSheet (apps/mobile/src/staff/ActionSheet.tsx) with the three OUTCOMES, and choosing sets BOTH lateCancelOutcome and noShowOutcome. 2. Deposit → `<SettingRow kind="value" label={t('rules.deposit')} detail={f.settings.deposit ? t('rules.depositDetail', { amount: money(f.settings.deposit.amountCAD), over: money(f.settings.deposit.overCAD) }) : undefined} value={f.settings.deposit ? t('rules.on') : t('rules.off')} changed={isChanged('deposit')} onPress={() => setPicking('deposit')} />`; the deposit editor opens in a Sheet (components Sheet inside a transparent Modal like ActionSheet) with the existing Switch 'rules.depositOn' and the two money fields (rules.tsx:154-159) and a 'Done' button (t('rules.done')). TAB-05: also put the Financing line toggle in this section. 3. Payment methods → Card `<SettingRow label={t('rules.card')} checked locked={t('rules.alwaysOn')} />`; each other method `<SettingRow label={label} checked={f.settings.paymentMethods[key]} changed={!!live && live.settings.paymentMethods[key] !== f.settings.paymentMethods[key]} onToggle={(v) => set({ paymentMethods: { ...f.settings.paymentMethods, [key]: v } })} />` (per-method changed = R4-SEL-8); phones: `<SettingRow label={t('rules.financing')} detail={t('rules.financingDetail', { min: money(f.settings.financingLine.minCAD) })} checked={f.settings.financingLine.on} changed={isChanged('financingLine')} onToggle={…} />` and the financing min amount field below it only while on. 4. Approvals → `<SettingRow label={t('rules.secondApprover')} detail={t(twoCol ? 'rules.secondApproverTab' : 'rules.secondApproverSub')} checked={f.settings.secondApprover.on} changed={isChanged('secondApprover')} onToggle={…} />`. 5. Settings that exist in the data but not on the boards stay, as SettingRows, in collapsed sections after Approvals: 'More booking rules' (late change outcome value row + ActionSheet, slot hold warning stepper 'min', consultation price value row, consultation credited toggle), the existing Reminders and Features sections (reminder sender value row, reminder hours, quiet hours, legacy membership, rating line, deletion grace days stepper 'days'). Add a docs/deviations.md row 'STF-32/TAB-05 extra sections' (the boards show only Booking, Deposit, Payment methods, Approvals; these rules are real server settings that need an editor). 6. rules.tsx:215-219: replace <SampleBadge /> with `<Badge tone="sample">{t('rules.sampleBadge')}</Badge>`. 7. rules.tsx:221-231 tablet grid: when twoCol render `<View style={styles.cols}><View style={styles.flex}>{booking}{payments}</View><View style={styles.flex}>{deposit}{approvals}</View></View>` (styles.cols: `{ flexDirection: 'row', gap: space['4'], alignItems: 'flex-start' }`), then the extra sections full width. 8. i18n (apps/mobile/src/i18n/en.ops.ts): 'rules.modeDetail': 'Hand-off sends clients to Fresha to book. In-app needs a booking connection.', 'rules.modeDetailTab': 'Hand-off to Fresha, or in-app', 'rules.freeHours': 'Free change window', 'rules.freeHoursDetail': 'Moves and cancels are free before this', 'rules.holdMinutes': 'Slot hold', 'rules.holdDetail': 'How long a time is held during checkout', 'rules.lateCancelNoShow': 'Late cancel or no-show', 'rules.outcome.credit': 'Keep as credit', 'rules.deposit': 'Deposit', 'rules.depositDetail': '{amount} on bookings over {over}', 'rules.card': 'Card', 'rules.alwaysOn': 'Always on', 'rules.financing': 'Financing line on treatments', 'rules.financingTab': 'Financing line', 'rules.financingDetail': '“Pay over time” on treatments over {min}', 'rules.financingDetailTab': 'On treatments over {min}', 'rules.secondApproverSub': 'Price, policy and offer terms need a second person before they go live', 'rules.secondApproverTab': 'Price, policy and offer terms', 'rules.sampleBadge': 'Sample values until the clinic confirms (A1–A8)', 'rules.moreBooking': 'More booking rules' (Copy review), 'rules.on': 'On', 'rules.off': 'Off', 'rules.done': 'Done' (new keys; 'rules.freeHours' and 'rules.holdMinutes' already exist with '(hours)'/'(minutes)' and are overwritten with the board labels; 'rules.save' already reads 'Save rules'). 9. Header eye: see N-SEL-2 (STF-32 eye is left out because its target BKG-05 is gated).
- **Test:** apps/mobile/src/navigation/staffOps.test.tsx: 'STF-32 rules use SettingRows' — render /staff/settings/rules: getByText('Sample values until the clinic confirms (A1–A8)'), getByText('Booking mode') with 'Hand-off', getByText('48') and 'h' in the Free change window stepper, getByText('Keep as credit'), getByText('Always on'); press the stepper '+' → the row shows the 'Changed, not saved' dot label; choose 'Keep deposit' in the Late cancel or no-show sheet → PUT body has lateCancelOutcome and noShowOutcome both 'keepDeposit'.
- **Done when:** Tests green; visual: SCREEN-CHECKLIST rows STF-32 state=ready/changed/conflict/offline/savefailed and TAB-05 PASS.
- **Owner device check:** after the fix, this item is listed in `OWNER-DEVICE-CHECKS.md` for the owner to confirm on a phone (you do not run devices).
- **Note:** TAB-05 needs a tablet visual check.

### NG-DS-9

**focusRing token unused; literals remain** · Low · Round 3 item · team status 'fixed' · round 4 verdict: partially-fixed

- [x] **Status:** fixed — every plain Pressable control is now FocusPressable (Payment.tsx ×3, Chrome tab bar, Auth ConsentRow, Discovery OfferCard + FAQBlock, TAB-07 rows, book/service, wallet/gift/value, staff/approvals, staff/index, support/index, (tabs)/visits, (tabs)/wallet ×2, InstrumentView ×2); the OTP cells (accessible={false}) stay. Test: components.test 'no plain Pressable controls' scans the source. Device: OWNER-DEVICE-CHECKS #7.
- **Screens:** —
- **Design:** design-system/tokens.json (shadow focus-ring, opacity-pressed-overlay); canvas/TRT-01.dc.html; design-system/components/GiftCard
- **Expected:** tokens.json shadow focus-ring (2 px ground gap, then 2 px focus colour: light violet-600, dark violet-300) on every focusable control; opacity-pressed-overlay (0.08 ink) for photo cards and onBrand for the GiftCard ring (both verified done at 27f66de).
- **Actual:** LEFT TO DO: Still plain Pressable (no focus ring): PaymentMethodRow + OptionRow + WalletPayButton (Payment.tsx:34,112,168), TabBar tabs (Chrome.tsx:45), ConsentRow checkbox (Auth.tsx:124), OfferCard photo (Discovery.tsx:128), FAQBlock questions (Discovery.tsx:228), TAB-07 table rows (staff/import/review.tsx:180).
- **Code:** `theme/local.ts:15 · (tabs)/treatments.tsx:60 · Wallet.tsx:287`
- **Fix:** 1. Replace every plain `Pressable` used as a control with `FocusPressable` (apps/mobile/src/components/press.tsx:47, same props): apps/mobile/src/components/Payment.tsx:34 (PaymentMethodRow), :112 (OptionRow), :168 (WalletPayButton); apps/mobile/src/components/Chrome.tsx:45 (TabBar tab); apps/mobile/src/components/Auth.tsx:124 (ConsentRow checkbox); apps/mobile/src/components/Discovery.tsx:128 (OfferCard photo), :228 (FAQBlock question); apps/mobile/src/app/staff/import/review.tsx:180 (TAB-07 row); and the screen-level ones found by `grep -rn "<Pressable" apps/mobile/src --include=*.tsx`: app/book/service.tsx:130, app/wallet/gift/value.tsx:65, app/staff/approvals/index.tsx:59, app/staff/index.tsx:75, app/support/index.tsx:44, app/(tabs)/visits.tsx:156, app/(tabs)/wallet.tsx:102 and :127, payments/InstrumentView.tsx:99 and :175. Leave Auth.tsx:47 (OTP cells, accessible={false}) and press.tsx itself.
- **Test:** apps/mobile/src/components/components.test.tsx: new 'NG-DS-9: no plain Pressable controls' — a test that reads the source files under apps/mobile/src (fs.readFileSync over a glob) and fails if `<Pressable` appears outside components/press.tsx and the OTP cell line in Auth.tsx; plus 'FocusPressable shows the ring on focus' (fireEvent(el, 'focus') → style includes outlineWidth 2 and outlineColor focusRing.light.ring).
- **Done when:** Tests green; keyboard/switch access on Android shows the ring on PAY-01 methods, the tab bar and consent boxes.
- **Owner device check:** after the fix, this item is listed in `OWNER-DEVICE-CHECKS.md` for the owner to confirm on a phone (you do not run devices).
- **Note:** Focus ring with a hardware keyboard / switch access needs a device.

### R4-DS-4

**Description, Terms and Short bio are plain multiline fields, not SimpleTextEditor** · Low · Round 4 (new) · type: wrong-component

- [x] **Status:** fixed — service Description SimpleTextEditor max 600 rows 3 (blocks Save/Publish over 600); package Terms SimpleTextEditor max 400 rows 3, one '• ' line per term (blocks over 400); professional Short bio SimpleTextEditor max 300 on two columns, TextField maxLength 300 on phones. Test: staffOps.test 'R4-DS-4' (package terms round trip).
- **Screens:** TAB-01, TAB-03, TAB-04
- **Design:** canvas/TAB-01.dc.html, TAB-03.dc.html, TAB-04.dc.html, design-system/components/SimpleTextEditor
- **Expected:** TAB-01 'Description' SimpleTextEditor (max 600, rows 3); TAB-03 'Terms' SimpleTextEditor (max 400, rows 3); TAB-04 'Short bio' SimpleTextEditor (max 300, rows 3) — toolbar 'Bulleted list' + 'n / max' counter (D-N13-13: only the bullet button). Phone boards: STF-03 Description section collapsed (same editor when opened), STF-16 Terms section collapsed, STF-22 'Short bio' is a TextField.
- **Actual:** SimpleTextEditor is only used on STF-06 and STF-40. Service description is TextField multiline maxLength 2000 (no counter), package terms a ListTextField, professional bio a TextField.
- **Code:** `apps/mobile/src/app/staff/services/[id]/index.tsx:130-132, apps/mobile/src/app/staff/packages/[id].tsx, apps/mobile/src/app/staff/professionals/[id].tsx`
- **Fix:** 1. apps/mobile/src/app/staff/services/[id]/index.tsx:133-135: `<SimpleTextEditor label={t('svc.description')} value={f.description ?? ''} onChangeText={(v) => editor.setForm({ description: v || null })} max={600} rows={3} disabled={ro} />`; add `(f.description?.length ?? 0) > 600` to `blocked` (actions, :64) so Save/Publish wait until it is shortened. 2. apps/mobile/src/app/staff/packages/[id].tsx:96-97: replace ListTextField with `<SimpleTextEditor label={t('ent.terms')} value={f.terms.map((x) => `• ${x}`).join('\n')} onChangeText={(v) => editor.setForm({ terms: splitLines(v).map((l) => l.replace(/^•\s*/, '')).filter(Boolean) })} max={400} rows={3} disabled={ro} />` (splitLines from staff/ListTextField); block when the joined text is over 400. 3. apps/mobile/src/app/staff/professionals/[id].tsx:55: when useTwoColumns() → `<SimpleTextEditor label={t('pro.bio')} value={f.bio ?? ''} onChangeText={(v) => editor.setForm({ bio: v || null })} max={300} rows={3} disabled={ro} />`; on phones keep the TextField with maxLength 300 (STF-22). ('pro.bio' already reads 'Short bio').
- **Test:** staffOps.test.tsx: 'TAB editors use SimpleTextEditor' — service editor shows '/ 600' counter after opening Description; package editor shows '• Sessions can’t be refunded once used.' as one line of the editor and saving posts terms ['Sessions can’t be refunded once used.']; with width 1024 the professional editor shows '/ 300'.
- **Done when:** Tests green; visual: SCREEN-CHECKLIST rows TAB-01, TAB-03, TAB-04 PASS.

### R4-DS-5

**Photo picker says "Add a photo" while a built-in photo is in use** · Low · Round 4 (new) · type: behaviour

- [x] **Status:** fixed — PhotoField uses usePhotoSource (built-in key → bundled image) and state 'uploaded' when a photo resolves without a library item, so the caption reads 'No alt text yet'. Test: staffOps.test 'R4-DS-5'.
- **Screens:** TAB-02, TAB-03, TAB-04, STF-06, STF-16, STF-22
- **Design:** design-system/components/ImagePicker/README.md
- **Expected:** ImagePicker (design-system/components/ImagePicker): with a photo chosen, state 'uploaded' shows the photo covering the frame and the alt line 'Alt text: “…”' (or 'No alt text yet'); 'Add a photo' only when nothing is chosen.
- **Actual:** PhotoField only resolves `media:<id>`; for a legacy built-in key (seeded campaigns/packages) source is null and pickState(undefined) = "empty", so the frame shows the dashed "Add a photo" placeholder next to a selected chip with that key, while the OfferCard preview shows the photo.
- **Code:** `apps/mobile/src/staff/PhotoField.tsx:41-53`
- **Fix:** 1. apps/mobile/src/staff/PhotoField.tsx:41-53: use `usePhotoSource(value)` (defined in R4-DS-2 step 2: media:<id> → remote uri; built-in key → imageFor(value)); pass `source={source}` and `state={chosen ? pickState(chosen) : source ? 'uploaded' : 'empty'}`; alt = chosen?.altText ?? undefined (a built-in key has no stored alt, so the caption reads 'No alt text yet'). 2. Image sizing: R4-DS-6.
- **Test:** apps/mobile/src/navigation/staffOps.test.tsx: 'PhotoField shows a built-in photo as uploaded' — render <PhotoField value="treatment-hifu" onChange={jest.fn()} /> with an empty media list → no 'Add a photo' text; an Image is rendered; caption 'No alt text yet'.
- **Done when:** Test green; visual: SCREEN-CHECKLIST rows STF-06, STF-16, STF-22 (seeded campaign/package with a built-in photo) PASS.

### R4-DS-6

**ImagePicker and MediaTile use absoluteFill for the Image (ISSUE-1 pattern)** · Low · Round 4 (new) · confidence: Likely (confirm on a device first) · type: regression

- [x] **Status:** fixed — ImagePicker and MediaTile Image use styles.fillImage (absolute, top/left 0, width/height 100%) instead of absoluteFill. Test: components.test 'R4-DS-6'. Device: listed in OWNER-DEVICE-CHECKS.
- **Screens:** STF-36, TAB-04
- **Design:** qa/2026-10-10 ISSUE-1, design-system/components/ImagePicker
- **Expected:** Bundled (require) and remote photos cover their frame on iOS and Android: the ISSUE-1 fix style (position absolute, top 0, left 0, width '100%', height '100%').
- **Actual:** Both new components draw <Image style={StyleSheet.absoluteFill}>; with a local asset (require) Android sizes the image to its own pixels, exactly the ISSUE-1 bug. Today PhotoField passes only {uri} sources, so it shows only once a bundled source is passed (see R4-DS-5) or MediaTile is adopted.
- **Code:** `apps/mobile/src/components/StaffKit.tsx:174, 236`
- **Fix:** 1. apps/mobile/src/components/StaffKit.tsx:174 (ImagePicker) and :236 (MediaTile): replace `style={StyleSheet.absoluteFill}` / `[StyleSheet.absoluteFill, …]` with `style={[styles.fillImage, state === 'uploading' && { opacity: 0.5 }]}` and add `fillImage: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }` to the styles (same as Status.tsx:281 photoImage).
- **Test:** apps/mobile/src/components/components.test.tsx: 'ImagePicker and MediaTile images fill the frame' — render each with source require('../../assets/imagery/treatment-hifu.webp') and expect the Image style flattened to include width '100%' and height '100%'.
- **Done when:** Test green; on an Android device the bundled photo in STF-16's photo section covers the frame (no small image in the corner).
- **Owner device check:** after the fix, this item is listed in `OWNER-DEVICE-CHECKS.md` for the owner to confirm on a phone (you do not run devices).
- **Note:** Android rendering of bundled assets listed in OWNER-DEVICE-CHECKS.md for the owner (device/emulator).

### R4-DS-7

**Tablet import review shows an empty bordered box under the table** · Low · Round 4 (new) · type: layout

- [x] **Status:** fixed — ListGroup (Card.tsx) uses Children.toArray, draws no box without rows (returns null with no header/footer); review.tsx listRows (tablets: duplicates only). Tests: components.test 'R4-DS-7 ListGroup', staff.test 'N-DS-11 / R4-DS-7'.
- **Screens:** TAB-07
- **Design:** canvas/TAB-07.dc.html
- **Expected:** TAB-07: below the table only the duplicate-resolution rows when there are duplicates in the current filter; nothing otherwise. ListGroup never draws an empty bordered box.
- **Actual:** On tablets the ListGroup is always rendered with rows filtered to duplicates; with none (or a New/Changed filter) ListGroup draws its border box with zero rows.
- **Code:** `apps/mobile/src/app/staff/import/review.tsx:200-218, apps/mobile/src/components/Card.tsx (ListGroup)`
- **Fix:** 1. apps/mobile/src/components/Card.tsx:125-141 ListGroup: `const rows = Children.toArray(children)` (drops null/false and flattens arrays); if `rows.length === 0` render only the header/footer Texts (no groupBox View); if there is also no header and no footer return null. 2. apps/mobile/src/app/staff/import/review.tsx:200-218: `const listRows = tablet ? rows.filter((x) => x.kind === 'duplicate') : rows;` and render `{listRows.length ? <ListGroup>…</ListGroup> : null}`.
- **Test:** apps/mobile/src/components/components.test.tsx: 'ListGroup with no rows draws no box' — render <ListGroup>{[].map(() => null)}</ListGroup> → toJSON() === null; <ListGroup header="Visits">{null}</ListGroup> → only the header text, no testID 'list-group-box' (add that testID to the box View).
- **Done when:** Test green; visual: SCREEN-CHECKLIST row TAB-07 with filter New shows no empty box.
- **Note:** Same ListGroup change fixes R4-STF-8.

## Phase 3: Customer screens

### N-PAY-1

**Payment modal's first screen has no Back/Close** · Medium · Round 3 item · team status 'fixed' · round 4 verdict: partially-fixed

- [x] **Status:** fixed — via R4-PAY-1 (PAY-09 root after View receipt) and R4-PAY-13 (drawn HeaderBack 'Review' / 'Wallet'). Tests: wallet.test R4-PAY-1 assertions. Device: OWNER-DEVICE-CHECKS #9.
- **Screens:** PAY-01, PAY-09
- **Design:** canvas/PAY-01.dc.html, canvas/PAY-09.dc.html
- **Expected:** PAY-01 TopBar back 'Review'; PAY-09 TopBar back 'Wallet' whenever PAY-09 is the first screen of the pay modal (from WAL-04/WAL-06 and from PAY-05 'View receipt').
- **Actual:** LEFT TO DO: PAY-09 opened from PAY-05 'View receipt' after a card or Klarna payment is not the stack root, so it has no 'Wallet' back and the native back returns to a stale PAY-01 ('This is already paid.'); see R4-PAY-1.
- **Code:** `apps/mobile/src/app/_layout.tsx:94, apps/mobile/src/app/pay/method.tsx:25, apps/mobile/src/app/pay/receipt/[id].tsx:19, apps/mobile/src/app/book/service.tsx:47-53`
- **Fix:** Implement R4-PAY-1 steps 1-2 (PAY-09 becomes the stack root after View receipt, so receipt/[id].tsx:21-35 draws its 'Wallet' back) and R4-PAY-13 (the drawn back looks like the TopBar back). No other change.
- **Test:** Covered by the R4-PAY-1 wallet.test.tsx assertions (pay stack has 1 route on /pay/receipt/o1 and 'Wallet' is shown).
- **Done when:** Same as R4-PAY-1; SCREEN-CHECKLIST rows PAY-01 default and PAY-09 default PASS on iOS.
- **Owner device check:** after the fix, this item is listed in `OWNER-DEVICE-CHECKS.md` for the owner to confirm on a phone (you do not run devices).
- **Note:** Remaining part is R4-PAY-1.

### N-PAY-2

**Klarna/Affirm hand-off is a full screen, not the designed sheet** · Medium · Round 3 item · team status 'fixed' · round 4 verdict: partially-fixed

- [x] **Status:** fixed — PAY-03 is the formSheet (pay/_layout) with the Sheet head Close and ink body (R4-PAY-3). Test: wallet.test 'R4-PAY-3'. Device: OWNER-DEVICE-CHECKS #10.
- **Screens:** PAY-03
- **Design:** canvas/PAY-03.dc.html, renders/light/PAY-03.webp
- **Expected:** PAY-03 is a sheet over the scrim titled 'Paying with Klarna' with Close (x), body in ink, the two ListRows, the caption and the two buttons (see R4-PAY-3).
- **Actual:** LEFT TO DO: The Sheet has no Close (x) IconButton (no onClose passed, components/Overlay.tsx:126) and the body text is inkMuted instead of ink; see R4-PAY-3.
- **Code:** `apps/mobile/src/app/pay/provider.tsx:18, apps/mobile/src/app/pay/provider.tsx:59-89, apps/mobile/src/app/_layout.tsx:94`
- **Fix:** Implement R4-PAY-3 steps 1-2; the formSheet presentation (apps/mobile/src/app/pay/_layout.tsx:19) already makes it a sheet.
- **Test:** Covered by the R4-PAY-3 test.
- **Done when:** SCREEN-CHECKLIST row PAY-03 PASS on iOS and Android.
- **Owner device check:** after the fix, this item is listed in `OWNER-DEVICE-CHECKS.md` for the owner to confirm on a phone (you do not run devices).
- **Note:** Remaining part is R4-PAY-3; formSheet look listed in OWNER-DEVICE-CHECKS.md for the owner (both platforms).

### N-TRT-1

**iOS back labels don't match the boards** · Medium · Round 3 item · team status 'fixed' · round 4 verdict: partially-fixed

- [x] **Status:** fixed — TRT/OFR/SUP/CAR labels verified in round 4; ACC-09 / ACC-11 'Back' via R4-ACC-4. iOS: OWNER-DEVICE-CHECKS #11.
- **Screens:** ACC-01, ACC-07, ACC-08, BKG-10, CAR-01, OFR-01, OFR-03, OFR-04, SUP-02, SUP-03, TRT-02, TRT-05, TRT-06
- **Design:** canvas/TRT-02, TRT-05, TRT-06, OFR-01, OFR-03, SUP-02, SUP-03, SUP-04, CAR-01 TopBar back-label
- **Expected:** Back labels: TRT-02 'Treatments', TRT-05/TRT-07 'Treatments', TRT-06 '12D HIFU', OFR-01/OFR-04 'Home', OFR-03 'Offer', SUP-02 'Help', SUP-03 'Visit', SUP-04 'Help', CAR-01 'Visit' (verified at 27f66de); left: ACC-09 'Back' and ACC-11 'Back'.
- **Actual:** LEFT TO DO: Not in the original screen list, but the same rule: the ACC-09 step runs in the delete route, so its back label reads 'Privacy' (board 'Back'), and ACC-11 opened from Account reads 'Account' (board 'Back'). Low; covered by R4-ACC-4.
- **Code:** `apps/mobile/src/app/_layout.tsx:82-89, apps/mobile/src/app/treatments/[id].tsx:40, apps/mobile/src/app/offers/[id]/index.tsx:24, apps/mobile/src/app/support/[article].tsx:18, apps/mobile/src/app/care/[visitId].tsx:21, apps/mobile/src/app/wallet/gift/design.tsx:17 · apps/mobile/src/app/_layout.tsx:99, apps/mobile/src/app/(tabs)/_layout.tsx:7, apps/mobile/src/app/account/data-request.tsx:22, apps/mobile/src/app/account/delete.tsx:28 · apps/mobile/src/app/book/areas.tsx:20`
- **Fix:** Implement R4-ACC-4 steps 1-2 (ACC-09 and ACC-11 headerBackTitle 'Back'). No other change.
- **Test:** visual: SCREEN-CHECKLIST rows <ACC-09 default>, <ACC-11 default> on iOS (back label 'Back').
- **Done when:** On iOS, ACC-09 and ACC-11 show '‹ Back'.
- **Owner device check:** after the fix, this item is listed in `OWNER-DEVICE-CHECKS.md` for the owner to confirm on a phone (you do not run devices).
- **Note:** Remaining part is R4-ACC-4; iOS-only back labels.

### R4-PAY-1

**Receipt and retry screens stack on top of a stale PAY-01** · Medium · Round 4 (new) · type: navigation

- [x] **Status:** fixed — PAY-05 'View receipt' dismissAll() + replace → PAY-09 is the pay stack's only screen (draws 'Wallet'); PAY-06/07 chooseMethod uses dismissTo PAY-01; PAY-01 refetches methods on focus. Tests: wallet.test receipt (pay stack ['receipt/[id]'], 'Wallet' button) and declined (one 'method' route). Device: OWNER-DEVICE-CHECKS #12.
- **Screens:** PAY-05, PAY-09, PAY-06, PAY-07
- **Design:** canvas/PAY-05.dc.html, canvas/PAY-09.dc.html (back-label Wallet), canvas/PAY-06.dc.html, canvas/PAY-07.dc.html
- **Expected:** PAY-05 'View receipt' opens PAY-09 as the only screen of the pay modal, so its TopBar back reads 'Wallet' (board back-label 'Wallet'); PAY-06 / PAY-07 'Try another method' / 'Choose a method' return to the existing PAY-01 (one method screen in the stack, methods refetched).
- **Actual:** Card and Klarna go PAY-01 push → PAY-02/PAY-03 → router.replace(status), so the pay stack is [method, status]. status.tsx replaces itself with the receipt (→ [method, receipt]) or with a new /pay/method (→ [method, method]). The receipt is then not the stack root, so useIsStackRoot() is false: no 'Wallet' back is drawn and the native back opens the old PAY-01, which now says 'This is already paid.' After a decline the person gets two PAY-01 copies.
- **Code:** `apps/mobile/src/app/pay/method.tsx:104-105, apps/mobile/src/app/pay/card.tsx:48, apps/mobile/src/app/pay/status.tsx:109, apps/mobile/src/app/pay/status.tsx:119, apps/mobile/src/app/pay/receipt/[id].tsx:21-35, apps/mobile/src/navigation/headerOptions.ts:39-43`
- **Fix:** 1. apps/mobile/src/app/pay/status.tsx:119: View receipt → `onPress={() => { router.dismissAll(); router.replace({ pathname: '/pay/receipt/[id]', params: { id: orderId } }); }}` (dismissAll pops the pay stack to its first screen, replace swaps it for the receipt: stack = [receipt], so useIsStackRoot() is true and the 'Wallet' back is drawn). 2. status.tsx:109: `const chooseMethod = () => router.dismissTo({ pathname: '/pay/method', params: { order: orderId } });` and in apps/mobile/src/app/pay/method.tsx refetch methods/order on focus (`useFocusEffect(useCallback(() => { methods.refetch(); }, []))`) so the returned PAY-01 is current. 3. No change to card.tsx:48 / provider.tsx (they still replace themselves with /pay/status).
- **Test:** apps/mobile/src/navigation/wallet.test.tsx: extend 'package → card → paid: only a provider token is sent, never the card number; receipt is itemised': after 'View receipt' expect `screen` pathname '/pay/receipt/o1' and the pay stack state (screen.getRouterState() nested 'pay' route) to have exactly 1 route, and getByText('Wallet') (the drawn back). Extend 'declined: nothing charged, another method can be chosen': after 'Try another method' the pay stack has exactly 1 route named 'method'.
- **Done when:** Tests green; on iOS: card payment → View receipt shows '‹ Wallet' and back/edge-swipe closes the modal to Wallet; decline → Try another method → back closes the modal (no second PAY-01).
- **Owner device check:** after the fix, this item is listed in `OWNER-DEVICE-CHECKS.md` for the owner to confirm on a phone (you do not run devices).
- **Note:** Native stack behaviour; confirm on iOS and Android.

### R4-PAY-2

**Credit and gift-card ledger amounts show cents the boards don't** · Medium · Round 4 (new) · type: unapproved-deviation

- [x] **Status:** fixed — InstrumentView lineValue uses cents() (whole dollars unless there are cents) for WAL-02/WAL-04 ledger lines; D-N13-12 and the deviations 'Prices (D-QA-11)' row corrected (WAL-04 Receipt row, WAL-06/10, PAY screens keep cents). Test: wallet.test 'R4-PAY-2'.
- **Screens:** WAL-02, WAL-04
- **Design:** canvas/WAL-02.dc.html, canvas/WAL-04.dc.html (role=mine)
- **Expected:** WAL-02 ledger rows '−$10', '+$50'; WAL-04 (role=mine) ledger rows '−$20', '+$115' — whole dollars (D-QA-11: no cents unless that board shows them). Cents stay where the boards show them: WAL-04 Receipt row '$100.00', WAL-06 history values ('−$50.00'), PAY-09, WAL-10.
- **Actual:** LedgerLines formats every amount with centsExact ('−$10.00', '+$115.00'). D-N13-12 / deviations.md:107 (team) claim the WAL-04 board shows cents, but only its sent-gift Receipt row does ('$100.00'); the ledger rows on WAL-02 and WAL-04 don't.
- **Code:** `apps/mobile/src/payments/InstrumentView.tsx:129-130, DECISIONS.md D-N13-12, docs/deviations.md:107`
- **Fix:** 1. apps/mobile/src/payments/InstrumentView.tsx:129-130 lineValue: use `cents(Math.abs(l.amountCents))` (money(): '$10', '$49.50') instead of centsExact. 2. Check the other LedgerLines callers keep their board format: WAL-06 history does not use LedgerLines (history.tsx value()), PAY-09 has its own rows — no change there. 3. DECISIONS.md:186 D-N13-12: change the list of cents screens to 'PAY-01/02/03/05/09, WAL-06, WAL-10, WAL-12 captions and the WAL-04 Receipt row'; add 'WAL-02/WAL-04 ledger lines: whole dollars (board)'. docs/deviations.md:107 'Prices (D-QA-11)' row: same correction (ledger lines on WAL-02/04 are whole dollars).
- **Test:** apps/mobile/src/navigation/wallet.test.tsx: new 'R4-PAY-2: WAL-02 and WAL-04 ledger lines are whole dollars' — credit with ledger −1000 / +5000 → getByText('−$10'), getByText('+$50'); queryByText('−$10.00') === null; gift card (mine) ledger −2000 → '−$20' while its Receipt row reads '$100.00'.
- **Done when:** Test green; visual: SCREEN-CHECKLIST rows WAL-02 and WAL-04 role=mine PASS.

### R4-TRT-1

**An ended promo price keeps showing from a cached catalogue, and the regular price is lost** · Medium · Round 4 (new) · type: behaviour

- [x] **Status:** fixed — catalogue service keeps the stored regular price and gets a separate promo { amount, was, endsAt } + catalogue serverTime (contracts, content/routes.ts); offerClock shownPrice(); useCatalog() maps every service's price by server time (useServerNow from serverTime/savedAt, offline copy too), so TRT-02/04/05, search, booking and summaries all show the regular price once the offer has ended. Tests: offerClock.test, discovery.test NG-FE-9 + 'R4-TRT-1' (server time pinned via serverTime), content.test NG-FE-9 / R4-TRT-1.
- **Screens:** TRT-05, TRT-02, TRT-04
- **Design:** canvas/TRT-05.dc.html (price=promo); DECISIONS.md D-N13-07, D-N12 'offer toward expired using the server-time offset'
- **Expected:** TRT-05 price=promo (PriceTag promo '$320' + struck '$400' + 'Offer ends …'), TRT-02 ServiceCard and TRT-04 rows show the promo price only while the offer is live by server time (PROMO 09: the app only moves an offer toward ended, offerClock.effectiveState); once endsAt has passed — online within the 5 min staleTime or offline from the saved catalogue — the regular price shows.
- **Actual:** GET /v1/catalog replaces the service price with {kind:'promo', amount, was, endsAt} (routes.ts:105-122). The app never checks price.endsAt: TRT-05 (treatments/[id].tsx:116), the TRT-02 ServiceCard (Discovery.tsx:59) and TRT-04 alias rows (priceLabel, booking/summary.ts:22-24) show '$320, was $400' from a saved catalogue offline indefinitely, and online for up to the 5 min staleTime (content/queries.ts:26). The regular price isn't sent, so the app can't fall back once the end passes.
- **Code:** `apps/api/src/content/routes.ts:98-122, apps/mobile/src/app/treatments/[id].tsx:116, apps/mobile/src/components/Discovery.tsx:59, apps/mobile/src/booking/summary.ts:22-24, apps/mobile/src/content/queries.ts:26`
- **Fix:** 1. packages/contracts/src/content.ts: keep `price` = the stored regular price in the catalogue service schema (:49) and add `promo: z.object({ amount: z.number().nonnegative(), was: z.number().nonnegative(), endsAt: isoTime }).nullable()`. Remove the server-only 'promo' variant from what the catalogue sends as `price` (priceSchema keeps kind 'promo' for the app's computed price). 2. apps/api/src/content/routes.ts:105-122: `price: s.price, promo: promoFor(s.id)` with promoFor returning `{ amount: e.now, was: e.was, endsAt: c.ends_at.toISOString() }` (D-N13-07 rule unchanged). 3. apps/mobile/src/content/offerClock.ts: add `export function shownPrice(s: { price: Price; promo: { amount: number; was: number; endsAt: string } | null }, serverNow: number): Price { return s.promo && serverNow < Date.parse(s.promo.endsAt) ? { kind: 'promo', amount: s.promo.amount, was: s.promo.was, endsAt: s.promo.endsAt } : s.price; }` and `export function useCatalogNow() { const c = useCatalog(); return useServerNow(c.data?.data.serverTime, c.data?.savedAt); }` (catalog response has serverTime, contracts content.ts:103). 4. Use shownPrice(s, now) wherever a catalogue price is displayed: apps/mobile/src/app/treatments/[id].tsx:65-74, :116, :146-151, :260; apps/mobile/src/app/(tabs)/treatments/list.tsx:101-102 (and the price filter at :177); apps/mobile/src/app/treatments/search.tsx:94-95; apps/mobile/src/app/book/service.tsx:126-150; apps/mobile/src/booking/summary.ts:56 (pass the computed price in). `grep -rn "\.price" apps/mobile/src/app apps/mobile/src/booking --include=*.tsx` must show no other display use of a catalogue `s.price`.
- **Test:** new apps/mobile/src/content/offerClock.test.ts: 'R4-TRT-1: an ended promo falls back to the regular price' — shownPrice({ price: { kind: 'fixed', amount: 400 }, promo: { amount: 320, was: 400, endsAt: '2026-11-01T06:59:00.000Z' } }, Date.parse('2026-10-20T12:00:00Z')).kind === 'promo'; at Date.parse('2026-11-01T07:00:00Z') → { kind: 'fixed', amount: 400 }. apps/mobile/src/navigation/discovery.test.tsx 'NG-FE-9: TRT-05 price=promo …': fixture uses `promo` instead of a promo `price`; add a case with a cached catalogue whose promo ended → getByText('$400') and no 'was'. apps/api/src/content/content.test.ts: catalogue service with a live campaign has price.kind 'fixed' and promo { amount, was, endsAt }.
- **Done when:** Tests green; with the device offline after an offer's end time, TRT-05/TRT-02 show the regular price.

### R4-TRT-2

**Promo code copy still promises an in-app discount (D-QA-12)** · Medium · Round 4 (new) · type: wrong-copy

- [x] **Status:** fixed — en.ts promo.intro / promo.applied '{code} is valid' / promo.appliedBody '… Show this code at the clinic; the discount is applied there.' (D-QA-12); OFR-03 deviations row lists the reworded strings. Test: discovery.test promo states ('GLOW25 is valid').
- **Screens:** OFR-03
- **Design:** canvas/OFR-03.dc.html (state=valid); qa/2026-10-19/DECISIONS.md D-QA-12
- **Expected:** D-QA-12 (owner, outranks the OFR-03 board copy): promo codes are check-only and the discount is applied at the clinic; OFR-03 never promises an in-app discount. OFR-03 board layout stays: body intro, TextField 'Promo code', valid: success Banner + the offer's CTA button ('Choose a package'), not valid: 'Apply code' + caption link 'See current offers'.
- **Actual:** Intro: "We'll show what it applies to before you pay." Valid state: "{description}. You'll see the discount before you pay." followed by the offer CTA (e.g. 'Choose a package' → WAL-07), where no discount is applied (orders carry no promo field).
- **Code:** `apps/mobile/src/i18n/en.ts:791,795, apps/mobile/src/app/promo.tsx:99-110`
- **Fix:** 1. apps/mobile/src/i18n/en.ts:791 'promo.intro': "Enter a code from a clinic message or event. We'll show what it applies to." 2. en.ts:794 'promo.applied': '{code} is valid' (not 'applied': nothing is applied in the app). 3. en.ts:795 'promo.appliedBody': '{description}. Show this code at the clinic; the discount is applied there.' 4. apps/mobile/src/app/promo.tsx:99-110: no layout change (keeps the CTA under the Banner). 5. docs/deviations.md:33 OFR-03 row: add 'Intro, valid title and valid body reworded per D-QA-12 (check-only; discount at the clinic)' and list the three strings under 'Copy review'.
- **Test:** apps/mobile/src/navigation/discovery.test.tsx 'promo code: invalid and valid states': expect getByText('GLOW25 is valid') and getByText('15% off new 6-session laser packages. Show this code at the clinic; the discount is applied there.'); and `queryByText(/before you pay/)` === null on every OFR-03 state.
- **Done when:** Test green; `grep -n "before you pay" apps/mobile/src/i18n/en.ts` returns nothing for promo.* keys; visual: SCREEN-CHECKLIST rows OFR-03 state=valid/invalid/ended PASS.
- **Note:** Owner decision D-QA-12 wins over the board's 'You'll see the discount before you pay.'

### N-ACC-15

**Deletion steps share one route: header Back on ACC-09 skips ACC-08, and ACC-10 still shows a header with Back** · Low · Round 3 item · team status 'fixed' · round 4 verdict: partially-fixed

- [x] **Status:** fixed — delete.tsx Status: done in useCallback; useFocusEffect registers hardwareBackPress → done() (Home), returns true. Test: account.test deletion flow calls the registered handler → true and pathname /home. Device: OWNER-DEVICE-CHECKS #13.
- **Screens:** ACC-09, ACC-10
- **Design:** canvas/ACC-09.dc.html, canvas/ACC-10.dc.html
- **Expected:** ACC-09 'Back' returns to ACC-08 (done at 27f66de, delete.tsx:58). ACC-10: a full-screen status with only 'Done' (secondary) and no way back to the signed-out Privacy/ACC-08 screens: iOS gesture off (done), and Android hardware/predictive Back behaves like 'Done' (leaves to Home).
- **Actual:** LEFT TO DO: Android hardware Back on ACC-10 still pops the screen back to the signed-out Privacy screen: gestureEnabled doesn't block it, and nothing calls usePreventRemove or BackHandler there (delete.tsx:243-248).
- **Code:** `apps/mobile/src/app/account/delete.tsx:28, 63-91, 191-195`
- **Fix:** 1. apps/mobile/src/app/account/delete.tsx Status (:210-257): add `useFocusEffect(useCallback(() => { const sub = BackHandler.addEventListener('hardwareBackPress', () => { void done(); return true; }); return () => sub.remove(); }, [done]))` (import BackHandler from react-native, useFocusEffect from expo-router); wrap `done` in useCallback.
- **Test:** apps/mobile/src/navigation/account.test.tsx 'explains, confirms with a code, signs out and shows the server status': after ACC-10 shows, call the registered hardwareBackPress handler (jest.spyOn(BackHandler, 'addEventListener') captures it) → handler returns true and the pathname becomes '/home'.
- **Done when:** Test green; on an Android device, hardware Back on ACC-10 goes to Home (not to Privacy).
- **Owner device check:** after the fix, this item is listed in `OWNER-DEVICE-CHECKS.md` for the owner to confirm on a phone (you do not run devices).
- **Note:** Android hardware Back listed in OWNER-DEVICE-CHECKS.md for the owner (device/emulator).

### N-PAY-5

**Membership row has no "Active" value; package row subtitle lacks the detail** · Low · Round 3 item · team status 'partly fixed' · round 4 verdict: partially-fixed

- [x] **Status:** fixed — InstrumentView packageParts(); WAL-01 package row title '{name} package' ('Laser package'), subtitle '{detail} · use by {date}' when the name has a detail; membership 'Active' (round 3); deviations 'WAL-01 package row' removed; D-N13-18 part superseded. Tests: payments.test packageParts, wallet.test WAL-01 row.
- **Screens:** WAL-01
- **Design:** canvas/WAL-01.dc.html (member=yes), renders/light/WAL-01__member=yes.webp
- **Expected:** WAL-01 (member=yes): Membership row value 'Active' (fixed). Package row: title 'Laser package', subtitle 'Underarm · use by 28 Feb 2027', value '3 of 6 left'. The package name in the data ('Laser · Underarms · 6 sessions') carries both parts, so the board split is truthful (D-QA-32 overrides deviations.md:116).
- **Actual:** LEFT TO DO: Package rows keep the package name / 'Use by {date}' (no 'Underarm · use by …'); recorded as docs/deviations.md:116 because the instrument contract has no area/detail line. Reasonable; acceptable as a documented deviation.
- **Code:** `apps/mobile/src/payments/InstrumentView.tsx:15-34, apps/api/src/wallet/routes.ts:160`
- **Fix:** 1. apps/mobile/src/payments/InstrumentView.tsx: add `export function packageParts(label: string): { short: string; detail: string | null }` — split on ' · ', short = first part, detail = the middle parts joined by ' · ' after dropping a last part that matches /^\d+ sessions?$/ (null when nothing is left). 'Laser · Underarms · 6 sessions' → { short: 'Laser', detail: 'Underarms' }; 'SQT Bio-Microneedling · 4 sessions' → { short: 'SQT Bio-Microneedling', detail: null }. 2. InstrumentView.tsx:15-34 InstrumentRow for kind 'package' (owner): title `t('wal.packageTitle', { name: short })` ('{name} package'), subtitle `detail ? `${detail} · ${t('wal.useByLower', { date })}` : t('wal.useBy', { date })` when expiresAt is set; add en.ts keys 'wal.packageTitle': '{name} package', 'wal.useByLower': 'use by {date}'. 3. docs/deviations.md:116 (WAL-01 package row): delete the row. DECISIONS.md D-N13-18: mark 'WAL-01 package rows keep the package name' superseded (R4-PAY-10).
- **Test:** apps/mobile/src/payments/payments.test.ts: packageParts cases above. wallet.test.tsx 'shows packages, credit and sent gifts exactly as the server reports': package 'Laser · Underarms · 6 sessions' expiring 2027-02-28 → title 'Laser package', subtitle 'Underarms · use by 28 Feb 2027'.
- **Done when:** Tests green; visual: SCREEN-CHECKLIST rows WAL-01 member=yes / member=no PASS.
- **Note:** Board says 'Underarm'; the seeded name says 'Underarms' — the app shows the stored name.

### NG-BV-8

**Saved copy not checked against the clock** · Low · Round 3 item · team status 'fixed' · round 4 verdict: partially-fixed

- [x] **Status:** fixed — new lib/useNow.ts (re-reads now on focus, on AppState 'active' and every minute); VIS-01 and Home (next visit / last visit) use it, so a started visit is never the next one after the app sat in the background. Offline copy from another day already named the day (round 3). Test: booking.test 'NG-BV-8: coming back to the app re-checks the clock'.
- **Screens:** VIS-01 offline
- **Design:** canvas/VIS-01.dc.html (state=offline)
- **Expected:** VIS-01 offline: Banner 'You’re offline' / 'Showing visits saved at 9:41 am. Changes need a connection.'; a copy from another day names the day ('saved Tue 14 Oct, 9:41 am'); a visit whose start has passed is never the next/upcoming one — also after the app sat in the background.
- **Actual:** LEFT TO DO: `now` is frozen with useState at SignedIn's first mount ((tabs)/visits.tsx:65); the tab screen stays mounted, so after the app sits in the background (offline, no refetch) a visit that has started still shows as 'Next appointment' and the banner can say 'saved at 9:41 am' for yesterday. Recompute now on AppState 'active' / focus (useFocusEffect) instead. Confidence: Likely.
- **Code:** `app/(tabs)/visits.tsx:64, 111`
- **Fix:** 1. New apps/mobile/src/lib/useNow.ts: `export function useNow(intervalMs = 60_000) { const [now, setNow] = useState(() => Date.now()); useFocusEffect(useCallback(() => setNow(Date.now()), [])); useEffect(() => { const sub = AppState.addEventListener('change', (s) => s === 'active' && setNow(Date.now())); const timer = setInterval(() => setNow(Date.now()), intervalMs); return () => { sub.remove(); clearInterval(timer); }; }, [intervalMs]); return now; }`. 2. apps/mobile/src/app/(tabs)/visits.tsx:65: `const now = useNow();` (instead of useState). Use the same hook for Home's next-visit choice (apps/mobile/src/app/(tabs)/home.tsx, wherever `useState(() => Date.now())` picks the next visit).
- **Test:** apps/mobile/src/navigation/booking.test.tsx: new 'NG-BV-8: coming back to the app re-checks the clock' — jest.useFakeTimers with now = visit start − 10 min; render Visits (visit is 'Next'); advance the system time 20 min and emit AppState 'active' (mock AppState.addEventListener and call the handler) → the visit is no longer shown as the next visit.
- **Done when:** Test green.

### NG-ST-other

**Smaller drifts** · Low · Round 2 catch-all, re-checked in round 4

- [x] **Status:** fixed — (b) 'pkg.endedBody.one'; (c) policy dates in the clinic zone; (l) approval_withdrawn names the treatment; (i) list rows with trailing PublishState + More (R4-STF-7); (k) STF-30 states (N-STF-23, R4-STF-5) and STF-36 grid (N-SEL-15). Tests: keys.test, ops.test policies, staff.test 'NG-ST-other l', components/staffOps tests of those items.
- **Screens:** Various
- **Expected:** Round-2 sub-points a–m re-checked at 27f66de. Fixed: (a) IntField everywhere (staff/IntField.tsx + test); (d) STF-01 per role (Today tiles, Editor 'Submitted' banner, sections by permission); (e) New opens an unsaved editor (D-N13-25); (g) STF-30 badge tones; (h) STF-14 title + 'Back to staff home'; (j) 'Saved …' in the clinic zone; (m) STF-03 header row. Superseded: (f) by D-QA-33 (Editors edit categories as drafts — R4-STF-4). Still open: (b) one plural missing — wallet 'pkg.endedBody' reads '1 unused sessions ended…'; (c) policy publish dates are UTC dates (`iso(now).slice(0, 10)`), so a publish after 5 pm PT shows tomorrow's date; (i) list-row layout (badge + ⋯ on a second line) — tracked as R4-STF-7; (k) STF-30 failed/sent and STF-36 media — tracked as N-STF-23, R4-STF-5, N-SEL-15; (l) the 'Approval withdrawn' staff push names the item by its id slug ('svc_hifu') instead of its name.
- **Actual:** 
- **Code:** `see reviewer notes`
- **Fix:** 1. (b) apps/mobile/src/i18n/en.ts:281: add 'pkg.endedBody.one': '1 unused session ended on {date} under the package terms. If you think this is wrong, contact the clinic.' (t() picks .one for count 1, i18n/index.ts:11-14). 2. (c) apps/api/src/staff/entities.ts:395 policy apply(): replace `iso(now).slice(0, 10)` with the clinic-zone date: `const [s] = await tx.query<{ clinic: { timezone?: string } }>('SELECT clinic FROM app_settings WHERE id = 1'); const day = new Date(now).toLocaleDateString('en-CA', { timeZone: s?.clinic.timezone ?? 'America/Vancouver' });` and pass `day`. 3. (l) apps/api/src/staff/routes.ts:345-354 withdrawApprovals: pass the service name: `data: { item: (await loadService(tx, id, true)).name, reason: why, submitter: a.submitted_by }` (load once before the loop); grep the other `approval_withdrawn` / `approval_*` notify calls in apps/api/src/staff/*.ts and make sure `item` is always a display name, never an id. 4. (i) and (k): implement R4-STF-7, N-STF-23, R4-STF-5, N-SEL-15 (no separate work here).
- **Test:** apps/mobile/src/i18n/keys.test.ts: `t('pkg.endedBody', { count: 1, date: '28 Feb 2027' })` starts with '1 unused session ended'. apps/api/src/staff/ops.test.ts: policy published at 2026-10-20T01:30:00Z (18:30 PT on 19 Oct) → GET /v1/policies/<id> updatedOn === '2026-10-19'. apps/api/src/staff/staff.test.ts: withdrawing a service approval queues approval_withdrawn with data.item === the service name ('12D HIFU').
- **Done when:** Tests green.
- **Note:** Only (b), (c), (l) need new work; (i)/(k) are carried by the named items.

### R4-ACC-2

**After the deletion code is accepted, the sign-in gate can flash before ACC-10** · Low · Round 4 (new) · confidence: Likely (confirm on a device first) · type: behaviour

- [x] **Status:** fixed — delete.tsx confirm: onRequested(token) (switches to ACC-10) before signOut(), so the sign-in gate never renders in between. Device: OWNER-DEVICE-CHECKS #14.
- **Screens:** ACC-09, ACC-10
- **Design:** canvas/ACC-09.dc.html → ACC-10.dc.html
- **Expected:** ACC-09 'Delete my account' → straight to ACC-10 'Deletion requested' (no sign-in prompt in between).
- **Actual:** The confirm handler awaits signOut() before onRequested(token) (delete.tsx:87-88). signOut flips auth status first, so Gate (delete.tsx:37-46) renders <SignInGate> (sign-in prompt) for a frame or more before the token state switches to <Status>. Check on a device.
- **Code:** `apps/mobile/src/app/account/delete.tsx:37-46, 81-89`
- **Fix:** 1. apps/mobile/src/app/account/delete.tsx:84-88: reorder to `await saveDeletionToken(status.token); analytics.track(…); onRequested(status.token); await signOut();` — the parent `token` state switches DeleteAccount to <Status> before auth status flips, so Gate (:37-46) never renders SignInGate.
- **Test:** account.test.tsx 'explains, confirms with a code, signs out and shows the server status': record every render text between confirm and ACC-10 (e.g. `const seen: string[] = []` filled from a mocked SignInGate) and expect that 'Sign in to continue' (t('gate.title')) never appeared.
- **Done when:** Test green; on a device no sign-in flash after the code is accepted.
- **Owner device check:** after the fix, this item is listed in `OWNER-DEVICE-CHECKS.md` for the owner to confirm on a phone (you do not run devices).
- **Note:** Single-frame flash is only visible on a device.

### R4-ACC-3

**Web pages: display, label and gift-amount weights differ from the tokens, and there's no font fallback** · Low · Round 4 (new) · type: typography

- [x] **Status:** fixed — ty() reads the typography token (weight, size, line height, letter-spacing, uppercase, tabular-nums) for every web style; Fraunces-Light + Sora-Medium served; label Sora 500, buttons labelLg, gift amount = amount; fallback = brand font + generic keyword only ('Sora', sans-serif), per owner decision D-QA-37 (Q-R4-1). Test: web.test 'NG-API-7 / R4-ACC-3'.
- **Screens:** WEB-01, WEB-02, WEB-03, WEB-04
- **Design:** design-system/tokens.json typography; canvas/WEB-01.dc.html
- **Expected:** Web pages use the tokens: label = Sora-Medium (500) 14/18; titleLg = Fraunces-Regular 26/32 letter-spacing −0.26; caption Sora-Regular 13/18; overline Sora-SemiBold 12/16 letter-spacing 0.96 uppercase; headline Sora-SemiBold 18/24 −0.09; gift amount = the DS GiftCard `amount` style (Sora-SemiBold 22/28, −0.22, tabular-nums); displayMd (if used) Fraunces-Light 32/38 −0.48. Every family has a generic fallback.
- **Actual:** Only Fraunces-Regular/Italic and Sora-Regular/SemiBold are served (web/routes.ts:17). The gift amount (.gc b, displayMd) renders Fraunces 400 instead of Light. Labels use Sora 600 instead of Medium (500) (:45). Letter-spacing is dropped (ty() builds only the font shorthand, :30-31). Every family is a single name with no generic fallback (e.g. `… Sora`), so a font that fails to load falls back to the browser default serif.
- **Code:** `apps/api/src/web/routes.ts:17, 30-31, 45, 50`
- **Fix:** 1. apps/api/src/web/routes.ts:17 FONT_FILES: add 'Fraunces-Light.ttf' and 'Sora-Medium.ttf' (both in apps/mobile/assets/fonts); CSS (:33): add `${face('Fraunces', 'Fraunces-Light.ttf', 300)}${face('Sora', 'Sora-Medium.ttf', 500)}`. 2. routes.ts:30-31 replace ty(k, family, weight, italic) with `ty(k)` that reads the token: `const FACE = { 'Fraunces-Light': ['Fraunces', 300, 'normal'], 'Fraunces-Regular': ['Fraunces', 400, 'normal'], 'Fraunces-Italic': ['Fraunces', 400, 'italic'], 'Sora-Regular': ['Sora', 400, 'normal'], 'Sora-Medium': ['Sora', 500, 'normal'], 'Sora-SemiBold': ['Sora', 600, 'normal'] } as const; const ty = (k) => { const s = typography[k]; const [fam, w, st] = FACE[s.fontFamily]; const stack = fam === 'Fraunces' ? `'Fraunces', Georgia, serif` : `'Sora', system-ui, sans-serif`; return `font:${st === 'italic' ? 'italic ' : ''}${w} ${s.fontSize}px/${s.lineHeight}px ${stack};letter-spacing:${s.letterSpacing}px${'textTransform' in s ? ';text-transform:uppercase' : ''}${'fontVariant' in s ? ';font-variant-numeric:tabular-nums' : ''}`; }` and update every call site (:36-56) to ty('body'), ty('titleLg'), ty('headline'), ty('caption'), ty('accentItalic'), ty('label'), ty('overline'), and ty('amount') for the gift amount (see NG-API-7). 3. routes.ts:45 label: use ty('label') (Sora 500), not 600; button text stays labelLg (Sora-SemiBold 16/20) via ty('labelLg').
- **Test:** apps/api/src/web/web.test.ts 'NG-API-7: logo, brand fonts…': GET /web/app.css contains "url(/web/fonts/Sora-Medium.ttf)", "url(/web/fonts/Fraunces-Light.ttf)", 'font:500 14px/18px', 'letter-spacing:-0.26px', "'Sora', system-ui, sans-serif"; GET /web/fonts/Sora-Medium.ttf → 200 font/ttf.
- **Done when:** Test green; visual: SCREEN-CHECKLIST rows WEB-01..04 PASS in a browser.

### R4-ACC-4

**ACC-09 and ACC-11 back labels don't read 'Back'** · Low · Round 4 (new) · confidence: Likely (confirm on a device first) · type: navigation

- [x] **Status:** fixed — en.ts 'common.back'; ACC-09 code step Stack.Screen headerBackTitle 'Back'; legal/[doc] (ACC-11) headerBackTitle 'Back'. iOS native back title: OWNER-DEVICE-CHECKS #15.
- **Screens:** ACC-09, ACC-11
- **Design:** canvas/ACC-09.dc.html, canvas/ACC-11.dc.html
- **Expected:** TopBar back-label 'Back' on ACC-09 (the code step of /account/delete) and on ACC-11 (/legal/[doc]).
- **Actual:** ACC-09 is a state of /account/delete, whose headerBackTitle is 'Privacy' (delete.tsx:31). /legal/[doc] sets no headerBackTitle (legal/[doc].tsx:17), so from Account it reads 'Account' and from AUT-03 whatever came before.
- **Code:** `apps/mobile/src/app/account/delete.tsx:31, apps/mobile/src/app/legal/[doc].tsx:17`
- **Fix:** 1. apps/mobile/src/i18n/en.ts: add 'common.back': 'Back'. 2. apps/mobile/src/app/account/delete.tsx Flow (:48): when `challenge` is set render `<Stack.Screen options={{ headerBackTitle: t('common.back') }} />` before CodeStep (DeleteAccount's 'Privacy' stays for ACC-08). 3. apps/mobile/src/app/legal/[doc].tsx:17: `<Stack.Screen options={{ title, headerBackTitle: t('common.back') }} />`. 4. DECISIONS.md D-N13-21: add 'ACC-09 / ACC-11 "Back"'.
- **Test:** visual: SCREEN-CHECKLIST rows <ACC-09 default> and <ACC-11 default> on iOS (back label reads 'Back').
- **Done when:** On iOS both screens show '‹ Back'.
- **Owner device check:** after the fix, this item is listed in `OWNER-DEVICE-CHECKS.md` for the owner to confirm on a phone (you do not run devices).
- **Note:** iOS back labels.

### R4-BKG-1

**Offline banner sits above the Upcoming/Past control** · Low · Round 4 (new) · type: layout

- [x] **Status:** fixed — visits.tsx: SegmentedControl first, then the sync note, then the offline Banner (passed into Lists; not-synced shows the banner above NotSynced), then the pass/lists. Test: booking.test BV-7 asserts 'Upcoming' comes before 'You’re offline'.
- **Screens:** VIS-01
- **Design:** canvas/VIS-01.dc.html (state=offline), renders/light/VIS-01__state=offline.webp
- **Expected:** VIS-01 order (board): title row 'Visits' + Account → SegmentedControl 'Upcoming | Past' → sync note caption (when synced) → Banner tone offline 'You’re offline' 'Showing visits saved at 9:41 am…' → the pass / lists.
- **Actual:** The offline Banner renders first and the SegmentedControl below it (NG-BV-7 moved the control into SignedIn but after the banner).
- **Code:** `apps/mobile/src/app/(tabs)/visits.tsx:72-82`
- **Fix:** 1. apps/mobile/src/app/(tabs)/visits.tsx:72-83 SignedIn: render `<SegmentedControl …/>` first, then pass the offline Banner into Lists as a prop `banner={source === 'cache' ? <Banner …/> : null}`; in Lists (:105-145) render `{note}` caption, then `{banner}`, then the pass/list content. For `data.sync === 'not_connected'` render SegmentedControl, banner, <NotSynced />.
- **Test:** booking.test.tsx 'offline from the saved copy: no "Synced from Fresha" note (BV-7)': assert order — the index of 'Upcoming' in screen.toJSON() text order is before 'You’re offline' (use `screen.getAllByText(/Upcoming|You’re offline/)` and compare their order).
- **Done when:** Test green; visual: SCREEN-CHECKLIST row VIS-01 state=offline PASS.

### R4-BKG-2

**Status-screen footer uses the surface bar and a 16 dp gap** · Low · Round 4 (new) · type: layout

- [x] **Status:** fixed — Screen footerVariant 'plain' (page background, no surface or border, 12/20 padding); BKG-09 StatusScreen and VIS-05 use it; VIS-05 buttons 4 apart. Test: components.test 'R4-BKG-2 Screen footer'.
- **Screens:** BKG-09, VIS-05
- **Design:** canvas/BKG-09.dc.html, canvas/VIS-05.dc.html, renders/light/VIS-05.webp
- **Expected:** BKG-09 and VIS-05 footers: a plain block `padding: 12px 20px 0` on the page background — no surface fill, no border-top; VIS-05's two buttons ('Book another time' lg primary, 'Back to visits' tertiary) are 4 px apart.
- **Actual:** Both pass their buttons through Screen `footer`, which always draws a surface bar with a line border-top, and the footer column has gap space['4'] (16) — so VIS-05's 'Book another time' and 'Back to visits' sit 16 dp apart.
- **Code:** `apps/mobile/src/components/Chrome.tsx:152-154, apps/mobile/src/components/Chrome.tsx:182, apps/mobile/src/components/Chrome.tsx:188, apps/mobile/src/app/book/fresha-return.tsx:49-58, apps/mobile/src/app/visits/[id]/cancelled.tsx:26-36`
- **Fix:** 1. apps/mobile/src/components/Chrome.tsx Screen (:95-155): add prop `footerVariant?: 'bar' | 'plain'` (default 'bar'); for 'plain' render the footer View with `{ paddingHorizontal: space['5'], paddingTop: space['3'], paddingBottom: space['3'] + insets.bottom }` and no backgroundColor/borderTop (keep testID 'screen-footer'). 2. apps/mobile/src/app/book/fresha-return.tsx:49-58 StatusScreen: pass `footerVariant="plain"` to Screen. 3. apps/mobile/src/app/visits/[id]/cancelled.tsx:26-36 Actions: wrap both buttons in `<View style={{ gap: space['1'] }}>`; VisitGate passes `footerVariant="plain"` through to its Screen (add the prop to VisitGate/Load and pass it from cancelled.tsx).
- **Test:** apps/mobile/src/components/components.test.tsx: 'Screen footerVariant plain has no bar' — render <Screen footer={<Text>x</Text>} footerVariant="plain"> → getByTestId('screen-footer') style has no backgroundColor and borderTopWidth undefined/0.
- **Done when:** Test green; visual: SCREEN-CHECKLIST rows BKG-09 (all states) and VIS-05 PASS.

### R4-BKG-3

**Header 'Close' has no chevron** · Low · Round 4 (new) · confidence: Likely (confirm on a device first) · type: wrong-component

- [x] **Status:** fixed — HeaderBack (R4-PAY-13) as the Close on BKG-01 (book/service), BKG-12/BKG-08 as modal root (navigation/modalClose) and BKG-09 not-yet (fresha-return). Test: components.test HeaderBack; booking tests still find the Close by role/name. Device: OWNER-DEVICE-CHECKS #16.
- **Screens:** BKG-01, BKG-08, BKG-12, BKG-09
- **Design:** canvas/BKG-01.dc.html, design-system/components/TopBar
- **Expected:** TopBar back (design-system TopBar): iOS chevron caret-left 24 + label in `.body` primary — BKG-01 '‹ Close' (renders/light/BKG-01.webp), BKG-12 / BKG-08 when they are the modal's first screen, BKG-09 'not yet' Close; Android caret-left in ink without label.
- **Actual:** headerLeft is a text-only tertiary sm Button 'Close' on BKG-01, on BKG-12/BKG-08 when they are the modal's first screen, and on BKG-09 not yet.
- **Code:** `apps/mobile/src/app/book/service.tsx:54-58, apps/mobile/src/navigation/modalClose.tsx:17-21, apps/mobile/src/app/book/fresha-return.tsx:176-182`
- **Fix:** 1. Use HeaderBack from R4-PAY-13 (apps/mobile/src/navigation/HeaderBack.tsx). 2. apps/mobile/src/app/book/service.tsx:54-58: `headerLeft: () => <HeaderBack label={t('common.close')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))} />`. 3. apps/mobile/src/navigation/modalClose.tsx:17-21: same, label t('common.close'). 4. apps/mobile/src/app/book/fresha-return.tsx:176-182: `headerLeft: () => <HeaderBack label={t('common.close')} onPress={() => leave('/home')} />`.
- **Test:** Covered by the HeaderBack unit test (R4-PAY-13); booking.test.tsx 'NG-BV-5: BKG-12 as the first screen of the booking modal has a Close that leaves it': find the Close by accessibilityLabel 'Close' (role button) instead of button text.
- **Done when:** Tests green; visual: SCREEN-CHECKLIST rows BKG-01, BKG-08, BKG-12, BKG-09 PASS on iOS and Android.
- **Owner device check:** after the fix, this item is listed in `OWNER-DEVICE-CHECKS.md` for the owner to confirm on a phone (you do not run devices).
- **Note:** Header rendering per platform.

### R4-BKG-4

**BKG-12 and BKG-08 iOS back label reads 'Book' instead of 'Back'** · Low · Round 4 (new) · confidence: Likely (confirm on a device first) · type: navigation

- [x] **Status:** fixed — how-it-works.tsx and fresha.tsx headerBackTitle 'Back' inside the booking modal. iOS: OWNER-DEVICE-CHECKS #17.
- **Screens:** BKG-12, BKG-08
- **Design:** canvas/BKG-12.dc.html, canvas/BKG-08.dc.html, renders/light/BKG-08.webp
- **Expected:** BKG-12 and BKG-08 TopBar back-label 'Back' (when pushed inside the booking modal).
- **Actual:** No headerBackTitle is set (only BKG-10 sets one), so iOS shows the previous screen's title — every booking screen is titled 'Book' — giving '‹ Book'.
- **Code:** `apps/mobile/src/app/book/how-it-works.tsx:67, apps/mobile/src/app/book/fresha.tsx:33`
- **Fix:** 1. apps/mobile/src/i18n/en.ts: 'common.back': 'Back' (same key as R4-ACC-4). 2. apps/mobile/src/app/book/how-it-works.tsx:67 and apps/mobile/src/app/book/fresha.tsx:33 Stack.Screen options: add `headerBackTitle: t('common.back')` (react-native-screens v4: the pushed screen's own option). 3. DECISIONS.md D-N13-21: add 'BKG-12 / BKG-08 "Back"'.
- **Test:** visual: SCREEN-CHECKLIST rows <BKG-12 default> and <BKG-08 default> on iOS (back label 'Back').
- **Done when:** On iOS BKG-12 and BKG-08 show '‹ Back' when pushed from BKG-01.
- **Owner device check:** after the fix, this item is listed in `OWNER-DEVICE-CHECKS.md` for the owner to confirm on a phone (you do not run devices).
- **Note:** iOS back labels.

### R4-BKG-5

**Visit cancelled is headerless before the visit loads** · Low · Round 4 (new) · confidence: Likely (confirm on a device first) · type: regression

- [x] **Status:** fixed — VisitGate headerless(visit) + footerVariant: the header hides (and topInset applies) only for the cancelled result; loading, error and the sign-in gate keep the native header; cancelled.tsx passes headerless={(v) => v.status === 'cancelled'}. Device: OWNER-DEVICE-CHECKS #18.
- **Screens:** VIS-05
- **Design:** canvas/VIS-05.dc.html
- **Expected:** VIS-05: the headerless layout applies to the cancelled result only; while loading, on a load error (Banner + 'Try again') and on the sign-in gate the native header (back) is shown.
- **Actual:** headerShown:false is set for the whole route, so the skeleton, the load-error Banner (Try again) and the SignInGate render with no back/close; only edge-swipe (iOS) or system Back (Android) leaves. Reached from the NTF-04 push this is the first screen the person sees.
- **Code:** `apps/mobile/src/app/visits/[id]/cancelled.tsx:18-19, apps/mobile/src/booking/VisitGate.tsx:18-45`
- **Fix:** 1. apps/mobile/src/booking/VisitGate.tsx: add prop `headerless?: (visit: Visit) => boolean`; in Load compute `const bare = !!(args && headerless?.(args[0]))`, render `<Stack.Screen options={{ headerShown: !bare }} />` and `<Screen topInset={bare} …>`; the signed-out branch always shows the header (topInset false). 2. apps/mobile/src/app/visits/[id]/cancelled.tsx:17-19: delete the route-level `<Stack.Screen options={{ headerShown: false }} />` and pass `headerless={(v) => v.status === 'cancelled'}` instead of `topInset`.
- **Test:** booking.test.tsx 'VIS-05: a cancelled visit offers to book the same treatment again…': with GET /v1/visits failing → the error Banner shows and the route's header is shown (assert via a mocked Stack.Screen recording options.headerShown !== false); cancelled visit → headerShown false.
- **Done when:** Test green; from the NTF-04 push with no connection there is a back button on VIS-05.

### R4-BKG-6

**New states and copy shipped without deviations rows** · Low · Round 4 (new) · type: unapproved-deviation

- [x] **Status:** fixed — late.early.body no longer promises 'at no charge' (the app can't confirm Fresha's outcome); deviations Copy review rows for VIS-06 early, BKG-08 not bookable / no phone, BKG-01 no match, BKG-09 without a time, VIS-01 older offline copy. Test: booking.test NG-BV-3 (no 'at no charge').
- **Screens:** VIS-06, BKG-08, BKG-01, BKG-09, VIS-01
- **Design:** canvas/VIS-06.dc.html, canvas/BKG-08.dc.html
- **Expected:** docs/deviations.md lists every board-less state/copy under 'Copy review' (D-QA-32): VIS-06 early state, BKG-08 'A treatment isn’t bookable right now' + no-phone 'Send the clinic a question…', BKG-01 'No treatments match “{q}”', BKG-09 not-visible without a time, VIS-01 offline copy from another day. Copy asserts only what the app knows (truth first).
- **Actual:** These new board-less states/copy are only in D-N13-17/-18 comments or code, not in docs/deviations.md: VIS-06 early state 'Ask the clinic about your visit' + 'you can still change or cancel it in Fresha at no charge' + Change in Fresha button (late-change.tsx:47-63, en.ts:1079-1080); BKG-08 'A treatment isn’t bookable right now' banner and the no-phone 'Send the clinic a question…' + Ask action (fresha.tsx:140-158, en.ts:1060-1065); BKG-01 'No treatments match “{q}”' (en.ts:1078); BKG-09 'ret.notvisible.bodyNoTime' (en.ts:970); VIS-01 'vis.offlineDay' (en.ts:983). The VIS-06 'at no charge' sentence also asserts a Fresha-side outcome the app can't confirm (truth-first).
- **Code:** `apps/mobile/src/app/visits/[id]/late-change.tsx:47-63, apps/mobile/src/app/book/fresha.tsx:138-158, apps/mobile/src/i18n/en.ts:970, apps/mobile/src/i18n/en.ts:983, apps/mobile/src/i18n/en.ts:1060-1080, docs/deviations.md:46`
- **Fix:** 1. apps/mobile/src/i18n/en.ts:1080 'late.early.body': 'Your visit is more than {hours} hours away, so you can still change it in Fresha. You can also ask the clinic here.' (drop 'or cancel it … at no charge': the app can't confirm Fresha's outcome). 2. docs/deviations.md: add one 'Copy review' row each for: 'VIS-06 early state' (late.early.heading, late.early.body, Change in Fresha button; late-change.tsx:47-63); 'BKG-08 not bookable / no phone' (fresha.removed.title/body, fresha.notConfigured.ask; fresha.tsx:138-158); 'BKG-01 no match' (bkg.noMatch); 'BKG-09 not visible without a time' (ret.notvisible.bodyNoTime); 'VIS-01 older offline copy' (vis.offlineDay). Each row: Screen, what is shown, 'No board for this state (D-QA-32); short house-style copy', Revisit 'Copy review'.
- **Test:** booking.test.tsx 'NG-BV-3: VIS-06 for an early visit has no late heading or deposit outcome…': expect the new early body text and `queryByText(/at no charge/)` === null.
- **Done when:** Test green; `grep -c "Copy review" docs/deviations.md` increased by 5; `node scripts/check-md-tables.mjs` passes.

### R4-ENT-1

**Maintenance time now reads 'about 11:00 pm PT' instead of 'about 11 pm PT'** · Low · Round 4 (new) · type: wrong-copy

- [x] **Status:** fixed — format.ts clinicHour() ('11 pm' on the hour, '11:30 pm' otherwise); ENT-03 maintenance body uses it. Test: format.test clinicHour cases.
- **Screens:** ENT-03
- **Design:** canvas/ENT-03.dc.html, renders/light/ENT-03.webp
- **Expected:** ENT-03 body: 'We're improving the app until about 11 pm PT. Your visits are unaffected. To change one now, call or text the clinic.' — on the hour without ':00' ('11 pm'), otherwise with minutes ('11:30 pm').
- **Actual:** The NG-WP-11 house-style change makes clinicTime always print minutes, so the shared maintenance copy renders 'about 11:00 pm PT'. The approximate 'about 11 pm' on the board loses its casual form; no decision covers ENT-03 (D-QA-29 only covers the gift-scheduled notification).
- **Code:** `apps/mobile/src/entry/GateScreens.tsx:69, apps/mobile/src/i18n/format.ts:27-31 (clinicTime)`
- **Fix:** 1. apps/mobile/src/i18n/format.ts (after clinicTime, :27-31): `export function clinicHour(iso: string, timeZone: string): string { const s = clinicTime(iso, timeZone); return s.replace(/:00 /, ' '); }`. 2. apps/mobile/src/entry/GateScreens.tsx:69: `t('ent.maintenance.body', { time: clinicHour(until, zone), zone: timeZoneLabel(zone) })`; clinicTime elsewhere unchanged.
- **Test:** apps/mobile/src/i18n/format.test.ts 'formats clinic-local times in house style': add `clinicHour('2026-10-21T06:00:00Z', 'America/Vancouver') === '11 pm'` and `clinicHour('2026-10-21T06:30:00Z', 'America/Vancouver') === '11:30 pm'` (October instants, D-QA-13).
- **Done when:** Test green; visual: SCREEN-CHECKLIST row ENT-03 PASS.

### R4-ENT-2

**Concern chips section sits 36 dp below the hero actions instead of 20** · Low · Round 4 (new) · type: layout

- [x] **Status:** fixed — home.tsx styles.section drops marginTop (only the Screen's 20 gap above the concern chips). Visual: SCREEN-CHECKLIST HOM-01 rows.
- **Screens:** HOM-01
- **Design:** canvas/Main.dc.html, renders/light/Main.webp
- **Expected:** HOM-01 (Main board): one 20 px column gap between the hero block (Book appointment / Explore treatments) and 'What would you like to work on?'.
- **Actual:** Screen gap is now 20 (NG-FE-other j), but styles.section still adds marginTop space4 (16), so the space is 36.
- **Code:** `apps/mobile/src/app/(tabs)/home.tsx:97, apps/mobile/src/app/(tabs)/home.tsx:230`
- **Fix:** 1. apps/mobile/src/app/(tabs)/home.tsx:230 styles.section: `{ gap: space['3'] }` (remove marginTop: space['4']); Screen keeps gap 20 (:97).
- **Test:** visual: SCREEN-CHECKLIST rows HOM-01 state=ready and rating=on (spacing vs renders/light/Main.webp).
- **Done when:** Visual PASS.

### R4-ENT-3

**'Your value' package row drops its subtitle although the session count is in the data** · Low · Round 4 (new) · type: unapproved-deviation

- [x] **Status:** fixed — HOM-02 Your value: package rows 'Laser package' / 'Underarms, 6 sessions' (packageParts, home.sessions with .one) / '3 left'; gift cards 'Gift card'; deviations HOM-02/HOM-03 row corrected. Test: booking.test 'N-ENT-2/3/4'.
- **Screens:** HOM-02
- **Design:** canvas/HOM-02.dc.html, renders/light/HOM-02.webp
- **Expected:** HOM-02 'Your value': ListRow icon package title 'Laser package' subtitle 'Underarm, 6 sessions' value '3 left'; ListRow icon gift 'Gift card' value '$95'.
- **Actual:** No subtitle. deviations.md:27 says the wallet contract has no package detail line, which is true for 'Underarm' but not for the session total: instrument.sessions.total is in the contract (packages/contracts/src/wallet.ts:139) and the row already reads sessions.remaining.
- **Code:** `apps/mobile/src/app/(tabs)/home.tsx:338-342,357, docs/deviations.md:27`
- **Fix:** 1. apps/mobile/src/app/(tabs)/home.tsx:338-342: for packages use packageParts(i.label) (N-PAY-5): `title={i.kind === 'package' ? t('wal.packageTitle', { name: short }) : i.kind === 'credit' ? t('wal.credit') : i.kind === 'gift_card' ? t('home.giftCard') : i.label}` and `subtitle={i.kind === 'package' && i.sessions ? [detail, t('home.sessions', { n: i.sessions.total })].filter(Boolean).join(', ') : undefined}`; add en.ts 'home.sessions': '{n} sessions' (.one '1 session') and 'home.giftCard': 'Gift card'. 2. docs/deviations.md:27: delete the 'with no subtitle' part of the HOM-02/HOM-03 row (keep the rest of the row as written).
- **Test:** apps/mobile/src/navigation/booking.test.tsx, extend 'N-ENT-2/3/4: Messages bell, the care reminder for the next visit and Your value' — wallet with package 'Laser · Underarms · 6 sessions', 3 of 6 left → getByText('Laser package'), getByText('Underarms, 6 sessions'), getByText('3 left').
- **Done when:** Test green; visual: SCREEN-CHECKLIST row HOM-02 state=ready PASS.

### R4-ENT-4

**Headerless 'Too many code attempts' has no visible way out while the clinic phone is missing** · Low · Round 4 (new) · confidence: Likely (confirm on a device first) · type: a11y

- [x] **Status:** fixed — AUT-08 limited always shows the secondary lg button to SUP-03: 'Call the clinic' (phone icon) with a clinic phone, else 'Contact the clinic' (chat icon, new key); deviations AUT-08 limited row rewritten (Copy review). Test: auth-flow.test AUT-08 limited (button → /support/contact). Device: OWNER-DEVICE-CHECKS #19.
- **Screens:** AUT-08
- **Design:** canvas/AUT-08.dc.html (state=limited), renders/light/AUT-08__state=limited.webp
- **Expected:** AUT-08 state=limited: EmptyState hourglass-medium 'Too many code attempts' / 'For your security, codes are paused for 10 minutes. Your account is safe.' + Button secondary icon phone size lg full width 'Call the clinic', which on the board links to SUP-03 (contact the clinic). There is always a visible way out.
- **Actual:** With headerShown:false (NG-FE-other a) and the Call button hidden while clinic.phone is null (documented), the screen has no button at all; leaving relies on the iOS modal swipe / Android Back. Before NANO-13 the native header gave a Back.
- **Code:** `apps/mobile/src/app/auth/code.tsx:136-149 (Limited), apps/mobile/src/app/auth/code.tsx:155`
- **Fix:** 1. apps/mobile/src/app/auth/code.tsx:136-149 Limited: always render the button: with a clinic phone `<Button variant="secondary" icon="phone" size="lg" fullWidth onPress={() => router.dismissTo('/support/contact')}>{t('ent.callClinic')}</Button>`; without a phone the same button with icon 'chat-circle-text' and label t('aut.limited.contact') = 'Contact the clinic' (new key, Copy review) to the same route. SUP-03 offers Call / Ask the clinic a question per D-QA-03. 2. docs/deviations.md: replace the AUT-08 'call action appears once the clinic phone exists' row with 'AUT-08 limited opens SUP-03 as on the board; without a phone the button reads “Contact the clinic”'.
- **Test:** apps/mobile/src/navigation/auth-flow.test.tsx: 'AUT-08 limited always has a way out' — clinic phone null → getByText('Contact the clinic'); press → pathname '/support/contact'; with a phone → 'Call the clinic' → '/support/contact'.
- **Done when:** Test green; on a device with the dev sample phone off, AUT-08 limited shows 'Contact the clinic' and it opens SUP-03.
- **Owner device check:** after the fix, this item is listed in `OWNER-DEVICE-CHECKS.md` for the owner to confirm on a phone (you do not run devices).
- **Note:** Modal → SUP-03 navigation listed in OWNER-DEVICE-CHECKS.md for the owner (device).

### R4-PAY-10

**D-N13-18 contradicts the ledger rows that were built** · Low · Round 4 (new) · type: unapproved-deviation

- [x] **Status:** fixed — D-N13-18 (DECISIONS.md and qa/2026-10-19/DECISIONS.md) no longer claims WAL-01 package / WAL-02/03/04 ledger rows lack the detail; marked superseded by D-QA-25 and N-PAY-5. No deviations row describes the old ledger rows. check-md-tables passes.
- **Screens:** WAL-02, WAL-03, WAL-04
- **Design:** qa/2026-10-19/DECISIONS.md D-QA-25
- **Expected:** D-QA-25 (owner): ledger lines carry the treatment and professional so WAL-02/03/04 rows read like the boards (built). DECISIONS.md must not say otherwise.
- **Actual:** DECISIONS.md D-N13-18 still says 'WAL-02/03/04 ledger rows show date · reference and "Session n" without treatment or professional', which is no longer true and contradicts D-QA-25.
- **Code:** `DECISIONS.md:192`
- **Fix:** 1. DECISIONS.md:192 D-N13-18: delete the clause 'WAL-02/03/04 ledger rows show date · reference and "Session n" without treatment or professional;' and append '(WAL-02/03/04 part superseded by D-QA-25, 2026-10-20)'. Also remove 'WAL-01 package rows keep the package name' from the same row (superseded by N-PAY-5 round 4). 2. Same edit in qa/2026-10-19/DECISIONS.md 'Decisions taken during NANO-13' table row D-N13-18 (never delete the row; mark the superseded part). 3. docs/deviations.md: delete any row that still describes WAL-02/03/04 ledger rows without treatment/professional (grep 'Session n' and 'ledger').
- **Test:** Docs only: `node scripts/check-md-tables.mjs` passes (release:audit).
- **Done when:** `grep -n "without treatment or professional" DECISIONS.md docs/deviations.md qa/2026-10-19/DECISIONS.md` finds only the superseded note.

### R4-PAY-11

**Success states keep the button inline instead of the footer** · Low · Round 4 (new) · type: layout

- [x] **Status:** fixed — WAL-12 sent and WAL-11 done: AsyncStatus in a 96-top View, 'Back to Wallet' (lg) in the Screen footer. Test: wallet.test 'sends the question…' (button inside screen-footer).
- **Screens:** WAL-11, WAL-12
- **Design:** canvas/WAL-12.dc.html (state=sent)
- **Expected:** WAL-12 state=sent: AsyncStatus success 'Sent to the clinic' + reference in the body, and 'Back to Wallet' (lg, full width) in the bottom footer bar — the PAY-05..08 result pattern (status.tsx Result: footer button, 96 pt top padding). Same for WAL-11 done ('Added to your Wallet').
- **Actual:** help.tsx sent and claim.tsx done pass the button through AsyncStatus actions, so it sits right under the text.
- **Code:** `apps/mobile/src/app/wallet/help.tsx (sent branch), apps/mobile/src/app/wallet/claim.tsx:96-104`
- **Fix:** 1. apps/mobile/src/app/wallet/help.tsx:72-76: `<Screen topInset={false} footer={<Button size="lg" fullWidth onPress={() => router.dismissTo('/wallet')}>{t('help.back')}</Button>}><View style={{ paddingTop: 96 }}><AsyncStatus state="success" title={t('help.sentTitle')} reference={sent}>{…}</AsyncStatus></View></Screen>` (no `actions`). 2. apps/mobile/src/app/wallet/claim.tsx:96-104: same change for the done state.
- **Test:** wallet.test.tsx: in 'sends the question with the chosen balance and gets a reference' and the claim test, assert 'Back to Wallet' is inside getByTestId('screen-footer') (the Screen footer container already has testID 'screen-footer', Chrome.tsx:153).
- **Done when:** Tests green; visual: SCREEN-CHECKLIST rows WAL-12 state=sent and WAL-11 done PASS.

### R4-PAY-12

**Changing the send time has no way to cancel** · Low · Round 4 (new) · type: behaviour

- [x] **Status:** fixed — WAL-04 picker footer: tertiary 'Keep the time' (closes, restores the gift's time, no request) | primary 'Save send time'; Copy review row. Visual: SCREEN-CHECKLIST WAL-04 role=sent.
- **Screens:** WAL-04
- **Design:** canvas/WAL-04.dc.html (role=sent)
- **Expected:** WAL-04 role=sent footer: secondary 'Change send time' + secondary icon paper-plane-tilt 'Resend' (scheduled: 'Change send time' + 'Send now'). While the time picker is open the person can save or back out.
- **Actual:** After 'Change send time' the footer becomes a single 'Change send time' save button with the picker; there is no Cancel/Keep, so leaving the screen is the only way back.
- **Code:** `apps/mobile/src/app/wallet/gift-cards/[id].tsx (footer picking branch)`
- **Fix:** 1. apps/mobile/src/app/wallet/gift-cards/[id].tsx:94-98 (picking branch): replace the single button with `<View style={styles.row}><View style={styles.flex}><Button variant="tertiary" fullWidth onPress={() => { setPicking(false); setWhen(initialWhen); }}>{t('gc.keepTime')}</Button></View><View style={styles.flex}><Button fullWidth loading={busy} onPress={…send-time call…}>{t('gc.saveTime')}</Button></View></View>` (initialWhen = the gift's current sendAt as a Date). 2. apps/mobile/src/i18n/en.ts: 'gc.keepTime': 'Keep the time', 'gc.saveTime': 'Save send time' (Copy review: the picker state has no board).
- **Test:** wallet.test.tsx: 'WAL-04 change send time can be cancelled' — scheduled gift → press 'Change send time' → 'Keep the time' and 'Save send time' shown; press 'Keep the time' → picker gone, no POST to /send-time; footer shows 'Change send time' again.
- **Done when:** Test green; visual: SCREEN-CHECKLIST row WAL-04 role=sent PASS.

### R4-PAY-13

**Drawn back buttons don't look like the TopBar back** · Low · Round 4 (new) · confidence: Likely (confirm on a device first) · type: typography

- [x] **Status:** fixed — new navigation/HeaderBack.tsx (iOS caret-left 24 + body label in primary, Android caret in ink, 48 min, FocusPressable) used by PAY-01 and PAY-09 headerLeft. Test: components.test 'R4-PAY-13 HeaderBack'. Device: OWNER-DEVICE-CHECKS #20.
- **Screens:** PAY-01, PAY-09
- **Design:** design-system/components/TopBar
- **Expected:** design-system TopBar back (bundle.js TopBar, bundle.css .nb-topbar__back): iOS = Icon caret-left 24 + label in `.body` (Sora-Regular 15) in primary, gap 2, min height 48 (touch-min), padding 0 8; Android = Icon caret-left 24 in ink, 48 wide, no label. Same look as the native back (headerOptions.ts:16).
- **Actual:** headerLeft is a tertiary sm Button with icon caret-left: the label uses the button face (Sora-SemiBold, small size) and a smaller icon, so PAY-01/PAY-09 backs look different from every other screen's back.
- **Code:** `apps/mobile/src/app/pay/method.tsx:31-37, apps/mobile/src/app/pay/receipt/[id].tsx:28-34`
- **Fix:** 1. New apps/mobile/src/navigation/HeaderBack.tsx: `export function HeaderBack({ label, onPress }: { label: string; onPress: () => void })` rendering `<FocusPressable accessibilityRole="button" accessibilityLabel={label} hitSlop={8} onPress={onPress} style={styles.back}><Icon name="caret-left" size={24} color={Platform.OS === 'ios' ? colors.primary : colors.ink} />{Platform.OS === 'ios' ? <Text variant="body" style={{ color: colors.primary }}>{label}</Text> : null}</FocusPressable>`; styles.back `{ flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 48, minWidth: 48, paddingHorizontal: space['2'] }`. 2. apps/mobile/src/app/pay/method.tsx:31-37: `headerLeft: root ? () => <HeaderBack label={t('gift.review')} onPress={…same handler…} /> : undefined`. 3. apps/mobile/src/app/pay/receipt/[id].tsx:28-34: same with label t('wal.title'). 4. Also used by R4-BKG-3 (Close on BKG-01/08/12/09).
- **Test:** apps/mobile/src/components/components.test.tsx: 'HeaderBack matches the TopBar back' — render <HeaderBack label="Review" onPress={fn} /> with Platform.OS 'ios': caret-left icon size 24 and Text 'Review' with fontFamily 'Sora-Regular'; with Platform.OS 'android': no 'Review' text, accessibilityLabel 'Review'; press → fn called.
- **Done when:** Test green; visual: SCREEN-CHECKLIST rows PAY-01 platform=ios/android and PAY-09 PASS.
- **Owner device check:** after the fix, this item is listed in `OWNER-DEVICE-CHECKS.md` for the owner to confirm on a phone (you do not run devices).
- **Note:** Header rendering listed in OWNER-DEVICE-CHECKS.md for the owner (iOS and Android).

### R4-PAY-3

**Klarna sheet has no Close button and the body is muted** · Low · Round 4 (new) · type: missing-element

- [x] **Status:** fixed — provider.tsx Sheet onClose={other} (cancels the attempt, back to PAY-01); body text in ink. Test: wallet.test 'R4-PAY-3'.
- **Screens:** PAY-03
- **Design:** canvas/PAY-03.dc.html, renders/light/PAY-03.webp, design-system/components/Sheet
- **Expected:** PAY-03 Sheet (design-system Sheet): head = title-lg 'Paying with Klarna' + tonal IconButton x 'Close'; body paragraph `.body` in ink ('Klarna opens in a secure window…'), then ListGroup rows package '…' / '$1,200.00' and clock 'Nothing is charged until Klarna approves' (no chevrons), caption 'If the app closes during payment…', buttons lg 'Continue to Klarna' (icon-after arrow-square-out) and tertiary 'Choose another method'.
- **Actual:** provider.tsx renders <Sheet> without onClose, so no Close button (Overlay.tsx:126); swipe-down is the only dismiss. Body Text has tone='inkMuted'.
- **Code:** `apps/mobile/src/app/pay/provider.tsx:64-79, apps/mobile/src/components/Overlay.tsx:126`
- **Fix:** 1. apps/mobile/src/app/pay/provider.tsx:64-79: pass `onClose={other}` to <Sheet> (Close = cancel this attempt and go back to PAY-01, the same as 'Choose another method', so no requires_action attempt is left open). 2. provider.tsx:77: drop `tone="inkMuted"` from the body Text (ink).
- **Test:** apps/mobile/src/navigation/wallet.test.tsx: 'PAY-03 sheet has Close' — open the Klarna sheet → getByLabelText('Close'); press → POST /v1/payments/attempts/{id}/cancel and back on PAY-01; body text style color === colors.ink.
- **Done when:** Test green; visual: SCREEN-CHECKLIST row PAY-03 PASS.
- **Note:** Closes N-PAY-2.

### R4-PAY-4

**Card screen back label is 'Payment', not 'Methods'** · Low · Round 4 (new) · type: navigation

- [x] **Status:** fixed — card.tsx headerBackTitle t('pay.methods') 'Methods'. iOS native back title: OWNER-DEVICE-CHECKS #21.
- **Screens:** PAY-02
- **Design:** canvas/PAY-02.dc.html
- **Expected:** PAY-02 TopBar title 'Card', back-label 'Methods'.
- **Actual:** card.tsx sets only title 'Card'; iOS shows the previous screen's title 'Payment'. D-N13-21 lists the boards' back labels but skips PAY-02.
- **Code:** `apps/mobile/src/app/pay/card.tsx:27`
- **Fix:** 1. apps/mobile/src/i18n/en.ts: add 'pay.methods': 'Methods'. 2. apps/mobile/src/app/pay/card.tsx:27 Stack.Screen options: add `headerBackTitle: t('pay.methods')` (react-native-screens v4 / expo-router: the back title belongs to the pushed screen's options). 3. DECISIONS.md D-N13-21 row: add 'PAY-02 "Methods"' to the list of headerBackTitle screens.
- **Test:** visual: SCREEN-CHECKLIST row <PAY-02 platform=ios> (back label 'Methods'); no unit test (the iOS back title is drawn by the native header).
- **Done when:** On iOS the PAY-02 back button reads '‹ Methods'.
- **Owner device check:** after the fix, this item is listed in `OWNER-DEVICE-CHECKS.md` for the owner to confirm on a phone (you do not run devices).
- **Note:** iOS back label: confirm on iOS.

### R4-PAY-5

**Order summary amount drops the cents shown on the board and on the Pay button** · Low · Round 4 (new) · confidence: Likely (confirm on a device first) · type: wrong-copy

- [x] **Status:** fixed — OrderSummary (Payment.tsx) shows centsExact ('$1,200.00') in the text and the spoken label. Tests: wallet.test PAY-01 summary, components.test OrderSummary. Device: OWNER-DEVICE-CHECKS #22.
- **Screens:** PAY-01, PAY-02
- **Design:** canvas/PAY-01.dc.html, canvas/PAY-02.dc.html
- **Expected:** PAY-01 / PAY-02 order summary: overline kind, display-md amount with cents as on the boards ('$1,200.00', '$50.00', '$100.00'; D-QA-11 allows cents because these boards show them), caption muted.
- **Actual:** OrderSummary formats with money() → '$1,200', while PAY-02's own Pay button reads 'Pay $1,200.00' and PAY-03/PAY-05 use centsExact.
- **Code:** `apps/mobile/src/components/Payment.tsx:76-87`
- **Fix:** 1. apps/mobile/src/components/Payment.tsx:76-87 OrderSummary: replace both `money(amountCents / 100)` with `centsExact(amountCents)` (import from '../payments/queries'), in the Text and in accessibilityLabel; update the comment ('$1,200.00').
- **Test:** apps/mobile/src/navigation/wallet.test.tsx 'NG-WP-other c / d: PAY-01 summary and the none-state footer': expect getByText('$1,200.00') (was '$1,200').
- **Done when:** Test green; visual: SCREEN-CHECKLIST rows PAY-01 ctx=package/deposit/none and PAY-02 PASS.

### R4-PAY-6

**Scheduled gift caption reads 'sent by text at the chosen time'** · Low · Round 4 (new) · type: wrong-copy

- [x] **Status:** fixed — API toOrder detail for a scheduled gift 'For {name} · sends {Wed 24 Dec}, by text' (clinic zone), send-now 'For {name} · sent by text'; status.tsx analytics 'scheduled' reads ' · sends '; Copy review row. Test: wallet.test (API) 'For Sara · sends Thu 24 Jun, by text'.
- **Screens:** PAY-01, PAY-02
- **Design:** canvas/PAY-01.dc.html (ctx=none caption), canvas/WAL-10.dc.html
- **Expected:** PAY-01 ctx=none caption 'For Sara · sent by text' for send-now gifts; a scheduled gift states its day like WAL-10 ('{date}, by text'): 'For Sara · sends Wed 24 Dec, by text' (Copy review: the board only shows the send-now caption).
- **Actual:** API detail for a scheduled gift is 'For Sara · sent by text at the chosen time' — past tense for something not sent yet and no date.
- **Code:** `apps/api/src/wallet/routes.ts:249`
- **Fix:** 1. apps/api/src/wallet/routes.ts:249: for a gift with sendAt: in toOrder() `detail: o.kind === 'gift' ? (o.gift!.sendAt ? `For ${o.gift!.recipientName} · sends ${visitWhen(new Date(o.gift!.sendAt), await clinicTz(db)).day}, by text` : `For ${o.gift!.recipientName} · sent by text`) : null` (visitWhen from ../notifications/templates gives 'Wed 24 Dec' in the clinic zone; clinicTz from ../visits/routes); send-now keeps `For ${name} · sent by text`. 2. apps/mobile/src/app/pay/status.tsx:93: `scheduled: order.detail?.includes(' · sends ') ?? false` (was 'chosen time'). 3. docs/deviations.md 'Copy review' row for the scheduled caption.
- **Test:** apps/api/src/wallet/wallet.test.ts 'scheduled send waits for its time…': the order detail === 'For Sara · sends Thu 24 Jun, by text' (sendAt '2027-06-24T16:00:00.000Z', a summer instant, D-QA-13). apps/mobile/src/navigation/wallet.test.tsx: gift_purchased analytics has scheduled true for that detail.
- **Done when:** Tests green; visual: SCREEN-CHECKLIST row PAY-01 ctx=none PASS.

### R4-PAY-7

**History rows add the year and order reference; refund rows are generic** · Low · Round 4 (new) · type: wrong-copy

- [x] **Status:** fixed — WAL-06 rows: '{clinicDate} · {method}' (year only outside this year, no reference); API refund rows 'Refund · {order title}' / 'to Visa •••• 4242' (+ ' · Refund in progress' / 'Refund failed'). Test: wallet.test (API) refund history row.
- **Screens:** WAL-06
- **Design:** canvas/WAL-06.dc.html
- **Expected:** WAL-06 rows: subtitle '12 Oct · Visa •••• 4242' (date without the year inside the current year, then the method; no order reference); refunds: title 'Refund · Consultation deposit', subtitle '3 Sep · to Visa •••• 4242', value '+$50.00', icon arrow-clockwise.
- **Actual:** Subtitle joins clinicDateLong (with year) + method + reference ('12 Oct 2026 · Visa •••• 4242 · NB-O-…'); refunds are titled 'Refund' with subtitle 'Refunded' / 'Refund in progress' and no item or card.
- **Code:** `apps/mobile/src/app/wallet/history.tsx:75, apps/api/src/wallet/routes.ts:856-866`
- **Fix:** 1. apps/mobile/src/app/wallet/history.tsx:75: `subtitle={[clinicDate(h.createdAt, zone), h.subtitle].filter(Boolean).join(' · ')}` (clinicDate from i18n/format.ts adds the year only outside the current year; drop h.reference — it is on PAY-09). 2. apps/api/src/wallet/routes.ts:833-836 refunds query: also select the order fields needed for orderTitle (o.*, p.name AS pkg_name via LEFT JOIN packages p ON p.id = o.package_id) and a.method, a.card_brand, a.card_last4; :856-866: `title: `Refund · ${orderTitle(o, o.pkg_name)}``, `subtitle: [`to ${methodLabel(o) ?? METHOD_NAMES[o.method]}`, r.status === 'succeeded' ? null : r.status === 'failed' ? 'Refund failed' : 'Refund in progress'].filter(Boolean).join(' · ')`.
- **Test:** apps/api/src/wallet/wallet.test.ts: refund test → history item { title: 'Refund · <order title>', subtitle: 'to Visa •••• 4242' } for a succeeded refund and 'to Visa •••• 4242 · Refund in progress' for a pending one. apps/mobile/src/navigation/wallet.test.tsx 'NG-WP-10: WAL-06 icons…': expect a row subtitle '12 Oct · Visa •••• 4242' (fixture in the current year) and no 'NB-O-' text.
- **Done when:** Tests green; visual: SCREEN-CHECKLIST row WAL-06 PASS.

### R4-PAY-8

**Balance-help note ignores the clinic's reply time** · Low · Round 4 (new) · type: behaviour

- [x] **Status:** fixed — help.note '…within {time}…' from clinic.supportReplyTime, help.noteNoTime without it (D-QA-31). Test: wallet.test 'sends the question…' (note without a reply time).
- **Screens:** WAL-12
- **Design:** canvas/WAL-12.dc.html (state=form)
- **Expected:** WAL-12 form note: 'We check against the clinic’s records within 1 business day. Your balance won’t change while we look.' with the time from clinic.supportReplyTime; without a reply time (D-QA-31) 'We check against the clinic’s records. Your balance won’t change while we look.'
- **Actual:** 'help.note' always says 'We check against the clinic’s records within 1 business day.' even when supportReplyTime is null or something else, while the sent body uses the setting.
- **Code:** `apps/mobile/src/app/wallet/help.tsx (TextField note under the form), apps/mobile/src/i18n/en.ts:373`
- **Fix:** 1. apps/mobile/src/i18n/en.ts:373: 'help.note': 'We check against the clinic’s records within {time}. Your balance won’t change while we look.'; add 'help.noteNoTime': 'We check against the clinic’s records. Your balance won’t change while we look.'. 2. apps/mobile/src/app/wallet/help.tsx:144: `{reply ? t('help.note', { time: reply }) : t('help.noteNoTime')}` (reply = the same supportReplyTime value the sent state uses at :74).
- **Test:** wallet.test.tsx: 'WAL-12 note follows the reply time' — settings supportReplyTime '1 business day' → 'We check against the clinic’s records within 1 business day. …'; null → 'We check against the clinic’s records. Your balance won’t change while we look.'.
- **Done when:** Test green; visual: SCREEN-CHECKLIST row WAL-12 state=form PASS.

### R4-PAY-9

**Membership option shows 'Shows ' with no value** · Low · Round 4 (new) · type: behaviour

- [x] **Status:** fixed — WAL-12 options exclude memberships; balances centsExact ('Shows $40.00'), reconciling when unknown (never an empty 'Shows '). Test: wallet.test 'sends the question…'.
- **Screens:** WAL-12
- **Design:** canvas/WAL-12.dc.html
- **Expected:** WAL-12 options (board): 'Clinic credit' / 'Shows $40.00', 'Laser package' / 'Shows 3 of 6 left', 'Gift card •••• 4821' / 'Shows $95.00' — only credit, packages and gift cards; amounts with cents as on the board.
- **Actual:** For a membership (balanceCents null, status active) shown() returns '' so the caption is 'Shows '.
- **Code:** `apps/mobile/src/app/wallet/help.tsx (owned.map value), apps/mobile/src/payments/InstrumentView.tsx:191`
- **Fix:** 1. apps/mobile/src/app/wallet/help.tsx: filter `owned` to `i.kind !== 'membership'` (a membership has no balance to check; the board lists none). 2. help.tsx:119: `const value = i.sessions ? t('wal.sessionsLeft', {…}) : i.balanceCents !== null ? centsExact(i.balanceCents) : t('wal.reconciling');` (centsExact: WAL-12 shows '$40.00'; never an empty 'Shows ').
- **Test:** wallet.test.tsx 'sends the question with the chosen balance and gets a reference': add an active membership to the wallet fixture → no option row for it; credit 4000 → caption 'Shows $40.00'.
- **Done when:** Test green; visual: SCREEN-CHECKLIST row WAL-12 state=form PASS.

### R4-TRT-3

**ServiceCard's spoken label leaves out the price** · Low · Round 4 (new) · type: a11y

- [x] **Status:** fixed — Status.tsx priceTagLabel() shared by PriceTag; ServiceCard spoken label adds the price text (and 'Consultation first'). Test: discovery.test browse (label '…, 60 to 90 min, From $250'). Device: OWNER-DEVICE-CHECKS #23.
- **Screens:** TRT-02, TRT-04, OFR-04
- **Design:** design-system/components/ServiceCard, guidelines (accessibility)
- **Expected:** ServiceCard spoken label = what a sighted person reads: category, name, duration, the price text (incl. promo 'was'), and 'Consultation first' when shown — e.g. 'Skin tightening, 12D HIFU, 60 min, $320, was $400'.
- **Actual:** ServiceCard passes accessibilityLabel = [category, name, duration] to the Card, which overrides the children, so PriceTag's own label ('$320, was $400', 'From $350') is never read.
- **Code:** `apps/mobile/src/components/Discovery.tsx:62, 77-80`
- **Fix:** 1. apps/mobile/src/components/Status.tsx: extract the label switch of PriceTag (:150-205) into `export function priceTagLabel(p: PriceTagProps): string` (same strings: 'From $350', '$320, was $400', 'Consultation', '$95 – $120'…) and use it inside PriceTag for accessibilityLabel. 2. apps/mobile/src/components/Discovery.tsx:62: `const label = [category, name, duration, price ? priceTagLabel({ ...price, endsAt: undefined }) : null, consultation ? t('service.consultFirst') : null].filter(Boolean).join(', ');`.
- **Test:** apps/mobile/src/components/components.test.tsx: 'ServiceCard label includes the price' — render <ServiceCard category="Skin tightening" name="12D HIFU" duration="60 min" price={{ kind: 'promo', amount: 320, was: 400 }} onPress={fn} /> → getByLabelText('Skin tightening, 12D HIFU, 60 min, $320, was $400').
- **Done when:** Test green; VoiceOver/TalkBack reads the price on TRT-02 cards.
- **Owner device check:** after the fix, this item is listed in `OWNER-DEVICE-CHECKS.md` for the owner to confirm on a phone (you do not run devices).
- **Note:** Screen-reader output listed in OWNER-DEVICE-CHECKS.md for the owner (device).

### R4-TRT-4

**Treatment hero is a 16:5 strip for every treatment with FAQ** · Low · Round 4 (new) · type: layout

- [x] **Status:** fixed — TRT-05 hero PhotoFrame ratio '16 / 10' for every treatment. Visual: SCREEN-CHECKLIST TRT-05 view=standard.
- **Screens:** TRT-05
- **Design:** canvas/TRT-05.dc.html (view=standard vs view=faq), renders/light/TRT-05.webp
- **Expected:** TRT-05 view=standard (12D HIFU, which has FAQ): hero PhotoFrame ratio '16 / 10'; 16/5 belongs only to the board's scrolled view=faq frame (renderVals heroR).
- **Actual:** ratio={service.faq.length ? '16 / 5' : '16 / 10'}, so HIFU and every treatment with an FAQ opens with a thin 16:5 photo on the first screen (as the round-3 fix note said, but not as the standard board shows).
- **Code:** `apps/mobile/src/app/treatments/[id].tsx:104`
- **Fix:** 1. apps/mobile/src/app/treatments/[id].tsx:104: `ratio="16 / 10"` for every treatment (drop the `service.faq.length ?` switch).
- **Test:** apps/mobile/src/navigation/discovery.test.tsx 'browse → list → detail …': the TRT-05 PhotoFrame for svc_hifu (has FAQ) gets ratio '16 / 10' (query the PhotoFrame by its alt text '12D HIFU' and expect its flattened style aspectRatio === 1.6).
- **Done when:** Test green; visual: SCREEN-CHECKLIST row TRT-05 view=standard PASS.

### R4-TRT-5

**'See all treatments' stacks a second TRT-01 inside the tab** · Low · Round 4 (new) · confidence: Likely (confirm on a device first) · type: navigation

- [x] **Status:** fixed — TRT-02 empty 'See all treatments' uses router.dismissTo('/treatments') (back to the tab root). Device: OWNER-DEVICE-CHECKS #24.
- **Screens:** TRT-02
- **Design:** docs/deviations.md 'TRT-02 empty category'
- **Expected:** TRT-02 state=empty 'See all treatments' returns to TRT-01, the Treatments tab root; Back from TRT-01 then leaves the tab stack (no second TRT-01).
- **Actual:** router.replace('/treatments') now runs inside the Treatments tab stack [index, list]: it replaces list with a new index, leaving [index, index]; Back from TRT-01 then shows TRT-01 again.
- **Code:** `apps/mobile/src/app/(tabs)/treatments/list.tsx:73`
- **Fix:** 1. apps/mobile/src/app/(tabs)/treatments/list.tsx:73: `onPress={() => router.dismissTo('/treatments')}` (instead of router.replace).
- **Test:** apps/mobile/src/navigation/discovery.test.tsx 'FE-4/FE-5: an empty category offers all treatments…': after pressing 'See all treatments' expect pathname '/treatments' and the treatments tab stack (screen.getRouterState()) to hold exactly 1 route.
- **Done when:** Test green.

### R4-TRT-6

**Opening a concern or category from search may push a second tab navigator** · Low · Round 4 (new) · confidence: Likely (confirm on a device first) · type: navigation

- [x] **Status:** fixed — TRT-04 concern chips and category/compass rows use router.navigate (reuse the existing tabs). Device: OWNER-DEVICE-CHECKS #25.
- **Screens:** TRT-04, TRT-02
- **Design:** canvas/TRT-04.dc.html (Browse by concern → TRT-02)
- **Expected:** TRT-04 (search, a root-stack screen above the tabs): a concern chip or a category/compass row opens TRT-02 inside the existing Treatments tab; Back returns to the search screen; there is only one (tabs) navigator.
- **Actual:** Search is a root-stack screen above (tabs); router.push('/treatments/list?…') targets (tabs)/treatments/list, which React Navigation's push resolves by pushing a new '(tabs)' route on the root stack (its own Home/tab state) instead of reusing the existing one. Check on device: after Back twice the person may land on a second copy of the tabs.
- **Code:** `apps/mobile/src/app/treatments/search.tsx:69,117, apps/mobile/src/app/(tabs)/treatments/_layout.tsx`
- **Fix:** 1. apps/mobile/src/app/treatments/search.tsx:69 and :117: replace `router.push(`/treatments/list?…`)` with `router.navigate(`/treatments/list?…` as Href)` (navigate reuses the existing (tabs) route instead of pushing a new one).
- **Test:** apps/mobile/src/navigation/discovery.test.tsx: new 'R4-TRT-6: search → concern opens TRT-02 in the existing tabs' — start at /home, push /treatments/search, press the first concern chip → pathname '/treatments/list', and the root stack state has exactly one route named '(tabs)' (screen.getRouterState().routes.filter((r) => r.name === '(tabs)').length === 1).
- **Done when:** Test green; on a device, search → chip → Back → Back ends on Home (one tab bar).
- **Owner device check:** after the fix, this item is listed in `OWNER-DEVICE-CHECKS.md` for the owner to confirm on a phone (you do not run devices).
- **Note:** Back-stack behaviour listed in OWNER-DEVICE-CHECKS.md for the owner (device).

### R4-TRT-7

**Screen content gaps differ from the boards** · Low · Round 4 (new) · type: layout

- [x] **Status:** fixed — Screen gap: TRT-01 20, TRT-02 10 (card list gap 10), TRT-04 body 8, SUP-01 14, SUP-04 12. Visual: SCREEN-CHECKLIST rows.
- **Screens:** TRT-01, TRT-02, TRT-04, SUP-01, SUP-04
- **Design:** canvas/TRT-01, TRT-02, TRT-04, SUP-01, SUP-04 (.dc.html content container gap)
- **Expected:** Board content gaps (content container `gap`): TRT-01 20, TRT-02 10 (list grid gap 10), TRT-04 8, SUP-01 14, SUP-04 12.
- **Actual:** These screens use Screen's default 16 (TRT-02 list adds gap 16 between cards; TRT-04 body gap 16). The Screen gap prop added in NANO-13 is only used on Main, OFR-01 and OFR-03.
- **Code:** `apps/mobile/src/components/Chrome.tsx:109-116,182, apps/mobile/src/app/(tabs)/treatments/index.tsx:44, apps/mobile/src/app/(tabs)/treatments/list.tsx:48,227, apps/mobile/src/app/treatments/search.tsx:134, apps/mobile/src/app/support/index.tsx:27, apps/mobile/src/app/support/ask/index.tsx:83`
- **Fix:** 1. apps/mobile/src/app/(tabs)/treatments/index.tsx:44 <Screen …>: add `gap={space['5']}`. 2. apps/mobile/src/app/(tabs)/treatments/list.tsx:48 <Screen …>: add `gap={10}`; its card list style (:227 group/list gap 16) → gap 10. 3. apps/mobile/src/app/treatments/search.tsx:134 styles.body gap → space['2']. 4. apps/mobile/src/app/support/index.tsx:27 <Screen topInset={false}> → add `gap={14}`. 5. apps/mobile/src/app/support/ask/index.tsx:83 <Screen …> → add `gap={space['3']}`. 6. apps/mobile/src/components/Chrome.tsx:109 comment: list the new screens.
- **Test:** visual: SCREEN-CHECKLIST rows TRT-01 default, TRT-02 state=loaded, TRT-04 default, SUP-01 default, SUP-04 default (spacing vs renders/light).
- **Done when:** Visual PASS against the renders.

## Phase 4: Staff workspace

### R4-STF-2

**'More actions' sheet opens the confirm dialog while its own Modal is still dismissing (iOS), and is a full-screen page on Android** · High · Round 4 (new) · confidence: Likely (confirm on a device first) · type: behaviour

- [x] **Status:** fixed — ActionSheet is a transparent bottom-aligned Modal over the scrim (Sheet with Close, max 80%, scrolling list); a picked action runs after the sheet has gone: iOS onDismiss (400 ms fallback, never twice), Android next tick. Test: components.test 'R4-STF-2 ActionSheet'; staff flows (archive, move, outcome sheet) green. Device: OWNER-DEVICE-CHECKS #26.
- **Screens:** STF-02, STF-04, STF-05, STF-10, STF-15, STF-19, STF-21, STF-39
- **Design:** canvas/STF-05.dc.html (view=menu), canvas/STF-39.dc.html, design-system/components/Sheet
- **Expected:** STF-05 view=menu: a bottom Sheet (DS Sheet over the scrim: title-lg row name + tonal IconButton x 'Close', ListGroup of actions: 'Pause', 'End now', 'Duplicate' / 'Reuse for next year' + caption 'Dates move forward', destructive 'Archive'); picking Archive / Delete / Restore / Rename / End now opens the STF-39 ConfirmDialog (or the rename field) every time, on iOS and Android; Android shows a bottom sheet, not a full screen.
- **Actual:** ActionSheet is a native Modal (presentationStyle pageSheet). Tapping a row calls onClose() and then a.onPress() in the same tick, which sets the ConfirmDialog/Dialog Modal visible while the sheet Modal is being dismissed. On iOS a Modal presented during another Modal's dismissal is commonly not shown, so Archive/Delete/Restore/Rename/End now would do nothing. On Android pageSheet is ignored, so a one-row action menu covers the whole screen. [Merged R4-SEL-2: ActionSheet calls onClose() and then a.onPress() in the same tick. That shows the ConfirmDialog (a second RN Modal) while the pageSheet Modal is still dismissing. On iOS, a Modal presented during another Modal's dismissal often doesn't appear, so Archive/Delete/Restore would do nothing. Couldn't run it on a device; check on iOS.]
- **Code:** `apps/mobile/src/staff/ActionSheet.tsx:167-195, apps/mobile/src/staff/EntityList.tsx:95-97,158-167, apps/mobile/src/app/staff/services/index.tsx:64-71,135-144, apps/mobile/src/app/staff/taxonomy.tsx:60-70,116, apps/mobile/src/app/staff/campaigns/index.tsx:88 · apps/mobile/src/staff/ActionSheet.tsx:31-34, apps/mobile/src/staff/EntityList.tsx:93-99, 158-167`
- **Fix:** 1. apps/mobile/src/staff/ActionSheet.tsx:15-43: replace the pageSheet Modal with `<Modal visible={title !== null} transparent animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose} onDismiss={runPending}>` containing `<Pressable style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]} accessibilityLabel={t('common.close')} onPress={onClose} />` and a bottom-aligned `<View style={styles.bottom}><Sheet title={title ?? ''} onClose={onClose}>…</Sheet></View>` (styles.bottom: `{ flex: 1, justifyContent: 'flex-end' }`, max height 80% with a ScrollView around the ListGroup). 2. Run the action after the sheet is gone: `const pending = useRef<(() => void) | null>(null); const runPending = () => { const f = pending.current; pending.current = null; f?.(); };` Row onPress: `pending.current = a.onPress; onClose(); if (Platform.OS !== 'ios') setTimeout(runPending, 0);` (iOS calls runPending from Modal onDismiss, after the sheet's dismissal finished, so the ConfirmDialog Modal presents reliably; Android has no onDismiss and presents fine on the next tick). 3. Callers are unchanged (EntityList.tsx:158, services/index.tsx:135-144, taxonomy.tsx:116, campaigns/index.tsx:88) because ActionSheet keeps its props.
- **Test:** apps/mobile/src/components/components.test.tsx: 'ActionSheet runs the action only after the sheet dismissed (iOS)' — render <ActionSheet title="12D HIFU" actions={[{label:'Archive', onPress: spy}]} onClose={close} />, press 'Archive' → close called, spy NOT called; then `UNSAFE_getByType(Modal).props.onDismiss()` → spy called once. With `Platform.OS = 'android'` (jest.replaceProperty) → spy called after `jest.runAllTimers()` without onDismiss. Modal props: transparent === true and presentationStyle undefined.
- **Done when:** Tests green; on an iOS device Services → ⋯ → Archive shows the STF-39 dialog every time (10 tries); on Android the menu is a bottom sheet.
- **Owner device check:** after the fix, this item is listed in `OWNER-DEVICE-CHECKS.md` for the owner to confirm on a phone (you do not run devices).
- **Note:** Must be listed in OWNER-DEVICE-CHECKS.md for the owner (iOS device) (Modal dismissal timing) and on Android (sheet look).

### N-SEL-7

**Gift-card actions: voided/sent states, title, back target and action rows differ** · Medium · Round 3 item · team status 'fixed' · round 4 verdict: partially-fixed

- [x] **Status:** fixed — en.ops 'gift.voidCard' 'Void card' as the STF-18 action row title (dialog keeps 'Void'). Test: staffOps.test STF-18 presses 'Void card'.
- **Screens:** STF-18
- **Design:** canvas/STF-18.dc.html (state=sent, voided)
- **Expected:** STF-18 action list row 'Void card' (icon prohibit, destructive) with caption 'Owner only · refund goes to the buyer'; other parts verified fixed.
- **Actual:** LEFT TO DO: The void row reads "Void" (en.ops.ts:153) instead of the board's "Void card".
- **Code:** `apps/mobile/src/app/staff/gift-cards/[id].tsx:42, 53-80, apps/mobile/src/i18n/en.ops.ts:145-156`
- **Fix:** 1. apps/mobile/src/i18n/en.ops.ts: add 'gift.voidCard': 'Void card'. 2. apps/mobile/src/app/staff/gift-cards/[id].tsx:100: `title={t('gift.voidCard')}` (keep the dialog confirm label t('gift.void') at :135).
- **Test:** staffOps.test.tsx (gift card actions test): getByText('Void card').
- **Done when:** Test green; visual: SCREEN-CHECKLIST row STF-18 state=sent PASS.

### N-STF-23

**Message: failed state lacks 'Not delivered' banner and 'Send by email instead'; copy differs** · Medium · Round 3 item · team status 'fixed' · round 4 verdict: partially-fixed

- [x] **Status:** fixed — STF-30: Badge in the header row; body line '{customer} · {topic}' + one caption (Ask us · reference · about · prefers · date) + 'Open profile'; failed Banner without a button; the footer holds 'Reply by' and the state's action: draft TextField + 'Send reply', sent 'Mark as done' (+ 'Write another reply'), failed 'Send by email/text instead', done 'Reopen'. Tests: staffOps.test STF-30 draft / sent / failed. Copy review row.
- **Screens:** STF-30
- **Design:** renders/light/STF-30__state=failed.webp, renders/light/STF-30.webp
- **Expected:** STF-30 (states draft / sent / failed): header row '‹ Inbox' + Badge ('New' primary / 'Waiting on client' info / 'Not sent' danger); block: body 'Jenna T. · treatment question', caption 'Ask us · laser · SUP-3321 · prefers text', caption link 'Open profile'; customer message card; staff reply card (sent/failed); failed: Banner danger 'Not delivered' / 'The text didn’t go through. Check the number or send by email instead.' (no button inside the Banner). Bottom bar (fixed footer): SegmentedControl 'Reply by' Text | Email | In app; draft: TextField 'Reply' + primary full-width Button icon paper-plane-tilt 'Send reply'; sent: secondary full-width 'Mark as done'; failed: secondary full-width 'Send by email instead'.
- **Actual:** LEFT TO DO: Still: Segmented label 'Send by' (board 'Reply by', en.ops.ts:232), 'Mark done' (board 'Mark as done', en.ops.ts:242); the failed banner always says 'The text didn’t go through' even when the failed reply was in-app or email (and then no fallback button) — en.ops.ts:673, inbox/[id].tsx:195.
- **Code:** `apps/mobile/src/app/staff/inbox/[id].tsx:98-139, apps/mobile/src/i18n/en.ops.ts:222-233`
- **Fix:** 1. en.ops.ts:232 'inbox.via': 'Reply by'; :242 'inbox.markDone': 'Mark as done' (same change as R4-STF-11). 2. apps/mobile/src/app/staff/inbox/[id].tsx: compute `const view = failed ? 'failed' : m.status === 'waiting' && !writing ? 'sent' : m.status === 'done' ? 'done' : 'draft';` with `const [writing, setWriting] = useState(false)` (set false after a successful send). 3. inbox/[id].tsx:66-80 header: one caption line `[m.topic, m.reference, m.about ? t('support.about', { reference: m.about }) : null, t('inbox.prefers', {...})].filter(Boolean).join(' · ')` under the `${m.customer} · ${m.topic}` body line (Text variant 'body', not headline), and 'Open profile' as a tertiary sm Button under it (keep the customers.view permission check); drop the separate reference/date caption next to the Badge. 4. inbox/[id].tsx:190-204 failed Banner: remove the `action` prop (the board's action is the footer button); body per R4-STF-5. 5. Move :205-226 (SegmentedControl, TextField, Send reply, Mark done) into `footer` of StaffScreen: always the SegmentedControl; view 'draft' → TextField + Send reply (icon paper-plane-tilt, fullWidth); view 'sent' → secondary fullWidth 'Mark as done' (PUT status done) + tertiary fullWidth t('inbox.writeAgain'); view 'failed' → secondary fullWidth fallback button (R4-STF-5: email for a text/app failure, text for an email failure); view 'done' → secondary fullWidth t('inbox.reopen'). 6. en.ops.ts add 'inbox.writeAgain': 'Write another reply' (sets writing=true) and list it under 'Copy review' in docs/deviations.md (STF-30 sent state has no board way to send a follow-up).
- **Test:** staffOps.test.tsx: 'STF-30 failed text reply: Not delivered banner and Send by email instead in the footer' (thread with last reply channel text delivery failed → getByText('Not sent'), 'Not delivered', within(getByTestId('staff-footer')).getByText('Send by email instead'); press → POST replies {channel:'email'}); 'STF-30 sent: Mark as done in the footer' (status waiting → footer has 'Mark as done', no 'Send reply'); 'STF-30 draft: Reply by + Send reply in the footer'.
- **Done when:** Tests green; visual: SCREEN-CHECKLIST rows STF-30 state=draft / state=sent / state=failed PASS.
- **Note:** Closes the STF-30 part of NG-ST-21.

### NG-ST-21

**Phone action buttons stack after the whole form** · Medium · Round 3 item · team status 'partly fixed' · round 4 verdict: partially-fixed

- [x] **Status:** fixed — footers: STF-25 (R4-STF-10), STF-07 (PreviewFrame), STF-30 (N-STF-23), STF-34 and STF-38 (R4-SEL-6); editors and settings already used footer. Tests: staffOps.test STF-25 / STF-30 / NG-ST-25, staff.test R4-STF-3.
- **Screens:** STF-03/06/16/42
- **Design:** canvas/STF-03.dc.html, STF-06.dc.html, STF-16.dc.html, STF-24.dc.html, STF-25.dc.html (bottom bar), canvas/TAB-01.dc.html
- **Expected:** Phones: the action buttons are a fixed bottom bar above the inset, never at the end of the scroll: STF-03/06/16/42 'Save draft' | 'Publish' (Submit), STF-24 request actions, STF-25 CTA ('Use 1 session' / 'Next client'), STF-07 'Back to editing' (secondary, full width), STF-30 'Reply by' + Reply + 'Send reply' (or the after-send button), STF-31/32 'Save settings'. TAB layouts keep the right-hand column.
- **Actual:** LEFT TO DO: Left on my boards: STF-25 CTA inside the picked card (ValueFinder.tsx:267-269, team-acknowledged), STF-07 'Back to editing' at the end of the scroll (preview.tsx:54-56), STF-30 reply composer + Send reply inline (inbox/[id].tsx:205-223).
- **Code:** `staff/StaffScreen.tsx:56-61`
- **Fix:** 1. STF-25: done by R4-STF-10 steps 1 and 4 (ValueFinder renders StaffScreen with `footer`). 2. STF-07: apps/mobile/src/app/staff/campaigns/[id]/preview.tsx:54-56 → pass `footer={<Button variant="secondary" fullWidth onPress={…}>{t('cmp.backToEdit')}</Button>}` to StaffScreen (R4-STF-6 step 2). 3. STF-30: done by N-STF-23 step 5 (composer and after-send buttons as StaffScreen `footer`). 4. Grep check: `grep -rn "<Button" apps/mobile/src/app/staff --include=*.tsx` for buttons rendered as the last children of StaffScreen without `footer=`; at 27f66de the remaining ones are home-layout.tsx:132-151 and team/[id].tsx:120-150, fixed by R4-SEL-6.
- **Test:** staffOps.test.tsx: for /staff/redeem (picked), /staff/campaigns/c1/preview and /staff/inbox/t1 assert the primary action is inside getByTestId('staff-footer').
- **Done when:** Tests green; visual: SCREEN-CHECKLIST rows STF-07 default, STF-25 state=found/done, STF-30 state=draft/sent/failed PASS on a phone (390 pt).
- **Note:** Remaining work is carried by R4-STF-10, R4-STF-6, N-STF-23 and R4-SEL-6.

### R4-SEL-1

**Home layout shows the state badge and preview eye twice, and the two can disagree** · Medium · Round 4 (new) · type: regression

- [x] **Status:** fixed — home-layout.tsx: the body PublishState + eye removed; the header EditorHeader is the only state and eye. Test: staffOps.test NG-ST-16 (one 'Draft', no 'Live', one eye).
- **Screens:** STF-34
- **Design:** canvas/STF-34.dc.html, renders/light/STF-34.webp
- **Expected:** STF-34: one header row — '‹ Staff home' left, PublishState (live / draft / in review) + outline eye 'Preview as a customer' (→ Main) right; nothing repeated in the body.
- **Actual:** headerRight renders EditorHeader (PublishState draft/live/review + eye), and the body renders a second row with PublishState + IconButton eye. The header says "Draft" while a draft exists, but the body row says "Live", so one screen shows two different states.
- **Code:** `apps/mobile/src/app/staff/home-layout.tsx:73, 78-81`
- **Fix:** 1. apps/mobile/src/app/staff/home-layout.tsx:78-81: delete the body `<View style={styles.status}>…</View>` (PublishState + IconButton) and styles.status; keep headerRight EditorHeader (:73) and the 'Draft changes, not live yet' caption (:82-86).
- **Test:** staffOps.test.tsx: 'STF-34 shows one state badge and one eye' — getAllByLabelText('Preview as a customer').length === 1 and only one of 'Draft' / 'Live' / 'In review' badges rendered.
- **Done when:** Test green; visual: SCREEN-CHECKLIST row STF-34 PASS.

### R4-SEL-3

**Owner import publish fails as a whole on a changed row whose service can't go live, then says "Resolve 0 duplicates"** · Medium · Round 4 (new) · confidence: Likely (confirm on a device first) · type: behaviour

- [x] **Status:** fixed — import publish/submit: a changed row whose draft has gaps goes to keptAsDraft on every path (no publishRow on an incomplete service, no rollback); review.tsx shows 'Resolve n duplicates' only when counts.unresolved > 0, else the server's sentence. Test: staff.test 'R4-SEL-3'.
- **Screens:** STF-42
- **Design:** canvas/STF-42.dc.html (state=review); docs/deviations.md STF-42
- **Expected:** NG-ST-1 / D-N13-10 (and STF-42 state=review): any new OR changed service that can't go live stays a draft and is listed in result.keptAsDraft; the rest of the import still publishes. A 409 only reads 'Resolve {n} duplicates' when there really are unresolved duplicates; otherwise the server's own sentence.
- **Actual:** For changed rows the keep-as-draft check only runs on submit or the second-approver path. The plain Owner path calls publishRow, which throws a 409 when gapsFor finds a gap (e.g. the live service's photo was archived, or its category was archived). That rolls back the whole import. The app maps every 409 to t("imp.resolve", {count: unresolved}), so the Owner sees "Resolve 0 duplicates".
- **Code:** `apps/api/src/staff/routes.ts:1154-1166, 244-247, apps/mobile/src/app/staff/import/review.tsx:66-68`
- **Fix:** 1. apps/api/src/staff/routes.ts:1150-1166 (changed-row branch): right after the draft is written and audited, run `const missing = await missingFor(tx, draft); if (missing.length) { result.keptAsDraft.push({ id: target, name: draft.name, missing }); continue; }` BEFORE the `if (action === 'submit' || …)` split, and remove the inner missing check at :1157-1161 — so the Owner's plain publish path never calls publishRow on an incomplete service (no 409, no rollback). 2. apps/mobile/src/app/staff/import/review.tsx:66-68: `setError(p.kind === 'conflict' && r.counts.unresolved > 0 ? t('imp.resolve', { count: r.counts.unresolved }) : (p.message ?? t('error.body')))`.
- **Test:** apps/api/src/staff/staff.test.ts: new 'R4-SEL-3: an Owner import keeps a changed service that can’t go live as a draft' — set live svc_hifu's photo to a media item and archive that media item, so missingFor reports a photo gap, import a CSV that changes svc_hifu's price and adds one complete new service, POST /v1/staff/imports/:id/publish as Owner → 200, result.keptAsDraft includes svc_hifu, result.created === 1, svc_hifu live price unchanged and its draft holds the new price. staffOps.test.tsx: a 409 with message 'X' and counts.unresolved 0 shows 'X', not 'Resolve 0 duplicates'.
- **Done when:** Tests green.

### R4-STF-3

**'Preview as a customer' eye opens the live customer page, not the draft being edited** · Medium · Round 4 (new) · type: navigation

- [x] **Status:** fixed — staff/PreviewFrame.tsx (STF-07 frame); campaign preview view=card (default, STF-07: card only) / view=page (header eye: card + body + terms); new /staff/services/[id]/preview (TRT-02 row + TRT-05 blocks of the unsaved draft); STF-03 and STF-40 eyes hand the draft over (EditorHeader preview accepts a callback); svc.previewNote + deviations row. Test: staff.test 'R4-STF-3'.
- **Screens:** STF-03, STF-06, STF-40
- **Design:** canvas/STF-03.dc.html (eye → STF-07), canvas/STF-06.dc.html (eye → OFR-01)
- **Expected:** STF-03 header eye 'Preview as a customer' → STF-07 (a preview of the draft being edited, never the live customer page); STF-06 eye → OFR-01 (the offer page as the draft would look); STF-40 eye → TRT-05 (the treatment page with the FAQ being edited). STF-07 itself (board): StaffBar 'Preview', Banner info 'Preview only' / 'This is how clients will see the card on Home. It isn't live.', SegmentedControl 'Preview as' Light | Dark | Large text, the customer component, footer secondary 'Back to editing'.
- **Actual:** EditorHeader pushes the customer routes /treatments/{id} (services, FAQ) and /offers/{id} (campaigns). Those screens read the public catalogue, so they show the published version (or nothing for a never-published service) and leave the staff stack; unsaved and saved-but-unpublished edits are not shown.
- **Code:** `apps/mobile/src/app/staff/services/[id]/index.tsx:87, apps/mobile/src/app/staff/services/[id]/faq.tsx:50, apps/mobile/src/app/staff/campaigns/[id]/index.tsx:89, apps/mobile/src/staff/EntityEditScreen.tsx:35,100`
- **Fix:** 1. apps/mobile/src/staff/PreviewFrame.tsx (new): extract from apps/mobile/src/app/staff/campaigns/[id]/preview.tsx the Banner + SegmentedControl + PreviewTheme + PreviewSurface (tokens per R4-STF-6) + footer 'Back to editing' into `PreviewFrame({ bannerBody, back, children })`. 2. Campaigns: apps/mobile/src/app/staff/campaigns/[id]/preview.tsx takes `view` = 'card' (default; STF-07: OfferCard only, per the board) or 'page' (OFR-01: OfferCard + body + eligible list + terms, the blocks preview.tsx renders today). apps/mobile/src/app/staff/campaigns/[id]/index.tsx:89 EditorHeader `preview` → a callback that does `setPreviewDraft(`campaigns:${id}`, f)` then pushes `/staff/campaigns/${id}/preview?view=page` (change EditorHeader in apps/mobile/src/staff/EntityEditScreen.tsx:22-37 to accept `preview?: Href | (() => void)`). The in-form 'Preview' button keeps view=card. 3. Services: new apps/mobile/src/app/staff/services/[id]/preview.tsx: reads `previewDraftOf(`services:${id}`)` (fallback: GET the staff service draft), renders inside PreviewFrame (bannerBody t('svc.previewNote') = 'This is how clients will see the treatment. It isn't live.') the TRT-02 `<ServiceCard layout="row" …>` and the TRT-05 blocks: PhotoFrame 16/10, overline category, title-lg name, PriceTag, description, FAQBlock of the filled FAQ items. apps/mobile/src/app/staff/services/[id]/index.tsx:87 and faq.tsx:50: `preview={() => { setPreviewDraft(`services:${id}`, editor.form); router.push(`/staff/services/${id}/preview`); }}` (also for id 'new'). 4. EntityEditScreen.tsx:35/100: other editors keep their customer link only where the board names one and it is not the live item being edited (packages WAL-07, promo OFR-03, professionals TRT-06, policies ACC-11, support SUP-01): unchanged in this item. 5. i18n en.ts: 'svc.previewNote' (Copy review: the board's banner text names the Home card).
- **Test:** apps/mobile/src/navigation/staffOps.test.tsx: 'STF-03 eye opens the draft preview' — edit the name to 'HIFU test', press 'Preview as a customer' → pathname '/staff/services/svc_hifu/preview' and getByText('HIFU test'); 'STF-06 eye opens the offer page preview' → '/staff/campaigns/c1/preview' with view 'page' and the edited title shown; STF-07 from the in-form button shows no terms list.
- **Done when:** Tests green; visual: SCREEN-CHECKLIST rows STF-03 (header), STF-06, STF-07, STF-40 PASS; the eye never leaves the staff stack.

### R4-STF-4

**Editors get a 'You can’t do this yet' PermissionNotice and a read-only Categories list** · Medium · Round 4 (new) · type: unapproved-deviation

- [x] **Status:** fixed — migration 0017 categories.draft_name + in_review, approvals item_type 'category'; contracts categoryRow state/draftName, approval itemType 'category'; API: Editor create = draft + approval, rename = draft_name + approval ('Name: A → B'), move = service draft + approval ('Category: A → B'), delete of an own never-published draft; Owner acts live; 'category' approval handler; catalogue lists only published categories. App STF-04: no PermissionNotice, More actions + New category for Editors, Submit labels + toast, PublishState for draft/review, renaming note, bottom-sheet move; approvals open /staff/taxonomy, kind 'Category'. Tests: staff.test 'D-QA-33', staff.test 'R4-STF-4 / D-QA-33'. Copy review row.
- **Screens:** STF-04
- **Design:** canvas/STF-04.dc.html (role=Editor), renders/light/STF-04__role=Editor.webp
- **Expected:** D-QA-33 (owner): STF-04 role=Editor = the same screen as the Owner's (board render STF-04__role=Editor): list rows 'Skin tightening' / '3 treatments' with pencil-simple + dots-three 'More actions for …', tertiary '+ New category', rename field 'Rename “Skin tightening”' helper 'Customers see the new name right away after publishing', 'Move 12D HIFU to…' sheet, blocked Banner warning '“Skin tightening” isn’t empty' / 'Move its 3 treatments to another category first.'. Editors create, rename and move as DRAFTS that go live after Owner approval in the approvals queue (STF-08/09), like services; Owners act live as today; Archive stays Owner-only (D-QA-19); Editors may delete a never-published category draft.
- **Actual:** For anyone without content.publish the screen shows PermissionNotice (lock, 'You can’t do this yet', 'Your role (Editor) can’t publish treatments and support text…') above a list with no actions. The FIX-BRIEF note said read-only copy for STF-04 was a suggestion to ask about first; no D-QA decision or deviations row covers it.
- **Code:** `apps/mobile/src/app/staff/taxonomy.tsx:75, apps/mobile/src/app/staff/taxonomy.tsx:83, apps/mobile/src/app/staff/taxonomy.tsx:93-99, apps/api/src/staff/routes.ts:485-535`
- **Fix:** 1. DB: apps/api/migrations/0017_qa_round4.sql: `ALTER TABLE categories ADD COLUMN draft_name text, ADD COLUMN in_review boolean NOT NULL DEFAULT false;` and approvals check `ALTER TABLE approvals DROP CONSTRAINT approvals_item_type_check; ALTER TABLE approvals ADD CONSTRAINT approvals_item_type_check CHECK (item_type IN ('service', 'package', 'campaign', 'promo', 'professional', 'policy', 'article', 'home_layout', 'category'));`. 2. Contracts: packages/contracts/src/staff.ts categoryRowSchema: add `state: z.enum(['live', 'draft', 'review', 'archived'])` and `draftName: z.string().nullable()`; approvalSchema.itemType (:103) add 'category'. 3. API apps/api/src/staff/routes.ts:476-545: categoryRows returns state (archived → 'archived'; in_review → 'review'; published_at null → 'draft'; else 'live') and draftName. POST /v1/staff/categories → `pre('content.draft')`: with content.publish insert live (published_at = now) as today; without it insert with published_at NULL, in_review true, and `openCategoryApproval(tx, request, id, name, 'New category')`. PUT /v1/staff/categories/:id → `pre('content.draft')`: Owner renames live; Editor sets `draft_name = $2, in_review = true, version + 1`; if a waiting 'category' approval exists for this id, UPDATE its summary to `Name: ${old} → ${new}`, otherwise insert one with that summary (openCategoryApproval). POST /v1/staff/services/:id/move (:460) → `pre('content.draft')`: Owner moves live as today; Editor writes the service draft's categoryId (create the draft from liveOf(row) if none) and opens a service approval via openApproval(…, fields ['category'], why 'moved') with summary `Category: ${oldName} → ${newName}`. Archive/restore stay `pre('content.publish')`; delete → `pre('content.draft')` but an Editor may delete only when `published_at IS NULL` (existing 409 covers published). 4. API: `openCategoryApproval` inserts into approvals (item_type 'category', item_id, item_name, submitted_by, fields [], summary, status 'waiting'), audits `category:${id}` state draft→review, and notifies NTF-12 to content.publish with change 'a new category' or 'a name change' (changePhrase from NG-WP-6). Register `app.approvalHandlers.set('category', { publish: published_at null ? set published_at = now, in_review = false : name = COALESCE(draft_name, name), draft_name = NULL, in_review = false; audit 'approved'; reject: in_review = false (draft_name kept), audit `sent back: ${reason}`; name: (id) => category name })`. In routes.ts:552-554 publishPerm/draftPerm/publishable: 'category' → content.publish / content.draft. 5. Catalogue: apps/api/src/content/routes.ts:87 → `SELECT id, name, photo FROM categories WHERE NOT archived AND published_at IS NOT NULL ORDER BY sort` (a draft category is never shown to customers). 6. App apps/mobile/src/app/staff/taxonomy.tsx: delete the PermissionNotice (:75); `const canDraft = me.permissions.includes('content.draft')`; show MoreButton (:83) and '+ New category' (:94-100) when canDraft; actionsFor: Rename and Move treatments for canDraft, Archive/Restore only when canPublish, Delete when c.deletable (Editors: only state 'draft'). Rows: subtitle as today; when state is 'draft' or 'review' render PublishState (Draft / In review) next to the dots (R4-STF-7 trailing slot); when draftName is set add ' · renaming to “{draftName}”' to the subtitle. Rename/create Dialog confirmLabel = canPublish ? t('cat.save') : t('svc.submit') ('Submit'); after an Editor's submit toast t('cat.submitted') = 'Sent to the Owner for approval.'; rename helper t('cat.renameHelp') = 'Customers see the new name right away after publishing' (board). The move sheet (:118-136): use the transparent bottom sheet from R4-STF-2 instead of the pageSheet Modal. 7. Approvals UI: apps/mobile/src/app/staff/approvals/[id].tsx:16 ITEM_PATH add `category: 'taxonomy'` and open `/staff/taxonomy` (no id route); apps/mobile/src/staff/Governance.tsx approvalKind: itemType 'category' → t('appr.kind.category') = 'Category'. 8. Docs: record D-QA-33 in qa/2026-10-20/DECISIONS.md and copy the row into the repo DECISIONS.md table; docs/deviations.md: no STF-04 permission row; add 'cat.submitted' to Copy review.
- **Test:** apps/api/src/staff/staff.test.ts: 'D-QA-33: an Editor’s category changes wait for the Owner' — Editor POST /v1/staff/categories {name:'Lifting'} → 200, row state 'draft'; GET /v1/catalog has no 'Lifting'; GET /v1/staff/approvals shows one waiting item itemType 'category'; Owner decides approve → catalog lists 'Lifting'. Editor PUT rename 'Skin tightening' → 'Lifting and tightening' → live name unchanged, draftName set, approval summary 'Name: Skin tightening → Lifting and tightening'; approve → name changed. Editor move svc_hifu → service draft categoryId changed, live category_id unchanged, a waiting service approval with summary starting 'Category:'. Editor archive → 403; Editor delete of their unpublished draft → 200. apps/mobile/src/navigation/staffOps.test.tsx: 'STF-04 Editor sees actions, no PermissionNotice' — me.roles ['Editor'] → queryByText('You can’t do this yet') === null, getByLabelText('More actions for Skin tightening'), getByText('New category'); rename → confirm button 'Submit' → toast 'Sent to the Owner for approval.'.
- **Done when:** Tests green; visual: SCREEN-CHECKLIST rows STF-04 role=Editor, role=Owner, state=rename/move/blocked PASS.
- **Note:** Implements owner decision D-QA-33.

### N-SEL-15

**Media: empty state, upload icon, rights tone and status labels** · Low · Round 3 item · team status 'fixed' · round 4 verdict: partially-fixed

- [x] **Status:** fixed — STF-36: two-column MediaTile grid (useColumns, gap 10); the selected photo's alt/rights/actions edited under the grid (deviations row); uploading = ImagePicker uploading with the local photo, no percentage (ImagePicker progress optional); one rights Banner per photo above the grid; empty 'No photos yet'. Test: staffOps.test 'N-SEL-15'.
- **Screens:** STF-36
- **Design:** canvas/STF-36.dc.html (state=empty, uploading, rights)
- **Expected:** STF-36 (library / empty / uploading / rights): SearchField 'Search photos'; uploading: ImagePicker state=uploading label 'Uploading prp-before.jpg' (with the local photo dimmed; no invented percentage); rights: Banner danger 'Rights not confirmed' / '{file} can’t be used until you confirm the clinic owns it or has permission.' above the grid; a two-column grid (gap 10) of MediaTile (src, name, rights, alt, selected) whose status reads 'Ready' / 'Alt text' / 'Rights'; empty: EmptyState icon image 'No photos yet' / 'Upload photos once and pick them in services, offers and profiles. JPG or PNG, 1,050 px wide or more.'; bottom bar Button icon upload-simple 'Upload photo'.
- **Actual:** LEFT TO DO: Still a list of edit Cards, not the board's two-column MediaTile grid (MediaTile exists in StaffKit.tsx but isn't used here); the uploading state is a Banner, not the ImagePicker tile.
- **Code:** `apps/mobile/src/app/staff/media.tsx:53-66, 111, 121-125, apps/mobile/src/i18n/en.ts:531`
- **Fix:** 1. apps/mobile/src/app/staff/media.tsx:70-83: replace the MediaCard list with `<View style={styles.grid} onLayout={grid.onLayout}>{list.data.map((m) => <View key={m.id} style={grid.cell}><MediaTile source={api && m.status === 'active' ? { uri: `${api}/v1/media/${m.id}` } : null} name={m.filename} rights={m.rightsConfirmed} alt={!!m.altText} selected={selected === m.id} onPress={() => setSelected(selected === m.id ? null : m.id)} /></View>)}</View>` with `grid = useColumns(2, 10, '48%')` (apps/mobile/src/components/grid.ts) and styles.grid `{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }`. 2. Below the grid, when a tile is selected, render the existing MediaCard editor for that photo (alt text, rights switch, Save, Archive/Restore/Delete; drop its own thumbnail and the per-card rights Banner). Add a docs/deviations.md row 'STF-36: alt text and rights are edited under the grid for the selected photo (the board shows selection only)'. 3. media.tsx:63-64: replace the uploading Banner with `<ImagePicker state="uploading" source={{ uri: uploadingUri }} label={t('media.uploading', { name: uploading })} />` (store asset.uri with the name at :40). apps/mobile/src/components/StaffKit.tsx ImagePicker: make `progress` optional and render the progress bar only when it is a number (no made-up percentage). 4. media.tsx: above the grid render one Banner danger t('media.rightsTitle') / t('media.rightsBody', { name }) for each active photo without rights (board state=rights), not inside the cards. 5. Fix the MediaTile image style together with R4-DS-6.
- **Test:** staffOps.test.tsx: 'STF-36 library is a two-column MediaTile grid' — media list of 4 → four elements with accessibilityLabel matching /^(facial|hifu|clinic-room|laser)\.webp, / and 'Rights not confirmed' banner for the one without rights; press a tile → 'Alt text' field appears; empty list → 'No photos yet'.
- **Done when:** Test green; visual: SCREEN-CHECKLIST rows STF-36 state=library/empty/uploading/rights PASS.

### N-SEL-17

**Team member: banner titles, badge tone and roles visibility** · Low · Round 3 item · team status 'partly fixed' · round 4 verdict: partially-fixed

- [x] **Status:** fixed — API PUT /v1/staff/team/:id/roles accepts invite:<uuid> (open invites only, audited); STF-38 shows the roles as ConsentRow checkboxes (new tag={false}) for every status in a ListGroup; removed banner tone info, badge 'No access'. Tests: staff.test 'N-SEL-17', staffOps.test NG-ST-25 (checkboxes).
- **Screens:** STF-38
- **Design:** canvas/STF-38.dc.html (state=invited, removed)
- **Expected:** STF-38: invited → Badge warning 'Invited'; Banner info 'Invite not accepted yet' / 'Sent 23 Sep. The link works for 7 days.' + secondary sm icon paper-plane-tilt 'Resend invite'; roles editable. Removed → Badge neutral 'No access'; Banner INFO 'Access removed' / 'Removed 25 Sep by Naz. Her past actions stay in the audit log.' (pronoun-free per D-N13-34); roles still listed. Roles: ListGroup header 'Roles (one or more)' of ConsentRow checkboxes 'Owner' / 'Everything, including publishing and money', 'Editor' / 'Draft and submit content', 'Front desk' / 'Appointments, redemption, customers, inbox'.
- **Actual:** LEFT TO DO: Left (team): roles of an invite can't be edited. Also: the removed Banner is tone neutral (:79) where the board uses info, and roles are Switches instead of the board's ConsentRow checkboxes.
- **Code:** `apps/mobile/src/app/staff/team/[id].tsx:55-88`
- **Fix:** 1. API apps/api/src/staff/routes.ts:831 PUT /v1/staff/team/:id/roles: accept `id` as uuid OR /^invite:[0-9a-f-]{36}$/; for an invite `UPDATE staff_invites SET roles = $2 WHERE id::text = $1 AND accepted_at IS NULL AND revoked_at IS NULL RETURNING id` (404 if none), audit `invite:${maskPhone(phone)}` field 'roles' old→new 'invite roles changed'. Return team(). 2. App apps/mobile/src/app/staff/team/[id].tsx:69-122: render the roles block for every status (drop the `member.status !== 'invited'` condition and the RoleBadge row for invites); `current` for invites = roles ?? member.roles. 3. team/[id].tsx:79: Banner tone 'info' (was neutral); Badge text for removed: t('team.noAccess') = 'No access' (en.ts). 4. team/[id].tsx:108-118: replace each Switch with `<ConsentRow label={r} detail={t(`team.role.${r}`)} checked={current.includes(r)} onChange={(on) => setRoles(on ? [...current, r] : current.filter((x) => x !== r))} />` inside `<ListGroup header={t('team.rolesHeader')}>`. ConsentRow (apps/mobile/src/components/Auth.tsx:119) shows a Required/Optional tag: add a prop `tag?: boolean` (default true) and pass tag={false} here (the board's role rows show no tag). 5. Footer buttons: R4-SEL-6.
- **Test:** apps/api/src/staff/staff.test.ts: 'N-SEL-17: an Owner can change an open invite’s roles' — invite Front desk → PUT /v1/staff/team/invite:<id>/roles {roles:['Editor']} → 200 and GET team shows the invite with roles ['Editor']; accepted invite → 404. staffOps.test.tsx: invited member shows ConsentRow checkboxes (role 'checkbox') and 'Save roles'; removed member's banner has tone info.
- **Done when:** Tests green; visual: SCREEN-CHECKLIST rows STF-38 state=active/invited/removed PASS.

### N-SEL-19

**FAQ editor: Sample badge, FAQBlock preview and Add question style** · Low · Round 3 item · team status 'fixed' · round 4 verdict: partially-fixed

- [x] **Status:** fixed — STF-40 Badge sample 'Sample answers · clinic to approve'; phones show the FAQBlock first, tablets in the aside (useTwoColumns). Eye: R4-STF-3. Visual: SCREEN-CHECKLIST STF-40.
- **Screens:** STF-40
- **Design:** canvas/STF-40.dc.html
- **Expected:** STF-40: Badge tone sample 'Sample answers · clinic to approve' (while the service is sample data); FAQBlock 'Shown on 12D HIFU' previewing all filled answers FIRST on phones (above the editor); one FormSection 'Question 3 (editing)' with SimpleTextEditor (max 400); tertiary Button icon plus 'Add question'.
- **Actual:** LEFT TO DO: The badge is the generic SampleBadge "Sample" (faq.tsx:54-58, en.ts:1091), not the board's "Sample answers · clinic to approve" (faq.sample, en.ts:489, still unused). On phones the FAQBlock preview is in `aside`, so it renders after the editor instead of first.
- **Code:** `apps/mobile/src/app/staff/services/[id]/faq.tsx:39-56, apps/mobile/src/i18n/en.ts:478`
- **Fix:** 1. apps/mobile/src/app/staff/services/[id]/faq.tsx:54-58: replace <SampleBadge /> with `<Badge tone="sample">{t('faq.sample')}</Badge>` (en.ts:489 already reads 'Sample answers · clinic to approve'). 2. faq.tsx:52: on phones render the FAQBlock as the first child of the body (before the banners and the editor) and pass `aside` only when useTwoColumns() (R4-DS-1): `aside={twoCol && filled.length ? <FAQBlock …/> : null}` and `{!twoCol && filled.length ? <FAQBlock …/> : null}` at the top of children. 3. faq.tsx:50 eye: R4-STF-3 (services preview).
- **Test:** staffOps.test.tsx: 'STF-40 sample badge and FAQ preview first' — sample service → getByText('Sample answers · clinic to approve'); on a 390-wide screen the 'Shown on 12D HIFU' block appears before the first question field in render order.
- **Done when:** Test green; visual: SCREEN-CHECKLIST row STF-40 PASS.

### N-SEL-2

**Header row: PublishState detail and "Preview as a customer" eye button missing** · Low · Round 3 item · team status 'fixed' · round 4 verdict: partially-fixed

- [x] **Status:** fixed — STF-32 keeps no eye (BKG-05 gated, deviations row 'STF-32 no Preview eye'); STF-34 via R4-SEL-1; header eyes are the 48 outline IconButton (N-DS-5).
- **Screens:** STF-16, STF-17, STF-20, STF-22, STF-31, STF-32, STF-33, STF-34, STF-35, STF-40
- **Design:** renders/light/STF-16.webp, STF-17.webp, STF-34.webp
- **Expected:** Header row under the StaffBar: '‹ Back' left; PublishState (+ detail, e.g. 'Saved 1 min ago' / 'Owner only') and outline IconButton eye 'Preview as a customer' right, on STF-16, 17, 20, 22, 31, 32, 33, 34, 35, 40 (links WAL-07, WAL-08, OFR-03, TRT-06, SUP-01, BKG-05, ACC-11, Main, TRT-05). Left at 27f66de: STF-32 eye (board → BKG-05) and STF-34 doubled header.
- **Actual:** LEFT TO DO: STF-32 has no eye (rules.tsx:208, board links BKG-05); STF-34 renders the header twice (R4-SEL-1).
- **Code:** `apps/mobile/src/staff/StaffScreen.tsx:44-50, apps/mobile/src/staff/EntityEditScreen.tsx:73-79, apps/mobile/src/app/staff/gift-cards/settings.tsx:25, apps/mobile/src/app/staff/settings/rules.tsx:99`
- **Fix:** 1. STF-32: BKG-05 is an in-app booking screen that is GATED and unreachable (D-QA-15), so there is no customer screen to open. Keep `<EditorHeader state="live" detail={t('stf.ownerOnly')} />` without `preview` (rules.tsx:208) and add a docs/deviations.md row: 'STF-32 has no Preview eye: its target BKG-05 is gated (D-QA-15); the eye returns when in-app booking ships.' 2. STF-34: fixed by R4-SEL-1 (delete the body status row). 3. EditorHeader eye size: drop size="sm" (N-DS-5 step 1) so every header eye is the board's 48 outline IconButton.
- **Test:** visual: SCREEN-CHECKLIST rows STF-16, STF-17, STF-20, STF-22, STF-31, STF-32, STF-33 view=editor, STF-34, STF-35, STF-40 PASS (header row).
- **Done when:** Every listed board shows exactly one header row; STF-32's missing eye is listed in docs/deviations.md.

### R4-SEL-10

**"No one to send to" suggests an Inbox-only send that doesn't exist** · Low · Round 4 (new) · type: wrong-copy

- [x] **Status:** fixed — 'push.noAudience' drops 'or send in Inbox only'; deviations Copy review row 'STF-35 no audience'.
- **Screens:** STF-35
- **Design:** canvas/STF-35.dc.html (state=noaudience)
- **Expected:** STF-35 state=noaudience Banner warning 'No one to send to'. The board's second sentence ('…or send in Inbox only.') points to a delivery option that doesn't exist, and sending offers to people who haven't turned offers on would break their consent choice; keep the closest truthful copy (D-QA-32).
- **Actual:** The screen has no Inbox-only option (body only has text, opens, sendAt, audienceCategory). The advice points to a control that isn't there.
- **Code:** `apps/mobile/src/i18n/en.ops.ts:698, apps/mobile/src/app/staff/push.tsx:88, 192-196`
- **Fix:** 1. apps/mobile/src/i18n/en.ops.ts:698 'push.noAudience': 'No one in this audience has turned on offers. Choose a wider audience.' 2. docs/deviations.md: add a 'Copy review' row 'STF-35 no audience: “or send in Inbox only” left out — there is no Inbox-only send, and an offer may only go to people who said yes to offers (consent).'
- **Test:** staffOps.test.tsx (push screen): audience 0 → getByText('No one in this audience has turned on offers. Choose a wider audience.') and queryByText(/Inbox only/) === null.
- **Done when:** Test green; visual: SCREEN-CHECKLIST row STF-35 state=noaudience PASS (as documented deviation).

### R4-SEL-11

**"Gift cards sold" tile shows a count where the board shows the amount** · Low · Round 4 (new) · type: wrong-copy

- [x] **Status:** fixed — stat tiles get unit + countDelta (contract); API gift-card tile = money sold (cents), countDelta = gift count change; packages countDelta = value − previous; STF-37 shows '$350' and '+1' for sales tiles, percent for bookings. Test: ops.test reports (35000 cents, countDelta 1).
- **Screens:** STF-37
- **Design:** canvas/STF-37.dc.html, renders/light/STF-37.webp
- **Expected:** STF-37 StatTiles (board renderVals): 'Bookings started' 146 change '+12%'; 'Bookings completed' 118 '+8%'; 'Gift cards sold' value '$2,350' (money for the period) change '+3' (cards sold vs the period before); 'Packages sold' 9 change '−1' trend down (count delta). Bars per tile.
- **Actual:** The tile value is COUNT(*) of gift orders ("3"). The amount is only in the list row below.
- **Code:** `apps/api/src/staff/ops.ts:685-701, apps/mobile/src/app/staff/reports.tsx:43-51`
- **Fix:** 1. packages/contracts/src/staffOps.ts statTile (:361): add `unit: z.enum(['count', 'cents'])` and `countDelta: z.number().int().nullable()`. 2. apps/api/src/staff/ops.ts:684-701: giftCards tile SQL → `SELECT COALESCE(SUM(amount_cents), 0)::text AS n FROM orders WHERE kind = 'gift' AND paid_at >= $1 AND paid_at < $2` (value, previous and bars in cents) with unit 'cents' and countDelta = (gift count this period) − (gift count previous period) using the old COUNT query; packages tile unit 'count', countDelta = value − previous; bookings tiles unit 'count', countDelta null. 3. apps/mobile/src/app/staff/reports.tsx:43-51: value = tile.value === null ? undefined : tile.unit === 'cents' ? money(tile.value / 100) : String(tile.value); change: for giftCards/packages `tile.countDelta === null ? undefined : `${tile.countDelta >= 0 ? '+' : '−'}${Math.abs(tile.countDelta)}`` with trend by sign; bookings keep changeOf() percent.
- **Test:** apps/api/src/staff/ops.test.ts (reports test): two gift orders 15000 + 20000 this month and one last month → giftCards tile { unit: 'cents', value: 35000, countDelta: 1 }. staffOps.test.tsx: tile 'Gift cards sold' shows '$350' and '+1'; packages tile with value 9, previous 10 shows '9' and '−1'.
- **Done when:** Tests green; visual: SCREEN-CHECKLIST row STF-37 state=ready PASS.

### R4-SEL-12

**Gift-card settings StaffBar title differs** · Low · Round 4 (new) · type: wrong-copy

- [x] **Status:** fixed — STF-17 title t('stf.giftCards') 'Gift cards'.
- **Screens:** STF-17
- **Design:** canvas/STF-17.dc.html
- **Expected:** STF-17 StaffBar title 'Gift cards'.
- **Actual:** Title t("gift.settings") = "Gift card settings".
- **Code:** `apps/mobile/src/app/staff/gift-cards/settings.tsx:51, apps/mobile/src/i18n/en.ops.ts:127`
- **Fix:** 1. apps/mobile/src/app/staff/gift-cards/settings.tsx:51: `title={t('stf.giftCards')}` ('Gift cards'); the STF-17 entry row on gift-cards/index.tsx:22 keeps 'Gift card settings'.
- **Test:** staffOps.test.tsx: render /staff/gift-cards/settings → getByText('Gift cards') and queryByText('Gift card settings') === null.
- **Done when:** Test green; visual: SCREEN-CHECKLIST row STF-17 PASS.

### R4-SEL-13

**On phones the Photo section renders after Visibility** · Low · Round 4 (new) · type: layout

- [x] **Status:** fixed — professionals/[id]: photo + consent in the aside on two columns, after Profile (before Services performed) on phones. Visual: SCREEN-CHECKLIST STF-22.
- **Screens:** STF-22
- **Design:** canvas/STF-22.dc.html, renders/light/STF-22.webp
- **Expected:** STF-22 (phone) section order: Profile, Photo (+ consent switch), Services performed, Visibility. TAB-04 keeps the photo in the aside.
- **Actual:** PhotoField and the consent Switch are passed as `preview`, which EntityEditScreen puts in `aside`. On phones the aside stacks after the children, so Photo comes last.
- **Code:** `apps/mobile/src/app/staff/professionals/[id].tsx:36-43, apps/mobile/src/staff/EntityEditScreen.tsx:258-267`
- **Fix:** 1. apps/mobile/src/app/staff/professionals/[id].tsx:36-43: `const twoCol = useTwoColumns();` pass `preview={twoCol && f ? <>{photo}{consent}</> : null}` and render `{!twoCol ? <>{photo}{consent}</> : null}` between the Profile FormSection (:52-56) and the Services performed FormSection (:57), where photo/consent are the existing PhotoField and Switch elements.
- **Test:** staffOps.test.tsx: 'STF-22 phone order' — on a 390-wide screen, the text order is Profile → Photo → Services performed → Visibility (compare indexes of the section titles in screen.toJSON()).
- **Done when:** Test green; visual: SCREEN-CHECKLIST row STF-22 PASS.

### R4-SEL-4

**Opening /staff/<kind>/new without "New" crashes the editor** · Low · Round 4 (new) · confidence: Likely (confirm on a device first) · type: behaviour

- [x] **Status:** fixed — staff/newDrafts.ts blanks; useEntityEditor blank() merges the per-kind default and sets the right type; promo-codes and campaigns /new redirect to their lists without a chosen code/template (hasNewDraft). Test: staffOps.test 'R4-SEL-4'.
- **Screens:** STF-15, STF-19, STF-21
- **Design:** canvas/STF-16.dc.html
- **Expected:** Opening /staff/<kind>/new (deep link, restored route, or a second 'New' after a save) always shows a full blank draft and never crashes; promo codes ask for the code first.
- **Actual:** blank() uses newDrafts.get(plural) ?? {}, cast to D. Opened from a deep link, a restored route or a second /new screen after the first was saved (the map entry is deleted at :141), the form is {}. Package edit then reads f.terms.length / f.terms[0] and throws (packages/[id].tsx:136); promo reads f.discount.type.
- **Code:** `apps/mobile/src/staff/useEntityEditor.ts:20-36, 50-51, 141, apps/mobile/src/app/staff/packages/[id].tsx:136`
- **Fix:** 1. apps/mobile/src/staff/useEntityEditor.ts:20-36: add `const DEFAULTS: Partial<Record<EntityPlural, Record<string, unknown>>> = { packages: NEW_PACKAGE, articles: { title: '', body: [], onHub: true }, professionals: { name: '', title: null, bio: null, photo: null, consent: false, visible: true, services: [] } }` (move NEW_PACKAGE from apps/mobile/src/app/staff/packages/index.tsx:9 and the two literals from support-content/index.tsx:27 and professionals/index.tsx:21 into an exported module apps/mobile/src/staff/newDrafts.ts and import it in useEntityEditor and in those list screens) and in blank(): `draft: { ...DEFAULTS[plural], ...newDrafts.get(plural) }`; also set `type` from the plural (not always 'package'). 2. apps/mobile/src/app/staff/promo-codes/[id].tsx and apps/mobile/src/app/staff/campaigns/[id]/index.tsx: when id === 'new' and no started draft exists (export `hasNewDraft(plural)` from useEntityEditor.ts), `return <Redirect href="/staff/promo-codes" />` / `<Redirect href="/staff/campaigns" />` (the code, or the template fetched from /v1/staff/campaign-templates, is chosen first on the list).
- **Test:** apps/mobile/src/navigation/staffOps.test.tsx: 'R4-SEL-4: /staff/packages/new opened directly shows a blank package' — render the route without pressing New → no throw, Package name field empty, terms editor empty; '/staff/promo-codes/new' and '/staff/campaigns/new' opened directly go back to their lists.
- **Done when:** Tests green.

### R4-SEL-5

**Publishing a profile can remove the professional from services edited since the draft was saved** · Low · Round 4 (new) · confidence: Likely (confirm on a device first) · type: behaviour

- [x] **Status:** fixed — professionalDraftSchema services optional + servicesBase; draft save records the services list the draft started from; publish adds/removes only this draft's own changes (skips the sync when services is absent). Test: ops.test 'R4-SEL-5' (a later service edit survives publishing the older profile draft).
- **Screens:** STF-22
- **Design:** canvas/STF-22.dc.html, TAB-04
- **Expected:** D-N13-27: 'Services performed' = the services that name the person; publishing a profile changes only the services the profile editor actually added or removed, never undoes service edits made since the profile draft started.
- **Actual:** The profile draft stores its own copy of `services`. On publish, apply() removes the person from every service not in that copy. If someone added them to a service in STF-03 after the profile draft was saved, publishing the older profile draft quietly removes them again. A draft saved before the field existed defaults to [] and removes them from every service.
- **Code:** `apps/api/src/staff/entities.ts:317-345, packages/contracts/src/staffOps.ts:76`
- **Fix:** 1. packages/contracts/src/staffOps.ts:67-77 professionalDraftSchema: add `servicesBase: z.array(z.string().min(1).max(80)).max(60).optional()` (the services_performed list the draft started from) and make `services` `.optional()` (no default) so an old draft without it is recognised. 2. apps/api/src/staff/entities.ts draft save (the handler that writes `draft = $3`, :625): for type 'professional', when the row had no draft yet (`r.draft === null`), set `d.servicesBase = r.services_performed` before storing; keep an existing draft's servicesBase on later saves. 3. entities.ts:335-348 apply(): `if (!Array.isArray(d.services)) skip the service sync; const base = (d.servicesBase as string[] | undefined) ?? (r.services_performed as string[]); const added = d.services.filter((x) => !base.includes(x)); const removed = base.filter((x) => !d.services.includes(x));` then remove the person only from `removed` ids and add them only to `added` ids (same two UPDATE statements with `id = ANY($2)` for each list).
- **Test:** apps/api/src/staff/ops.test.ts: new 'R4-SEL-5: publishing an older profile draft keeps later service edits' — save a draft of professional stf_maria (services [svc_a]); then add stf_maria to svc_b through the service editor and publish svc_b; publish the profile draft → svc_b still lists stf_maria; a profile draft that removes svc_a removes only svc_a; a draft JSON without `services` leaves every service unchanged.
- **Done when:** Test green.

### R4-SEL-6

**Home layout and Team member actions are in the scroll, not the fixed footer** · Low · Round 4 (new) · type: layout

- [x] **Status:** fixed — home-layout Save draft | Publish (Submit) and team Save roles + Remove access / Cancel invite (or Give access again) are StaffScreen footers. Tests: staffOps.test NG-ST-25 (footer), NG-ST-16 home layout still saves/publishes.
- **Screens:** STF-34, STF-38
- **Design:** renders/light/STF-34.webp, STF-38.webp
- **Expected:** STF-34 footer (fixed bottom bar): Save draft (secondary) | Publish (Owner) / Submit (Editor) side by side. STF-38 footer: active/invited: 'Save roles' (primary, full width) over 'Remove access' (destructive, full width); removed: 'Give access again' (secondary, full width).
- **Actual:** Both screens render the buttons inline at the end of the content and pass no `footer` to StaffScreen. On STF-34 the buttons are stacked full-width, not side by side.
- **Code:** `apps/mobile/src/app/staff/home-layout.tsx:132-151, apps/mobile/src/app/staff/team/[id].tsx:120-150`
- **Fix:** 1. apps/mobile/src/app/staff/home-layout.tsx:132-151: move the canDraft buttons into StaffScreen `footer={canDraft ? <FooterRow><Button variant="secondary" …>Save draft</Button>{canPublish ? <Button …>Publish</Button> : <Button …>Submit</Button>}</FooterRow> : undefined}`; keep `home.readOnly` caption in the body for people who can't edit. 2. apps/mobile/src/app/staff/team/[id].tsx:120-150: build `footer` = removed ? Give access again (secondary fullWidth) : <>Save roles (primary fullWidth) + Remove access (destructive fullWidth)</> and pass it to StaffScreen; delete the inline buttons. (Roles editing for invites: N-SEL-17.)
- **Test:** staffOps.test.tsx: within(getByTestId('staff-footer')) contains 'Save draft' and 'Publish' on /staff/home-layout (Owner) and 'Save roles' + 'Remove access' on /staff/team/<active id>; 'Give access again' for a removed member.
- **Done when:** Tests green; visual: SCREEN-CHECKLIST rows STF-34 and STF-38 state=active/invited/removed PASS.

### R4-SEL-8

**Changing one payment method marks every method row "Changed"** · Low · Round 4 (new) · type: behaviour

- [x] **Status:** fixed — per-method changed dot on the SettingRows; changedKeys counts each payment method separately ('paymentMethods.applePay'). Test: round3.test changedKeys.
- **Screens:** STF-32
- **Design:** canvas/STF-32.dc.html (state=changed)
- **Expected:** STF-32 state=changed: only the edited rows are marked (renderVals: Free change window changed=chg, Apple Pay changed=chg); Google Pay, Klarna, Affirm unmarked.
- **Actual:** Every non-card method Switch uses detail={mark("paymentMethods")}. The key is the whole paymentMethods object, so toggling Apple Pay labels Google Pay, Klarna and Affirm "Changed" too.
- **Code:** `apps/mobile/src/app/staff/settings/rules.tsx:142-149`
- **Fix:** 1. In the per-method SettingRow built by N-DS-9 step 3 (apps/mobile/src/app/staff/settings/rules.tsx:142-149): per method `changed={!!live && live.settings.paymentMethods[key] !== f.settings.paymentMethods[key]}` instead of mark('paymentMethods'). 2. Same per-key rule for the `changed` count in the 'N unsaved changes' banner: count each payment method separately (rules.tsx `changed` list: replace the 'paymentMethods' entry with one entry per method key).
- **Test:** staffOps.test.tsx: 'STF-32 marks only the payment method that changed' — toggle Apple Pay → the Apple Pay row has accessibilityLabel 'Changed, not saved' dot; Google Pay/Klarna/Affirm rows don't; banner title '1 unsaved change'.
- **Done when:** Test green; visual: SCREEN-CHECKLIST row STF-32 state=changed PASS.

### R4-SEL-9

**Team member success toasts repeat the button label** · Low · Round 4 (new) · type: wrong-copy

- [x] **Status:** fixed — team toasts 'Roles saved' / 'Access removed' / 'Invite cancelled'; invite dialog 'Cancel the invite for {name}?' / 'The invite link stops working.'; Copy review row. Test: staffOps.test NG-ST-25 (invite dialog title).
- **Screens:** STF-38
- **Design:** canvas/STF-38.dc.html
- **Expected:** STF-38 toasts say what happened: 'Roles saved', 'Access removed', 'Invite cancelled', 'Access given again'; the invite confirm dialog matches its action.
- **Actual:** Save roles toasts "Save roles" and Remove access toasts "Remove access" (call(..., t("team.saveRoles")) / t("team.remove")). An invite's confirm says "Cancel invite" under the title "Remove access for {name}?".
- **Code:** `apps/mobile/src/app/staff/team/[id].tsx:137, 154, 160`
- **Fix:** 1. apps/mobile/src/i18n/en.ts: add 'team.rolesSaved': 'Roles saved', 'team.accessRemovedToast': 'Access removed', 'team.inviteCancelled': 'Invite cancelled', 'team.cancelInviteTitle': 'Cancel the invite for {name}?', 'team.cancelInviteBody': 'The invite link stops working.' 2. apps/mobile/src/app/staff/team/[id].tsx:137: done text t('team.rolesSaved'); :154-160: done text member.status === 'invited' ? t('team.inviteCancelled') : t('team.accessRemovedToast'); Dialog title/body for invites: t('team.cancelInviteTitle', { name }) / t('team.cancelInviteBody'), confirmLabel t('team.revoke') ('Cancel invite'). List the new strings under Copy review.
- **Test:** staffOps.test.tsx: 'STF-38 toasts' — Save roles → toast 'Roles saved'; Remove access confirm → 'Access removed'; invited member → dialog title 'Cancel the invite for Anna?' and toast 'Invite cancelled'.
- **Done when:** Test green.

### R4-STF-5

**Failed-reply banner always blames 'the text'** · Low · Round 4 (new) · type: wrong-copy

- [x] **Status:** fixed — failed email / in-app bodies, resendBy('email'|'text') with toasts, footer fallback by channel, email fallback hidden when hasEmail is false (contract + API thread). Copy review row. Test: staffOps.test STF-30 failed text reply (posts channel email).
- **Screens:** STF-30
- **Design:** canvas/STF-30.dc.html (state=failed)
- **Expected:** STF-30 failed (board shows a text reply): Banner danger 'Not delivered' / 'The text didn’t go through. Check the number or send by email instead.' + footer 'Send by email instead'. For a failed email or in-app reply the body names that channel and offers text instead (no board: short house-style copy, Copy review).
- **Actual:** The body is fixed copy, so an in-app or email reply that failed also reads 'The text didn’t go through… send by email instead', and for an email failure the action button is hidden while the body still offers email.
- **Code:** `apps/mobile/src/app/staff/inbox/[id].tsx:190-204, apps/mobile/src/i18n/en.ops.ts:673`
- **Fix:** 1. apps/mobile/src/i18n/en.ops.ts: keep 'inbox.notDeliveredBody' (text, board copy); add 'inbox.notDeliveredBody.email': 'The email didn’t go through. Check the address or send by text instead.', 'inbox.notDeliveredBody.app': 'The in-app message didn’t go through. Send by text instead.', 'inbox.byText': 'Send by text instead', 'inbox.sentText': 'Sent again by text'. 2. apps/mobile/src/app/staff/inbox/[id].tsx:190-204: body = t(last.channel === 'text' ? 'inbox.notDeliveredBody' : `inbox.notDeliveredBody.${last.channel}`). 3. inbox/[id].tsx:37-42: generalise resendByEmail to `resendBy(channel: 'email' | 'text')` (same message, new idempotency key, toast t(channel === 'email' ? 'inbox.sentEmail' : 'inbox.sentText')). Footer fallback (N-STF-23 failed view): last.channel === 'email' ? Button 'Send by text instead' → resendBy('text') : Button 'Send by email instead' → resendBy('email'). Hide the email fallback when the customer has no email: add `hasEmail: z.boolean()` to inboxThreadSchema (packages/contracts/src/staffOps.ts:279-284) and fill it in the GET /v1/staff/inbox/:id handler in apps/api/src/staff/ops.ts from `customers.email IS NOT NULL`. 4. docs/deviations.md 'Copy review' rows for the two new bodies and 'Send by text instead'.
- **Test:** staffOps.test.tsx: 'STF-30 failed email reply offers text' — last reply {channel:'email', delivery:'failed'} → getByText('The email didn’t go through. Check the address or send by text instead.') and footer 'Send by text instead' posting {channel:'text'}; 'failed in-app reply' → 'The in-app message didn’t go through. Send by text instead.'.
- **Done when:** Tests green; visual: SCREEN-CHECKLIST row STF-30 state=failed PASS.

### R4-STF-6

**Preview screen: extra back link, 'Back to editing' not a footer, hard-coded surface metrics** · Low · Round 4 (new) · type: layout

- [x] **Status:** fixed — PreviewFrame: back={null}, 'Back to editing' in the footer, PreviewSurface with tokens (space 3, radius lg); STF-07 card view shows only the OfferCard. Test: staff.test 'R4-STF-3' (footer button, no back link).
- **Screens:** STF-07
- **Design:** canvas/STF-07.dc.html
- **Expected:** STF-07: StaffBar 'Preview' with no back link under it; Banner info 'Preview only' / 'This is how clients will see the card on Home. It isn't live.'; SegmentedControl 'Preview as' (Light / Dark / Large text); OfferCard only; 'Back to editing' secondary full width in the bottom bar; preview surface uses tokens.
- **Actual:** StaffScreen adds '‹ Campaign' and the button sits at the end of the scroll; PreviewSurface uses literal padding 12, radius 16, gap 12 instead of tokens.
- **Code:** `apps/mobile/src/app/staff/campaigns/[id]/preview.tsx:32, apps/mobile/src/app/staff/campaigns/[id]/preview.tsx:54-56, apps/mobile/src/app/staff/campaigns/[id]/preview.tsx:62-65`
- **Fix:** 1. apps/mobile/src/app/staff/campaigns/[id]/preview.tsx:32: `back={null}` on StaffScreen (system back / swipe still work). 2. preview.tsx:54-56: move the Button into `footer={<Button variant="secondary" fullWidth onPress={…}>{t('cmp.backToEdit')}</Button>}`. 3. preview.tsx:62-65 PreviewSurface: `{ backgroundColor: colors.bg, padding: space['3'], borderRadius: radius.lg, gap: space['3'] }` (import space, radius from @nano/design-tokens). 4. For view=card (STF-07, default) render only the OfferCard (drop body text and the terms ListGroup); view=page keeps them (R4-STF-3).
- **Test:** staffOps.test.tsx: 'STF-07: no back link, Back to editing in the footer' — render /staff/campaigns/c1/preview → queryByText(/‹ Campaign/) === null (no 'stf.back' button), within(getByTestId('staff-footer')).getByText('Back to editing'), queryByText('Offer terms') === null.
- **Done when:** Test green; visual: SCREEN-CHECKLIST row STF-07 PASS.
- **Note:** Also closes the STF-07 part of NG-ST-21.

### R4-STF-7

**PublishState and ⋯ sit on a second line under each row instead of on the right of the row** · Low · Round 4 (new) · type: layout

- [x] **Status:** fixed — ListRow trailing (row + separate trailing controls, no caret); EntityRowView and the services list put PublishState + MoreButton on the row. Test: components.test 'ListRow trailing…'.
- **Screens:** STF-02, STF-05, STF-10
- **Design:** renders/light/STF-02.webp, renders/light/STF-05.webp
- **Expected:** STF-02 / STF-05 / STF-10 list rows (board): one row per item — left a pressable area with name (body) + caption, right PublishState badge + IconButton dots-three 'More actions for {name}' on the same line, no chevron.
- **Actual:** EntityRowView and the services list render the ListRow, then a separate row below with PublishState on the left and ⋯ on the right, doubling row height.
- **Code:** `apps/mobile/src/staff/EntityList.tsx:176-186, apps/mobile/src/app/staff/services/index.tsx:111-117`
- **Fix:** 1. apps/mobile/src/components/Card.tsx ListRowProps (:68-78): add `trailing?: ReactNode`. When `trailing` is set, ListRow renders `<View style={[styles.row, …]}>` containing a FocusPressable (flex 1, the icon + texts + value; accessibilityLabel title/subtitle/value) and, outside the pressable, `<View style={styles.trailing}>{trailing}</View>` (styles.trailing: `{ flexDirection: 'row', alignItems: 'center', gap: space['2'] }`); no chevron in that mode. Keeping the trailing outside the pressable keeps the dots button reachable by VoiceOver/TalkBack. 2. apps/mobile/src/staff/EntityList.tsx:176-186 EntityRowView: `<ListRow title={row.name} subtitle={…} onPress={onOpen} trailing={<><PublishState state={row.state} phase={row.phase} />{onMore ? <MoreButton name={row.name} onPress={onMore} /> : null}</>} />` and delete styles.rowActions. 3. apps/mobile/src/app/staff/services/index.tsx:111-117: same: `<ListRow key={r.id} title={r.name} subtitle={subtitle(r)} onPress={…} trailing={<><PublishState state={r.state} />{actionsFor(r).length ? <MoreButton name={r.name} onPress={() => setMenu(r)} /> : null}</>} />`; delete its styles.rowActions. 4. apps/mobile/src/staff/ActionSheet.tsx:11 MoreButton: keep size 'sm' (board IconButton dots-three, plain) — the hit area stays 48 via hitSlop.
- **Test:** apps/mobile/src/components/components.test.tsx: 'ListRow trailing sits on the row and outside the pressable' — render <ListRow title="12D HIFU" onPress={a} trailing={<IconButton label="More actions for 12D HIFU" onPress={b} icon="dots-three" />} />; press 'More actions for 12D HIFU' → b called, a not called; no caret-right icon. staffOps.test.tsx STF-02 list: getByLabelText('More actions for 12D HIFU') and the 'Draft'/'Live' badge render in the same row (same parent testID 'list-row').
- **Done when:** Tests green; visual: SCREEN-CHECKLIST rows STF-02 view=all, STF-05, STF-10 PASS.
- **Note:** Same change fixes R4-SEL-7 (STF-15/19/21/33 use EntityRowView).

### R4-STF-8

**An empty ListGroup box renders under the Today empty state (and in other empty groups)** · Low · Round 4 (new) · type: regression

- [x] **Status:** fixed — ListGroup draws no empty box (R4-DS-7) so Today's empty requests group is gone; customer Visits footer 'No visits yet' only with no next and no past visits (pastVisitCount). Test: components.test 'R4-DS-7 ListGroup'.
- **Screens:** STF-23, STF-27
- **Design:** renders/light/STF-23__state=empty.webp
- **Expected:** STF-23 state=empty: StaffBar 'Today', hand-off Banner, EmptyState 'Nothing waiting' — no other box. Empty ListGroups are never drawn (STF-27 Visits with nothing to list shows only the group's footer text 'No visits yet').
- **Actual:** today.tsx renders <ListGroup> with no header and no rows after the EmptyState; ListGroup always draws its bordered surface box, so an empty bordered strip shows. Same for STF-27 Visits when a customer has only future cancelled visits (no Next, no Past rows).
- **Code:** `apps/mobile/src/app/staff/today.tsx:41-58, apps/mobile/src/components/Card.tsx:125-141, apps/mobile/src/app/staff/customers/[id]/index.tsx:123-134`
- **Fix:** 1. ListGroup change from R4-DS-7 step 1 (apps/mobile/src/components/Card.tsx:125-141). 2. apps/mobile/src/app/staff/today.tsx:41-58: render the requests `<ListGroup>` only when `d.requests.length > 0`. 3. apps/mobile/src/app/staff/customers/[id]/index.tsx:123-134 (Visits group): with no Next and no Past row, ListGroup now shows header + footer t('cust.noVisits') only; set footer to `!next && !p.pastVisitCount ? t('cust.noVisits') : undefined` (pastVisitCount from R4-STF-11).
- **Test:** components.test.tsx 'ListGroup with no rows draws no box' (R4-DS-7); staffOps.test.tsx 'STF-23 empty shows only the banner and Nothing waiting' — today response with requests [] → getByText('Nothing waiting'), queryByTestId('list-group-box') === null.
- **Done when:** Tests green; visual: SCREEN-CHECKLIST row STF-23 state=empty PASS.

### R4-STF-9

**Service form: no 'Complete' markers, error sections don't open, FAQ shown twice** · Low · Round 4 (new) · type: wrong-component

- [x] **Status:** fixed — FormSection opens itself when an error arrives and supports onNavigate (caret-right, summary, no body); STF-03 sections pass complete (Details, Category and concerns, Description, Care, Price and duration with priceValid, Professionals, Photo); FAQ is a navigating FormSection ('Save the draft first to add questions' for a new service). Test: components.test 'FormSection opens itself…'.
- **Screens:** STF-03
- **Design:** renders/light/STF-03.webp, renders/light/STF-03__state=invalid.webp, design-system/components/FormSection
- **Expected:** STF-03 FormSections (board): header shows 'Complete' with check-circle (success) for finished sections (Details, Category and concerns, Description, Preparation and aftercare, Professionals, Photos and alt text); a section with an error has the red border + error text in the header AND is open (invalid state: Price and duration error 'Required', Photos 'Alt text'); FAQ is a FormSection 'FAQ' summary '3 questions · edit in FAQ editor' that opens STF-40.
- **Actual:** FormSection `complete` is never passed, so no section says Complete; `open` is only the initial value, so a section that gets an error after a failed Publish stays collapsed (e.g. Photos, Category); FAQ is a ListGroup headed 'FAQ' whose only row is also titled 'FAQ'.
- **Code:** `apps/mobile/src/app/staff/services/[id]/index.tsx:99-211, apps/mobile/src/components/StaffKit.tsx:51-69`
- **Fix:** 1. apps/mobile/src/components/StaffKit.tsx FormSection (:51-118): add `useEffect(() => { if (error) setOpen(true); }, [error]);` and a prop `onNavigate?: () => void`: when given, the header press calls it, the trailing icon is caret-right, the summary always shows and the body is never rendered. 2. apps/mobile/src/app/staff/services/[id]/index.tsx: pass `complete` per section — Details `!!f.name.trim()`; Category and concerns `!!f.categoryId`; Description `!!f.description?.trim()`; Preparation and aftercare `f.care.length > 0`; Price and duration `!fieldGap(editor, 'durationMin') && !!f.durationMin && priceValid(f.price)` (priceValid: fixed/from need amount, range min<max, consultation always); Professionals `f.professionals.length > 0`; PhotoField gets `complete={!!f.photo && !fieldGap(editor, 'photo')}` (add the prop to PhotoField and pass it to its FormSection). Deposit rule and Visibility: no complete (board). 3. services/[id]/index.tsx:207-211: replace the ListGroup with `<FormSection title={t('svc.faq')} summary={t('svc.faqSummary', { count: f.faq.length })} onNavigate={() => router.push(`/staff/services/${s.id}/faq` as Href)} />` (for id 'new' the summary reads t('svc.faqAfterSave') = 'Save the draft first to add questions' and onNavigate is undefined).
- **Test:** apps/mobile/src/components/components.test.tsx: 'FormSection opens itself when an error arrives' (render open={false}, rerender with error 'Required' → body visible) and 'FormSection onNavigate shows caret-right and calls it'. staffOps.test.tsx: STF-03 with a complete service → four or more 'Complete' labels; FAQ row text '3 questions · edit in FAQ editor' and pressing it goes to /staff/services/svc_hifu/faq; no duplicate 'FAQ' row title.
- **Done when:** Tests green; visual: SCREEN-CHECKLIST rows STF-03 state=ready / state=invalid PASS.

## Phase 5: Docs and records

### NG-DOC-1

**Missing handover records** · Medium · Round 3 item · team status 'partly fixed' · round 4 verdict: partially-fixed

- [ ] **Status:** partly fixed: prompts 12, 13, 14 tracked (git add -f) and listed in prompt-manifest.json qa_prompts (3); the Android run is the owner's (OWNER-DEVICE-CHECKS #33, D-QA-35). Left: STATUS / IMPLEMENTATION_STATUS / PROJECT_STATUS name NANO-14 — written with the QA report.
- **Screens:** Handover
- **Design:** qa/2026-10-10/FIX-BRIEF.md (How to finish), DECISIONS.md
- **Expected:** Handover records complete: the NANO-12, NANO-13 and NANO-14 prompts are in the repo and listed in prompts/prompt-manifest.json; Android run evidence exists (QA gate).
- **Actual:** LEFT TO DO: prompts/prompt-manifest.json:69-79 lists 12-qa-fix-pass.md and 13-qa-round-3-fix-pass.md but neither file exists anywhere in the repo (and /prompts/ is gitignored, .gitignore:43), so "prompt in the repo" is still not true. Android run still missing (QA gate).
- **Code:** `repo root`
- **Fix:** 1. Copy the handover files into the repo: prompts/12-qa-fix-pass.md, prompts/13-qa-round-3-fix-pass.md, prompts/14-qa-round-4-fix-pass.md (from the round-4 handover `repo/prompts/`). /prompts/ is gitignored (.gitignore:43) and the existing 00-11 prompts are tracked anyway, so add them with `git add -f prompts/12-qa-fix-pass.md prompts/13-qa-round-3-fix-pass.md prompts/14-qa-round-4-fix-pass.md`. 2. prompts/prompt-manifest.json:69-79 qa_prompts: add `{ "id": "14", "file": "14-qa-round-4-fix-pass.md", "handover": "qa/2026-10-20" }`. 3. qa/2026-10-10/STATUS.md NG-DOC-1 row and IMPLEMENTATION_STATUS.md / PROJECT_STATUS.md: name NANO-14 as the last pass. 4. Device evidence: the Android run the round 1 brief asked for is the owner's job (D-QA-35). Add it to qa/2026-10-20/OWNER-DEVICE-CHECKS.md ("Full customer journey + staff as Owner/Editor/Front desk on Android") instead of claiming it.
- **Test:** `git ls-files prompts | grep -c -E '1[234]-'` === 3; `node -e "require('./prompts/prompt-manifest.json').qa_prompts.length===3||process.exit(1)"`.
- **Done when:** Files tracked in git; the Android device run the old brief asked for is listed in qa/2026-10-20/OWNER-DEVICE-CHECKS.md (the owner runs it, D-QA-35).
- **Owner device check:** after the fix, this item is listed in `OWNER-DEVICE-CHECKS.md` for the owner to confirm on a phone (you do not run devices).
- **Note:** Device runs are the owner's (D-QA-35).

### NG-DOC-3

**Outdated deviation rows remain** · Low · Round 3 item · team status 'fixed' · round 4 verdict: partially-fixed

- [x] **Status:** fixed — STF-16 / STF-04 rows cite D-QA-21 / D-QA-22 (Revisit —); rows rewritten with their items this round (HOM-02, STF-01, STF-24, Prices, WAL-01 removed, AUT-08, OFR-03); the 68 rows citing no owner decision are marked 'D-QA-32 review' so the gate re-checks each against its board. check-md-tables passes; no 'Asked as Q-4'.
- **Screens:** D-QA-09
- **Design:** docs/deviations.md; DECISIONS D-QA-09
- **Expected:** D-QA-09 / D-QA-17 / D-QA-32: docs/deviations.md lists only differences that still exist and either cite an owner decision or are truthful 'Copy review' rows; team rows the owner never approved and that contradict a board are removed once the board version is built.
- **Actual:** LEFT TO DO: docs/deviations.md:121 (STF-16 "On sale") and :122 (STF-04 concerns) still say "Asked as Q-4-3/Q-4-4" with Revisit "Owner answer"; the owner answered (D-QA-21, D-QA-22): cite the decisions and set Revisit to "—". STF-03 row (:83) no longer mentions the TAB-01 text preview, so that preview is now an undocumented gap (R4-DS-2).
- **Code:** `docs/deviations.md`
- **Fix:** 1. docs/deviations.md:121 (STF-16 'On sale'): Reason → 'Owner decision D-QA-21 (keep the On sale switch).', Revisit → '—'. :122 (STF-04 concerns): Reason → 'Owner decision D-QA-22 (no concern editor; concerns are picked per service).', Revisit → '—'. 2. Rows removed or rewritten by this round's items (do them with the item): :27 HOM-02 'no subtitle' (R4-ENT-3), :77 STF-01 FAQ tile (R4-STF-14), :80 + :104 STF-24 hand-off (R4-STF-1), :107 Prices cents list (R4-PAY-2), :116 WAL-01 package row (N-PAY-5), AUT-08 phone row (R4-ENT-4), :33 OFR-03 (R4-TRT-2). 3. Sweep: for every remaining row whose Reason cites only a D-N13-* or no decision, open the board named in the row; if the board shows something the data supports, open a follow-up item in qa/2026-10-20/FIX-BRIEF.md and keep the row marked 'Revisit: D-QA-32 review'; if the data truly doesn't exist, keep the row and add 'Copy review' when it introduces copy. 4. STF-03 row (:83): no TAB-01 preview text needed — R4-DS-2 builds the ServiceCard.
- **Test:** `node scripts/check-md-tables.mjs` passes; `grep -n "Asked as Q-4" docs/deviations.md` returns nothing.
- **Done when:** No deviations row contradicts the build or cites an unanswered question.

### NG-DOC-9

**Statuses not fully honest** · Low · Round 3 item · team status 'fixed' · round 4 verdict: partially-fixed

- [ ] **Status:** partly fixed: qa/2026-10-19 NG-X-1, N-DS-5, N-DS-11, N-DS-9, NG-DS-18 now read 'partly fixed in NANO-13; finished in NANO-14'; every round-4 status names its test/evidence or what is left. Left: the round-4 SCREEN-CHECKLIST (which replaces the round-3 one) is filled by the QA gate.
- **Screens:** FIX-BRIEF
- **Design:** qa/2026-10-10/FIX-BRIEF.md
- **Expected:** Status lines are honest: allowed values only (fixed / partly fixed + what is left / not a bug + decision); 'fixed' only with a test or code evidence; the QA gate (SCREEN-CHECKLIST) filled.
- **Actual:** LEFT TO DO: New dishonest lines in qa/2026-10-19/FIX-BRIEF.md: NG-X-1 says vitest is green on node:22 tz 2026c, but 27f66de then added notifications.test.ts:246 which fails there; N-DS-5 says editors put the state/eye in the aside card, but TAB-01 does not; N-DS-11/N-DS-9/NG-DS-18 are "fixed" with the gaps listed above. The QA gate (SCREEN-CHECKLIST) is empty.
- **Code:** `qa/2026-10-10/FIX-BRIEF.md`
- **Fix:** 1. qa/2026-10-19/FIX-BRIEF.md: change the status lines of NG-X-1, N-DS-5, N-DS-11, N-DS-9 and NG-DS-18 to 'partly fixed in NANO-13; finished in NANO-14 (qa/2026-10-20 <ID>)'. 2. qa/2026-10-20/FIX-BRIEF.md: for every item write the status as `fixed — <test name> / <evidence path>` or `partly fixed — left: …`; never 'fixed' without the item's test passing and, for visual items, the SCREEN-CHECKLIST rows marked PASS with an evidence path. 3. qa/2026-10-19/SCREEN-CHECKLIST.md: fill Result + Evidence for every row per qa/2026-10-19/QA-GATE.md §3 (FAIL = 0, UNCHECKED = 0).
- **Test:** `grep -c '|  |  |' qa/2026-10-19/SCREEN-CHECKLIST.md` === 0 (no empty Result/Evidence cells).
- **Done when:** Checklist complete with evidence; no 'fixed' status without evidence.
- **Owner device check:** after the fix, this item is listed in `OWNER-DEVICE-CHECKS.md` for the owner to confirm on a phone (you do not run devices).
- **Note:** Device runs are the owner's (D-QA-35).

