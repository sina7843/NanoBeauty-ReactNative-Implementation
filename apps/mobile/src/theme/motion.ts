import { duration, easing } from '@nano/design-tokens';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing } from 'react-native';

/** Live Reduce Motion (iOS) / Remove animations (Android), including changes while the app is open. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((value) => active && setReduced(value));
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => {
      active = false;
      sub.remove();
    };
  }, []);
  return reduced;
}

const bezier = (curve: readonly [number, number, number, number]) => Easing.bezier(...curve);

export const motion = {
  duration,
  ease: { enter: bezier(easing.enter), exit: bezier(easing.exit), state: bezier(easing.state) },
} as const;

/**
 * R5-DS-4: `transition: background-color var(--duration-state) var(--ease-state)` (tab pill, chip, segment). Returns
 * 0→1 as `on` turns on, for the opacity of a fill layer (native driver; RN can't animate a background colour on it).
 * Reduce Motion: the repo's 80 ms rule (as the Switch).
 */
export function useStateFill(on: boolean): Animated.Value {
  const reduced = useReducedMotion();
  const [value] = useState(() => new Animated.Value(on ? 1 : 0));
  useEffect(() => {
    const anim = Animated.timing(value, { toValue: on ? 1 : 0, duration: reduced ? duration.reduced : duration.state, easing: motion.ease.state, useNativeDriver: true });
    anim.start();
    return () => anim.stop();
  }, [value, on, reduced]);
  return value;
}
