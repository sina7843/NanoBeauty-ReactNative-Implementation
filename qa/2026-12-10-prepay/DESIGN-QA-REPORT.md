# Design QA report: pay before booking boards (v1.3)

**Date:** 10 Dec 2026 · **By:** Dragon (design) · **Scope:** the 27 boards in `reference/design-v1.3-prepay/boards/`

## How it was checked
- Every board was rendered in **every tweak option** (default, then each option of each tweak one at a time) plus the tight combinations below, in **light and dark**, at 390 × 844 (NTF boards at 820 × 560): 222 frames. The renders are in `reference/design-v1.3-prepay/renders/`.
- The renders come from a **local render harness**, not the design canvas. It reads the `.dc.html` boards and mounts the real Nano Beauty design-system bundle (`bundle.js`, `bundle.css`, `tokens.css`, Sora and Fraunces fonts, logo image).
- **Calibration:** unchanged baseline boards (PAY-01, BKG-08, NTF-05, HOM-02, light and dark) were diffed against the official v1.2.1 renders. Layout, spacing, colours and components match. The only differences are in text rasterisation: 2–5 % of pixels differ on glyph edges, and on BKG-08 two lines wrap one word earlier. So line breaks in these renders can differ from the device by a word.
- For each frame the harness also reports: leftover `{{…}}` text, a missing component, a broken image, console errors, a box that clips its content, and text that falls outside the screen.
- Long screens (STF-01, STF-27, STF-32, STF-46, WAL-01, WAL-06) were also rendered at full height (`renders/full-height/`), because at 844 their lower part is under the fold.
- Tight combinations rendered: HOM-02 offline+unbooked and offline+pending; WAL-01 offline+member+deposit and reconciling+member+pending; PAY-11 pending/received with `gate=continue`; PAY-01 deposit+BNPL shown+wallets off; BKG-08 in-app+not paid; STF-25 deposit+done; STF-43 pending+Owner.
- **Looked at by eye:** every light frame of all 27 boards; every dark frame of all 27 boards; the full-height renders of STF-01, STF-27, STF-32, STF-46 and WAL-06 (light).

## Result
**27 boards: PASS** (after the fixes below). No leftover holes, no missing components, no broken images, no console errors, no clipped boxes. The only remaining flags are content that continues below the fold on scrolling screens (the same as in the v1.2.1 baseline for STF-01, STF-27 and STF-32); the full-height renders show that content is complete.

## Fixed during QA
| Board | Problem found | Fix |
|---|---|---|
| HOM-02 | Offline + unbooked: the deposit card was squeezed and its "Book in Fresha" button cut off. Unbooked/pending also showed a "Booked in Fresha 12D HIFU" pass next to "You've paid a $50 deposit, pick your time". | Card no longer shrinks. The board now draws a customer with no other visit (no pass); the brief says another real visit still shows below the deposit card. Offline banner moved under the greeting. |
| BKG-01 / BKG-12 | The first pass changed the route (BKG-12 before BKG-01) and, with prepay off, skipped BKG-12, so prepay off was no longer today's flow. | Today's order is back: BKG-01 → BKG-12 → PAY-01 or BKG-08. BKG-12 got a `prepay` deposit/off tweak (off = today's copy). BKG-01's button reads "Continue" with the deposit line above it. |
| BKG-01 several | The several-treatments path said nothing about the deposit. | Note "One $50 deposit covers this visit."; the brief says that path must reach the deposit step before any Fresha link. |
| PAY-09 | The receipt had become deposit-only, so the normal receipt (packages, gifts, old payments) was gone. | New `ctx` deposit/other; `other` is today's receipt. |
| PAY-06 / PAY-07 | `ctx=other` still said "your time is still held until 2:40 pm", and PAY-07 had an "If time runs out" banner. The owner removed both in part 1 (D-QA-40: no slot is held in hand-off mode). | Removed from the boards. |
| STF-25 | "Session used" said "Receipt sent by text." (removed by D-QA-40), and applying a deposit showed the payment's reference #R-10482. | "They'll see it in Wallet."; the deposit apply has its own reference, RED-2042. |
| STF-32 | The global Apple Pay, Google Pay, Klarna and Affirm switches were drawn off while STF-46 drew them on for deposits. The section was titled "…for packages and gift cards", and the row said "6 methods". | Switches drawn on; section titled "Payment methods" (it applies to every payment); STF-46 narrows it for deposits; the row says "5 methods". |
| STF-46 | Stepper labels wrapped onto 4 lines. | Shorter labels, "Unbooked reminder" and "e-Transfer expiry", with the detail line underneath. |
| WAL-14 | The "Waiting for the clinic" badge pushed the overline onto 2 lines. | Badge reads "Waiting"; the full sentence is in the banner. |
| NTF-05, NTF-13 to NTF-16 | (A harness bug, not a board bug: the app icon in the push mock didn't load.) | Fixed in the harness; renders re-made. |
| All | Dates said "Wed 10 Dec" and "Thu 18 Dec"; in 2026 those days are a Thursday and a Friday. | "Thu 10 Dec" and "Fri 18 Dec" everywhere. |

## Checked against part 1 (prompt 15)
Checked against `qa/2026-10-29/FIX-BRIEF.md` and the owner decisions in `D-QA-32-KEPT-ROWS.md` for the screens these boards touch:
- BKG-08 hand-off has no "Backup path" banner (BKG-1). "What we try to carry over" keeps its Assumption badge and nothing is passed to Fresha (row 17).
- Staff screens show the full phone number (D-QA-39: STF-25, STF-27, STF-44). HOM-02 keeps "Good morning, Maria" (HOM-1).
- PAY-09 keeps "GST included" with the Sample badge (row 29). BKG-09's failed check stays the "not yet" state (row 18).
- PAY-06/07 and STF-25 copy now follow rows 27 and 59 (see the fixes above). WAL-01 keeps "Checking…" for reconciling items (row 30).
- The deposit is no longer set in STF-32 Rules, so the brief points the STF-03 "Deposit rule" summary (row 36) at the new settings.
- The new STF-01 tile is for Front desk and Owner only, so it doesn't touch the open Editor grid question.

## Known, accepted
- WAL-01 with offline + membership + deposit all at once runs past the fold; it scrolls, as the screen already does.
- NTF boards keep the baseline's fixed mock-up colours in dark mode (they draw a phone lock screen and an email, not app UI).
- STF-44's details card keeps the design-system `BookingSummary` divider under the last row (component behaviour).
- Baseline fixture: BKG-09 and HOM-02 show the visit on "Thu 16 Oct", but 16 Oct 2026 is a Friday. This comes from v1.2.1 and was left as it is; the app formats real dates.
- STF-32 still has the baseline "Slot hold" stepper in Booking. Part 1 says no slot is held in hand-off mode; that row is part-2 material and wasn't changed here.

## Not covered here
Real device rendering (`OWNER-DEVICE-CHECKS.md`, still the owner's to do), motion, screen readers, and the canvas runtime itself. The boards are the design truth; the renders are a visual guide.
