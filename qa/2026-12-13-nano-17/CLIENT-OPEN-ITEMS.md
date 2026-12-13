# What we still need from the clinic (after NANO-17)

None of these blocks NANO-17. The app ships with the website and old-app content, all of it live (the clinic confirmed consent and licences on 13 Dec 2026). Each answer below is then a setting, a Staff screen edit or a small follow-up.

Already settled, no question any more: the address (#132), the phone (778-922-6778), the rating (4.9 · 324 on Fresha) and the Google Maps link all come from the website; the Klarna/Affirm minimum is $500 (Form 1); the processing fee is added on top (meeting, 13 Dec); free consultations are arranged by phone or text.

## Clinic details (STF-01 "Clinic details · 2")
| # | Question | Today in the app |
|---|---|---|
| 1 | Hours: the page footers say Mon to Fri 10 to 6, Sat 9 to 4, Sun varies; the About page says Mon to Fri 10 to 5, Sat 12 to 5. Which is right? | Footer hours |
| 2 | Texts: the website gives 778-922-6778 for calls only. Can it take texts, or should "Text us" go to another number (the old app listed 778-819-3977)? | "Text us" uses 778-922-6778 |

## Payments
| # | Question | Today in the app |
|---|---|---|
| 3 | **Processing fee for Klarna and Affirm:** the clinic's Stripe rate for each (percent and fixed amount). The Owner can also type it in Settings › Pay before booking › Pay over time | Fee switch on, 0% + $0 until set (the demo data uses 6% + $0.30) |
| 4 | Which purchases carry the fee: pay over time only, or packages and gift cards paid with Klarna or Affirm too? | Every Klarna or Affirm payment |
| 5 | Affirm: Stripe says health services may use Affirm but have extra requirements. The clinic checks this with Stripe when it turns Affirm on | Affirm on, waits for Stripe |
| 6 | The website's financing page and home banner say **Beautifi**. Is Beautifi still offered? The app offers Klarna and Affirm through Stripe only | Klarna and Affirm |
| 7 | When the bill on the day is less than a Klarna/Affirm payment, should the difference go to clinic credit, or back to Klarna/Affirm? | Clinic credit; refund to the provider on request |
| 8 | Test the rule "pay less on the day → the rest becomes clinic credit; pay more → the rest at the POS" with the front desk | Built (D-QA-61) |
| 9 | Stripe account: live keys and webhook, Apple Pay merchant ID, Google Pay production access | Only e-Transfer and credit work outside testing |
| 10 | GST on receipts: included or added, and the GST number | "GST included" with a Sample badge |

Note for item 3: Stripe's Klarna page says merchants "can't impose fees or higher prices for Klarna purchases". If Klarna ever objects, the Owner turns "Add the processing fee" off in the same screen; nothing else changes.

## Policy and messages
| # | Question | Today in the app |
|---|---|---|
| 11 | Approve booking policy v2.0 (ACC-11, six short sections, no fees); the owner shows it in the app demo | Published, can be edited in STF-33 |
| 12 | Who sends appointment reminders: Fresha or the app? | Fresha (the app sends none) |
| 13 | Terms of use and privacy text | Release blocker |

## Photos
| # | Question | Today in the app |
|---|---|---|
| 14 | Photos for the **9 treatments with none**: nail fungus, intimate brightening, lash lift, phone consultation, laser consultation, anti-wrinkle consultation, anti-wrinkle follow-up, skin analysis, patch test | "Clinic photo pending" placeholder |
| 15 | Larger "Find us" photos: the website ones are small (364 × 261) | Website photos |

## Catalogue
| # | Question | Today in the app |
|---|---|---|
| 16 | The ⚑ items in `content/clinic-2026-12/REVIEW-SHEET.md` (prices, names and options that differ between the website and the old app) | Website values |
| 17 | Packages: how long each stays valid; can it be transferred or refunded? | No validity line |
| 18 | 12D HIFU: up to 3 areas in one visit? | 3 |
| 19 | Does the Fresha menu match the app's names and prices? | App = website |
| 20 | Old-app members: an export of balances (credit, packages, gift cards) to carry over | Not imported |
| 21 | Rebook interval per treatment (for "Next session usually due in…") | Line not shown |
| 22 | The old app sells three memberships (Gold, Platinum, Diamond, 6-month commitment). Are they still sold? The new app has no memberships yet; it would be its own feature | Not in the app |

## Store and links (release)
| # | Question | Today in the app |
|---|---|---|
| 23 | App Store and Google Play accounts, the app IDs and the link domain | Release blockers |
