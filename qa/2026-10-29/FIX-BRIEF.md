# NANO-15 fix brief: QA round 5, part 1 (29 Oct 2026)

The work order for one Claude Code session. Read all of it, plus `QA-GATE.md` and `DECISIONS.md` in this folder, before you edit anything. You do not run the app, an emulator or a device (D-QA-35); the owner tests on the phone.

- Code checked: `2e0c4fb` (NANO-14, 27 Oct). Line numbers are from `2e0c4fb`; re-find them if the file moved.
- **24 items** in 4 phases. This is the short pass before the client demo (D-QA-38): only these items, nothing from `PART-2-SCOPE.md`.
- Decisions: D-QA-38…42 (this folder) are new. Where an entry below says "add it to DECISIONS.md as D-QA-39", that row is already in `DECISIONS.md` here: copy it, don't renumber.
- Items that needed an owner answer say so. The owner's answers are in `QA-QUESTIONS.md` (all four confirmed 29 Oct): build those.
- After the four phases: re-tag `docs/deviations.md` (D-QA-40) and run the regression check (QA-GATE §D).

## Phase 1: regressions and the High item

### R5-HOM-1 · Medium (regression) · HOM-03
- **Problem:** every signed-in Home uses `t(greetingKey(hour))` (`app/(tabs)/home.tsx:49`, `:139`). HOM-03 therefore reads "Good morning/afternoon/evening, {name}". At 27f66de it read `home.welcomeBack`, and that key has since been deleted from `i18n/en.ts`.
- **Expected:** `reference/nano-beauty-dev-handover-v1.2.1/canvas/HOM-03.dc.html`: h1 `display-md` "Welcome back, Maria". HOM-02 (`HOM-02.dc.html`) keeps "Good morning, Maria" (time of day is fine there).
- **Fix:**
  1. In `i18n/en.ts` (near `home.goodMorning`, `:707`), add `'home.welcomeBack': 'Welcome back, {name}'`.
  2. In `home.tsx`, compute `lastVisit` before rendering the heading (it already is, at `:81`).
  3. Render `lastVisit ? t('home.welcomeBack', { name }) : t(greetingKey(...), { name })`.
  4. In `docs/deviations.md:26` (row "HOM-02 / HOM-03 signed-in Home"), drop HOM-03 from the greeting sentence: the greeting row applies to HOM-02 only.
- **Test:** `navigation/booking.test.tsx`:
  - With visits = one past completed visit and no upcoming one, the heading is "Welcome back, Maria".
  - With an upcoming visit, it is "Good morning/afternoon/evening, Maria" (mock the clock).
- **Done when:** `home.welcomeBack` exists and is used only when the Last visit card shows, and the test passes.
- **Device check:** no.
- [x] **Status:** fixed. Tests: `navigation/booking.test.tsx` › R5-HOM-1 (HOM-03 "Welcome back, Maria"; HOM-02 time-of-day greeting with a mocked clock).

### R5-BKG-1 · Medium (regression) · BKG-08
- **Problem:** `app/book/fresha.tsx:165-168` (added in 2e0c4fb) renders the info Banner `fresha.backup.title` / `fresha.backup.body` ("Backup path…") on every hand-off.
- **Expected:** `canvas/BKG-08.dc.html` shows that Banner only inside `sc-if mode_inapp`, above the title. In `mode=handoff` the screen has the title "Book with Fresha", the body, the two lists and the Assumption badge, and no banner.
- **Fix:**
  1. Delete the Banner block at `fresha.tsx:165-168`. In v1 BKG-08 is only reachable in hand-off mode (`routes.json` marks `/book/fresha` handoff), so the in-app variant is never shown.
  2. Remove the `fresha.backup.*` keys from `en.ts` if nothing else uses them; `keys.test.ts` will flag unused keys.
  3. Delete the row `docs/deviations.md:148` ("BKG-08 'Backup path'").
- **Test:** in `navigation/booking.test.tsx`'s BKG-08 hand-off test, assert that `queryByText('Backup path')` is null.
- **Done when:** grep for `fresha.backup` in `app/` returns nothing, and the deviations row is gone.
- **Device check:** no.

---
- [x] **Status:** fixed. Banner and `fresha.backup.*` keys deleted, deviations row removed. Test: `navigation/booking.test.tsx` › NG-BV-1 asserts no "Backup path".

### R5-STF-1 · High · STF-24, STF-26, STF-27, STF-25, STF-11, STF-28
- **Problem:** every staff endpoint that returns a client masks the number with `maskPhone` ("(604) •••-••42"):
  - request detail: `apps/api/src/staff/ops.ts:392`
  - customer search: `ops.ts:423`
  - customer profile: `ops.ts:449`
  - match check: `ops.ts:482-485`
  - value lookup: `apps/api/src/wallet/routes.ts:976`, `:987`

  The STF-24 "Call" button (`apps/mobile/src/app/staff/requests/[id].tsx:87`) opens a confirm Dialog (`:143-155`) that only sets the status to `call_needed`. The dialog's body `req.callBody` (`en.ops.ts:380`) puts the masked number into the sentence.
- **Expected:** D-QA-39. The boards show the formatted full number:
  - `canvas/STF-24.dc.html`: "(604) 555-0142 · 4 past visits", footer secondary Button icon `phone` "Call"
  - `STF-27`: "(604) 555-0199 · leila@example.com · since 2023"
  - `STF-26`: "(778) 555-0123 · old app, not matched"
  - `STF-25`/`STF-11`: "Leila K. · (604) 555-0199"
  - `STF-28`: the old and new phone in full

  Roles: only **Owner and Front desk**, the holders of `customers.view`, `requests.manage`, `value.lookup`/`value.redeem` and `accountMatch.resolve` (`migrations/0003_identity.sql:83-97`). Editors never reach these endpoints.
- **Fix:**
  1. In the endpoints listed under Problem, return `formatPhone(e164)` (`packages/contracts/src/phone.ts:20`) plus a new `phoneE164` field. Contracts in `packages/contracts/src/staffOps.ts`:
     - request detail customer (`:235`): add `phoneE164`
     - `customerRowSchema` (`:246`) and `customerProfileSchema` (`:250`): add `phoneE164`
     - staff lookup customer: rename `phoneMasked` → `phone`, add `phoneE164`, and update `apps/mobile/src/staff/ValueFinder.tsx`
  2. Leave these masked as they are:
     - Team (STF-13/38): `apps/api/src/staff/routes.ts:816-830`
     - every `audit(...)` value (`routes.ts:862/880/920`, `wallet/routes.ts:1206`, `account/routes.ts:232`)
     - gift-card recipient phones (`wallet/routes.ts:187`, `:1146`)
     - OTP "Sent to"
  3. Request logs: extend `redactUrl` (`apps/api/src/app.ts:76`) so that `q=` on `/v1/staff/customers` and `phone=` on `/v1/staff/lookup` are logged as `:redacted`. Phone numbers typed into a search must never reach the logs.
  4. STF-24 "Call": call `Linking.openURL('tel:' + r.customer.phoneE164)` directly. Delete the `calling` Dialog and `req.callTitle`/`req.callBody`; the OS shows its own call confirmation.
     - **Product answer needed:** should tapping Call still mark the request "Call needed" (today's `call_needed` transition)? The board has no such state. Until the owner answers, Call only dials and changes nothing on the server.
  5. Rewrite the "STF-24 hand-off mode" deviations row (`docs/deviations.md:78`): drop the "'Call' asks for confirmation…" sentence and cite D-QA-39.
- **Test:**
  - `apps/api/src/staff/ops.test.ts`: as Front desk, request detail, customers list and profile return "(604) 555-0142" plus `phoneE164` "+16045550142"; as an Editor, 403.
  - `apps/api/src/app.test.ts`: `redactUrl('/v1/staff/customers?q=6045550142')` contains no digits of the number.
  - `apps/mobile/src/navigation/staffOps.test.tsx` (STF-24): pressing "Call" calls `Linking.openURL('tel:+16045550142')` and opens no Dialog.
  - Update existing tests that expect "•••" for these endpoints. Auth, account and team tests stay masked.
- **Done when:**
  - no `maskPhone` call is left in `ops.ts:392/423/449/482-485` or `wallet/routes.ts:976/987`
  - Team and audit calls are unchanged
  - `req.callBody` is gone
  - row 78 is rewritten
- **Device check:** yes. As Front desk, open a request and tap Call: the dialer shows the client's number. Check that the profile and search rows show the full number.

---
- [x] **Status:** fixed. Owner answer: Call only dials. Tests: `apps/api/src/staff/ops.test.ts` (request detail + R5-STF-1 customers/profile, Editor 403), `apps/api/src/app.test.ts` › R5-STF-1 redactUrl, `apps/api/src/wallet/wallet.test.ts` lookup `phone`/`phoneE164`, `navigation/staffOps.test.tsx` › R5-STF-1 Call dials.

## Phase 2: Medium items

### R5-NTF-1 · Medium · NTF-04 (cancel request marked done, STF-24)
- **Problem:** template `visit_request_cancel_done` (`notifications/templates.ts:97-102`, delivered as NTF-04 per `:325`) has:
  - title "Your visit was cancelled";
  - body "Reference {ref}. The clinic cancelled it as you asked.", with no treatment name. The text becomes "Nano Beauty: reference REQ-… The clinic cancelled it as you asked." (`renderChannels` lcFirst, `:358-365`).
  
  The request route sends it with data `{ requestId, reference, visitId, deposit }` only (`visits/routes.ts:434-440`). The read-back's `NTF-04.visit_cancelled` is then suppressed (`visits/routes.ts:218`), so the board wording never arrives.
- **Expected:** `canvas/NTF-04.dc.html`:
  - push title "Visit cancelled", body "Your 12D HIFU visit is cancelled. …";
  - text "Nano Beauty: your 12D HIFU visit is cancelled. … [short link]";
  - email subject "Your visit is cancelled".
  
  D-QA-34 says the request flow sends "the NTF-04 cancel notice".
- **Fix:**
  1. In `visits/routes.ts:433`, select `service_name` along with `deposit_cad`. Pass `service: v.service_name` and `depositAmount` (format it like `:205`) in the notify data.
  2. Make `INBOX.visit_request_cancel_done` reuse the NTF-04 wording:
     - title 'Visit cancelled';
     - body `Your ${d.service} visit is cancelled.` plus the same deposit sentence as `NTF-04.visit_cancelled` (`:222`);
     - keep href/hrefLabel.
     - The request reference moves to the end: ` Reference ${d.reference}.`, which still matches ACC-05.
  3. Keep `CHANNELS.visit_request_cancel_done` (`:257`) and the email subject.
  4. The email CTA stays "See what happens next". The board's "See your credit" needs the deposit outcome, which the read-back doesn't carry (deviations row `:102`, data doesn't exist).
- **Test:**
  - `notifications/templates.test.ts`: `renderChannels('visit_request_cancel_done', { service: '12D HIFU', reference: 'REQ-1', visitId: 'v1' })` gives push title 'Visit cancelled', a push body starting 'Your 12D HIFU visit is cancelled.', and an SMS starting 'Nano Beauty: your 12D HIFU visit is cancelled.'.
  - `visits/visits.test.ts`: marking a cancel request done queues a notification whose data has `service`.
- **Done when:** both tests pass, and no customer cancel notice body starts with "Reference".
- **Device check:** no.
- [x] **Status:** fixed. Tests: `apps/api/src/notifications/templates.test.ts` › R5-NTF-1; `apps/api/src/visits/visits.test.ts` › R5-NTF-1.

### R5-AUT-1 · Medium · AUT-03, AUT-04
- **Problem:** `app/auth/_layout.tsx:27-28` sets `headerBackVisible: false` and `gestureEnabled: false` on consents and profile, so neither step has a Back in the header. Only Android system Back opens "Leave sign-up?" (`auth/OnboardingGate.tsx:29-49`).
- **Expected:** `canvas/AUT-03.dc.html` and `canvas/AUT-04.dc.html` both have a TopBar with back-label "Back". Scope is the Back control only; the consents→profile→match order stays (not part of Part 1).
- **Fix:**
  1. In `useLeaveSignUp` (`OnboardingGate.tsx:41`), add `ask: () => setAsking(true)`.
  2. In `app/auth/consents.tsx` and `app/auth/profile.tsx`, add `<Stack.Screen options={{ headerLeft: () => <HeaderBack label={t('common.back')} onPress={leave.ask} /> }} />`, using `navigation/HeaderBack.tsx`, the same look as the TopBar back.
  3. Keep `gestureEnabled: false`, so the iOS swipe can't skip the dialog.
  4. Back therefore opens the existing "Leave sign-up?" Dialog, which already signs out on Leave. D-N12-D1's guard is kept.
  5. Delete `docs/deviations.md:20` (row "AUT-03, AUT-04 Back"). Add a one-line Copy review row: "Back on AUT-03/04 asks 'Leave sign-up?' before signing out".
- **Product answer (optional):** should AUT-04 Back return to AUT-03 instead of offering to leave? The board doesn't say. The brief uses the safe dialog.
- **Test:** `navigation/auth-flow.test.tsx`: on consents and on profile, a button named "Back" exists; pressing it shows "Leave sign-up?".
- **Done when:** both screens render a HeaderBack, and the test passes.
- **Device check:** yes. On iOS and Android, sign up with a new number, check that Back is visible on AUT-03 and AUT-04 and that it asks before leaving.
- [x] **Status:** fixed (owner: Back opens the dialog on both). Test: `navigation/auth-flow.test.tsx` › R5-AUT-1.

### R5-DARK-1 · Medium · ACC-03, ACC-06 (every Switch; staff screens share it)
- **Problem:** `components/Field.tsx:117-129` uses the native `RNSwitch` with `trackColor.false = colors.surfaceMuted` and no border. In dark, the off track (night-850 #28222F) sits on the surface card (night-900 #1F1A25) at about 1.1:1, so "Offers and events" (off by default) is almost invisible.
- **Expected:** `design-system/components/bundle.css`:
  - `.nb-switch` is 52×32;
  - `.nb-switch__track` has `surface-muted` fill and a `2px solid line-strong` border;
  - the thumb is 20 px at 4/4 in `line-strong`;
  - checked: track `primary` with border `primary`, thumb `translateX(20px)` in `on-primary`;
  - transition `duration-state` / `ease-state`.
  
  line-strong is the 3:1 control colour (guideline 01).
- **Fix:**
  1. Replace `RNSwitch` with a drawn switch in `Field.tsx`: a `FocusPressable` with `accessibilityRole="switch"`, `accessibilityState={{ checked: value, disabled }}` and `hitSlop` up to 48.
  2. The track is a View of 52×32, `radius.full`, `borderWidth: 2`, `borderColor: value ? primary : lineStrong`, `backgroundColor: value ? primary : surfaceMuted`.
  3. The thumb is an `Animated.View` of 20×20 at top/left 2 (inside the 2 px border), `backgroundColor: value ? onPrimary : lineStrong`, with `translateX` 0→20 over `motion.duration.state` and `motion.ease.state`; use the reduced 80 ms under Reduce Motion (`theme/motion.ts`).
  4. Keep `haptics.selection()` and `onValueChange`, and keep the locked branch as it is.
- **Test:** `components/components.test.tsx`:
  - The Switch has role switch with `checked` false/true.
  - In the off state the track style has `borderColor === dark.lineStrong` (render with the dark theme).
  - Pressing it calls `onValueChange(true)`.
- **Done when:** `RNSwitch` is no longer imported in `Field.tsx`.
- **Device check:** yes. Open ACC-03 in dark mode: the off switch shows a visible outline, and toggling animates.
- [x] **Status:** fixed. Test: `components/components.test.tsx` › R5-DARK-1 (ACC-03 test in `account.test.tsx` now presses the drawn switch).

### R5-API-1 · Medium · STF-42, STF-41, STF-04
- **Problem:** an Editor's import ("Submit") skips every row whose category doesn't exist yet. The skip is at `apps/api/src/staff/routes.ts:1217-1222`, and `catId` (`:1204-1212`) only ever creates **live** categories.
- **Expected:** D-QA-33: Editors create categories as drafts that go live after Owner approval (STF-08/09, audit log).
- **Fix:**
  1. In `routes.ts:1204-1222`, drop the `action === 'submit' && !knownCategory` skip.
  2. In `catId`, when the actor lacks `content.publish`:
     - insert the category with `published_at NULL, in_review true`
     - call `openCategoryApproval(tx, request, cid, name, 'New category', true)` (`:511`)
  3. Owners keep today's live insert.
  4. Guard: a service must not go live in a never-published category. In the publish check (`routes.ts:215`), also refuse `!cat.published_at` with the text "Approve the category first". This also covers STF-04 category drafts.
  5. Rewrite `docs/deviations.md:89`: delete the sentence "An Editor's import skips rows whose category doesn't exist yet (only Owners create categories)."
- **Test:** `apps/api/src/staff/staff.test.ts` (import section):
  - An Editor submits a CSV with a new category, so `result.skipped` is 0, the category is `draft` with a waiting approval, and the services wait for approval.
  - The Owner approving the service before the category gets 409 "Approve the category first"; approving the category, then the service, works.
- **Done when:** the skip condition is gone, `catId` branches on `content.publish`, the publish check reads `published_at`, and row 89 is updated.
- **Device check:** no.
- [x] **Status:** fixed. The category guard sits in `publishRow` (every service publish path). An Owner import row whose category is still waiting is kept as a draft instead of failing the whole import. Tests: `apps/api/src/staff/staff.test.ts` › R5-API-1 and the updated editor-import test.

### R5-STF-2 · Medium · STF-01
- **Problem:** `apps/mobile/src/app/staff/index.tsx:18-66` builds the tile sections from permissions alone:
  - The Owner gets a "Front desk" section (Redeem, Value lookup, Customers), and Customers is missing from People.
  - The Editor also gets Home layout (`:47`), Professionals (`:54`) and Policies (`:63`).
- **Expected:** `canvas/STF-01.dc.html`:
  - role=Owner: Today, Content, Selling, People ("Customers", "Professionals", "Team"), Settings and reports. No "Front desk" section.
  - role=Editor: the "Submitted" banner, Content, Selling ("Campaigns", "Packages", "Promo codes") only.
  - role=Front desk: Today, Front desk.
- **Fix:**
  1. Add the Customers tile to People for anyone who has `team.manage` (Owner) and `customers.view`.
  2. Hide the Front desk section for a person holding `team.manage`.
- **Product answer needed (both points, before coding them):**
  - (a) The Owner board has no Redeem or Value lookup tile, although STF-11 and STF-25 have Owner variants. Should the Owner lose those two tiles? If not, the board needs an update.
  - (b) STF-21/22, STF-33 and STF-34 have Editor variants, but STF-01 gives the Editor no tile for them. Should the Editor keep Home layout, Professionals and Policies?

  Until the owner answers, build only the Customers move, and keep a deviations row "STF-01 role grids (awaiting owner)". Rewrite `docs/deviations.md:75` (remove "Customers sits under Front desk only").
- **Test:** `apps/mobile/src/navigation/staff.test.tsx`:
  - Owner: Customers is under People, and no "Front desk" heading.
  - Front desk only: Today + Front desk.
  - Editor: no Today section.
- **Done when:** the People section lists Customers for the Owner, the Front desk section is gated as above, and row 75 is rewritten.
- **Device check:** yes. Open Staff home as Owner and as Front desk, and compare it with STF-01.
- [x] **Status:** fixed per owner answers: Owner gets Customers under People and no Front desk section; Owner keeps Redeem and Value lookup (shown in the Today grid, since their section is hidden); Editors keep Home layout, Professionals, Policies. Test: `navigation/staff.test.tsx` › R5-STF-2.

### R5-STF-7 · Medium · STF-23
- **Problem:** `apps/mobile/src/app/staff/today.tsx:42-47` always renders the "Today · {n} appointments" ListGroup with the footer "No visits from the app today. Fresha has the full diary." In the empty hand-off state that reads "Today · 0 appointments" + footer + "Nothing waiting".
- **Expected:** `canvas/STF-23.dc.html`:
  - mode=handoff: Banner info "Hand-off mode" / "Bookings live in Fresha. Here you see requests that came through the app.", then "Open requests · {n}". The appointments block exists only in mode=inapp.
  - state=empty: the Banner plus EmptyState tray "Nothing waiting" / "New requests from the app show up here. You'll also get a notification.", and nothing else (R4-STF-8).
- **Fix:**
  1. In `today.tsx`, render the appointments ListGroup only when `d.bookingMode !== 'handoff' || (d.synced && d.visits.length > 0)` (a real Fresha read-back), and never with the `today.noVisits` footer in hand-off mode.
  2. Delete `docs/deviations.md:93` ("STF-23 Today"). If the read-back case stays, rewrite it as "With a Fresha read-back, hand-off Today also lists the visits Fresha reports (Copy review)".
- **Test:** `apps/mobile/src/navigation/staffOps.test.tsx`: hand-off with `synced:false`, no visits and no requests shows "Nothing waiting" and no "Today · 0 appointments" text; in-app mode still shows the appointments header.
- **Done when:** the condition is in place, `today.noVisits` is unused in hand-off mode, and row 93 is handled.
- **Device check:** yes. Open STF-23 with no requests in hand-off mode: you should see only the banner and "Nothing waiting".

---
- [x] **Status:** fixed. Test: `navigation/staffOps.test.tsx` › R5-STF-7.

## Phase 3: customer screens (Low)

### R5-TRT-1 · Low · TRT-07
- **Problem:** `NotBookable` passes `dimmed` to PhotoFrame (`app/treatments/[id].tsx:228`), and PhotoFrame applies `OPACITY_DISABLED` 0.4 (`components/Status.tsx:260`).
- **Expected:** `canvas/TRT-07.dc.html` wraps the hero photo in `opacity: 0.55`. The 0.4 `opacity-disabled` stays for inactive OfferCard photos (bundle.css `.nb-offer.is-inactive .nb-photo`).
- **Fix:**
  1. In `components/press.tsx`, add `export const OPACITY_UNAVAILABLE = 0.55`, with a comment citing TRT-07 and `.nb-provider:disabled`.
  2. Give PhotoFrame an optional `dimOpacity` prop (default `OPACITY_DISABLED`). TRT-07 passes `dimOpacity={OPACITY_UNAVAILABLE}`.
  3. Optionally reuse the constant at `Payment.tsx:190` and `Booking.tsx:262`.
  4. Delete `docs/deviations.md:22` (row "TRT-07 photo").
- **Test:** `navigation/discovery.test.tsx` TRT-07: the photo frame's flattened style has `opacity: 0.55`.
- **Done when:** the TRT-07 photo uses 0.55, and the OfferCard still uses 0.4.
- **Device check:** no.
- [x] **Status:** fixed. Test: `navigation/discovery.test.tsx` › TRT-07 (photo frame opacity 0.55); OfferCard keeps 0.4.

### R5-WAL-2 · Low · WAL-08
- **Problem:** `app/wallet/gift/value.tsx:109-110` gives the preset tiles `flex: 1` in a row, so they stretch or shrink with the number of `settings.gift.presetsCAD`. The row also stays visible while a custom amount is typed.
- **Expected:** `canvas/WAL-08.dc.html`: `grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px`, tiles `min-height: 52px`, shown only in state `preset` (`sc-if isPreset`). The custom and error states show no tiles.
- **Fix:**
  1. Use `useColumns(4, space['2'], '23%')` (`components/grid.ts`) with `onLayout` on the row and `flexWrap: 'wrap'`. Tiles take `cell` and drop `flex: 1`.
  2. Render the tile row only when `!custom.trim()`.
- **Test:** `navigation/wallet.test.tsx` WAL-08:
  - With 3 presets, every tile has the same width style and no `flex`.
  - After typing "75", the tiles are gone.
- **Done when:** no `flex: 1` remains in `value.tsx` styles.tile.
- **Device check:** no.
- [x] **Status:** fixed. Test: `navigation/wallet.test.tsx` › R5-WAL-2 (jest has no layout pass, so it checks equal cell widths and no flex, not measured width).

### R5-PAY-2 · Low · PAY-01 (no methods)
- **Problem:** `app/pay/method.tsx:201-206` always renders the lock caption `pay.secure`.
- **Expected:** `canvas/PAY-01.dc.html` shows the lock caption only inside `sc-if hasMethods`; `ctx=none` has the warning Banner and the Call / Try again footer, with no caption.
- **Fix:** wrap the `styles.secure` View in `available.length > 0 ? … : null`.
- **Test:** `navigation/wallet.test.tsx` PAY-01 none: `queryByText(/processed securely/)` is null.
- **Done when:** that test passes.
- **Device check:** no.
- [x] **Status:** fixed. Test: `navigation/wallet.test.tsx` › R5-PAY-2.

### R5-PAY-3 · Low · PAY-05, PAY-06, PAY-07
- **Problem:**
  - `pay.cancelled.body` is "You left before finishing. Nothing was charged." (`en.ts:214`).
  - `pay.paid.body` is "{amount} paid with {method}. …" (`en.ts:208`).
  - The declined AsyncStatus passes `reference={a.reference}` (`app/pay/status.tsx:153`).
- **Expected:**
  - `canvas/PAY-07.dc.html`: "You left Klarna before finishing. Nothing was charged, …". The provider comes from `a.method`. The "time is still held" clause stays removed (deviations `:60`).
  - `canvas/PAY-05.dc.html`: "$50.00 deposit paid with Visa •••• 4242. A receipt is in your Wallet.", which names the kind.
  - `canvas/PAY-06.dc.html`: AsyncStatus failed with no reference.
- **Fix:**
  1. In `en.ts`, set `'pay.cancelled.body': 'You left {provider} before finishing. Nothing was charged.'` and keep a no-provider variant `pay.cancelled.bodyNoProvider`.
  2. Set `'pay.paid.body': '{amount} {kind} paid with {method}. A receipt is in your Wallet.'`, with kind 'package' or 'gift card' from `order.kind`.
  3. In `status.tsx`, pass the provider (`a.method === 'affirm' ? 'Affirm' : 'Klarna'` for klarna/affirm, otherwise the no-provider key) and the kind.
  4. Remove `reference` from the declined AsyncStatus.
  5. Add a Copy review row for the package/gift wording.
- **Test:** `navigation/wallet.test.tsx`:
  - The cancelled Klarna attempt reads "You left Klarna before finishing."
  - The paid package reads "$1,200.00 package paid with …".
  - Declined has no "Reference".
- **Done when:** these three tests pass.
- **Device check:** no.
- [x] **Status:** fixed. Tests: `navigation/wallet.test.tsx` › R5-PAY-3 (Klarna), package → card → paid ("$1,200.00 package paid with …"), declined (no Reference).

### R5-ACC-4 · Low · ACC-05
- **Problem:** `app/account/inbox/[id].tsx:76` passes `eyebrow={t('pass.upcoming')}` ("Upcoming").
- **Expected:** `canvas/ACC-05.dc.html` has a compact AppointmentPass with no eyebrow, so the component default "Next appointment" applies (bundle.js AppointmentPass `eyebrow:o="Next appointment"`).
- **Fix:** remove the `eyebrow` prop. The default `t('pass.next')` is in `components/Booking.tsx:42`.
- **Test:** `navigation/account.test.tsx` ACC-05 visit message: "Next appointment" is present.
- **Done when:** that test passes.
- **Device check:** no.
- [x] **Status:** fixed. Test: `navigation/account.test.tsx` › ACC-05 visit message ("Next appointment").

### R5-ACC-7 · Low · ACC-10
- **Problem:** the requested state renders `AsyncStatus state="timeout"` (hourglass, warning tone) (`app/account/delete.tsx:261`).
- **Expected:** `canvas/ACC-10.dc.html` state=requested: `AsyncStatus state="success"`, title "Deletion requested", reference "DEL-3301".
- **Fix:**
  1. Change it to `state="success"`.
  2. Edit `docs/deviations.md:55` (row ACC-10): remove "'Requested' uses the hourglass state;" and keep the rest.
- **Test:** `navigation/account.test.tsx` deletion flow: after confirm, the status has the success icon (`check-circle`, test id of the AsyncStatus icon) and the title "Deletion requested".
- **Done when:** that test passes.
- **Device check:** no.
- [x] **Status:** fixed. Test: `navigation/account.test.tsx` › deletion flow (check-circle, "Deletion requested").

### R5-DS-8 · Low · SUP-05, VIS-05, WAL-12 (sent)
- **Problem:**
  - SUP-05 keeps the native header (`app/support/ask/sent.tsx:21`, `title: ''`, back hidden) and its content starts at the top.
  - VIS-05's headerless result starts at the top of the safe area (`booking/VisitGate.tsx:56` with `app/visits/[id]/cancelled.tsx:46`).
  - WAL-12 sent pushes the AsyncStatus 96 down (`app/wallet/help.tsx:160`).
- **Expected:**
  - `canvas/SUP-05.dc.html`: no TopBar, content `padding: 56px 20px 16px`.
  - `canvas/VIS-05.dc.html`: no TopBar, content `padding: 72px 20px 16px; gap: 24px`.
  - `canvas/WAL-12.dc.html` state sent: TopBar "Balance help", content `padding: 8px 20px 16px`.
  
  The board wins over R4-PAY-11's "96 from the top", which only fits the headerless PAY-05..08.
- **Fix:**
  1. `sent.tsx`: set `headerShown: false` and `<Screen topInset …>`, and wrap the AsyncStatus in `View style={{ paddingTop: 56 }}`.
  2. `cancelled.tsx`: wrap `Cancelled`'s AsyncStatus in `View style={{ paddingTop: 72, gap: space['6'] }}`.
  3. `help.tsx:160`: change `result` to `{ paddingTop: space['2'] }`.
- **Test:** `navigation/wallet.test.tsx` and `booking.test.tsx`: the wrapper style `paddingTop` is 8 and 72 respectively. `account.test` / support test: SUP-05 sets `headerShown: false`.
- **Done when:** the three values match the boards.
- **Device check:** yes. Glance at SUP-05, VIS-05 and WAL-12 sent: no empty header bar, and the status sits mid-upper screen.
- [x] **Status:** fixed. Tests: `navigation/wallet.test.tsx` balance help sent (paddingTop 8); `navigation/booking.test.tsx` VIS-05 (paddingTop 72, gap 24) and NG-BV-12 (SUP-05 header hidden).

### R5-DS-6 · Low · AUT-03, WAL-13
- **Problem:** Continue is disabled with no explanation:
  - AUT-03, until both required boxes are ticked (`app/auth/consents.tsx:70`);
  - WAL-13, until a design is picked (`app/wallet/gift/design.tsx:21`).
- **Expected:**
  - `canvas/AUT-03.dc.html`: Continue enabled. ConsentRow has an `error` state (DS ConsentRow README).
  - `canvas/WAL-13.dc.html`: Continue disabled only while loading, with a design selected (`sel: 'birthday'`).
  - Button README: a disabled button explains why nearby.
- **Fix:**
  1. AUT-03: drop `disabled`. On press with a required box unticked, set that ConsentRow's `error` to a new key `aut.consents.required: 'Tick this to continue'` and don't submit. Add a Copy review row.
  2. WAL-13: when settings load and `draft.design` is null, preselect `gift.designs[0]` (`giftDraft.set`). Keep `disabled={!gift}` only.
- **Test:**
  - `navigation/auth-flow.test.tsx`: pressing Continue with nothing ticked shows "Tick this to continue" twice and posts nothing.
  - `navigation/wallet.test.tsx`: WAL-13 opens with the first design checked and Continue enabled.
- **Done when:** both tests pass.
- **Device check:** no.
- [x] **Status:** fixed. Tests: `navigation/auth-flow.test.tsx` OTP → consents ("Tick this to continue" ×2, nothing posted); `navigation/wallet.test.tsx` › R5-DS-6.

### R5-OFR-1 · Low · OFR-01 (paused)
- **Problem:** the paused Banner body is always `offer.paused.body` "The clinic has paused this offer for now." (`app/offers/[id]/index.tsx:104`, `en.ts:798`).
- **Expected:** `canvas/OFR-01.dc.html` state paused: "The clinic has paused this offer for now. Packages are still available at the regular price." The fact is in the data when the offer's CTA targets packages (seed `cta.href` "/wallet/buy-package").
- **Fix:**
  1. Add `'offer.paused.bodyPackages': 'The clinic has paused this offer for now. Packages are still available at the regular price.'`.
  2. Use it when `offer.cta.href.startsWith('/wallet/buy-package')`; keep the short body otherwise.
  3. Narrow `docs/deviations.md:31` (row "OFR-01 paused") to campaigns that don't target packages.
- **Test:** `navigation/discovery.test.tsx` OFR-01 paused: a package offer shows the long body, and a facials offer shows the short one.
- **Done when:** that test passes.
- **Device check:** no.
- [x] **Status:** fixed. Test: `navigation/discovery.test.tsx` › R5-OFR-1.

### R5-X-1 · Low · STF-02, STF-03, TRT-04, TRT-05, BKG-01
- **Problem:** `priceLabel` (`apps/mobile/src/booking/summary.ts:19`) builds `From $50 / per area`. The stored unit already contains "per" (`parsePrice`, `apps/api/src/staff/routes.ts:157`; seed `"unit":"per area"`). This shows on:
  - staff rows and summaries (`staff/services/index.tsx`, `services/[id]/index.tsx:165`)
  - customer search (`treatments/search.tsx:94`)
  - related rows (`treatments/[id].tsx:260`)
  - the booking list (`book/service.tsx:147`)
- **Expected:** `canvas/TRT-05.dc.html` "From $50 per area"; `STF-02.dc.html` "Laser · from $50 per area".
- **Fix:** in `summary.ts:19`, use `${t('price.from')} ${money(amount)} ${unit}` (a space, no slash). If a unit doesn't start with "per", prefix "per " so legacy rows still read correctly.
- **Test:** `apps/mobile/src/booking/booking.test.ts`: `priceLabel({kind:'perUnit', amount:50, unit:'per area'}, null) === 'From $50 per area'`, and with `unit:'area'` the same result.
- **Done when:** no " / " is left in the perUnit branch.
- **Device check:** no.
- [x] **Status:** fixed. Test: `booking/booking.test.ts` › priceLabel (R5-X-1). Note: the DS `PriceTag` component still renders `$50 / {unit}` as in the design-system bundle; not in this item's scope.

## Phase 4: staff, API and notifications (Low)

### R5-API-2 · Low · STF-09, STF-42
- **Problem:** `priceText` (`apps/api/src/staff/routes.ts:161-162`) writes `$${p.amount}`, so a 1250 price reads "$1250" in the STF-09 change lines (`:226`) and the STF-42 rows (`:1131`, `:1144`).
- **Expected:** D-QA-11 / D-N13-12: "$1,250", cents only when present. Board copy: `canvas/STF-09.dc.html` "Price: $320 → $250 (lower face)"; `STF-42.dc.html` "Changed · price $55 → $50 per area".
- **Fix:**
  1. In `priceText`, format every amount with `money(Math.round(x * 100))` from `apps/api/src/money.ts`.
  2. Keep "from " lower case (it sits mid-sentence) and the unit as stored.
- **Test:** `apps/api/src/staff/staff.test.ts`: a service price change 1250 → 1100 gives the approval summary "Price: $1,250 → $1,100"; an import row from "$55 per area" to "$50 per area" gives "price $55 per area → $50 per area".
- **Done when:** `priceText` contains no raw `$${`.
- **Device check:** no.
- [x] **Status:** fixed. Tests: `apps/api/src/staff/staff.test.ts` › R5-API-2 (approval summary "Price: $1,250 → $1,100"; import "price $55 per area → $50 per area").

### R5-NTF-2 · Low · NTF-02
- **Problem:** the SMS template (`apps/api/src/notifications/templates.ts:246`) writes `Free changes until ${d.freeRel} ${d.freeTime}:`. `relativeDay` returns "on Thu 16 Oct" beyond tomorrow, so the text reads "until on Thu 16 Oct 2:30 am:".
- **Expected:** `canvas/NTF-02.dc.html`: "Nano Beauty: reminder, 12D HIFU tomorrow at 2:30 pm. Free changes until today 2:30 pm: [short link]".
- **Fix:** in the SMS branch, use `d.freeRel.replace(/^on /, '')`, which gives "until Thu 16 Oct 2:30 am:". The push body ("Free changes end on Thu 16 Oct at …") stays as it is.
- **Test:** `apps/api/src/notifications/templates.test.ts`: `renderChannels('NTF-02.reminder', atSendTime(...))` with reminderHours 72 and freeChangeHours 24 (October instants, D-QA-13): the sms contains "Free changes until Sat 17 Oct" and not "until on".
- **Done when:** the sms template no longer prints "until on".
- **Device check:** no.
- [x] **Status:** fixed. Test: `apps/api/src/notifications/templates.test.ts` › R5-NTF-2.

### R5-STF-8 · Low · STF-23
- **Problem:** request rows (`apps/mobile/src/app/staff/today.tsx:57-61`):
  - icon `calendar-x` for cancel requests and `calendar-blank` for moves
  - title "Move my visit: {name}" also for `call_needed`
  - subtitle "Late" instead of the window
- **Expected:** `canvas/STF-23.dc.html` QueueItems:
  - icon `calendar-x`, "Move my visit: Jenna T.", subtitle "Thu 11:30 → next week · inside 48 h"
  - icon `phone`, "Call back: Omar H."
- **Fix:**
  1. Icon: `phone` when `status === 'call_needed'`, otherwise `calendar-x`.
  2. Title: `t('today.callBack', { name })` for `call_needed`.
  3. Subtitle: replace `today.late` with `t('today.inside', { hours: settings.freeChangeHours })` → "inside 48 h", from `useSettings()`.
  4. New keys in `apps/mobile/src/i18n/en.ops.ts`: `today.callBack` "Call back: {name}", `today.inside` "inside {hours} h".
  5. Don't invent the "→ next week" part: the request carries only free text.
- **Test:** `apps/mobile/src/navigation/staffOps.test.tsx`: a late change request shows "inside 48 h"; a `call_needed` request shows "Call back: Omar H.".
- **Done when:** the keys exist, and `today.late` is no longer used in the row subtitle.
- **Device check:** no.
- [x] **Status:** fixed. `today.late` stays only on the STF-24 badge. Test: `navigation/staffOps.test.tsx` › R5-STF-8.

### R5-STF-10 · Low · STF-19, STF-15
- **Problem:**
  - Promo rows (`apps/api/src/staff/entities.ts:273`) are always "{description} · {used} of {limit} used" or "· {used} used".
  - Archived packages (`entities.ts:123`) read "Archived 12 Aug · 3 owners still using it".
- **Expected:** `canvas/STF-19.dc.html`:
  - "20% off facials · 38 of 100 used"
  - "15% off laser packages · until 31 Oct"
  - "$20 off first visit · no limit"
  - "25% off packages · starts 27 Nov"
  - "$50 off HIFU · used up (50 of 50)"
  - archived: "Halloween 2025 · 61 used"

  `canvas/STF-15.dc.html` archived: "Archived 12 Aug · 3 owners".
- **Fix:**
  1. Promo `subtitle(r, d, now, tz)`, checked in this order:
     - archived → "· {used} used"
     - `total_limit && used >= total_limit` → "· used up ({used} of {limit})"
     - `starts_at > now` → "· starts {d MMM}"
     - `total_limit` → "· {used} of {limit} used"
     - `ends_at` → "· until {d MMM}"
     - otherwise → "· no limit"

     Dates use `Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: tz })`. Use the row's own columns, and add them to the list query if they're missing.
  2. Package archived: `Archived ${when} · ${n} owner(s)`.
- **Test:** `apps/api/src/staff/ops.test.ts` (promo list): six rows with the board states give the six strings above; the package archive gives "Archived … · 1 owner".
- **Done when:** the subtitle covers all six branches.
- **Device check:** no.
- [x] **Status:** fixed. Test: `apps/api/src/staff/ops.test.ts` › R5-STF-10 (six STF-19 strings; archived package "· 1 owner").

### R5-DEV-3 · Low · STF-27, STF-30
- **Problem:** the profile returns only the last message text (`apps/api/src/staff/ops.ts:445`, contract `lastMessage` in `packages/contracts/src/staffOps.ts:259`). The "Messages" row opens the Inbox list (`apps/mobile/src/app/staff/customers/[id]/index.tsx:76`).
- **Expected:** `canvas/STF-27.dc.html`: the "Messages" row ("Last: “Thanks, see you Thursday”") opens STF-30 for that client.
- **Fix:**
  1. `ops.ts:445`: `SELECT id, message …`.
  2. Contract: add `lastMessageId: z.string().nullable()`, null when `!seesInbox`.
  3. Row `onPress` → `router.push('/staff/inbox/' + p.lastMessageId)`.
  4. Delete `docs/deviations.md:79` ("STF-27 Messages").
- **Test:**
  - `apps/api/src/staff/ops.test.ts`: the profile for a Front desk user has `lastMessageId`; for a role without `inbox.manage`, null.
  - `staffOps.test.tsx`: pressing Messages navigates to `/staff/inbox/<id>`.
- **Done when:** the contract field exists, the row navigates to the message, and row 79 is deleted.
- **Device check:** no.

---

**Time estimate for Claude Code:** about 3–4 hours, including tests and `npm run check`. R5-STF-1 is about 1 h (contracts, five endpoints, log redaction, tests); R5-API-1 about 45 min; the others 10–25 min each. R5-STF-2 is shorter until the owner answers.
- [x] **Status:** fixed. Tests: `apps/api/src/staff/ops.test.ts` › R5-DEV-3; `navigation/staffOps.test.tsx` › R5-DEV-3.

## Phase 5: deviations and the gate

1. `docs/deviations.md`: re-tag every "D-QA-32: kept (reason)" row as D-QA-40 says. The groups are in `D-QA-32-KEPT-ROWS.md`: C and D → "Owner accepted (D-QA-40)", A → "Waiting for data (D-QA-40)", B → leave for part 2 (except rows the items above remove).
2. QA-GATE §D regression check, then §E report.
