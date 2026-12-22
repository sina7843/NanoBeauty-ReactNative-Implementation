# Batch B: screens, copy and text size

Items: 10. Line numbers are for commit `336bb56`. Paths are under `apps/mobile/src/`.
Widths below were measured with the app's own Sora fonts at text size 1.0.

## NF-67 + NF-15 · med · Two buttons side by side: one label shrinks or breaks
- **Wrong:**
  - STF-44 dialog: «Mark as received» is shrunk to about 70 % next to a full-size «Cancel» (`STF44-dialog`). At 200 % both break mid-word: «Canc / el» (`F200b-STF44-dialog`).
  - Wallet, empty state: «Buy a package» is clearly smaller than «Send a gift» (`WAL01-emma-expired`).
- **Why widening the dialog won't help:** «Mark as received» is 138 dp wide, and a half-width button in the 340 dp dialog leaves about 94 dp. Even a full-width dialog doesn't fit it.
- **Rule (D-QA-87):** both labels always keep the same size. If the two buttons don't fit on one row at their natural width, they stack full width. In a dialog the confirm button is then on top.
- **Fix:** one small shared component, `ButtonPair`, used in three places: `components/Overlay.tsx:58-69`, `app/(tabs)/wallet.tsx:57-70` and `home/GuestHome.tsx:401-416` (Find us). Then delete the `fit` prop and its shrink code from `components/Button.tsx:20,40,44-45,91`.
  - Suggested layout (not run by us): a row with `flexWrap: 'wrap'` and gap 8; each child `flexGrow: 1, flexBasis: 'auto', maxWidth: '100%'`. Dialogs use `'wrap-reverse'`, which puts the confirm button on top while Cancel stays first in the reading order. If Yoga doesn't wrap it that way, measure with `onLayout` and set the direction.
  - Leave the Wallet buttons' icons.
- **Expected at 1.0× on a 411 dp phone:** «Cancel» / «Mark as received» stacks; «Cancel» / «Refund» and the Wallet pair stay on one row. On a 360 dp phone the Wallet pair stacks.
- **Test:** no button label uses `adjustsFontSizeToFit`; the dialog still calls the right handlers.
- Two STATUS rows (NF-67, NF-15), one change.

## NF-91 · low · STF-25 summary: «To clinic credit» wraps
- **Wrong:** the label column is 96 dp (`staff/DepositApply.tsx:259`); «To clinic credit» needs 98 and «Collect at the POS» 120. Shot: `STF25-maria-450-1-L`.
- **Fix:** width `128 * Math.min(fontScale, 1.5)`. From `fontScale >= 1.5`, put the label above the value.

## NF-95 · low · STF-44 details at large text
- **Fix:** `Row` in `app/staff/etransfers/[reference].tsx:17-35`, label width 104 (`:219`): same treatment as NF-91 (scale the width up to 1.5, then label above value). Shot: `F200b-STF44-dialog` (behind the dialog).

## NF-94 · low · STF-01 stats break mid-word at 200 %
- **Wrong:** the three tiles in the Today hero break words. Shot: `F200b-STF01-header`.
- **Fix:** `app/staff/index.tsx:205,287-288`: at `fontScale >= 1.5` stack the tiles in one column, full width (same threshold as NF-73).

## NF-29 · low · Step number circles turn oval at 200 %
- **Fix:** add `aspectRatio: 1` to `stepNumber` (`app/treatments/[id].tsx:472`) and to `num` (`home/GuestHome.tsx:451`, same pattern). Check that a one-digit number stays centred at 1.0 and 2.0. Shot: `F200b-TRT05-steps-zoom`.

## NF-90 · low · STF-25 waiting e-Transfer row says «Unused»
- **Wrong:** a payment not received yet reads «12D HIFU · Full face · Unused» (`staff/DepositApply.tsx:177`). Shot: `STF25-leila-pending-1-L`.
- **Fix:** «{treatment} · Waiting for the clinic», or «Waiting for the clinic» with no treatment.

## NF-92 · low · STF-27 heading «Deposits» over full payments
- **Wrong:** payments in full and over time are listed under «DEPOSITS». Shot: `STF27-maria`.
- **Fix** (`i18n/en.ops.ts`): `sdep.section` → «Payments». `sdep.gone` → «This payment has already been applied or refunded.»
- **Test:** `staffPrepay.test.tsx:467` checks that «Deposits» is absent; change it to «Payments» so it still tests something, and update any other assertion on the two old strings.

## NF-96 · low · PAY-11 after expiry shows a live spinner
- **Wrong:** nothing is loading, but the icon spins (`app/pay/etransfer/status.tsx:127`, `AsyncStatus state="pending"`). Shot: `PAY11-emma-expired-1-L`.
- **Fix:** add an optional `icon` to `AsyncStatus` (`components/Status.tsx`). With `state="pending"` and an `icon`, draw that icon in the same tint circle instead of the spinner, and set `busy: false`. Pass `icon="hourglass-medium"` here only. Copy unchanged; the "Waiting for the clinic" screen (`:171`) keeps its spinner.

## NF-97 · low · Opening hours: «10 am to 6 pm» everywhere but TRT-05
- **Wrong:** Home says «10 am to 6 pm», the help panels say «10 am–6 pm».
- **Fix:** make the ` ${t('hours.to')} ` form the default of `hoursLabel` (`content/clinic.ts:54`), drop the argument in `home/MemberHome.tsx:335`, and pass `'–'` in `app/treatments/[id].tsx:326` (its board has the dash).
- **Tests to update:** `content/clinic.test.ts:37-40`. `navigation/clinicContent.test.tsx:146` renders TRT-05 and stays as it is.
