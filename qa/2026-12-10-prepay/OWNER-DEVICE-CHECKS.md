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
