import { Stack } from 'expo-router';
import { stackHeader } from '../../../navigation/headerOptions';
import { useTheme } from '../../../theme/ThemeProvider';

// A deep link straight to the list (/treatments/list?…) still has TRT-01 under it, so Back reads "Treatments".
export const unstable_settings = { initialRouteName: 'index' };

/**
 * Treatments tab stack (NG-FE-7): TRT-01 and the TRT-02 list keep the TabBar (TRT-02 board, TabBar value
 * "treatments"); TRT-05 detail and TRT-04 search stay full-screen root-stack routes.
 */
export default function TreatmentsLayout() {
  const { colors } = useTheme();
  return (
    <Stack screenOptions={{ ...stackHeader(colors), headerBackButtonDisplayMode: 'default' }}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="list" />
    </Stack>
  );
}
