/**
 * TrophyCabinet — displays tournament trophies.
 */
import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useTheme } from '@/hooks/use-theme';
import { BrandColors, Radius } from '@/constants/theme';
import type { TournamentTrophy } from '@/api/types';

interface TrophyCabinetProps {
  trophies: TournamentTrophy[];
  emptyText?: string;
}

export function TrophyCabinet({ trophies, emptyText = 'No trophies yet. Win tournaments to earn trophies!' }: TrophyCabinetProps) {
  const colors = useTheme();

  if (!trophies.length) {
    return (
      <View style={[styles.empty, { backgroundColor: colors.backgroundElement }]}>
        <Text style={styles.emptyIcon}>🏆</Text>
        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>{emptyText}</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.grid}>
      {trophies.map((t) => (
        <View key={t.id} style={[styles.card, { backgroundColor: colors.backgroundElement }]}>
          <View style={styles.header}>
            <Text style={styles.trophyIcon}>
              {t.placement === 1 ? '🏆' : t.placement === 2 ? '🥈' : t.placement === 3 ? '🥉' : '🎯'}
            </Text>
            <View style={[styles.placementBadge, { backgroundColor: BrandColors.gold + '22' }]}>
              <Text style={[styles.placementText, { color: BrandColors.gold }]}>#{t.placement}</Text>
            </View>
          </View>
          <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>{t.tournamentName}</Text>
          <Text style={[styles.prize, { color: BrandColors.greenLight }]}>KES {t.prize.toLocaleString()}</Text>
          <Text style={[styles.meta, { color: colors.textSecondary }]}>
            {t.participants} participants · {new Date(t.wonAt).toLocaleDateString()}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: { width: '48%', borderRadius: Radius.lg, padding: 12, gap: 4 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  trophyIcon: { fontSize: 32 },
  placementBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  placementText: { fontSize: 12, fontWeight: '900' },
  name: { fontSize: 13, fontWeight: '800' },
  prize: { fontSize: 14, fontWeight: '900', marginTop: 2 },
  meta: { fontSize: 10, fontWeight: '600', marginTop: 2 },
  empty: { padding: 32, borderRadius: Radius.lg, alignItems: 'center', gap: 8 },
  emptyIcon: { fontSize: 40 },
  emptyText: { fontSize: 13, fontWeight: '600', textAlign: 'center' },
});
