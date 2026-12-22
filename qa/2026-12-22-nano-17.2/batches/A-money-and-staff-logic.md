# Batch A: e-Transfers, receipts, offers (logic)

Items: 7. Work them top to bottom. Line numbers are for commit `336bb56`; if a line moved, grep for the quoted code or key.
API paths are under `apps/api/src/`, app paths under `apps/mobile/src/`.

## NF-87 · high · STF-25: a received e-Transfer looks already used
- **Wrong:** Redeem → client → waiting e-Transfer → «Open e-Transfers» → «Mark as received» → back. The screen says «This deposit isn’t unused any more.», although the payment has just become ready to apply. Shot: `STF25-emma-after-received`.
- **Cause:** the route still carries the e-Transfer code (`deposit=NB-…`). `staff/DepositApply.tsx:38` looks deposits up by `d.id` only. Once received, the code has left `pendingEtransfers` and the new deposit has its own id.
- **Fix:** at `:38` also match the code: `d.id === depositId || (d.method === 'etransfer' && d.reference === depositId)`. No API change: `depositsOf` (`wallet/prepay.ts:153`) already returns the NB code as `reference` for e-Transfer deposits, and STF-44 already invalidates the `customer` query. Apply and Undo already use `deposit.id`.
- **Test** (`navigation/staffPrepay.test.tsx`): route `deposit=NB-…`, profile with that code in `deposits[].reference` and none pending → «Bill today» and an enabled «Apply $…» show, and Apply posts to the instrument id.

## NF-88 · high · STF-44: staff can't record an e-Transfer that arrives late
- **Wrong:** a request that was marked «Not received», or closed by the expiry job, has only a «Back» button (`app/staff/etransfers/[reference].tsx:104-122`). The API accepts a late confirm (`wallet/etransfer.ts`, "A late arrival after "not received" or expiry still counts"; test NF-86 at `etransfer.test.ts:315`), and since D-QA-83 the customer is told the clinic "will confirm it". So the money can arrive and the front desk has no way to record it.
- **Found by:** reading the code during this re-check. It has no phone shot.
- **Fix:** for `state === 'notreceived'`, the footer is «Mark as received» (secondary, icon `check`) above «Back» (tertiary). It opens the same confirm dialog as `pending`. If the order was paid another way meanwhile, the API's 409 sentence shows in the toast as today.
- **Test:** an expired request and a staff-marked one both show «Mark as received»; confirming posts to `/confirm` and shows the confirmed state; a 409 shows the server's sentence.

## NF-89 · med · STF-43 / STF-44: staff copy for closed e-Transfers
- **Wrong:** the tab footer and the STF-44 banner say «asked to pay another way» for requests the expiry job closed. That customer was told the opposite: «If you’ve sent it, you don’t need to do anything» (D-QA-83). Shot: `STF43-notreceived`.
- **Careful:** `status = 'cancelled'` (shown as `expired`) isn't only the expiry job. A code is also cancelled when the customer switches to another method (`closeOpen`, `wallet/routes.ts:367`) or when another code on the order is confirmed (`wallet/etransfer.ts:274`).
- **Fix, API:** add optional `closedByExpiry: boolean` to `staffEtransferSchema` (`packages/contracts/src/wallet.ts`). In `ROW_SQL` (`wallet/etransfer.ts:62`) it is true when `a.status = 'cancelled'` and a notification exists with template `NTF-14.etransfer_not_received`, this customer, `data->>'reference' = a.provider_ref` and `data->>'expired' = '1'` (the expiry job writes it in the same transaction).
- **Fix, copy** (`i18n/en.ops.ts:907-921`, `app/staff/etransfers/index.tsx:33-38,116`, `[reference].tsx:151-160`):
  - List row, `closedByExpiry`: «{reference} · Not confirmed in time» (keep «Paid in full» after the code for a full payment, as other rows do).
  - Tab footer: «If the money arrives later, open the request and mark it as received. Unconfirmed e-Transfers close after {count} days.» (`.one`: «… after 1 day.»)
  - STF-44, `closedByExpiry`: title unchanged; body «Unconfirmed e-Transfers close after {count} days. {name} was told we haven’t matched it yet. If the money is in the bank, mark it as received.» (`.one` likewise)
  - STF-44, `expired` but not `closedByExpiry`: title «Closed: this code wasn’t used», no body.
  - Staff-marked «Not received» keeps its banner.
- **Tests:** API: the flag is true after `expireEtransfers`, false for a code dropped by switching method. App: `staffPrepay.test.tsx:247` asserts the old footer; update it.

## NF-39 · med · Offers: ended offers keep both Home slots
- **Wrong:** publishing an offer with "Show on Home" fails with 409 «Home already shows two offers…» while Home shows none. `mock:load` stops there on a fresh database, so HOM-01 c06 / HOM-02 c10 can't be checked.
- **Cause:** nothing clears `home_rank` when an offer simply reaches its end date (only "End now" and archive do). The two ended seed offers still hold ranks 1 and 2.
- **Fix in `staff/entities.ts`, both places:**
  - `missing` (`:269-271`): count only offers that still hold a slot: `home_rank IS NOT NULL AND published AND archived_at IS NULL AND ends_at > $1`, with `$1` from `c.now` (tests run their own clock, so not SQL `now()`). Read only.
  - `apply` (`:253-257`): first `UPDATE campaigns SET home_rank = NULL` for **other** offers that are ended, archived or unpublished; then take the **lowest free** rank of 1 and 2. Today's `MAX(home_rank)` with `n < 2` would publish the offer without a slot, and ranks are limited to 1 and 2 with a unique index (`0004_content.sql:70,78`).
  - Paused offers keep their slot: STF-34 still lists them (`staff/ops.ts:242-255`).
- **`scripts/load-mock-data.mjs:228-253`:** if the sample offer exists but isn't live (left by the failed run), publish it instead of printing "already there".
- **Tests:** two ended offers on ranks 1 and 2 → a new offer publishes and gets a slot; rank 1 live and rank 2 ended → it gets rank 2; two live (or one paused) → still 409. Then run `mock:load` on an empty database and check `/v1/content/home` returns «Winter glow (sample)».

## NF-84 · med · NTF-05 email receipt has no business name or GST number
- **Wrong:** D-QA-80 asked for the registered name and GST number on PAY-09 **and** the email receipt. PAY-09 has them (`app/pay/receipt/[id].tsx:86-87`); the email doesn't.
- **Fix:** in `settle()` (`wallet/routes.ts:447-478`) read `clinic` from `app_settings` in the same transaction and add to `receipt`, for every order kind: `business: clinic.legalName || clinic.name` and `gst: clinic.gstNumber ?? ''`. In `payment_receipt` (`notifications/templates.ts:328-348`) end the **email** body of all four forms (full, financed, deposit, package / gift card) with « {business}.» and, only when set, « GST no. {gst}.» (the PAY-09 wording). Push and text stay as they are.
- **Older rows:** when `business` is missing from the stored data, print nothing.
- **Tests:** template: with both values, with no GST, with neither. Route: the stored data carries `legalName` when set and `name` when not.
- The clinic hasn't sent these values yet, so the fields stay empty. Don't fill them.

## NF-78 · low · Two messages still drop the cents
- **Wrong:** «Your $750 payment is waiting» (NTF-15) and the "used at your visit" message use `money`.
- **Fix:** `moneyExact` at `wallet/deposits.ts:116` and `wallet/routes.ts:1231` → «Your $750.00 payment is waiting…». Leave the NTF-05 deposit push («$50») as the manifest has it.
- **Test to update:** `wallet/deposits.test.ts:306` expects «$50 deposit is waiting» → «$50.00».

## NF-93 · low · Full and pay-over-time payments called "deposit" when refunded
- **Wrong:** refunding a $750 Klarna payment stores the note «Deposit refunded by the clinic», and the toast says «Deposit refunded».
- **Fix:** switch on the plan (`deposit` keeps today's words; `full` and `financed` say payment):
  - `wallet/deposits.ts:345`: «Payment refunded by the clinic». Add `o.plan` to the order query in the same route.
  - Same route, credit branch: «Payment returned to credit» instead of «Deposit returned to credit».
  - `staff/DepositsSection.tsx:58,60`: «Payment refunded» and «The refund didn’t go through. The payment is still unused.»
- **Tests:** one refund per plan. `staffPrepay.test.tsx:536,550,553` cover the deposit wording and stay.
