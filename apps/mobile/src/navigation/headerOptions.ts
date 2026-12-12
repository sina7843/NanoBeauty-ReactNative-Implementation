import { typography } from '@nano/design-tokens';
import { useNavigation, useRoute } from 'expo-router';
import { createElement } from 'react';
import { t } from '../i18n';
import type { Colors } from '../theme/ThemeProvider';
import { StackBack } from './HeaderBack';

/**
 * Shared native stack header (design-system TopBar): title `.headline` (Sora-SemiBold 18) in ink, iOS back label
 * `.body` (Sora-Regular 15) in primary. D-QA-02: the native header never falls back to the system font (NG-DS-2).
 * D-QA-58 (F10): pushed screens draw the TopBar back (caret-left in ink, `StackBack`) on both platforms instead of
 * the native arrow tinted primary. A screen that sets its own `headerLeft` replaces it; one that wants no back
 * passes `headerLeft: () => null`.
 */
export function stackHeader(colors: Colors) {
  return {
    contentStyle: { backgroundColor: colors.bg },
    headerStyle: { backgroundColor: colors.bg },
    headerTintColor: colors.primary,
    headerTitleStyle: { color: colors.ink, fontFamily: typography.headline.fontFamily, fontSize: typography.headline.fontSize },
    headerBackTitleStyle: { fontFamily: typography.body.fontFamily, fontSize: typography.body.fontSize },
    headerShadowVisible: false,
    headerLeft: ({ canGoBack, label }: { canGoBack?: boolean; label?: string }) => (canGoBack ? createElement(StackBack, { label }) : null),
  } as const;
}

/**
 * iOS back label passed by the screen that pushed this one (`back` search param, e.g. TRT-06 "12D HIFU", CAR-01 /
 * SUP-03 "Visit"; N-TRT-1). Plain short text only; anything else falls back to the system label.
 */
export const backTitleParam = (back: string | string[] | undefined): string | undefined =>
  typeof back === 'string' && back.length > 0 && back.length <= 40 && !/[\n<>]/.test(back) ? back : undefined;

/**
 * NG-BV-12: where SUP-05 "Done" returns (`from` search param, e.g. "/visits/v1/late-change"). Only an in-app path
 * (one leading slash, plain URL characters, short) is accepted; anything else falls back to the caller's default.
 */
export const returnPathParam = (from: string | string[] | undefined): string | undefined =>
  typeof from === 'string' && from.length <= 200 && /^\/(?![/\\])[A-Za-z0-9/_\-?=&%.]*$/.test(from) ? from : undefined;

/**
 * True on the first screen of a nested (modal) stack, where iOS shows no back button: the screen then draws its own
 * board back button (PAY-01 "Review", PAY-09 "Wallet"; N-PAY-1).
 */
export function useIsStackRoot(): boolean {
  const navigation = useNavigation();
  const route = useRoute();
  return navigation.getState()?.routes[0]?.key === route.key;
}

const TAB_TITLES = { home: 'tab.home', treatments: 'tab.treatments', visits: 'tab.visits', wallet: 'tab.wallet' } as const;

/**
 * N-TRT-1: the (tabs) entry's title is the focused tab's name, so a screen pushed from a tab reads "Home" /
 * "Treatments" / "Visits" / "Wallet" as its iOS back label instead of the route name. `focused` is
 * getFocusedRouteNameFromRoute (undefined before the first tab change = the initial tab, Home).
 */
export const tabsBackTitle = (focused: string | undefined): string => t(TAB_TITLES[(focused ?? 'home') as keyof typeof TAB_TITLES] ?? 'tab.home');
