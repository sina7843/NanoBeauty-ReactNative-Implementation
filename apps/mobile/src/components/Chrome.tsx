import { fontFamily, radius, size as sizes, sizeLocal, space } from '@nano/design-tokens';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { Animated, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { t, type StringKey } from '../i18n';
import { Text } from '../theme/Text';
import { useTheme } from '../theme/ThemeProvider';
import { useStateFill } from '../theme/motion';
import { SampleBadge } from './Badge';
import { Icon, type IconName } from './Icon';
import { FocusPressable } from './press';
import { StateFill } from './Reveal';

export interface TabItem {
  key: string;
  labelKey: StringKey;
  icon: IconName;
  badge?: boolean;
}

/** D28 Option B: four places. Booking is not a tab; staff tools are never a tab. */
export const TABS: TabItem[] = [
  { key: 'home', labelKey: 'tab.home', icon: 'house' },
  { key: 'treatments', labelKey: 'tab.treatments', icon: 'compass' },
  { key: 'visits', labelKey: 'tab.visits', icon: 'calendar-blank' },
  { key: 'wallet', labelKey: 'tab.wallet', icon: 'wallet' },
];

/**
 * Custom tab bar for Expo Router `Tabs`. Selected = Fill icon in a lavender pill + primary bold label;
 * colour/fill change only, no bounce. Labels always visible. Height `tabbarHeight` above the inset.
 */
export function TabBar({ state, navigation }: BottomTabBarProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      accessibilityRole="tablist"
      style={[styles.tabbar, { backgroundColor: colors.surface, borderTopColor: colors.line, paddingBottom: insets.bottom }]}
    >
      {state.routes.map((route, index) => {
        const item = TABS.find((tab) => tab.key === route.name);
        if (!item) return null;
        const selected = state.index === index;
        const label = t(item.labelKey);
        return (
          <FocusPressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={item.badge ? `${label}, ${t('tab.new')}` : label}
            onPress={() => {
              const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!selected && !event.defaultPrevented) navigation.navigate(route.name);
            }}
            onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
            style={styles.tab}
          >
            {/* Always has a background (transparent when unselected) and collapsable={false}: Android/Fabric otherwise
                flattens the unselected pill and creates it later without its radius (U-1). */}
            {/* R5-DS-4: the tint fades in over duration-state / ease-state (`.nb-tab__pill` transition). */}
            <View collapsable={false} style={[styles.pill, { backgroundColor: 'transparent' }]}>
              <StateFill on={selected} color={colors.surfaceTint} radius={radius.full} />
              <Icon name={item.icon} size={24} fill={selected} color={selected ? colors.onTint : colors.inkMuted} />
            </View>
            {/* TabBar spec: 12/16, semibold when selected, Sora-Medium (500) otherwise. */}
            <Text variant="overline" strong={selected} numberOfLines={1} style={[styles.tabLabel, selected ? null : styles.tabLabelOff, { color: selected ? colors.primary : colors.inkMuted }]}>
              {label}
            </Text>
            {item.badge ? <View style={[styles.dot, { backgroundColor: colors.primary }]} /> : null}
          </FocusPressable>
        );
      })}
    </View>
  );
}

/**
 * NG-FE-3: a notice (offline / saved-copy banner) handed down by a wrapper that sits above the screen's own `Screen`
 * (ContentGate); Screen shows it as the first block inside its gutter. `InScreenContext` tells such a wrapper that it
 * is already inside a Screen's column, so it renders the notice in place instead.
 */
export const ScreenNoticeContext = createContext<ReactNode>(null);
export const InScreenContext = createContext(false);

/**
 * Top-level (tab) screen scaffold: serif large title, up to two trailing actions, gutter `space-5`,
 * centred `contentMax` column, content scrolls (never the pinned action), safe areas respected.
 * Pushed screens use the native Stack header instead (chevron+label on iOS, arrow + predictive back on Android).
 */
export function Screen({
  title,
  trailing,
  children,
  footer,
  fab,
  scroll = true,
  topInset = true,
  tabbed = false,
  gap,
  footerVariant = 'bar',
}: {
  title?: string;
  trailing?: ReactNode;
  children: ReactNode;
  /** Screen-ending action block, kept above the bottom inset. */
  footer?: ReactNode;
  /** Floating action (U-3): absolute, right `space-5`, `space-4` above the tab bar, over the scrolling content. */
  fab?: ReactNode;
  scroll?: boolean;
  /** false under a native Stack header (the header already sits below the status bar). */
  topInset?: boolean;
  /** true inside the tab navigator, where the TabBar already absorbs the bottom inset. */
  tabbed?: boolean;
  /** Content gap when the board's differs from the default 16 (Main 20, OFR-01 14, OFR-03 20; NG-FE-other j). */
  gap?: number;
  /** `plain`: status screens (BKG-09, VIS-05, PAY-05…08, SUP-05, WAL-11/12 results, ACC-02/07/08) — the footer sits on
   *  the page background, no surface or top border (R4-BKG-2, R5-DS-2); stacked buttons 4 apart (R5-DS-3). */
  footerVariant?: 'bar' | 'plain';
}) {
  const { colors, elevation } = useTheme();
  const insets = useSafeAreaInsets();
  const notice = useContext(ScreenNoticeContext);
  // TopBar `large` (08-platforms): once the serif title has scrolled out, the compact `headline` title fades into a bar.
  const collapsible = !!title && scroll;
  const [titleBottom, setTitleBottom] = useState(Infinity);
  const [collapsed, setCollapsed] = useState(false);
  const barOpacity = useStateFill(collapsed);
  const body = (
    <View style={[styles.column, gap !== undefined && { gap }]}>
      {notice}
      {title || trailing ? (
        <View style={styles.header} onLayout={collapsible ? (e) => setTitleBottom(e.nativeEvent.layout.y + e.nativeEvent.layout.height) : undefined}>
          {title ? (
            <Text variant="displayMd" accessibilityRole="header" style={styles.flex}>
              {title}
            </Text>
          ) : (
            <View style={styles.flex} />
          )}
          {trailing ? <View style={styles.trailing}>{trailing}</View> : null}
        </View>
      ) : null}
      <InScreenContext.Provider value>
        <ScreenNoticeContext.Provider value={null}>{children}</ScreenNoticeContext.Provider>
      </InScreenContext.Provider>
    </View>
  );
  return (
    // With a footer the bar itself absorbs the bottom inset so its surface runs to the screen edge.
    <SafeAreaView edges={[...(topInset ? (['top'] as const) : []), 'left', 'right', ...(tabbed || footer ? [] : (['bottom'] as const))]} style={[styles.flex, { backgroundColor: colors.bg }]}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[styles.scroll, fab ? styles.scrollFab : null]}
          keyboardShouldPersistTaps="handled"
          onScroll={collapsible ? (e) => setCollapsed(e.nativeEvent.contentOffset.y > titleBottom) : undefined}
          scrollEventThrottle={collapsible ? 16 : undefined}
        >
          {body}
        </ScrollView>
      ) : (
        <View style={[styles.flex, styles.scroll, fab ? styles.scrollFab : null]}>{body}</View>
      )}
      {collapsible ? (
        // Hidden from screen readers: the large title stays the one header. Takes touches only while shown.
        <Animated.View
          testID="screen-compact-bar"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          pointerEvents={collapsed ? 'auto' : 'none'}
          style={[styles.compactBar, { top: topInset ? insets.top : 0, backgroundColor: colors.bg, opacity: barOpacity }]}
        >
          <Text variant="headline" numberOfLines={1} style={styles.compactTitle}>
            {title}
          </Text>
        </Animated.View>
      ) : null}
      {fab ? (
        // Bottom inset is added when the Screen itself owns the safe area (not inside the tab navigator).
        <View pointerEvents="box-none" style={[styles.fab, { bottom: space['4'] + (tabbed || footer ? 0 : insets.bottom) }]}>
          <View style={[styles.fabShadow, { backgroundColor: colors.bg }, elevation.overlay]}>{fab}</View>
        </View>
      ) : null}
      {/* Pushed-screen action bar: `.nb-phone__bottom.is-cta` (surface, top border, 12/20 padding). */}
      {footer ? (
        footerVariant === 'plain' ? (
          <View testID="screen-footer" style={[styles.footerPlain, { paddingBottom: space['3'] + (tabbed ? 0 : insets.bottom) }]}>
            {/* Boards stack plain-footer buttons 4 apart (R5-DS-3). */}
            <View style={[styles.column, styles.footerStack]}>{footer}</View>
          </View>
        ) : (
          <View testID="screen-footer" style={[styles.footerBar, { backgroundColor: colors.surface, borderTopColor: colors.line, paddingBottom: space['3'] + (tabbed ? 0 : insets.bottom) }]}>
            <View style={styles.column}>{footer}</View>
          </View>
        )
      ) : null}
    </SafeAreaView>
  );
}

/**
 * Development placeholder for a route a later prompt builds. Visibly not product UI (Sample badge), so a
 * review build can never be mistaken for a finished screen.
 */
export function NotBuiltYet({ screen, prompt }: { screen: string; prompt: string }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.placeholder, { borderColor: colors.lineStrong }]}>
      <SampleBadge />
      <Text variant="headline">{t('placeholder.title')}</Text>
      <Text variant="body" tone="inkMuted">
        {t('placeholder.body', { screen, prompt })}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  placeholder: { gap: space['2'], padding: space['4'], borderRadius: radius.lg, borderWidth: 1.5, borderStyle: 'dashed' },
  scroll: { flexGrow: 1, paddingHorizontal: space['5'], paddingBottom: space['8'] },
  column: { width: '100%', maxWidth: sizes.contentMax, alignSelf: 'center', gap: space['4'] },
  header: { flexDirection: 'row', alignItems: 'center', gap: space['2'], paddingTop: space['2'] },
  trailing: { flexDirection: 'row' },
  scrollFab: { paddingBottom: 120 }, // clears the 56 dp floating button + its 16 dp margins
  fab: { position: 'absolute', right: space['5'], alignItems: 'flex-end' },
  fabShadow: { borderRadius: radius.full },
  footerBar: { borderTopWidth: 1, paddingHorizontal: space['5'], paddingTop: space['3'], paddingBottom: space['3'] },
  footerPlain: { paddingHorizontal: space['5'], paddingTop: space['3'] },
  footerStack: { gap: space['1'] },
  // `.nb-topbar__row` (min-height 52): iOS centres the compact title, Android starts it at the gutter.
  compactBar: { position: 'absolute', left: 0, right: 0, minHeight: sizeLocal.topBar, justifyContent: 'center', paddingHorizontal: space['5'] },
  compactTitle: { textAlign: Platform.OS === 'ios' ? 'center' : 'left' },
  tabbar: { flexDirection: 'row', borderTopWidth: 1, paddingHorizontal: space['1'] },
  tab: { flex: 1, minHeight: sizes.tabbarHeight, alignItems: 'center', justifyContent: 'center', gap: 2 },
  pill: { width: 56, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  // Tab labels are 12/16 like `overline` but not uppercase (web reference `.nb-tab__label`).
  tabLabel: { textTransform: 'none', letterSpacing: 0 },
  tabLabelOff: { fontFamily: fontFamily.sans.medium },
  dot: { position: 'absolute', top: 8, left: '50%', marginLeft: 10, width: 8, height: 8, borderRadius: radius.full },
});
