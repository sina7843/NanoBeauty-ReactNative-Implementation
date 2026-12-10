# Clinic answers to CLIENT-DECISIONS.md (10 Dec 2026)

The clinic returned Form 1. Everything below is a **setting value** (`prepay.*`, STF-46) or seed/fixture data, so it doesn't change the build order: build prompt 16 as written, then apply these values. Four points went back to the clinic as a follow-up (Form 1B); until it returns, use the "Until confirmed" value.

## Confirmed: use these values

| Setting / item | Value | Note |
|---|---|---|
| `prepay.enabled` | true once a real method exists (D-QA-45 safety rule unchanged) | |
| `prepay.amountCAD` | **25**, every app booking (the build already applies one deposit to every booking) | Client Q1, Q10 |
| `prepay.methods` + `etransfer.enabled` | card, wallets (Apple Pay / Google Pay), Klarna, Affirm, e-Transfer: **all on** | Client Q2 |
| `prepay.etransfer.email` | `nanobeauty7@gmail.com` | Autodeposit not confirmed yet (see below) |
| `prepay.etransfer.gate` | **`none`**: customer can book right after "I've sent it" | Client Q7. Front desk follows up on transfers that never arrive (STF-43 "Not received") |
| `prepay.etransfer.expireDays` | **1** | Client Q7 |
| Paid but not booked | stays as unused deposit, no expiry | Client Q5 (= D-QA-50) |
| `prepay.remindUnbookedDays` | **1** | Client Q5 |
| Applying at the visit | **Front desk** (Owner keeps it too, as in D-QA-49) | Client Q6 |
| Refunds | **Owner and Front desk** | Client Q8. **Changes D-QA-49** ("Owner only"): give `front_desk` the deposit-refund permission too. Same refund path, same required note for e-Transfer refunds |
| Cancellation policy text (PAY-01 policy line, policies screen) | "We kindly ask that you cancel or reschedule at least 24 hours before your appointment. Cancellations made within less than 24 hours may be subject to a cancellation fee of $25. No-shows may be charged up to $25 of the scheduled service. Thank you for respecting our time and helping us keep our schedule running smoothly." | Client Q8, verbatim. Keep the "sample" badge off once loaded |

## Sent back to the clinic (Form 1B): use the "Until confirmed" value

| Point | Clinic wrote | Until confirmed | Code impact |
|---|---|---|---|
| Fresha's own deposit (Q9) | "We can't turn it off" | Nothing to build: Fresha is outside the app. We asked them to set Fresha's payment policy to "No policy" (or card capture only) for online bookings | None |
| Late cancel / no-show (Q8) | deposit **not** kept, but their policy charges $25 | Default from `CLIENT-DECISIONS.md` (late cancel → deposit becomes the fee). Staff handle it by hand; the app can't see Fresha cancellations | Copy only |
| Klarna / Affirm minimum (Q3) | "every payment, deposits included", and wrote $500 on the other option | `financingMinCAD = 500`. On a $25 deposit they're shown disabled with the note anyway (Affirm CAD min ≈ $50) | None (setting) |
| Surcharge for Klarna / Affirm (Q4) | "add a surcharge", no amount | **Don't build a surcharge line.** It isn't in the design (PAY-01 shows one price). If the clinic confirms an amount, we'll send a board change first | None until then |

## Not answered: use the defaults already in the pack
Customer cancels in time → deposit back to Wallet credit · existing credit can cover the deposit (D-QA-51) · e-Transfer refunds recorded by hand · Autodeposit assumed **on** (PAY-10 shows no security question) · who checks e-Transfers and how often (no setting; STF-43 overdue flag at 24 h stays).

## Clinic setup (status from Form 1)
- Ticked done/in hand: Stripe account and keys, e-Transfer email, written cancellation policy.
- Not ticked yet: Klarna and Affirm enabled in Stripe, Apple Pay / Google Pay enabled, Fresha deposit off. Until Stripe has these, those rows stay hidden in production (D-QA-45 safety rule).
