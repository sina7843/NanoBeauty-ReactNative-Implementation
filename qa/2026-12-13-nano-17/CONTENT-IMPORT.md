# Clinic content import (NANO-17)

The clinic asked us to move everything from nanobeautystar.com and from the old in-site app (app.nanobeautystar.com) into the new app: services, prices, packages, photos and copy.

We extracted it on 13 Dec 2026 from public pages only. We cleaned and merged it and checked it against both sources. The result is in `content/clinic-2026-12/`.

**Do not scrape the sites again.** This folder is the source. The clinic reviews the ⚑ items in `REVIEW-SHEET.md`, and the Owner fixes any text later in the staff screens.

## 1. What is in the folder

| File | Count | Goes to |
|---|---|---|
| `seed/categories.json` | 10 | `categories` |
| `seed/concerns.json` | 13 | `concerns`. `loose-skin` is now named "Skin tightening" (R5-HOM-2) |
| `seed/services.json` | 53 | `services`. Each has a description; 24 have an FAQ. 4 free ones are `book_via: "contact"` (D-QA-71) |
| `seed/packages.json` | 6 | `packages` |
| `seed/professionals.json` | 4 | `professionals` (Naz, Maria, Anna, Ati) |
| `seed/clinic.json` | 1 | `app_settings.clinic`, clinic hours and `content_flags` |
| `seed/policies.json` | 1 | Booking policy v2.0. Written by migration 0023, not by the import (PAYMENT-RULES §5) |
| `seed/support_articles.json` | 8 | `support_articles` |
| `seed/content_blocks.json` | 4 | `home`, `rating`, `home_layout`, `ask_topics` |
| `seed/media.json` + `app-images/` | 103 images, 5.1 MB WebP | `media` (bytes in the table, as today) |
| `seed/results.json` | 23 before/after pairs | `results` (new table) |
| `seed/catalog-import.csv` | 53 rows | The same catalogue in the STF-41 CSV shape (optional route, see §7) |
| `seed/coverage.json`, `seed/skipped.json` | 153 old app items | Traceability only: every old item became a service, a service option, a package, or a skipped row with its reason |
| `REVIEW-SHEET.md`, `PRICE-LIST.md` | | For the clinic and the Owner, not imported |

- **Fields starting with `_`** (`_source`, `_flags`, `_web`) are traceability. Store none of them, except:
  - `_flags`, which go to `content_flags`;
  - `_web.visit`, which goes to `services.steps`.
- **Image paths:** `media.json` `file` paths are relative to `content/clinic-2026-12/`.

## 2. Migration `0022_content_v2.sql`

```sql
ALTER TABLE services ADD COLUMN facts jsonb;                         -- {duration, discomfort, sessions, downtime}
ALTER TABLE services ADD COLUMN steps jsonb NOT NULL DEFAULT '[]';   -- TRT-05 "What to expect": [{title, text}]
ALTER TABLE services ADD COLUMN book_via text NOT NULL DEFAULT 'fresha'
  CHECK (book_via IN ('fresha', 'contact'));                          -- D-QA-71: 'contact' = Call or Text, never Fresha
ALTER TABLE media ADD COLUMN key text UNIQUE;                        -- seed key, makes the import idempotent
CREATE TABLE results (
  id text PRIMARY KEY,
  service_id text NOT NULL REFERENCES services (id),
  caption text NOT NULL,
  before_media uuid NOT NULL REFERENCES media (id),
  after_media uuid NOT NULL REFERENCES media (id),
  -- Shown only while true. The import writes true (the clinic confirmed consent, 13 Dec 2026); the Owner can turn a pair off in STF-48.
  consent_confirmed boolean NOT NULL DEFAULT false,
  confirmed_by uuid REFERENCES customers (id),
  confirmed_at timestamptz,
  sort integer NOT NULL
);
CREATE TABLE content_flags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity text NOT NULL,          -- clinic | service | package | professional | media
  entity_id text,
  note text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_by uuid REFERENCES customers (id),
  resolved_at timestamptz
);
```
Contracts: add `facts`, `steps` and `bookVia` to the service DTOs (customer and staff) and to the STF-03 service form (two new sections, "Quick facts" and "What to expect", and a "How customers book" choice: "In Fresha" or "Call or text").

## 3. The import command

`npm run import:clinic -w apps/api -- --dir ../../content/clinic-2026-12 --owner "<Owner phone>" [--dry-run]`

**How it runs:**
- **Transaction:** one transaction; nothing is written if any step fails.
- **Idempotent:** upsert by `id`, and by `key` for media. A second run changes nothing.
- **Dry run:** `--dry-run` prints what would change, per table, and writes nothing.
- **Owner:** `--owner` must be a customer with the Owner role. Media rows need `uploaded_by`. Refuse to run without one.
- **Audit log:** one entry "Clinic content import 2026-12" with the counts (STF-12), and the line "Consent and licences confirmed by the clinic, 13 Dec 2026".
- **Consent fields:** results rows get `consent_confirmed = true`, `confirmed_by` = the `--owner` customer, `confirmed_at` = the import time. Media rows come in `rights_confirmed = true`, `status = 'active'`. Professionals come in `profile_consent = true`.

**Order:** categories → concerns → professionals → media → services → packages → results → support articles → content blocks and home layout → clinic settings → content flags.

**Sample rows:**
- **Services and packages:** rows still `sample = true` from 0004/0007 that the import does not replace go to `status = 'archived'`.
- **Categories:** `archived = true`.
- **Never delete:** instruments and history may point at them.
- **Sample flag:** set `sample = false` on everything imported.

## 4. Everything goes live (D-QA-64)

The clinic confirmed written client consent for the before/after photos, the team's consent for their photos and bios, and that it holds the licences for the old-app photos (13 Dec 2026). The import lands all of it live:

| Lands live | Notes |
|---|---|
| 10 categories, 13 concerns | Home chips: `home_rank` 1–6 = Pigmentation, Skin tightening, Unwanted hair, Fine lines, Acne and scars, Brows and lashes |
| 53 services with prices, durations, areas, descriptions, FAQs, facts, steps | 4 free ones are "Call or text" (`book_via = 'contact'`, D-QA-71) |
| 6 packages, `status = 'live'`, terms without placeholders, `validity_months = null` | No validity line shown |
| 103 images, the 11 old-app covers included (12 services use them) | 9 services have no photo yet: they show the PhotoFrame placeholder, and STF-01 counts them in "Missing photos · 9" |
| 23 before/after pairs (46 images) | RES-01, the Home "Results" section and the TRT-05 results row. The Owner can turn one pair off in STF-48: its two media rows go to `status = 'draft'` (404 to customers) and back to `active` when turned on |
| 4 professionals with photo, bio and profile page | The group photo (`team-group`) is available for Home "Meet the team" |
| Clinic details, hours, parking, rating 4.9 · 324 (Fresha), Directions | `directionsUrl` = the website footer's Google Business Profile link (§5) |
| 8 support articles, home content and layout (Results section on) | Booking policy v2.0 comes from migration 0023 |

- **Draft media is never served to customers.** `GET` of a draft media id returns 404 to non-staff. The service DTO sends `photo: null` when its media is not active.
- **Customer copy:** customer-facing text never contains bracket placeholders or the word "Sample". The seed is clean; keep it that way in code.

## 5. Field rules

- **Prices:** `price` is the PriceTag JSON as it is (`fixed | from | range | perUnit | consultation`).
  - **Unit strings:** "per area", "per unit", "per spot" (the 0004 convention).
  - **Botox:** "Anti-wrinkle injections" is the name everywhere a customer reads it. "botox" is a search alias only (D-QA-66, Health Canada advertising rules for prescription drugs).
- **Areas:** `areas = { women: [[name, priceCAD, kind]], men: [], maxAreasPerVisit }`.
  - **Men's list empty:** the AreaPicker shows one list with no Women/Men switch (generic options).
  - **`maxAreasPerVisit`:** 3 is our default, to be confirmed by the clinic.
- **Facts:** `facts` = `{ duration, discomfort, sessions, downtime }` strings. TRT-05 shows a 2×2 grid. The grid is hidden when `facts` is null.
- **Steps:** `steps` comes from `_web.visit`. TRT-05 "What to expect" shows them as numbered steps, hidden when empty.
- **Packages:** saving = `regular_cents − price_cents`, shown as "Save $90 on 6 single visits". It is hidden when `regular_cents` is null.
- **Clinic settings:**
  - **Fields:** `app_settings.clinic` = name, legal name, address, phone, email, Instagram, parking, directions text, `directionsUrl` = `https://maps.app.goo.gl/N66CdiaaWW9nofv77` (the "Google Business Profile" link in the website footer; the home page embeds the same place on Google Maps).
  - **Text line:** `textLine` stays null, so "Text us" uses the phone number (`Discovery.tsx` already falls back to it) until the clinic names a number for texts.
  - **Hours:** clinic hours = Mon to Fri 10:00 to 18:00, Sat 09:00 to 16:00, Sun closed with the note "Hours vary".
  - **Sample flag:** set `settings.sample = false`. `applyDevSampleClinic` then has nothing to fill, which is correct.
- **Rating:** `content_blocks.rating` = 4.9, 324, Fresha. The Home rating row and STF-34 quote it (R5-DEV-4).

## 6. Content flags

The import writes one `content_flags` row for each `_flags` entry. They are the open questions for the clinic:
- **Clinic:** 2 (the website shows two sets of hours; which number takes texts). Address, phone and rating come from the website and are not questions any more.
- **Services:** per-service items.
- **Packages:** validity and transfer/refund terms.

STF-01 counts the open clinic ones ("Clinic details · 2"). A flag closes when the Owner edits the field it names, or taps "Mark as checked" on the STF-32 clinic section (a small addition: a list of open flags with that button).

## 7. The CSV route (optional)

`seed/catalog-import.csv` follows the STF-41 import shape. The Owner can use it to re-import prices after a Fresha menu change. The NANO-17 import itself uses the JSON, because the CSV cannot carry FAQs, facts, steps, media or packages.

## 8. Tests
- Import into a fresh database: the counts match §1. A second run changes 0 rows. `--dry-run` writes nothing.
- Sample services and packages are archived, not deleted. An instrument on a sample package still opens in Wallet.
- After the import, all 23 pairs, all 103 images and all 4 team profiles are live: a customer GET of any imported media returns 200, and the service DTO of a service with a cover has its photo.
- Turning a pair off in STF-48 hides it from RES-01, Home and TRT-05, and a customer GET of its two photos returns 404; turning it on again returns 200.
- A media row set to draft by staff returns 404 to a customer, and the service DTO has `photo: null`.
- The 4 `book_via = 'contact'` services can't be added to a visit: BKG-01 and quick add never list them, and the API refuses a prepay order that contains one (400).
- No customer-facing string from the seed contains "[", "Sample" or "Botox" (one test over the seed files; `aliases` and `_` fields excluded, since they are never shown).
- Migration 0023 policy guard (in the migrations test): with a live text that is not the 0021 or 0004 text, the policy is left alone.
