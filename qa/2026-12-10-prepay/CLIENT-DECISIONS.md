# Nano Beauty app: pay before booking
## Decisions we need from the clinic

**Date:** 10 Dec 2026 · **From:** Dragon (app design team)

You asked for a change to the booking flow: the customer pays in the app first, and only then goes to Fresha to choose a time. We can build this. Before the developers start, we need your answers to the questions below.

For each question we list the options, what each one means for your customers and staff, and our recommendation. If you're happy with a recommendation, just reply "agree". We are already drawing the screens using our recommendations, so a different answer only means a small change later.

---

### Before you answer: what the app can and can't control

Fresha has **no API** (no way for our app to talk to it). This has three consequences:

1. **The app can't see Fresha bookings.** After a customer pays, the app can't check whether they actually booked a time in Fresha, or which time.
2. **The app can't attach the payment to the Fresha appointment.** The payment lives in the app (in the customer's Wallet), not in Fresha.
3. **The gate is a guide, not a lock.** Your Fresha booking page is public. The app will only show the "Book in Fresha" button after payment, but anyone who already has your Fresha link can still book there directly without paying.

So the payment works like a **prepaid credit for the visit**: it sits in the customer's Wallet in the app, and your front desk applies it when the customer arrives. The questions below are about how that credit behaves.

---

### Q1. How much does the customer pay before booking?

| Option | What it means |
| --- | --- |
| **A. A fixed deposit** (e.g. $50 per booking, or a different amount per treatment) | The amount is always known in advance. The rest is paid at the visit. |
| **B. The full price** | Many of your prices are "from" prices (the final price depends on the area, the number of units, etc.). The app would have to charge the "from" price, and the front desk would collect or refund the difference at the visit. |
| **C. Deposit for some treatments, full price for others** (e.g. full price for fixed-price treatments and packages) | More flexible, but you need to tell us which treatment gets which rule. |

**Our recommendation: A**, a fixed deposit. It's simple, it's always correct, and it's what the app's payment screens are already designed around.

**Please tell us:** the deposit amount(s), and whether it differs by treatment. If you choose B or C, please send the list of treatments with their rule.

---

### Q2. Which payment methods do you want to offer?

You told us you have: **Interac e-Transfer, Stripe, Affirm and Klarna.**

| Method | How it works in the app |
| --- | --- |
| **Card through Stripe** (Visa, Mastercard, Amex) | Instant. The customer pays inside the app. |
| **Apple Pay / Google Pay through Stripe** | Instant, one tap. Comes with Stripe at no extra cost, but must be switched on in your Stripe account. |
| **Klarna and Affirm** (pay later or in instalments, through Stripe) | The customer is sent to Klarna's or Affirm's page, gets approved, and comes back to the app. Instant once approved. |
| **Interac e-Transfer** | **Not instant, and not automatic.** As far as we can find, Stripe doesn't process e-Transfers. The customer sends the money from their own bank to your e-Transfer email with a reference code the app gives them. Someone at the clinic then has to confirm in the app that the money arrived. |

**Please tell us:**
- **a.** Do you want **Apple Pay and Google Pay** too? (Recommended: yes.)
- **b.** Do you want **e-Transfer** at all, knowing your staff will have to confirm each one by hand?
- **c.** If yes: which **email address** receives e-Transfers? Is **Autodeposit** turned on for it? (With Autodeposit the money arrives without a security question. Recommended.)

---

### Q3. Klarna and Affirm on a small deposit

Klarna and Affirm are mainly used to split **larger** amounts. Affirm in Canada starts at about **$50**, so a $50 deposit is at the very bottom of its range. Splitting a small deposit into 4 payments is also unusual for customers.

| Option | What it means |
| --- | --- |
| **A. Offer Klarna and Affirm only above an amount** (e.g. packages and prepayments over $200) | Recommended. They appear only where they make sense. |
| **B. Offer them on every payment** | They will show on deposits too, where Affirm may refuse small amounts. |
| **C. Don't offer them for booking payments** | Keep them for packages and gift cards only. |

**Please tell us:** A, B or C, and the minimum amount if you choose A.

---

### Q4. Who pays the Klarna and Affirm fees?

Stripe's published fees for Klarna and Affirm in Canada are around **6% + $0.30** per payment. Card payments cost much less (around 3%). Please check the current figures in your own Stripe account: rates change, and some businesses get lower ones.

| Option | What it means |
| --- | --- |
| **A. The clinic absorbs the fee** | The customer pays the same price whatever method they pick. Recommended: this is the normal practice, and the customer sees one clear price. |
| **B. Add a surcharge for Klarna and Affirm** | The app would show the extra amount before the customer pays. Surcharging has its own rules in Canada; please check with your accountant first. |

---

### Q5. The customer paid but never booked in Fresha. What happens to the money?

This will happen: the customer pays, then gets distracted, or finds no suitable time in Fresha.

| Option | What it means |
| --- | --- |
| **A. It stays as credit in the customer's Wallet**, usable for any future booking or treatment. Refund on request. | Recommended. No money is lost, and nothing has to happen automatically. |
| **B. Automatic refund after X days without a visit** | Needs a rule for how many days. The front desk can't always tell whether the customer booked by phone instead. |
| **C. The credit expires after X days** | Not recommended. It feels unfair to customers, and expiry rules can conflict with consumer law in BC. |

**Please tell us:** A, B or C. If you choose A, should the app remind the customer after a few days ("You've paid but haven't booked yet")? We recommend a reminder after 2 days.

---

### Q6. How is the payment used at the visit?

Because the app can't link the payment to the Fresha appointment, someone has to apply it at the visit.

| Option | What it means |
| --- | --- |
| **A. The front desk applies it in the app** | The customer's profile in the staff screens shows "Prepayment $50, unused". The front desk taps "Use for this visit", then charges the rest in Fresha as usual. Recommended: this reuses the Wallet the app already has. |
| **B. The customer shows a code** | The front desk enters it. Same result, one more step. |

**Please tell us:** A or B, and **who** at the clinic does this (front desk only, or the owner too).

---

### Q7. e-Transfer: when can the customer book?

An e-Transfer can take from a few minutes to a day to arrive, and someone has to confirm it.

| Option | What it means |
| --- | --- |
| **A. The customer can book in Fresha only after the clinic confirms the transfer** | Safest. The customer may wait hours, and may lose the time slot they wanted. |
| **B. The customer can book straight after tapping "I've sent it"** | Fastest for the customer. If the money never arrives, the front desk sees it as "not received" and handles it at the visit. |

**Please tell us:** A or B. If A: **who confirms transfers, and how quickly** (e.g. within 2 business hours during opening times)? If a transfer doesn't arrive, after how many days should the app cancel the request (we suggest 3 days)?

---

### Q8. Cancellations and refunds

| Question | Our suggestion |
| --- | --- |
| The customer cancels their Fresha appointment. What happens to the prepayment? | It goes back to their Wallet as credit (same as Q5 A). |
| A late cancellation or no-show: is the deposit kept? | Follow your current cancellation policy. Please send it to us, with the notice period (e.g. 24 or 48 hours). |
| Refunds go back to the original method (card, Klarna, Affirm). How is an e-Transfer refunded? | By e-Transfer from the clinic, done by hand. The app only records it. |
| Who can issue a refund in the app? | The owner only (recommended), or the front desk too? |

---

### Q9. Fresha's own deposit

If Fresha also asks for a deposit, the customer will pay **twice**.

**Please confirm** that the deposit or card-on-file requirement in Fresha will be **turned off** for bookings that come from the app. If that's not possible (for example, it can only be turned off for all bookings), please tell us how you want to handle it.

---

### Q10. Which bookings need prepayment?

| Option | What it means |
| --- | --- |
| **A. Every booking made from the app** | Recommended. Simple and consistent. |
| **B. New customers only** | Returning customers book in Fresha directly. |
| **C. Only selected treatments** | Please send the list. |

Also, should a customer who **already has credit** in the Wallet (from a gift card or an earlier prepayment) be able to **skip paying again**? We recommend yes: the app uses the existing credit first.

---

## Things only the clinic can set up

Our developers can't do these. They need the clinic's accounts and permission:

1. **A Stripe account** in the clinic's name, connected to the clinic's bank account. Our developers will need its **API keys**: test keys first, live keys at launch.
2. **Klarna and Affirm switched on** inside that Stripe account. This can take a few days to be approved.
3. **Apple Pay / Google Pay** switched on in Stripe (if you said yes in Q2).
4. **The e-Transfer email** and Autodeposit (if you said yes in Q2).
5. **Fresha's deposit turned off** (Q9).
6. **Your cancellation and refund policy** in writing (Q8). It will be shown to customers before they pay.

---

## Summary: our recommendations at a glance

| # | Question | Recommendation |
| --- | --- | --- |
| Q1 | Amount | Fixed deposit (please give the amount) |
| Q2 | Methods | Card + Apple/Google Pay + Klarna + Affirm; e-Transfer only if staff can confirm |
| Q3 | Klarna/Affirm on deposits | Only above an amount (e.g. $200) |
| Q4 | BNPL fees | The clinic absorbs them |
| Q5 | Paid but not booked | Stays as Wallet credit, with a reminder after 2 days |
| Q6 | Use at the visit | Front desk applies it in the app |
| Q7 | e-Transfer timing | Your choice: safe (A) or fast (B) |
| Q8 | Cancellation | Back to Wallet credit; your policy for late cancellations |
| Q9 | Fresha deposit | Turned off |
| Q10 | Who prepays | Every app booking; existing credit is used first |

Thank you! Once we have your answers, the screens will be finalised and handed to the developers.
