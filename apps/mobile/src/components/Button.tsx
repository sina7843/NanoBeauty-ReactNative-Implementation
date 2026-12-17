import { radius, size as sizes, space, type ColorRole } from '@nano/design-tokens';
import { ActivityIndicator, StyleSheet, useWindowDimensions, View, type GestureResponderEvent } from 'react-native';
import { Text } from '../theme/Text';
import { useTheme } from '../theme/ThemeProvider';
import { Icon, type IconName } from './Icon';
import { FocusPressable, hitSlopFor, pressFeedback } from './press';

export interface ButtonProps {
  children: string;
  variant?: 'primary' | 'secondary' | 'tertiary' | 'destructive';
  size?: 'sm' | 'md' | 'lg';
  icon?: IconName;
  iconAfter?: IconName;
  /** Inert, spinner and `loadingLabel` until the server answers. Never shows success by itself. */
  loading?: boolean;
  loadingLabel?: string;
  disabled?: boolean;
  fullWidth?: boolean;
  accessibilityHint?: string;
  /** NF-67: one line, shrunk a little to fit (dialog actions); still wraps under large text so nothing is cut. */
  fit?: boolean;
  onPress?: (e: GestureResponderEvent) => void;
}

const HEIGHT = { sm: sizes.controlSm, md: sizes.controlMd, lg: sizes.controlLg } as const;
const PAD = { sm: space['4'], md: space['6'], lg: space['8'] } as const;

/** One `primary` per screen. Destructive only on the final confirmation, never the first tap. */
export function Button({
  children,
  variant = 'primary',
  size = 'md',
  icon,
  iconAfter,
  loading = false,
  loadingLabel,
  disabled = false,
  fullWidth = false,
  accessibilityHint,
  fit = false,
  onPress,
}: ButtonProps) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const oneLine = fit && fontScale <= 1.3;
  const inert = disabled || loading;
  const showDisabledLook = disabled && !loading;

  const palette = {
    primary: { bg: colors.primary, pressed: colors.primaryPressed, fg: colors.onPrimary, border: 'transparent' },
    secondary: { bg: colors.surface, pressed: colors.surfacePressed, fg: colors.ink, border: colors.lineStrong },
    tertiary: { bg: 'transparent', pressed: colors.surfaceTint, fg: colors.primary, border: 'transparent' },
    destructive: { bg: colors.danger, pressed: colors.danger, fg: colors.onDanger, border: 'transparent' },
  }[variant];
  const bg = showDisabledLook ? (variant === 'tertiary' ? 'transparent' : colors.surfaceMuted) : palette.bg;
  const fg = showDisabledLook ? colors.inkDisabled : palette.fg;
  const iconSize = size === 'sm' ? 16 : 20;

  const base = [
    styles.base,
    {
      minHeight: HEIGHT[size],
      paddingHorizontal: variant === 'tertiary' ? space['3'] : PAD[size],
      backgroundColor: bg,
      borderColor: showDisabledLook ? 'transparent' : palette.border,
    },
    fullWidth && styles.full,
  ];

  return (
    <FocusPressable
      accessibilityRole="button"
      accessibilityLabel={loading && loadingLabel ? loadingLabel : children}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inert, busy: loading }}
      disabled={inert}
      onPress={onPress}
      hitSlop={hitSlopFor(HEIGHT[size])}
      {...pressFeedback(base, { pressedColor: palette.pressed, rippleColor: colors.surfacePressed })}
    >
      {loading ? (
        <ActivityIndicator size="small" color={fg} />
      ) : icon ? (
        <Icon name={icon} size={iconSize} color={fg} />
      ) : null}
      {/* `.nb-btn` is weight 600 at every size: sm keeps label metrics (14/18) in the semibold face (NG-DS-5). */}
      <Text
        variant={size === 'sm' ? 'label' : 'labelLg'}
        strong={size === 'sm'}
        style={[styles.label, { color: fg }]}
        {...(oneLine ? { numberOfLines: 1, adjustsFontSizeToFit: true, minimumFontScale: 0.8 } : {})}
      >
        {loading && loadingLabel ? loadingLabel : children}
      </Text>
      {!loading && iconAfter ? <Icon name={iconAfter} size={iconSize} color={fg} /> : null}
    </FocusPressable>
  );
}

/**
 * `.nb-textlink` (NG-FE-18): caption 600, underlined, left aligned, 24 dp tall; the 48 dp target comes from hitSlop.
 * A link, not a button: use it for "Terms and exclusions", "Resend code", "Use a different number"…
 */
export function TextLink({
  children,
  onPress,
  tone = 'primary',
  disabled,
  accessibilityHint,
}: {
  children: string;
  onPress?: () => void;
  /** `onTint` inside `.nb-credit` panels. */
  tone?: ColorRole;
  disabled?: boolean;
  accessibilityHint?: string;
}) {
  return (
    <FocusPressable
      accessibilityRole="link"
      accessibilityState={{ disabled: !!disabled }}
      accessibilityHint={accessibilityHint}
      disabled={disabled}
      onPress={onPress}
      hitSlop={{ ...hitSlopFor(24), left: 8, right: 8 }}
      style={styles.textLink}
    >
      <Text variant="caption" strong tone={disabled ? 'inkDisabled' : tone} style={styles.underline}>
        {children}
      </Text>
    </FocusPressable>
  );
}

export interface IconButtonProps {
  icon: IconName;
  /** Required accessible name. */
  label: string;
  variant?: 'plain' | 'tonal' | 'outline';
  /** A violet "new" dot; never an unread-marketing count. */
  badge?: boolean;
  disabled?: boolean;
  /** Compact visuals with a 16 dp icon; the 48 dp touch target is kept through hitSlop. `sm` 32 dp (Banner dismiss,
   * DS-19), `search` 36 dp (`.nb-search__clear`, DS-9). */
  size?: 'md' | 'sm' | 'search';
  onPress?: () => void;
}

const COMPACT = { sm: 32, search: 36 } as const;

export function IconButton({ icon, label, variant = 'plain', badge, disabled, size = 'md', onPress }: IconButtonProps) {
  const { colors } = useTheme();
  const base = [
    styles.iconButton,
    size !== 'md' && { width: COMPACT[size], height: COMPACT[size] },
    variant === 'tonal' && { backgroundColor: colors.surfaceMuted },
    variant === 'outline' && { borderWidth: 1.5, borderColor: colors.lineStrong },
  ];
  return (
    <FocusPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      hitSlop={size === 'md' ? undefined : (sizes.touchMin - COMPACT[size]) / 2}
      onPress={onPress}
      {...pressFeedback(base, { pressedColor: colors.surfacePressed, rippleColor: colors.surfacePressed, borderless: true })}
    >
      <Icon name={icon} size={size === 'md' ? 22 : 16} color={disabled ? colors.inkDisabled : colors.ink} />
      {badge ? <View style={[styles.dot, { backgroundColor: colors.primary, borderColor: colors.bg }]} /> : null}
    </FocusPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space['2'],
    borderRadius: radius.full,
    borderWidth: 1.5,
    overflow: 'hidden',
    alignSelf: 'flex-start',
  },
  full: { alignSelf: 'stretch' },
  textLink: { alignSelf: 'flex-start', minHeight: 24, justifyContent: 'center' },
  underline: { textDecorationLine: 'underline' },
  // Labels wrap instead of truncating at large text sizes; the button grows in height.
  label: { textAlign: 'center', flexShrink: 1, paddingVertical: space['2'] },
  iconButton: {
    width: sizes.touchMin,
    height: sizes.touchMin,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  dot: { position: 'absolute', top: 10, right: 11, width: 9, height: 9, borderRadius: radius.full, borderWidth: 2 },
});
