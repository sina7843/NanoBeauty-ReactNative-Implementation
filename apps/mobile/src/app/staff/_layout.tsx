import { Redirect, Stack } from 'expo-router';
import { useEffect } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { registerPushDevice } from '../../platform/push';
import { isStaff } from '../../staff/api';
import { useTheme } from '../../theme/ThemeProvider';

/**
 * Staff stack (STF-01…14 and NANO-07 content governance). Reachable only when the server-confirmed session carries
 * a staff permission; a customer deep link lands on Home. The server still checks every request (D34).
 */
export default function StaffLayout() {
  const { status, me, session } = useAuth();
  const { colors } = useTheme();
  const staff = status === 'signedIn' && isStaff(me?.permissions);
  // R5-NTF-3 (NTF-11/12 "staff device only"): opening the staff workspace makes this phone a staff device.
  useEffect(() => {
    if (staff) registerPushDevice(session, { staff: true }).catch(() => undefined);
  }, [staff, session]);
  if (status === 'loading' || (status === 'signedIn' && !me)) return null;
  if (!staff) return <Redirect href="/home" />;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />;
}
