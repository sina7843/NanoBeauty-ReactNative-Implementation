# Design v1.4 (NANO-17): home, clinic content, three ways to pay

These are the 35 boards of the pay-before-booking set plus the new and changed home and content boards. Each file in `boards/` replaces the board with the same ID; boards not listed here are unchanged from v1.3.1 (or from v1.2.1 for boards outside the prepay set).

- **Renders:** `renders/<ID>.png` is a contact sheet of every state, light on top and dark below.
- **Fixtures:** they are samples (D-QA-69). The deposit is $25, and the customer is Maria Chen with reference NB-7K4Q. Prices come from the clinic's real list.
- **Photos:** the boards show the clinic's own photos from `content/clinic-2026-12/app-images/`. Their `/_blob/…` URLs only resolve on the design canvas; `IMAGES.md` maps each one to its file and media key.

## New boards

| Board | What it is | Spec |
|---|---|---|
| `Main` = **HOM-01 Guest home** | **Sections, top to bottom:** hero (photo, "Feel your best.", rating, Book a visit, See all prices), Welcome + 4 pillars, Find your way (4 tiles), concern chips, Popular treatments rail, Offers, Packages, How booking works (3 ways to pay), Meet the team, Find us, TabBar. **Tweaks:** `state` ready/loading/offline, `rating`, `consent` (default `on`, the live state: Results tile and team photos; `off` = the fallback with the Gift cards tile and team names), `offers`. The pay-over-time line says "from $500" | HOME-SPEC §1 |
| **PAY-12 How would you like to pay?** | **Layout:** basket summary, then the three choices as radio cards: Pay over time (only from $500, then first and tinted; its amount includes the processing fee: $1,064.15 for the $1,000.00 basket, no fee wording), Pay in full, $25 deposit. `cart=small` (Hydrafacial $175) has no Pay over time. "Not sure yet" and non-exact baskets get the deposit only, with an info banner. **Footer:** the no-fees line + Continue → PAY-10 (deposit) or PAY-01 (full / over time). **Tweaks:** `cart` big/small/notexact/none, `pick` | PAYMENT-RULES §1 |
| **PRC-01 Prices** | Every price by category (tabs skin tightening / laser / facials / packages), option rows, sticky "Book a visit" | CONTENT-IMPORT §5 |
| **RES-01 Before and after** | 5 pairs (4/5), captions, consent note; `state=empty`. Pairs that are on in STF-48 (all 23 after the import) | CONTENT-IMPORT §4 |
| **ACC-11 Booking policy** | Policy v2.0 (6 sections, no fees) | PAYMENT-RULES §5 |
| **STF-48 Results (staff)** | **Pairs:** a list with a consent switch per pair, all on (the clinic confirmed consent on 13 Dec 2026). **Owner** sees "…Turn one off to hide it in the app." **Editor** sees "Only the Owner can show or hide a pair." | CONTENT-IMPORT §4, D-QA-64 |

## Changed boards

| Board | Change | Spec |
|---|---|---|
| **HOM-02 Signed-in home** | **Rewritten.** **Greeting:** Good morning / Welcome back. **Paid card** per `prepay` (deposit / full / financed) → "Pick your time in Fresha"; pending e-Transfer row. **Rest of the page:** AppointmentPass with address, Fresha not-synced, Last visit (hidden while a prepayment is unused), quick actions, Your value, Offers, Popular treatments, Clinic list, FAB. Covers the old HOM-03. **Tweak:** `consent` defaults to `on` | HOME-SPEC §2 |
| **STF-01 Staff home** | **Today hero:** date, greeting, 3 KPIs by role. **"Needs you" queue:** e-Transfers to check ("Check the bank, then mark them received"), Apply at checkout, Paid not booked, Missing photos · 9, Clinic details · 2. No "Before and after" row: consent is confirmed. The grids below are unchanged. The old e-Transfer queue item moved into "Needs you" | HOME-SPEC §3 |
| **STF-34 Home layout** (from v1.2.1) | **Hero:** a hero card. **Sections:** 11 switches in the fixed order; Find your way, How booking works and Find us are locked on; the Results tile is on (it locks only if every pair is turned off). `consent` defaults to `on`. **Popular treatments:** a ReorderList. **Offers:** as before. **Rating row** quotes 4.9 · 324 (R5-DEV-4). **Tweak:** `consent` | HOME-SPEC §4 |
| **TRT-05 Treatment detail** (from v1.2.1) | **Content:** real 12D HIFU copy. **Layout, one scroll:** photo, price + "15 to 45 min", ways-to-pay line, description, 4 facts, Areas and prices (4 rows + "See all 11 areas", "Up to 3 areas in one visit"), What to expect (4 steps), Before and after row (`consent=on`, default), FAQ (5, first open), Preparation / Is it right for me? / Who performs it. **Footer:** "Choose areas" (per area) or "Book this treatment" → BKG-12 (D-QA-72). **New `price=free`:** a `book_via = 'contact'` service (Laser hair removal consultation): "Free", "Call or text the clinic to arrange it", opening hours and address, buttons "Call 778-922-6778" and "Text us"; no Book, no areas, no payment. **Tweaks:** removed `view` and `financing`; added `consent` and `price=free` | D-QA-70, 71 |
| **BKG-01** | **Footer:** "Next, choose how you’d like to pay." + Continue → PAY-12. **New link:** "Not sure yet? Hold a visit with a $25 deposit" → PAY-12. **Removed:** "Sample prices" badge | D-QA-59 |
| **BKG-12** | **Step 1:** "1. Choose how to pay". **Step 3:** "3. We settle it at your visit" (applied; anything left paid at the clinic; anything over goes to Wallet). **Next:** → PAY-12. Empty badge hidden | D-QA-59, 61 |
| **PAY-01** | **New `ctx`:** `full` (default; wallet button, card, e-Transfer) and `financed` (Klarna, Affirm, "You finish on Klarna’s or Affirm’s page…"; the header total is $1,064.15, fee included, with no fee wording). **`ctx=deposit`:** badge "Only if card deposits are turned on". **Removed:** the `bnpl` tweak and the "over $200 / over $100" copy. **e-Transfer row:** "Send it within 1 day. The clinic checks e-Transfers daily." **Footer:** shield line, no Sample badge | D-QA-59, 68 |
| **PAY-05** | **New `ctx`:** `full` ("Paid in full · $550.00 · Apple Pay") and `financed` ("Klarna approved your plan", "$1,064.15 · Klarna", the charged amount). `deposit` stays for card deposits | D-QA-59, 60 |
| **PAY-09 Receipt** | **New `ctx=financed`:** 12D HIFU · Full face, RF microneedling $1,000.00, "Processing fee" $64.15, GST included, Total paid $1,064.15, Klarna, status Unused, "$1,000.00 comes off your bill at your visit." **All states:** address #132; the deposit is paid with Interac e-Transfer; amounts $25 | D-QA-60 |
| **PAY-10** | **New `plan`** (deposit / full): overline and amount follow it. **Email:** hi@nanobeautystar.com (sample). **Expiry line:** "Send it within 1 day, or the request is cancelled. The clinic checks e-Transfers every day." **Security question:** "Nano Beauty payment". "Choose another way to pay" → PAY-12 | D-QA-63 |
| **PAY-11** | **`gate`** defaults to `continue`. **New `plan`:** "The clinic checks e-Transfers every day. We’ll let you know when it arrives." **Expiry:** 1 day. **Wording:** "Booking opens when your payment is confirmed" | D-QA-63 |
| **STF-25** | **New `kind=full`** with `bill` less/same/more: "Bill today" field + summary (Paid ahead, Bill today, To clinic credit / Left to pay / Collect at the POS); done "Payment applied · $450.00 / $100.00 added to Maria’s clinic credit…". **New `paid=pending`:** warning "e-Transfer not received yet", "Open e-Transfers", Apply disabled. **Deposit:** paid with Interac e-Transfer; `kind=deposit` uses the same Bill today field and summary as `kind=full` (PAYMENT-RULES §3) | D-QA-61, 63 |
| **STF-43** | Leila's row is a $550.00 "Paid in full" e-Transfer. **Copy:** "Their payment shows in their Wallet", "cancelled after 1 day" | D-QA-63 |
| **STF-44** | **New `plan`** (deposit / full): amount, "For", "Look for an e-Transfer of $550.00…", the short-amount warning | D-QA-63 |
| **STF-46 Pay before booking** | **Rebuilt.** **Main switch:** "Ask for payment before Fresha". **Deposit:** amount, e-Transfer on, card off, wallets off. **Pay in full:** switch + card, wallets, e-Transfer. **Pay over time:** Klarna, Affirm, Offer from $500, Show it first from $500, "Add the processing fee" switch, Fee rate 6.00%, Fixed fee $0.30 (sample) and the note "Example: a $1,000.00 visit costs $1,064.15 with Klarna or Affirm. The receipt shows the fee on its own line." **New tweak `fee`:** off hides the two fields. **e-Transfers:** email, gate "Nothing", expiry 1 day. **Reminders:** 1 day | PAYMENT-RULES §6 |
| **STF-32** | "Ways to pay on treatments" switch replaces "Financing line on treatments" | D-QA-70 |
| **WAL-14 Payment details** | **New `plan`** (deposit / full / financed): titles, amount, treatment, paid with, "How it’s used", applied and refund texts. **Deposit:** Interac e-Transfer, NB-7K4Q, "Refunded by Interac e-Transfer". **Pending:** "The clinic checks e-Transfers every day. You can pick your time in Fresha now." | PAYMENT-RULES §7 |
| **NTF-14** | **Trigger:** "or 1 day passes without it". The board draws the staff case; the expiry-job wording is in PAYMENT-RULES §4 | D-QA-63 |
| BKG-08, BKG-09, NTF-05, NTF-13, NTF-15, NTF-16, STF-27, WAL-01, WAL-06 | **Amounts only:** $50 → $25. "From $50 per area" → "From $30 per area" | settings |

Unchanged: PAY-06, PAY-07.

## Known render notes
- **Horizontal rails** (Main, HOM-02, PRC-01, RES-01) report "text outside frame": the rails scroll sideways.
- **Scrolling boards** (STF-27, STF-32, WAL-06) and the two extra WAL-01 states run past their frame: these boards scroll, as they did in v1.3.1.
