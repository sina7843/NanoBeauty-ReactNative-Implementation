# Requirements: pay before booking (PREPAY)

Add as a new section in `Requirements.md` and `REQUIREMENTS_TRACEABILITY.md`. Priority: Must unless marked.

| ID | Requirement | Boards | Decision |
|---|---|---|---|
| PREPAY 01 | In hand-off mode with `prepay.enabled`, the customer pays the deposit (`prepay.amountCAD`) in the app before the Fresha link is shown. | BKG-01, PAY-01, BKG-08 | D-QA-43 |
| PREPAY 02 | The app never shows the Fresha link while the gate is closed and never claims a booking exists. | BKG-08, BKG-09, PAY-05 | D-QA-44 |
| PREPAY 03 | Payment methods: card, Apple Pay, Google Pay (Stripe), Klarna and Affirm (Stripe, at or above `financingMinCAD`), Interac e-Transfer (manual). Each can be switched off by the Owner. | PAY-01, STF-46 | D-QA-46/47/52 |
| PREPAY 04 | e-Transfer: the app gives the email, amount and a unique reference code; the customer marks it sent; staff confirm or mark not received; unconfirmed transfers expire. | PAY-10, PAY-11, STF-43, STF-44 | D-QA-47 |
| PREPAY 05 | e-Transfer gate setting: `confirm` (Fresha after staff confirm) or `none` (Fresha right after "sent"). | PAY-11, BKG-08, STF-46 | D-QA-45 |
| PREPAY 06 | A short e-Transfer leaves the deposit unpaid. | STF-44 | D-QA-48 |
| PREPAY 07 | A paid deposit is a Wallet instrument with status Unused / Applied / Refunded and a receipt. | WAL-01, WAL-06, WAL-14, PAY-09 | D-QA-49 |
| PREPAY 08 | Front desk or Owner applies the deposit at the visit, with a 10-minute undo; Editors can't. | STF-27, STF-25 | D-QA-49 |
| PREPAY 09 | Clinic credit ≥ deposit can pay the deposit. | BKG-01 | D-QA-51 |
| PREPAY 10 | Unused, unbooked deposits get one reminder after `remindUnbookedDays`; no automatic expiry. | HOM-02, NTF-15 | D-QA-50 |
| PREPAY 11 | Notifications: deposit paid, e-Transfer confirmed, not received, unbooked reminder, staff e-Transfer to confirm. | NTF-05, NTF-13–16 | — |
| PREPAY 12 | All prepay rules are Owner settings with the STF-32 save, conflict and offline patterns. | STF-32, STF-46 | D-QA-45 |
| PREPAY 13 | Refunds: Owner only; provider methods through the provider; e-Transfer refunds recorded by hand with a note. | WAL-14 | D-QA-49 |
| PREPAY 14 (Should) | Staff home shows the number of e-Transfers to confirm, flagging ones older than 24 h. | STF-01, STF-43 | — |
