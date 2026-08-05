/**
 * Utility — Responsive helpers
 *
 * Screen-dimension helpers for adaptive layouts across mobile,
 * tablet, and web.
 */

import { Dimensions, Platform } from 'react-native';

const { width, height } = Dimensions.get('window');

export const screen = {
  width,
  height,
};

export const isWeb = Platform.OS === 'web';
export const isIOS = Platform.OS === 'ios';
export const isAndroid = Platform.OS === 'android';

export const breakpoints = {
  sm: 360,
  md: 768,
  lg: 1024,
  xl: 1280,
  xxl: 1440,
} as const;

export const isSmallPhone = width < breakpoints.sm;
export const isPhone = width >= breakpoints.sm && width < breakpoints.md;
export const isTablet = width >= breakpoints.md && width < breakpoints.lg;
export const isDesktop = width >= breakpoints.lg;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function scale(size: number): number {
  const scaleFactor = width / 375;
  return Math.round(clamp(size * scaleFactor, size * 0.8, size * 1.5));
}

export function verticalScale(size: number): number {
  const scaleFactor = height / 812;
  return Math.round(clamp(size * scaleFactor, size * 0.8, size * 1.5));
}

export function moderateScale(size: number, factor: number = 0.5): number {
  return Math.round(size + (scale(size) - size) * factor);
}
