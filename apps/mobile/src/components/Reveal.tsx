import { useEffect, useMemo, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { motion, useReducedMotion, useStateFill } from '../theme/motion';

/** Reveal timing (guideline 06): normal = rise 8 + fade, `ease-enter`; Reduce Motion = opacity only over 80 ms. */
export function revealTiming(reduced: boolean, speed: 'reveal' | 'state' = 'reveal') {
  return reduced
    ? { duration: motion.duration.reduced, easing: Easing.linear, rise: 0 }
    : { duration: motion.duration[speed], easing: motion.ease.enter, rise: 8 };
}

/**
 * MOT-01…07 `enterStyle`: a block that just appeared settles in (opacity 0→1, translateY 8→0). Give it a `key` that
 * changes with the state it reports (e.g. AsyncStatus state, a filter) so each new result reveals once. It never
 * delays or hides the content's meaning: screen readers get it immediately.
 */
export function Reveal({ children, speed = 'reveal', style }: { children: ReactNode; speed?: 'reveal' | 'state'; style?: StyleProp<ViewStyle> }) {
  const reduced = useReducedMotion();
  const progress = useMemo(() => new Animated.Value(0), []);
  const { duration, easing, rise } = revealTiming(reduced, speed);
  useEffect(() => {
    const anim = Animated.timing(progress, { toValue: 1, duration, easing, useNativeDriver: true });
    anim.start();
    return () => anim.stop();
  }, [progress, duration, easing]);
  const translateY = rise ? progress.interpolate({ inputRange: [0, 1], outputRange: [rise, 0] }) : 0;
  return <Animated.View style={[style, { opacity: progress, transform: [{ translateY }] }]}>{children}</Animated.View>;
}

/**
 * R5-DS-4: a selected fill under a control's content (tab pill, chip, segment) that fades with duration-state /
 * ease-state instead of switching. Render it as the control's first child; it never takes touches.
 */
export function StateFill({ on, color, radius, style }: { on: boolean; color: string; radius: number; style?: StyleProp<ViewStyle> }) {
  const opacity = useStateFill(on);
  return <Animated.View testID="state-fill" pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: color, borderRadius: radius, opacity }, style]} />;
}
