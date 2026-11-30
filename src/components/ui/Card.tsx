/**
 * UI — Card
 *
 * A versatile surface container with gradient, glass, and solid variants.
 * Supports interactive (pressable) cards with Reanimated animations.
 */

import React from 'react';
import {
  View,
  ViewStyle,
  StyleSheet,
  Pressable,
  GestureResponderEvent,
  ColorValue,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '@/constants/colors';
import { radius } from '@/constants/radius';
import { shadows } from '@/constants/shadows';
import { useTheme } from '@/hooks/use-theme';
import { springConfig } from '@/constants/animations';

export type CardVariant = 'solid' | 'glass' | 'gradient' | 'outline' | 'flat';
export type CardPadding = 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export interface CardProps {
  variant?: CardVariant;
  padding?: CardPadding;
  shadow?: keyof typeof shadows;
  borderRadius?: number;
  gradientColors?: readonly [ColorValue, ColorValue, ...ColorValue[]];
  onPress?: (event: GestureResponderEvent) => void;
  pressable?: boolean;
  style?: ViewStyle;
  children?: React.ReactNode;
}

const paddingConfig: Record<CardPadding, number> = {
  none: 0,
  xs: 6,
  sm: 10,
  md: 16,
  lg: 20,
  xl: 28,
};

export const Card: React.FC<CardProps> = ({
  variant = 'solid',
  padding = 'md',
  shadow = 'sm',
  borderRadius,
  gradientColors,
  onPress,
  pressable = false,
  style,
  children,
}) => {
  const theme = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.98, springConfig.gentle);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, springConfig.gentle);
  };

  const r = borderRadius ?? radius.lg;
  const p = paddingConfig[padding];
  const shadowStyle = variant === 'flat' ? {} : shadows[shadow];

  const baseStyle: ViewStyle = {
    borderRadius: r,
    padding: p,
    overflow: variant === 'glass' || variant === 'gradient' ? 'hidden' : 'visible',
    ...shadowStyle,
  };

  const variantStyle: ViewStyle = (() => {
    switch (variant) {
      case 'glass':
        return {
          backgroundColor: theme.glass,
          borderWidth: 1,
          borderColor: theme.border,
        };
      case 'gradient':
        return {};
      case 'outline':
        return {
          backgroundColor: 'transparent',
          borderWidth: 1,
          borderColor: theme.border,
        };
      case 'flat':
        return { backgroundColor: 'transparent' };
      default:
        return { backgroundColor: theme.surface };
    }
  })();

  const combinedStyle = [baseStyle, variantStyle, style] as ViewStyle[];

  if (variant === 'gradient' && gradientColors) {
    const content = <View style={[baseStyle, variantStyle]}>{children}</View>;
    if (pressable && onPress) {
      return (
        <Animated.View style={animatedStyle}>
          <LinearGradient colors={gradientColors} style={combinedStyle}>
            {children}
          </LinearGradient>
        </Animated.View>
      );
    }
    return (
      <LinearGradient colors={gradientColors} style={combinedStyle}>
        {content}
      </LinearGradient>
    );
  }

  if (pressable && onPress) {
    return (
      <Animated.View style={[animatedStyle, { borderRadius: r }]}>
        <Pressable onPress={onPress} onPressIn={handlePressIn} onPressOut={handlePressOut}>
          <View style={combinedStyle}>{children}</View>
        </Pressable>
      </Animated.View>
    );
  }

  return <View style={combinedStyle}>{children}</View>;
};

export default Card;
