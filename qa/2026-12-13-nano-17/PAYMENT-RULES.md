# Payment rules for NANO-17 (pay before booking, v2)

Sources:
- the clinic meeting of 13 Dec 2026 (`CLIENT-ANSWERS-2026-12-13.md` in this folder; it adds to `qa/2026-12-10-prepay/CLIENT-ANSWERS.md`);
- the clinic's Form 1 answers of 10 Dec 2026 (`qa/2026-12-10-prepay/CLIENT-ANSWERS.md`; its Q4 row, "Don't build a surcharge line", is superseded by §2 and D-QA-60);
- the owner's decisions of 13 Dec 2026;
- Stripe's public docs, read on 13 Dec 2026.

These rules replace the deposit-only flow of NANO-16 where they differ. Boards: design v1.4 (`reference/design-v1.4/`).

**Precedence (D-QA-69):** where a board fixture (an amount, a method, a date) disagrees with this file, this file wins. Amounts on boards are samples; the app reads them from settings.

## 1. Three ways to pay, chosen before Fresha (PAY-12, new)

| Choice | Offered when | Methods | Covers | On the day |
|---|---|---|---|---|
| **$25 deposit** (`prepay.amountCAD`) | Always, including when the customer has chosen no treatment ("Not sure yet"), except when an exact total is at or below the deposit (then only Pay in full) | Interac e-Transfer, or clinic credit ≥ deposit (D-QA-51). Card and wallets only if the Owner turns them on (off for this clinic) | Holds the visit | Taken off the bill. The rest is paid at the clinic POS |
| **Pay in full** | The basket has an **exact total** above $0 (see below) | Card, Apple Pay, Google Pay, Interac e-Transfer | The basket total | §3 difference rule |
| **Pay over time** | Exact total ≥ `prepay.financing.offerFromCAD` (**$500**, the clinic's number, Form 1 Q3) | Klarna, Affirm. Stripe shows only the providers whose range fits the amount | The basket total, plus the processing fee (§2) | §3 difference rule, on the basket total |

### One $500 threshold for Klarna and Affirm, everywhere
`offerFromCAD` gates every Klarna or Affirm offer in the app, not just PAY-12: packages (PAY-01 `ctx=package`) and gift cards too. Form 1's option A said "packages and prepayments over…", and the clinic wrote $500. Below it, PAY-01 lists card and wallets (and e-Transfer where offered) only. Today `apps/api/src/payments/stripe.ts` ANDs `financingMinCAD` on top of the provider ranges for deposits only (D-QA-52); NANO-17 applies `offerFromCAD` to every amount, checked on the price. The provider ranges (`FINANCING_RANGES_CENTS`) still apply, on the charged amount. Examples: Laser · Underarms · 6 sessions ($330) has no Klarna/Affirm; Biomicroneedling SQT · 4 sessions ($1,299) has both, at $1,382.24 with the sample fee.

### Exact total
Exactness is decided per basket line, on what the customer chose:
- **A line is exact** when the service price is `fixed` and there is nothing to choose, or when every row the customer chose (area, option or unit pack) has a fixed price. Examples: 12D HIFU · Full face $550 (the service price is `from 150`, but the chosen area is fixed); Anti-wrinkle injections · 20 units $159; Laser hair removal · Upper lip + Chin $100.
- **A line is not exact** when its price is `from`, `range`, `perUnit` or `consultation` and no priced row is chosen. Examples: Mesotherapy (consultation), Permanent eyeliner (consultation).
- **The basket is exact** when every line is exact. Its total is the sum, from `orderTotal()`.

When the basket is not exact, only the deposit is offered. PAY-12 then says: "Some prices are set at your consultation, so we take a $25 deposit now and you pay the rest at the clinic."

### Small totals
- **Free services:** the four $0 services are arranged by phone or text (`services.book_via = 'contact'`, D-QA-71). They can't be added to a visit, so they never reach PAY-12.
- **Exact total of $0** (only if the Owner sets a free service back to "In Fresha"): no payment step. BKG-12 goes straight to BKG-08, as when prepay is off (D-QA-59).
- **Exact total above $0 and at or below the deposit** (for example Brow tinting $25, or the $20 Consultation): PAY-12 shows only "Pay in full now". No deposit, no Pay over time.
- **Exact total below `offerFromCAD`:** Pay over time is not listed.

### A customer who already paid
A customer holding an unused prepayment who taps Book again goes straight to Fresha (BKG-08), as NANO-16 does for an unused deposit (`book/how-it-works.tsx`). PAY-12 is not shown, and HOM-02's paid card says what to do. To test PAY-12, use a customer without one.

### Where each choice goes
- **Deposit:** with e-Transfer as the only deposit method (this clinic), PAY-12 → PAY-10 directly. If the Owner turns on card or wallet deposits, PAY-12 → PAY-01 (`ctx=deposit`).
- **Pay in full:** PAY-12 → PAY-01 (`ctx=full`): wallet button, card, e-Transfer (→ PAY-10 with the full amount).
- **Pay over time:** PAY-12 → PAY-01 (`ctx=financed`): Klarna, Affirm. The provider's page checks eligibility and shows the plan.

### Highlighting Pay over time
Pay over time appears only from `offerFromCAD` ($500). From `prepay.financing.highlightFromCAD` (default **$500**) it goes first, on the tinted surface, with the eyebrow "Spread the cost" and the line "Split $1,064.15 with Klarna or Affirm" (the fee-inclusive amount, §2). With both at $500 it is always first when it appears. If the Owner lowers `offerFromCAD`, totals between the two list it last, plain. Example: Hydrafacial $175 gets the deposit and Pay in full only.

The app never works out instalment amounts. Klarna and Affirm show their own plans after the redirect.

### Provider limits
Stripe docs, Canada, CAD, read 13 Dec 2026. The app does not hard-code them.

| Provider | Option | Range |
|---|---|---|
| Affirm | Pay in 4 | CAD 50–500 |
| Affirm | Monthly instalments | CAD 100–30,000, 3–36 months |
| Klarna | Pay in 4 | CAD 1–8,000 |
| Klarna | Financing | up to CAD 10,000. The minimum depends on the term: 3 months CAD 15; 6 months CAD 25; 12 months CAD 60; 18 months CAD 90; 24 months CAD 120 |

Pages: https://docs.stripe.com/payments/affirm and https://docs.stripe.com/payments/klarna.

`offerFromCAD` = 500 is the clinic's choice (Form 1, Q3: it ticked "every payment, deposits included" and wrote $500 beside the other option; since the meeting the deposit is e-Transfer only, so $500 is the number that stands). It is checked on the basket total, before the fee. Stripe's Payment Element hides a provider when the charged amount (fee included) is outside its range: above $500 Affirm offers monthly instalments only. Both providers decide whether to approve each customer.

## 2. The processing fee on Klarna and Affirm (D-QA-60)

The clinic asked for it (meeting of 13 Dec, item 4: "the processing fee the clinic is charged is added on top of the price as an extra amount"), and the owner confirmed it on 13 Dec 2026.

**Setting** (STF-46, Owner only): `prepay.financing.fee = { enabled: boolean, percent: number, fixedCAD: number }`.
- **Default after 0023:** `{ enabled: true, percent: 0, fixedCAD: 0 }`. Nothing is added until the Owner types the clinic's Stripe rate. `mock:load` sets the sample 6% + $0.30.
- **Limits:** `percent` 0 to 15 with 2 decimals; `fixedCAD` 0 to 10. Save refuses anything else.

**Amount**, in integer cents, in `orderTotal(basket, method)` (API) only:
- `chargedCents = ceil((priceCents + fixedCents) × 10000 / (10000 − percentBasisPoints))`, where 6.00% = 600 basis points;
- `feeCents = chargedCents − priceCents`.
- So the clinic receives the full price after Stripe's fee. With `enabled: false`, or 0% and $0, `chargedCents = priceCents` and there is no fee row anywhere.

| Price | Charged with Klarna or Affirm (sample 6% + $0.30) | Fee |
|---|---|---|
| $550.00 | $585.43 | $35.43 |
| $750.00 | $798.20 | $48.20 |
| $1,000.00 | $1,064.15 | $64.15 |
| $1,299.00 | $1,382.24 | $83.24 |

**Where it applies:** every Klarna or Affirm payment, which exists only from `offerFromCAD` ($500, §1): pay over time (PAY-12 → PAY-01 `ctx=financed`), packages (PAY-01 `ctx=package`), and gift cards if Klarna or Affirm are on there. Card, wallets, e-Transfer and clinic credit never carry it. The clinic may narrow the scope (CLIENT-OPEN-ITEMS #4); keep the check in `orderTotal()`.

**How it shows.** Before payment, the fee has no row and no wording of its own: the Klarna/Affirm amount is simply the fee-inclusive total. After payment, the receipt shows it as its own row, so the receipt adds up.

| Surface | Shows |
|---|---|
| PAY-12 "Pay over time" card, PAY-01 `ctx=financed` header, the amount sent to Stripe, PAY-05 | **Charged** (fee included) |
| PAY-01 `ctx=package` | The total follows the selected method: $1,299.00 with card, $1,382.24 once Klarna or Affirm is selected (the pay button too) |
| PAY-09 receipt (`ctx=financed`) and the NTF-05 email receipt | Price row(s), a "Processing fee" row, "Total paid" = charged |
| WAL-14 (unused, applied), the WAL-06 row, the HOM-02 paid card, NTF-15, STF-25, STF-27 Apply, NTF-17, the §3 difference | **Value** (the price, no fee) |
| Refunds: the STF-27 refund dialog, the refund notice, the WAL-14 `status=refunded` line ("Refunded to Klarna · $1,382.24") | **What goes back:** the charged amount for a full refund; the price difference for a partial one. The WAL-14 card amount stays the value |

**Value and refunds:**
- **Value:** the prepayment instrument's `amountCAD` is the price. The payment row also stores `feeCAD` and `chargedCAD`. The fee never becomes clinic credit.
- **Partial refund** (the §3 difference, or a refund on request): only the price difference goes back; the fee stays.
- **Full refund** (the whole payment, for example a cancellation refunded on request): everything goes back, fee included, because the policy has no cancellation fees (D-QA-62).

**Eligibility:** `offerFromCAD` and `highlightFromCAD` are checked on the price; the provider's own range on the charged amount.

**Known risk, the owner's call:** Stripe's Klarna compliance page says: "You can't impose fees or higher prices for Klarna purchases or act unfairly towards Klarna." (https://docs.stripe.com/payments/klarna/compliance). If Klarna objects, the Owner turns "Add the processing fee" off in STF-46; nothing else changes.

Affirm on Stripe: "Healthcare services are approved to use Affirm, however they're subject to additional requirements." The clinic checks this when it turns Affirm on (client list).

## 3. When the price on the day is different (D-QA-61, to be tested with the clinic)

This applies to every prepayment: deposit, full or financed. "Paid" below is always the **value** (the price paid ahead), never the Klarna/Affirm processing fee (§2). A deposit can be larger than the bill (a "Not sure yet" deposit that ends as the $20 Consultation). Today, Apply redeems the whole deposit, so the customer would lose the rest. NANO-17 fixes that.

At checkout, the desk enters **Bill today** (STF-25; the board draws the field for `kind=full`, and `kind=deposit` uses the same field and summary). Then:
- **Bill today < paid:**
  - apply the bill (ledger `redeem` for the bill);
  - put the difference into clinic credit (`credit_issue`, referencing the prepayment);
  - send the customer "$149.00 added to your clinic credit" (NTF-17, new);
  - Wallet shows both lines.
- **Bill today = paid:** apply it all; nothing more to collect, no NTF-17.
- **Bill today > paid:**
  - apply all of it (`redeem` for the paid amount);
  - STF-25 shows "Collect $200.00 at the POS";
  - the customer gets no extra notice.
- **Undo:** works for 10 minutes and reverses every line it wrote, the `credit_issue` included (D-QA-49). If the customer has already spent part of that credit, Undo is refused with "Some of this credit is already used. Ask the Owner."
- **Klarna and Affirm:** the difference goes to clinic credit by default, as it does for card. If the customer asks for money back instead, the Owner or Front desk refunds the difference to the provider (partial refund, D-QA-53; the processing fee is not refunded), and the provider adjusts the plan. The clinic confirms this default (CLIENT-OPEN-ITEMS #7): build it behind `settlePrepayment` so only that function changes.

The owner accepted this rule on 13 Dec 2026 and will test it with the clinic. Keep it in one function (`settlePrepayment`) so the rule can change in one place.

## 4. Interac e-Transfer
- **Deposit and full payment:** e-Transfer is the clinic's most used method; customers from the website prefer it.
- **Reference:** same flow as NANO-16 (PAY-10 → PAY-11). Code `NB-XXXX`, exact amount, sent to the clinic's e-Transfer address (`prepay.etransfer.email`).
- **Receiving:** Autodeposit is on, so there is no security question (PAY-10 `autodeposit=on`; `off` stays as a fallback state). The owner checks the bank once a day, helped by Muse (an AI assistant that reads the bank account), and marks each e-Transfer received in STF-43. The app has no Muse integration.
- **Expiry:** `expireDays` = 1. A request not received within 1 day is cancelled. NTF-14 ("e-Transfer not received") already covers this.
- **Expiry wording:** Autodeposit is on and the bank is checked once a day, so when the day runs out the money may already be in the bank. NTF-14 sent **by the expiry job** (not by staff) reads: title "We haven’t matched your e-Transfer yet", body "If you’ve sent NB-7K4Q, you don’t need to do anything. The clinic checks e-Transfers every day and will confirm it. If you haven’t, pay another way in the app." Staff "Not received" (STF-44) keeps today's text. This stops customers paying twice. An e-Transfer confirmed after expiry still pays the order while it is unpaid (already built, `apps/api/src/wallet/etransfer.ts` ~line 250).
- **Gate:** `none`. The customer can book in Fresha right after tapping "I've sent it".
- **Value:** an unconfirmed e-Transfer never becomes value. If it is still unconfirmed at checkout, STF-25 (`paid=pending`) shows the warning "e-Transfer not received yet" / "Check the bank, then mark it received in e-Transfers. You can apply it after that.", "Open e-Transfers" (→ STF-43), and the Apply button is disabled. The API refuses to apply a pending e-Transfer (409).

## 5. Changes, cancellations, no-shows (D-QA-62)
- **Fees:** none, for late changes, late cancellations or no-shows (the clinic, 13 Dec 2026).
- **What happens to the money:** a deposit or payment stays in the Wallet as clinic credit after a change or cancel.
- **Refunds:** on request, by the Owner or Front desk (D-QA-53).
- **Policy text:** the booking policy (ACC-11) is version 2.0, `content/clinic-2026-12/seed/policies.json` (6 sections).
  - **Where:** migration 0023, the same pattern as 0021: replace the `booking` policy only while its live `sections` still equal the 0021 clinic text (the one with the $25 fee) or the 0004 sample. Publish it as a new `policy_versions` row, change note "Booking policy v2.0: no fees (13 Dec 2026)". A staff draft in progress is left alone. The content import does not touch policies.
  - **Why publish now:** the owner shows it to the clinic in the app demo; the clinic approves it or edits it in STF-33.
- **Settings (0023):**
  - `noShowOutcome` `keepDeposit` → `credit`, only while it is still `keepDeposit`;
  - `lateCancelOutcome` and `lateChangeOutcome` stay `credit`.
  - `freeChangeHours` stays 24: inside it, changes still go through the clinic (`late.*` copy). It no longer means a fee.
- **i18n:**
  - `pay.deposit.policy`: "No cancellation fees. If you change or cancel, your payment stays in your Wallet as clinic credit." The `{hours}` parameter goes.
  - New `late.outcome.creditPaid`: "Your {amount} payment becomes clinic credit", for a full or financed prepayment on the late-change screen (`visits/[id]/late-change.tsx`).
- **Remove everywhere:**
  - the "Later cancellations keep the deposit" line;
  - every late-cancel or no-show charge.
  - A grep for `cancellation fee`, `no-show fee` and `keep the deposit` over `apps/` finds nothing customer-facing.

## 6. Settings (STF-46)

| Key | Value after migration 0023 | Note |
|---|---|---|
| `prepay.amountCAD` | 25 | from 0021 |
| `prepay.methods` (deposit) | card, wallets, klarna, affirm **off** | The deposit is e-Transfer or credit only. Only while all four are still on (the 0021 state). `klarna`/`affirm` leave the STF-46 UI and the API ignores them for deposits (D-QA-68): $25 is below Affirm's minimum. `card`/`wallets` stay as Owner switches, off |
| `prepay.payInFull` (new) | `{ enabled: true, card: true, wallets: true, etransfer: true }` | |
| `prepay.financing` (new) | `{ enabled: true, klarna: true, affirm: true, offerFromCAD: 500, highlightFromCAD: 500, fee: { enabled: true, percent: 0, fixedCAD: 0 } }` | `offerFromCAD` replaces `financingMinCAD` and takes its value (500 from 0021, the clinic's number). `highlightFromCAD` = 500. `fee`: §2; the Owner types the rate in STF-46 |
| `prepay.etransfer` | `{ enabled: true, gate: 'none', expireDays: 1 }` | from 0021, unchanged |
| `prepay.remindUnbookedDays` | 1 | from 0021 |
| `noShowOutcome` | `credit` | §5 |

`prepay.enabled` stays as the Owner left it (D-QA-54). Every 0023 change uses the 0021 guard style: change a value only while it still equals the 0021 value, so running it twice changes nothing.

**Schema:** `prepaySchema` gains `payInFull` and `financing` (with `fee`). `financingMinCAD` becomes optional and deprecated (read for one release, like `deposit`). STF-32's `financingLine.minCAD` is retired too: the "Ways to pay" line under a price shows when `financingLine.on` is true, and it names "pay over time" only when the service's highest exact price is at least `offerFromCAD` (12D HIFU, up to $750: yes; Hydrafacial $175: "Pay a $25 deposit or pay in full."). STF-32 drops its "From" amount field. Update `PREPAY_DEFAULTS`, the STF-46 save path and the API guard (`NO_PAYMENT_METHOD` now counts pay-in-full and financing methods too).

Methods still pass through the global `paymentMethods` and the provider's capabilities, as in NANO-16. Without Stripe keys, only e-Transfer and credit work outside dev/test.

## 7. Instruments and the Wallet
- **One instrument kind:** a full or financed payment is the same prepayment instrument as the NANO-16 deposit, with a larger amount and `plan: 'deposit' | 'full' | 'financed'`. Its amount is the value; a financed payment also records `feeCAD` and `chargedCAD` (§2).
- **What stays the same:** apply, undo, refund, the 10-minute window and Wallet history.
- **What's new:**
  - the `plan` field;
  - the "Bill today" step (§3);
  - NTF-17 (no board; same layout and channels as NTF-13): template `NTF-17.credit_from_prepayment`, push title "$100.00 added to your clinic credit", body "From your 12D HIFU payment. It’s in your Wallet for next time." → WAL-01. Email subject the same as the push title.
- **Existing notices for a full or financed prepayment:** NTF-05, NTF-13, NTF-14 and NTF-15 keep their layout and say "payment" where they say "deposit" today, with the value (NTF-15: "Your $550.00 payment is waiting · Pick your time in Fresha"). The NTF-05 email receipt lists the processing fee as its own row, like PAY-09. No new boards.
- **WAL-14 titles** (TopBar and card overline; amount in the card):
  - "Booking deposit" · $25.00 · paid with Interac e-Transfer;
  - "Paid in full" · $550.00 · Apple Pay (or card, or e-Transfer);
  - "Paying over time" · $1,299.00 · Klarna (or Affirm). The value, not the $1,382.24 charged.
- **WAL-14 states:** unchanged.
- **Home (HOM-02):** an unbooked prepayment shows "You've paid in full · Pick your time in Fresha" (or the deposit or financing line) above everything else.
