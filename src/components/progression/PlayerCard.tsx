/**
 * PlayerCard — compact player info used in match cards, brackets, chat, leaderboards.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@/hooks/use-theme';
import { BrandColors, Radius } from '@/constants/theme';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { XpBar } from './XpBar';
import type { ActiveTitle, ActiveBanner, ActiveFrame, PlayerLevel } from '@/api/types';

interface PlayerCardProps {
  username: string;
  avatarUrl?: string | null;
  avatarId?: string | null;
  title?: ActiveTitle | null;
  level?: PlayerLevel | null;
  banner?: ActiveBanner | null;
  frame?: ActiveFrame | null;
  winStreak?: number;
  tournamentWins?: number;
  size?: 'sm' | 'md' | 'lg';
}

export function PlayerCard({ username, avatarUrl, avatarId, title, level, banner, frame, winStreak, tournamentWins, size = 'md' }: PlayerCardProps) {
  const colors = useTheme();
  const avatarSize = size === 'lg' ? 'xl' : size === 'md' ? 'lg' : 'md';

  return (
    <View style={[styles.container, { backgroundColor: colors.backgroundElement }]}>
      <View style={styles.topRow}>
        <View style={styles.avatarRow}>
          <Avatar source={avatarUrl ?? undefined} avatarId={avatarId} size={avatarSize} />
          {frame && <View style={[styles.frame, { borderColor: BrandColors.gold }]} />}
        </View>
        <View style={styles.info}>
          <View style={styles.nameRow}>
            <Text style={[styles.username, { color: colors.text }]} numberOfLines={1}>
              {title?.icon ? `${title.icon} ` : ''}{username}
            </Text>
          </View>
          {title && (
            <Text style={[styles.title, { color: colors.textSecondary }]} numberOfLines={1}>
              "{title.name}"
            </Text>
          )}
          {level && <XpBar level={level.level} xp={level.xp} xpToNext={level.xpToNext} showLabel={size !== 'sm'} />}
        </View>
      </View>
      <View style={styles.badgesRow}>
        {banner && <Badge label={banner.name} tone="gold" />}
        {winStreak !== undefined && winStreak > 0 && (
          <Badge label={`${winStreak} Win Streak`} tone="red" />
        )}
        {tournamentWins !== undefined && tournamentWins > 0 && (
          <Badge label={`${tournamentWins} Tournament Wins`} tone="blue" />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { borderRadius: 12, padding: 10, gap: 8 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatarRow: { position: 'relative' },
  frame: { position: 'absolute', top: -2, left: -2, right: -2, bottom: -2, borderRadius: 999, borderWidth: 2 },
  info: { flex: 1, gap: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  username: { fontSize: 14, fontWeight: '800' },
  title: { fontSize: 11, fontStyle: 'italic', fontWeight: '600' },
  badgesRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
});
