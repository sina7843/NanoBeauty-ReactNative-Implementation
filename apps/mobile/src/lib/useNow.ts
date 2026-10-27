import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

/**
 * "Now" that stays current (NG-BV-8): re-read when the screen gets focus, when the app comes back to the foreground,
 * and every minute — so a visit whose start has passed is never shown as the next one.
 */
export function useNow(intervalMs = 60_000) {
  const [now, setNow] = useState(() => Date.now());
  useFocusEffect(useCallback(() => setNow(Date.now()), []));
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') setNow(Date.now());
    });
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => {
      sub?.remove();
      clearInterval(timer);
    };
  }, [intervalMs]);
  return now;
}
