# Owner checks on the phone (after NANO-16.1)

Same setup as `qa/2026-12-10-prepay/OWNER-DEVICE-CHECKS.md` (Expo Go SDK 57, `npm run mock:load`, prepay on).

| # | Who | Steps | Expected |
|---|---|---|---|
| 1 | New customer | Book → Continue → Card | PAY-02 shows "Deposit", not "Gift card" |
| 2 | Maria 6045550123 (after a deposit is applied) | Wallet → Something's wrong with a balance | No applied deposit in the list |
| 3 | Maria | Wallet → Receipts and history → Deposit applied | Row has a chevron and opens the applied deposit |
| 4 | Any customer | Pay a deposit → View receipt → Back | Returns to "Deposit paid" |
| 5 | Customer with ≥ $25 credit | Book → Use credit and continue | "How booking works" says the deposit was paid from credit |
| 6 | Customer with an e-Transfer sent, not confirmed | Book again | Note and button match BKG-01 `prepay=pending` for the clinic's gate |
| 7 | Any | Treatments → Laser | "From $50 per area" |
| 8 | Farah 7785550113 | e-Transfer request, Apply deposit, Refund deposit | Footer buttons full width; pairs stacked; refund shows a success message |
| 9 | Olivia 7785550111 | Settings → Pay before booking | "$50.00" style amounts |
| 10 | Any | BKG-08, BKG-12, PAY-10, WAL-06, WAL-14 | Back is a dark caret, same as PAY-01 |
| 11 | New customer | Sign in typing the number with Persian digits | Accepted |
