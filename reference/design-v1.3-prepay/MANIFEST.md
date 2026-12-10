# Pay before booking: board manifest (design v1.3)

Single source of truth for the designers (2 agents) and QA. Copy, fixtures and states here are binding; if a board needs a word not listed, keep it short and consistent with this file.

## The flow in one line
Book (BKG-01) → "How booking works" (BKG-12, unless dismissed) → pay the deposit in the app (PAY-01 → card / Apple Pay / Google Pay / Klarna / Affirm → PAY-05, or e-Transfer → PAY-10 → PAY-11) → only then "Book in Fresha" (BKG-08) → back (BKG-09). The deposit sits in the customer's Wallet as an **unused deposit** until the front desk applies it at the visit (STF-27 → STF-25).

Fresha has no API: the app can't see the Fresha booking or attach money to it. Never draw copy that implies the app knows the Fresha time ("Your visit on Thu…" is wrong after paying). Say "pick your time in Fresha".

## Assumed client answers (drawn as defaults; the alternatives are Tweaks)
| Q | Default drawn | Tweak that shows the alternative |
|---|---|---|
| Q1 amount | Fixed **$50.00 deposit** per booking | none (copy says "deposit") |
| Q2 methods | Card, Apple Pay, Google Pay, Klarna, Affirm, Interac e-Transfer | PAY-01 `wallets` on/off (exists) |
| Q2c Autodeposit | On (no security question) | PAY-10 `autodeposit` on/off |
| Q3 BNPL on small amounts | Klarna/Affirm only for payments **over $200**; on a $50 deposit they show as a disabled note | PAY-01 `bnpl` hidden/shown |
| Q5 paid, not booked | Stays as Wallet deposit; reminder after 2 days (NTF-15) | none |
| Q6 at the visit | Front desk applies it in the app (STF-27 → STF-25) | none |
| Q7 e-Transfer gate | **Wait** for clinic confirmation before Fresha | PAY-11 and BKG-08 `gate` wait/continue |
| Q10 existing credit | Clinic credit ≥ deposit can pay it | BKG-01 `prepay` deposit/credit/off |

## Shared fixtures (use exactly)
- Customer: **Maria Chen**, (604) 555-0123. Clinic credit available: **$40.00** (less than the deposit, so it can't cover it alone; in BKG-01 `prepay=credit` use a credit of **$95.00** instead to show "covered by your credit").
- Treatment: **12D HIFU · lower face**, price **From $250** (as on the live BKG-01 board). Due at visit line: "The rest is paid at your visit".
- Deposit: **$50.00**. Word: "deposit". Button on BKG-08 `notpaid` and HOM/WAL entry points: **"Pay $50 deposit"**; on BKG-01 the button is "Continue" (the deposit line sits above it).
- Card: **Visa •••• 4242**. Paid **Thu 10 Dec, 2:14 pm**. Receipt **#R-10482**.
- e-Transfer: send to **payments@nanobeauty.ca** with a `Badge tone="sample"` "Sample: clinic to confirm". Reference code **NB-7K4Q** (customer puts it in the e-Transfer message). Sent **Thu 10 Dec, 2:20 pm**. Confirmation promise: "usually within 2 business hours". Cancelled if not received after **3 days**.
- BNPL minimum: **$200**. Note text: "Klarna and Affirm are available for payments over $200".
- Staff: **Farah** (Front desk), **Olivia** (Owner). e-Transfer queue rows: Maria Chen $50.00 NB-7K4Q 25 min ago; Leila Karimi $50.00 NB-3P9X 3 h ago; Emma Wilson $50.00 NB-9D2L 27 h ago (Badge tone warning "Over 1 day").
- Status words (use these exact labels): **Unused**, **Applied**, **Refunded**, **Waiting for the clinic**, **Not received**.
- Policy line (sample, Badge sample): "Free to cancel up to 24 h before. Later cancellations keep the deposit."

## Board list
IDs keep the old ID when the board is changed. New IDs continue each series. Every board keeps `theme` (light/dark) and `platform` (ios/android) tweaks, 390×844 (NTF: 820×560 like NTF-05).

### Agent A: customer booking and payment (12)
| ID | New/changed | States (tweak `state` unless named) | What changes / content | Links |
|---|---|---|---|---|
| BKG-01 | changed | keep `state` one/several, `mode`; add `prepay` deposit/credit/off | Bottom bar: summary line "Pay a $50 deposit now, then pick your time in Fresha." Button "Continue" (deposit). credit: "Your $95 credit covers the deposit" + button "Use credit and continue". off: today's board unchanged. several: note "One $50 deposit covers this visit." | BKG-12 (all hand-off paths, as today) |
| BKG-12 | changed | first/dontshow; add `prepay` deposit/off | "How booking works" gets 3 steps: 1 Pay a $50 deposit in the app · 2 Pick your time in Fresha · 3 We take it off your bill at the visit. Keep the don't-show-again control. off: today's copy. | PAY-01 (deposit), BKG-08 (off / credit used) |
| PAY-01 | changed | keep `ctx` (deposit/package/none), `wallets`; add `bnpl` hidden/shown | ctx=deposit header: overline "Deposit", $50.00, caption "12D HIFU · lower face · you pick the time in Fresha next". Methods: Apple/Google Pay (wallets on), Card, **Interac e-Transfer** (subtitle "Confirmed by the clinic, usually within 2 business hours"), Klarna, Affirm. bnpl=hidden: Klarna/Affirm rows disabled with the $200 note; shown: enabled. Policy line + sample badge above the button. | PAY-02, PAY-03, PAY-10 |
| PAY-05 | changed | add `ctx` deposit/other | deposit: title "Deposit paid", "$50.00 · Visa •••• 4242", body "Next, pick your time in Fresha. Your deposit is saved in Wallet and taken off your bill at the visit." Primary "Book in Fresha" → BKG-08; tertiary "Book later" → HOM-02; link "View receipt" → PAY-09. other: today's board. | BKG-08, HOM-02, PAY-09 |
| PAY-06 | changed | add `ctx` deposit/other | deposit: add line "You haven't been charged. Pay the deposit to book in Fresha." | PAY-01 |
| PAY-07 | changed | add `ctx` deposit/other | deposit: "Payment cancelled. Nothing was charged. You can pay the deposit any time from Home." | PAY-01, HOM-02 |
| PAY-09 | changed | add `ctx` deposit/other, `status` unused/applied/refunded (deposit only); other = today's receipt | Line "Booking deposit · 12D HIFU · lower face" $50.00, method, date, #R-10482, status badge (Unused / Applied Fri 18 Dec / Refunded). Unused: note "Taken off your bill at your visit." | SUP-03 |
| PAY-10 | **new** "Pay by e-Transfer" | `autodeposit` on/off | Amount $50.00; "Send to" payments@nanobeauty.ca with copy IconButton; "Message" NB-7K4Q with copy IconButton + "Put this code in the message so we can match your payment"; off: adds Security question "Nano Beauty deposit" / answer "nano7k4q". 3 short steps (open your bank app → send $50.00 to this email → add the code). Primary "I've sent it" → PAY-11; tertiary "Choose another way to pay" → PAY-01. | PAY-11, PAY-01 |
| PAY-11 | **new** "e-Transfer status" | `state` pending/received/notreceived; `gate` wait/continue | pending+wait: AsyncStatus "Waiting for the clinic", "usually within 2 business hours", "We'll notify you when it's confirmed"; Book in Fresha disabled with lock + "Booking opens when your deposit is confirmed". pending+continue: "You can book now. If the e-Transfer doesn't arrive, the clinic will contact you." Primary "Book in Fresha". received: like PAY-05 deposit ("Deposit confirmed"). notreceived: "We didn't receive your e-Transfer" after 3 days, "Check your bank app, or pay another way"; primary "Pay another way" → PAY-01; tertiary "Contact the clinic" → SUP-03. | BKG-08, PAY-01 |
| BKG-08 | changed | keep `mode`; add `pay` paid/pending/notpaid | paid: success Banner "Deposit paid · $50.00" + row "Your deposit is saved in Wallet" ; if Fresha asks for a deposit or card, row "Skip it. You've already paid in the app" (Badge sample "Depends on Fresha settings"). pending: info Banner "e-Transfer waiting for the clinic" (only reachable when gate=continue). notpaid: Banner warning "Pay the deposit first", primary "Pay $50 deposit" → PAY-01 instead of Continue to Fresha. | BKG-09, PAY-01 |
| BKG-09 | changed | keep states | notyet: add "Your $50 deposit stays in Wallet. Book whenever you're ready." + "Open Fresha again". confirmed: "Your deposit will be taken off your bill at the visit." | HOM-02 |
| HOM-02 | changed | keep tweaks; add `prepay` none/unbooked/pending | unbooked: card above the next-visit area: "You've paid a $50 deposit" / "Pick your time in Fresha" button "Book in Fresha". pending: "e-Transfer waiting for the clinic · NB-7K4Q" → PAY-11. In unbooked/pending the board draws a customer with no other visit (no pass); another existing visit would still show below. none: today's board. | BKG-08, PAY-11 |

### Agent B: wallet, staff, notifications (15)
| ID | New/changed | States | Content | Links |
|---|---|---|---|---|
| WAL-01 | changed | keep tweaks; add `deposit` none/unused/pending | Wallet gets a "Booking deposit" row: unused "$50.00 · Unused" → WAL-14; pending "$50.00 · Waiting for the clinic". | WAL-14 |
| WAL-06 | changed | — | History adds rows: "Deposit · 12D HIFU" −$50.00 Visa •••• 4242 (Thu 10 Dec); "Deposit applied at visit" (Fri 18 Dec); "e-Transfer · NB-7K4Q · Waiting for the clinic". | PAY-09 |
| WAL-14 | **new** "Booking deposit" | `status` unused/pending/applied/refunded | Big amount $50.00, status badge, rows: Treatment, Paid with, Paid on, Reference (#R-10482 or NB-7K4Q), "How it's used: the front desk takes it off your bill at the visit". unused: primary "Book in Fresha", tertiary "Ask for a refund" → SUP-03. pending: "Waiting for the clinic" + "View e-Transfer details" → PAY-10. applied: "Applied Fri 18 Dec by the front desk". refunded: "Refunded to Visa •••• 4242 · 3 to 5 business days". | BKG-08, SUP-03, PAY-09 |
| STF-01 | changed | keep `role` | Front desk and Owner: a QueueItem/StatTile "e-Transfers to confirm · 3" (Emma's is over a day). Editor: unchanged. | STF-43 |
| STF-43 | **new** "e-Transfers" | `view` pending/confirmed/notreceived/empty; `role` Front desk/Owner | SegmentedControl Pending (3) / Confirmed / Not received. Pending rows from fixtures, oldest flagged. Info line: "Check the clinic's bank for each e-Transfer, then confirm it here." empty: EmptyState "No e-Transfers to confirm". | STF-44 |
| STF-44 | **new** "e-Transfer: Maria Chen" | `state` pending/confirmed/notreceived/mismatch; `role` | Rows: Customer (Maria Chen, (604) 555-0123 shown in full, D-QA-39), Amount $50.00, Message code NB-7K4Q, Sent Thu 10 Dec 2:20 pm, For "12D HIFU deposit". Instruction card "Look for an e-Transfer of $50.00 with the message NB-7K4Q". Actions: primary "Mark as received", secondary "Not received". confirmed: success "Confirmed by Farah · 2:41 pm · Maria was notified". notreceived: "Marked not received · Maria was asked to pay another way". mismatch: TextField "Amount received" $40.00 + warning "Less than the $50.00 deposit. The deposit stays unpaid until the rest arrives." | STF-43 |
| STF-27 | changed | keep `state`, `role` | New section "Deposits": row "$50.00 · 12D HIFU · Unused · paid Thu 10 Dec" with button "Apply to today's visit" → STF-25; a pending e-Transfer row if any. | STF-25, STF-44 |
| STF-25 | changed | keep `state`, `role`; add `kind` credit/deposit | kind=deposit: found: "Apply Maria's $50.00 deposit to today's visit?", note "Charge the rest in Fresha as usual." primary "Apply deposit". done: "Deposit applied · $50.00 · Maria was notified" + "Undo" (tertiary, 10 min). notenough not used for deposit (show found). | STF-27 |
| STF-32 | changed | keep tweaks | New row group "Pay before booking" → STF-46 with subtitle "On · $50 deposit · 5 methods". | STF-46 |
| STF-46 | **new** "Pay before booking" | `state` ready/changed/off; `role` Owner | Switch "Ask for a deposit before Fresha" (on). Deposit amount $50.00 (TextField). Methods: Switch rows Card, Apple Pay and Google Pay, Klarna, Affirm, Interac e-Transfer. "Klarna and Affirm from" $200.00. e-Transfer email payments@nanobeauty.ca. "Before Fresha, e-Transfers need": SegmentedControl "Clinic confirmation" / "Nothing". "Unbooked reminder" 2 days ("Days after the deposit is paid"). "e-Transfer expiry" 3 days ("Days before an unconfirmed one is cancelled"). Badge sample on the clinic-unconfirmed values. changed: Save bar like STF-32 changed. off: everything below the master switch disabled + note "Customers go straight to Fresha". | STF-32 |
| NTF-05 | changed | add `ctx` deposit/other | deposit: push "Deposit paid: $50 for 12D HIFU. Next, pick your time in Fresha." + email version like today's board. | — |
| NTF-13 | **new** "e-Transfer confirmed" | — | "We've received your $50 e-Transfer (NB-7K4Q). You can book your time in Fresha now." | — |
| NTF-14 | **new** "e-Transfer not received" | — | "We haven't received your e-Transfer for NB-7K4Q. Check your bank app, or pay another way in the app." | — |
| NTF-15 | **new** "Deposit paid, not booked" | — | 2-day reminder: "Your $50 deposit is waiting. Pick your time in Fresha whenever you're ready." | — |
| NTF-16 | **new** "Staff: e-Transfer to confirm" | — | Staff push (like NTF-11): "New e-Transfer to confirm: Maria Chen · $50.00 · NB-7K4Q". | — |

## Leader decisions after the first pass (10 Dec)
- BKG-08 gets a 4th `pay` option, `off` (prepay switched off): today's hand-off copy, no deposit banner.
- PAY-01 draws Interac e-Transfer as a `ListRow` (icon paper-plane-tilt, chevron) because `PaymentMethodRow` has no e-Transfer kind. Build it as a method row in the same list.
- STF-32 loses its old "Deposit" section (replaced by the "Pay before booking" row → STF-46). Its section is titled "Payment methods" (every payment: packages, gift cards and deposits). STF-46's switches "Deposits can be paid with" narrow that list for deposits only.
- No `platform` tweak where the baseline had none; NTF boards keep the baseline's mock-up hex colours (device chrome, not app UI).

## Leader decisions after screenshot QA (10 Dec, second pass)
- **Route stays today's order:** BKG-01 → BKG-12 (unless "don't show again") → PAY-01 (deposit needed) or BKG-08 (credit covered it / already paid / prepay off). BKG-01's button is "Continue" with the deposit line above it; BKG-12 has a `prepay` deposit/off tweak (off = today's copy → BKG-08).
- **Several treatments:** one deposit covers the visit; BKG-01 `state=several` shows "One $50 deposit covers this visit." and the multi-treatment path ends at the same BKG-12 → PAY-01 step.
- **HOM-02:** `prepay` unbooked/pending draws a customer with no other upcoming visit, so no "Booked in Fresha" pass; if they do have another visit, its pass still shows below the deposit card; the offline banner moved under the greeting; the deposit card never shrinks.
- **PAY-09:** new `ctx` deposit/other; `other` is today's receipt, unchanged.
- **Part 1 owner decisions (D-QA-40) applied to the boards:** PAY-06/PAY-07 `ctx=other` no longer say "your time is still held" and PAY-07 loses the "If time runs out" banner (no slot is held in hand-off mode); STF-25 session done says "They’ll see it in Wallet." instead of "Receipt sent by text."
- **STF-32:** the global switches (Apple Pay, Google Pay, Klarna, Affirm) are drawn **on**, because a deposit method needs its global switch on too (STF-46 draws them on). `changed` now shows Apple Pay being turned off.
- **WAL-14:** pending badge reads "Waiting" (the full sentence is in the banner). **STF-25:** applying a deposit has its own reference (RED-2042), not the payment's #R-10482.
- **Dates:** 10 Dec 2026 is a Thursday and 18 Dec a Friday; all boards and docs use "Thu 10 Dec" / "Fri 18 Dec".
- **Settings:** `prepay.methods` holds the deposit-only switches; the old `settings.deposit` is migrated into `prepay.amountCAD` and `overCAD` dropped; `prepay.enabled` defaults to off and can't be turned on with the dev provider in production (see BUILD-BRIEF Phase 1).

## Out of scope
VIS boards, tablet layouts, in-app booking mode (`mode=inapp` keeps today's look), refund-by-staff screens beyond what WAL-14 shows (refunds use the existing STF/PAY refund paths), Fresha's own screens.
