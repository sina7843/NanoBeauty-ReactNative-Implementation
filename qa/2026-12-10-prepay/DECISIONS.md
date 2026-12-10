# Decisions: pay before booking (10 Dec 2026)

Add these rows to `DECISIONS.md` / `IMPLEMENTATION_DECISIONS.md`. D-QA-38 to D-QA-42 come from the QA round 5 part 1 pack (prompt 15); these continue the series.

| ID | Decision | Why |
|---|---|---|
| D-QA-43 | **Customers pay a deposit in the app before the Fresha hand-off** (clinic request, Dec 2026). Applies to booking mode `handoff`; `inapp` is unchanged. Changes Requirements BOOK 06/14 and PAY 05 ("in hand-off mode deposits are paid in Fresha" no longer holds). | Clinic request. |
| D-QA-44 | **The gate is a UX gate.** The app shows the Fresha link only after payment, but Fresha has no API and its link is public: the app can't verify, attach or block a Fresha booking. Copy never says the app booked or knows the time. | Fresha has no API (E2, D33). |
| D-QA-45 | **Every clinic choice is a setting** (`prepay.*`, STF-46): on/off, amount, methods, Klarna/Affirm minimum, e-Transfer email and gate, reminder and expiry days. The boards draw the defaults in `MANIFEST.md`. | The clinic hasn't answered `CLIENT-DECISIONS.md` yet (D37 pattern). |
| D-QA-46 | **Stripe is the card / Apple Pay / Google Pay / Klarna / Affirm provider**, behind the existing `PaymentProvider` interface. Dev provider stays the default until keys exist. Apple Pay and Google Pay need a development build; Expo Go testing uses card only. | Clinic has Stripe; Klarna and Affirm run through Stripe in Canada (CAD). |
| D-QA-47 | **Interac e-Transfer is a manual method**: the customer sends money with a reference code; staff confirm it in the app (STF-43/44). "I've sent it" is never treated as payment. Unconfirmed transfers expire after `expireDays`. | We found no Stripe support for e-Transfer; to be re-checked with Stripe by the clinic. |
| D-QA-48 | **A short e-Transfer doesn't count.** If staff record less than the deposit, the deposit stays unpaid and the gate stays closed until the rest arrives or the customer pays another way. | No partial deposits in the ledger. |
| D-QA-49 | **The paid deposit is a Wallet instrument** (`kind='deposit'`), not Fresha money. Front desk or Owner applies it at the visit (STF-25 `kind=deposit`), with a 10-minute undo. Refunds: Owner only, through the existing refund path; e-Transfer refunds are recorded by hand. | Reuses the ledger; no Fresha link possible. |
| D-QA-50 | **Paid but not booked stays as an unused deposit** with one reminder after `remindUnbookedDays`. No automatic expiry. | Default answer to client Q5; BC consumer rules. |
| D-QA-51 | **Clinic credit can cover the deposit** when credit ≥ deposit; the credit is moved into a deposit instrument in one transaction. | Default answer to client Q10. |
| D-QA-52 | **Klarna and Affirm show only at or above `financingMinCAD`** (default $200) and when the provider says the amount is eligible. Below it they show disabled with the note. | Default answer to client Q3; Affirm's CAD minimum is about $50. |
