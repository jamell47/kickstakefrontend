/**
 * UI — Button
 *
 * A premium gaming button with multiple variants, sizes, icon support,
 * loading states, and press animations powered by Reanimated.
 */

import React from 'react';
import {
  Pressable,
  StyleSheet,
  ViewStyle,
  TextStyle,
  ActivityIndicator,
  GestureResponderEvent,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, GOLD, RED } from '@/constants/colors';
import { radius } from '@/constants/radius';
import { springConfig } from '@/constants/animations';
import { useTheme } from '@/hooks/use-theme';
import { hapticLight } from '@/lib/haptics';
import { Icon } from './Icon';
import { Text } from './Text';
import type { IconName } from './Icon';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'gold' | 'destructive';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export interface ButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  icon?: IconName;
  iconPosition?: 'left' | 'right';
  loading?: boolean;
  disabled?: boolean;
  haptic?: boolean;
  title: string;
  onPress?: (event: GestureResponderEvent) => void;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

const sizeConfig: Record<ButtonSize, { paddingVertical: number; paddingHorizontal: number; gap: number; fontSize: number }> = {
  xs: { paddingVertical: 4, paddingHorizontal: 10, gap: 4, fontSize: 11 },
  sm: { paddingVertical: 6, paddingHorizontal: 14, gap: 6, fontSize: 13 },
  md: { paddingVertical: 10, paddingHorizontal: 20, gap: 8, fontSize: 14 },
  lg: { paddingVertical: 14, paddingHorizontal: 28, gap: 10, fontSize: 16 },
  xl: { paddingVertical: 18, paddingHorizontal: 36, gap: 12, fontSize: 18 },
};

const iconSizeConfig: Record<ButtonSize, number> = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 20,
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  icon,
  iconPosition = 'left',
  loading = false,
  disabled = false,
  haptic = false,
  title,
  onPress,
  style,
  textStyle,
}) => {
  const theme = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.96, springConfig.gentle);
    if (haptic) hapticLight();
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, springConfig.gentle);
  };

  const textColor = (() => {
    switch (variant) {
      case 'secondary':
      case 'outline':
      case 'ghost':
        return theme.text;
      case 'gold':
        return '#000000';
      case 'destructive':
        return '#FFFFFF';
      default:
        return '#FFFFFF';
    }
  })();

  const gradientColors = (() => {
    switch (variant) {
      case 'primary':
        return [theme.accent, theme.primary] as const;
      case 'gold':
        return [GOLD[400], GOLD[600]] as const;
      case 'destructive':
        return [RED[400], RED[600]] as const;
      default:
        return ['transparent', 'transparent'] as const;
    }
  })();

  const useGradient = variant === 'primary' || variant === 'gold' || variant === 'destructive';
  const s = sizeConfig[size];
  const iconSize = iconSizeConfig[size];
  const baseOpacity = disabled ? 0.5 : 1;

  const containerBase: ViewStyle = {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    paddingVertical: s.paddingVertical,
    paddingHorizontal: s.paddingHorizontal,
    gap: s.gap,
    opacity: baseOpacity,
    alignSelf: fullWidth ? 'stretch' : 'auto',
  };

  const containerVariant: ViewStyle = (() => {
    switch (variant) {
      case 'outline':
        return { backgroundColor: 'transparent', borderWidth: 1, borderColor: theme.border };
      case 'ghost':
        return { backgroundColor: 'transparent' };
      case 'secondary':
        return { backgroundColor: theme.surface };
      case 'gold':
      case 'destructive':
        return { backgroundColor: useGradient ? GOLD[500] : RED[500] };
      default:
        return useGradient ? {} : { backgroundColor: theme.primary };
    }
  })();

  const renderInner = () => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: s.gap }}>
      {loading && (
        <ActivityIndicator
          size="small"
          color={textColor}
          style={{ marginRight: icon ? 0 : 0 }}
        />
      )}
      {!loading && icon && iconPosition === 'left' && (
        <Icon name={icon} size={iconSize} color={textColor} />
      )}
      <Text
        variant="labelLarge"
        weight="semibold"
        style={[{ color: textColor, fontSize: s.fontSize }, textStyle]}
      >
        {title}
      </Text>
      {!loading && icon && iconPosition === 'right' && (
        <Icon name={icon} size={iconSize} color={textColor} />
      )}
    </View>
  );

  const AnimatedInner = () => {
    if (useGradient && !disabled) {
      return (
        <Animated.View style={animatedStyle}>
          <Pressable
            onPress={onPress}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            disabled={disabled || loading}
          >
            <LinearGradient
              colors={gradientColors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[containerBase, containerVariant, { overflow: 'hidden' }, style]}
            >
              {renderInner()}
            </LinearGradient>
          </Pressable>
        </Animated.View>
      );
    }

    return (
      <Animated.View style={animatedStyle}>
        <Pressable
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          disabled={disabled || loading}
          style={[containerBase, containerVariant, style]}
        >
          {renderInner()}
        </Pressable>
      </Animated.View>
    );
  };

  return <AnimatedInner />;
};

const styles = StyleSheet.create({});

export default Button;
