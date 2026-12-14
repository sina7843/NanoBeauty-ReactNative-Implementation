import { radius, space } from '@nano/design-tokens';
import { router, type Href } from 'expo-router';
import { Children, useEffect, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../auth/AuthProvider';
import { Banner, Button, Skeleton, StaffBar } from '../components';
import { FocusPressable, hitSlopFor } from '../components/press';
import { t } from '../i18n';
import { Text } from '../theme/Text';
import { useTheme } from '../theme/ThemeProvider';
import { setStaffSection } from './section';

/** D39: long forms switch to two columns at 768 pt (iOS) / 600 dp (Android): form left, preview and actions right. */
export const TABLET_MIN = Platform.OS === 'ios' ? 768 : 600;
export function useTablet() {
  return useWindowDimensions().width >= TABLET_MIN;
}

/**
 * R4-DS-1: the TAB boards' main column + aside (designed at 1194). The aside shrinks to 280–360 with the width and
 * the screen only splits when the form column keeps at least 420 (side padding 32 each side, gap 24); narrower
 * tablets stack like a phone but keep the tablet StaffBar.
 */
export function asideLayout(width: number) {
  const aside = Math.min(360, Math.max(280, Math.round(width * 0.36)));
  const main = width - aside - 24 - 64;
  return { twoColumns: width >= TABLET_MIN && main >= 420, aside, main };
}
export function useTwoColumns() {
  return asideLayout(useWindowDimensions().width).twoColumns;
}

/**
 * Every staff screen: the StaffBar band (role from the server session), the boards' "‹ {parent}" link, and content. Distinct from
 * customer screens by design (ADMIN 01/07); never inside the customer tabs.
 *
 * Phones: `aside` stacks under the form and `footer` is the fixed bottom bar (Save draft / Publish, create buttons,
 * NG-ST-21, N-STF-4). Tablets (TAB-01…07): the aside is a fixed 360-wide column that scrolls on its own (N-DS-5);
 * `tabletFooter={false}` moves the footer into the aside instead of a bottom bar.
 */
export function StaffScreen({
  title,
  back = { to: '/staff', label: t('stf.home') },
  headerRight,
  children,
  aside,
  footer,
  tabletFooter = false,
}: {
  title: string;
  back?: { to: Href; label: string } | null;
  /** Right side of the back-link row: PublishState with its detail and the "Preview as a customer" eye (N-SEL-2). */
  headerRight?: ReactNode;
  children: ReactNode;
  /** Preview/actions column on tablets; stacked under the form on phones. */
  aside?: ReactNode;
  footer?: ReactNode;
  /** Keep the footer as a bottom bar on tablets too (lists); editors put it in the aside card. */
  tabletFooter?: boolean;
}) {
  const { colors } = useTheme();
  const { me } = useAuth();
  const { width } = useWindowDimensions();
  const tablet = width >= TABLET_MIN;
  const layout = asideLayout(width);
  const split = layout.twoColumns && !!aside;
  const role = me?.roles.length ? me.roles.join(' + ') : '—';
  useEffect(() => {
    if (back !== null) setStaffSection(title);
  }, [title, back]);
  const head =
    back || headerRight ? (
      <View style={styles.back}>
        {back ? (
          // STF boards: "‹ {parent}" is a caption 600 primary link under the StaffBar (the band is the header,
          // ADMIN 01/07); 48 dp target through hitSlop. Native Back / swipe-back / predictive back stay with the Stack.
          <FocusPressable
            accessibilityRole="button"
            accessibilityLabel={t('stf.backTo', { to: back.label })}
            hitSlop={{ ...hitSlopFor(32), right: 8 }}
            style={styles.backLink}
            onPress={() => (router.canGoBack() ? router.back() : router.replace(back.to))}
          >
            <Text variant="caption" strong tone="primary" numberOfLines={1}>
              {t('stf.back', { to: back.label })}
            </Text>
          </FocusPressable>
        ) : (
          <View />
        )}
        {headerRight ? <View style={styles.headerRight}>{headerRight}</View> : null}
      </View>
    ) : null;
  const bar = footer && (!split || tabletFooter);
  return (
    <View style={[styles.flex, { backgroundColor: colors.bg }]}>
      <StaffBar title={title} role={role} layout={tablet ? 'tablet' : 'phone'} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {split ? (
          <View style={[styles.flex, styles.columns]}>
            <ScrollView style={styles.flex} contentContainerStyle={[styles.scroll, styles.scrollTablet, styles.mainPad]} keyboardShouldPersistTaps="handled">
              {head}
              <View style={styles.column}>{children}</View>
            </ScrollView>
            <ScrollView style={[styles.aside, { width: layout.aside }]} contentContainerStyle={[styles.asideScroll, styles.column]} keyboardShouldPersistTaps="handled">
              {aside}
              {footer && !bar ? (
                <View testID="staff-footer" style={[styles.asideActions, { backgroundColor: colors.surface, borderColor: colors.line }]}>
                  {footer}
                </View>
              ) : null}
            </ScrollView>
          </View>
        ) : (
          <ScrollView contentContainerStyle={[styles.scroll, tablet && styles.scrollTablet]} keyboardShouldPersistTaps="handled">
            {head}
            <View style={styles.column}>
              {children}
              {aside}
            </View>
          </ScrollView>
        )}
        {bar ? (
          <SafeAreaView testID="staff-footer" edges={['bottom']} style={[styles.footer, tablet && styles.footerTablet, { borderTopColor: colors.line, backgroundColor: colors.bg }]}>
            {footer}
          </SafeAreaView>
        ) : null}
      </KeyboardAvoidingView>
    </View>
  );
}

/**
 * The not-loaded-yet state of a staff screen: the skeleton while loading, and the standard error Banner with
 * "Try again" when the request failed — never an endless skeleton (NG-ST-26).
 */
export function StaffLoad({ query, lines = 5 }: { query: { isError: boolean; refetch: () => unknown }; lines?: number }) {
  return query.isError ? (
    <Banner
      tone="danger"
      title={t('error.title')}
      action={
        <Button variant="secondary" size="sm" onPress={() => query.refetch()}>
          {t('error.retry')}
        </Button>
      }
    >
      {t('error.body')}
    </Banner>
  ) : (
    <Skeleton lines={lines} media={false} />
  );
}

/** A footer row: each child takes an equal share of the width (Save draft | Publish). */
export function FooterRow({ children }: { children: ReactNode }) {
  return (
    <View style={styles.footerRow}>
      {Children.toArray(children)
        .filter(Boolean)
        .map((c, i) => (
          <View key={i} style={styles.flex}>
            {c}
          </View>
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { paddingHorizontal: space['5'], paddingBottom: space['8'], gap: space['4'] },
  scrollTablet: { paddingHorizontal: space['8'] },
  mainPad: { paddingRight: 0 },
  back: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space['2'], minHeight: 32, marginTop: space['2'] },
  backLink: { minHeight: 32, justifyContent: 'center', flexShrink: 0 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: space['2'], flexShrink: 1, justifyContent: 'flex-end' },
  column: { gap: space['4'] },
  // TAB-01: main flexible, aside 280–360 (asideLayout), gap 24, padding 16/32.
  columns: { flexDirection: 'row', gap: space['6'] },
  aside: { flexGrow: 0, flexShrink: 0 },
  asideScroll: { paddingTop: space['4'], paddingRight: space['8'], paddingBottom: space['8'] },
  // F8: footer actions are full width and stack, primary on top (boards); FooterRow is the explicit side-by-side pair.
  asideActions: { borderWidth: 1, borderRadius: radius.lg, padding: space['4'], gap: space['2'], flexDirection: 'column' },
  footer: { flexDirection: 'column', gap: space['2'], paddingHorizontal: space['5'], paddingTop: space['3'], paddingBottom: space['3'], borderTopWidth: StyleSheet.hairlineWidth },
  footerTablet: { paddingHorizontal: space['8'] },
  footerRow: { flexDirection: 'row', gap: space['2'], alignSelf: 'stretch' },
});
