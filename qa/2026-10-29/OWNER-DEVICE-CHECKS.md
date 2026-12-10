# Owner device checks for NANO-15

What the owner looks at on the phone after NANO-15 (Claude Code doesn't run the app, D-QA-35). Claude Code adds a line for anything it can't settle from the code.

## Item checks

| Item | What to look at |
| --- | --- |
| R5-STF-1 | As Front desk, open a request and tap Call: the dialer shows the client's number. Check that the profile and search rows show the full number. |
| R5-AUT-1 | On iOS and Android, sign up with a new number, check that Back is visible on AUT-03 and AUT-04 and that it asks before leaving. |
| R5-DARK-1 | Open ACC-03 in dark mode: the off switch shows a visible outline, and toggling animates. |
| R5-STF-2 | Open Staff home as Owner and as Front desk, and compare it with STF-01. |
| R5-STF-7 | Open STF-23 with no requests in hand-off mode: you should see only the banner and "Nothing waiting". |
| R5-DS-8 | Glance at SUP-05, VIS-05 and WAL-12 sent: no empty header bar, and the status sits mid-upper screen. |

## Demo walk-through (before the client meeting)

1. Sign in as Maria (604) 555-0123: Home greets "Welcome back, Maria"; Treatments, an unavailable treatment, Offers.
2. Book → Fresha hand-off (BKG-08): no "Backup path" banner.
3. Wallet: credit $40, gift card $95, laser package 3 of 6; send a gift (WAL-08 preset tiles in a grid).
4. Account → Notifications in light and dark mode: the off switches are clearly visible.
5. Sign out, sign in as Front desk (778) 555-0113: Today (no "0 appointments" block), a request (full phone, Call dials), redeem the gift card with NB95-GFTC-ARD5.
6. Sign in as Owner (778) 555-0111: staff home tiles, Approvals, Reports.
