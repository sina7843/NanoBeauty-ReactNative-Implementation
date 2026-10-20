# QA round 3 — open questions (NANO-13)

Questions the fix pass could not settle from the boards, D-QA-* decisions or the brief. Each names the item it
blocks; the item stays `partly fixed` until the answer lands. Answers go into `qa/2026-10-19/DECISIONS.md`.

| ID | Item | Question | What ships now | Asked |
| --- | --- | --- | --- | --- |
| Q-3b-1 | NG-API-7 | WEB-01…04 boards draw a browser address bar (lock + `app.nanobeautystar.com/gift` / `/delete`) inside the page. On a real web page the browser shows the URL itself; drawing it in the page imitates browser chrome and names a domain that isn't confirmed (spec 3). Should the page draw it? | Not drawn. Logo, fonts, gift face colour, copy, rows, timeline and Sample note follow the boards. The code step is one 6-digit field, not the segmented OTPInput. | 2026-10-19 |
| Q-3b-2 | NG-BV-18 | A past visit the clinic hasn't updated yet (still confirmed / pending in the sync) — VIS-01 has only Done / Missed. The app now shows it with an hourglass and the existing status word "Awaiting clinic" (truth first: never Missed, never Confirmed). OK to ship, and add a docs/deviations.md row? | "Awaiting clinic" + hourglass; no deviations row until confirmed. | 2026-10-19 |
| Q-3b-3 | NG-BV-other (a) | BKG-01 row subtitle on the board is "{detail} · 60 min" ("Lower face · 60 min"). The catalogue service has no detail field, only `durationLabel` ("60 to 90 min"). Add a detail field to the catalogue, or keep the duration label? | Duration label only (consultation: "30 min · credited to your treatment", laser: "Choose areas next"). | 2026-10-19 |
| Q-3b-4 | NG-WP-11 | The app now uses one send-time style "Wed 24 Dec, 9:00 am PT" (WAL-04/09/10, WAL-01). NTF-08 (the gift-scheduled notice) shows "24 Dec at 9:00 am" (no weekday, no zone) and the server sends "Thu 24 Dec, 9:00 am" (D-N12-A9). Which wins for the notification? | Notification unchanged (D-N12-A9). | 2026-10-19 |
| Q-3b-5 | NG-WP-other (a) | WAL-04 (role sent) links "Something's wrong with this gift card" to WAL-12. Balance help only accepts value in the person's own Wallet; a sent, unclaimed gift isn't the sender's, so WAL-12 can't take it (the API answers 404). Route the sender to SUP-03 "Help with a gift card" (today), or extend balance help to sent gifts? | Owner view → WAL-12; sender view → SUP-03. | 2026-10-19 |
| Q-3b-6 | N-TRT-5, NG-BV-13, NG-WP-14 (D-N13-22) | Copy review: without a published reply time the board sentences drop only the time clause ("Ask us. A specialist will reply.", "A specialist will reply. This isn't for urgent medical questions.", "We'll reply by text. You can also see the reply in Inbox."). Alternatively STF-31 could require a reply time. | The copy above. | 2026-10-19 |
| Q-4-1 | N-SEL-18 | STF-39 (role=Editor) draws the archive dialog for an Editor, but D36 / the API let only the publish role archive. Should Editors archive (or send an archive for approval)? | Archive stays Owner-only; Editors see Delete draft on never-published drafts only. | 2026-10-19 |
| Q-4-2 | NG-ST-20 (D-N13-32) | STF-28 partial body: the board says "The phone numbers differ. Call the client on the old number before you match.", but the old record is found by the phone number, so only the name can differ. OK to ship "Some details differ. Call the client before you match."? | That sentence. | 2026-10-19 |
| Q-4-3 | N-SEL-5 | STF-16 has no "On sale" switch on the board. Keep it (stop selling without archiving), or remove it and use Archive only? | Kept, documented in docs/deviations.md. | 2026-10-19 |
| Q-4-4 | N-STF-8 | STF-04 shows a "Show: Categories / Concerns" control. A concern editor isn't specified anywhere else (no API). Build it, or leave concerns to the service editor? | Not built; concerns are picked per service. | 2026-10-19 |
| Q-4-5 | NG-ST-24 d | STF-26 lists old-app-only people ("(778) 555-0123 · old app, not matched"). The old app is read only by phone (C3); there is no list of its records to search. Is a searchable export coming? | Only "Check match" on app accounts with an open case. | 2026-10-19 |
| Q-5-1 | N-BKG-10 | VIS-07 shows a "Receipt" row and Aftercare on a missed visit. In hand-off mode visit payments happen in Fresha (no receipt in the app) and a missed visit had no treatment. OK to keep both out (docs/deviations.md "VIS-07 Receipt / Aftercare")? | Both left out; status "not a bug: via deviation" until confirmed. | 2026-10-19 |
| Q-5-2 | N-PAY-5, N-PAY-8 | WAL-01 package rows and WAL-02/03 ledger rows on the boards name the treatment and the professional ("Underarm · use by …", "with Naz"). Ledger lines don't carry them. Add treatment/professional to the ledger, or accept the shorter rows? | Shorter rows (partly fixed). | 2026-10-19 |

## Answers

| Question | Item | Answer | Who / when |
| --- | --- | --- | --- |
| Q-4-1 | N-SEL-18 | Archive stays Owner-only (the publish role); Editors delete never-published drafts only. | Owner, in the NANO-13 chat, 2026-10-20 |
| Q-4-2 | NG-ST-20 | Ship "Some details differ. Call the client before you match." | Owner, in the NANO-13 chat, 2026-10-20 |
| Q-4-3 | N-SEL-5 | Keep the STF-16 "On sale" switch. | Owner, in the NANO-13 chat, 2026-10-20 |
| Q-4-4 | N-STF-8 | No concern editor for now; concerns are picked per service. | Owner, in the NANO-13 chat, 2026-10-20 |
| Q-4-5 | NG-ST-24 d | Old-app-only rows wait for the old-app export (C3); until then only "Check match". | Owner, in the NANO-13 chat, 2026-10-20 |
| Q-5-1 | N-BKG-10 | VIS-07 keeps no Receipt row and no Aftercare on a missed visit. | Owner, in the NANO-13 chat, 2026-10-20 |
| Q-5-2 | N-PAY-5, N-PAY-8 | Add the treatment and professional to ledger lines so the rows read like the boards. | Owner, in the NANO-13 chat, 2026-10-20 |
| Q-3b-1 | NG-API-7 | Don't draw a browser address bar inside the web pages. | Owner, in the NANO-13 chat, 2026-10-20 |
| Q-3b-2 | NG-BV-18 | Ship "Awaiting clinic" with the hourglass and add the deviations row. | Owner, in the NANO-13 chat, 2026-10-20 |
| Q-3b-3 | NG-BV-other (a) | BKG-01 rows keep the duration label only; no new detail field. | Owner, in the NANO-13 chat, 2026-10-20 |
| Q-3b-4 | NG-WP-11 | The gift-scheduled notification uses the app's style "Wed 24 Dec, 9:00 am PT". | Owner, in the NANO-13 chat, 2026-10-20 |
| Q-3b-5 | NG-WP-other (a) | The sender's "Something's wrong" link stays on SUP-03. | Owner, in the NANO-13 chat, 2026-10-20 |
| Q-3b-6 | N-TRT-5, NG-BV-13, NG-WP-14 | Without a reply time the sentences drop the time clause; reply time stays optional. | Owner, in the NANO-13 chat, 2026-10-20 |
