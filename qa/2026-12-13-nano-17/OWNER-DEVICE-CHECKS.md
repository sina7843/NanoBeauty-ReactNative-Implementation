# Owner checks on the phone (after NANO-17)

**Setup:** as in `qa/2026-12-12-prepay-fix/OWNER-DEVICE-CHECKS.md`.
- Expo Go SDK 57.
- Docker stack, then `npm run mock:load`, which now runs the clinic import too.
- In STF-46, prepay on.
- Card, Apple Pay, Klarna and Affirm use the test provider (no Stripe keys yet).
- `mock:load` sets the sample processing fee 6% + $0.30 (STF-46), so Klarna and Affirm amounts include it.

**Mock accounts:**
- Olivia 7785550111 (Owner);
- Ethan 7785550112 (Editor);
- Farah 7785550113 (Front desk);
- Maria 6045550123;
- Leila 6045550160;
- Emma 6045550188;
- Nina 6045550171.

Checks 6 to 10 need a customer with no unused payment (Maria already holds one, so Book takes her straight to Fresha). Sign up with a new number, and don't finish a payment until check 10.

| # | Who | Steps | Expected |
|---|---|---|---|
| 1 | Signed out | Open the app | HOM-01, top to bottom:<br>- clinic photo hero, "Feel your best.", 4.9 · 324 reviews on Fresha;<br>- Welcome and the 4 pillars;<br>- Find your way, "53 treatments in 10 groups", 4th tile Results;<br>- chips Pigmentation, Skin tightening, Unwanted hair…;<br>- Popular treatments with real photos, Offers, Packages ("Save $90…");<br>- How booking works with three ways to pay and "No cancellation fees";<br>- Meet the team with photos (Naz, Maria, Anna, Ati);<br>- Find us: 555 6th St #132, Call and Directions (opens the clinic on Google Maps) |
| 2 | Signed out | See all prices | PRC-01 with the real list (12D HIFU from $150, RF microneedling $450, laser from $30 per area) |
| 3 | Any | Treatments → 12D HIFU | TRT-05: photo, facts grid, 4 of 11 areas + "See all 11 areas", What to expect, the Before and after row (3 HIFU results), 5 FAQs |
| 4 | Any | Treatments → Microblading | Its photo (old-app photo, licence confirmed). Lash lift and tint shows "Clinic photo pending" (no photo yet) |
| 5 | Any | Search "botox" | "Anti-wrinkle injections" |
| 6 | New customer | Book → 12D HIFU · Full face ($550) → Continue | PAY-12: Pay over time first and tinted, $585.43 ("Split $585.43 with Klarna or Affirm", no fee wording), then Pay in full $550.00, then $25 deposit |
| 7 | New customer | Book → Hydrafacial ($175) → Continue | $25 deposit and Pay in full only. No Pay over time (below $500) |
| 8 | New customer | Book → Brow tinting ($25) → Continue | Only "Pay in full now" |
| 9 | New customer | Book → "Not sure yet? Hold a visit with a $25 deposit" | Straight to PAY-10: e-Transfer, NB code, "Send it within 1 day", no security question |
| 10 | New customer | 12D HIFU · Full face → PAY-12 → Pay in full → Apple Pay (test) | PAY-05 "Paid in full · $550.00", then Fresha. Home shows the paid card with "Pick your time in Fresha". Book again goes straight to Fresha |
| 10a | Any | Treatments → Phone consultation | "Free", "Call or text the clinic to arrange it", buttons Call 778-922-6778 and Text us. No Book button; it can't be added to a visit |
| 11 | Farah | Maria at checkout (STF-25) → Bill today 450 → Apply | "$100.00 to clinic credit", done state with RED code. Maria gets "$100.00 added to your clinic credit"; Wallet shows both lines |
| 12 | Farah | Same, within 10 minutes → Undo | Both lines reversed; Maria's credit back to before |
| 13 | Farah | Leila at checkout | "e-Transfer not received yet", Apply disabled → Open e-Transfers → mark NB-3P9X received → Apply works |
| 14 | Olivia | Settings → Pay before booking | Deposit $25, e-Transfer on, card and wallets off. Pay in full on. Klarna and Affirm on, offer from $500.00, show first from $500.00, Add the processing fee on, 6.00% and $0.30. e-Transfer expiry 1 day, reminders 1 day. No Klarna/Affirm under the deposit |
| 15 | Olivia | Staff home | Today: date, 3 KPIs. Needs you: e-Transfers to check (Emma's is over a day old), Apply at checkout · Maria, Missing photos · 9, Clinic details · 2 |
| 15a | Farah | Emma at checkout → mark her e-Transfer received → Bill today 20 → Apply | "$5.00 to clinic credit"; Emma's Wallet shows $5.00 credit |
| 16 | Olivia | Home layout → Offers off → Publish | The signed-out Home has no Offers section. The Results tile stays on |
| 17 | Olivia | Results (STF-48) → turn one 12D HIFU pair off, then on again | Off: RES-01 and TRT-05 no longer show it (TRT-05 says 2 HIFU results). On: it is back |
| 18 | Ethan | Results (STF-48) | Switches locked: "Only the Owner can show or hide a pair." |
| 19 | Nina | Wallet → the Klarna plan | WAL-14 "Paying over time" · $750.00 · Klarna (the value; she was charged $798.20). Receipt: Processing fee $48.20, Total paid $798.20. Refund text says Klarna |
| 20 | Any | Account → Booking policy | Version 2.0, six sections, no fees |
| 21 | Maria | A visit less than 24 h away → change | "Changes now go through the clinic", "Your $550.00 payment becomes clinic credit". No fee wording |
| 22 | Another new customer | 12D HIFU · Full face → PAY-12 → Pay over time → Klarna (test) | PAY-05 "$585.43 · Klarna". Receipt: 12D HIFU $550.00, Processing fee $35.43, Total paid $585.43. Wallet and Home show $550.00 |
| 23 | Olivia, then a new customer | STF-46 → Add the processing fee off → Save; then 12D HIFU · Full face → Continue | Pay over time shows $550.00, the same as Pay in full. Turn the fee back on afterwards |
| 24 | Any customer | Packages → Laser · Underarms · 6 sessions ($330) → Buy; then Biomicroneedling SQT · 4 sessions ($1,299) → Buy | $330: card and wallets only, no Klarna/Affirm. $1,299: Klarna and Affirm listed; picking one changes the total to $1,382.24 |
