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
      {/* PAY-03 is a sheet over the method list (N-PAY-2): native form sheet sized to its content, with a grabber. */}
      <Stack.Screen name="provider" options={{ presentation: 'formSheet', sheetAllowedDetents: 'fitToContents', sheetGrabberVisible: true, headerShown: false }} />
    </Stack>
  );
}
