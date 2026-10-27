# Round 4 verification of the round 3 fix brief (20 Oct 2026, code `27f66de`)

Each round 3 item, the status the team wrote, and what the code shows. Verdicts: verified-fixed · partially-fixed · regressed · accepted-not-a-bug (owner decision).

| ID | Team status | Verdict | Evidence / what is left |
| --- | --- | --- | --- |
| DS-12 | partially-fixed (round 1) | verified-fixed | STF-03 header now uses EditorHeader → PublishState (app/staff/services/[id]/index.tsx:87, staff/EntityEditScreen.tsx:22-38); ApprovalItem diff panel done (N-DS-8). |
| DS-21 | partially-fixed (round 1) | partially-fixed | See NG-DS-9. |
| ISSUE-2 | regressed (round 1) | verified-fixed | Gift grid regression fixed with NG-DS-1 (apps/mobile/src/components/Gift.tsx:47, grid.ts:8-12). |
| N-ACC-1 | fixed | verified-fixed | apps/api/src/notifications/templates.ts:206-235,312-332 renderChannels gives push/sms/email subject+body+cta per template; dispatch.ts:68-76 sends channel-specific data (text / subject, body, cta). Notification + template vitest suites pass (37 tests). |
| N-ACC-13 | fixed | verified-fixed | app/account/notifications.tsx:101-113 surface card (radius.md = 14, 1px line border, 16 pt sides, hairline dividers); :116 caption from settings.quietHours via quietHoursLabel. |
| N-ACC-14 | fixed | verified-fixed | app/account/delete.tsx:144-150 ACC-08 Continue in Screen footer; :91-122 ACC-09 Delete my account + Keep my account in the footer via CodeStep submit.layout. |
| N-ACC-15 | fixed | partially-fixed | Android hardware Back on ACC-10 still pops the screen back to the signed-out Privacy screen: gestureEnabled doesn't block it, and nothing calls usePreventRemove or BackHandler there (delete.tsx:243-248). |
| N-ACC-16 | fixed | verified-fixed | app/legal/[doc].tsx:37 titleMd (serif, inkDisplay by default, theme/Text.tsx:20), :41 body, :54 space-between. |
| N-ACC-18 | fixed | verified-fixed | app/account/index.tsx:109 value t('acc.staffValue') = 'Staff' (en.ts:1081). |
| N-ACC-6 | fixed | verified-fixed | templates.ts:49,52,186-191: NTF-03 adds 'Your deposit carries over.'; NTF-04 'Your {service} visit is cancelled.' plus the deposit amount 'follows the clinic’s policy'. The missing 'See your credit' is an acceptable truth-first deviation (docs/deviations.md:105, D-N13-04). |
| N-ACC-7 | fixed | verified-fixed | By design, a second real move inside 24 h is not pushed (ponytail comment at visits/routes.ts:212). |
| N-BKG-10 | not a bug (D-QA-24) | accepted-not-a-bug | Owner decision D-QA-24 (qa/2026-10-19/DECISIONS.md:66); deviations.md:114; visits/[id]/index.tsx Aftercare only for completed, no Receipt row. |
| N-BKG-2 | fixed | verified-fixed | (tabs)/visits.tsx:30 uses t('home.bookShort') = 'Book'. |
| N-BKG-5 | fixed | verified-fixed | (tabs)/visits.tsx:189-191 'No past visits' / 'Visits you’ve had show up here.' (en.ts:989-990); deviations.md:113. |
| N-BKG-6 | fixed | verified-fixed | service.tsx:39 `several` = 2+ lines; caption :82-86 and browse link :162 only when not several; ServiceBasket :90-97 only when several, no onRemove (compact). |
| N-BKG-7 | fixed | verified-fixed | service.tsx:116-119 caption 'No treatments match “{q}”' (en.ts:1078) instead of the empty box. New copy without a deviations row (R4-BKG-6). |
| N-BKG-9 | fixed | verified-fixed | docs/deviations.md:115 'VIS-05 refund rows' row added (D-N13-18); reason matches PAY 05 / D33 — reasonable. |
| N-DS-1 | fixed | verified-fixed | components/Reveal.tsx (opacity + 8pt, duration-reveal/state, ease-enter; reduced 80 ms linear, no rise) used by AsyncStatus keyed on state (Status.tsx:102), Banner (Banner.tsx:42), TRT-02 list, OFR-04 ended, PublishState; OfferCard "· n h left" in the last day, absolute under Reduce Motion (Discovery.tsx:92-124). Tab/chip fills instant = documented (deviations.md:15, D-N13-14, accepted). |
| N-DS-10 | fixed | verified-fixed | app/staff/push.tsx:124-156,197-228 audience SegmentedControl, When Now/Schedule, notification-style preview (32px tile, "Nano Beauty · now"), FooterRow Save draft / Schedule. |
| N-DS-11 | fixed | partially-fixed | Aside StatTiles are stacked one per row (styles.asideTiles :227) instead of the board's 3-column grid inside a card; header labels are caption-strong, board uses overline; table radius lg (20) vs 14 (md). Empty-box bug: R4-DS-7. |
| N-DS-2 | fixed | verified-fixed | For BKG-09: fresha-return.tsx:89-92 haptics.confirmed() once (buzzed ref) on confirmed/notvisible. |
| N-DS-3 | fixed | verified-fixed | approvals/[id].tsx:84-124 Request changes/Approve in card, rejecting = Reason for changes + Cancel + destructive Send back, badge changes in place with Published / Sent back banner, buttons lock (:81) |
| N-DS-4 | fixed | verified-fixed | components/Staff.tsx:38-90 tablet: title row with right-aligned "Signed in as", padding top 16 / sides 32. |
| N-DS-5 | fixed | partially-fixed | TAB-01 (app/staff/services/[id]/index.tsx:87) still passes EditorHeader as headerRight on tablets too, so state/saved/eye sit in the form column, not the aside card. The eye is IconButton size "sm" (32 visual) where TAB-01..04 use the 48 outline IconButton (EntityEditScreen.tsx:35). Narrow-tablet side effect of the fixed 360 column: R4-DS-1. |
| N-DS-6 | fixed | verified-fixed | Minor: TAB-03 preview has no Sample badge (board sample=yes). ImagePicker legacy-photo state: R4-DS-5. |
| N-DS-7 | not a bug | accepted-not-a-bug | D-QA-02 (owner: brand fonts everywhere) outranks the README's system-font label; D-N13-15 + docs/deviations.md:108 record the drawn button until the provider SDK. apps/mobile/src/components/Payment.tsx:164-165. |
| N-DS-8 | fixed | verified-fixed | staff/Governance.tsx:97-129 surface-muted diff panel radius.sm padding 12, 'Second approval' shield-check badge when risk |
| N-DS-9 | fixed | partially-fixed | Rows are still TextField/Switch, not SettingRow: no value rows with chevron ("Booking mode · Hand-off", "Late cancel or no-show · Keep as credit"), no steppers ("48 h", "10 min"), Card shows as a "Always on" lock Switch rather than SettingRow locked; the board badge copy is "Sample values until the clinic confirms (A1–A8)" (rules.tsx:216-218 shows plain "Sample"). |
| N-ENT-2 | fixed | verified-fixed | Package subtitle ('Underarm, 6 sessions') left out by deviations.md:27 — see R4-ENT-3. |
| N-ENT-3 | fixed | verified-fixed | home.tsx:260-295 tinted row (surfaceTint, radius.md 14, padding 12/16, gap 12), calendar-check 20 + body strong 'Before your visit: {n} steps' (singular variant) + caret-right 20, opens /care/[visitId] with back 'Home'. |
| N-ENT-4 | fixed | verified-fixed | home.tsx:110-113 bell IconButton 'Messages' with badge={unread>0} -> /account/inbox, then tonal Account; row gap space1 (4). |
| N-ENT-5 | fixed | verified-fixed | home.tsx:138 inapp eyebrow t('pass.nextVisit') = 'Next visit' (en.ts:1071); handoff 'Booked in Fresha'. |
| N-PAY-1 | fixed | partially-fixed | PAY-09 opened from PAY-05 'View receipt' after a card or Klarna payment is not the stack root, so it has no 'Wallet' back and the native back returns to a stale PAY-01 ('This is already paid.'); see R4-PAY-1. |
| N-PAY-2 | fixed | partially-fixed | The Sheet has no Close (x) IconButton (no onClose passed, components/Overlay.tsx:126) and the body text is inkMuted instead of ink; see R4-PAY-3. |
| N-PAY-3 | fixed | verified-fixed | apps/mobile/src/app/pay/status.tsx:33 headerShown:false; Result() puts actions in the Screen footer with 96 pt top padding (:48-54, :209); PAY-04 centred (:199-205). |
| N-PAY-4 | fixed | verified-fixed | apps/mobile/src/app/pay/card.tsx:45-62, 86, 100, 137-148: requires_action keeps the form, info Banner replaces the secure note, Pay button busy 'Paying…', polls 2 s, hands to status after a result or 30 s (D-N13-20). |
| N-PAY-5 | partly fixed | partially-fixed | Package rows keep the package name / 'Use by {date}' (no 'Underarm · use by …'); recorded as docs/deviations.md:116 because the instrument contract has no area/detail line. Reasonable; acceptable as a documented deviation. |
| N-PAY-6 | fixed | verified-fixed | apps/mobile/src/app/(tabs)/wallet.tsx:19 Account IconButton in every state (guest goes to /account behind SignInGate, same as Home/Visits). |
| N-PAY-7 | fixed | verified-fixed | apps/mobile/src/app/(tabs)/wallet.tsx:91 savedAtLabel 'today, 9:41 am' (i18n/format.ts:69-72); :95 reconciling banner only when no CreditRow reconciles; :124 history group in the empty state only when sent gifts exist. |
| N-PAY-8 | fixed | verified-fixed | D-N13-18 in DECISIONS.md still says WAL-02/03/04 rows show no treatment or professional (stale; see R4-PAY-10). |
| N-PAY-9 | fixed | verified-fixed | apps/mobile/src/app/wallet/gift/value.tsx:21-26 starts on defaultGiftCents (presets[1], payments/giftDraft.ts:56-59) like WAL-13 (design.tsx:14); :44-45 preview shows the typed value; :89-92 live error disables Continue. |
| N-SEL-1 | fixed | verified-fixed | apps/mobile/src/staff/EditorChrome.tsx:97-106 liveNote (packages/[id].tsx:97, professionals/[id].tsx:35); faq.tsx:59-63 "These answers are live"; pkg.missingTitle "Some details are missing" + "Fix {count} fields…". |
| N-SEL-10 | fixed | verified-fixed | apps/mobile/src/app/staff/professionals/[id].tsx:47-51,69 board warning banner (no pronoun, D-N13-34), "Photo consent on file"/"Signed form…", "Show in the app"/detail, "Short bio" (en.ops.ts:115-118,509-510). |
| N-SEL-11 | fixed | verified-fixed | apps/mobile/src/app/staff/settings/clinic.tsx:82-89 Phone + Text line side by side; saved at :64. |
| N-SEL-12 | fixed | verified-fixed | All payment-method rows say "Changed" when any one changes (R4-SEL-8). |
| N-SEL-13 | fixed | verified-fixed | apps/mobile/src/app/staff/policies/index.tsx:10-12 intro; policies/[id].tsx:66-70 Sample text warning; :44 title "Policies"; en.ops.ts:125 label. |
| N-SEL-14 | fixed | verified-fixed | apps/mobile/src/app/staff/push.tsx:197-230 audience segments, Save draft, When Now/Schedule, scheduled Banner with Edit/Cancel (167-183), sent AsyncStatus (184-187), offline banner (162-166). Delivered-only sentence covered by deviations "STF-35 sent". |
| N-SEL-15 | fixed | partially-fixed | Still a list of edit Cards, not the board's two-column MediaTile grid (MediaTile exists in StaffKit.tsx but isn't used here); the uploading state is a Banner, not the ImagePicker tile. |
| N-SEL-16 | fixed | verified-fixed | apps/mobile/src/app/staff/reports.tsx:32,61-64 per-period empty sentence; 72-84 one "Campaign results" group with "Not measured" and "{code} × {uses}". |
| N-SEL-17 | partly fixed | partially-fixed | Left (team): roles of an invite can't be edited. Also: the removed Banner is tone neutral (:79) where the board uses info, and roles are Switches instead of the board's ConsentRow checkboxes. |
| N-SEL-18 | not a bug | accepted-not-a-bug | Owner decision D-QA-19 (qa/2026-10-19/DECISIONS.md:61); deviations row "STF Editors archive" (docs/deviations.md:123). |
| N-SEL-19 | fixed | partially-fixed | The badge is the generic SampleBadge "Sample" (faq.tsx:54-58, en.ts:1091), not the board's "Sample answers · clinic to approve" (faq.sample, en.ts:489, still unused). On phones the FAQBlock preview is in `aside`, so it renders after the editor instead of first. |
| N-SEL-2 | fixed | partially-fixed | STF-32 has no eye (rules.tsx:208, board links BKG-05); STF-34 renders the header twice (R4-SEL-1). |
| N-SEL-20 | fixed | verified-fixed | apps/mobile/src/app/staff/import/index.tsx:67-78,88-94,113-117 heading, file-arrow-up row + Change, matched badges, warning "Duration isn’t matched". |
| N-SEL-21 | fixed | verified-fixed | apps/mobile/src/app/staff/import/review.tsx:44,80-91,105-109,145 back "Columns", reference on AsyncStatus, single "Resolve n duplicates" footer, rows open STF-03. |
| N-SEL-3 | fixed | verified-fixed | Row layout still differs (R4-SEL-7). |
| N-SEL-4 | fixed | verified-fixed | apps/mobile/src/app/staff/packages/index.tsx:34-36 empty/archivedNote board copy; apps/api/src/staff/entities.ts:109-113 "Archived {d} · {n} owners still using it". |
| N-SEL-5 | fixed | verified-fixed | apps/mobile/src/app/staff/packages/[id].tsx:103-139 Treatment / Sessions and price (Regular value helper, Saving shown) / Validity / Terms / Photo; "On sale" kept per D-QA-21. |
| N-SEL-6 | fixed | verified-fixed | apps/mobile/src/staff/useSettingsSave.ts:99-101 offline read-only from the start; gift-cards/settings.tsx:64 "Save settings", :103 locked Expiry; apps/api/src/staff/ops.ts:143 "New purchases use these settings." |
| N-SEL-7 | fixed | partially-fixed | The void row reads "Void" (en.ops.ts:153) instead of the board's "Void card". |
| N-SEL-8 | fixed | verified-fixed | apps/mobile/src/app/staff/promo-codes/[id].tsx:84,141-150 percent error; :107-116 code editable while new with "Already used by …"; en.ops.ts:106,110-111 labels; apps/api/src/staff/entities.ts:261-268 "expired". |
| N-SEL-9 | fixed | verified-fixed | apps/api/src/staff/entities.ts:321-326 "[Title to confirm] · n services", phase paused; professionals/index.tsx:106 footnote. |
| N-STF-1 | fixed | verified-fixed | docs/deviations.md STF-01 row still says 'there is no FAQ tile' (R4-STF-14). |
| N-STF-10 | fixed | verified-fixed | Off state also shows the 'Nothing is waiting.' EmptyState that the board doesn't have (R4-STF-13). |
| N-STF-11 | fixed | verified-fixed | Confirm dialog body has no change line (R4-STF-12). |
| N-STF-12 | fixed | verified-fixed | ValueFinder.tsx:179-186 SearchField with onSubmit; :29-35 value rows; :236 hand-coins |
| N-STF-13 | fixed | verified-fixed | Governance.tsx:173-174 itemName from server, slug only as fallback; routes.ts:686 itemName |
| N-STF-14 | fixed | verified-fixed | team/index.tsx:73-78 RoleBadge per role, warning 'Invited', :69 'invited {date}', :82-85 error Banner with Try again |
| N-STF-15 | fixed | verified-fixed | staff/api.ts:20-24 + section.ts pass the tried section; denied.tsx:19 StaffBar title = section, :21 tertiary fullWidth 'Back to staff home' |
| N-STF-16 | fixed | verified-fixed | i18n/index.ts:12-15 Intl.PluralRules picks '.one' keys; audit.tsx:34 'Last 24 hours'; .one keys en.ts:398,456,461,493 / en.ops.ts:161,178,463,638 |
| N-STF-17 | fixed | verified-fixed | An empty ListGroup box still renders under it (R4-STF-8). |
| N-STF-18 | fixed | verified-fixed | requests/[id].tsx:90 Badge New primary, :94-98 'Booked in Fresha' + body, :99-107 compact AppointmentPass 'Current booking', :108-112 Request group with icons, :56-83 footer with Mark as done primary in hand-off, Decline + Call (phone) row |
| N-STF-19 | fixed | verified-fixed | customers/index.tsx:25 'Name or phone', :29-33 '{n} results', :39 'last visit {date}' clinic zone, :52-54 EmptyState magnifying-glass 'No one found' + body |
| N-STF-2 | fixed | verified-fixed | staff/EntityList.tsx:106-114, services/index.tsx:100-106, inbox/index.tsx:45-51 Chip rows with check; campaigns showFilters={false} (campaigns/index.tsx:107) |
| N-STF-20 | fixed | verified-fixed | Minor: Account row icon user-circle (board shield-check), Next icon calendar-check (board calendar-blank), subtitle lacks 'text on' (no SMS-consent field in the profile contract); 'Past visits' count capped by LIMIT 20 (R4-STF-11). |
| N-STF-21 | fixed | verified-fixed | match.tsx:47-52 'Same person?' + intro, :111-116 'Match these accounts' primary / 'Not the same person' tertiary, :96-103 'Kept separate' / 'Matched' banners |
| N-STF-22 | fixed | verified-fixed | Status chip reads 'Waiting on client' instead of the board's 'Waiting' (R4-STF-11). |
| N-STF-23 | fixed | partially-fixed | Still: Segmented label 'Send by' (board 'Reply by', en.ops.ts:232), 'Mark done' (board 'Mark as done', en.ops.ts:242); the failed banner always says 'The text didn’t go through' even when the failed reply was in-app or email (and then no fallback button) — en.ops.ts:673, inbox/[id].tsx:195. |
| N-STF-3 | fixed | verified-fixed | Sheet → confirm dialog chaining is likely broken on iOS and the sheet is full-screen on Android (R4-STF-2). |
| N-STF-4 | fixed | verified-fixed | services/index.tsx:81-97 footer Import list (file-arrow-up) + New (plus); campaigns/index.tsx:98-102; support-content/index.tsx:22-33; team/index.tsx:52-58 |
| N-STF-5 | fixed | verified-fixed | services/index.tsx:72-75 'Archived {date} · {n} visits kept', :130-134 restore caption under the list |
| N-STF-6 | fixed | verified-fixed | EditorChrome.tsx:102-106 danger banner with per-kind title and one sentence; fieldGap marks Duration (services/[id]/index.tsx:177), photo (:203), Ends (campaigns/[id]/index.tsx:212), eligible (:170); plural .one keys |
| N-STF-7 | fixed | verified-fixed | Eye opens the live customer page, not the draft (R4-STF-3). |
| N-STF-8 | fixed | verified-fixed | Editors now get a PermissionNotice instead of the board's editable list (R4-STF-4). |
| N-STF-9 | fixed | verified-fixed | campaigns/[id]/preview.tsx:36-50 'Preview as' Light/Dark/Large text via PreviewTheme (scale 1.3) |
| N-TRT-1 | fixed | partially-fixed | Not in the original screen list, but the same rule: the ACC-09 step runs in the delete route, so its back label reads 'Privacy' (board 'Back'), and ACC-11 opened from Account reads 'Account' (board 'Back'). Low; covered by R4-ACC-4. |
| N-TRT-2 | fixed | verified-fixed | apps/mobile/src/app/treatments/[id].tsx:223 topic=service.name; support/[article].tsx:43 topic=a.title; TRT-04 keeps general topic. |
| N-TRT-3 | fixed | verified-fixed | apps/mobile/src/(tabs)/treatments/list.tsx:194 knownName chips; treatments/[id].tsx:179 'Naz, Maria'; professionals/[id].tsx Book with knownName. |
| N-TRT-4 | fixed | verified-fixed | apps/mobile/src/app/support/index.tsx:79-84 caption inkMuted + 16 px map-pin. |
| N-TRT-5 | fixed | verified-fixed | apps/mobile/src/app/support/ask/index.tsx:101 and ask/sent.tsx:36 use the no-time sentences (D-N13-22, D-QA-31). |
| N-TRT-6 | fixed | verified-fixed | apps/mobile/src/app/support/[article].tsx:35-37,55 top rule + paddingTop 8, body strong heading. |
| N-TRT-7 | fixed | verified-fixed | apps/mobile/src/auth/flow.ts:19-32 carryDraft/takeDraft/cancelResume; app/auth/_layout.tsx:18-20 drops draft+returnTo when the modal closes signed out. |
| N-TRT-8 | fixed | verified-fixed | apps/mobile/src/app/care/[visitId].tsx:32-51 ContentGate on the catalogue (skeleton / error+retry); empty state only for a loaded service without steps. |
| NG-API-1 | fixed | verified-fixed | apps/api/src/wallet/routes.ts:1001-1004 unclaimed gift needs `code` (403 none, 409 wrong, hashCode normalises); ValueFinder.tsx:129 sends searched reference or typed 'Gift card code' (:249) |
| NG-API-10 | fixed | verified-fixed | apps/api/src/staff/entities.ts:755 years starts at 1 |
| NG-API-11 | fixed | verified-fixed | packages/contracts/src/wallet.ts:73 orderMethodsQuerySchema; content.ts:124 appliesTo regex (offer/service/package/category):<id>. |
| NG-API-2 | fixed | partially-fixed | The app hides Approve in hand-off mode (requests/[id].tsx:58), so 'approved' is unreachable and Mark as done from an open request sends nothing: the customer is never told. See R4-STF-1. |
| NG-API-4 | fixed | verified-fixed | account/routes.ts:275,292,326 use `onboarded`; wallet/routes.ts:883 requireOnboarded; platform/NotificationBridge.tsx:54-57 registers push only after sign-up. |
| NG-API-5 | fixed | verified-fixed | apps/api/src/wallet/routes.ts:1008,1017 toInstrument(row, …, STAFF, t): staff views carry no orderId/message (D-N13-02) |
| NG-API-7 | partly fixed | partially-fixed | Code steps are a single input, not the segmented OTPInput, and have no resend countdown (OTPInput resendIn). The gift face (routes.ts:112) has text 'Nano Beauty gift card' plus the reference instead of the DS GiftCard face (lockup, recipient 'Sara', status 'sent', Sample). Weight/letter-spacing drift is new finding R4-ACC-3. |
| NG-API-8 | fixed | verified-fixed | apps/api/src/wallet/routes.ts:997 refuses an unclaimed gift whose recipient_phone is the staff member's number |
| NG-API-9 | fixed | verified-fixed | apps/api/src/staff/ops.ts:110 card:false → 409; past / too-far push time → 409 per D-N13-08. |
| NG-BV-1 | fixed | verified-fixed | booking/summary.ts:31 bookableService(); book/service.tsx:33-36 and book/how-it-works.tsx:31-51 add a linked treatment only while live, send laser without areas to BKG-10, land on BKG-01 when nothing bookable is left; book/fresha.tsx:64-74 posts live lines only and :97-102 turns a 409 into the 'A treatment isn’t bookable right now' banner. booking tests pass (55/55). |
| NG-BV-10 | fixed | verified-fixed | fresha-return.tsx:88-96 notvisible clears hand-off + basket and invalidates visits like confirmed; leave() :103-107 invalidates; :159 'ret.notvisible.bodyNoTime' when checkAgainAt is null (en.ts:970). |
| NG-BV-11 | fixed | verified-fixed | apps/mobile/src/app/support/contact.tsx:44 OpenNowBanner after the card; content/clinic.ts isOpenNow returns null for empty weekly hours. |
| NG-BV-12 | fixed | verified-fixed | apps/mobile/src/app/support/contact.tsx:36-40 passes topic/reference/from; ask/index.tsx:95-99,68 shows 'About NB-…' and sends reference; ask/sent.tsx:15,26 Done → from. (SUP part only.) |
| NG-BV-13 | fixed | verified-fixed | Ask card and contact card still hidden while settings haven't loaded / failed (askBody null) — minor. |
| NG-BV-14 | fixed | verified-fixed | fresha.tsx:138-153 title 'Online booking isn’t set up yet' (en.ts:1060); body says 'Call the clinic to book.' only with a phone, else the Ask copy + 'Ask the clinic a question' action. |
| NG-BV-18 | fixed | verified-fixed | booking/visits.ts:44-49 pastRowState(): Done / Missed / Cancelled / hourglass 'Awaiting clinic'; (tabs)/visits.tsx:115-123. Owner D-QA-27; deviations.md:124. |
| NG-BV-3 | fixed | verified-fixed | visits/[id]/late-change.tsx:40-69 isLate() gates the late heading, ink body and outcome rows; early visits get 'Ask the clinic about your visit' + Change in Fresha. New copy has no deviations row (see R4-BKG-6). |
| NG-BV-4 | fixed | verified-fixed | book/service.tsx:79 and book/areas.tsx:58 render <BookingStepper steps={bookingSteps()} current={0}>; booking/summary.ts:10 names match the DS default (Service, Professional, Time, Details, Review); Booking.tsx stepper segments match .nb-stepper css. |
| NG-BV-5 | fixed | verified-fixed | navigation/modalClose.tsx:11-21 useModalClose() + headerOptions.ts:265-269 useIsStackRoot; used at how-it-works.tsx:67 and fresha.tsx:33. Device check (iOS swipe/Android back) still belongs to the QA gate. |
| NG-BV-6 | fixed | verified-fixed | (tabs)/visits.tsx:40-48 guest Sign in is the default (primary) Button; :27-33 fab only when signedIn. |
| NG-BV-7 | fixed | verified-fixed | (tabs)/visits.tsx:64,77-83 SegmentedControl lifted into SignedIn above NotSynced and Lists. (Its order relative to the offline banner is a new finding R4-BKG-1.) |
| NG-BV-8 | fixed | partially-fixed | `now` is frozen with useState at SignedIn's first mount ((tabs)/visits.tsx:65); the tab screen stays mounted, so after the app sits in the background (offline, no refetch) a visit that has started still shows as 'Next appointment' and the banner can say 'saved at 9:41 am' for yesterday. Recompute now on AppState 'active' / focus (useFocusEffect) instead. Confidence: Likely. |
| NG-BV-9 | fixed | verified-fixed | book/fresha-return.tsx:49-58 StatusScreen (headerless, button in Screen footer; notyet keeps the documented Close); visits/[id]/cancelled.tsx:18-36 headerShown false, both buttons in the footer. Footer styling differs from the board — new finding R4-BKG-2. |
| NG-BV-other | fixed | verified-fixed | apps/mobile/src/app/support/ask/index.tsx:92,100 titleMd heading + caption muted intro (SUP-04 part (f)). |
| NG-DOC-1 | partly fixed | partially-fixed | prompts/prompt-manifest.json:69-79 lists 12-qa-fix-pass.md and 13-qa-round-3-fix-pass.md but neither file exists anywhere in the repo (and /prompts/ is gitignored, .gitignore:43), so "prompt in the repo" is still not true. Android run still missing (QA gate). |
| NG-DOC-2 | fixed | verified-fixed | No stale "optional/system fallback" font text outside IMPLEMENTATION_DECISIONS.md:46 (protected source, overridden by D-QA-02 at DECISIONS.md:108). |
| NG-DOC-3 | fixed | partially-fixed | docs/deviations.md:121 (STF-16 "On sale") and :122 (STF-04 concerns) still say "Asked as Q-4-3/Q-4-4" with Revisit "Owner answer"; the owner answered (D-QA-21, D-QA-22): cite the decisions and set Revisit to "—". STF-03 row (:83) no longer mentions the TAB-01 text preview, so that preview is now an undocumented gap (R4-DS-2). |
| NG-DOC-5 | fixed | verified-fixed | scripts/load-mock-data.mjs + package.json:18 "mock:load"; dev-only routes per status. |
| NG-DOC-6 | fixed | verified-fixed | scripts/check-md-tables.mjs run by release:audit (package.json:19); `node scripts/check-md-tables.mjs` → "Decision tables are continuous." |
| NG-DOC-7 | fixed | verified-fixed | docs/docker.md:24-27 explains tz 2026c vs 2025b/c and `node -p process.versions.tz` (this machine: 2025b). |
| NG-DOC-9 | fixed | partially-fixed | New dishonest lines in qa/2026-10-19/FIX-BRIEF.md: NG-X-1 says vitest is green on node:22 tz 2026c, but 27f66de then added notifications.test.ts:246 which fails there; N-DS-5 says editors put the state/eye in the aside card, but TAB-01 does not; N-DS-11/N-DS-9/NG-DS-18 are "fixed" with the gaps listed above. The QA gate (SCREEN-CHECKLIST) is empty. |
| NG-DS-1 | fixed | verified-fixed | apps/mobile/src/components/Gift.tsx:47 useColumns(3, 8) exact width (components/grid.ts:8-12), no flexGrow; styles at Gift.tsx:93-101. |
| NG-DS-14 | fixed | verified-fixed | components/Auth.tsx:144-151,257-258 ConsentRow tag is a View (padding 0/space2, radius.xs, surfaceTint/onTint or surfaceMuted/inkMuted) in a wrapping row — matches .nb-consent__tag(.is-required). |
| NG-DS-17 | fixed | verified-fixed | components/Icon.tsx includes every icon these boards use (bell, lock, hourglass-medium, arrow-clockwise, seal-check, identification-card, calendar-check, calendar-plus, arrow-square-out, package, gift, wallet, phone, x, wifi-slash, user-circle, caret-right…). |
| NG-DS-18 | fixed | partially-fixed | Not adopted on my boards: STF-32 still uses Switch/TextField instead of SettingRow (rules.tsx:130-203); STF-36 is a Card list, not a MediaTile grid (media.tsx:72,112-180); STF-31 hours are outside a FormSection and closures are comma text, not DateTimeRange (clinic.tsx:93-125); STF-33 sections use plain multiline TextField, not SimpleTextEditor (policies/[id].tsx:72-75). |
| NG-DS-2 | fixed | verified-fixed | navigation/headerOptions.ts:10-19 stackHeader: title Sora-SemiBold 18 ink, back label Sora-Regular 15; used by app/_layout.tsx and app/auth/_layout.tsx:23 (AUT-02/03/04 headers). |
| NG-DS-3 | fixed | verified-fixed | apps/mobile/src/components/Wallet.tsx:291 styles.top has alignSelf:'stretch', so PackageBalance badges sit at the right edge. |
| NG-DS-5 | fixed | verified-fixed | components/Button.tsx:81-82 sm label uses label metrics (14/18) with strong -> Sora-SemiBold (Main 'Sign in', OTP/compact-pass actions). |
| NG-DS-8 | fixed | verified-fixed | apps/mobile/src/components/Button.tsx:94-123 TextLink hitSlop 24 → 48 dp; used by OfferCard (Discovery.tsx:159). |
| NG-DS-9 | fixed | partially-fixed | Still plain Pressable (no focus ring): PaymentMethodRow + OptionRow + WalletPayButton (Payment.tsx:34,112,168), TabBar tabs (Chrome.tsx:45), ConsentRow checkbox (Auth.tsx:124), OfferCard photo (Discovery.tsx:128), FAQBlock questions (Discovery.tsx:228), TAB-07 table rows (staff/import/review.tsx:180). |
| NG-DS-other | fixed | verified-fixed | My-board parts: TRT-01 grid useColumns ((tabs)/treatments/index.tsx:42); OfferCard/ServiceCard gaps; CareTimeline text gap (components/Discovery.tsx). |
| NG-FE-1 | fixed | verified-fixed | Rebook line omitted (deviations.md:112, D-N13-18, reasonable: no interval in the catalogue). In-app Book again opens BKG-01 instead of BKG-03, which is gated under D-QA-15 — acceptable. |
| NG-FE-10 | fixed | verified-fixed | app/auth/code.tsx:113 router.canGoBack() ? router.back() : replace('/auth/phone') — returns to the same AUT-01 with the number kept. |
| NG-FE-11 | fixed | verified-fixed | auth/flow.ts:56-59 continueSignUp only navigates for 'done' or when /v1/me failed; consents.tsx:32, profile.tsx:44, code.tsx:65 use it; OnboardingGate owns step replaces. |
| NG-FE-14 | fixed | verified-fixed | app/auth/code.tsx:22-24 only reason=limited shows AUT-08; a missing challengeId redirects to /auth/phone. |
| NG-FE-15 | fixed | verified-fixed | auth/flow.ts:86-87 'network' only for ApiError code network, otherwise 'failed'; phone.tsx and code.tsx:73-74,107-111 show 'Something went wrong' Banner for server errors. |
| NG-FE-16 | fixed | verified-fixed | app/index.tsx:20-29 StatusBar light on the plum splash (themed on ENT-04); app/_layout.tsx root bar omitted on '/'. |
| NG-FE-17 | fixed | verified-fixed | app/auth/match.tsx failedDecision state; the Banner's Try again re-sends decide(failedDecision); load errors still reload. |
| NG-FE-18 | fixed | verified-fixed | components/Button.tsx:94-120 TextLink (role link, caption semibold, primary, underlined, 24 dp + hitSlop 48); used by code.tsx:113 'Use a different number', Auth.tsx:99 'Resend code', Auth.tsx:162 'Read the terms'. Matches .nb-textlink. |
| NG-FE-2 | fixed | verified-fixed | components/Booking.tsx:47,102-111 compact pass with onPress is a FocusPressable button (label + hint, ripple / iOS overlay); home.tsx:279 passes onPress -> /visits/[id]. |
| NG-FE-3 | fixed | verified-fixed | apps/mobile/src/content/ContentGate.tsx:28-46,63 — banners rendered in place inside a Screen or handed to the child Screen via ScreenNoticeContext; error wrapped in Screen. |
| NG-FE-4 | fixed | verified-fixed | i18n/format.ts:6-12 money() whole dollars (D-QA-11); Home value rows use cents() -> money() ('$95'). |
| NG-FE-6 | fixed | verified-fixed | iOS screenshot pending. |
| NG-FE-7 | fixed | verified-fixed | See R4-TRT-5/R4-TRT-6 for side effects of the move. |
| NG-FE-8 | fixed | verified-fixed | apps/mobile/src/app/treatments/[id].tsx:160 ListGroup only when a row exists. |
| NG-FE-9 | fixed | verified-fixed | Built; see new finding R4-TRT-1 (ended promo stays on a cached catalogue). |
| NG-FE-other | fixed | verified-fixed | The Main chips section still adds marginTop 16 on top of the new 20 gap — R4-ENT-2. |
| NG-ST-1 | fixed | verified-fixed | Owner publish of a changed row is not covered: see R4-SEL-3. |
| NG-ST-10 | fixed | verified-fixed | en.ops.ts:193,626-633 Wallet copy, no 'receipt by text'; deviations row 'STF-25 done' (D-N13-31) |
| NG-ST-11 | fixed | verified-fixed | apps/api/src/staff/ops.ts:485-498 status filter in SQL, 50/page with before cursor, total; inbox/index.tsx:29-36 useInfiniteQuery + 'Show more' (:68-72) |
| NG-ST-12 | fixed | verified-fixed | apps/mobile/src/app/staff/push.tsx:227-230 When Now/Schedule, 94 "Sending to n people now" vs "Scheduled for…", 281-294 cancel confirm, 224 + 256-280 Opens picker. |
| NG-ST-13 | fixed | verified-fixed | team/index.tsx:41-42 shows the server sentence (p.message) before the generic phone hint |
| NG-ST-14 | fixed | verified-fixed | apps/api/src/staff/routes.ts:667-698 action + itemName, no-op state lines dropped; audit.tsx:50-62 fieldLabel/fieldValue, strike in Governance.tsx:186-191 |
| NG-ST-15 | fixed | verified-fixed | apps/api/src/wallet/routes.ts:965 code lookup returns holder or buyer with relation; ValueFinder.tsx:173-186 Phone/Reference SegmentedControl, :195 'Bought by' header, :29-35 '$100 of $100 · for Sara M.', :236 hand-coins |
| NG-ST-16 | fixed | verified-fixed | Header shows the state + eye twice (R4-SEL-1); actions not in a fixed footer (R4-SEL-6). |
| NG-ST-17 | fixed | verified-fixed | apps/mobile/src/app/staff/packages/[id].tsx:63-67,86,98,130 Saving shown / error blocks Save; apps/api/src/staff/entities.ts:141 server blocker. |
| NG-ST-18 | fixed | verified-fixed | apps/mobile/src/app/staff/gift-cards/settings.tsx:72-105 preset chips + Add, Min/Max MoneyFields, GiftDesignPicker hide, locked Expiry, Refund window stepper; apps/api/src/staff/ops.ts:138 unknown designs refused. |
| NG-ST-19 | fixed | verified-fixed | apps/mobile/src/app/staff/promo-codes/[id].tsx:153-163 Eligible items section with kind tabs and a pick list. |
| NG-ST-2 | fixed | verified-fixed | apps/mobile/src/i18n/en.ops.ts:133-135,742-756 giftops.* keys; STF-18 recipient row uses giftops.recipient (apps/mobile/src/app/staff/gift-cards/[id].tsx:225); keys.test.ts guards overlaps. |
| NG-ST-20 | fixed | verified-fixed | 'Missing' badge tone is neutral, board warning (R4-STF-11). |
| NG-ST-21 | partly fixed | partially-fixed | Left on my boards: STF-25 CTA inside the picked card (ValueFinder.tsx:267-269, team-acknowledged), STF-07 'Back to editing' at the end of the scroll (preview.tsx:54-56), STF-30 reply composer + Send reply inline (inbox/[id].tsx:205-223). |
| NG-ST-22 | fixed | verified-fixed | campaigns/[id]/index.tsx:65-74,143-154 template prefill with replace confirm + caption, 'Own offer'; :222-230 Placement (Show on Home 'Slot n of 2', Send a push message); preview uses unsaved form (:76-80, previewDraft.ts) |
| NG-ST-23 | fixed | verified-fixed | Done state replaces the whole screen (search/list gone) — R4-STF-10. |
| NG-ST-24 | partly fixed | partially-fixed | (c) the STF-31 overlap banner has no "See the 3 visits" button to STF-23 and only appears after saving (SettingsChrome.tsx:50-54, apps/api/src/staff/ops.ts:90-100). (h) affects are filled for services only; packages/promo/professional archives list nothing (EntityList.tsx:163). (d) is outside my boards. |
| NG-ST-25-open | fixed | verified-fixed | apps/mobile/src/app/staff/team/[id].tsx:85-131 Resend invite and Give access again call apps/api/src/staff/routes.ts:793,810. |
| NG-ST-26 | fixed | verified-fixed | apps/mobile/src/staff/StaffScreen.tsx:109-125 StaffLoad used in home-layout.tsx:170, media.tsx:82, import/review.tsx:47; faq.tsx:31-37 and team/[id].tsx:35-41 have their own error Banner + Try again. |
| NG-ST-3 | fixed | verified-fixed | campaigns/[id]/index.tsx:91,205,213 onValidity → blocked; EditorChrome.tsx:139 blocked disables Save/Publish/Submit |
| NG-ST-4 | fixed | verified-fixed | staff/api.ts:69 network error while online → 'failed' (savefailed banner); offline only when onlineManager says so |
| NG-ST-5 | fixed | verified-fixed | apps/mobile/src/staff/SettingsChrome.tsx:41-48 "Check the highlighted fields" + server sentence; failed copy "nothing was saved"; gift-cards/settings.tsx:43-47 field errors (Maximum "Must be more than the minimum"). |
| NG-ST-6 | fixed | verified-fixed | EditorChrome.tsx:142,180-185 stale blockers only until the person edits; Publish saves first and confirms only when nothing is missing |
| NG-ST-7 | fixed | verified-fixed | staff/useEntityEditor.ts:182-189 action() saves unsaved edits first and posts the saved version |
| NG-ST-8 | fixed | verified-fixed | EntityEditScreen.tsx:100 EditorHeader gets s.phase → Live/Scheduled/Paused/Ended |
| NG-ST-9 | fixed | verified-fixed | apps/api/src/staff/ops.ts:270,282 excludes cancelled/noshow and filters to the clinic day; today.tsx:10-14,37 readable status words ('Here' badge documented, deviations STF-23) |
| NG-WP-10 | fixed | verified-fixed | apps/mobile/src/payments/queries.ts:62-65 historyIcon gift/package/arrow-clockwise/receipt from itemKind (API routes.ts:853, 864, 875); used at app/wallet/history.tsx:73. |
| NG-WP-11 | fixed | verified-fixed | apps/mobile/src/i18n/format.ts:28-37 clinicTime always ':00', clinicDayTime 'Wed 24 Dec, 9:00 am PT'; used in gift-cards/[id].tsx Sends/Sent/Claimed rows, InstrumentView.tsx:79, gift/review.tsx Sends row, SendTimePicker.tsx:51. |
| NG-WP-12 | fixed | verified-fixed | apps/api/src/wallet/routes.ts:177 sender of a gift card never gets balanceCents; app shows gift.amountCents (apps/mobile/src/payments/InstrumentView.tsx:27-28, app/wallet/gift-cards/[id].tsx:73). |
| NG-WP-14 | fixed | verified-fixed | The form note 'help.note' still hard-codes 'within 1 business day' regardless of the reply time; see R4-PAY-8. |
| NG-WP-2 | fixed | verified-fixed | apps/api/src/wallet/routes.ts:196 gift.outcome refunded/cancelled from refundedAmount; :1231-1234 buyer gets gift_voided; apps/mobile/src/payments/InstrumentView.tsx:89 'refunded' only when outcome is refunded, else 'cancelled' (components/Wallet.tsx:109 neutral badge). |
| NG-WP-3 | fixed | verified-fixed | apps/mobile/src/payments/pendingPayment.ts:44 resumes processing and requires_action; GET /v1/payments/attempts/:id reconciles every call (routes.ts:714-717); apps/mobile/src/app/pay/status.tsx:174-185 adds 'Choose another method' on timeout. D-N13-09 supersedes D-N12-F1 (reasonable). |
| NG-WP-4 | fixed | verified-fixed | dispatch.ts:102 renders with id: n.id → href /account/inbox/<id>; templates.ts:227-231 push/sms/email name only the topic ('Tap to read'); staff/ops.ts:547 passes topic; inbox/[id].tsx hides the self-link button. |
| NG-WP-5 | fixed | verified-fixed | apps/api/src/wallet/routes.ts:473-478 sends sender first name + amount; templates.ts:237-245 giftReceivedCopy 'Nano Beauty: Leila sent you a $100 gift card. Open it: …'. Email remains deferred (deviations WAL-09). |
| NG-WP-6 | fixed | partially-fixed | (1) NTF-05 body reads 'Receipt: $321 Underarms, 6 sessions. Reference …' / 'Receipt: $100 Gift card for Sara.' (templates.ts:83-88): no '<kind> for <item>' wording, capitalised item mid-sentence, and the amount uses money() (no cents) although the board shows '$50.00' and D-N13-12 says receipts use moneyExact (wallet/routes.ts:331). (2) NTF-12 for campaigns, promos, policies and packages: staff/en |
| NG-WP-8 | fixed | verified-fixed | apps/mobile/src/app/wallet/gift/review.tsx key/value Card with SummaryRow, 'gift.recipientLine' once, Hairline, Total headline + amount. |
| NG-WP-9 | fixed | verified-fixed | apps/api/src/wallet/routes.ts:809-815 drops purchase/refund lines for a recipient and adds one 'Gift from {buyer}' issue line without reference. |
| NG-WP-other | fixed | verified-fixed | OrderSummary drops the cents ('$1,200') while the board and the same screen's Pay button show '$1,200.00' (R4-PAY-5). |
| NG-X-1 | fixed | regressed | Use a summer instant (e.g. 2027-06-24T16:00Z → "Thu 24 Jun, 9:00 am PT") or compute the expected string with the same Intl call; rerun `npm test -w @nano/api` on node:22 (tz 2026c). |
| NG-X-2 | fixed | verified-fixed | apps/mobile/src/app/support/index.tsx:76 and components/Discovery.tsx:325 show SampleBadge while settings.sample (D-N13-19). Only SUP-01/03 parts checked. |
| ST-24 | partially-fixed (round 1) | verified-fixed | Superseded by N-STF-13/NG-ST-14: itemName from the server, clinic-zone relative times (audit.tsx:55,60) |
| ST-25 | not-fixed (round 1) | verified-fixed | team/[id].tsx:96 Resend invite → /resend-invite, :127 Give access again → /restore; apps/api/src/staff/routes.ts:793,810 (D-N13-11) |
| WP-18 | partially-fixed (round 1) | verified-fixed | Financing copy now from the board: apps/api/src/wallet/routes.ts:653-657 ('4 interest-free payments of $300', 'Monthly payments, subject to approval', 'Available for purchases over $…'). |

`NG-ST-other` (a catch-all) was not verified as one item: its sub-points are checked through the staff boards in the QA gate.

## Board status (code audit)

| Board | Status |
| --- | --- |
| ACC-01 | matches |
| ACC-02 | matches |
| ACC-03 | matches |
| ACC-04 | matches |
| ACC-05 | matches |
| ACC-06 | matches |
| ACC-07 | matches |
| ACC-08 | matches |
| ACC-09 | partial |
| ACC-10 | partial |
| ACC-11 | partial |
| AUT-01 | matches |
| AUT-02 | matches |
| AUT-03 | matches |
| AUT-04 | matches |
| AUT-05 | matches |
| AUT-06 | matches |
| AUT-07 | matches |
| AUT-08 | partial |
| BKG-01 | partial |
| BKG-02 | gated |
| BKG-03 | gated |
| BKG-04 | gated |
| BKG-05 | gated |
| BKG-06 | gated |
| BKG-07 | gated |
| BKG-08 | partial |
| BKG-09 | partial |
| BKG-10 | matches |
| BKG-11 | gated |
| BKG-12 | partial |
| CAR-01 | matches |
| ENT-01 | matches |
| ENT-02 | matches |
| ENT-03 | partial |
| ENT-04 | matches |
| HOM-01 | partial |
| HOM-02 | partial |
| HOM-03 | matches |
| ICN-01 | matches |
| MOT-01 | matches |
| MOT-02 | gated |
| MOT-03 | matches |
| MOT-04 | matches |
| MOT-05 | matches |
| MOT-06 | matches |
| MOT-07 | matches |
| MOT-08 | matches |
| NTF-01 | matches |
| NTF-02 | partial |
| NTF-03 | matches |
| NTF-04 | matches |
| NTF-05 | partial |
| NTF-06 | matches |
| NTF-07 | matches |
| NTF-08 | matches |
| NTF-09 | matches |
| NTF-10 | matches |
| NTF-11 | matches |
| NTF-12 | partial |
| OFR-01 | matches |
| OFR-02 | matches |
| OFR-03 | partial |
| OFR-04 | matches |
| PAY-01 | partial |
| PAY-02 | partial |
| PAY-03 | partial |
| PAY-04 | matches |
| PAY-05 | partial |
| PAY-06 | partial |
| PAY-07 | partial |
| PAY-08 | matches |
| PAY-09 | partial |
| STF-01 | partial |
| STF-02 | partial |
| STF-03 | partial |
| STF-04 | partial |
| STF-05 | partial |
| STF-06 | partial |
| STF-07 | partial |
| STF-08 | partial |
| STF-09 | partial |
| STF-10 | partial |
| STF-11 | partial |
| STF-12 | matches |
| STF-13 | matches |
| STF-14 | matches |
| STF-15 | partial |
| STF-16 | matches |
| STF-17 | partial |
| STF-18 | partial |
| STF-19 | partial |
| STF-20 | matches |
| STF-21 | partial |
| STF-22 | partial |
| STF-23 | partial |
| STF-24 | partial |
| STF-25 | partial |
| STF-26 | matches |
| STF-27 | partial |
| STF-28 | partial |
| STF-29 | partial |
| STF-30 | partial |
| STF-31 | partial |
| STF-32 | partial |
| STF-33 | partial |
| STF-34 | partial |
| STF-35 | partial |
| STF-36 | partial |
| STF-37 | partial |
| STF-38 | partial |
| STF-39 | partial |
| STF-40 | partial |
| STF-41 | matches |
| STF-42 | partial |
| SUP-01 | partial |
| SUP-02 | matches |
| SUP-03 | matches |
| SUP-04 | partial |
| SUP-05 | matches |
| TAB-01 | partial |
| TAB-02 | partial |
| TAB-03 | partial |
| TAB-04 | partial |
| TAB-05 | partial |
| TAB-06 | partial |
| TAB-07 | partial |
| TRT-01 | partial |
| TRT-02 | partial |
| TRT-03 | matches |
| TRT-04 | partial |
| TRT-05 | partial |
| TRT-06 | matches |
| TRT-07 | matches |
| VIS-01 | partial |
| VIS-02 | matches |
| VIS-03 | gated |
| VIS-04 | gated |
| VIS-05 | partial |
| VIS-06 | partial |
| VIS-07 | matches |
| WAL-01 | matches |
| WAL-02 | partial |
| WAL-03 | partial |
| WAL-04 | partial |
| WAL-05 | matches |
| WAL-06 | partial |
| WAL-07 | matches |
| WAL-08 | matches |
| WAL-09 | matches |
| WAL-10 | matches |
| WAL-11 | partial |
| WAL-12 | partial |
| WAL-13 | matches |
| WEB-01 | partial |
| WEB-02 | partial |
| WEB-03 | partial |
| WEB-04 | partial |
