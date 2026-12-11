import { focusRing, opacity } from '@nano/design-tokens';
import { forwardRef, useState } from 'react';
import { Platform, Pressable, type PressableProps, type PressableStateCallbackType, type StyleProp, type View, type ViewStyle } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

/** tokens.json `opacity-disabled` (local token, DS-21). Fills and imagery only, never text contrast. */
export const OPACITY_DISABLED = opacity.disabled;
/** Unavailable but still readable (TRT-07 hero photo `opacity: 0.55`; bundle.css `.nb-provider:disabled`). */
export const OPACITY_UNAVAILABLE = 0.55;
/** tokens.json `opacity-pressed-overlay`: ink overlay on pressed photo cards. */
export const OPACITY_PRESSED_OVERLAY = opacity.pressedOverlay;

/**
 * Platform press feedback (guideline 08): Android ripple in `surfacePressed`; iOS swaps the fill to the
 * pressed colour. No scale bounce. Returns props to spread onto a Pressable.
 */
export function pressFeedback(
  base: StyleProp<ViewStyle>,
  { pressedColor, rippleColor, borderless = false }: { pressedColor?: string; rippleColor: string; borderless?: boolean },
): Pick<PressableProps, 'style' | 'android_ripple'> {
  if (Platform.OS === 'android') {
    return { android_ripple: { color: rippleColor, borderless, foreground: true }, style: base };
  }
  return {
    style: ({ pressed }: PressableStateCallbackType) => [base, pressed && pressedColor ? { backgroundColor: pressedColor } : null],
  };
}

/** 48 dp touch target around controls that look smaller (control-sm 36). */
export const hitSlopFor = (visualHeight: number) => {
  const pad = Math.max(0, Math.ceil((48 - visualHeight) / 2));
  return { top: pad, bottom: pad, left: 0, right: 0 };
};

/**
 * tokens.json shadow `focus-ring` (NG-DS-9): while a control has keyboard / switch-access focus it gets a 2 dp ring in
 * the focus colour (violet-600 light, violet-300 dark) 2 dp outside its edge, so the ground shows as the gap.
 */
export function useFocusRing() {
  const { scheme } = useTheme();
  const [focused, setFocused] = useState(false);
  const style: ViewStyle | null = focused
    ? { outlineWidth: focusRing.width, outlineColor: focusRing[scheme].ring, outlineOffset: focusRing.width, outlineStyle: 'solid' }
    : null;
  return { focused, style, onFocus: () => setFocused(true), onBlur: () => setFocused(false) };
}

/** Pressable with the focus ring; drop-in for every tappable control in the design system. */
export const FocusPressable = forwardRef<View, PressableProps>(function FocusPressable({ style, onFocus, onBlur, ...rest }, ref) {
  const ring = useFocusRing();
  return (
    <Pressable
      ref={ref}
      {...rest}
      onFocus={(e) => {
        ring.onFocus();
        onFocus?.(e);
      }}
      onBlur={(e) => {
        ring.onBlur();
        onBlur?.(e);
      }}
      style={typeof style === 'function' ? (state) => [style(state), ring.style] : [style, ring.style]}
    />
  );
});
