# QA report: round 4 conformance gate (NANO-14)

Date: 2026-10-27. Method (D-QA-35/36): no app, emulator or device run; every checklist row was matched code-vs-board.
Per board the copy on the board (markup text, component attributes and the `renderVals()` strings of each state) was
extracted and looked up in the code (i18n, components, API templates and seed content, with `{placeholders}` matched
as variables); every string that didn't match was read by hand and either fixed, traced to server/sample data, or
traced to a `docs/deviations.md` row. Components, tokens, routes, NTF templates and the web pages were cross-checked
(below). Evidence in the checklist is file:line of the route and of the components rendering the board's copy.

## 1. Totals

| Result | Rows |
| --- | --- |
| PASS | 147 |
| DEVIATION | 402 |
| GATED (D-QA-15) | 46 |
| OWNER-CHECK | 21 |
| FAIL | 0 |
| UNCHECKED | 0 |
| **All rows** | **616** |

Conformance = (PASS + DEVIATION + GATED + OWNER-CHECK) ÷ all rows = 616 ÷ 616 = **100.0 %**.

DEVIATION rows by decision: D-QA-12 7, D-QA-17 8, D-QA-21 9, D-QA-22 7, D-QA-32 365, D-QA-34 6. A DEVIATION row is a board with a
still-true `docs/deviations.md` row (named in the row's Note); the other states of that board match it.

## 2. FIX-BRIEF status (qa/2026-10-20/FIX-BRIEF.md, 92 items)

All 92 are `fixed`; none partial, none blocked. The FIX-BRIEF status line is the full record.

| ID | Status | Test / evidence (short) |
| --- | --- | --- |
| R4-STF-1 | fixed | visits |
| NG-X-1 | fixed | notifications.test.ts:246 uses the summer instant 2027-06-24T16:00Z ('Thu 24 Jun, 9:00 am PT'); new scripts/c |
| NG-API-7 | fixed | web |
| NG-WP-6 | fixed | templates |
| R4-ACC-1 | fixed | notifications |
| R4-STF-10 | fixed | staffOps |
| R4-STF-11 | fixed | staffOps |
| R4-STF-12 | fixed | staffOps |
| R4-STF-13 | fixed | staffOps |
| R4-STF-14 | fixed | staff |
| N-DS-5 | fixed | staff |
| NG-DS-18 | fixed | readable |
| NG-ST-24 | fixed | ops |
| R4-DS-1 | fixed | StaffScreen |
| R4-DS-2 | fixed | staff |
| R4-DS-3 | fixed | components |
| N-DS-11 | fixed | staff |
| N-DS-9 | fixed | staffOps |
| NG-DS-9 | fixed | components |
| R4-DS-4 | fixed | staffOps |
| R4-DS-5 | fixed | staffOps |
| R4-DS-6 | fixed | components |
| R4-DS-7 | fixed | components |
| N-PAY-1 | fixed | wallet |
| N-PAY-2 | fixed | wallet |
| N-TRT-1 | fixed | TRT/OFR/SUP/CAR labels verified in round 4; ACC-09 / ACC-11 'Back' via R4-ACC-4. iOS: OWNER-DEVICE-CHECKS #11 |
| R4-PAY-1 | fixed | wallet |
| R4-PAY-2 | fixed | wallet |
| R4-TRT-1 | fixed | offerClock |
| R4-TRT-2 | fixed | discovery |
| N-ACC-15 | fixed | account |
| N-PAY-5 | fixed | payments |
| NG-BV-8 | fixed | booking |
| NG-ST-other | fixed | keys |
| R4-ACC-2 | fixed | delete.tsx confirm: onRequested(token) (switches to ACC-10) before signOut(), so the sign-in gate never rende |
| R4-ACC-3 | fixed | web |
| R4-ACC-4 | fixed | en.ts 'common.back'; ACC-09 code step Stack.Screen headerBackTitle 'Back'; legal/[doc] (ACC-11) headerBackTit |
| R4-BKG-1 | fixed | booking |
| R4-BKG-2 | fixed | components |
| R4-BKG-3 | fixed | components |
| R4-BKG-4 | fixed | how-it-works.tsx and fresha.tsx headerBackTitle 'Back' inside the booking modal. iOS: OWNER-DEVICE-CHECKS #17 |
| R4-BKG-5 | fixed | VisitGate headerless(visit) + footerVariant: the header hides (and topInset applies) only for the cancelled r |
| R4-BKG-6 | fixed | booking |
| R4-ENT-1 | fixed | format |
| R4-ENT-2 | fixed | home.tsx styles.section drops marginTop (only the Screen's 20 gap above the concern chips). Visual: SCREEN-CH |
| R4-ENT-3 | fixed | booking |
| R4-ENT-4 | fixed | auth-flow |
| R4-PAY-10 | fixed | D-N13-18 (DECISIONS.md and qa/2026-10-19/DECISIONS.md) no longer claims WAL-01 package / WAL-02/03/04 ledger |
| R4-PAY-11 | fixed | wallet |
| R4-PAY-12 | fixed | WAL-04 picker footer: tertiary 'Keep the time' (closes, restores the gift's time, no request) / primary 'Save |
| R4-PAY-13 | fixed | components |
| R4-PAY-3 | fixed | wallet |
| R4-PAY-4 | fixed | card.tsx headerBackTitle t('pay.methods') 'Methods'. iOS native back title: OWNER-DEVICE-CHECKS #21. |
| R4-PAY-5 | fixed | wallet |
| R4-PAY-6 | fixed | wallet |
| R4-PAY-7 | fixed | wallet |
| R4-PAY-8 | fixed | wallet |
| R4-PAY-9 | fixed | wallet |
| R4-TRT-3 | fixed | discovery |
| R4-TRT-4 | fixed | TRT-05 hero PhotoFrame ratio '16 / 10' for every treatment. Visual: SCREEN-CHECKLIST TRT-05 view=standard. |
| R4-TRT-5 | fixed | TRT-02 empty 'See all treatments' uses router.dismissTo('/treatments') (back to the tab root). Device: OWNER- |
| R4-TRT-6 | fixed | TRT-04 concern chips and category/compass rows use router.navigate (reuse the existing tabs). Device: OWNER-D |
| R4-TRT-7 | fixed | Screen gap: TRT-01 20, TRT-02 10 (card list gap 10), TRT-04 body 8, SUP-01 14, SUP-04 12. Visual: SCREEN-CHEC |
| R4-STF-2 | fixed | components |
| N-SEL-7 | fixed | staffOps |
| N-STF-23 | fixed | staffOps |
| NG-ST-21 | fixed | staffOps |
| R4-SEL-1 | fixed | staffOps |
| R4-SEL-3 | fixed | staff |
| R4-STF-3 | fixed | staff |
| R4-STF-4 | fixed | staff |
| N-SEL-15 | fixed | staffOps |
| N-SEL-17 | fixed | staff |
| N-SEL-19 | fixed | STF-40 Badge sample 'Sample answers · clinic to approve'; phones show the FAQBlock first, tablets in the asid |
| N-SEL-2 | fixed | STF-32 keeps no eye (BKG-05 gated, deviations row 'STF-32 no Preview eye'); STF-34 via R4-SEL-1; header eyes |
| R4-SEL-10 | fixed | 'push.noAudience' drops 'or send in Inbox only'; deviations Copy review row 'STF-35 no audience'. |
| R4-SEL-11 | fixed | ops |
| R4-SEL-12 | fixed | STF-17 title t('stf.giftCards') 'Gift cards'. |
| R4-SEL-13 | fixed | professionals/[id]: photo + consent in the aside on two columns, after Profile (before Services performed) on |
| R4-SEL-4 | fixed | staffOps |
| R4-SEL-5 | fixed | ops |
| R4-SEL-6 | fixed | staffOps |
| R4-SEL-8 | fixed | round3 |
| R4-SEL-9 | fixed | staffOps |
| R4-STF-5 | fixed | staffOps |
| R4-STF-6 | fixed | staff |
| R4-STF-7 | fixed | components |
| R4-STF-8 | fixed | components |
| R4-STF-9 | fixed | components |
| NG-DOC-1 | fixed | prompts 12, 13, 14 tracked (git add -f) and listed in prompt-manifest.json qa_prompts; PROJECT_STATUS, IMPLEM |
| NG-DOC-3 | fixed | STF-16 / STF-04 rows cite D-QA-21 / D-QA-22 (Revisit —); rows rewritten with their items this round (HOM-02, |
| NG-DOC-9 | fixed | qa/2026-10-19 statuses updated (NG-X-1, N-DS-5, N-DS-11, N-DS-9, NG-DS-18); every round-4 status names its te |

## 3. Commands run and output tails

- `npm run check` after each phase (phases 1–4: green; logs in `node_modules/.cache/nano13/check4.log`), and after the gate fixes:

```
 Test Files  15 passed (15)
      Tests  215 passed (215)
Test Suites: 45 passed, 45 total
Tests:       430 passed, 430 total
Generated by `node scripts/audit-coverage.mjs`. Requirements: 164 IDs, 164 traced. Routes: 108, 0 missing.
No secrets found in 1639 tracked files.
Decision tables are continuous.
No winter Vancouver wall times in tests.
exit 0
```

- Copy check, evidence and cross-check scripts (local, not committed): `gate.py`, `evidence.py`, `fill.py`, `xcheck.py`, `tokcheck.mjs` in `node_modules/.cache/nano13/`.

## 4. Tests added in the gate pass

- api `ops.test.ts`: STF-05 row subtitle "summary · 1 Nov – 30 Nov" and `range`; STF-24 `lateRule` "Inside the free-change window (48 h)" / `lateRuleDetail`.
- mobile `staffOps.test.tsx`: "STF-05: the calendar is a month grid with a badge per campaign in that month"; STF-25 gift row "Balance $100".
- mobile `discovery.test.tsx`: "TRT-02 empty: the body names the filters that together match nothing".
- Phase 1–4 tests are named in each FIX-BRIEF status line (section 2).

## 5. Cross-checks

### Design-system components → RN

| DS component | RN counterpart | Screens using it |
| --- | --- | --- |
| AccountMatch | apps/mobile/src/components/Auth.tsx | 1 |
| AppointmentPass | apps/mobile/src/components/Booking.tsx | 5 |
| ApprovalItem | apps/mobile/src/staff/Governance.tsx | 2 |
| AreaPicker | apps/mobile/src/components/Booking.tsx | 1 |
| AsyncStatus | apps/mobile/src/components/Status.tsx | 11 |
| AuditEntry | apps/mobile/src/staff/Governance.tsx | 5 |
| Badge | apps/mobile/src/components/Badge.tsx | 29 |
| Banner | apps/mobile/src/components/Banner.tsx | 68 |
| BookingStepper | apps/mobile/src/components/Booking.tsx | 6 |
| BookingSummary | OrderSummary (components/Payment.tsx:77) on PAY-01; STF-25 summary in staff/ValueFinder.tsx | 0 |
| Button | apps/mobile/src/components/Button.tsx | 88 |
| Card | apps/mobile/src/components/Card.tsx | 16 |
| CareTimeline | apps/mobile/src/components/Discovery.tsx | 2 |
| Chip | apps/mobile/src/components/Field.tsx | 21 |
| ConfirmDialog | apps/mobile/src/components/Overlay.tsx | 4 |
| ConsentRow | apps/mobile/src/components/Auth.tsx | 3 |
| CreditRow | apps/mobile/src/components/Wallet.tsx | 2 |
| DateTimeRange | apps/mobile/src/components/StaffKit.tsx | 4 |
| Dialog | apps/mobile/src/components/Overlay.tsx | 15 |
| EditConflict | apps/mobile/src/components/StaffKit.tsx | 1 |
| EmptyState | apps/mobile/src/components/Status.tsx | 22 |
| FAQBlock | apps/mobile/src/components/Discovery.tsx | 3 |
| FormSection | apps/mobile/src/components/StaffKit.tsx | 11 |
| GiftCard | apps/mobile/src/components/Wallet.tsx | 5 |
| GiftDesignPicker | apps/mobile/src/components/Gift.tsx | 2 |
| Icon | apps/mobile/src/components/Icon.tsx | 10 |
| IconButton | apps/mobile/src/components/Button.tsx | 8 |
| ImagePicker | apps/mobile/src/components/StaffKit.tsx | 2 |
| ListRow | apps/mobile/src/components/Card.tsx | 39 |
| Logo | apps/mobile/src/components/Logo.tsx | 6 |
| MemberStatus | apps/mobile/src/components/Wallet.tsx | 1 |
| OTPInput | apps/mobile/src/components/Auth.tsx | 1 |
| OfferCard | apps/mobile/src/components/Discovery.tsx | 4 |
| PackageBalance | apps/mobile/src/components/Wallet.tsx | 2 |
| PaymentMethodRow | apps/mobile/src/components/Payment.tsx | 1 |
| PermissionNotice | apps/mobile/src/components/Staff.tsx | 2 |
| PhotoFrame | apps/mobile/src/components/Status.tsx | 6 |
| PriceTag | apps/mobile/src/components/Status.tsx | 3 |
| ProviderCard | app/pay/provider.tsx (provider Sheet, PAY-03) | 0 |
| PublishState | apps/mobile/src/staff/Governance.tsx | 2 |
| QueueItem | apps/mobile/src/components/StaffKit.tsx | 3 |
| RatingSummary | apps/mobile/src/components/Discovery.tsx | 1 |
| ReorderList | apps/mobile/src/components/StaffKit.tsx | 3 |
| RoleBadge | apps/mobile/src/components/Badge.tsx | 2 |
| ScreenBookingReview | composite board, built as /book/* screens (BKG-05 gated, D-QA-15) | 0 |
| ScreenGuestHome | composite board = app/(tabs)/home.tsx (Main) | 0 |
| ScreenReturningHome | composite board = app/(tabs)/home.tsx (HOM-02/03) | 0 |
| ScreenStaffApprovals | composite board = app/staff/approvals/index.tsx | 0 |
| ScreenTreatmentDetail | composite board = app/treatments/[id].tsx | 0 |
| ScreenWallet | composite board = app/(tabs)/wallet.tsx | 0 |
| SearchField | apps/mobile/src/components/Discovery.tsx | 9 |
| SegmentedControl | apps/mobile/src/components/Field.tsx | 15 |
| ServiceBasket | apps/mobile/src/components/Booking.tsx | 1 |
| ServiceCard | apps/mobile/src/components/Discovery.tsx | 3 |
| SettingRow | apps/mobile/src/components/StaffKit.tsx | 3 |
| Sheet | apps/mobile/src/components/Overlay.tsx | 9 |
| SimpleTextEditor | apps/mobile/src/components/StaffKit.tsx | 7 |
| Skeleton | apps/mobile/src/components/Status.tsx | 51 |
| StaffBar | apps/mobile/src/components/Staff.tsx | 1 |
| StatTile | apps/mobile/src/components/StaffKit.tsx | 3 |
| SupportContext | apps/mobile/src/components/Discovery.tsx | 4 |
| Switch | apps/mobile/src/components/Field.tsx | 13 |
| TabBar | apps/mobile/src/components/Chrome.tsx | 1 |
| TextField | apps/mobile/src/components/Field.tsx | 34 |
| TimeSlotGrid | BKG-03 only, gated (D-QA-15) | 0 |
| Toast | ToastProvider / useToast (components/Overlay.tsx) | 0 |
| TopBar | native stack header + navigation/HeaderBack.tsx (iOS/Android), brand fonts via screenOptions | 0 |
| WalletPayButton | apps/mobile/src/components/Payment.tsx | 1 |

### tokens.json ↔ packages/design-tokens

141 values compared (primitives; every semantic colour in light and dark; spacing, radius, size, duration, opacity):
all equal. `space-0-5` is key `'0-5'`; opacity lives in `packages/design-tokens/src/local.ts` (0.4 / 0.08).
Hard-coded hex left in components: only the Apple Pay / Google Pay button's platform black/white
(`components/Payment.tsx`, deviation "WalletPayButton"); the gift face white now uses `primitive['porcelain-0']`.

### Routes

`design-system/export/routes.json`: 108 routes; 99 exist as app routes. Not built, by decision: `/book/time`,
`/book/details`, `/book/review`, `/book/result`, `/book/basket`, `/visits/[id]/reschedule` (in-app booking, D-QA-15 / D33);
`(dialog) archive / delete / restore` is the STF-39 ConfirmDialog inside the lists; the two `https://app.nanobeautystar.com/…`
pages are served by the API (`apps/api/src/web/routes.ts`). Board hrefs resolve to these routes.

### NTF templates (apps/api/src/notifications/templates.ts)

NTF-01…12 push/inbox title and body, SMS and email subject/CTA match the boards with names, times, amounts and links
as variables; the "[short link]" is the app link domain (deviation "NTF boards [short link]"). NTF-04 says the deposit
"follows the clinic's policy" instead of "is now clinic credit" (deviation "NTF-04 deposit outcome", truth first).

### WEB-01…04 (apps/api/src/web/**)

Pages, copy and type match: `ty()` reads the typography tokens; fonts are Fraunces-Light/Regular and Sora
Regular/Medium/SemiBold with only the generic keyword as fallback (D-QA-37, Q-R4-1); no address bar (D-QA-26);
Sample badge (D-N13-19).

### Earlier rounds: 20 spot-checks (fixed items, confirmed in code)

| Round | ID | Where |
| --- | --- | --- |
| 3 | NG-DS-3 | components/Wallet.tsx:288 (`top` row stretch) |
| 3 | N-STF-12 | staff/ValueFinder.tsx:40 (lookup "$100 of $100 · for …") |
| 3 | N-STF-8 | app/staff/taxonomy.tsx:67 (Move its treatments) |
| 3 | NG-ST-22 | app/staff/campaigns/index.tsx (template prefill) |
| 3 | N-BKG-9 | docs/deviations.md "VIS-05 refund rows" |
| 3 | N-PAY-8 | payments/InstrumentView.tsx:162 ("Session n") |
| 3 | N-TRT-5 | app/support/ask/index.tsx:102 (no-reply-time sentence) |
| 3 | NG-API-4 | apps/api/src/account/routes.ts:164 (requireOnboarded) |
| 3 | N-STF-17 | i18n "Nothing waiting" (Today) |
| 3 | N-STF-22 | i18n "Search messages" (Inbox) |
| 3 | NG-WP-11 | i18n/format.ts:40 (clinicDayTime) |
| 3 | N-DS-1 | components/Reveal.tsx:9 (rise 8, ease-enter) |
| 3 | N-ACC-15 | app/account/delete.tsx:6 (BackHandler) |
| 3 | NG-BV-12 | migrations/0014 (question reference) |
| 3 | NG-FE-14 | app/auth/code.tsx:24 (no challenge → /auth/phone) |
| 3 | N-TRT-8 | i18n "Clinic to write" (care sample) |
| 3 | NG-WP-14 | i18n "your gift card" (WAL-12 help) |
| 3 | N-PAY-3 | app/pay/status.tsx:32 (no top bar) |
| 3 | N-PAY-6 | app/(tabs)/wallet.tsx:20 (guest Account button) |
| 3 | NG-DOC-2 | docs/development.md, PROJECT_STATUS.md |

## 6. Deviations used (docs/deviations.md)

84 deviation rows are cited by checklist rows; each row names its decision (owner D-QA-* where one exists,
otherwise D-QA-32 "closest truthful version / data doesn't exist / no board state" with the reason in the row).
Gate-pass changes to the list: TabBar label weight (now Sora-Medium as on the board), BKG-08 stepper (stale: the
board has none) and the old STF-05 list calendar were removed; HOM-02 greeting, TRT-02 empty sentence, BKG-12
ConsentRow, OFR-01 now follow the board or say why not; new Copy review rows: STF-28, STF-18, STF-17, STF-24, STF-34,
STF-33, STF-42, STF-06/TAB-02, BKG-08 "Backup path".

- ACC-01 Booking policy
- ACC-02
- ACC-03
- ACC-04 icons
- ACC-06 Consents
- ACC-07
- ACC-08
- ACC-10
- AUT-01/02 short waits
- AUT-03 
- AUT-03 → AUT-07 order
- AUT-03, AUT-04 Back
- AUT-05…07 without the old app
- AUT-08 expired
- BKG-01 basket total
- BKG-08 prefill
- BKG-09 
- BKG-12
- ENT-02, ENT-03 
- ENT-04 timing
- HOM-01 concern chips
- HOM-02 / HOM-03 signed-in Home
- NTF-04 deposit outcome
- OFR-01 paused
- OFR-03
- PAY-01 deposit state
- PAY-02 card form
- PAY-03 sheet
- PAY-06/07 
- PAY-08
- PAY-09
- STF-01
- STF-01 
- STF-03
- STF-03 / STF-40 preview
- STF-04
- STF-05 calendar
- STF-06 / STF-20 / STF-35 dates
- STF-06 / TAB-02 extra fields
- STF-06 eligible items
- STF-08 
- STF-09
- STF-12
- STF-13/38
- STF-14 
- STF-16
- STF-17 helpers
- STF-18 actions
- STF-23 Today
- STF-24 hand-off mode
- STF-25 done
- STF-27 Messages
- STF-28 match review
- STF-30 other channels
- STF-31 / STF-39 new copy (NANO-14)
- STF-32 / TAB-05 extra sections
- STF-32 booking mode
- STF-33 policy rows
- STF-34 Home layout
- STF-36
- STF-37
- STF-38 toasts and invite dialog
- STF-41
- STF-42
- SUP-03 
- SUP-04 / SUP-05
- TRT-02 empty category
- TRT-03 price filter
- TRT-05 
- TRT-07 photo
- VIS-01 cancelled visits
- VIS-02 late banner
- VIS-05 body
- VIS-06 request composer
- VIS-07 Receipt / Aftercare
- WAL-01
- WAL-03 / WAL-07 
- WAL-04 sender
- WAL-05
- WAL-07
- WAL-09
- WAL-11 / WEB-01
- WAL-13 / WAL-08 preview
- WEB-03/04

## 7. Questions and answers

| ID | Question | Answer |
| --- | --- | --- |
| Q-R4-1 | Web pages: which fallback after the brand font? | Brand font then only the generic keyword (serif / sans-serif); D-QA-02 stands. Owner, 2026-10-27 (D-QA-37). |

## 8. Remaining risks

- Nothing was run on a device (D-QA-35). Layout at real pixel sizes, iOS back labels, sheet/modal timing, keyboard,
  motion and the tablet aside are the owner's checks: `qa/2026-10-20/OWNER-DEVICE-CHECKS.md` (37 rows).
- The copy check is string-based: element order, spacing and icon choice were read per board, not measured.
- DEVIATION rows are board-level: a state of a board with a deviation row is counted as DEVIATION even where that
  state matches the board exactly.
- Content (clinic copy, photos, prices, policies) is still sample; real data may change line lengths and layout.
- External blockers unchanged: payment provider, SMS/email/push vendors, Fresha read-back, store accounts, hosting, legal text.
