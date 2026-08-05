/**
 * Design System — Border Radius
 *
 * Premium rounded corners inspired by PlayStation 5 UI.
 */

export const radius = {
  none: 0,
  xs: 2,
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  xl2: 20,
  xl3: 24,
  xl4: 28,
  xl5: 32,
  full: 9999,
} as const;

export type RadiusKey = keyof typeof radius;
