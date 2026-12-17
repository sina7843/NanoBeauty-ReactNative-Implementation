# Batch C: Staff desk, e-Transfers and settings

Items: 19. Work them top to bottom. Line numbers are for commit `8001d68`; if a line moved, grep for the quoted code or key.
Shots named in backticks are in `../evidence/` (JPEG); other shot names are for our records. Open one only when the text alone is not enough.

## NF-03 · high · STF-25 c08 `kind=deposit`, `paid=pending`
- **What's wrong:** When the front desk opens a waiting $25 deposit e-Transfer, the row reads "Paid in full · 12D HIFU · Unused · $25.00" and the disabled CTA reads "Apply payment".
- **Expected (board, kind=deposit):** "Booking deposit" and "Apply deposit".
- **Where:** `apps/mobile/src/staff/DepositApply.tsx:173` (title, always `sdep.chooseFull`) and `:114` (CTA, always `sdep.applyPayment`). `waiting.plan` is available (`packages/contracts/src/staffOps.ts:377`).
- **Fix:**
  - Title: use the same plan switch as `:186` (`sdep.choose` / `dep.title.financed` / `sdep.chooseFull`).
  - CTA: `plan === 'deposit' ? sdep.applyButton : sdep.applyPayment` (`apps/mobile/src/i18n/en.ops.ts:1039`, `:1041`).
- **Source:** static, device check pending (needs Emma's or customer C's $25 e-Transfer opened from `/staff/redeem?deposit=NB-…`).

---

## NF-50 · med · STF-25 c08 `paid=pending` (check 13)
- **Wrong:** no screen leads to the "e-Transfer not received yet" checkout state. Redeem → Leila (waiting $550 e-Transfer NB-3P9X) shows "No gift cards, packages or credit on this account." Her customer page (STF-27) sends the waiting row to STF-44, not STF-25. The deep link `/staff/redeem?kind=deposit&customer=…&deposit=NB-3P9X` is refused ("Link not found"). The state exists in code but is unreachable, so check 13's first half can't be done. Shots: `CHK13-redeem-leila-L/D`, `STF27-c00-L`.
- **Expected (board STF-25 c08, CHANGES "New `paid=pending`"):** the front desk finds the client, sees the payment row with the warning "e-Transfer not received yet", "Open e-Transfers", and a disabled Apply.
- **Where:** `apps/mobile/src/staff/ValueFinder.tsx:218-221` (only `active` deposits are listed; pending e-Transfers aren't in `instruments`); `apps/mobile/src/staff/DepositsSection.tsx:108-114` (waiting row → STF-44).
- **Fix:** in redeem mode, also list `profile.pendingEtransfers` and route them to `/staff/redeem?kind=deposit&customer=…&deposit=<reference>` (`DepositApply.tsx:39` already handles the reference). Fix the row title and CTA with NF-03 (A-22) at the same time.

## NF-51 · med · STF-25 c00/c05 lookup row (Redeem → client)
- **Wrong:** a paid-in-full payment is listed as "Booking deposit · 12D HIFU · Full face · Unused · Apply" (Maria, Leila). The next screen correctly says "Paid in full". Shots: `CHK13-redeem-leila-received-L/D`, `STF25-c00-maria-1`.
- **Expected:** "Paid in full" (and "Paid over time" for Klarna/Affirm), as on the STF-25 board and the next screen.
- **Where:** `apps/mobile/src/staff/ValueFinder.tsx:226` — `title={t('sdep.choose')}` always.
- **Fix:** pick the title by `i.plan` (`sdep.chooseFull` exists in `i18n/en.ops.ts:1019`). This is the staff-side twin of A-19 / NF-02.

## NF-54 · med · Undo after Apply (check 12) → customer Messages
- **Wrong:** after Undo, the customer keeps the first apply's two messages ("$100.00 added to your clinic credit" and "Payment applied · … RED-0013"), and nothing says it was undone. After the re-apply (RED-0019), Maria sees two of each, but only one is real. The ledger and Wallet history are right (the undone pair is hidden). Shot: `CHK11-msgs-maria-L/D`.
- **Where:** `apps/api/src/wallet/deposits.ts:195-197` notifies on apply; the undo path (`:264-266`) writes the reversals but sends no notification and doesn't withdraw the earlier ones.
- **Fix (owner decision D-QA-81):** on undo, send one customer message: title «Payment undone · RED-0013» (the reference that was undone), body «Your Wallet is back to how it was before.». Same channels as the apply message. Don't delete the earlier messages.

## NF-53 · low · STF-01 c02 KPIs / Redeem lookup after actions
- **Wrong:** after "Mark as received", Staff home still showed "e-Transfers to check · 2" while the list had 1. After Apply, going back showed an older Redeem lookup for Leila with "Booking deposit · Unused · Apply" still active. Shot: `CHK13-stale-leila-L/D`.
- **Where:** `apps/mobile/src/app/staff/etransfers/[reference].tsx:84-85` invalidates `['staff','etransfers']` and `['staff','summary']`, but not `['staff','home']` (`app/staff/index.tsx:131`). `apps/mobile/src/staff/DepositApply.tsx:64` invalidates only `['staff','customer',id]`, not the value lookup.
- **Fix:** also invalidate `['staff','home']`, `['staff','today']` and the value-lookup query after mark-received, apply and undo (or refetch on focus).

## NF-52 · low · STF-25 c05 / c11 / c04 summary (Bill today)
- **Wrong:** the summary is three full-height list rows with bold labels (`ListGroup` + `ListRow`); "The $100.00 difference…" sits outside, as a group footer with no icon. An extra "For / Paid with / Paid on" card follows. The Bill today field shows "450" after blur, not "$450.00". Shots: `cmp-STF25-c05-maria-scroll-1-2`, `cmp-STF25-same-L-scroll-1-2`.
- **Expected (board):** one compact card: muted caption label + body value per line (Paid ahead / Bill today / To clinic credit or Left to pay), a divider, then the ⓘ note inside the same card. No separate details card on the `kind=full` boards. The field reads "$450.00".
- **Where:** `apps/mobile/src/staff/DepositApply.tsx:219-224` (summary), `:225-244` (details card); the `styles.line` / `styles.note` (`:257-259`) already match the board's line layout.
- **Fix:** render `rows` inside one `Card` with `styles.line`, a divider, and `policy` in `styles.note` with the info icon; drop the details card or fold it in, per design. Format the field to money on blur.
- **Note:** board STF-25 c04 (deposit) still shows the old layout without Bill today. The app follows CHANGES ("`kind=deposit` uses the same Bill today field"), so that's a board update, not a dev fix.

## NF-11 · med · STF-46 c00 `state=ready`
- **What's wrong:** With this clinic's values (expiry 1, reminder 1), the "e-Transfer expiry" and "Unbooked reminder" steppers read "1 days".
- **Expected (board):** "1 day" (`remindUnit` is "day" for 1, "days" for 2 in `state=changed`).
- **Where:** `apps/mobile/src/app/staff/settings/prepay.tsx:217`, `:220` (`unit="days"`); `apps/mobile/src/components/StaffKit.tsx:366` prints `${value} ${unit}`.
- **Fix:** Pass `unit={n === 1 ? 'day' : 'days'}`, or give `SettingRow` a `unitOne` prop. Both words should be i18n keys.
- **Source:** device-confirmed in the staff pass (check 14, "1 days").

## NF-49 · med · Every switch (STF-46, STF-48, STF-32, STF-34, ACC notifications…)
- **Wrong:** the thumb is not centred in the track. Measured on the phone (STF-48, on): track 52×32, thumb 20; gap above the thumb 4 dp, below 8 dp; gap to the right edge 8 dp. The off state is shifted the same way (2 dp up, 2 dp left). Zoom: `scratch/switch-zoom.png` (phone vs board at 8×).
- **Expected:** `.nb-switch__thumb { top: 4px; left: 4px }` inside the 2 px track border → 6 dp on every side, in both states (board STF-48/STF-46, design-system CSS).
- **Where:** `apps/mobile/src/components/Field.tsx:280` — `thumb: { position: 'absolute', top: 2, left: 2, … }`. The comment at `:278` reads "4/4 from the outer edge", but in React Native absolute children sit inside the border, so `2` lands 4 dp from the outer edge, not 6.
- **Fix:** `top: 4, left: 4` (keep the 20 dp slide). Check one switch at font scale 1.0 and 2.0 in light and dark, on and off, and while disabled ("Always on" rows are unaffected).

## NF-18 · med · STF-34 "Change treatments" picker (no board)
- **What's wrong:** In the multi-select, the chosen state is shown only by the icon (`check-circle` vs `plus`). There is no `accessibilityState.selected/checked`, and every toggle row draws a navigation chevron. At the limit of 8, unpicked rows go inert (`onPress` undefined) with no reason given.
- **Expected:** A DS checkbox-style row with its state announced, no chevron, and a caption at the limit.
- **Where:** `apps/mobile/src/app/staff/home-layout.tsx:421` (ListRow). The chevron comes from `apps/mobile/src/components/Card.tsx:108`.
- **Fix:** Use `OptionRow`, or ListRow `trailing` with a check plus `accessibilityState={{ checked }}`. Drop the chevron, and add "You’ve chosen 8" at the limit (copy review).
- **Source:** static, device check pending (screen reader).

## NF-28 · low · STF-25 c05 `kind=full`
- **What's wrong:** The "Paid in full" row uses `hand-coins`.
- **Expected (v1.4 board):** `seal-check` for `kind=full`; `hand-coins` stays for deposits.
- **Where:** `apps/mobile/src/staff/DepositApply.tsx:185` (and the waiting row at `:173`).
- **Fix:** `icon={plan === 'deposit' ? 'hand-coins' : 'seal-check'}` in both places (do it together with NF-03).
- **Source:** device-confirmed in the staff pass (Maria, Leila).

## NF-66 · low · STF-43 c02 `tab=notreceived`
- **Wrong:** the row shows the sent time ("NB-P557 · 4:19 am"). The board shows who marked it and when ("by Farah · 2:41 pm"). The Confirmed tab already shows "by Farah · 4:25 am". Shot: `cmp-STF43-c02-F`.
- **Where:** `apps/mobile/src/app/staff/etransfers/index.tsx:22` (`row.sentAt ?? row.createdAt`) and `:78` (only the confirmed view uses `confirmedAt`).
- **Fix:** for not-received rows, use the marked-not-received time and staff name (the API may need to return them).

## NF-67 · low · STF-44 c04 amount dialog
- **Wrong:** the dialog is about 20 dp narrower than the board, so "Mark as received" wraps to two lines in light and dark. Shot: `cmp-STF44-c04-F`.
- **Where:** `apps/mobile/src/app/staff/etransfers/[reference].tsx:177` (the confirm dialog).
- **Fix:** use the board's dialog width (or `numberOfLines={1}` + `adjustsFontSizeToFit` on the buttons).

## NF-68 · low · STF-25 c03 `role=owner` (package)
- **Wrong:** above the summary, the app adds a CUSTOMER row, a "Sessions to use" field and a "Visit reference (optional)" field. The board shows only the picked row and the "Using / Left after" card. Shot: `cmp-STF25-c03-O`.
- **Where:** `apps/mobile/src/staff/ValueFinder.tsx:277-282`.
- **Owner decision D-QA-84:** keep the extra fields (CUSTOMER row, «Sessions to use», «Visit reference (optional)»). No code change; the STF-25 board will be updated by design.

## NF-36 · low · STF-34 c00 `state=set` (Offers caption)
- **What's wrong:** The caption reads "Up to two offers show on Home, in this order. Drag or use the arrows." That is the v1.2.1 text.
- **Expected (v1.4 board):** "Up to two offers show on Home, in this order."
- **Where:** `apps/mobile/src/i18n/en.ops.ts:424` (used at `apps/mobile/src/app/staff/home-layout.tsx:223`).
- **Fix:** Drop the second sentence.
- **Source:** static, device check pending.

## NF-37 · low · PAY-10 c00 (Send to); STF-46 c00 (e-Transfers section)
- **What's wrong:** The Sample badge reads "Sample: clinic to confirm".
- **Expected (board):** "Sample email".
- **Where:** `apps/mobile/src/i18n/en.ts:307` (`pay.et.sample`); `apps/mobile/src/i18n/en.ops.ts:980` (`pp.emailSample`).
- **Fix:** Change both strings to "Sample email".
- **Source:** static, device check pending.

## NF-25 · low · STF-48 c00
- **What's wrong:** The thumbnail radius is the literal `borderRadius: 10`.
- **Expected:** The `radius.sm` token.
- **Where:** `apps/mobile/src/app/staff/results.tsx:91`.
- **Fix:** `radius.sm`. The board-sourced `paddingTop: 10` (`:88`) and `gap: 6` (`:90`) are a token gap (see the design-side notes).
- **Source:** static (Part 1).

## NF-75 · low · STF-46 c00 · "Fee rate" field
- **Wrong:** the field reads «Fee rate (%)» with value «6»; the board reads «Fee rate» «6.00%» (shot `STF46-c00-O-4`).
- **Where:** `apps/mobile/src/i18n/en.ops.ts:972` (`pp.feeRate`) and the field in `apps/mobile/src/app/staff/settings/prepay.tsx`.
- **Fix:** label «Fee rate», show the value with two decimals and a % suffix.

## NF-76 · low · STF-01 c00 · "Clinic details" row subtitle
- **Wrong:** the subtitle is import text «Questions from the content import to confirm with the clinic».
- **Expected (board):** «Confirm the hours and the number for texts».
- **Where:** `apps/mobile/src/i18n/en.ops.ts:1120` (`stf.need.clinicSub`).

## NF-77 · low · STF-48 · pair titles repeat the treatment name
- **Wrong:** «12D HIFU · 12D HIFU, jawline».
- **Where:** `apps/mobile/src/app/staff/results.tsx:60` (`${result.serviceName} · ${result.caption}`).
- **Fix:** drop the service name when the caption already starts with it.
