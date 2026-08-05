/**
 * UI — Modal
 *
 * A premium modal with backdrop blur, centered content, and
 * Reanimated fade/scale enter animations.
 */

import React, { useEffect } from 'react';
import {
  Modal as RNModal,
  View,
  StyleSheet,
  ViewStyle,
  TouchableOpacity,
  Platform,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { radius } from '@/constants/radius';
import { shadows } from '@/constants/shadows';
import { springConfig, easing, duration } from '@/constants/animations';
import { useTheme } from '@/hooks/use-theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export interface ModalProps {
  visible: boolean;
  onClose?: () => void;
  closeOnBackdropPress?: boolean;
  animationType?: 'fade' | 'scale' | 'slide';
  width?: ViewStyle['width'];
  height?: ViewStyle['height'];
  backgroundColor?: string;
  borderRadius?: number;
  style?: ViewStyle;
  children?: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  visible,
  onClose,
  closeOnBackdropPress = true,
  animationType = 'scale',
  width = '90%',
  height,
  backgroundColor,
  borderRadius,
  style,
  children,
}) => {
  const theme = useTheme();
  const colorScheme = useColorScheme();
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.9);
  const translateY = useSharedValue(50);

  useEffect(() => {
    if (visible) {
      opacity.value = withTiming(1, { duration: duration.fast, easing: easing.standard });
      if (animationType === 'scale') {
        scale.value = withSpring(1, springConfig.gentle);
      } else if (animationType === 'fade') {
        scale.value = withTiming(1, { duration: duration.normal, easing: easing.standard });
      } else {
        translateY.value = withSpring(0, springConfig.gentle);
      }
    } else {
      opacity.value = withTiming(0, { duration: duration.fast, easing: easing.standard });
      scale.value = withTiming(0.9, { duration: duration.fast, easing: easing.standard });
      translateY.value = withTiming(50, { duration: duration.fast, easing: easing.standard });
    }
  }, [visible, animationType]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  const contentStyle = useAnimatedStyle(() => {
    if (animationType === 'slide') {
      return {
        opacity: opacity.value,
        transform: [{ translateY: translateY.value }],
      };
    }
    if (animationType === 'scale') {
      return {
        opacity: opacity.value,
        transform: [{ scale: scale.value }],
      };
    }
    return {
      opacity: opacity.value,
      transform: [{ scale: scale.value }],
    };
  });

  const handleBackdropPress = () => {
    if (closeOnBackdropPress && onClose) {
      runOnJS(onClose)();
    }
  };

  return (
    <RNModal transparent visible={visible} statusBarTranslucent animationType="none">
      <Animated.View style={[styles.backdrop, backdropStyle]}>
        <TouchableOpacity
          activeOpacity={1}
          style={styles.backdropTouchable}
          onPress={handleBackdropPress}
        >
          {Platform.OS === 'ios' || Platform.OS === 'web' ? (
             <BlurView intensity={10} tint={colorScheme === 'dark' ? 'dark' : 'light'} style={styles.blurContainer}>
              <Animated.View
                style={[
                  styles.content,
                  {
                    width,
                    maxHeight: height,
                    backgroundColor: backgroundColor ?? theme.surface,
                    borderRadius: borderRadius ?? radius.xl,
                    ...shadows.xl,
                  },
                  contentStyle,
                  style,
                ]}
              >
                {children}
              </Animated.View>
            </BlurView>
          ) : (
            <View style={[styles.androidOverlay, { backgroundColor: theme.overlay }]}>
              <Animated.View
                style={[
                  styles.content,
                  {
                    width,
                    maxHeight: height,
                    backgroundColor: backgroundColor ?? theme.surface,
                    borderRadius: borderRadius ?? radius.xl,
                    ...shadows.xl,
                  },
                  contentStyle,
                  style,
                ]}
              >
                {children}
              </Animated.View>
            </View>
          )}
        </TouchableOpacity>
      </Animated.View>
    </RNModal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backdropTouchable: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  blurContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  androidOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    overflow: 'hidden',
  },
});

export default Modal;
