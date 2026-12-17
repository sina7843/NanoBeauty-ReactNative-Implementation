# Board updates for design (no dev action)

The build is right in each case below; the v1.4 board needs the update. Claude Code must not act on this file.

| Board | Update |
|---|---|
| TRT-05 c04 `price=perunit` | "$150 / per area" → "From $30 per area" (accepted earlier, R5-X-1). |
| PAY-09 c00 | GST included on a $25 deposit is $1.19 (5 % included), not $2.38. |
| PAY-11 c08 | Title for a full payment: "Payment confirmed", not "Deposit confirmed". |
| PAY-11 c06 / c07 | The full-payment columns show $25; use the full amount (e.g. $550). |
| STF-25 c04, c06, c07 | Frames are copies of the package frame; add the Bill today field (CHANGES: `kind=deposit` uses the same Bill today field). |
| STF-25 c03 | Add the CUSTOMER row, "Sessions to use" and "Visit reference (optional)" (D-QA-84). |
| PAY-09 c05 | After a refund the top badge reads "Refunded", not "✓ Paid". |
| STF-27 c01 | Copy "may be theirs. Check before they sign in." (not "hers / she"); "Check the match" sits inside the banner. |
| STF-34 c02 | "Change photo or words" link: match the app's underline or drop it in both. |
| STF-01 c01 | Editor Staff home shows Home layout, Professionals and Policies tiles (D-QA-86). |
| WAL-01 | New state: owns nothing, has sent gifts (history + Gifts you sent + actions) (D-QA-81). |
| WAL-14 c06 / c09 | Remove: refunded deposits open PAY-09 (D-QA-85). |
| BKG-12 | New states: `prepay=paid` step 1 (D-QA-73) and `notsure=1` step 1 (D-QA-74). |
| ACC-11 c00 | "Version 3 · Updated 13 Dec 2026" (D-QA-79). |
| BKG-01 `state=several` | CTA "Choose areas" once NF-13 lands. |
| Token gaps | Snap the off-scale board values to 4/8/12/16 or add tokens: HOM-01 gaps 6/10/14 and the 28 px section gap; HOM-02 gaps 14 and 6; STF-48 padding 10 and gap 6; STF-01 hero 14/18/10; status screens' 96 px top padding and serif italic body (A-02, A-03, A-04, A-09, A-10, A-29). |
