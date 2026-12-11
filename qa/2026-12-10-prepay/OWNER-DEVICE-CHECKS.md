# Owner checks on the phone (after NANO-16)

Run on the phone with Expo Go SDK 57 after `docker compose ... up --build` and `npm run mock:load`. Sign-in codes: `http://localhost:4000/v1/dev/otp?phone=<10 digits>`. Payments use the dev provider (no real money); Apple Pay and Google Pay are hidden in Expo Go.

| # | Who | Steps | Expected |
|---|---|---|---|
| 1 | New customer (any new number) | Book → pick a treatment → bottom bar | "Pay a $50 deposit now, then pick your time in Fresha" above "Continue"; then "How booking works" (3 steps) |
| 2 | Same | Continue → Card → pay | "Deposit paid" screen, "Book in Fresha" button; Wallet shows "Booking deposit · Unused" |
| 3 | Same | Book in Fresha | Fresha opens; back in the app, Back-from-Fresha screen says the deposit stays in Wallet |
| 4 | New customer 2 | Book → Pay → Interac e-Transfer | Email, amount and a code with copy buttons; "I've sent it" → "Waiting for the clinic"; Book in Fresha locked |
| 5 | Farah 7785550113 | Staff home → e-Transfers to confirm → that customer → Mark as received | Customer gets "We've received your e-Transfer"; their screen unlocks Book in Fresha |
| 6 | Farah | Leila's e-Transfer → Not received | Leila gets the not-received message |
| 7 | Farah | Customer search → Maria → Deposits → Apply to today's visit → Apply deposit | "Deposit applied"; Undo visible; Maria's Wallet shows Applied |
| 8 | Ethan 7785550112 (Editor) | Staff home | No e-Transfer tile; no deposit actions |
| 9 | Olivia 7785550111 | Settings → Booking and payment rules → Pay before booking → switch off → Save | New customer goes straight to Fresha, no payment step |
| 10 | Olivia | Turn it back on, set gate to "Nothing" | e-Transfer customer can open Fresha right after "I've sent it" |
| 11 | Any customer | Dark mode on the phone | All new screens readable; switches visible |
| 12 | Any customer | Account → Booking policy; then Book → Continue to the payment screen (PAY-01) | The clinic's cancellation text ("We kindly ask that you cancel or reschedule at least 24 hours…") with no Sample badge; PAY-01's line reads "Free to cancel up to 24 h before…" with no Sample badge (D-QA-54) |
| 13 | Any customer, iOS and Android | Phone text size to the largest (200 %): BKG-01 bottom bar, PAY-01 (policy line + Continue), PAY-10, PAY-11, WAL-14, STF-46 | No clipped or overlapping buttons; footer text wraps; everything reachable by scrolling (QA-GATE §C) |
| 14 | Customer 2 (Android) | On PAY-11 "Waiting for the clinic" press the hardware back button | Returns to the payment methods (PAY-01), not to "I've sent it" (PAY-10) |
| 15 | Customer 2 | On PAY-10 tap each copy button, then paste in Notes | The email and the NB- code are pasted exactly; "Copied" shows and is read by VoiceOver / TalkBack |
| 16 | Any customer, Expo Go | PAY-01 for a deposit | No Apple Pay / Google Pay button (needs a development build, D-QA-46); Card and e-Transfer are offered |
| 17 | Any customer | Reduce Motion on, then repeat checks 2 and 4 | Screens change without slide animations; nothing is lost |
