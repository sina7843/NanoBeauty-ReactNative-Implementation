# Home: guest, signed in, staff, and the Home layout screen (NANO-17)

Boards: `reference/design-v1.4/boards/` `Main.dc.html` (HOM-01), `HOM-02`, `STF-01`, `STF-34`. Renders: `reference/design-v1.4/renders/<ID>.png` (top row light, bottom row dark, one frame per state).
Content: `content/clinic-2026-12/seed/content_blocks.json` (`home`, `rating`, `home_layout`).

Rules for every section:
- Each section reads live data. Counts (for example "53 treatments in 10 groups") are computed, never typed.
- A section whose data is empty is left out, never shown empty.
- Section order is fixed. The Owner can only turn sections on or off (STF-34).

## 1. Guest home (HOM-01, `Main.dc.html`)

HOM-01 is the signed-out home. The signed-in home is HOM-02, which also covers the old HOM-03 "Welcome back" state (no upcoming visit, §2). `apps/mobile/src/app/(tabs)/home.tsx` keeps one file with both; split it into `GuestHome` and `MemberHome` components if that keeps it readable.

| # | Section key | What it shows | Data | Goes to |
|---|---|---|---|---|
| 1 | (hero, always) | Brand card: photo, eyebrow "Medical spa · New Westminster, BC", title "Feel your best.", accent line "Expert care, planned around you". "Book a visit" (lg, `calendar-plus`) and "See all prices" (secondary, `receipt`) | `content_blocks.home.hero` | BKG-01, PRC-01 |
| 1a | `rating` | RatingSummary "4.9 · 324 reviews on Fresha" under the hero | `content_blocks.rating` | (none) |
| 2 | `intro` | "Welcome to Nano Beauty Star", one paragraph, 4 pillars in a 2×2 grid (icon, title, one line) | `content_blocks.home.intro`, `.pillars` | (none) |
| 3 | `ways` (always on) | "Find your way": 4 tiles. Treatments ("53 treatments in 10 groups"), Prices ("Every price in one list"), Packages ("Save on a course"), and a fourth tile: **Results** ("Before and after photos") when `results` is on, else **Gift cards** | live counts | TRT-01, PRC-01, PRC-01 (packages), RES-01 or WAL-09 |
| 4 | `concerns` | Chips: Pigmentation, Skin tightening, Unwanted hair, Fine lines, Acne and scars, Brows and lashes | `home_layout.concerns` (concern ids) + concern names | TRT-02 (concern filter) |
| 5 | `featured` | "Popular treatments" rail of ServiceCards (stacked, 248 px wide, 4/3 photo), "See all" | `home_layout.featured` (≤ 8 live services, in order) | TRT-05, TRT-01 |
| 6 | `offers` | "Offers": up to 2 OfferCards | live offers chosen in STF-34 (existing `homeLayout.offers`) | OFR-01 |
| 7 | `packages` | Up to 2 package cards: name, sessions, price, "Save $90 on 6 single visits" | `home_layout.featuredPackages`; saving = `regular_cents − price_cents`, line hidden when `regular_cents` is null | PRC-01 (packages) |
| 8 | `howToBook` (always on) | Tinted card, 3 steps. Step 2 lists the three ways to pay from settings (PAYMENT-RULES §1). Footer: shield line "No cancellation fees. Change or cancel and your payment stays in your Wallet." + "Booking policy" | `prepay.*` settings | ACC-11 |
| 9 | `team` | "Meet the team": square photo rail, name + role (all 4 consented, 13 Dec 2026). A professional with `profile_consent = false` falls back to a ListRow, name + role, no photo, no chevron | `professionals` (`profile_consent`) | TRT-06 |
| 10 | `findUs` (always on) | Photo, address, "Inside the plaza, near Planet Fitness", hours (from clinic hours), parking line, "Directions" and "Call" | `app_settings.clinic`, clinic hours | maps (`directionsUrl`, the website's Google Business Profile link), `tel:` |

Step 2 of "How booking works" is built from settings:
- **Deposit line:** "$25 deposit · By Interac e-Transfer. Pay the rest at the clinic." The amount comes from `prepay.amountCAD`.
- **Pay in full line:** "Pay in full in the app · Card, Apple Pay, Google Pay or e-Transfer." Hidden when `prepay.payInFull.enabled` is false.
- **Pay over time line:** "Pay over time · Klarna or Affirm, from $500." Hidden when financing is off. The amount is `offerFromCAD`. No fee wording here (PAYMENT-RULES §2).
- **Prepay off:** when `prepay.enabled` is false, step 2 is left out and the steps renumber.

Board states:
- `state`: `ready`, `loading` (skeletons), `offline` (Banner + cached content).
- `rating`: on, off.
- `consent`: on (default, the live state since 13 Dec 2026), off. Off shows the fallback if the Owner turns Results off in STF-34: the fourth tile is Gift cards and the team shows names only.
- `offers`: on, off.

## 2. Signed-in home (HOM-02)

| # | Block | Rule |
|---|---|---|
| 1 | Greeting | "Good morning, Maria" when there is an upcoming visit; else "Welcome back, Maria" (time of day in clinic time) |
| 2 | Paid card (brand) | Shown when the customer holds an unused prepayment with no booking. Copy per `plan`: deposit "Deposit paid / You’ve paid a $25 deposit / It comes off your bill on the day. Now pick your time."; full "Paid in full / 12D HIFU · Full face · $550.00 / Nothing more to pay on the day unless your plan changes."; financed "Paying over time with Klarna / Biomicroneedling SQT · $1,299.00 / Klarna sends your payment plan. Now pick your time." Button "Pick your time in Fresha" (secondary, `arrow-square-out`) → BKG-08 |
| 2a | Pending e-Transfer | ListRow "e-Transfer on its way / NB-7K4Q · $25.00 deposit · you can book now" → PAY-11 |
| 3 | AppointmentPass | Next visit, with the clinic address |
| 4 | Fresha not synced | As built |
| 5 | Last visit | "Laser hair removal, 28 Aug" + "Book again". **Only when there is no upcoming visit and no unused prepayment** (D-QA-65): a second primary "book" next to a paid card invites a double payment |
| 6 | Quick actions | Book, Prices, Results (when `results` is on) or Gift card, Help |
| 7 | Your value | Package sessions left, gift card balance, clinic credit. Rows at zero are hidden; the group is hidden when all are zero |
| 8 | Offers | Section `offers` (same source as guest) |
| 9 | Popular treatments | Section `featured` |
| 10 | Clinic | Address, Call, "Booking policy · No cancellation fees" → ACC-11 |
| | FAB | "Book" → BKG-01 |

## 3. Staff home (STF-01)

New on top of the existing grids (which stay as built):

**Today hero** (brand surface):
- Date in clinic time ("Friday 11 December") and "Good morning, Naz".
- 3 KPIs, by role:
  - **Owner, Front desk:** Visits today (Fresha sync for today; the tile is hidden without sync), e-Transfers to check (pending count), Paid ahead to apply (sum of unused prepayments of customers with a visit today).
  - **Editor:** Drafts waiting (own submitted drafts), Need a photo, Live treatments.

**Needs you** (QueueItems, oldest first inside each). A row is hidden when its count is 0; "e-Transfers to check · 0" stays, as Done.

| Row | Count | Roles | Goes to |
|---|---|---|---|
| e-Transfers to check | pending e-Transfers; subtitle names the oldest when over 24 h ("Emma Wilson’s is over a day old", status new, since "27 h") | Owner, Front desk | STF-43 |
| Apply at checkout | customers with a visit today holding an unused prepayment; subtitle "Maria Chen paid $550.00 in full · 2:30 pm" | Owner, Front desk | STF-27 |
| Paid, not booked | unused prepayments with no booking after `remindUnbookedDays` | Owner, Front desk | STF-26 |
| Missing photos | live services with no **active** photo. Subtitle "9 treatments have no photo yet" | Owner, Editor | STF-02 |
| Clinic details | open `content_flags` rows with `entity = 'clinic'` (CONTENT-IMPORT §6). Subtitle "Confirm the hours and the number for texts" | Owner | STF-32 |

One endpoint, `GET /v1/staff/home`, returns `{ kpis, needs[] }`, computed server-side and filtered by role (permissions as in STF-01 today).

## 4. Home layout (STF-34)

- **Hero:** thumbnail, title, subtitle, "Change photo or words".
  - The link opens a sheet with Photo (picker of **active** media only), Title (≤ 40), Subtitle (≤ 60), Alt text (required).
  - It saves into the same draft as the rest of the screen.
- **Sections:** one SettingRow per key in the fixed order of §1.
  - **Always on** (locked): `ways`, `howToBook` and `findUs`.
  - **Results tile:** on after the import (23 pairs confirmed). It locks as "Needs consent" only if the Owner turns every pair off in STF-48.
  - **Note under the list:** "Signed-in customers see Popular treatments, Offers and the Results tile from this list."
- **Popular treatments:** ReorderList of the featured services (≤ 8), plus "Change treatments", a picker of live services.
- **Offers:** as built (≤ 2; R5-DEV-4: the rating row now quotes "4.9 from 324 reviews on Fresha").
- **Footer:** Save draft, then Publish (Owner) or Submit (Editor), as built.

## 5. Contracts

`packages/contracts/src/staffOps.ts` `homeLayoutSchema` (today `{ offers ≤ 2, ratingLine }`) gains:
```ts
sections: z.array(z.object({ key: HomeSectionKey, on: z.boolean() })),   // the 11 keys, fixed order
featured: z.array(z.string()).max(8),            // service ids
featuredPackages: z.array(z.string()).max(2),    // package ids
concerns: z.array(z.string()).max(6),            // concern ids
```
- **`HomeSectionKey`:** `rating | intro | ways | concerns | featured | offers | packages | howToBook | results | team | findUs`.
- **`ratingLine`:** keep it for older clients and derive it from `sections.rating`.
- **API:** the API forces `ways`, `howToBook` and `findUs` on, and forces `results` off while no pair has consent.

`packages/contracts/src/content.ts` `homeContentSchema` (today `{ hero, offers, rating, sample, serverTime }`) gains computed, ready-to-draw fields:
```ts
hero: { eyebrow?, title, subtitle, photo, alt },
intro: { title, text } | null,
pillars: { icon, title, text }[],
sections: Record<HomeSectionKey, boolean>,
ways: { treatments: { count, groups }, resultsTile: boolean },
concerns: { id, name }[],
featured: ServiceCard[],          // the same DTO TRT-01 uses
featuredPackages: PackageCard[],  // name, sessions, priceCents, saveCents | null
payWays: { depositCAD, depositMethods, payInFull: boolean, financingFromCAD | null },
team: { id, name, title, photo | null }[],   // photo only with profile_consent
findUs: { photo, address, directions, hours, parking, phone, directionsUrl | null },
```
The Home endpoint stays one call. The defaults come from the seed's `content_blocks.home_layout`, written by the import (CONTENT-IMPORT §4).

## 6. Tests (add to the existing suites)
- **Contracts:** `homeLayoutSchema` rejects unknown keys and more than 8 featured; the API forces the locked keys.
- **Guest Home:**
  - with the seed, the sections render in order;
  - the concern chips read Pigmentation, Skin tightening, Unwanted hair, … (closes R5-HOM-2);
  - with the seed, the Results tile, the Results section and the team photos show; turning every pair off in STF-48 swaps the tile to Gift cards.
- **Signed-in Home:**
  - the paid card shows for each `plan`;
  - Last visit is hidden while a prepayment is unused.
- **Staff Home:**
  - each Needs-you row appears only for its roles and hides at 0;
  - "Missing photos" reads 9 after the import (services with no photo).
