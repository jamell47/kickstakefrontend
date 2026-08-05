/**
 * Design System — Animation Presets
 *
 * Centralized easing, durations, and reusable Spring configs for
 * React Native Reanimated v4+.
 */

import { Easing } from 'react-native-reanimated';

export const easing = {
  standard: Easing.bezier(0.4, 0, 0.2, 1),
  standardAccelerate: Easing.bezier(0.2, 0, 0.2, 1),
  standardDecelerate: Easing.bezier(0, 0, 0, 1),
  emphasized: Easing.bezier(0.2, 0, 0, 1),
  emphasizedAccelerate: Easing.bezier(0.3, 0, 0.4, 1),
  emphasizedDecelerate: Easing.bezier(0.1, 0, 0, 1),
  linear: Easing.linear,
  easeIn: Easing.in(Easing.quad),
  easeOut: Easing.out(Easing.quad),
  easeInOut: Easing.inOut(Easing.quad),
} as const;

export const duration = {
  instant: 0,
  fast: 100,
  normal: 200,
  medium: 300,
  slow: 500,
  slower: 700,
  slowest: 1000,
} as const;

export const springConfig = {
  gentle: { mass: 1, damping: 20, stiffness: 120, overshootClamp: true },
  bouncy: { mass: 1, damping: 10, stiffness: 180, overshootClamp: false },
  snappy: { mass: 1, damping: 25, stiffness: 300, overshootClamp: true },
  wobbly: { mass: 1, damping: 8, stiffness: 170, overshootClamp: false },
} as const;

export const withFadeIn = (delay = 0, dur = duration.normal) => ({
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  transition: { delay, duration: dur, easing: easing.standardDecelerate },
});

export const withSlideUp = (delay = 0, dur = duration.normal) => ({
  initial: { opacity: 0, translateY: 20 },
  animate: { opacity: 1, translateY: 0 },
  transition: { delay, duration: dur, easing: easing.standardDecelerate },
});

export const withScaleIn = (delay = 0, dur = duration.normal) => ({
  initial: { opacity: 0, scale: 0.9 },
  animate: { opacity: 1, scale: 1 },
  transition: { delay, duration: dur, easing: easing.standardDecelerate },
});

export type EasingKey = keyof typeof easing;
export type DurationKey = keyof typeof duration;
export type SpringConfigKey = keyof typeof springConfig;
