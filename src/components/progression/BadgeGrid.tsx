/**
 * BadgeGrid — displays earned badges in a responsive grid.
 */
import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useTheme } from '@/hooks/use-theme';
import { BrandColors, Radius } from '@/constants/theme';
import type { PlayerBadge } from '@/api/types';

interface BadgeGridProps {
  badges: PlayerBadge[];
  emptyText?: string;
}

const RARITY_COLOR: Record<string, string> = {
  COMMON: '#9CA3AF',
  UNCOMMON: '#10B981',
  RARE: '#3B82F6',
  EPIC: '#A855F7',
  LEGENDARY: '#F59E0B',
  LIMITED: '#EF4444',
};

export function BadgeGrid({ badges, emptyText = 'No badges earned yet' }: BadgeGridProps) {
  const colors = useTheme();

  if (!badges.length) {
    return (
      <View style={[styles.empty, { backgroundColor: colors.backgroundElement }]}>
        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>{emptyText}</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.grid}>
      {badges.map((b) => (
        <View key={b.id} style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: RARITY_COLOR[b.rarity] || colors.border }]}>
          <Text style={styles.icon}>{b.icon}</Text>
          <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>{b.name}</Text>
          <Text style={[styles.desc, { color: colors.textSecondary }]} numberOfLines={2}>{b.description}</Text>
          <Text style={[styles.date, { color: colors.textSecondary }]}>
            {new Date(b.earnedAt).toLocaleDateString()}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: { width: '48%', borderRadius: Radius.lg, padding: 12, gap: 4, borderWidth: 1 },
  icon: { fontSize: 28 },
  name: { fontSize: 13, fontWeight: '800' },
  desc: { fontSize: 11, fontWeight: '500' },
  date: { fontSize: 10, fontWeight: '600', marginTop: 4 },
  empty: { padding: 24, borderRadius: Radius.lg, alignItems: 'center' },
  emptyText: { fontSize: 13, fontWeight: '600' },
});
