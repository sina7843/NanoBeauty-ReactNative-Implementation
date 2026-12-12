# NANO-16.1 fix brief: after the phone test of NANO-15/16 (12 Dec 2026)

We ran `d755067` on an Android phone (Samsung S21 FE, Expo Go 57.0.9) against the local Docker stack with `npm run mock:load`, compared every NANO-16 screen with the boards, and ran `npm run check` in a clean `node:22-bookworm-slim` container. Screenshots are in `shots/` (status bars cropped). Design v1.3.1 (`reference/design-v1.3.1-prepay/`) adds the board states this brief refers to; `CHANGES.md` there lists them.

Work in this order. Each item names the board/state that is the expected result.

## Phase 1: tests and CI (do first)

### F1 · CI is red on `main` (Medium)
- GitHub Actions "CI" has been red on `main` since October: it fails on `d755067`, `e67885c`, `08a21b5` and `2e0c4fb` (step "Tests (API on in-process PGlite, mobile on jest-expo)"), so the cause is older than NANO-16. The annotations on `2e0c4fb` point at API tests (`staff.test.ts`, `ops.test.ts`, `content.test.ts`, `app.test.ts`); on `d755067` the log only says "exit code 1". **Read the CI log, find every failing test there, and fix them all**; the list below is only what we saw locally.
- What we saw locally, in a clean Node 22 container: mobile 508/517. Four failures in `apps/mobile/src/navigation/prepay.test.tsx` (around lines 435 and 527) are deterministic: they expect "2:14 pm" / "2:20 pm" for `2026-12-10T22:14Z`, but with current tzdata (2026e) Vancouver is UTC-7 in December, so the app correctly shows 3:14 pm. Your own `release:audit` check ("No winter Vancouver wall times in tests") exists for this; these strings slipped through. The comment in `scripts/load-mock-data.mjs` (~line 184, "PST, UTC-8") rests on the same old rule.
- Fix: make these expectations independent of the winter offset (build the expected text with the app's own formatter, or use fixture times whose wall time doesn't depend on it), fix the comment, and extend the audit check to catch this pattern.
- The other 5 failures (`booking.test.tsx`) were timeouts on our low-memory PC and pass alone; check them on CI.
- Done = a green GitHub Actions run on the pushed commit (link it in the report).

## Phase 2: bugs (code)

| # | Sev. | Screen | Problem | Expected | Where |
|---|---|---|---|---|---|
| F2 | Medium | PAY-02 | A deposit order is labelled "GIFT CARD" (`shots/F2-PAY-02.png`) | The deposit label PAY-01 uses ("Deposit"), amount and service line | `apps/mobile/src/app/pay/card.tsx:107` (`order.kind === 'package' ? … : t('gc.title')`) |
| F3 | Medium | WAL-12 | An applied deposit is offered as a balance to report, "12D HIFU · Shows $0.00" (`F3-WAL-12.png`) | Only instruments with a live balance: credit, packages, gift cards, **unused** deposits. No applied or refunded deposits | `apps/mobile/src/app/wallet/help.tsx:37-38` |
| F4 | Low-Med | WAL-06 → WAL-14 | "Deposit applied" has no chevron, so WAL-14 `applied`/`refunded` is reachable only from a notification (`F4-WAL-06.png`) | Row opens WAL-14 with that deposit (board WAL-06 draws the chevron). Give the history item the instrument id | `app/wallet/history.tsx:81`, `apps/api/src/wallet/routes.ts` (applied row has `orderId: null`) |
| F5 | Low | PAY-09 | Back from the receipt lands on "How booking works" (`F5-PAY-09.png`) | Back returns to the screen that opened the receipt (PAY-05, or WAL-14) | `app/pay/status.tsx:139,171` (`dismissAll` + `replace`) → push the receipt |
| F6 | Low | PAY-09 | "Unused" badge is info (blue) | `primary` tone, as WAL-14 and the board; Refunded stays neutral | `app/pay/receipt/[id].tsx:135` |
| F7 | Low | TRT-05, laser list | "$50 / per area" (`F7-TRT-05.png`) | "From $50 per area", the R5-X-1 format (`priceLabel`); BKG-01 in v1.3.1 now draws the same | `components/Status.tsx:155` adds " / " before a unit that already says "per area"; reuse `priceLabel` |
| F8 | Low | STF-25, STF-32, STF-44, STF-46 (all StaffScreen footers) | Footer buttons hug their label; two buttons sit side by side (`F8-STF-44.png`, `F8-STF-25.png`) | Full width; two buttons stacked, primary on top (boards) | `staff/StaffScreen.tsx:172` footer is a row, and `Button fullWidth` is only `alignSelf: stretch` (`components/Button.tsx:176`). Use the existing `footerRow` (`flexBasis: '100%'`) and a column for pairs |
| F9 | Low | STF-46 | Money fields show "50" and "200" (`F9-STF-46.png`) | "$50.00" and "$200.00" as on the board, same money input as STF-32 | `app/staff/settings/prepay.tsx` |
| F10 | Low | BKG, PAY, WAL pushed screens | Android shows the native arrow in primary on BKG-08, BKG-12, PAY-10, WAL-06, WAL-14, and the drawn caret in ink on BKG-01, PAY-01, PAY-09, PAY-11 (`F10-PAY-10.png`) | One back control everywhere: caret-left 24 in `ink`, both platforms (R4-PAY-13, D-QA-58). Our TopBar README said "Android shows an arrow"; it's corrected in this pack | `navigation/headerOptions.ts` (`headerTintColor: primary`) vs `navigation/HeaderBack.tsx` |
| F11 | Low | BKG-01 `prepay=credit` | Credit line is muted, amount not bold (`F11-BKG-01-credit.png`) | Board: ink text, amount in `body-strong`, wallet icon as drawn | `payments/prepay.tsx:134-143` (`PrepayNote`) |

## Phase 3: new board states (design v1.3.1)

| # | Board / state | What to build |
|---|---|---|
| F12 | BKG-12 `prepay=credit` | After "Use credit and continue", BKG-12 says the deposit was paid from credit (today it asks for a deposit, `F12-BKG-12-credit.png`). Next → BKG-08. |
| F13 | BKG-01 `prepay=pending`, `gate=continue|wait` | Customer with an unconfirmed e-Transfer: the note and button follow the gate (today "Continue in Fresha" → BKG-12 "pay a deposit" → locked PAY-11, `F13-BKG-01-pending.png`). |
| F14 | BKG-08 `pay=pending` | Copy for an unconfirmed e-Transfer: no "you've already paid". |
| F15 | Copy | "[payment provider]" → "Stripe" wherever it shows (PAY-01, PAY-02 notes). |
| F16 | BKG-12, PAY-01 | The methods named in BKG-12 step 1 and shown on PAY-01 follow the methods actually enabled (global switch ∧ `prepay.methods` ∧ provider). Today BKG-12 names Apple Pay and Google Pay while they are off. |
| F17 | Already built, now drawn | PAY-11 `staffnotreceived`, WAL-14 `credit`, WAL-06 "Used for a booking deposit", STF-01 `queue=new|done` and Owner Redeem/Value lookup, STF-27 `deposit=unused|refund` (refund dialog), STF-32 without the Preview eye and with "Late cancel or no-show", STF-44 `amount` and `notreceivedconfirm` dialogs and the inline `mismatch`, STF-46 `globaloff=wallets`, BKG-09 back on `notyet`, Sample badges hugging their text. Check each against the board; fix only differences, and **remove the matching rows from `docs/deviations.md`**. |

## Phase 4: smaller fixes
- S1 · AUT-01: Persian/Arabic digits typed in the phone field are rejected. Normalise them to ASCII digits before validation (`shots/S1-AUT-phone.png`).
- S2 · PAY-10: during the test the "Copied" toast seemed to cover "I've sent it", but it faded before the screenshot, so this is unconfirmed. Check where the toast sits; it must not cover the bottom bar.
- S3 · SUP "Ask us" on Android: the keyboard covers part of the field and the send button. Keyboard-avoid as the other forms do.
- S4 · STF-27 refund: no success feedback after refunding a deposit. Show the standard success toast ("Deposit refunded").
- S5 · PAY-09 applied receipt shows "R-10482"; manifest and notification copy use "#R-10482". Use "#R-10482" in both.

## Please check and answer in the report
- Q1 · STF-46: the "Sample values until the clinic confirms" / "Sample: clinic to confirm" badges exist in `settings/prepay.tsx` but didn't show in our run, while STF-32 showed its badge. Is that because Rules were saved earlier in the session (`settings.sample` false)? If so it's correct; say so.
- Q2 · STF-43 Confirmed and Not received tabs: `docs/deviations.md` says the board draws the pending view only, but `renders/STF-43.png` draws all three. Check those tabs against the render.

## Not in this pass (waits for the clinic's Form 1B)
PAY-10 Autodeposit-off state, a Klarna/Affirm surcharge line, late-cancel / no-show copy, and the Klarna/Affirm minimum (`financingMinCAD` stays 500).
