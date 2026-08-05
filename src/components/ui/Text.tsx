/**
 * UI — Text
 *
 * A Typography component that maps semantic variant names to the
 * design system's typography scale. Theme-aware colors and
 * dark-mode support built-in.
 */

import React from 'react';
import { Text as RNText, TextStyle, StyleProp } from 'react-native';
import { typography } from '@/constants/typography';
import { useTheme } from '@/hooks/use-theme';
import type { TypographyVariantName } from '@/constants/typography';

export interface TextProps {
  variant?: TypographyVariantName;
  color?: 'primary' | 'secondary' | 'tertiary' | 'accent' | 'gold' | 'green' | 'red' | 'inherit';
  align?: 'left' | 'center' | 'right' | 'justify';
  weight?: 'normal' | 'medium' | 'semibold' | 'bold';
  italic?: boolean;
  numberOfLines?: number;
  style?: StyleProp<TextStyle>;
  children: React.ReactNode;
}

const weightMap: Record<NonNullable<TextProps['weight']>, TextStyle['fontWeight']> = {
  normal: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
};

export const Text: React.FC<TextProps> = ({
  variant = 'bodyMedium',
  color = 'primary',
  align = 'left',
  weight,
  italic = false,
  numberOfLines,
  style,
  children,
  ...rest
}) => {
  const theme = useTheme();

  const colorMap: Record<NonNullable<TextProps['color']>, string> = {
    primary: theme.text,
    secondary: theme.textSecondary,
    tertiary: theme.textTertiary,
    accent: theme.accent,
    gold: theme.gold,
    green: theme.green,
    red: theme.red,
    inherit: 'inherit',
  };

  const baseStyle: TextStyle = {
    fontSize: typography[variant].fontSize,
    lineHeight: typography[variant].lineHeight,
    letterSpacing: typography[variant].letterSpacing ?? 0,
    fontWeight: weight ? weightMap[weight] : typography[variant].fontWeight,
    color: colorMap[color],
    textAlign: align,
    fontStyle: italic ? 'italic' : 'normal',
  };

  return (
    <RNText
      style={[baseStyle, style]}
      numberOfLines={numberOfLines}
      {...rest}
    >
      {children}
    </RNText>
  );
};

export default Text;
