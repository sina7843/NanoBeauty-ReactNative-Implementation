# Decisions: NANO-16.1 (12 Dec 2026)

Add these rows to `DECISIONS.md`. They continue D-QA-43 to D-QA-54.

| ID | Decision | Why |
|---|---|---|
| D-QA-55 | **Owner picks after the phone test.** STF-44: the amount received is entered in a dialog and a short amount shows inline on the page, as built (boards v1.3.1 now draw both). Sample badges hug their text (as built). The Refunded badge is neutral (grey) everywhere. No "Optional" label next to "Don't show this again". | Owner, 12 Dec. Keeps the built behaviour where it was reasonable. |
| D-QA-56 | **The five NANO-16 deviations:** BKG-12 still shown when credit covers the deposit: accepted (credit is never spent without a tap), but its copy changes (board BKG-12 `prepay=credit`). PAY-10 Autodeposit off: accepted until the clinic confirms Autodeposit in Form 1B. STF-01 "0 · Done" tile: accepted, now drawn (`queue=done`). STF-44 dialogs: accepted, now drawn. WAL-06 "Deposit applied" without a chevron: **rejected**, fix (F4). | Owner review of `docs/deviations.md`. |
| D-QA-57 | **Global payment switches stay off by default** (`paymentMethods`: card on; Apple Pay, Google Pay, Klarna, Affirm off, since migration 0001). Not a bug. Turning them on in STF-32 after Stripe is connected is a release-checklist step (`docs/release/readiness.md`). Copy that names methods (BKG-12 step 1, PAY-01) follows what's enabled (F16). | The 0021 clinic values only covered `prepay.methods`. |
| D-QA-58 | **One back control on both platforms:** caret-left 24 in `ink` (the DS TopBar back), never the native arrow tinted primary. TopBar README line 7 becomes: "**Platform:** iOS shows a chevron with a text label and supports edge-swipe back; Android shows the same caret-left in ink (no arrow) and respects system Back/predictive back. Both keep the same title and actions. Top-level tab screens use `large`; pushed screens use the compact sans title." | R4-PAY-13 asked for it; our README said "arrow", which was our mistake. |
