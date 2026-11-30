/**
 * XPBar — animated XP progress bar.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, { useSharedValue, withTiming, Easing } from 'react-native-reanimated';
import { useTheme } from '@/hooks/use-theme';
import { BrandColors, Radius } from '@/constants/theme';

interface XpBarProps {
  level: number;
  xp: number;
  xpToNext: number;
  showLabel?: boolean;
}

export function XpBar({ level, xp, xpToNext, showLabel = true }: XpBarProps) {
  const colors = useTheme();
  const progress = useSharedValue(0);

  React.useEffect(() => {
    const total = xp + xpToNext;
    const pct = total > 0 ? xp / total : 0;
    progress.value = withTiming(Math.min(Math.max(pct, 0), 1), {
      duration: 800,
      easing: Easing.out(Easing.quad),
    });
  }, [xp, xpToNext]);

  return (
    <View style={styles.container}>
      {showLabel && (
        <View style={styles.levelRow}>
          <Text style={[styles.levelText, { color: colors.text }]}>Level {level}</Text>
          <Text style={[styles.xpText, { color: colors.textSecondary }]}>
            {xp.toLocaleString()} / {(xp + xpToNext).toLocaleString()} XP
          </Text>
        </View>
      )}
      <View style={[styles.track, { backgroundColor: colors.backgroundElement }]}>
        <Animated.View
          style={[
            styles.fill,
            {
              backgroundColor: BrandColors.gold,
              width: `${Math.min((xp / (xp + xpToNext)) * 100, 100)}%`,
            },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%' },
  levelRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  levelText: { fontSize: 13, fontWeight: '800' },
  xpText: { fontSize: 11, fontWeight: '600' },
  track: { height: 8, borderRadius: 999, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 999 },
});
