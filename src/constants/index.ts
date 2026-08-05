/**
 * Design System — Constants Index
 *
 * Barrel export for all design tokens.
 */

export * from './colors';
export * from './typography';
export * from './spacing';
export * from './radius';
export * from './shadows';
export * from './animations';

// Keep backward-compatible exports from the original theme
export {
  Colors,
  BrandColors,
  Radius,
  ErrorBoundary,
  Fonts,
  BottomTabInset,
  MaxContentWidth,
  ThemeColor,
} from '@/constants/theme';
