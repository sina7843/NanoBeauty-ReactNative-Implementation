# Comparison: QA rounds 1, 2 and 3

| | Round 1 (10 Oct) | Round 2 (13–19 Oct) | Round 3 (19 Oct) |
| --- | --- | --- | --- |
| Code checked | `8e72539` (NANO-11) | `abdfedb` (NANO-12 fix pass) | `abdfedb` (unchanged since round 2) |
| Method | Android device run + 6 reviewers over 158 boards, design system, API, web | Re-verification of every NANO-12 "fixed" item + a fresh pass | 8 reviewers, each board read element by element and **state by state** (all `data-props` tweaks), component-by-component design-system check, round 1 and 2 items re-verified in code |
| Items found | 133 (7 detailed + fonts + 125 audit: 6 High, 54 Medium, 65 Low) | 98 gaps (2 High, 45 Medium, 51 Low), 3 of them regressions | **90 new** (0 High, 31 Medium, 59 Low) |
| Handed over | `FIX-BRIEF.md` (NANO-12) | Not handed over until now | This handover (NANO-13): 98 + 90 = **188 items** |

## Round 1 items: status today

The NANO-12 commit claims 132 of 133 fixed. Re-checked in code on 19 Oct (131 items in the audited screens):

| Verdict | Count | Items |
| --- | --- | --- |
| Verified fixed | 122 | (everything else) |
| Partly fixed | 7 | FE-2 (in-app pass label → N-ENT-5), WP-18 (Klarna/Affirm copy → NG-WP-other), WP-29 (notification copy → NG-WP-6, N-ACC-1), WEB-4 (web pages → NG-API-7), ST-24 (audit names → N-STF-13), DS-12 (ApprovalItem → N-DS-8), DS-21 (tokens → NG-DS-9) |
| Regressed | 1 | ISSUE-2 gift design grid → NG-DS-1 (High) |
| Not fixed | 1 | ST-25 → NG-ST-25-open, now in scope (D-QA-14) |

Round 2 also found two other regressions caused by NANO-12 fixes: NG-ST-1 (Editor import submit fails) and NG-DS-3 (package badge alignment). Both are still open.

## Round 2 items: status today

**All 98 are still open.** No commit has been pushed since `abdfedb`, and each item was re-checked against
the current code with file:line evidence (see "Re-checked 19 Oct" in FIX-BRIEF). Changes in round 3:
- Every item now has concrete fix steps and a "Done when" check. Round 2 described the problems only.
  The five "-other" catch-alls are split into lettered sub-points.
- Owner answers applied: NG-FE-4 → no cents (D-QA-11); API-8 → check-only (D-QA-12); NG-X-1 → follow
  official tz data (D-QA-13); ST-25 → in scope (D-QA-14).
- Raised from Low to Medium: NG-BV-4 (booking stepper), NG-BV-6 (guest Visits), NG-FE-9 (promo price,
  a "Must" requirement, DISC 07).
- Test gate on 19 Oct (this container, Node 22 with tz 2025b): typecheck ✓, API 155/155 ✓, mobile 266/266 ✓.
  NG-X-1 doesn't reproduce with tz 2025b but still fails with tz 2026c (Node 22.23 / Docker base), so it stays open.

## What's new in round 3 (90 items)

| Area | Medium | Low | Main themes |
| --- | --- | --- | --- |
| Entry, sign-in, home | 3 | 1 | HOM-02 missing "Your value", "Before your visit" row and Messages bell (deviation row out of date, D-QA-17) |
| Treatments, offers, support, care | 1 | 7 | iOS back labels on every pushed screen (merged with NG-FE-6, ACC, BKG-10); broken sentences when reply time is blank |
| Booking and visits | 1 | 5 | Visits "Book" label, empty Past tab, VIS-05 refund rows, VIS-07 receipt row |
| Payments, wallet, gifts | 2 | 7 | No Back/Close on the payment modal's first screen; PAY-03 should be a sheet; ledger row icons |
| Account, web, notifications | 2 | 6 | No per-channel copy (SMS/email reuse the push text, no email subject); NTF-03/04 bodies; deletion footer and back flow |
| Staff: core, desk, customers | 12 | 11 | Filters as chips, "More actions" sheet, bottom create bar, field-level errors, ApprovalItem cards, Today/Inbox empty states, request detail layout, plurals |
| Staff: selling, settings, reports | 7 | 14 | "This is live" banners, package photo section, gift-card actions states, rules unsaved state, push audience/draft, reports empty state |
| Tablet, motion, design system | 3 | 8 | Tablet aside layout and real previews, motion transitions and haptics missing, WalletPayButton |

Why rounds 1 and 2 missed these: they sampled the default state of most boards. Round 3 opened every
`data-props` state (616 board-state rows including dark) and compared each component and text string;
see `SCREEN-CHECKLIST.md` and `BOARD-SPECS.md`.

## Board coverage (audit 19 Oct)

| Area | Fully matching | Partly matching | Not built on purpose (D33 gate) |
| --- | --- | --- | --- |
| Entry, sign-in, home, treatments, offers, support | 26 | 6 | — |
| Booking, visits | 5 | 5 | 9 (BKG-02…07, BKG-11, VIS-03, VIS-04) |
| Payment, wallet, account | 27 | 6 | — |
| Staff (phone + tablet) | 2 | 47 | — |
| Web pages, notification templates, motion, icon | 8 | 16 | 1 (MOT-02) |
| **Total (158)** | **68** | **80** | **10** |

"Partly matching" means at least one open item touches the board. After NANO-13 every non-gated board
must reach PASS in every state (QA-GATE).
