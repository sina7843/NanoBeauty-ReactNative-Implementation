# Form 1B: clinic answers given in the meeting, 13 Dec 2026 (relayed by the designer)

> **Build notes (13 Dec 2026):**
> - The fee "on top" in item 4 and option c **is built**, as the clinic asked and the owner confirmed (D-QA-60): the Owner sets the rate in STF-46, and it ships at 0% + $0 until the clinic gives its Stripe rate (CLIENT-OPEN-ITEMS #3, #4).
> - Klarna/Affirm start at $500, the number the clinic wrote on Form 1 (Q3).
> - Free consultations are arranged by phone or text, not in Fresha (D-QA-71). Before/after photos, team photos and old-app photos are live: the clinic confirmed consent and licences (D-QA-64).
> - The "Open after the meeting" questions are answered in the follow-up below, except the fee amount and scope (CLIENT-OPEN-ITEMS #3, #4).
> - The rules to build are in `PAYMENT-RULES.md`.


1. Fresha deposit: the clinic CAN turn Fresha's payment off. Customers pay once, in the app.
2. Late cancel / no-show: no fee. The deposit stays in the Wallet. Drop penalties entirely.
3. The $25 deposit is paid by Interac e-Transfer ONLY (plus clinic credit, see 5). Card, Apple Pay / Google Pay, Klarna, Affirm are not offered for the deposit.
4. Klarna / Affirm: the processing fee the clinic is charged is added on top of the price as an extra amount (surcharge). Amount/percent still to be given.
5. Existing clinic credit can pay the deposit (confirms D-QA-51).
6. e-Transfer Autodeposit is ON (PAY-10 as designed, no security question).
7. e-Transfers are checked every 24 hours, using "Muse".

Open after the meeting:
- Surcharge amount (percent or fixed) and on which purchases (packages, gift cards...).
- Cancellation policy text without the $25 fee (clinic's own wording).
- e-Transfer auto-expiry is 1 day but checks are every 24 h: raise to 2 days?
- What "Muse" is (tool or person) and whether staff confirm in the app after checking.

## Follow-up in the same meeting
- New payment flow at booking:
  - No cart: pay the $25 deposit (e-Transfer) -> book in Fresha -> pay the rest at the clinic (POS).
  - With a cart, the customer picks one:
    a) $25 deposit only (e-Transfer) -> book -> rest at the clinic POS;
    b) pay the whole cart in the app (all methods) -> book;
    c) pay in instalments with Klarna / Affirm (+ fee on top) -> book.
  - For expensive carts the Klarna / Affirm option must stand out, next to the other options.
- Cancellation policy text: we write it (no fees), the clinic approves.
- e-Transfer auto-cancel stays at 1 day.
- "Muse" = Meta's new AI agent; it checks the bank every 24 h.
