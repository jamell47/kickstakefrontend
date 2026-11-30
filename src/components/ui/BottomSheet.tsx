/**
 * UI — BottomSheet
 *
 * A bottom sheet with pan gesture drag-to-dismiss, snap points,
 * backdrop blur, and Reanimated animations. Uses react-native-gesture-handler
 * and react-native-reanimated for native-performance gestures.
 */

import React, { useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ViewStyle,
  Platform,
  Dimensions,
  Pressable,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { BlurView } from 'expo-blur';
import { radius } from '@/constants/radius';
import { shadows } from '@/constants/shadows';
import { springConfig, easing, duration } from '@/constants/animations';
import { useTheme } from '@/hooks/use-theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export type SheetSnap = 'full' | 'half' | 'medium' | 'fit';

export interface BottomSheetProps {
  visible: boolean;
  onClose?: () => void;
  snapPoint?: SheetSnap;
  maxHeight?: number;
  backgroundColor?: string;
  borderTopLeftRadius?: number;
  borderTopRightRadius?: number;
  style?: ViewStyle;
  children?: React.ReactNode;
  showDragIndicator?: boolean;
  closeOnBackdropPress?: boolean;
}

const snapHeightMap: Record<SheetSnap, (h: number) => number> = {
  full: (h) => h,
  half: (h) => h * 0.5,
  medium: (h) => h * 0.35,
  fit: (h) => undefined as unknown as number,
};

export const BottomSheet: React.FC<BottomSheetProps> = ({
  visible,
  onClose,
  snapPoint = 'medium',
  maxHeight,
  backgroundColor,
  borderTopLeftRadius,
  borderTopRightRadius,
  style,
  children,
  showDragIndicator = true,
  closeOnBackdropPress = true,
}) => {
  const theme = useTheme();
  const colorScheme = useColorScheme();
  const translateY = useSharedValue(0);
  const backdropOpacity = useSharedValue(0);

  const targetHeight = maxHeight ?? snapHeightMap[snapPoint](SCREEN_HEIGHT);
  const isFit = snapPoint === 'fit' && !maxHeight;

  useEffect(() => {
    if (visible) {
      translateY.value = withSpring(0, springConfig.gentle);
      backdropOpacity.value = withTiming(1, { duration: duration.fast, easing: easing.standard });
    } else {
      const offscreen = isFit ? SCREEN_HEIGHT : SCREEN_HEIGHT;
      translateY.value = withSpring(offscreen, springConfig.gentle);
      backdropOpacity.value = withTiming(0, { duration: duration.fast, easing: easing.standard });
    }
  }, [visible, snapPoint, maxHeight, isFit]);

  const pan = Gesture.Pan()
    .onStart(() => {
      translateY.value = withSpring(translateY.value, springConfig.gentle);
    })
    .onUpdate((event) => {
      if (event.translationY < 0) {
        translateY.value = event.translationY;
      } else {
        translateY.value = event.translationY * 0.5;
      }
    })
    .onEnd((event: any) => {
      const shouldClose =
        event.translationY > 80 ||
        (event.velocityY > 3 && event.translationY > 0);

      if (shouldClose) {
        runOnJS(handleClose)();
      } else {
        translateY.value = withSpring(0, springConfig.gentle);
      }
    });

  const handleClose = useCallback(() => {
    if (onClose) {
      onClose();
    }
  }, [onClose]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const contentStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  if (!visible) {
    return null;
  }

  return (
    <View style={styles.container}>
      <Animated.View style={[StyleSheet.absoluteFill, backdropStyle]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={closeOnBackdropPress ? handleClose : undefined}
        />
      </Animated.View>

      <GestureDetector gesture={pan}>
        <Animated.View
          style={[
            styles.sheet,
            {
              maxHeight: isFit ? 'auto' : targetHeight,
              backgroundColor: backgroundColor ?? theme.surface,
              borderTopLeftRadius: borderTopLeftRadius ?? radius.xl,
              borderTopRightRadius: borderTopRightRadius ?? radius.xl,
              ...shadows.xl2,
            },
            contentStyle,
            style,
          ]}
        >
          {showDragIndicator && (
            <View style={[styles.dragIndicator, { backgroundColor: theme.border }]} />
          )}
          <View
            style={{
              borderTopLeftRadius: borderTopLeftRadius ?? radius.xl,
              borderTopRightRadius: borderTopRightRadius ?? radius.xl,
              overflow: 'hidden',
            }}
          >
            {children}
          </View>
        </Animated.View>
      </GestureDetector>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'flex-end',
  },
  sheet: {
    width: '100%',
    overflow: 'hidden',
  },
  dragIndicator: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 8,
    marginBottom: 4,
  },
});

export default BottomSheet;
