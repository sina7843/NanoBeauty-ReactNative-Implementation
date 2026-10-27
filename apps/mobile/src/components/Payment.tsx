import { radius, space } from '@nano/design-tokens';
import { StyleSheet, View } from 'react-native';
import { t } from '../i18n';
import { centsExact } from '../payments/queries';
import { Text } from '../theme/Text';
import { useTheme } from '../theme/ThemeProvider';
import { Icon, type IconName } from './Icon';
import { FocusPressable } from './press';

const METHOD_ICON: Record<string, IconName> = { card: 'credit-card', debit: 'credit-card', klarna: 'receipt', affirm: 'receipt' };

/**
 * `.nb-pay` radio row (PAY-01): selected = primary 2 px border on a tint fill with a ring radio; unavailable =
 * muted surface with a prohibit icon (not a faded row, so the reason text keeps its contrast).
 */
export function PaymentMethodRow({
  method,
  label,
  detail,
  state = 'available',
  selected,
  onPress,
}: {
  /** card, debit, klarna, affirm ... drives the icon. */
  method: string;
  label: string;
  detail?: string | null;
  state?: 'available' | 'unavailable';
  selected?: boolean;
  onPress?: () => void;
}) {
  const { colors } = useTheme();
  const unavailable = state === 'unavailable';
  return (
    <FocusPressable
      accessibilityRole="radio"
      accessibilityState={{ checked: !!selected, disabled: unavailable }}
      accessibilityLabel={[label, detail].filter(Boolean).join(', ')}
      disabled={unavailable}
      onPress={onPress}
      android_ripple={{ color: colors.surfacePressed, foreground: true }}
      style={[
        styles.row,
        {
          backgroundColor: unavailable ? colors.surfaceMuted : selected ? colors.surfaceTint : colors.surface,
          borderColor: selected ? colors.primary : colors.line,
          borderWidth: selected ? 2 : 1.5,
        },
      ]}
    >
      <View style={[styles.icon, { backgroundColor: colors.surfaceMuted }]}>
        <Icon name={METHOD_ICON[method] ?? 'credit-card'} size={20} />
      </View>
      <View style={styles.text}>
        <Text variant="body" strong tone={unavailable ? 'inkMuted' : 'ink'}>
          {label}
        </Text>
        {detail ? (
          <Text variant="caption" tone="inkMuted">
            {detail}
          </Text>
        ) : null}
      </View>
      {unavailable ? (
        <Icon name="prohibit" size={18} tone="inkMuted" />
      ) : (
        <View style={[styles.radio, selected ? { borderWidth: 7, borderColor: colors.primary } : { borderWidth: 2, borderColor: colors.lineStrong }, { backgroundColor: colors.surface }]} />
      )}
    </FocusPressable>
  );
}

/**
 * PAY-01 / PAY-02 order summary on the page background (NG-WP-other c): overline kind ("Package" / "Gift card"),
 * display-md amount with cents as on the boards ("$1,200.00", R4-PAY-5), caption muted ("SQT Bio-Microneedling · 4 sessions", "For Sara · sent by text").
 */
export function OrderSummary({ kind, amountCents, caption }: { kind: string; amountCents: number; caption: string }) {
  return (
    <View style={styles.summary} accessible accessibilityLabel={`${kind}, ${centsExact(amountCents)}, ${caption}`}>
      <Text variant="overline" tone="inkMuted">
        {kind}
      </Text>
      <Text variant="displayMd">{centsExact(amountCents)}</Text>
      <Text variant="caption" tone="inkMuted">
        {caption}
      </Text>
    </View>
  );
}

/**
 * nb-provider radio row (WAL-07 packages, WAL-12 balances; NG-WP-other b): no leading icon, title body-strong +
 * caption muted, optional trailing value (body-strong, tabular), then the ring radio. Selected = 2 px primary border
 * on the tint fill with a 7 px primary ring; disabled rows sit at 0.55 opacity.
 */
export function OptionRow({
  title,
  caption,
  value,
  selected,
  disabled,
  onPress,
}: {
  title: string;
  caption?: string | null;
  value?: string | null;
  selected?: boolean;
  disabled?: boolean;
  onPress?: () => void;
}) {
  const { colors } = useTheme();
  return (
    <FocusPressable
      accessibilityRole="radio"
      accessibilityState={{ checked: !!selected, disabled: !!disabled }}
      accessibilityLabel={[title, caption, value].filter(Boolean).join(', ')}
      disabled={disabled}
      onPress={onPress}
      android_ripple={{ color: colors.surfacePressed, foreground: true }}
      style={[
        styles.row,
        { backgroundColor: selected ? colors.surfaceTint : colors.surface, borderColor: selected ? colors.primary : colors.line, borderWidth: selected ? 2 : 1.5 },
        disabled && styles.disabled,
      ]}
    >
      <View style={styles.text}>
        <Text variant="body" strong>
          {title}
        </Text>
        {caption ? (
          <Text variant="caption" tone="inkMuted">
            {caption}
          </Text>
        ) : null}
      </View>
      {value ? (
        <Text variant="body" strong style={styles.tabular}>
          {value}
        </Text>
      ) : null}
      <View testID="option-radio" style={[styles.radio, selected ? { borderWidth: 7, borderColor: colors.primary } : { borderWidth: 2, borderColor: colors.lineStrong }, { backgroundColor: colors.surface }]} />
    </FocusPressable>
  );
}

/**
 * Apple Pay / Google Pay button (`.nb-wpay`): black, logo + label, full width, 48 dp, inverted in dark mode. The
 * caller decides availability from the device and the server; an unavailable button is dimmed and inert.
 */
export function WalletPayButton({
  type = 'apple',
  state = 'available',
  label,
  loading,
  onPress,
}: {
  type?: 'apple' | 'google';
  state?: 'available' | 'unavailable';
  label?: string;
  loading?: boolean;
  onPress?: () => void;
}) {
  const { scheme } = useTheme();
  const unavailable = state === 'unavailable';
  const bg = scheme === 'dark' ? '#FFFFFF' : '#000000';
  const fg = scheme === 'dark' ? '#000000' : '#FFFFFF';
  const name = t(type === 'apple' ? 'payui.applePay' : 'payui.googlePay');
  return (
    <FocusPressable
      accessibilityRole="button"
      accessibilityLabel={unavailable ? `${name}, ${t('payui.unavailable')}` : name}
      accessibilityState={{ disabled: unavailable || !!loading, busy: !!loading }}
      disabled={unavailable || loading}
      onPress={onPress}
      style={[styles.wpay, { backgroundColor: bg, borderColor: bg }, (unavailable || loading) && { opacity: 0.45 }]}
    >
      <Icon name={type === 'apple' ? 'apple-logo' : 'google-logo'} size={20} color={fg} />
      <Text variant="labelLg" style={{ color: fg, fontSize: 18, lineHeight: 22 }}>
        {label ?? t('payui.walletPay')}
      </Text>
    </FocusPressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space['3'], width: '100%', minHeight: 64, paddingVertical: space['3'], paddingHorizontal: space['4'], borderRadius: radius.md, overflow: 'hidden' },
  icon: { width: 36, height: 36, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: 2 },
  radio: { width: 22, height: 22, borderRadius: radius.full },
  disabled: { opacity: 0.55 },
  summary: { gap: space['1'] },
  tabular: { fontVariant: ['tabular-nums'] },
  wpay: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, width: '100%', height: 48, borderRadius: radius.full, borderWidth: 1 },
});
