# NANO-16: Pay before booking (build brief for Claude Code)

**Date:** 10 Dec 2026 · **From:** Dragon (design) · **Boards:** design v1.3 (`reference/design-v1.3-prepay/`) · **Decisions:** `DECISIONS.md` in this folder (D-QA-43 to D-QA-52)

This brief may contain fix steps. Follow the repo `CLAUDE.md` rules: native screens (never a WebView of the boards), no fake success states, no live credentials, tests after every phase.

## 0. Before you start
1. `git log --oneline -3`. This pack assumes NANO-15 (QA round 5, part 1: `prompts/15-qa-round-5-part-1.md`) is already applied. If the last NANO commit is NANO-14, **stop and apply prompt 15 first**: both touch BKG-08, PAY-01, STF-27 and STF-32.
2. Read, in this order: `DECISIONS.md`, `REQUIREMENTS.md`, `reference/design-v1.3-prepay/MANIFEST.md`, then the boards for the phase you're on. The board wins over prose (D-QA-32) except where `DECISIONS.md` says otherwise.
3. The clinic hasn't answered `CLIENT-DECISIONS.md` yet. Every answer that can change is a **setting** (D-QA-45). Build the defaults; don't hard-code any of them.

## 1. What exists today (verified in commit 2e0c4fb)
- `apps/api/src/integrations.ts`: `PaymentProvider` interface with `PaymentContext = 'deposit' | 'package' | 'gift'`, methods `card | apple_pay | google_pay | klarna | affirm`, webhook parsing, refunds. Only the in-memory **dev provider** (`dev_pay_…`, `pay.example.invalid` redirect) implements it.
- DB (`migrations/0007_wallet.sql`): `orders.kind IN ('package','gift')`, `payment_attempts.method` (5 methods), `wallet_instruments.kind IN ('credit','package','gift_card','membership')`, append-only `ledger_entries`.
- Settings contract (`packages/contracts/src/settings.ts`): `deposit: {amountCAD, overCAD} | null`, payment-method switches `card…affirm`.
- Booking hand-off: `apps/mobile/src/app/book/fresha.tsx` (BKG-08) and `fresha-return.tsx` (BKG-09); `booking_handoffs` table. No payment step.
- Pay screens: `apps/mobile/src/app/pay/{method,card,provider,status,receipt}`.

## 2. Phases
Run the package tests and typecheck after **every** phase (D-QA-42), plus the Node 22 Docker API run at the end. Commit per phase is fine; one final commit message `feat(NANO-16): pay before booking`.

### Phase 1: data, settings, contracts
- Migration `0018_prepay.sql` (forward-only, idempotent guards like 0013–0017):
  - `orders.kind` adds `'deposit'`; `orders` gets `service_id text NULL REFERENCES services(id)`, `service_label text NULL`.
  - `payment_attempts.method` adds `'etransfer'`; add `amount_received_cents integer NULL`, `confirmed_by uuid NULL REFERENCES customers(id)`, `confirmed_at timestamptz NULL`, `customer_sent_at timestamptz NULL`.
  - `wallet_instruments.kind` adds `'deposit'` (one instrument per paid deposit order, `order_id` set).
  - Unique index on the e-Transfer reference code (stored in `payment_attempts.provider_ref`, format `NB-` + 4 chars from `23456789ABCDEFGHJKMNPQRSTUVWXYZ`, no 0/O/1/I/L).
- Settings (`settings.ts` + `app_settings` default row + STF-46 form): add `prepay`:
  ```ts
  prepay: {
    enabled: boolean;                 // default FALSE; STF-46 master switch (see "Safety" below)
    amountCAD: number;                // default 50; migrated from deposit.amountCAD if set
    methods: { card: boolean; wallets: boolean; klarna: boolean; affirm: boolean }; // deposit-only switches (STF-46), all default true
    etransfer: { enabled: boolean; email: string | null; gate: 'confirm' | 'none'; expireDays: number }; // defaults true, null, 'confirm', 3
    financingMinCAD: number;          // default 200 (Klarna/Affirm shown only at or above this)
    remindUnbookedDays: number;       // default 2
  }
  ```
  - **Which methods a deposit offers** = global method switch (STF-32 "Payment methods", which applies to every payment) **AND** the deposit switch in `prepay.methods` (`wallets` = Apple Pay + Google Pay; Klarna and Affirm each have their own switch, as on STF-46) **AND** provider capability. A method off globally can't be on for deposits (STF-46 shows it disabled). e-Transfer is deposit-only and has its own `prepay.etransfer.enabled`. e-Transfer can't be enabled while `email` is null (validation error on save, STF-46).
  - **The old `settings.deposit` (`{amountCAD, overCAD}`)** is replaced: migrate `amountCAD` into `prepay.amountCAD` once, then stop reading `deposit`. `overCAD` is dropped (the same deposit for every booking, D-QA-45). STF-32 no longer has the Deposit section; remove that part of the staff rules screen (`rules.tsx` or wherever STF-32 lives) and keep the contract field as deprecated/optional for one release so old clients don't break.
  - **Safety (one rule):** `prepay.enabled` defaults to **false**. Saving `enabled=true` needs at least one **real** way to pay: a real provider (Stripe keys present) **or** e-Transfer enabled with an email. Methods served by the dev provider (card, wallets, Klarna, Affirm without Stripe keys) are **never offered outside dev/test** (`APP_ENV` not `dev`/`test`): their rows are hidden, not faked. So in production with no Stripe keys, prepay can run e-Transfer-only; with neither, the save is refused with 422 `NO_PAYMENT_METHOD`, and STF-46 shows it in its existing save-failed pattern (as STF-32 `savefailed`): Banner danger "Can't turn this on yet" / "Add the e-Transfer email or connect Stripe first." `mock:load` turns prepay on for local testing only.
- Contracts: `wallet.ts` gets the deposit instrument shape `{id, amountCAD, status: 'unused'|'applied'|'refunded', serviceLabel, paidAt, method, reference, appliedAt?, refundedAt?}`, and `etransfer` attempt shape `{reference, amountCAD, email, status: 'awaiting'|'sent'|'received'|'not_received'|'expired', sentAt?, confirmedAt?}`.
- Tests: migration applies on a fresh DB and on a DB at 0017; settings defaults; validation (e-Transfer without email, amount ≤ 0, financing min < 0).

### Phase 2: deposit order and the booking gate (API)
- `POST /v1/prepay/orders` `{serviceId, idempotencyKey}` → creates/returns a pending `deposit` order for `prepay.amountCAD`. Idempotent per customer + key. Refuses (409 `PREPAY_OFF`) when `prepay.enabled` is false.
- Paying it reuses the existing attempt flow (`createIntent` with `context: 'deposit'`). On `succeeded` (webhook or status poll, as today): order `paid`, create the `deposit` instrument + ledger `purchase` entry (+amount), send NTF-05 deposit variant.
- `POST /v1/prepay/use-credit` `{serviceId, idempotencyKey}`: if the customer's clinic credit ≥ deposit, in one transaction: ledger `redeem` on the credit (−amount), create the deposit instrument with a `purchase` entry labelled "Deposit from clinic credit" (no payment attempt). Else 409 `NOT_ENOUGH_CREDIT`. (BKG-01 `prepay=credit`.)
- `GET /v1/prepay/status` → `{required: boolean, state: 'not_required'|'needs_payment'|'paid'|'etransfer_pending'|'etransfer_not_received', deposit?: DepositInstrument, etransfer?: EtransferAttempt, amountCAD}`. `paid` = the customer has an **unused** deposit instrument.
- **Gate (D-QA-44):** the existing hand-off endpoint (the one behind `handoffResponseSchema`, used by BKG-08) returns the Fresha URL only when `required` is false, or state is `paid`, or state is `etransfer_pending` **and** `prepay.etransfer.gate === 'none'`. Otherwise 409 `PREPAY_REQUIRED` with the status payload. `bookingMode = inapp` is unaffected.
- Document in `IMPLEMENTATION_DECISIONS.md`: the gate is a UX gate only; the Fresha link is public and the app can't verify or block a Fresha booking (D-QA-43).
- Tests: idempotency, gate matrix (enabled/disabled × states × gate setting), credit cover exact/insufficient, double-submit, webhook replay doesn't create a second instrument.

### Phase 3: Interac e-Transfer (API)
- Not a Stripe method (D-QA-47). Implement as a manual method inside the wallet module, not as a fake `PaymentProvider`.
- `POST /v1/prepay/orders/:id/etransfer` → creates an attempt `method='etransfer'`, status `requires_action`, reference code, returns `{reference, amountCAD, email, autodeposit: true}` (PAY-10). Refused when `etransfer.enabled` is false or email null.
- `POST /v1/prepay/etransfer/:reference/sent` (customer "I've sent it") → status `processing`, `customer_sent_at`. Creates a staff notification (NTF-16) to Front desk + Owner.
- Staff (`front_desk`, `owner`; new permission `prepay.etransfer.confirm`):
  - `GET /v1/staff/etransfers?view=pending|confirmed|notreceived` (STF-43), oldest first; `overdue: sentAt > 24 h ago`.
  - `POST /v1/staff/etransfers/:reference/confirm` `{amountReceivedCAD}`: equal or more → `succeeded`, order paid, deposit instrument created (as Phase 2), NTF-13 to the customer. Less → keep `processing`, store `amount_received_cents`, return `mismatch` (STF-44 mismatch state); the deposit stays unpaid (D-QA-48).
  - `POST /v1/staff/etransfers/:reference/not-received` → `declined`, NTF-14.
  - Every staff action writes an `audit_entries` row (actor, reference, amount). Customer phone is shown in full to staff (D-QA-39); logs keep masking.
- Job: e-Transfers in `requires_action`/`processing` older than `expireDays` → `cancelled` + NTF-14. Reuse the existing scheduler/reconcile pattern (`reconcile.ts`); never run it on API start in tests.
- Tests: reference uniqueness and alphabet, permission checks (Editor 403), confirm idempotent, mismatch path, expiry job boundary, audit rows.

### Phase 4: customer screens (Agent A boards)
Build exactly the boards and states in `MANIFEST.md` §Agent A. Key behaviour:
- **Route (unchanged order):** BKG-01 → BKG-12 (skipped when "don't show again" is set, as today) → next step. Next step = PAY-01 when a deposit is needed, BKG-08 when credit covered it, the deposit is already paid, or `prepay.enabled=false`. With prepay off everything (copy, route, Fresha link) is exactly today's.
- **BKG-01**: when `prepay.required`, the bottom bar shows the deposit line ("Pay a $50 deposit now, then pick your time in Fresha", amount from settings) above "Continue". Credit ≥ deposit → "Use credit and continue" calls `use-credit`. `state=several`: one deposit covers the whole visit (the note "One $50 deposit covers this visit."); the multi-treatment path (BKG-10 and the screens after it) must reach the same deposit step (BKG-12 → PAY-01) before any Fresha link; if a screen on that path links to BKG-08 directly, the 409 `PREPAY_REQUIRED` gate and BKG-08 `notpaid` catch it.
- **Credit path:** when "Use credit and continue" has covered the deposit, BKG-12 (if shown) continues to BKG-08, not PAY-01; its step 1 still reads correctly ("saved in your Wallet").
- **STF-03** (service editor): its read-only "Deposit rule" summary now reads from `prepay` and links to STF-46 "Pay before booking" (the deposit is no longer set in STF-32 Rules; D-QA-40 row 36 otherwise unchanged).
- **BKG-12**: `prepay=deposit` shows the 3-step deposit explainer and continues to PAY-01; `prepay=off` is today's copy and continues to BKG-08. The existing "don't show again" preference keeps working.
- **PAY-01** `ctx=deposit`: method list = provider capabilities ∧ staff switches ∧ e-Transfer setting. Klarna/Affirm rows disabled with the note when amount < `financingMinCAD` (and when the provider's own `financingOffered` says no). Policy line from the clinic's cancellation policy content (sample badge until confirmed).
- **PAY-09** `ctx=deposit` is the deposit receipt (status row Unused/Applied/Refunded); `ctx=other` is today's receipt for packages, gift cards and old payments, unchanged.
- **PAY-05 / PAY-06 / PAY-07** `ctx=deposit` copy and CTAs per the manifest. "Book in Fresha" goes to BKG-08, which must now pass the gate.
- **PAY-10** (`/pay/etransfer`): copy buttons use the platform clipboard with an accessible "Copied" toast; amount, email and code come from the API, never hard-coded.
- **PAY-11** (`/pay/etransfer/status`): polls `GET /v1/prepay/status` (existing pending-payment pattern in `payments/pendingPayment.ts`), push NTF-13/14 refreshes it. `gate` behaviour per setting.
- **BKG-08**: renders `pay` states from `prepay/status`; on 409 `PREPAY_REQUIRED` shows `notpaid` and routes to PAY-01; never opens Fresha in that state.
- **BKG-09**: copy per manifest; no claim that a booking exists unless today's checks say so.
- **HOM-02**: prepay card for `paid` (unbooked) and `etransfer_pending`, above everything else. The board draws a customer with no other upcoming visit; if they have one, its pass still shows below the deposit card. The offline banner sits under the greeting. "Unbooked" = unused deposit and the customer hasn't confirmed a booking on BKG-09 since paying.
- Both themes and both platforms. Dark-mode switch contrast (R5-DARK-1) applies to any new switch.

### Phase 5: wallet and staff screens (Agent B boards)
- **WAL-01, WAL-06, WAL-14** (`/wallet/deposits/[id]`): status from ledger (purchase only → Unused; redeem → Applied; refund → Refunded). "Ask for a refund" opens the existing support flow (SUP-03) with the deposit prefilled; customers don't self-refund.
- **STF-01**: "e-Transfers to confirm" tile with the pending count, for Front desk and Owner only.
- **STF-43 / STF-44** (`/staff/etransfers`, `/staff/etransfers/[reference]`): per manifest, including mismatch.
- **STF-27**: "Deposits" section listing unused deposits and pending e-Transfers.
- **STF-25** `kind=deposit`: "Apply deposit" posts `POST /v1/staff/deposits/:id/apply` → ledger `redeem` (−amount), NTF to customer optional (reuse NTF-09 style copy "Deposit applied"). "Undo" within 10 minutes → ledger `reverse` entry; after 10 minutes the button is gone. Permission `prepay.deposit.apply` (Front desk, Owner).
- **STF-32 / STF-46** (`/staff/settings/prepay`): form over the Phase 1 settings, with the same save/conflict/offline patterns as STF-32. Owner only.
- Refunds of deposits use the existing refund path (Owner only, D-QA-49): card/Klarna/Affirm through the provider; e-Transfer refunds are recorded only ("Refunded by e-Transfer, done by hand") with a required note.

### Phase 6: notifications and jobs
- Templates: NTF-05 `ctx=deposit`, NTF-13, NTF-14, NTF-15, NTF-16 (boards in the pack). Respect the customer's notification preferences (ACC-03) like the existing templates.
- Job: deposit unused and unbooked for `remindUnbookedDays` → NTF-15 once per deposit.
- Tests: each template renders with fixtures; reminder sent once; preference off → not sent.

### Phase 7: Stripe adapter (D-QA-46)
- `apps/api/src/payments/stripe.ts` implements `PaymentProvider` with Stripe PaymentIntents (CAD). Selected only when `STRIPE_SECRET_KEY` is set; otherwise the dev provider stays. Add `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET` to `.env.example` only (no real values, no `.env` writes).
- Card, Apple Pay, Google Pay: client confirms with `@stripe/stripe-react-native` (install with `npx expo install` so the version matches SDK 57; add its config plugin with the merchant id placeholder). Apple Pay and Google Pay don't work in Expo Go: hide those rows when the native module reports they're unavailable, so Expo Go testing still works with card.
- Klarna, Affirm: PaymentIntent with that `payment_method_types` and a `return_url` deep link back to `/pay/status`; the existing PAY-03 redirect screen stays. `financingOffered` = Stripe's CAD ranges (Affirm from $50) ∧ `prepay.financingMinCAD`.
- Webhook: raw-body signature check with `STRIPE_WEBHOOK_SECRET`; event → `getStatus` (authoritative), as the interface already requires. Store `provider_events` for replay protection.
- Refunds via Stripe Refunds API with idempotency keys.
- Tests: mock the Stripe client (no network); signature valid/invalid; event replay; status mapping (`requires_payment_method`→declined, `canceled`→cancelled, `processing`, `succeeded`). Never claim live payments work: they can't be tested without the clinic's keys.

### Phase 8: finish
- `IMPLEMENTATION_STATUS.md`, `REQUIREMENTS_TRACEABILITY.md` and `README_START_HERE_FA.md`: add the prepay rows.
- QA report `qa/2026-12-10-prepay/QA-REPORT-NANO-16.md`: per board ID and state, PASS / DEVIATION (with reason) / FAIL, and the test commands with their real output. Device checks are the owner's (`OWNER-DEVICE-CHECKS.md`); don't mark them done.
- `QA-GATE.md` must pass before you report done.

## 3. Mock data
Extend `scripts/load-mock-data.mjs` (idempotent) so the owner can test on the phone:
- Maria Chen (6045550123): one **unused** $50 deposit (card, paid 10 Dec) so HOM-02/WAL-14/STF-27 show it.
- Leila Karimi (6045550160): one e-Transfer **sent** (`processing`, NB-3P9X) so STF-43 has a row.
- A third pending e-Transfer older than 24 h on a new test customer "Emma Wilson" (6045550188) for the overdue badge.
- Settings (local/dev only, never in a production seed): `prepay.enabled=true`, amount 50, e-Transfer enabled with email `payments@nanobeauty.ca` (sample), gate `confirm`, financing min 200.

## 4. Don't
- Don't add live chat, don't change SDK 57, don't commit secrets, don't change the public design canvas.
- Don't show the Fresha link before the gate passes, and don't say the app "booked" anything.
- Don't treat a customer's "I've sent it" as payment.
