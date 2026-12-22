# Design decisions, 22 Dec 2026 (append to DECISIONS.md)

Made by design (Dragon) after the NANO-17.1 re-check. Append these rows to the table in `DECISIONS.md`, after D-QA-86, unchanged.

| Date | Decision | Reason | Affected requirements/prompts |
|---|---|---|---|
| 2026-12-22 | D-QA-87: **Two buttons in a row keep one label size** (Design). If they don't fit side by side they stack full width; in a dialog the confirm button is on top. Labels never shrink. | «Mark as received» and «Buy a package» looked smaller than the button beside them, and broke mid-word at 200 %. | Dialogs, WAL-01, HOM-01 |
| 2026-12-22 | D-QA-88: **Staff can mark a closed e-Transfer as received** (Design). STF-44 keeps «Mark as received» after «Not received» and after the expiry job, while the order is unpaid. | D-QA-83 tells the customer the clinic will confirm a late e-Transfer. The API already allows it; the screen didn't. | STF-43, STF-44 |
| 2026-12-22 | D-QA-89: **Staff money lists say "Payments"** (Design). STF-27 «Deposits» becomes «Payments»; refund notes and toasts follow the plan. | The list also holds payments in full and over time. | STF-27, STF-25 |
| 2026-12-22 | D-QA-90: **Opening hours read "10 am to 6 pm"** (Design) everywhere except TRT-05, which keeps the dash from its board. | One wording across Home and the help panels. | HOM-02, help panels, TRT-05 |
