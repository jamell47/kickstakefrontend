/**
 * Chip — selectable pill for filters and options.
 */
import { Pressable, StyleSheet, Text, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { BrandColors, Colors, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  style?: ViewStyle;
  icon?: React.ReactNode;
}

export function Chip({ label, selected, onPress, style, icon }: ChipProps) {
  const colors = useTheme();
  const scale = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View style={anim}>
      <Pressable
        onPressIn={() => (scale.value = withSpring(0.95, { damping: 14 }))}
        onPressOut={() => (scale.value = withSpring(1, { damping: 10 }))}
        onPress={onPress}
        style={[
          styles.chip,
          {
            backgroundColor: selected ? colors.primary : colors.backgroundElement,
            borderColor: selected ? colors.primary : colors.border,
          },
          style,
        ]}
      >
        {icon}
        <Text
          style={[
            styles.label,
            { color: selected ? '#FFFFFF' : colors.textSecondary, fontWeight: selected ? '700' : '600' },
          ]}
        >
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radius.round,
    borderWidth: 1.5,
  },
  label: { fontSize: 14 },
});

