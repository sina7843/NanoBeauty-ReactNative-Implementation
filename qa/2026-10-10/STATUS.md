# QA fix status by ID (NANO-12, NANO-13 and NANO-14)

One row per item, read from the status lines in `qa/2026-10-10/FIX-BRIEF.md` (round 1, NANO-12) and
`qa/2026-10-19/FIX-BRIEF.md` (rounds 2 and 3, NANO-13). The FIX-BRIEF line is the full record; this table is the index.
"Evidence" names how the fix is checked: the automated tests written with it run in the final gate of NANO-13
(`qa/2026-10-19/QA-REPORT.md`), and visual items are checked in `qa/2026-10-19/SCREEN-CHECKLIST.md`.
Round 4 (NANO-14): `qa/2026-10-20/FIX-BRIEF.md` holds its 92 items with their status lines; the round-4 conformance gate
(`qa/2026-10-20/SCREEN-CHECKLIST.md`, `qa/2026-10-20/QA-REPORT.md`) replaces the round-3 checklist and gate.

## Round 1 (NANO-12, commit abdfedb)

| ID | Status | Commit | Note |
| --- | --- | --- | --- |
| F-1 | fixed | abdfedb | fixed |
| ISSUE-1 | fixed | abdfedb | fixed (verified patch applied) |
| ISSUE-2 | fixed | abdfedb | fixed (WAL-13 adopts GiftDesignPicker, title "Send a gift" with "Wallet" back label, title-md heading, GiftCard preview; BookingStepper on all four gift steps) |
| ISSUE-3 | fixed | abdfedb | fixed |
| U-1 | fixed | abdfedb | fixed |
| U-2 | fixed | abdfedb | fixed |
| U-3 | fixed | abdfedb | fixed |
| U-4 | fixed | abdfedb | fixed (verified patch applied) |
| FE-1 | fixed | abdfedb | fixed |
| API-14 | fixed | abdfedb | fixed (403 `onboarding_required` + `error.nextStep`); app mapping is FE-1 |
| API-15 | fixed | abdfedb | fixed |
| API-9 | fixed | abdfedb | fixed (`error.retryAfterSeconds` on every 429; auth/flow.ts treats an unknown wait as the AUT-08 pause) |
| FE-15 | fixed | abdfedb | fixed |
| FE-2 | fixed | abdfedb | fixed |
| FE-3 | fixed | abdfedb | fixed |
| FE-4 | fixed | abdfedb | fixed |
| FE-6 | fixed | abdfedb | fixed |
| FE-5 | fixed | abdfedb | fixed |
| FE-7 | fixed | abdfedb | fixed |
| FE-16 | fixed | abdfedb | fixed |
| FE-11 | fixed | abdfedb | fixed |
| FE-12 | fixed | abdfedb | fixed |
| FE-13 | fixed | abdfedb | fixed |
| FE-14 | fixed | abdfedb | fixed |
| BV-3 | fixed | abdfedb | fixed |
| BV-1 | fixed | abdfedb | fixed |
| BV-2 | fixed | abdfedb | fixed |
| BV-4 | fixed | abdfedb | fixed |
| BV-5 | fixed | abdfedb | fixed |
| BV-6 | fixed | abdfedb | fixed |
| BV-7 | fixed | abdfedb | fixed |
| BV-8 | fixed | abdfedb | fixed |
| BV-9 | fixed | abdfedb | fixed |
| BV-10 | fixed | abdfedb | fixed |
| BV-11 | fixed | abdfedb | fixed |
| BV-12 | fixed | abdfedb | fixed |
| BV-13 | fixed | abdfedb | fixed |
| BV-14 | fixed | abdfedb | fixed |
| BV-15 | fixed | abdfedb | fixed |
| BV-16 | fixed | abdfedb | fixed |
| BV-17 | fixed | abdfedb | fixed |
| BV-18 | fixed | abdfedb | fixed |
| BV-19 | fixed | abdfedb | fixed |
| WP-1 | fixed | abdfedb | fixed (D-N12-F1) |
| API-2 | fixed | abdfedb | fixed |
| API-3 | fixed | abdfedb | fixed |
| API-4 | fixed | abdfedb | fixed |
| API-5 | fixed | abdfedb | fixed (desk redemption of an unclaimed gift by code, D-N12-A1) |
| API-8 | not a bug | abdfedb | not a bug: documented deviation D-N12-A2 (promo codes are check-only in v1; the API never produces alreadyused/usedup), confirmed by the owner in D-QA-12 |
| WP-3 | fixed | abdfedb | fixed (D-N12-F5) |
| WP-5 | fixed | abdfedb | fixed |
| WP-6 | fixed | abdfedb | fixed (D-N12-F3, D-N12-F7) |
| WP-7 | fixed | abdfedb | fixed (D-N12-F2) |
| WP-8 | fixed | abdfedb | fixed (D-N12-F5) |
| WP-10 | fixed | abdfedb | fixed (D-N12-F6) |
| WP-14 | fixed | abdfedb | fixed (D-N12-F4) |
| WP-18 | fixed | abdfedb | fixed (server filter + app WalletPayButton/platform filter, D-N12-F9) |
| WP-21 | fixed | abdfedb | fixed (server orderReference + app receipt "Order" row, logo, Paid badge with check, dated with year; D-N12-F10) |
| API-7 | fixed | abdfedb | fixed |
| API-12 | fixed | abdfedb | fixed (409 `idempotency_mismatch`) |
| WP-9 | fixed | abdfedb | fixed |
| WP-11 | fixed | abdfedb | fixed |
| WP-12 | fixed | abdfedb | fixed |
| WP-13 | fixed | abdfedb | fixed |
| WP-15 | fixed | abdfedb | fixed (WAL-12 body no longer repeats the reference; ACC-07 form + success Banner + disabled "Requested" done by the account pass) |
| WP-16 | fixed | abdfedb | fixed (D-N12-F3) |
| WP-17 | fixed | abdfedb | fixed (D-N12-F8) |
| WP-19 | fixed | abdfedb | fixed |
| WP-20 | fixed | abdfedb | fixed |
| WP-23 | fixed | abdfedb | fixed |
| WP-25 | fixed | abdfedb | fixed |
| WP-26 | fixed | abdfedb | fixed |
| WP-2 | fixed | abdfedb | fixed |
| WP-4 | fixed | abdfedb | fixed |
| WP-28 | fixed | abdfedb | fixed |
| WP-29 | partly fixed | abdfedb | partially fixed: NTF-02/07/10 copy was still open after NANO-12; finished in NANO-13 as NG-WP-4, NG-WP-5, NG-WP-6 (qa/2026-10-19/FIX-BRIEF.md) |
| WP-24 | fixed | abdfedb | fixed |
| WP-27 | fixed | abdfedb | fixed |
| ST-1 | fixed | abdfedb | fixed |
| ST-2 | fixed | abdfedb | fixed |
| ST-3 | fixed | abdfedb | fixed (app + server: completeness checked at submit for services and draft entities) |
| ST-4 | fixed | abdfedb | fixed (app + server: past `sendAt` → 400; `scheduled:true` with a missing time → 400) |
| FE-8 | fixed | abdfedb | fixed |
| ST-5 | fixed | abdfedb | fixed (app + server: ORDER BY starts_at ASC; subtitle "20 Oct – 1 Nov") |
| ST-6 | fixed | abdfedb | fixed (app + server: hand-off approve sends nothing, NTF-03 on done; Call never messages) |
| ST-7 | fixed | abdfedb | fixed |
| ST-8 | fixed | abdfedb | fixed (app + server: archive allowed exactly when `deletable` is false) |
| ST-9 | fixed | abdfedb | fixed (inUse counts services, campaigns, professionals, categories) |
| ST-10 | fixed | abdfedb | fixed |
| ST-11 | fixed | abdfedb | fixed |
| ST-12 | fixed | abdfedb | fixed (app + server: rules PUT rejects `card:false`) |
| ST-13 | fixed | abdfedb | fixed |
| ST-14 | fixed | abdfedb | fixed |
| ST-15 | fixed | abdfedb | fixed |
| ST-16 | fixed | abdfedb | fixed |
| API-6 | fixed | abdfedb | fixed |
| API-1 | fixed | abdfedb | fixed |
| FE-9 | fixed | abdfedb | fixed |
| API-13 | fixed | abdfedb | fixed |
| API-18 | fixed | abdfedb | fixed |
| ST-17 | fixed | abdfedb | fixed |
| ST-18 | fixed | abdfedb | fixed |
| ST-19 | fixed | abdfedb | fixed |
| ST-20 | fixed | abdfedb | fixed |
| ST-21 | fixed | abdfedb | fixed |
| ST-22 | fixed | abdfedb | fixed |
| ST-23 | fixed | abdfedb | fixed (app + server: lookup accepts value.lookup or value.redeem) |
| ST-24 | fixed | abdfedb | fixed |
| ST-25 | blocked | abdfedb | blocked: no API for it. Resend needs `POST /v1/staff/team/invites` with the full number, but the team list only returns `phoneMasked`; `PUT /v1/staff/team/:id/roles` refuses removed members ("Not a team member. Invite th |
| DS-4 | fixed | abdfedb | fixed |
| DS-5 | fixed | abdfedb | fixed |
| DS-6 | fixed | abdfedb | fixed |
| DS-7 | fixed | abdfedb | fixed |
| DS-10 | fixed | abdfedb | fixed (components built; WAL-01/02/03/04/05 adopt CreditRow, PackageBalance, GiftCard, MemberStatus) |
| DS-8 | fixed | abdfedb | fixed |
| DS-9 | fixed | abdfedb | fixed |
| DS-11 | fixed | abdfedb | fixed (PAY-01 adopts PaymentMethodRow and WalletPayButton) |
| DS-12 | fixed | abdfedb | fixed |
| DS-13 | fixed | abdfedb | fixed |
| DS-14 | fixed | abdfedb | fixed |
| DS-15 | fixed | abdfedb | fixed |
| DS-16 | fixed | abdfedb | fixed |
| DS-17 | fixed | abdfedb | fixed |
| DS-18 | fixed | abdfedb | fixed |
| DS-19 | fixed | abdfedb | fixed |
| DS-20 | fixed | abdfedb | fixed |
| DS-21 | fixed | abdfedb | fixed |
| WEB-1 | fixed | abdfedb | fixed |
| WEB-2 | fixed | abdfedb | fixed |
| WEB-3 | fixed | abdfedb | fixed |
| WEB-4 | partly fixed | abdfedb | partially fixed: logo, brand fonts, gift design colour, WEB-03/04 copy and timeline were still open after NANO-12; worked in NANO-13 as NG-API-7 (partly fixed there, Q-3b-1) |
| API-11 | fixed | abdfedb | fixed |
| API-17 | fixed | abdfedb | fixed |

## Rounds 2 and 3 (NANO-13)

| ID | Status | Commit | Note |
| --- | --- | --- | --- |
| NG-API-1 | fixed | 71ad3e0 | fixed — redemption of an unclaimed gift needs its `code` (403 none, 409 wrong, rate-limited per instrument); STF-25 sends the searched reference or asks for 'Gift card code' (D-N13-02; wallet.test API-5, staffOps NG-ST-1 |
| N-ACC-1 | fixed | 71ad3e0 | fixed — `renderChannels()` gives push/text/email (subject, body, button) per template from the NTF boards; dispatch sends channel-specific data (`text`, `subject`, `cta`) (D-N13-04; templates.test.ts, notifications.test  |
| N-ACC-6 | fixed | 71ad3e0 | fixed — `deposit`/`depositAmount` passed from the read-back; NTF-03 adds 'Your deposit carries over.'; NTF-04 'Your {service} visit is cancelled.' and states no deposit outcome the server doesn't know (so no 'See your cr |
| NG-API-2 | fixed | 71ad3e0 | fixed — only done-after-approved notifies; the server reads Fresha first (one NTF-03 'Your visit moved to …' when the read-back shows it, else 'Your change was made'); cancel → 'visit_request_cancel_done'; done from an o |
| NG-FE-9 | fixed | 71ad3e0 | fixed — price kind 'promo' (was, endsAt) computed by /v1/catalog from live campaigns whose eligible line has `serviceId`; STF-06 links lines to a treatment; TRT-05 shows promo + struck price + 'Offer ends 31 Oct'; TRT-02 |
| NG-ST-1 | fixed | 71ad3e0 | fixed — incomplete imported services stay drafts and are returned in `result.keptAsDraft`; the rest is submitted/published; STF-42 result shows the '{n} kept as drafts' banner (D-N13-10; staff.test NG-ST-1). |
| NG-ST-11 | fixed | 71ad3e0 | fixed — GET /v1/staff/inbox filters by status in SQL and pages 50 newest first with a `before` cursor (`{ items, next, total }`); STF-29 queries per filter with 'Show more' (D-N13-06; ops.test NG-ST-11, staffOps NG-ST-11 |
| NG-ST-15 | fixed | 71ad3e0 | fixed — code lookup returns the holder or, unclaimed, the buyer (`relation`); STF-11/25 have the Phone/Reference SegmentedControl, 'Bought by' header, '$100 of $100 · for Sara M.' and the hand-coins icon (wallet.test API |
| NG-ST-16 | fixed | 71ad3e0 | fixed — Home layout draft (migration 0013): PUT saves a draft only, POST /publish (Owner, STF-09 confirm) and /submit (Editor → Approvals); STF-34 has PublishState + preview, intro, EmptyState 'No offers on Home', Choose |
| NG-ST-25- | fixed | 71ad3e0 | fixed — POST /v1/staff/team/:id/resend-invite and /restore (team.manage, audited); team() carries invitedAt/expiresAt/removedAt/removedBy/lastRoles; STF-38 shows 'Invite not accepted yet' + Resend invite and 'Access remo |
| NG-ST-9 | fixed | 71ad3e0 | fixed — /v1/staff/today excludes cancelled and no-show visits (clinic day); STF-23 shows readable status words. No 'Here' badge: the contract has no checked-in status (deviations row 'STF-23 Today "Here" badge'; ops.test |
| NG-WP-2 | fixed | 71ad3e0 | fixed — buyer's `gift.outcome` refunded/cancelled from the ledger; the void notifies the buyer ('Your gift card for {name} was cancelled', refund sentence only when refunded); GiftCard 'Cancelled' badge and line (D-N13-0 |
| NG-WP-3 | fixed | 71ad3e0 | fixed — relaunch resumes `requires_action` as well as `processing`; PAY-04 timeout offers Check again and Choose another method. GET /v1/payments/attempts/:id already asks the provider for every open attempt (reconcile)  |
| NG-WP-4 | fixed | 71ad3e0 | fixed — dispatch renders with the notification id (href /account/inbox/<id>); push/text/email name only the topic ('about laser'); ACC-05 hides a button that links to itself (notifications.test, templates.test, account n |
| NG-WP-5 | fixed | 71ad3e0 | fixed — the NTF-07 text carries sender first name and amount: 'Nano Beauty: Leila sent you a $100 gift card. Open it: …' plus email subject/body/button in the data (wallet.test NG-WP-5, templates.test). |
| NG-X-1 | fixed | 71ad3e0 | fixed — WP-4 test uses the summer instant 2027-06-24T16:00Z ('Thu 24 Jun, 9:00 am'); new templates tests use Oct 2025/2026 instants; NB-20533 sample is -07:00; rule D-N13-01. `apps/api` vitest ran green on node:22-bookwo |
| N-ACC-7 | fixed | 71ad3e0 | fixed — a read-back NTF-03/NTF-04 is skipped when the request's own notice was sent within 24 h, and done-after-approved skips its notice when the read-back already told the customer (D-N13-03; visits.test NG-API-2 / N-A |
| NG-API-10 | fixed | 71ad3e0 | fixed — the campaign template always moves at least one year (`years = 1`); Duplicate already adds a year (ops.test NG-API-10). |
| NG-API-11 | fixed | 71ad3e0 | fixed — `orderMethodsQuerySchema` (used by the API and by the app's PAY-01 query) and `appliesTo` validated as `offer/service/package/category:<id>` (content.test NG-API-11). |
| NG-API-4 | fixed | 71ad3e0 | fixed — devices, analytics consent, data requests and wallet help use requireOnboarded (device removal stays signed-in only); the app registers push only after sign-up (D-N13-10; security.test NG-API-4). |
| NG-API-5 | fixed | 71ad3e0 | fixed — `toInstrument` takes an explicit viewer; staff views carry no gift.orderId or message (D-N13-02; wallet.test API-5). |
| NG-API-8 | fixed | 71ad3e0 | fixed — redemption, adjustment and void refuse an unclaimed gift sent to the staff member's own number (wallet.test NG-API-8). |
| NG-API-9 | fixed | 71ad3e0 | fixed — card:false and a past / too-far scheduled push time are 409 conflict with the sentence; a scheduled push without a time stays 400 (D-N13-08; ops.test). |
| NG-WP-12 | fixed | 71ad3e0 | fixed — a buyer never gets a gift's balance (claimed or not) but `gift.amountCents`; WAL-01/WAL-04 sent show the value bought (D-N13-02; wallet.test API-5). |
| NG-WP-6 | fixed | 71ad3e0 | fixed — NTF-01 'Thu 16 Oct at 2:30 pm with Naz', NTF-02 'Tomorrow at 2:30 pm' / free-change deadline / inbox 'Your visit is tomorrow', NTF-05 '$50 deposit for …' without a doubled 'for' and D-QA-11 money, NTF-09 count be |
| NG-WP-9 | fixed | 71ad3e0 | fixed — a recipient's card history drops the buyer's purchase/refund lines and shows one 'Gift from {buyer}' line (wallet.test NG-WP-9). |
| NG-DS-1 | fixed | 05e20b1 | fixed (GiftDesignPicker cells take an exact measured width via the shared `useColumns(3, 8)` hook, no flexGrow; test in components.test.tsx) |
| NG-DS-18 | fixed | 05e20b1 | fixed (components/StaffKit.tsx: EditConflict, FormSection, ImagePicker, MediaTile, SettingRow, ReorderList (+ drag handle), SimpleTextEditor, StatTile, QueueItem, DateTimeRange, exported from components/index.ts, one ren |
| NG-DS-2 | fixed | 05e20b1 | fixed (navigation/headerOptions.ts `stackHeader(colors)`: title Sora-SemiBold 18 ink, back label Sora-Regular 15, from typography tokens; used by the root, auth, book, pay and dev stacks; headerOptions.test.ts) |
| NG-DS-3 | fixed | 05e20b1 | fixed (Wallet.tsx `styles.top` alignSelf stretch; test) |
| NG-DS-5 | fixed | 05e20b1 | fixed (Button sm renders label metrics 14/18 in the semibold face; test) |
| NG-FE-4 | fixed | 05e20b1 | fixed (D-QA-11: app `money()` drops cents for whole dollars; `apps/api/src/money.ts` used by wallet, staff entities and staff ops; web app-js same rule; Pay buttons, totals, receipts and ledger keep cents where the board |
| N-DS-1 | fixed | 05e20b1 | fixed (components/Reveal.tsx: opacity + 8 pt rise over duration-reveal/state, ease-enter, Reduce Motion 80 ms fade; used by AsyncStatus (keyed on state), Banner, TRT-02 filtered list, OFR-04 ended, PublishState; OfferCar |
| N-DS-2 | fixed | 05e20b1 | fixed (pay/status: haptics.confirmed() once on a provider-confirmed success, haptics.failed() once on a decline, ref-guarded; book/fresha-return: confirmed() once on the evidence-backed "booked" state; wallet.test.tsx as |
| N-DS-4 | fixed | 05e20b1 | fixed (StaffBar tablet: title and "Signed in as {role}" share a row, role right-aligned at the bottom, padding 16/32; test) |
| N-DS-7 | not a bug | 05e20b1 | not a bug: D-QA-02 (brand fonts everywhere, no system font) outranks the WalletPayButton README's system-font label, so the label stays Sora-SemiBold 18/22; the drawn button until the provider SDK's native buttons exist  |
| N-DS-8 | fixed | 05e20b1 | fixed (ApprovalItem: `.nb-diff` surface-muted panel, radius-sm, padding 12, one row per "Label: from → to" line, "to" in body semibold; `risk` swaps the header to the warning "Second approval" badge (shield-check), passe |
| NG-DS-14 | fixed | 05e20b1 | fixed (SupportContext reference and ConsentRow tag are real chip Views with radius xs and padding, no padding spaces; test) |
| NG-DS-17 | fixed | 05e20b1 | fixed (Icon.tsx covers all 98 bundle.js names, *-fill names draw the base glyph with the fill weight; ICONS exported; test against the DS list; board icons restored on STF-01 tiles, ACC-06 Consents/data copy and WAL-04 R |
| NG-DS-8 | fixed | 05e20b1 | fixed (shared TextLink: 24 dp visual, 48 dp target via hitSlop; used by OfferCard and MemberStatus; test) |
| NG-DS-9 | fixed | 05e20b1 | fixed (press.tsx `useFocusRing()` + `FocusPressable`: 2 dp violet-600/violet-300 outline 2 dp outside the control while keyboard/switch focused; used by Button, IconButton, ListRow, Card, Chip, SegmentedControl, GiftDesi |
| NG-DS- | fixed | 05e20b1 | fixed (a AreaPicker and b TRT-01 grids use exact measured column widths; c OfferCard body gap 8 / padding 16, actions gap 12 / margin-top 4; d ServiceCard row body 12/16 gap 4, stacked gap 8, meta gap 12; e AppointmentPa |
| NG-FE-18 | fixed | 05e20b1 | fixed (TextLink in components/Button.tsx replaces the tertiary buttons on AUT-02 "Use a different number" and "Resend code", AUT-03 "Read the terms", OFR-01 "Terms and exclusions", OFR-02 "Read the booking policy", OFR-0 |
| N-BKG-2 | fixed | cef72b6 | fixed |
| N-ENT-2 | fixed | cef72b6 | fixed |
| N-ENT-3 | fixed | cef72b6 | fixed |
| N-ENT-4 | fixed | cef72b6 | fixed |
| N-PAY-1 | fixed | cef72b6 | fixed |
| N-PAY-2 | fixed | cef72b6 | fixed |
| N-TRT-1 | fixed | cef72b6 | fixed |
| NG-BV-1 | fixed | cef72b6 | fixed |
| NG-BV-3 | fixed | cef72b6 | fixed |
| NG-BV-4 | fixed | cef72b6 | fixed |
| NG-BV-6 | fixed | cef72b6 | fixed |
| NG-FE-1 | fixed | cef72b6 | fixed |
| NG-FE-2 | fixed | cef72b6 | fixed |
| NG-FE-3 | fixed | cef72b6 | fixed |
| NG-X-2 | fixed | cef72b6 | fixed |
| N-ACC-13 | fixed | cef72b6 | fixed |
| N-ACC-14 | fixed | cef72b6 | fixed |
| N-ACC-15 | fixed | cef72b6 | fixed |
| N-ACC-16 | fixed | cef72b6 | fixed |
| N-ACC-18 | fixed | cef72b6 | fixed |
| N-BKG-10 | not a bug | cef72b6 | not a bug: owner decision D-QA-24 (Q-5-1) — VIS-07 keeps no Receipt row and no Aftercare on a missed visit (deviations row "VIS-07 Receipt / Aftercare"). |
| N-BKG-5 | fixed | cef72b6 | fixed |
| N-BKG-6 | fixed | cef72b6 | fixed |
| N-BKG-7 | fixed | cef72b6 | fixed |
| N-BKG-9 | fixed | cef72b6 | fixed |
| N-ENT-5 | fixed | cef72b6 | fixed |
| N-PAY-3 | fixed | cef72b6 | fixed |
| N-PAY-4 | fixed | cef72b6 | fixed |
| N-PAY-5 | partly fixed | cef72b6 | partly fixed: membership row value "Active" is built. Left: package rows keep the package name as the title; the owner's Q-5-2 answer (D-QA-25) added treatment/professional to ledger lines, not an area line on the instru |
| N-PAY-6 | fixed | cef72b6 | fixed |
| N-PAY-7 | fixed | cef72b6 | fixed |
| N-PAY-8 | fixed | cef72b6 | fixed — plus/minus icons, "12 Sep · NB-…" dates and "Session n"; ledger lines now record the visit's treatment and professional (migration 0016, `visitFor`; owner D-QA-25, Q-5-2), so WAL-02/04 redemptions read "{treatmen |
| N-PAY-9 | fixed | cef72b6 | fixed |
| N-TRT-2 | fixed | 3986b8a | fixed — TRT-07 'Ask the clinic' passes topic = treatment name, SUP-02 'No, contact the clinic' topic = article title (+ back 'Help'); TRT-04 keeps the general topic as the brief allows (discovery.test N-TRT-2). |
| N-TRT-3 | fixed | 3986b8a | fixed — shared `knownName()` in i18n/format.ts ('Nazanin (Naz)' → 'Naz'); used by TRT-03 chips, TRT-05 'Who performs it' ('Naz, Maria') and TRT-06 (format.test, discovery.test N-TRT-3). |
| N-TRT-4 | fixed | 3986b8a | fixed — SUP-01 address is a muted caption with the 16 px map-pin, card gap 12. |
| N-TRT-5 | fixed | 3986b8a | fixed — SUP-04/SUP-05 (and SUP-01, WAL-12) use reply-time-free sentences when `supportReplyTime` is null (D-N13-22; copy review Q-3b-6; discovery.test NG-BV-13 / N-TRT-5). |
| N-TRT-6 | fixed | 3986b8a | fixed — block has a 1 px top rule (line) + 8 px padding, heading Text body strong (discovery.test N-TRT-6). |
| N-TRT-7 | fixed | 3986b8a | fixed — the draft moved to auth/flow.ts `carryDraft/takeDraft`; the auth layout calls `cancelResume()` when the modal closes without signing in (draft + returnTo dropped) (D-N13-23; booking.test N-TRT-7). |
| N-TRT-8 | fixed | 3986b8a | fixed — CAR-01 content sits in a ContentGate on the catalogue (skeleton, error + retry); 'Clinic to write' only for a loaded treatment without steps (booking.test N-TRT-8). |
| NG-API-7 | partly fixed | 3986b8a | partly fixed: logo SVG (shared LOGO_PATHS), Fraunces/Sora @font-face from /web/fonts (CSP font-src 'self'), gift face colour, recipient title, message card only with a message + 'From …', helper, 'Sent to …', board wrong |
| NG-BV-10 | fixed | 3986b8a | fixed — 'notvisible' clears the hand-off and basket and refreshes Visits like 'confirmed'; leave() also invalidates visits; no check time → 'ret.notvisible.bodyNoTime' (booking.test NG-BV-10). |
| NG-BV-11 | fixed | 3986b8a | fixed — Banner removed from SupportContext; `OpenNowBanner` renders after the card on SUP-03; `isOpenNow` returns null for empty weekly hours (clinic.test, discovery.test NG-BV-11). |
| NG-BV-12 | fixed | 3986b8a | fixed — contract `reference` on the question (+ `about` on STF-29/30 rows, migration 0014); SUP-03 / VIS-06 / BKG-09 push topic, reference and `from`; SUP-04 shows 'About NB-…' and sends it; SUP-05 Done → `from` (validat |
| NG-BV-13 | fixed | 3986b8a | fixed — SUP-01 always shows the Ask us card (no-time copy) and, without a phone, 'Ask the clinic a question' in the contact card (D-N13-22; discovery.test). |
| NG-BV-14 | fixed | 3986b8a | fixed — banner title 'Online booking isn’t set up yet'; body 'Call the clinic to book.' only with a phone, else 'Send the clinic a question…' + 'Ask the clinic a question' action (booking.test NG-BV-14). |
| NG-BV-18 | fixed | 3986b8a | fixed — past rows map completed → Done, noshow → Missed, cancelled → Cancelled, not-yet-updated → hourglass + "Awaiting clinic" (`pastRowState`; booking.test), confirmed by the owner (D-QA-27, Q-3b-2); deviations row "BK |
| NG-BV-5 | fixed | 3986b8a | fixed — `useModalClose()` (navigation/modalClose.tsx) draws a 'Close' on BKG-12 / BKG-08 when they are the booking modal's first screen; back leaves the modal (booking.test NG-BV-5). Device check (iOS swipe / Android bac |
| NG-BV-7 | fixed | 3986b8a | fixed — tab state and SegmentedControl lifted into SignedIn, shown above NotSynced and the lists (booking.test NG-BV-7). |
| NG-BV-8 | fixed | 3986b8a | fixed — 'vis.offlineDay' names the day for an older copy; `byClock()` moves passed upcoming visits to Past on VIS-01 and Home (booking.test NG-BV-8, booking/booking.test). |
| NG-BV-9 | fixed | 3986b8a | fixed — BKG-09 confirmed/notvisible/checking are headerless with the button in the Screen footer; notyet keeps its documented header Close (D-N12-E2) with Check again in the footer after the help card; VIS-05 headerless  |
| NG-BV- | fixed | cef72b6 | fixed — (a) legend screen-reader only, Sample prices badge with the browse link in state one; (b) AreaPicker '(maximum)' only at max; (c) '1 step' / no row for 0; (d) VIS-06 prohibit + ink body; (e) pass title service on |
| NG-FE-10 | fixed | 3986b8a | fixed — 'Use a different number' goes back (router.back) to the same AUT-01, number kept (auth-flow.test NG-FE-10). |
| NG-FE-11 | fixed | 3986b8a | fixed — `continueSignUp()`: after a step the caller navigates only for 'done' or when /v1/me could not be read; OnboardingGate owns step-to-step replaces (auth-flow.test NG-FE-11). |
| NG-FE-14 | fixed | 3986b8a | fixed — no challengeId → Redirect to /auth/phone; only `limited` shows AUT-08 (auth-flow.test NG-FE-14). |
| NG-FE-15 | fixed | 3986b8a | fixed — startCode maps only `network` to 'network', else 'failed'; AUT-01/02 show 'Something went wrong' for server errors (auth-flow.test NG-FE-15). |
| NG-FE-16 | fixed | 3986b8a | fixed — the entry route draws its own StatusBar (light on the plum splash, themed on ENT-04); the root bar is omitted on '/' (router.test NG-FE-16). |
| NG-FE-17 | fixed | 3986b8a | fixed — the failed decision is kept; Try again re-sends it, load errors still reload (auth-flow.test NG-FE-17). |
| NG-FE-6 | fixed | 3986b8a | fixed — by N-TRT-1 in phase 3a (D-N13-21): (tabs) title = focused tab, TRT-05/07 'Treatments', OFR-01/04 'Home', OFR-03 'Offer', TRT-06 the treatment (headerOptions.test tabsBackTitle). iOS simulator screenshot remains p |
| NG-FE-7 | fixed | 3986b8a | fixed — (tabs)/treatments is a Stack folder (index + list, initialRouteName index); /treatments/list keeps the TabBar, TRT-05 stays a root screen (router.test NG-FE-7). |
| NG-FE-8 | fixed | 3986b8a | fixed — the ListGroup renders only with at least one row (discovery.test NG-FE-8). |
| NG-FE- | fixed | cef72b6 | fixed — (a) AUT-08 headerless; (b) AUT-07 centred; (c) OFR-03 CTA below the banner; (d) OFR-01 caption time line, badge right, hero ratio by state, 'buy from 1 Oct at 9:00 am PT' (`clinicDateAtTime`); (e) an offer ending |
| NG-WP-10 | fixed | 3986b8a | fixed — `itemKind` on history items (contract + API: orders gift → gift_card / package, ledger → instrument kind, refunds null); WAL-06 `historyIcon()` gift/package/arrow-clockwise/receipt (wallet.test API + mobile NG-WP |
| NG-WP-11 | fixed | 3986b8a | fixed — clinicTime always shows minutes; `clinicDayTime()` "Wed 24 Dec, 9:00 am PT" on WAL-04, WAL-01, WAL-09, WAL-10, and the NTF-08 gift-scheduled notification now uses the same style via `formatWhenZoned` (owner D-QA- |
| NG-WP-14 | fixed | 3986b8a | fixed — wallet error → danger Banner with Try again; heading title-lg; sent body names the item ('your gift card'…) and the reply time (D-N13-22 when unset); nb-provider OptionRow rows (wallet.test NG-WP-14). |
| NG-WP-8 | fixed | 3986b8a | fixed — WAL-10 key/value summary card ('Sara · (604) 555-0157' once, new key 'gift.recipientLine', which also ends the NG-ST-2 key collision), hairline, Total headline + amount (wallet.test NG-WP-8). |
| NG-WP- | fixed | cef72b6 | fixed — (b) shared `OptionRow` on WAL-07 (Back soon caption, price kept, disabled) and WAL-12; (c) shared `OrderSummary` (overline, display-md, caption; API gift caption 'For Sara · sent by text'), 'Or pay with' overline |
| N-DS-3 | fixed | cc06043 | fixed — MOT-07/STF-09: Request changes / Approve inside the card; rejecting = "Reason for changes" + Cancel + destructive Send back; after a decision the card stays, its badge changes in place ("Just now" / "Sent back")  |
| N-DS-5 | fixed | cc06043 | fixed — StaffScreen tablet: aside fixed 360, main flexible, gap 24, each column scrolls on its own; editors put PublishState + "Saved …" + eye in the aside's first card and Save draft / Publish as a two-column card. |
| N-DS-6 | fixed | cc06043 | fixed — TAB-02 OfferCard from the unsaved form, TAB-03 PackageBalance, TAB-04 ImagePicker ("Profile photo", 4/3) + "Photo consent on file" in the aside. |
| N-SEL-1 | fixed | cc06043 | fixed — liveNote banners for packages / professionals / FAQ ("These answers are live"); missing banner is danger "Some details are missing" + "Fix {count} fields before you publish." with the list. |
| N-SEL-12 | fixed | cc06043 | fixed — "{n} unsaved changes" banner from a diff of the form against live settings, each changed row says "Changed"; "Save rules"; board second-approver detail. The visit count clause is dropped (the API can't count visi |
| N-SEL-14 | fixed | cc06043 | fixed — Audience Everyone / Past {category} clients with counts, Save draft (stored drafts), When Now / Schedule, scheduled banner with Edit / Cancel (edit until sendAt via PUT), sent AsyncStatus "Delivered to {sent} of  |
| N-SEL-16 | fixed | cc06043 | fixed — Empty sentence per period instead of Campaign results; campaigns are one "Campaign results" group, one row each with "Not measured" and "{code} × {uses}". |
| N-SEL-4 | fixed | cc06043 | fixed — EntityList `empty` and `archivedNote` props with the board copy; archived package subtitle "Archived 2 Sep · 14 owners still using it" from the server. |
| N-SEL-5 | fixed | cc06043 | fixed — Sections Treatment (Treatment, Package name), Sessions and price (Price (CAD), Regular value with "{n} × $350", Saving shown), Validity, Terms, Photo (new `photo` field + migration 0015). The extra "On sale" swit |
| N-SEL-7 | fixed | cc06043 | fixed — Title "Gift card", back "‹ Value lookup", GiftCard face, "Bought by … on … · sent …" / "Not claimed yet", action rows with captions and icons, voided danger banner "Card voided" with date, who, refund and code (s |
| N-STF-10 | fixed | cc06043 | fixed — Waiting items are ApprovalItem cards (kind, change, "Submitted by Maria · Today 09:12", Second approval), header "Waiting for a second approver · n" when on; Recently published is an AuditEntry timeline. |
| N-STF-11 | fixed | cc06043 | fixed — ApprovalItem takes `at`, `result` and actions; rejecting field "Reason for changes" with placeholder and "A reason is required to send this back"; Approve opens "Publish {name}?"; submission AuditEntry below. |
| N-STF-17 | fixed | cc06043 | fixed — EmptyState tray "Nothing waiting" with the board body. |
| N-STF-18 | fixed | cc06043 | fixed — Badge New primary, Banner "Booked in Fresha" + body, compact AppointmentPass "Current booking", ListGroup "Request" with user-circle / chat-circle-text / clock rows ("Sent from the app 12 min ago"), footer with M |
| N-STF-19 | fixed | cc06043 | fixed — "Name or phone", "{n} results", "· last visit 20 Sep" in the clinic zone, EmptyState magnifying-glass "No one found" + body. |
| N-STF-2 | fixed | cc06043 | fixed — Chip rows with check in EntityList, services and inbox; STF-05 has no status filter (List / Calendar only). |
| N-STF-22 | fixed | cc06043 | fixed — SearchField "Search messages" (server `q` over name, topic, message, references); EmptyState tray "Inbox is clear" + body. |
| N-STF-23 | fixed | cc06043 | fixed — Badge tones (New primary, in progress warning, Waiting on client info, done success, "Not sent" danger), danger "Not delivered" banner with "Send by email instead" (same text, new key), "In app", "Send reply" wit |
| N-STF-3 | fixed | cc06043 | fixed — IconButton dots-three "More actions for {name}" → ActionSheet on EntityList, services, categories and campaigns (Pause / Resume, End now with confirm, Duplicate "Reuse for next year: dates move forward", Archive) |
| N-STF-4 | fixed | cc06043 | fixed — Create buttons are the StaffScreen footer with icon plus: STF-02 Import list (file-arrow-up) + New, STF-05 New campaign, STF-10 New question, STF-13 Invite someone, STF-15/19/21. |
| N-STF-6 | fixed | cc06043 | fixed — Danger tone, per-kind titles ("things missing" / "things to fix", singular too), one sentence from the blockers; server returns `missingFields` and editors mark Duration "Required", photo "Alt text", Ends "Ends b |
| N-STF-9 | fixed | cc06043 | fixed — "Preview as" Light / Dark / Large text over the OfferCard via a PreviewTheme (brand fonts kept, Large text scales 1.3). |
| NG-ST-10 | fixed | cc06043 | fixed — Confirm copy "…sees this in Wallet right away." / unclaimed "…isn’t in anyone’s Wallet yet, so no one is notified."; done "{name} has {left} left. They’ll see it in Wallet."; deviations row added; no "receipt by  |
| NG-ST-12 | fixed | cc06043 | fixed — When Now / Schedule (Send at only for Schedule), toast "Sending to n people now" vs "Scheduled for …", cancel asks first ("Cancel this message?"), Opens is a picker (Home / offers / treatments, "Offer: …"), Save  |
| NG-ST-13 | fixed | cc06043 | fixed — Team invite, media upload ("Photo not uploaded" + server sentence) and import file show the server's own sentence. |
| NG-ST-14 | fixed | cc06043 | fixed — Audit API returns `action` and `itemName` and drops old == new lines; the app shows "Maria edited 12D HIFU" + "Price: ~~$900~~ → $800" via fieldLabel / fieldValue. |
| NG-ST-17 | fixed | cc06043 | fixed — Saving shown "$200 (14%)" / error "Price must be lower than regular value" blocks Save/Publish; the server refuses it as a missing item. |
| NG-ST-18 | fixed | cc06043 | fixed — Preset chips with remove + Add, Minimum / Maximum MoneyFields, GiftDesignPicker where a tap hides a face, locked Expiry row and Refund window stepper; server refuses unknown or no designs (`GIFT_DESIGN_KEYS`). |
| NG-ST-19 | fixed | cc06043 | fixed — "Eligible items" section: Treatments (categories) / Packages / Gift cards / Any, then pick one; `appliesTo` and the label are set from the pick. One target per code (contract unchanged). |
| NG-ST-2 | fixed | cc06043 | fixed — Staff key renamed (giftops.*); `enCustomer` exported and keys.test.ts guards that the two files never share a key. |
| NG-ST-20 | fixed | cc06043 | fixed — Server compares Phone / Name / Email / Balance with verdicts and `partial`; table with Same / Different / Missing badges; "Match these accounts" disabled while partial and refused by the server (409). Partial bod |
| NG-ST-21 | partly fixed | cc06043 | partly fixed: Editors, services, FAQ, rules, clinic, gift settings, push, request detail, lists and import use the fixed footer (tablet: aside card). Left: the STF-25 redeem CTA still sits inside the picked card. |
| NG-ST-22 | fixed | cc06043 | fixed — Template chips prefill from GET campaign-templates (asks before replacing edits), caption, "Own offer"; Placement section (Show on Home "Slot n of 2", Send a push message); preview shows the unsaved form (D-N13-2 |
| NG-ST-23 | fixed | cc06043 | fixed — "Choose what to use" with Use 1 / Use amount, Using / Left after rows with the policy line, Amount due + "Not enough on the card" + "Use $40 and take the rest", done AsyncStatus "Session used" with RED- reference |
| NG-ST-24 | partly fixed | cc06043 | partly fixed: (a) GiftCard face + voided banner, (b) done AuditEntry from request history, (c) closure overlap is a warning banner, (d) "Check match" badge and "Possible old-app match" banner, (e) Contact details group,  |
| NG-ST-26 | fixed | cc06043 | fixed — Shared StaffLoad (error Banner + Try again) on home layout, media, FAQ, team member and import review. |
| NG-ST-3 | fixed | cc06043 | fixed — Campaign and promo dates report validity; a mistyped date blocks Save draft / Publish / Submit through EntityEditScreen `blocked`. |
| NG-ST-4 | fixed | cc06043 | fixed — problemOf: a network error while online is "failed" (Couldn’t save the draft), only a real offline device is "offline"; api.test covers both. |
| NG-ST-5 | fixed | cc06043 | fixed — Error envelope `field`; settings show "Check the highlighted fields" with the server sentence, the field marks it (Maximum "Must be more than the minimum"), local check too; failed copy for settings no longer cla |
| NG-ST-6 | fixed | cc06043 | fixed — Publish / Submit are disabled by the blocker list only until the person edits; Publish saves first and opens the confirm only when nothing is missing any more. |
| NG-ST-7 | fixed | cc06043 | fixed — useEntityEditor.action saves unsaved edits first and posts the saved version. |
| NG-ST-8 | fixed | cc06043 | fixed — Entity view carries `phase`; the editor header PublishState shows Live / Scheduled / Paused / Ended. |
| N-DS-10 | fixed | cc06043 | fixed — Audience control, Save draft, notification-style preview (plum app tile, "Nano Beauty · now", text) and Save draft / Schedule. |
| N-DS-11 | fixed | cc06043 | fixed — Tablet: StatTiles and the duplicates banner move to the aside; rows are a table card (Service, Category, Price, Time, Status) on a muted header row. |
| N-DS-9 | fixed | cc06043 | fixed — Aside "What changes" with the board sentence and the "Used by BKG, VIS, PAY" info banner; Save rules full width in the aside card; sections two per row on tablets; Sample badge. |
| N-SEL-10 | fixed | cc06043 | fixed — Warning banner "Photo consent missing" with the board body (no pronoun, D-N13-34); "Photo consent on file" / "Signed form, kept by the clinic", "Show in the app" / "Hidden professionals can’t be chosen when booki |
| N-SEL-11 | fixed | cc06043 | fixed — `textLine` in clinic settings and the PUT; Phone and Text line side by side; SupportContext texts the text line when set. |
| N-SEL-13 | fixed | cc06043 | fixed — List intro, "Sample text" warning while the policy is sample (entity `sample`), "What changed (for the history)", title "Policies". |
| N-SEL-15 | fixed | cc06043 | fixed — EmptyState image "No photos yet" + body, Upload photo (upload-simple) in the footer, danger rights banner, tile status "Ready" / "Alt text"; the upload shows "Uploading {name}" without a made-up percentage. |
| N-SEL-17 | partly fixed | cc06043 | partly fixed: Invited: warning badge, "Invite not accepted yet" / "Sent {date}…", roles shown as RoleBadges, Remove access; Removed: neutral "Access removed" with date and who, roles listed for Give access again. Left: a |
| N-SEL-18 | not a bug | cc06043 | not a bug: owner decision D-QA-19 (Q-4-1) — archiving stays with the Owner (publish role); Editors delete never-published drafts only. Deviations row "STF Editors archive". |
| N-SEL-19 | fixed | cc06043 | fixed — Sample badge while the service is sample, FAQBlock "Shown on {name}" preview, one "Question n (editing)" section with SimpleTextEditor (400), Add question tertiary with plus. |
| N-SEL-2 | fixed | cc06043 | fixed — StaffScreen `headerRight`: PublishState + relative "Saved n min ago" + outline eye on editors, settings ("Owner only"), home layout and push. |
| N-SEL-20 | fixed | cc06043 | fixed — "Import from Fresha" heading, file-arrow-up row "47 rows · uploaded just now" + Change, matched-column badges (success / danger "Not matched"), warning "Duration isn’t matched". |
| N-SEL-21 | fixed | cc06043 | fixed — Back "‹ Columns", unresolved duplicates = one footer "Resolve n duplicates" that filters to them, published AsyncStatus with "IMP-000n" and secondary Open services, rows with a match open STF-03. |
| N-SEL-3 | fixed | cc06043 | fixed — Chip filters, per-list search placeholders, dots-three sheets, footer create buttons with plus, "Add professional". |
| N-SEL-6 | fixed | cc06043 | fixed — Offline is read only from the start (useSettingsSave), "Save settings", notice "New purchases use these settings.", Expiry as a locked row with the staff copy. |
| N-SEL-8 | fixed | cc06043 | fixed — Percent over 100 is a field error and blocks saving, Code editable only before the first save with the server's "Already used by “…”. Pick another.", "Amount", "Per person" / "Total uses", used-up and ended codes |
| N-SEL-9 | fixed | cc06043 | fixed — "[Title to confirm] · 4 services" from the server, hidden people read "Paused" (phase), footnote under the list. |
| N-STF-1 | fixed | cc06043 | fixed — One "Gift cards" tile → STF-17, FAQ tile, tile radius.md and padding 10/8/10/10, counts in ink-display. |
| N-STF-12 | fixed | cc06043 | fixed — SearchField with search on Enter, value rows "$100 of $100 · for Sara M." / "2 left · expires Mar 2027" / credit value "$25", hand-coins button. |
| N-STF-13 | fixed | cc06043 | fixed — Audit entries show `itemName` from the server; the id slug is only the fallback. |
| N-STF-14 | fixed | cc06043 | fixed — RoleBadge per role, warning "Invited" + "invited {date}", error Banner with Try again. |
| N-STF-15 | fixed | cc06043 | fixed — StaffBar title is the section the person tried (kept by StaffScreen), Back to staff home tertiary full width. |
| N-STF-16 | fixed | cc06043 | fixed — t() picks `.one` variants via Intl.PluralRules for `{count}`; singular keys added ("1 thing missing", "Today · 1 appointment", "Last 24 hours", …); keys.test covers it. |
| N-STF-20 | fixed | cc06043 | fixed — Visits (Next + Past visits count) → Value (icons) → Contact (Messages, Account "App account · offers on"), clinical-notes caption. |
| N-STF-21 | fixed | cc06043 | fixed — "Same person?" + intro, "Match these accounts" primary / "Not the same person" tertiary, "Kept separate" banner after a reject, "Matched" after a match. |
| N-STF-5 | fixed | cc06043 | fixed — Archived rows "Archived 2 Sep · 2 visits kept" (server `keptVisits`), restore caption under the list. |
| N-STF-7 | fixed | cc06043 | fixed — Header PublishState + relative saved + eye, price types Fixed / From / Range / Consult (Per unit only for a service already priced so), Editor title "You’re submitting a price change", FAQ "n questions · edit in  |
| N-STF-8 | fixed | cc06043 | fixed — Row sheet (Rename, Move its treatments, Archive / Delete / Restore), "Move {name} to…" sheet with Now / Current, "Rename “{name}”" with the board helper, New category tertiary + plus, error Banner with retry. Con |
| NG-ST- | fixed | cc06043 | fixed — (a) IntField for whole numbers; (b) plurals; (c) clinic-zone dates; (d) STF-01 per role; (e) New opens an unsaved editor; (f) read-only notice for roles that can't edit categories (existing PermissionNotice copy) |
| NG-DOC-1 | partly fixed | NANO-13 phase 5 commit | partly fixed: prompts/12-qa-fix-pass.md and 13 are listed in prompts/prompt-manifest.json (`qa_prompts`, the runner's 12-prompt order is unchanged); qa/2026-10-10/STATUS.md has one row per round-1 ID and every round-2/3  |
| NG-DOC-2 | fixed | NANO-13 phase 5 commit | fixed — docs/development.md, README_START_HERE_FA.md, IMPLEMENTATION_STATUS.md, PROJECT_STATUS.md and REQUIREMENTS_TRACEABILITY.md now say the fonts are bundled and required; the 2026-10-06 font row in DECISIONS.md is ma |
| NG-DOC-3 | fixed | NANO-13 phase 5 commit | fixed — Rows describing shipped work rewritten or removed (Imagery, ACC-03, ACC-04/05, STF-03, the old STF-04 row); every Revisit cell that pointed at a finished prompt now names the real remaining dependency; this pass' |
| NG-DOC-5 | fixed | NANO-13 phase 5 commit | fixed — `npm run mock:load` (scripts/load-mock-data.mjs, Node only, idempotent) creates the same people and value as the QA script through the API; the role grant and the known gift code use dev-only routes `/v1/dev/staf |
| NG-DOC-6 | fixed | NANO-13 phase 5 commit | fixed — The three blank lines in DECISIONS.md and the empty row and two blank lines in qa/2026-10-10/DECISIONS.md are gone; scripts/check-md-tables.mjs (run by `npm run check` via release:audit) fails on a split table. |
| NG-DOC-7 | fixed | NANO-13 phase 5 commit | fixed — docs/docker.md and D-N12-C9 (both decision files) say Node 24.13 builds ship tz 2025b or 2025c, how to check (`node -p process.versions.tz`; this machine reports 2025c, so the brief's "2025b" is not universal), a |
| NG-DOC-9 | fixed | NANO-13 phase 5 commit | fixed — qa/2026-10-10/FIX-BRIEF.md: API-8 is "not a bug: documented deviation D-N12-A2 … confirmed in D-QA-12", WEB-4 and WP-29 are "partially fixed" with what was left. In this brief the round-3a lines that rested on th |

## Open questions and owner answers

| Question | Answer |
| --- | --- |
| Prices with or without cents (NG-FE-4) | D-QA-11: whole dollars without cents. |
| Promo codes applied in-app or check-only (API-8) | D-QA-12: check-only; API-8 stays a documented deviation (D-N12-A2). |
| BC time zone in tests (NG-X-1) | D-QA-13: follow the official tz data; tests never depend on BC winter time. |
| Resend invite / Give access again (ST-25) | D-QA-14: in scope; built in NANO-13 phase 1. |
| Questions raised during NANO-13 | `qa/2026-10-19/QA-QUESTIONS.md` (Q-3b-*, Q-4-*, Q-5-*), waiting for the owner. |
