# NANO-17.1 status

Update the row in the same commit as the fix: status `done`, `no-change` (with a reason in the commit message) or `blocked` (say why in the QA report). Put the short commit hash in the last column.

| ID | sev | batch | item | status | commit |
|---|---|---|---|---|---|
| NF-01 | high | A | BKG-08 c00 pay=paid (plan full/financed); BKG-09 c01 confirmed, c02 notyet | done | |
| NF-71 | med | A | BKG-08 "Continue to Fresha" after prepay is turned on | done | |
| NF-04 | med | A | BKG-01 c00 state=one (after a sign-out and sign-in on the same phone) | done | |
| NF-10 | med | A | PAY-07 ctx=other | done | |
| NF-08 | med | A | PAY-01 c02 ctx=financed | done | |
| NF-79 | med | A | BKG-12 after a payment (prepay=paid) · owner decision D-QA-73 | done | |
| NF-80 | low | A | BKG-12 on the "Not sure yet" path · owner decision D-QA-74 | done | |
| NF-13 | med | A | BKG-01 c00 state=one with 12D HIFU picked (also c02 several) | done | |
| NF-14 | med | A | BKG-01 c00 state=one | done | |
| NF-20 | low | A | TRT-05 c02 price=fixed (also range/perunit/promo); HOM-02 c03 visit=none | done | |
| NF-16 | med | A | TRT-05 c00 price=from (header); PAY-12 c00 cart=big (basket) | blocked | |
| NF-21 | low | A | PAY-10 c02 plan=full (opened from PAY-01) | done | |
| NF-61 | low | A | PAY-10 c02 opened from "View e-Transfer details" after "I've sent it" | done | |
| NF-72 | low | A | BKG-01 c08 prepay=pending, gate wait | done | |
| NF-70 | low | A | BKG-08 c05 prepay=off | done | |
| NF-22 | low | A | PAY-12 (no board state: 409 CHOICE_NOT_OFFERED) | done | |
| NF-40 | low | A | PAY-12 c00 (header back button, a11y) | done | |
| NF-41 | low | A | BKG-08 c00 pay=paid | done | |
| NF-42 | low | A | PAY-12 c00 (Pay in full card) | done | |
| NF-62 | low | A | BKG-09 c03 notvisible | done | |
| NF-02 | high | B | WAL-01 c06 deposit=unused (plan full/financed); c07 deposit=pending (plan full) | done | |
| NF-86 | med | B | PAY-11 c03 after the expiry job contradicts its message · owner decision D-QA-83 | done | |
| NF-45 | med | B | WAL-01 c07 (pending e-Transfer + sent gifts) | done | |
| NF-12 | med | B | WAL-14 c06 plan=deposit, status=refunded (e-Transfer) | done | |
| NF-65 | low | B | WAL-14 c06 / c09 status=refunded | no-change | |
| NF-58 | low | B | PAY-09 c05 refunded receipt / WAL-06 refund row (check 19) | done | |
| NF-07 | med | B | PAY-05 c01 ctx=financed | done | |
| NF-85 | low | B | Payment message shows the value, not the amount charged (financed) · owner decision D-QA-82 | done | |
| NF-84 | low | B | Receipt shows the trade name, not the legal name · owner decision D-QA-80 | done | |
| NF-78 | low | B | NTF-13 e-Transfer received message · amount without cents | done | |
| NF-46 | low | B | WAL-01 c06 (package row) | done | |
| NF-47 | low | B | WAL-14 c03 / c02 → "Ask for a refund" | done | |
| NF-48 | low | B | Visit detail (check 21) | done | |
| NF-27 | low | B | WAL-14 c04 status=pending | done | |
| NF-60 | low | B | WAL-14 c04 status=pending | done | |
| NF-17 | med | B | WAL-14 c02 plan=full: "Paid on" time (to verify) | no-change | |
| NF-03 | high | C | STF-25 c08 kind=deposit, paid=pending | done | |
| NF-50 | med | C | STF-25 c08 paid=pending (check 13) | done | |
| NF-51 | med | C | STF-25 c00/c05 lookup row (Redeem → client) | done | |
| NF-54 | med | C | Undo after Apply (check 12) → customer Messages | done | |
| NF-53 | low | C | STF-01 c02 KPIs / Redeem lookup after actions | done | |
| NF-52 | low | C | STF-25 c05 / c11 / c04 summary (Bill today) | done | |
| NF-11 | med | C | STF-46 c00 state=ready | done | |
| NF-49 | med | C | Every switch (STF-46, STF-48, STF-32, STF-34, ACC notifications…) | done | |
| NF-18 | med | C | STF-34 "Change treatments" picker (no board) | done | |
| NF-28 | low | C | STF-25 c05 kind=full | done | |
| NF-66 | low | C | STF-43 c02 tab=notreceived | done | |
| NF-67 | low | C | STF-44 c04 amount dialog | done | |
| NF-68 | low | C | STF-25 c03 role=owner (package) | no-change | |
| NF-36 | low | C | STF-34 c00 state=set (Offers caption) | done | |
| NF-37 | low | C | PAY-10 c00 (Send to); STF-46 c00 (e-Transfers section) | done | |
| NF-25 | low | C | STF-48 c00 | done | |
| NF-75 | low | C | STF-46 c00 · "Fee rate" field | done | |
| NF-76 | low | C | STF-01 c00 · "Clinic details" row subtitle | done | |
| NF-77 | low | C | STF-48 · pair titles repeat the treatment name | done | |
| NF-05 | med | D | ACC-11 c00 (single state) | done | |
| NF-06 | med | D | ACC-11 c00 (version caption) | done | |
| NF-09 | med | D | TRT-05 c05 price=consultation | done | |
| NF-15 | med | D | Main (HOM-01) c01 Find us; WAL-01 c03 state=empty | done | |
| NF-19 | med | D | PRC-01 c00 (treatment name → TRT-05) | done | |
| NF-81 | low | D | Team order (HOM-01 Meet the team, TRT-05 Who performs it) · owner decision D-QA-75 | done | |
| NF-82 | low | D | Search helper echoes "Botox" · owner decision D-QA-77 | done | |
| NF-83 | low | D | HOM-02 greeting on the first visit · owner decision D-QA-78 | done | |
| NF-55 | low | D | TRT-05 c00 pay line with "Ways to pay on treatments" ON (STF-32) | done | |
| NF-59 | low | D | TRT-05 c06 price=promo | done | |
| NF-23 | low | D | PRC-01 c02 cat=laser (a from area) | done | |
| NF-24 | low | D | PRC-01 c00 (row spacing) | done | |
| NF-26 | low | D | TRT-05 c00 (What to expect) | done | |
| NF-33 | low | D | Main (HOM-01) c00 hero | done | |
| NF-34 | low | D | Main (HOM-01) c03 state=offline | done | |
| NF-35 | low | D | HOM-02 c00 Clinic list | done | |
| NF-38 | low | D | TRT-05 related rows; c07 price=free | done | |
| NF-39 | low | D | Main (HOM-01) c06 / HOM-02 c10 offers; TRT-05 pay line (test data) | done | |
| NF-43 | low | D | WAL-01 c04 guest | done | |
| NF-44 | low | D | Main (HOM-01) c01 "Find your way" | done | |
| NF-56 | to verify | D | Home content after a change outside Home layout (check 16) | no-change | Home query staleTime 5 min and refetches on foreground (focusManager in lib/network.ts); each request recomputes offers server side |
| NF-29 | low | E | TRT-05 c00 What to expect; Main (HOM-01) c00 How booking works (200 % text) | done | |
| NF-73 | low | E | Main (HOM-01) and HOM-02 at 200 % text | done | |
| NF-74 | low | E | Staff header at 200 % text (every staff screen) | done | |
| NF-30 | low | E | DS (TextField) | done | |
| NF-31 | low | E | DS (tab pill, compact top bar) | done | |
| NF-32 | low | E | DS (on-scale literals) | done | |
