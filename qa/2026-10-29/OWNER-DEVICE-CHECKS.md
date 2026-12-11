# Owner device checks for NANO-15

What the owner looks at on the phone after NANO-15 (Claude Code doesn't run the app, D-QA-35). Claude Code adds a line for anything it can't settle from the code. Tick the box when a row looks right; write what you saw when it doesn't.

## Item checks

| Done | Item | What to look at |
| --- | --- | --- |
| [ ] | R5-STF-1 | As Front desk, open a request and tap Call: the dialer shows the client's number. Check that the profile and search rows show the full number. |
| [ ] | R5-AUT-1 | On iOS and Android, sign up with a new number, check that Back is visible on AUT-03 and AUT-04 and that it asks before leaving. |
| [ ] | R5-DARK-1 | Open ACC-03 in dark mode: the off switch shows a visible outline, and toggling animates. |
| [ ] | R5-STF-2 | Open Staff home as Owner and as Front desk, and compare it with STF-01. As Owner, Redeem and Value lookup now sit in the Today tile grid (the Front desk section is hidden); say if you want them somewhere else. |
| [ ] | R5-STF-7 | Open STF-23 with no requests in hand-off mode: you should see only the banner and "Nothing waiting". |
| [ ] | R5-DS-8 | Glance at SUP-05, VIS-05 and WAL-12 sent: no empty header bar, and the status sits mid-upper screen. |

## Regression checks (QA-GATE §D, from the code review)

| Done | Shared change | What to look at |
| --- | --- | --- |
| [ ] | Switch (R5-DARK-1) with a screen reader | With VoiceOver (iOS) and TalkBack (Android) on ACC-03: each switch is read as a switch with its label and "on"/"off", double-tap toggles it, and "Booking messages" still reads "Always on" with no switch. |
| [ ] | Switch, Reduce Motion | Turn on Reduce Motion (iOS) / Remove animations (Android), toggle a switch on ACC-03: the thumb moves almost at once, nothing jumps. |
| [ ] | Switch on staff screens | One glance each in light and dark: STF-03 "Bookable", Rules → deposit switch (in its sheet), a gift card "Void" dialog with the refund switch, Media "Archived" switch. The switch looks the same as on ACC-03 and a read-only (greyed) one can't be moved. |
| [ ] | Call (R5-STF-1) without a dialer | On an iPad or simulator without a phone app, tapping Call should do nothing harmful (no crash, no red screen). |
| [ ] | Price "per area" (R5-X-1) | TRT-05 and BKG-01 read "From $50 per area" for a per-area treatment. The BKG-01 board itself still prints "From $50 / area" while TRT-05 and STF-02 print "per area"; the app follows the brief (one wording everywhere). Say if BKG-01 should differ. |
| [ ] | PAY-05 / PAY-07 copy (R5-PAY-3) | Buy a package with a card: "… package paid with …". Leave Klarna before finishing: "You left Klarna before finishing. Nothing was charged." |

## Demo walk-through (before the client meeting)

1. Sign in as Maria (604) 555-0123: Home greets "Welcome back, Maria"; Treatments, an unavailable treatment, Offers.
2. Book → Fresha hand-off (BKG-08): no "Backup path" banner.
3. Wallet: credit $40, gift card $95, laser package 3 of 6; send a gift (WAL-08 preset tiles in a grid).
4. Account → Notifications in light and dark mode: the off switches are clearly visible.
5. Sign out, sign in as Front desk (778) 555-0113: Today (no "0 appointments" block), a request (full phone, Call dials), redeem the gift card with NB95-GFTC-ARD5.
6. Sign in as Owner (778) 555-0111: staff home tiles, Approvals, Reports.
