import { Stack } from 'expo-router';
import { useEffect, useRef } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { cancelResume } from '../../auth/flow';
import { stackHeader } from '../../navigation/headerOptions';
import { useTheme } from '../../theme/ThemeProvider';

/** Sign-in modal stack (AUT-01…08). Native back: chevron + label on iOS, arrow + predictive back on Android. */
export default function AuthLayout() {
  const { colors } = useTheme();
  const { status } = useAuth();
  const signedIn = useRef(status === 'signedIn');
  useEffect(() => {
    signedIn.current = status === 'signedIn';
  }, [status]);
  // N-TRT-7: closing the modal without signing in drops the resume target and any carried draft, so a later fresh
  // Ask us doesn't restore an old question and a later unrelated sign-in doesn't jump to it.
  useEffect(() => () => {
    if (!signedIn.current) cancelResume();
  }, []);
  return (
    <Stack
      screenOptions={{ ...stackHeader(colors), title: '' }}
    >
      <Stack.Screen name="phone" options={{ headerShown: false }} />
      {/* FE-1: after the code, sign-up steps can't be left half-done: no swipe; the drawn Back (R5-AUT-1) and Android Back ask to sign out. */}
      <Stack.Screen name="consents" options={{ headerBackVisible: false, gestureEnabled: false }} />
      <Stack.Screen name="profile" options={{ headerBackVisible: false, gestureEnabled: false }} />
      <Stack.Screen name="match" options={{ headerShown: false, gestureEnabled: false }} />
    </Stack>
  );
}
