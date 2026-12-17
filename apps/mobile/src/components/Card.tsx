import { radius, space } from '@nano/design-tokens';
import { Children, type ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from '../theme/Text';
import { Icon, type IconName } from './Icon';
import { FocusPressable, OPACITY_DISABLED, OPACITY_PRESSED_OVERLAY, pressFeedback } from './press';

export interface CardProps {
  /** `surface` for anything people must trust (price, booking, wallet, consent); `tint` for clinic value
   * and offers; `brand` for one hero per screen. Always opaque. */
  tone?: 'surface' | 'tint' | 'brand';
  padded?: boolean;
  children: ReactNode;
  /** Makes the whole card one button; pass `accessibilityLabel` as the summary to announce. */
  onPress?: () => void;
  accessibilityLabel?: string;
  /** Photo card: pressed state is an ink overlay at `opacity-pressed-overlay` over the photo (iOS; Android ripple). */
  photo?: boolean;
  /** Stretch to the height of the row it sits in (equal-height tiles, NF-44). */
  fill?: boolean;
}

export function Card({ tone = 'surface', padded = true, children, onPress, accessibilityLabel, photo, fill }: CardProps) {
  const { colors } = useTheme();
  const base = [
    styles.card,
    {
      backgroundColor: { surface: colors.surface, tint: colors.surfaceTint, brand: colors.surfaceBrand }[tone],
      borderColor: tone === 'surface' ? colors.line : 'transparent',
    },
    padded && styles.padded,
    fill && styles.fill,
  ];
  if (!onPress) {
    return (
      <View style={base} accessible={!!accessibilityLabel} accessibilityLabel={accessibilityLabel}>
        {children}
      </View>
    );
  }
  if (photo) {
    return (
      <FocusPressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        android_ripple={{ color: colors.surfacePressed, foreground: true }}
        style={base}
      >
        {({ pressed }) => (
          <>
            {children}
            {pressed && Platform.OS !== 'android' ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.ink, opacity: OPACITY_PRESSED_OVERLAY }]} /> : null}
          </>
        )}
      </FocusPressable>
    );
  }
  return (
    <FocusPressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      {...pressFeedback(base, { pressedColor: colors.surfacePressed, rippleColor: colors.surfacePressed })}
    >
      {children}
    </FocusPressable>
  );
}

export interface ListRowProps {
  icon?: IconName;
  title: string;
  subtitle?: string;
  value?: string;
  chevron?: boolean;
  /** Leads to an explanation screen — never an instant destructive action. */
  destructive?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  /** Controls at the end of the row (PublishState + "More actions"), outside the row's own press target (R4-STF-7). */
  trailing?: ReactNode;
  /** A multi-select row (NF-18): announced as a checkbox with its state, no navigation chevron. */
  checked?: boolean;
}

export function ListRow({ icon, title, subtitle, value, chevron = true, destructive, disabled, onPress, trailing, checked }: ListRowProps) {
  const { colors } = useTheme();
  const fg = destructive ? colors.danger : colors.ink;
  const content = (
    <>
      {icon ? (
        <View style={[styles.rowIcon, { backgroundColor: colors.surfaceMuted }]}>
          <Icon name={icon} size={20} color={destructive ? colors.danger : colors.ink} />
        </View>
      ) : null}
      <View style={styles.rowText}>
        <Text variant="body" strong style={{ color: fg }}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" tone="inkMuted">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {value ? (
        <Text variant="body" tone="inkMuted" style={styles.value}>
          {value}
        </Text>
      ) : null}
      {onPress && chevron && !trailing && checked === undefined ? <Icon name="caret-right" size={18} tone="inkMuted" /> : null}
    </>
  );
  const base = [styles.row, disabled && { opacity: OPACITY_DISABLED }];
  if (trailing) {
    // The trailing controls stay separate targets so a screen reader reaches "More actions" on its own.
    return (
      <View testID="list-row" style={styles.rowWithTrailing}>
        {onPress ? (
          <FocusPressable
            accessibilityRole="button"
            accessibilityLabel={[title, subtitle, value].filter(Boolean).join(', ')}
            accessibilityState={{ disabled: !!disabled }}
            disabled={disabled}
            onPress={onPress}
            {...pressFeedback([...base, styles.rowMain], { pressedColor: colors.surfacePressed, rippleColor: colors.surfacePressed })}
          >
            {content}
          </FocusPressable>
        ) : (
          <View style={[...base, styles.rowMain]}>{content}</View>
        )}
        <View style={styles.trailing}>{trailing}</View>
      </View>
    );
  }
  if (!onPress && checked === undefined) return <View style={base}>{content}</View>;
  return (
    <FocusPressable
      accessibilityRole={checked === undefined ? 'button' : 'checkbox'}
      accessibilityLabel={[title, subtitle, value].filter(Boolean).join(', ')}
      accessibilityState={checked === undefined ? { disabled: !!disabled } : { checked, disabled: !!disabled || !onPress }}
      disabled={disabled || !onPress}
      onPress={onPress}
      {...pressFeedback(base, { pressedColor: colors.surfacePressed, rippleColor: colors.surfacePressed })}
    >
      {content}
    </FocusPressable>
  );
}

export function ListGroup({ header, footer, children }: { header?: string; footer?: string; children: ReactNode }) {
  const { colors } = useTheme();
  // Nulls and empty arrays drop out; with no rows there is no bordered box at all (R4-DS-7, R4-STF-8).
  const rows = Children.toArray(children);
  if (!rows.length && !header && !footer) return null;
  return (
    <View style={styles.group}>
      {header ? (
        <Text variant="overline" tone="inkMuted" accessibilityRole="header" style={styles.groupPad}>
          {header}
        </Text>
      ) : null}
      {rows.length ? (
        <View testID="list-group-box" style={[styles.groupBox, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          {rows.map((row, i) => (
            <View key={i} style={i > 0 ? { borderTopWidth: 1, borderTopColor: colors.line } : undefined}>
              {row}
            </View>
          ))}
        </View>
      ) : null}
      {footer ? (
        <Text variant="caption" tone="inkMuted" style={styles.groupPad}>
          {footer}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  rowWithTrailing: { flexDirection: 'row', alignItems: 'center' },
  rowMain: { flex: 1 },
  trailing: { flexDirection: 'row', alignItems: 'center', gap: space['2'], paddingRight: space['3'] },
  card: { borderRadius: radius.lg, borderWidth: 1, overflow: 'hidden' },
  padded: { padding: space['4'] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space['3'], minHeight: 56, paddingVertical: space['2'], paddingHorizontal: space['4'] },
  rowIcon: { width: 36, height: 36, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  rowText: { flex: 1, gap: 2 },
  value: { fontVariant: ['tabular-nums'] },
  group: { gap: space['2'] },
  groupPad: { paddingHorizontal: space['4'] },
  groupBox: { borderRadius: radius.md, borderWidth: 1, overflow: 'hidden' },
});
