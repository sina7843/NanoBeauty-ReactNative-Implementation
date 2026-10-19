import { typography } from '@nano/design-tokens';
import type { Colors } from '../theme/ThemeProvider';

/**
 * Shared native stack header (design-system TopBar): title `.headline` (Sora-SemiBold 18) in ink, iOS back label
 * `.body` (Sora-Regular 15) in primary. D-QA-02: the native header never falls back to the system font (NG-DS-2).
 */
export function stackHeader(colors: Colors) {
  return {
    contentStyle: { backgroundColor: colors.bg },
    headerStyle: { backgroundColor: colors.bg },
    headerTintColor: colors.primary,
    headerTitleStyle: { color: colors.ink, fontFamily: typography.headline.fontFamily, fontSize: typography.headline.fontSize },
    headerBackTitleStyle: { fontFamily: typography.body.fontFamily, fontSize: typography.body.fontSize },
    headerShadowVisible: false,
  } as const;
}
