/**
 * Design System — Theme
 *
 * Premium gaming theme combining the new design token palette with
 * the original token exports for backward compatibility.
 */

import '@/global.css';

import React, { Component, type ReactNode } from 'react';
import { Platform, Text } from 'react-native';
import { colors } from '@/constants/colors';
import { typography } from '@/constants/typography';
import { spacing } from '@/constants/spacing';
import { radius } from '@/constants/radius';
import { shadows } from '@/constants/shadows';
import { duration, easing, springConfig } from '@/constants/animations';

// ─── Brand colors (static palette, backward compatible) ───────
export const BrandColors = {
  royalBlue: colors.dark.primaryHover, // #6366F1
  royalBlueLight: colors.dark.accent, // #8585FF-ish
  navy: colors.dark.background, // #0F172A
  navyLighter: colors.dark.surface, // #1E293B
  gold: colors.light.gold, // #FFB300
  green: colors.light.green, // #10B981
  greenLight: colors.light.success, // #10B981
  red: colors.light.red, // #EF4444
  gray: colors.light.textTertiary, // #94A3B8
  grayLight: colors.light.textSecondary, // #475569
  black: '#000000',
} as const;

// ─── Semantic color object (backward compatible) ──────────────
export const Colors = {
  light: {
    text: colors.light.text,
    background: colors.light.background,
    backgroundSecondary: colors.light.backgroundSecondary,
    backgroundElement: colors.light.surfaceSecondary,
    backgroundSelected: colors.light.surface,
    surface: colors.light.surface,
    surfaceSecondary: colors.light.surfaceSecondary,
    textSecondary: colors.light.textSecondary,
    textTertiary: colors.light.textTertiary,
    border: colors.light.border,
    borderStrong: colors.light.borderStrong,
    primary: colors.light.primary,
    accent: colors.light.accent,
    gold: colors.light.gold,
    green: colors.light.green,
    red: colors.light.red,
    success: colors.light.success,
    warning: colors.light.warning,
    error: colors.light.error,
    glass: colors.light.glass,
    overlay: colors.light.overlay,
  },
  dark: {
    text: colors.dark.text,
    background: colors.dark.background,
    backgroundSecondary: colors.dark.backgroundSecondary,
    backgroundElement: colors.dark.surface,
    backgroundSelected: colors.dark.surfaceSecondary,
    surface: colors.dark.surface,
    surfaceSecondary: colors.dark.surfaceSecondary,
    textSecondary: colors.dark.textSecondary,
    textTertiary: colors.dark.textTertiary,
    border: colors.dark.border,
    borderStrong: colors.dark.borderStrong,
    primary: colors.dark.primary,
    accent: colors.dark.accent,
    gold: colors.dark.gold,
    green: colors.dark.green,
    red: colors.dark.red,
    success: colors.dark.success,
    warning: colors.dark.warning,
    error: colors.dark.error,
    glass: colors.dark.glass,
    overlay: colors.dark.overlay,
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

// ─── Fonts ────────────────────────────────────────────────────
export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

// ─── Spacing ──────────────────────────────────────────────────
export { spacing as Spacing };
export type { SpacingKey } from '@/constants/spacing';

// ─── Border Radius (PascalCase alias, backward compatible) ────
export const Radius = radius;
export type { RadiusKey } from '@/constants/radius';

// ─── ErrorBoundary (backward compatible) ──────────────────────
interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: unknown) {
    console.error('ErrorBoundary caught an error:', error, info);
  }
}

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;

// ─── Re-export full design tokens ─────────────────────────────
export { colors };
export { typography };
export { radius };
export { shadows };
export { duration, easing, springConfig };

export type { TypographyVariantName } from '@/constants/typography';
export type { ShadowKey } from '@/constants/shadows';
export type { EasingKey, DurationKey, SpringConfigKey } from '@/constants/animations';

// ─── Default export ───────────────────────────────────────────
const theme = {
  colors,
  typography,
  spacing,
  radius,
  shadows,
  duration,
  easing,
  springConfig,
  Colors,
  Fonts,
};

export default theme;
