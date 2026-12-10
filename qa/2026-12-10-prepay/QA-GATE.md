# QA gate: NANO-16 pay before booking

Claude Code doesn't report done until every line below is true, with the evidence in `QA-REPORT-NANO-16.md`.

## A. Tests and build
- [ ] `npm test` in every changed workspace, typecheck and lint: real output pasted, 0 failures.
- [ ] Migration 0018 applies on a fresh DB and on a DB at 0017 (Docker compose, Node 22 API container).
- [ ] `npm run mock:load` runs twice without errors or duplicates.
- [ ] No secret values in the diff; `.env.example` only has empty Stripe keys.

## B. Behaviour (API tests must cover each)
- [ ] Gate matrix: prepay off → Fresha link; on + no deposit → 409 `PREPAY_REQUIRED`; unused deposit → link; e-Transfer pending + gate `confirm` → 409; + gate `none` → link.
- [ ] Deposit created exactly once per paid order (webhook replay, double tap, status poll + webhook race).
- [ ] Credit cover: credit ≥ deposit moves value atomically; < deposit refused.
- [ ] e-Transfer: reference unique and readable; "sent" doesn't pay; confirm pays; short amount → mismatch, gate closed; not received → NTF-14; expiry job.
- [ ] Apply at visit: ledger redeem; undo within 10 min; no undo after; Editor gets 403 on every staff prepay route.
- [ ] Settings validation (e-Transfer without email, amount ≤ 0).
- [ ] Stripe adapter with mocked client: signature check, status mapping, refunds; dev provider still used without keys.

## C. Boards (every state in `MANIFEST.md`)
For each board ID and each state/tweak: PASS or DEVIATION with a reason. A DEVIATION is only allowed for a platform limit you name; "kept as is" isn't a reason (lesson from D-QA-32).
- [ ] Agent A boards: BKG-01, BKG-12, PAY-01, PAY-05, PAY-06, PAY-07, PAY-09, PAY-10, PAY-11, BKG-08, BKG-09, HOM-02.
- [ ] Agent B boards: WAL-01, WAL-06, WAL-14, STF-01, STF-43, STF-44, STF-27, STF-25, STF-32, STF-46, NTF-05, NTF-13, NTF-14, NTF-15, NTF-16.
- [ ] Light and dark, iOS and Android, text scaling to 200% without clipped buttons.
- [ ] Copy matches the boards (amounts and email come from settings/API, not hard-coded).

## D. Regression
- [ ] Gift card and package purchases still work (PAY flow with `ctx=package/gift`).
- [ ] With `prepay.enabled=false` the booking flow is exactly as before (BKG-01 → BKG-12 → BKG-08, today's copy).
- [ ] `prepay.enabled` defaults to false; outside dev/test, dev-provider methods are never offered, and saving `true` with no Stripe keys and no e-Transfer email returns 422 `NO_PAYMENT_METHOD` (STF-46 save-failed banner).
- [ ] Deposit methods = global switch ∧ `prepay.methods` ∧ provider; old `settings.deposit` migrated and no longer read.
- [ ] QA round 5 part 1 fixes (prompt 15) still pass their own gate.
