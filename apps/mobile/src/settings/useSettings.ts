import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery } from '@tanstack/react-query';
import { loadSettings } from './bootstrap';

export const settingsQueryKey = ['settings'] as const;

/** Typed boundary for settings + feature flags. Screens read rules from here, never constants. */
export function useSettings() {
  return useQuery({
    queryKey: settingsQueryKey,
    queryFn: () => loadSettings(AsyncStorage),
    staleTime: 5 * 60_000,
    // NF-71: re-read on every return to the foreground (an ETag makes it cheap), so a switch the clinic turned on
    // while the app was in the background (prepay) is seen without a force-stop.
    refetchOnWindowFocus: 'always',
  });
}
