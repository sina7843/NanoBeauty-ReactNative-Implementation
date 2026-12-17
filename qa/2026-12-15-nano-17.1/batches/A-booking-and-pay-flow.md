# Batch A: Booking and the pay flow (customer)

Items: 20. Work them top to bottom. Line numbers are for commit `8001d68`; if a line moved, grep for the quoted code or key.
Shots named in backticks are in `../evidence/` (JPEG); other shot names are for our records. Open one only when the text alone is not enough.

## NF-01 · high · BKG-08 c00 `pay=paid` (plan full/financed); BKG-09 c01 `confirmed`, c02 `notyet`
- **What's wrong:** After Pay in full, PAY-05 → "Book in Fresha" opens BKG-08, which reads "Deposit paid · $550.00" and "Your deposit is saved in Wallet / $550.00 · taken off your bill at the visit". Back from Fresha, BKG-09 "not yet" reads "Your $550 deposit stays in your Wallet." The BKG-09 confirmed state says "Your deposit will be taken off your bill at the visit." Klarna/Affirm prepayments get the same deposit copy.
- **Expected:** The v1.4 BKG-08/09 boards only draw the deposit (an amounts-only change), so no board state exists for full or financed. The copy should name the plan the way PAY-05 and WAL-14 already do: "Paid in full" / "Paying over time", "Your payment is saved in Wallet and applied at your visit."
- **Where:** `apps/mobile/src/app/book/fresha.tsx:208`, `:220`; `apps/mobile/src/app/book/fresha-return.tsx:153`, `:216`. The keys are at `apps/mobile/src/i18n/en.ts:341`, `:345-346`, `:355`, `:357`. The plan comes from `status.data.deposit.plan` (API `apps/api/src/wallet/prepay.ts:160`).
- **Fix:** Pick the copy by `deposit.plan`. Add plan keys (for example `fresha.pay.paid.full` "Paid in full · {amount}", a "Your payment is saved in Wallet" row, `ret.payment.stays`, `ret.payment.confirmed`), worded from `pay.full.paid.*` and `dep.title.full/financed` (`en.ts:286-287`, `:361-362`). The new wording goes to copy review.
- **Source:** device-confirmed (check 10, customer A: BKG-08 c00 and BKG-09 c02). The confirmed-state line (`:153`) is static.

## NF-71 · med · BKG-08 "Continue to Fresha" after prepay is turned on
- **Wrong:** if the clinic turns on Pay before booking while a customer's app has the old settings cached, "Continue to Fresha" does nothing. The server answers 409 `PREPAY_REQUIRED`, and the screen sets `refused`. But the screen picks its layout from the cached `prepay.on`, so the prepay-off screen stays and nothing happens. This happened twice. Resuming the app doesn't refetch settings; only a force-stop does. Shot: `cmp-BKG08-dead-T`.
- **Where:** `apps/mobile/src/app/book/fresha.tsx:106-114` (409 → `/v1/prepay/status`, else `setRefused(true)`), `:172` (`if (prepay.on)`).
- **Fix:** on `PREPAY_REQUIRED`, refetch the settings query and render the notpaid branch whenever `refused` is set. Also refetch settings when the app comes to the foreground.
- **Also:** BKG-08 c04 `notpaid` can't be reached because of this. With prepay on from the start, How booking works sends people to payment and never to `/book/fresha`.

## NF-04 · med · BKG-01 c00 `state=one` (after a sign-out and sign-in on the same phone)
- **What's wrong:** The booking basket outlives sign-out. Right after customer B signed in, BKG-01 already had customer A's 12D HIFU ticked. The next person on a shared phone sees the previous customer's treatment choice.
- **Expected:** Each signed-in person starts with an empty basket. The basket should still survive the sign-in detour, as BOOK 17 says.
- **Where:** The basket is module state (`apps/mobile/src/booking/basket.ts:13`) and is never cleared. `apps/mobile/src/auth/AuthProvider.tsx:94-95` (sign-out) and `:45-46` (session expired) clear `giftDraft` but not the basket.
- **Fix:** Call `basket.clear()` next to `giftDraft.clear()` in both places. Leave the sign-in path alone.
- **Source:** device-confirmed (customer B, shot BKG01-basket-left-from-A-L).

## NF-10 · med · PAY-07 `ctx=other`
- **What's wrong:** When a customer leaves Klarna/Affirm for a full or financed prepayment, PAY-07 offers only "Choose a method". The board's tertiary "Cancel booking" (→ Home) is missing, so the modal's close is the only other way out. The gap is older than NANO-17, but NANO-17 now sends every full and financed prepayment here.
- **Expected (board):** "Choose a method" plus tertiary "Cancel booking" → HOM-02.
- **Where:** `apps/mobile/src/app/pay/status.tsx:219-221`. The `home` tertiary is already built at `:121-125`.
- **Fix:** Add a tertiary under "Choose a method" that goes Home, labelled "Cancel booking" as on the board (new key).
- **Source:** device-confirmed in round 3 (Klarna checkout settled as cancelled with a dev tool, shot `cmp-PAY07-cancel-E`).

## NF-08 · med · PAY-01 c02 `ctx=financed`
- **What's wrong:** The Klarna and Affirm rows have no subtitle.
- **Expected (board):** "Pay in 4 or monthly. Klarna checks eligibility." and "Monthly payments. Affirm checks eligibility."
- **Where:**
  - The row detail is `m.note` for every non-card method (`apps/mobile/src/app/pay/method.tsx:108`), and the API always sends `note: null` (`apps/api/src/wallet/routes.ts:787`).
  - The API comment just above says these board details "are the app's copy", but there are no such keys in `en.ts`.
  - Deviation row 148's "no instalment notes" covers `ctx=package` only.
- **Fix:** Add `pay.method.klarnaSub` / `pay.method.affirmSub` and return them from `detail()` for `klarna` / `affirm` (keep `null` for `ctx=package` if row 148 should hold there).
- **Source:** device-confirmed.

## NF-79 · med · BKG-12 after a payment (`prepay=paid`) · owner decision D-QA-73
- **Wrong:** with a payment already made, step 1 still says «Choose how to pay: A $25 deposit…, the full amount, or over time…» (shot `BKG12-paid-L`).
- **Fix:** when the customer has an unbooked prepayment, step 1 says what was paid: title «Your payment is saved», body «Your $550.00 payment is saved in your Wallet.» (deposit: «Your $25.00 deposit is saved in your Wallet.»; over time: «Your $550.00 payment with Klarna is saved in your Wallet.»). Steps 2 and 3 stay.
- **Where:** `apps/mobile/src/app/book/how-it-works.tsx:96-110` (`payList`) and the step-1 render; prepay status from `apps/mobile/src/payments/prepay.tsx`.
- Add the copy rows to the copy review table.

## NF-80 · low · BKG-12 on the "Not sure yet" path · owner decision D-QA-74
- **Wrong:** with `notsure=1` step 1 lists «the full amount» and Klarna/Affirm, which PAY-12 never offers for an empty basket (shot `BKG12-notsure-C-L`).
- **Fix:** when `notsure=1`, step 1 mentions only the deposit: reuse the existing deposit part of `payList` (`how.pay.deposit` / `how.pay.depositPlain`, built from the switches) and leave out the full and over-time parts.
- **Where:** `apps/mobile/src/app/book/how-it-works.tsx:96-110`. Retire `docs/deviations.md` row 131 (batch F).

## NF-13 · med · BKG-01 c00 `state=one` with 12D HIFU picked (also c02 `several`)
- **What's wrong:** Picking 12D HIFU turns the CTA into "Choose laser areas". HIFU is not laser. Since the clinic import, per-area treatments also include HIFU, RF, fillers and anti-wrinkle injections.
- **Expected:** "Choose areas", as on TRT-05. The board's `state=several` draws "Choose laser areas" only because its sample basket holds laser; see the design-side notes.
- **Where:** `apps/mobile/src/app/book/service.tsx:64-65` → key `bkg.chooseLaserAreas` (`apps/mobile/src/i18n/en.ts:1129`).
- **Fix:** Use `trt.chooseAreasCta` "Choose areas" (`en.ts:958`), or keep "Choose laser areas" only when every per-area item in the basket is laser.
- **Source:** device-confirmed.

## NF-14 · med · BKG-01 c00 `state=one`
- **What's wrong:** The picker now lists every bookable treatment (about 45 rows). That pushes "Browse all treatments" and the new "Not sure yet? Hold a visit with a $25 deposit" link to the very bottom, and the screen no longer reads like the board.
- **Expected (board):** A short list (4 rows) with both links right under it.
- **Where:** `apps/mobile/src/app/book/service.tsx:162-164` (`live` = every in-visit service), links at `:215-231`.
- **Fix (owner decision D-QA-76):** the short list = the STF-34 Popular treatments, 4 rows as on the board, plus anything already picked. Search finds the rest. "Browse all treatments" and "Not sure yet? Hold a visit with a $25 deposit" sit right under the short list.
- **Source:** device-confirmed.

## NF-20 · low · TRT-05 c02 `price=fixed` (also range/perunit/promo); HOM-02 c03 `visit=none`
- **What's wrong:** In hand-off mode, "Book this treatment" and "Book again" carry `iconAfter="arrow-square-out"`, but the next screen is in-app (BKG-12), not Fresha.
- **Expected (board):** No trailing icon (HOM-02 draws `calendar-plus` only).
- **Where:** `apps/mobile/src/app/treatments/[id].tsx:114`; `apps/mobile/src/home/MemberHome.tsx:226`.
- **Owner decision D-QA-72:** the route stays as coded (every hand-off entry goes through BKG-12). Only drop the trailing icon. Fix the TRT-05 row of `reference/design-v1.4/CHANGES.md` to say "Book this treatment → BKG-12" (see batch F).
- **Source:** static, device check pending.

## NF-16 · med · TRT-05 c00 `price=from` (header); PAY-12 c00 `cart=big` (basket)
- **What's wrong:** 12D HIFU's header duration reads "10 to 60 min" while its facts say "15 to 45 min". On PAY-12 the basket reads "Full face · 10 min" and "1 treatment · 10 min".
- **Expected (board):** "15 to 45 min" on TRT-05. PAY-12 shows 60 min for the same basket.
- **Where:** seed `content/clinic-2026-12/seed/services.json:20` (`duration_label` "10 to 60 min") and `:21` (`duration_min` 10), against `:138` (`facts.duration` "15 to 45 min").
- **Fix:** Confirm the real length with the clinic, then make `duration_label`, `duration_min` and `facts.duration` agree. Check whether the import takes `duration_min` from the low end of the label; if it does, a basket total will always be too short.
- **Source:** device-confirmed (data).

## NF-21 · low · PAY-10 c02 `plan=full` (opened from PAY-01)
- **What's wrong:** "Choose another way to pay" calls `router.back()`. Opened from PAY-01, that lands on PAY-01 (the same plan's methods), so switching from a deposit to Pay in full takes one more Back.
- **Expected (board):** It links to PAY-12.
- **Where:** `apps/mobile/src/app/pay/etransfer/index.tsx:77` (`useChooseAnother`, `:75-78`).
- **Fix:** `router.dismissTo('/pay/choose')`, keeping `notsure` when it's present.
- **Source:** static, device check pending.

## NF-61 · low · PAY-10 c02 opened from "View e-Transfer details" after "I've sent it"
- **Wrong:** once a code is marked sent, the details screen still offers "I've sent it" and "Choose another way to pay". `docs/deviations.md` row 134 says the step shouldn't be offered twice. Shot: `cmp-PAY10-c02-L-scroll-1-2`.
- **Where:** `apps/mobile/src/app/pay/etransfer/index.tsx:62` (`sent` codes render the same screen), footer `:117-130`.
- **Fix:** when `et.status === 'sent'`, show the details read-only, with a single "See e-Transfer status" action.

## NF-72 · low · BKG-01 c08 `prepay=pending`, gate `wait`
- **Wrong:** the footer text matches the board, but "See e-Transfer status" stays disabled until a treatment is ticked. It only opens the status screen, so it doesn't need one. Shot: `cmp-BKG01-c08-T`.
- **Where:** `apps/mobile/src/app/book/service.tsx:118` (`disabled={!summary?.lines.length || …}` for every footer mode). The pending step comes from `apps/mobile/src/payments/prepay.tsx:121-125`.
- **Fix:** when `pending && !pending.fresha`, enable the button whatever the basket holds.

## NF-70 · low · BKG-08 c05 `prepay=off`
- **Wrong:** the badge reads "Assumption: depends on what Fresha allows" and sits under the carry-over list. The board shows "Depends on Fresha settings" under What to expect. Shot: `cmp-BKG08-c05-T`.
- **Where:** `apps/mobile/src/app/book/fresha.tsx:267` (`fresha.assumption`, `apps/mobile/src/i18n/en.ts:1164`). The prepay branch already does it right at `:237` (`fresha.pay.depends`, `en.ts:353`).
- **Fix:** use `fresha.pay.depends` and the same placement in the prepay-off branch.

## NF-22 · low · PAY-12 (no board state: 409 `CHOICE_NOT_OFFERED`)
- **What's wrong:** After a 409 the choices refetch, but the banner is the generic "Something went wrong / Please try again."
- **Expected:** The API's own message: "That way to pay isn’t offered for this visit. Choose another." (`apps/api/src/wallet/prepay.ts:251`).
- **Where:** `apps/mobile/src/app/pay/choose.tsx:162` (with `:120`).
- **Fix:** Show the API message, or an i18n string with the same meaning.
- **Source:** static (Part 1).

## NF-40 · low · PAY-12 c00 (header back button, a11y)
- **What's wrong:** The header back button on PAY-12 is announced as "book" (the route group name).
- **Expected:** "Back" (as ACC-11 does with `headerBackTitle: t('common.back')`).
- **Where (likely cause):** The shared header passes the navigator's back `label` straight to `StackBack` (`apps/mobile/src/navigation/headerOptions.ts:23`). For the pay stack's first screen that label is probably the previous route's name: the `book` modal group, which has no title (`apps/mobile/src/app/_layout.tsx:91`).
- **Fix:** Confirm where the label comes from. Then either give the `book` group screen a title, or let `StackBack` fall back to `t('common.back')` when the label is a bare route name.
- **Source:** device-confirmed.

## NF-41 · low · BKG-08 c00 `pay=paid`
- **What's wrong:** "Your treatment · 12D HIFU" leaves out the area.
- **Expected (board):** "12D HIFU · lower face" (treatment plus area).
- **Where:** `apps/mobile/src/app/book/fresha.tsx:70` (`names` uses the service name only).
- **Fix:** Append `item.areas.names` when present, in the same format as the BKG-01 basket.
- **Source:** device-confirmed.

## NF-42 · low · PAY-12 c00 (Pay in full card)
- **What's wrong:** The subtitle lists the methods as "Apple Pay, Google Pay, Card or Interac e-Transfer."
- **Expected (board):** "Card, Apple Pay, Google Pay or Interac e-Transfer."
- **Where:** `apps/mobile/src/app/pay/choose.tsx:56` (the order is the API's `c.methods` order).
- **Fix:** Sort to a fixed display order (card, apple_pay, google_pay, etransfer) before `orList`. Deviation row `docs/deviations.md:146` accepts that the list is built from the methods the API offers, but it doesn't set the order.
- **Source:** device-confirmed.

## NF-62 · low · BKG-09 c03 `notvisible`
- **Wrong:** the app draws the state (`apps/mobile/src/app/book/fresha-return.tsx:158`), but `GET /v1/bookings/handoffs/:id` never returns `notvisible` (`apps/api/src/visits/routes.ts:296-337`).
- **Fix:** return `notvisible` when the hand-off is older than the sync window and no Fresha booking matched. Otherwise drop the client branch and record a deviation.
