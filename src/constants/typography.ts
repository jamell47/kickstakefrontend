/**
 * Design System — Typography
 *
 * Premium gaming typography inspired by PlayStation 5, EA FC Ultimate Team,
 * and modern fintech. All sizes use PascalCase for semantic clarity.
 */

import { TextStyle } from 'react-native';

export interface TypographyVariant {
  fontSize: number;
  lineHeight: number;
  letterSpacing?: number;
  fontWeight: TextStyle['fontWeight'];
}

export interface TypographyScale {
  displayLarge: TypographyVariant;
  displayMedium: TypographyVariant;
  displaySmall: TypographyVariant;
  heading1: TypographyVariant;
  heading2: TypographyVariant;
  heading3: TypographyVariant;
  heading4: TypographyVariant;
  bodyLarge: TypographyVariant;
  bodyMedium: TypographyVariant;
  bodySmall: TypographyVariant;
  labelLarge: TypographyVariant;
  labelMedium: TypographyVariant;
  labelSmall: TypographyVariant;
  captionLarge: TypographyVariant;
  captionMedium: TypographyVariant;
  captionSmall: TypographyVariant;
  overline: TypographyVariant;
}

export const typography: TypographyScale = {
  displayLarge: { fontSize: 52, lineHeight: 60, fontWeight: '800', letterSpacing: -1.5 },
  displayMedium: { fontSize: 44, lineHeight: 52, fontWeight: '800', letterSpacing: -1 },
  displaySmall: { fontSize: 36, lineHeight: 44, fontWeight: '700', letterSpacing: -0.5 },
  heading1: { fontSize: 32, lineHeight: 40, fontWeight: '700', letterSpacing: -0.5 },
  heading2: { fontSize: 28, lineHeight: 36, fontWeight: '600', letterSpacing: -0.25 },
  heading3: { fontSize: 24, lineHeight: 32, fontWeight: '600' },
  heading4: { fontSize: 20, lineHeight: 28, fontWeight: '600' },
  bodyLarge: { fontSize: 18, lineHeight: 26, fontWeight: '400' },
  bodyMedium: { fontSize: 16, lineHeight: 24, fontWeight: '400' },
  bodySmall: { fontSize: 14, lineHeight: 20, fontWeight: '400' },
  labelLarge: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  labelMedium: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  labelSmall: { fontSize: 12, lineHeight: 16, fontWeight: '600' },
  captionLarge: { fontSize: 14, lineHeight: 18, fontWeight: '400' },
  captionMedium: { fontSize: 12, lineHeight: 16, fontWeight: '400' },
  captionSmall: { fontSize: 10, lineHeight: 14, fontWeight: '400' },
  overline: { fontSize: 10, lineHeight: 14, fontWeight: '600', letterSpacing: 1 },
};

export type TypographyVariantName = keyof TypographyScale;
