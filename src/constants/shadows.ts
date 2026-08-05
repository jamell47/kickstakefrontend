/**
 * Design System — Shadows
 *
 * Platform-aware shadows (iOS/shadowOffset + Android/elevation) and
 * web-compatible drop shadows. Supports light/dark context via color tokens.
 */

import { ViewStyle } from 'react-native';

export interface ShadowConfig {
  shadowColor?: string;
  shadowOffset: { width: number; height: number };
  shadowOpacity: number;
  shadowRadius: number;
  elevation: number;
}

const base: Record<string, ShadowConfig> = {
  sm: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  lg: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 4,
  },
  xl: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
    elevation: 8,
  },
  xl2: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 32,
    elevation: 12,
  },
  xl3: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.24,
    shadowRadius: 40,
    elevation: 20,
  },
  inner: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 1,
  },
  none: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
};

export type ShadowKey = keyof typeof base;

export const shadows: Record<ShadowKey, ViewStyle> = {
  sm: {
    shadowColor: base.sm.shadowColor,
    shadowOffset: base.sm.shadowOffset,
    shadowOpacity: base.sm.shadowOpacity,
    shadowRadius: base.sm.shadowRadius,
    elevation: base.sm.elevation,
  },
  md: {
    shadowColor: base.md.shadowColor,
    shadowOffset: base.md.shadowOffset,
    shadowOpacity: base.md.shadowOpacity,
    shadowRadius: base.md.shadowRadius,
    elevation: base.md.elevation,
  },
  lg: {
    shadowColor: base.lg.shadowColor,
    shadowOffset: base.lg.shadowOffset,
    shadowOpacity: base.lg.shadowOpacity,
    shadowRadius: base.lg.shadowRadius,
    elevation: base.lg.elevation,
  },
  xl: {
    shadowColor: base.xl.shadowColor,
    shadowOffset: base.xl.shadowOffset,
    shadowOpacity: base.xl.shadowOpacity,
    shadowRadius: base.xl.shadowRadius,
    elevation: base.xl.elevation,
  },
  xl2: {
    shadowColor: base.xl2.shadowColor,
    shadowOffset: base.xl2.shadowOffset,
    shadowOpacity: base.xl2.shadowOpacity,
    shadowRadius: base.xl2.shadowRadius,
    elevation: base.xl2.elevation,
  },
  xl3: {
    shadowColor: base.xl3.shadowColor,
    shadowOffset: base.xl3.shadowOffset,
    shadowOpacity: base.xl3.shadowOpacity,
    shadowRadius: base.xl3.shadowRadius,
    elevation: base.xl3.elevation,
  },
  inner: {
    shadowColor: base.inner.shadowColor,
    shadowOffset: base.inner.shadowOffset,
    shadowOpacity: base.inner.shadowOpacity,
    shadowRadius: base.inner.shadowRadius,
    elevation: base.inner.elevation,
  },
  none: {
    shadowColor: base.none.shadowColor,
    shadowOffset: base.none.shadowOffset,
    shadowOpacity: base.none.shadowOpacity,
    shadowRadius: base.none.shadowRadius,
    elevation: base.none.elevation,
  },
};
