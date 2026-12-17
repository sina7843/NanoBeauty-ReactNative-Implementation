# Batch B: Wallet, receipts and messages (customer + API)

Items: 16. Work them top to bottom. Line numbers are for commit `8001d68`; if a line moved, grep for the quoted code or key.
Shots named in backticks are in `../evidence/` (JPEG); other shot names are for our records. Open one only when the text alone is not enough.

## NF-02 · high · WAL-01 c06 `deposit=unused` (plan full/financed); c07 `deposit=pending` (plan full)
- **What's wrong:** The Wallet row for a $550 Pay-in-full payment reads "Booking deposit · 12D HIFU · Full face · Unused · $550.00". WAL-14 for the same payment correctly says "Paid in full". The pending e-Transfer row has the same hardcoded title, so a pending full e-Transfer (Leila) would also read "Booking deposit".
- **Expected:** The row is titled by plan, as WAL-14, STF-27 and WAL-06 already are: "Booking deposit" / "Paid in full" / "Paying over time".
- **Where:** `apps/mobile/src/app/(tabs)/wallet.tsx:96` (unused rows) and `:105` (pending row; `pending.plan` exists in `packages/contracts/src/wallet.ts:290`).
- **Fix:** Reuse the STF-27 helper `planLabel(d)` (`apps/mobile/src/staff/DepositsSection.tsx:20`) for both titles. It picks `dep.title` / `dep.title.full` / `dep.title.financed` (`en.ts:360-362`).
- **Source:** device-confirmed for the unused row (check 10). The pending row is static, device check pending (Leila, WAL-01 c07).

## NF-86 · med · PAY-11 c03 after the expiry job contradicts its message · owner decision D-QA-83
- **Wrong:** the expiry message (NTF-14 `expired`) says «If you’ve sent NB-S5K2, you don’t need to do anything…», but it opens PAY-11, which says «It didn’t arrive within 2 days, so the request was cancelled. Check your bank app, or pay another way.» (shot `PAY11-c03-T-L`).
- **Fix:** when the request was closed by the expiry job (not by staff "Not received"), PAY-11 follows PAYMENT-RULES §4: title «We haven’t matched your e-Transfer yet», body «If you’ve sent NB-S5K2, you don’t need to do anything. The clinic checks e-Transfers every day and will confirm it. If you haven’t, pay another way.», button «Pay another way». Staff "Not received" keeps today's text. A late staff "Mark as received" on an expired request already works (`/v1/staff/etransfers/:reference/confirm` doesn’t refuse a `cancelled` attempt); keep it that way and add a test.
- **Where:** `apps/mobile/src/i18n/en.ts:336-337` (`pay.ets.expired.*`), the PAY-11 screen (`apps/mobile/src/app/pay/etransfer/status.tsx`), `apps/api/src/notifications/templates.ts:224-231`, `apps/api/src/wallet/etransfer.ts` (the expiry job).

## NF-45 · med · WAL-01 c07 (pending e-Transfer + sent gifts)
- **Wrong:** "Receipts and history" appears twice (inside the list and again after GIFTS YOU SENT), and "Something’s wrong with a balance?" is missing. Customer: Leila (only a pending e-Transfer deposit + a sent gift).
- **Expected:** one "Receipts and history" row at the end of the list, and the balance-help link under the buttons (WAL-01 c07).
- **Where:** `apps/mobile/src/app/(tabs)/wallet.tsx:154` (`!owned.length && sent.length` adds a second history row because `owned` doesn't count deposit rows) and `:156` (link gated on `owned.length`).
- **Fix:** base both conditions on "the main list rendered" (deposit rows or owned instruments), not on `owned.length` alone.

## NF-12 · med · WAL-14 c06 `plan=deposit`, `status=refunded` (e-Transfer)
- **What's wrong:** A deposit refunded by e-Transfer reads "Refunded by e-Transfer" / "The clinic sent it back by e-Transfer."
- **Expected (v1.4 wording, shown on PAY-09 per D-QA-85):** «Refunded by Interac e-Transfer» / «The clinic sent it to the email you paid from.»
- **Where:** `apps/mobile/src/i18n/en.ts:390-391` (used at `apps/mobile/src/app/wallet/deposits/[id].tsx:238-239`).
- **Fix (owner decision D-QA-85):** refunded deposits keep opening PAY-09 (today). On PAY-09, when the deposit was refunded by e-Transfer, use the two strings above for the refund status: `rcpt.deposit.refunded` (`apps/mobile/src/app/pay/receipt/[id].tsx:74-75`) gets an e-Transfer variant. Also set `dep.refunded.etTitle` / `etBody` (`apps/mobile/src/i18n/en.ts:390-391`) to the same words. Don't delete code. Check with an STF-27 e-Transfer refund.
- **Source:** static, device check pending (refund one deposit by e-Transfer from STF-27).

## NF-65 · low · WAL-14 c06 / c09 `status=refunded`
- **Wrong:** after a refund, the deposit leaves the Wallet. History rows and the message open the PAY-09 receipt, and deep links to `/wallet/deposits/<id>` are refused. So the WAL-14 refunded copy (`dep.refunded.*`, including NF-12's e-Transfer wording and "Klarna updates your payment plan") is never shown.
- **Where:** `apps/mobile/src/app/wallet/history.tsx:84-91` (any row with an `orderId` goes to the receipt).
- **Owner decision D-QA-85:** keep today's behaviour (history rows and the message open PAY-09). No code change here; see NF-12 for the copy. Remove WAL-14 c06/c09 from `docs/` traceability if they are listed as required states.

## NF-58 · low · PAY-09 c05 refunded receipt / WAL-06 refund row (check 19)
- **Wrong:** right after the Owner refunds Nina's Klarna payment, her receipt says "Status · Refunded" while the card under it says "Refund RF-B89EFE · In progress", and the history row says "Refund in progress". She gets no message. Shots: `cmp-CHK19-receipt-nina-1`, `CHK19-history-nina`.
- **Cause:** a provider refund is stored as `pending` and the customer is notified only when the provider confirms (`apps/api/src/wallet/deposits.ts:386-389`). The dev provider never confirms, the same gap as NF-07. The receipt status reads the order, which is already `refunded`.
- **Fix:** while the refund is pending, show "Refund in progress" as the receipt status (board PAY-09 c05 shows the settled state only). Add the dev-only "settle" control from NF-07 so the refunded text (`dep.refunded.bodyFinanced`, "{method} updates your payment plan…") and the refund message can be tested.

## NF-07 · med · PAY-05 c01 `ctx=financed`
- **What's wrong:** On a dev build, Klarna/Affirm can't be finished. "Continue to Klarna" opens `https://pay.example.invalid/klarna/…` (DNS error). The dev provider only approves Klarna/Affirm through `control.settle`, which only the tests call. The owner can't run check 22, and PAY-05 financed can't be seen.
- **Expected:** A dev or staging build lets a tester approve, decline or cancel a Klarna/Affirm attempt.
- **Where:** `apps/api/src/integrations.ts:301` (comment "Klarna/Affirm wait on their hosted page until `control.settle`"), `:324` (redirect URL), `:374` (`settle`).
- **Fix:** Add a dev-only test control, served by the API only when the dev provider is in use and never in production. For example, the redirect URL could open a small "Approve (test) / Decline (test) / Cancel" page that calls `control.settle` and returns to the app's return URL. A dev route such as `POST /v1/dev/payments/:providerRef/settle` would also work.
- **Source:** device-confirmed (customer B, check 22, shot PAY-klarna-sheet-L).
- **Scope now (check 22 passed with a dev tool outside the app):** add only the dev-only "settle" control (dev/test builds, never production) so testers can complete or cancel a Klarna/Affirm checkout and a pending provider refund from the app. The checkout itself already works.

## NF-85 · low · Payment message shows the value, not the amount charged (financed) · owner decision D-QA-82
- **Wrong:** after a $585.43 Klarna charge the message reads «Payment made: $550 for 12D HIFU · Full face» (shot `CHK22-msgs-E-L`); the receipt says $585.43.
- **Fix:** for `ctx=financed`, the push and in-app body read «Payment made: $585.43 with Klarna, including the $35.43 fee, for 12D HIFU · Full face. Next, pick your time in Fresha.» Use `chargedCAD`/`feeCAD`. With a 0 fee, no fee clause. Full and deposit stay as they are. This decision overrides the "with the value" line of PAYMENT-RULES §7 for messages only; the Wallet still shows the value.
- **Where:** `apps/api/src/notifications/templates.ts:116-128` (`payment_receipt`); the email subject at `:322` already uses `d.total`.

## NF-84 · low · Receipt shows the trade name, not the legal name · owner decision D-QA-80
- **Wrong:** PAY-09 prints `clinic.name` («Nano Beauty»). A tax receipt should carry the registered business name.
- **Fix:** add optional `clinic.legalName` (and optional `clinic.gstNumber`) to clinic settings, editable where the Owner edits clinic details. PAY-09 and the NTF-05 email receipt print `legalName ?? name`, and the GST number when set.
- **Value:** not known yet. The public trade name is «Nano Beauty Star» (website footer); the registered name will come from the clinic. Ship the field empty (falls back to the name).
- **Where:** `apps/mobile/src/app/pay/receipt/[id].tsx:85-86`; the settings schema and the clinic-details editor.

## NF-78 · low · NTF-13 e-Transfer received message · amount without cents
- **Wrong:** «We’ve received your $550 e-Transfer (NB-3P9X)»; other money in messages has cents.
- **Where:** `apps/api/src/notifications/templates.ts:215-217` (`NTF-13.etransfer_received`), and the caller that formats `d.amount`.
- **Fix:** format with the shared money formatter («$550.00»). Check the other templates for the same.

## NF-46 · low · WAL-01 c06 (package row)
- **Wrong:** Laser package row shows only "Laser package · 3 of 6 left"; no "Underarm · use by 28 Feb 2027" line. Row order is deposit, gift card, package; board is deposit, package, gift card.
- **Where:** package rows in `apps/mobile/src/app/(tabs)/wallet.tsx` (`InstrumentRow`, `others` order at `:142`).
- **Fix:** add the area · use-by subtitle for packages and sort packages before gift cards.

## NF-47 · low · WAL-14 c03 / c02 → "Ask for a refund"
- **Wrong:** for a Klarna plan (and for Pay in full) the help sheet is titled "HELP WITH DEPOSIT REFUND".
- **Where:** `apps/mobile/src/app/wallet/deposits/[id].tsx:188` uses `dep.refundTopic` ('Deposit refund', `apps/mobile/src/i18n/en.ts:396`) for every plan.
- **Fix:** plan-aware topic ("Refund", or "Refund of a Klarna payment"), same pattern as NF-01.

## NF-48 · low · Visit detail (check 21)
- **Wrong:** the visit card shows "555 6th St #130, New Westminster"; every other screen (Home clinic card, receipts) shows "#132".
- **Where:** the only "#130" in the repo is the default in `apps/api/migrations/0001_app_settings.sql`; the visit screen appears to read that old setting instead of the imported clinic address.
- **Fix:** read the address from the same clinic source as Home, or update the setting in the import.

Check 21 itself passes (no fee wording; "Changes now go through the clinic"). Copy nit: the amount prints as "$550" not "$550.00" (`apps/mobile/src/booking/visits.ts:71`). PAY-11 c00 (Emma, pending e-Transfer) matches the board.

## NF-27 · low · WAL-14 c04 `status=pending`
- **What's wrong:** The pending badge uses `hourglass-medium`. The gap predates NANO-17 (it is from NANO-16).
- **Expected (board v1.3.1 and v1.4):** `clock`.
- **Where:** `apps/mobile/src/app/wallet/deposits/[id].tsx:42`.
- **Fix:** `icon: "clock"`, or record a deviation (WAL-01 and WAL-06 use the hourglass for pending rows).
- **Source:** device-confirmed in round 3 (Leila, `cmp-WAL14-c04-L-scroll-1-2`).

## NF-60 · low · WAL-14 c04 `status=pending`
- **Wrong:** the info card leaves out "We'll let you know when it arrives." (Leila, `cmp-WAL14-c04-L-scroll-1-2`).
- **Where:** `apps/mobile/src/i18n/en.ts:380` (`dep.pending.body`), used at `apps/mobile/src/app/wallet/deposits/[id].tsx:141-142`.
- **Fix:** add the sentence, as on the board.

## NF-17 · med · WAL-14 c02 `plan=full`: "Paid on" time (to verify)
- **What's wrong:** WAL-14 shows "Paid on Mon 14 Dec, 3:57 am" for `paid_at` 2026-12-14T10:57:19Z. Node on the test PC (tz data 2025b, ICU 77.1) gives 2:57 am for America/Vancouver. The phone and Node disagree by one hour, and it isn't yet known which one is right.
- **Expected:** The clinic-local time for `paid_at`.
- **Where:** `apps/mobile/src/app/wallet/deposits/[id].tsx:213` → `clinicDayTimeShort` → `clinicTime` (`apps/mobile/src/i18n/format.ts:38-41`, `Intl.DateTimeFormat` with `timeZone`).
- **Fix:** First find which side is right.
  1. Run the same `Intl.DateTimeFormat('en-US', { timeZone: 'America/Vancouver', hour: 'numeric', minute: '2-digit' })` call on the phone (Hermes) and in Node.
  2. Compare the tz data each one ships.
  3. Check whether the rules for America/Vancouver changed for 2026 (BC's year-round time plan). If they did, the phone may be the correct one and Node's 2025b data is stale.

  Either way, one side's clinic times are off by an hour everywhere:
  - If Hermes is wrong, the app is off (visits, offers, staff queues).
  - If Node is wrong, the API is off (clinic-day logic, notifications, the policy "updated" date).

  Fix the stale side's tz data, and raise this to high.
- **Source:** device-confirmed (display); cause to verify.
- **To verify only:** Vancouver is on permanent UTC−7 from Nov 2026 (`docs/docker.md:24-28`), so the phone's time is right. Check that the API image ships tz data 2026c or later (`node -e "console.log(process.versions.tz)"` in the API container). If it does, close NF-17 with no code change.
