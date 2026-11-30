/**
 * UI — NotificationBadge
 *
 * A bell icon with an animated unread count badge.
 * Use this in headers, home screens, and anywhere notifications are accessible.
 */

import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring, withSequence, withDelay } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { BrandColors, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useQuery } from '@tanstack/react-query';
import { notificationsApi } from '@/api';

interface NotificationBadgeProps {
  onPress?: () => void;
  size?: number;
}

export function NotificationBadge({ onPress, size = 22 }: NotificationBadgeProps) {
  const colors = useTheme();

  const { data } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationsApi.list(),
    staleTime: 30_000,
  });

  const notifications = data?.data.notifications ?? [];
  const unread = notifications.filter((n) => !n.read).length;

  const count = useSharedValue(unread);
  const scale = useSharedValue(1);

  useEffect(() => {
    count.value = unread;
    if (unread > 0) {
      scale.value = withSequence(
        withSpring(1.4, { damping: 8, stiffness: 400 }),
        withSpring(1, { damping: 12, stiffness: 300 })
      );
    }
  }, [unread]);

  const badgeStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable onPress={onPress} style={styles.wrap}>
      <Ionicons name="notifications-outline" size={size} color={colors.text} />
      {unread > 0 ? (
        <Animated.View style={[styles.badge, badgeStyle, { backgroundColor: BrandColors.kickstakeRed }]}>
          <Text style={styles.badgeText}>{unread > 99 ? '99+' : unread}</Text>
        </Animated.View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 5,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#0A0A0C',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
    lineHeight: 12,
  },
});
