# Batch C: development tools and docs

Items: 3 + docs. None of these changes what a customer sees in a release build.

## NF-98 · low · Development warning on Staff → Customers (time box: 30 minutes)
- **Seen:** on Customers search and STF-27 in Expo Go, «Can't perform a React state update on a component that hasn't mounted yet». It covers the bottom of the screen, and appears again after sign-out. Shot: `STF-customers-warning`.
- **Cause: not found.** Already read, and fine: `staff/StaffScreen.tsx:69-71`, `staff/section.ts` (a plain variable, not state) and `useStaffQuery` / `goDenied` in `staff/api.ts` (inside an effect). The stack points into the expo-router container. Not checked yet: what the auth provider and `app/staff/_layout.tsx` do while `me` reloads (`return null`, then `<Redirect>`), and `RootLayout`.
- **Do:** reproduce it (a `console.error` spy in a router test, or Expo Go), find the update made during render and move it into `useEffect`. If it comes from a library, or the time box ends, set the row to `blocked` with what you learned. Don't silence the warning with `LogBox.ignoreLogs`.

## NF-99 · low · Expo Go deep links open «Link not found»
- **Wrong:** testers can't open `exp://<host>:8081/--/wallet`. `toAppPath` (`navigation/links.ts:9-27`) accepts only a path, the `nanobeauty` schemes and the web host.
- **Fix:** only when `__DEV__`, treat `exp://` and `exps://` links as the path after `/--`. The result goes through the same checks as any other link. A release build must still refuse them.
- **Test:** accepted with `__DEV__` true, refused with it false. Add one line to `docs/development.md`.

## NF-100 · low · «Refund in progress» can't be shown on a phone
- **Wrong:** the dev payment provider settles refunds at once, so the pending state (NF-58) and `/v1/dev/refunds` can't be tried.
- **Fix:** opt-in only, because the test suite relies on instant refunds. With `DEV_HOLD_REFUNDS=1` in local development, `refund()` in `createDevPayments` (`apps/api/src/integrations.ts:359`) stores a valid refund as `pending` until `/v1/dev/refunds` settles it. Default off. It must have no effect outside local development.
- **Test:** flag on → pending, then settled from the test page; flag off → `succeeded` as now. Document it in `docs/development.md`.

## Docs
- Append the rows in `DECISIONS-ADD.md` (D-QA-87 to D-QA-90) to `DECISIONS.md`, unchanged.
- `docs/deviations.md`: update the rows that quote copy changed here (the STF-25 / 27 / 43 / 44 staff copy row and, if there is one, the opening-hours row). Add a row for `ButtonPair` (D-QA-87).
