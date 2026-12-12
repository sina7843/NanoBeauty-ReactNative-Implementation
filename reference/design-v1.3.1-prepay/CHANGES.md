# Design v1.3.1 (pay before booking): changes after the phone test

13 boards changed. Each replaces the board with the same ID in `reference/design-v1.3-prepay/boards/`; everything not listed is unchanged. Renders: `renders/<ID>.png` is a contact sheet of every state (top row light, bottom row dark). Fixtures are the v1.3 ones ($50 deposit, Maria Chen, NB-7K4Q); the app takes real amounts from settings.

| Board | New / changed | What it draws | Brief item |
|---|---|---|---|
| BKG-01 | new `prepay=pending` + `gate` (`continue` / `wait`) | Unconfirmed e-Transfer. continue: hourglass note "Your $50 e-Transfer is on its way. You can book in Fresha now." + "Continue in Fresha" → BKG-08. wait: "The clinic is confirming your $50 e-Transfer. You can book once it's confirmed." + "See e-Transfer status" → PAY-11 | F13 |
| BKG-01 | Sample badge; price | "Sample prices" hugs its text. Laser row reads "From $50 per area" (R5-X-1 format; was "/ area") | F7, F17 |
| BKG-12 | "Don't show this again" | Plain checkbox, no "Optional" tag (as built) | D-QA-55 |
| BKG-12 | new `prepay=credit` | Step 1 "1. Your $50 deposit is paid from your credit" / "We moved $50 of your clinic credit into a deposit. It's in your Wallet." Next → BKG-08 | F12 |
| BKG-08 | `pay=pending` copy | Skip row subtitle "Skip it. Your e-Transfer covers it." (`paid` unchanged); Sample badge hugs | F14 |
| BKG-09 | `state=notyet` | TopBar back (caret) → BKG-08; deposit note "Your $50 deposit stays in your Wallet." | F17 |
| PAY-01 | copy | "Paid securely through Stripe" (was "[payment provider]") | F15 |
| PAY-11 | new `state=staffnotreceived` | Staff marked it not received: "We didn't receive your e-Transfer" / "Check your bank app, or pay another way." + "Pay another way" / "Contact the clinic" (as built). `notreceived` = expired, unchanged | F17 |
| WAL-14 | new `status=credit`; Refunded badge | Paid with "Clinic credit", reference DEP-…, no "View receipt" (as built). Refunded badge is neutral | F17, D-QA-55 |
| WAL-06 | new row | "Used for a booking deposit · Clinic credit · −$50.00" (as built). "Deposit applied" keeps its chevron → WAL-14 | F4, F17 |
| STF-01 | new `queue` (`overdue` / `new` / `done`); Owner | new: count, "New", no overdue hint. done: "e-Transfers to confirm · 0" + Done. Owner: Redeem and Value lookup under the Today grid (R5-STF-2) | F17 |
| STF-27 | new `deposit` (`none` / `unused` / `refund` / `refunded`) + `refundvia` (`card` / `etransfer`) | unused: "Refund deposit" under "Apply to today's visit". refund: Dialog "Refund the $50.00 deposit?", card body / e-Transfer body ("Send it back by e-Transfer from the clinic's bank first, then record it here."), Note field (required for e-Transfer), Cancel / Refund (destructive), as built. refunded: the Deposits section is hidden, as built (the refund shows in the customer's Wallet, WAL-06/WAL-14) | F17, S4 |
| STF-32 | Preview eye removed; Sample badge hugs | "Late cancel or no-show" row already drawn | F17 |
| STF-44 | new `state=amount`, `notreceivedconfirm` | amount: Dialog "Mark as received?" / "Enter the amount that arrived in the clinic's bank." / Amount received / Cancel · Mark as received. notreceivedconfirm: "Mark as not received?" / "Maria will be asked to pay another way." / Cancel · Not received (destructive). `mismatch` stays inline (field + warning + "Save amount received"), which is how the app does it | F17, D-QA-55 |
| STF-46 | new `globaloff=wallets`; Sample badges hug | "Apple Pay and Google Pay" switch off and disabled, caption "Off in Rules › Payment methods" (as built) | F17 |

Not changed in v1.3.1 (wait for the clinic's Form 1B): PAY-10 without Autodeposit, a Klarna/Affirm surcharge line, late-cancel copy.
