# NANO-17 decisions (D-QA-59 to D-QA-71)

Decisions of 13 Dec 2026. **Owner** = the clinic's answers (Form 1 of 10 Dec and the meeting of 13 Dec), relayed and confirmed by the owner. **Design** = design v1.4 choices the owner asked us to make. Append these to `DECISIONS.md` in this order.

## D-QA-59: three ways to pay before Fresha (Owner)
- Customers choose on PAY-12 (new):
  - a **$25 deposit** (Interac e-Transfer or clinic credit);
  - **pay in full** (card, Apple Pay, Google Pay, e-Transfer; only for an exact total);
  - **pay over time** (Klarna or Affirm), only when the exact total is **$500 or more**, and then listed first. $500 is the clinic's own number (Form 1, Q3, 10 Dec; already `financingMinCAD = 500` in 0021). The amount shown includes the processing fee (D-QA-60).
- **One threshold everywhere:** the same $500 gates Klarna and Affirm for packages and gift cards (Form 1 option A: "packages and prepayments over…").
- With e-Transfer as the only deposit method, PAY-12 goes straight to PAY-10. Full and financed go through PAY-01 (`ctx=full`, `ctx=financed`).
- **Free services (Owner, 13 Dec):** they are arranged by phone or text, not booked in Fresha (D-QA-71), so they never reach PAY-12. If the Owner sets a free service back to Fresha, a basket with an exact total of $0 has no payment step and goes straight to Fresha. This narrows D-QA-45 ("one deposit for every booking") for $0 visits only.
- Rules: `PAYMENT-RULES.md` §1.

## D-QA-60: the Klarna and Affirm processing fee is added on top (Owner, 13 Dec 2026)
This replaces the earlier "no surcharge" decision and supersedes the Q4 row of `qa/2026-12-10-prepay/CLIENT-ANSWERS.md` ("Don't build a surcharge line"). The clinic asked for it (meeting item 4: "the processing fee the clinic is charged is added on top of the price"), and the owner confirmed it on 13 Dec.
- **Setting:** `prepay.financing.fee = { enabled, percent, fixedCAD }`, edited by the Owner in STF-46 ("Add the processing fee", "Fee rate", "Fixed fee"). 0023 ships `{ enabled: true, percent: 0, fixedCAD: 0 }`, so nothing is added until the Owner types the clinic's Stripe rate. `mock:load` sets the sample 6% + $0.30.
- **Amount:** the customer pays `(price + fixedCAD) / (1 − percent/100)`, rounded **up** to the cent, so the clinic receives the full price after Stripe's fee. Sample: $1,000.00 → $1,064.15.
- **Where it applies:** every Klarna or Affirm payment (pay over time, packages, gift cards if those methods are on there). The clinic may narrow this (CLIENT-OPEN-ITEMS #4).
- **How it shows:** before payment, the fee has no row and no wording of its own. The Klarna/Affirm amount is simply the fee-inclusive total (PAY-12, PAY-01, the provider's page, PAY-05). After payment, the receipt (PAY-09, NTF-05 email) shows it as its own "Processing fee" row, so the receipt adds up.
- **Value:** only the price is value at the clinic (instrument amount, Wallet, Bill today, clinic credit). The fee never becomes credit. A partial refund returns only the price difference; a full refund returns everything, fee included (no cancellation fees, D-QA-62).
- **One function:** `orderTotal(basket, method)` in the API computes it, and PAY-12, PAY-01, Stripe and the receipt read only that.
- **Known risk, the owner's call:** Stripe's Klarna page says merchants "can't impose fees or higher prices for Klarna purchases". If Klarna objects, the Owner turns the switch off in STF-46; nothing else changes.

## D-QA-61: a different price on the day (Owner, to be tested with the clinic)
At checkout the desk enters **Bill today** (STF-25):
- **Bill less than paid:** the difference goes to clinic credit (`credit_issue`, NTF-17).
- **Bill more than paid:** STF-25 says "Collect $X at the POS".
- **Deposits too:** a deposit larger than the bill (a "Not sure yet" deposit that ends as the $20 Consultation) follows the same rule: the rest becomes clinic credit.
- **Klarna and Affirm:** "paid" is the price, never the processing fee.
- **Undo:** works for 10 minutes and reverses both lines. It is refused if the customer has already spent part of that credit.

Keep it all in `settlePrepayment`. The owner will test this rule with the clinic; Klarna/Affirm differences are an open client question (CLIENT-OPEN-ITEMS #7).

## D-QA-62: no cancellation or no-show fees (Owner)
- No fee for a late change, a late cancellation or a no-show. The money stays in the Wallet as clinic credit.
- Booking policy v2.0 (ACC-11) is published in the app. The owner shows it to the clinic in the app demo; the clinic approves or edits it in STF-33.
- Every late-cancel or no-show charge and its copy leaves the app.

## D-QA-63: e-Transfer handling (Owner)
- **Gate:** `none`. Customers book right after "I've sent it".
- **Expiry:** 1 day.
- **Checking:** the owner checks the bank daily (helped by Muse, an AI assistant; no integration) and marks e-Transfers received in STF-43.
- **Applying:** the desk cannot apply an e-Transfer payment that is not marked received. STF-25 `paid=pending` shows the warning and disables Apply, and the API returns 409.
- **Full payments:** e-Transfer is offered for full payments too (PAY-10/PAY-11/STF-44 `plan=full`).
- **Expiry notice (Design):** when the 1 day runs out, NTF-14 says "We haven’t matched your e-Transfer yet" and tells customers who sent it to do nothing (PAYMENT-RULES §4), so nobody pays twice.

## D-QA-64: clinic content import, everything live (Owner, 13 Dec 2026)
- **Source:** the website and old-app content in `content/clinic-2026-12/` is the clinic's catalogue.
- **Consent and licences:** the clinic confirmed written client consent for the before/after photos, consent from the team for their photos and bios, and that it holds the licences for the old-app photos. Do not gate them again.
- **Lands live:** services, categories and concerns; packages; clinic details (with the website's Google Maps link); the team with photos and bios; all 23 before/after pairs; every photo, the 11 old-app covers included; the policy and support articles; the Home "Results" section.
- **Still in the Owner's hands:** STF-48 can hide a single pair, and STF-34 can turn the Results section off.

Rules: `CONTENT-IMPORT.md`.

## D-QA-65: Home redesign (Design)
- **Guest home:** HOM-01 (Main) has a fixed section order, and the Owner turns sections on and off in STF-34.
- **Signed-in home:** HOM-02 hides "Last visit / Book again" while a paid prepayment is unused, to avoid a double payment.
- **Staff home:** STF-01 gains "Today" and "Needs you".
- **R5-HOM-2** closes by renaming the concern `loose-skin` to "Skin tightening". No category chips.

Rules: `HOME-SPEC.md`.

## D-QA-66: "Botox" is not used in customer copy (Design, for compliance)
- **Display name:** "Anti-wrinkle injections" (Health Canada rules on advertising prescription drugs).
- **Search:** "botox" stays as a search alias so customers still find it.

## D-QA-67: R5-ACC-2, Account rows (Design)
- Keep the "Booking policy" row on Account, going to ACC-11.
- "Terms and policies" keeps opening the terms.
- The deviation row is approved.

## D-QA-68: no Klarna or Affirm for the $25 deposit (Owner)
- The clinic: the deposit is Interac e-Transfer only, plus clinic credit. So `prepay.methods.klarna` and `.affirm` are set to false by 0023 and ignored by the API for deposits ($25 is also below Affirm's minimum).
- STF-46 no longer shows them.
- Card and wallet deposits stay as Owner switches, off for this clinic.

## D-QA-69: rules beat fixtures (Design)
Where a board fixture disagrees with `PAYMENT-RULES.md` or the settings, the rules win. Board amounts, names and dates are samples.

## D-QA-70: TRT-05 is one scroll (Design)
- **Order:** facts, areas and prices, "What to expect", FAQ (inline), related rows.
- **Removed:** the board's old `view` and `financing` tweaks. The "Ways to pay" line replaces the financing line (STF-32 switch "Ways to pay on treatments").
- **As-built behaviours stay:** the per-area picker and FAQ open/close behaviour the app already has stay where the board doesn't draw them.
- **Promo state:** a generic PriceTag demo.

## D-QA-71: free services are arranged by phone or text (Owner, 13 Dec 2026)
- **Which:** the four $0 services: Phone consultation, Laser hair removal consultation, Anti-wrinkle consultation, Anti-wrinkle follow-up. The seed marks them `book_via: "contact"`; every other service is `"fresha"`.
- **TRT-05 (`price=free`):** "Free" instead of a price, the line "Call or text the clinic to arrange it", the clinic's hours and address, and two buttons: "Call 778-922-6778" (`tel:`) and "Text us" (`sms:` to `clinic.textLine`, else the phone). No Book button, no areas, no payment.
- **Everywhere else:** a contact service can't be added to a visit (BKG-01, TRT-01 quick add, Ask answers). PRC-01 and search show "Free · Call or text".
- **Owner control:** STF-03 gets a "How customers book" choice per service: "In Fresha" or "Call or text". So the clinic can move one back to Fresha without a release.
