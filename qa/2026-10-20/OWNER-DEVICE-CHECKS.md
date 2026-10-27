# Owner device checks

Things that can only be confirmed on a running app. Claude Code doesn't run devices (D-QA-35): it fixes these in code and lists them here. **The owner** runs them on the phone after NANO-14 and reports back (OK / not OK + screenshot).

Setup: `docker compose -f compose.docker.yaml up -d --build`, `npm run mock:load`, the app on the phone (Expo Go or a development build). Accounts: Maria (604) 555-0123, Owner (778) 555-0111, Editor (778) 555-0112, Front desk (778) 555-0113. Codes: `http://localhost:4000/v1/dev/otp?phone=<10 digits>`.

| # | Item | Board / screen | Platform | What to check | Result |
| --- | --- | --- | --- | --- | --- |
| 1 | N-DS-5 | TAB-01, TAB-02, TAB-03, TAB-04, TAB-07 | Tablet | Tablet aside does not follow the TAB layout (state header, eye preview button, action card grid, column sizes). On a 1024-wide tablet the service editor's state/saved/eye appear only in the aside's first card; the eye is 48 x 48. |  |
| 2 | R4-DS-1 | TAB-01, TAB-02, TAB-03, TAB-04, TAB-05, TAB-06, TAB-07 | Tablet | Fixed 360 aside leaves a 180–420 wide form column on the portrait tablets the app actually runs on. Unit test green; on an 834 pt iPad the form column is ≥ 420 pt and TAB-07 service names are readable; on a 768 pt iPad / 600 dp Android tablet the editor stacks with the tablet StaffBar. |  |
| 3 | R4-DS-2 | TAB-01, STF-03 | Tablet | TAB-01 preview is still a text card, and the deviation that allowed it is gone. Test green; visual: SCREEN-CHECKLIST rows TAB-01 role=Owner/Editor PASS. |  |
| 4 | R4-DS-3 | TAB-01, TAB-02, TAB-03, TAB-04, TAB-06 | Tablet | Tablet FormSections never use two-column bodies. Test green; visual: SCREEN-CHECKLIST rows TAB-01, TAB-02, TAB-03, TAB-04, TAB-06 PASS on a 1024-wide tablet. |  |
| 5 | N-DS-11 | TAB-07 | Tablet | Import review tablet: count tiles in the main column and no table. Visual PASS against renders/light/TAB-07.webp. |  |
| 6 | N-DS-9 | TAB-05 | Tablet | Rules aside copy differs from TAB-05. Tests green; visual: SCREEN-CHECKLIST rows STF-32 state=ready/changed/conflict/offline/savefailed and TAB-05 PASS. |  |
| 7 | NG-DS-9 | — | Android + iOS | focusRing token unused; literals remain. Tests green; keyboard/switch access on Android shows the ring on PAY-01 methods, the tab bar and consent boxes. |  |
| 8 | R4-DS-6 | STF-36, TAB-04 | Tablet | ImagePicker and MediaTile use absoluteFill for the Image (ISSUE-1 pattern). Test green; on an Android device the bundled photo in STF-16's photo section covers the frame (no small image in the corner). |  |
| 9 | N-PAY-1 | PAY-01, PAY-09 | Android + iOS | Payment modal's first screen has no Back/Close. Same as R4-PAY-1; SCREEN-CHECKLIST rows PAY-01 default and PAY-09 default PASS on iOS. |  |
| 10 | N-PAY-2 | PAY-03 | Android + iOS | Klarna/Affirm hand-off is a full screen, not the designed sheet. SCREEN-CHECKLIST row PAY-03 PASS on iOS and Android. |  |
| 11 | N-TRT-1 | ACC-01, ACC-07, ACC-08, BKG-10, CAR-01, OFR-01, OFR-03, OFR-04, SUP-02, SUP-03, TRT-02, TRT-05, TRT-06 | iOS | iOS back labels don't match the boards. On iOS, ACC-09 and ACC-11 show '‹ Back'. |  |
| 12 | R4-PAY-1 | PAY-05, PAY-09, PAY-06, PAY-07 | iOS | Receipt and retry screens stack on top of a stale PAY-01. Tests green; on iOS: card payment → View receipt shows '‹ Wallet' and back/edge-swipe closes the modal to Wallet; decline → Try another method → back closes the modal (no second PAY-01). |  |
| 13 | N-ACC-15 | ACC-09, ACC-10 | Android + iOS | Deletion steps share one route: header Back on ACC-09 skips ACC-08, and ACC-10 still shows a header with Back. Test green; on an Android device, hardware Back on ACC-10 goes to Home (not to Privacy). |  |
| 14 | R4-ACC-2 | ACC-09, ACC-10 | Android + iOS | After the deletion code is accepted, the sign-in gate can flash before ACC-10. Test green; on a device no sign-in flash after the code is accepted. |  |
| 15 | R4-ACC-4 | ACC-09, ACC-11 | iOS | ACC-09 and ACC-11 back labels don't read 'Back'. On iOS both screens show '‹ Back'. |  |
| 16 | R4-BKG-3 | BKG-01, BKG-08, BKG-12, BKG-09 | Android + iOS | Header 'Close' has no chevron. Tests green; visual: SCREEN-CHECKLIST rows BKG-01, BKG-08, BKG-12, BKG-09 PASS on iOS and Android. |  |
| 17 | R4-BKG-4 | BKG-12, BKG-08 | iOS | BKG-12 and BKG-08 iOS back label reads 'Book' instead of 'Back'. On iOS BKG-12 and BKG-08 show '‹ Back' when pushed from BKG-01. |  |
| 18 | R4-BKG-5 | VIS-05 | iOS | Visit cancelled is headerless before the visit loads. Test green; from the NTF-04 push with no connection there is a back button on VIS-05. |  |
| 19 | R4-ENT-4 | AUT-08 | iOS | Headerless 'Too many code attempts' has no visible way out while the clinic phone is missing. Test green; on a device with the dev sample phone off, AUT-08 limited shows 'Contact the clinic' and it opens SUP-03. |  |
| 20 | R4-PAY-13 | PAY-01, PAY-09 | iOS | Drawn back buttons don't look like the TopBar back. Test green; visual: SCREEN-CHECKLIST rows PAY-01 platform=ios/android and PAY-09 PASS. |  |
| 21 | R4-PAY-4 | PAY-02 | iOS | Card screen back label is 'Payment', not 'Methods'. On iOS the PAY-02 back button reads '‹ Methods'. |  |
| 22 | R4-PAY-5 | PAY-01, PAY-02 | Android + iOS | Order summary amount drops the cents shown on the board and on the Pay button. Test green; visual: SCREEN-CHECKLIST rows PAY-01 ctx=package/deposit/none and PAY-02 PASS. |  |
| 23 | R4-TRT-3 | TRT-02, TRT-04, OFR-04 | Android + iOS | ServiceCard's spoken label leaves out the price. Test green; VoiceOver/TalkBack reads the price on TRT-02 cards. |  |
| 24 | R4-TRT-5 | TRT-02 | Android + iOS | 'See all treatments' stacks a second TRT-01 inside the tab. Test green. |  |
| 25 | R4-TRT-6 | TRT-04, TRT-02 | Android + iOS | Opening a concern or category from search may push a second tab navigator. Test green; on a device, search → chip → Back → Back ends on Home (one tab bar). |  |
| 26 | R4-STF-2 | STF-02, STF-04, STF-05, STF-10, STF-15, STF-19, STF-21, STF-39 | iOS | 'More actions' sheet opens the confirm dialog while its own Modal is still dismissing (iOS), and is a full-screen page on Android. Tests green; on an iOS device Services → ⋯ → Archive shows the STF-39 dialog every time (10 tries); on Android the menu is a bottom sheet. |  |
| 27 | R4-SEL-3 | STF-42 | Android + iOS | Owner import publish fails as a whole on a changed row whose service can't go live, then says "Resolve 0 duplicates". Tests green. |  |
| 28 | R4-SEL-4 | STF-15, STF-19, STF-21 | Android + iOS | Opening /staff/<kind>/new without "New" crashes the editor. Tests green. |  |
| 29 | R4-SEL-5 | STF-22 | Android + iOS | Publishing a profile can remove the professional from services edited since the draft was saved. Test green. |  |
| 30 | NG-DOC-1 | Handover | Android + iOS | Missing handover records. Files tracked in git; the Android device run the old brief asked for is listed in qa/2026-10-20/OWNER-DEVICE-CHECKS.md (the owner runs it, D-QA-35). |  |
| 31 | NG-DOC-9 | FIX-BRIEF | Android + iOS | Statuses not fully honest. Checklist complete with evidence; no 'fixed' status without evidence. |  |
| 32 | NG-API-7 / R4-ACC-3 | WEB-01, WEB-02, WEB-03, WEB-04 | Browser 390 px (light + dark) | Open http://localhost:4000/gift/<code from mock:load> and /delete. WEB-01: GiftCard face (lockup, '•••• 1234', Balance + amount, 'For Sara', Sent badge, Sample only while settings.sample); after 'Send me a code' six OTP cells, 'Sent to …', 'Resend code in 0:SS' then a 'Resend code' link; a wrong code turns the cells red with the board sentence. WEB-03 same OTP step, red 'Request deletion'. Fonts: labels Sora Medium, gift amount Sora SemiBold tabular. |  |
| 33 | NG-DOC-1 | All | Android (and iOS if available) | Full customer journey (guest → sign-in → book hand-off → wallet buy/gift → account) and staff as Owner / Editor / Front desk on Android; screenshots into qa/2026-10-20/evidence/. Claude Code does not run devices (D-QA-35). |  |

Claude Code adds rows here during NANO-14 (QA-GATE §D): every checklist row marked OWNER-CHECK, with how to reach it.
