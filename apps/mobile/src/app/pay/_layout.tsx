import { radius } from '@nano/design-tokens';
import { Redirect, Stack, usePathname } from 'expo-router';
import { stackHeader } from '../../navigation/headerOptions';
import { isReachable, OLD_LINK_HREF } from '../../navigation/routes';
import { useSettings } from '../../settings/useSettings';
import { useTheme } from '../../theme/ThemeProvider';

/** Payment modal stack. Same route rules as booking (mode-gated routes stay unreachable). */
export default function PayLayout() {
  const pathname = usePathname();
  const settings = useSettings();
  const mode = settings.data?.data.settings.bookingMode;
  const { colors } = useTheme();
  // Wait for real settings before judging a deep link; the hand-off default applies only once settled.
  if (settings.isPending) return null;
  if (!isReachable(pathname, mode)) return <Redirect href={OLD_LINK_HREF} />;
  return (
    <Stack screenOptions={stackHeader(colors)}>
      {/* PAY-03 (Group B, `.nb-sheet` over `.nb-scrim`): a bottom sheet over PAY-01 sized to its content, with the grabber,
          the radius-xl top corners and surface-raised, the screen behind dimmed (no undimmed detent). The native form
          sheet keeps swipe-down, Android (predictive) back and screen-reader focus inside the sheet. */}
      <Stack.Screen
        name="provider"
        options={{
          presentation: 'formSheet',
          sheetAllowedDetents: 'fitToContents',
          sheetGrabberVisible: true,
          sheetCornerRadius: radius.xl,
          sheetLargestUndimmedDetentIndex: 'none',
          contentStyle: { backgroundColor: colors.surfaceRaised },
          headerShown: false,
        }}
      />
    </Stack>
  );
}
