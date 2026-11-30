/**
 * Leaderboard — top players by multiple metrics with podium for top 3.
 */
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { BrandColors, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { progressionApi } from '@/api';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Loader } from '@/components/ui/Loader';
import { XpBar } from '@/components/progression/XpBar';
import type { LeaderboardEntry } from '@/api/types';

type Metric = 'tournament_wins' | 'earnings' | 'xp' | 'level' | 'wins' | 'win_rate' | 'streak' | 'activity';
type Period = 'WEEKLY' | 'MONTHLY' | 'YEARLY' | 'ALL_TIME';

const METRICS: { key: Metric; label: string }[] = [
  { key: 'xp', label: 'Most XP' },
  { key: 'level', label: 'Highest Level' },
  { key: 'wins', label: 'Most Wins' },
  { key: 'tournament_wins', label: 'Tournament Champs' },
  { key: 'earnings', label: 'Highest Earnings' },
  { key: 'win_rate', label: 'Best Win Rate' },
  { key: 'streak', label: 'Longest Streak' },
  { key: 'activity', label: 'Most Active' },
];

function Podium({ entries }: { entries: LeaderboardEntry[] }) {
  const colors = useTheme();
  const top = entries.slice(0, 3);
  if (top.length === 0) return null;

  const order = [1, 0, 2];
  const heights = [120, 100, 80];
  const medals = { 1: BrandColors.gold, 2: '#C0C0C0', 3: '#CD7F32' } as const;

  return (
    <View style={styles.podium}>
      {order.map((idx) => {
        const entry = top[idx];
        if (!entry) return null;
        return (
          <Animated.View key={entry.id} entering={FadeInUp.duration(500).delay(idx * 80)} style={styles.podiumItem}>
            <Avatar username={entry.username} uri={entry.avatarUrl} avatarId={entry.avatarId} size="lg" />
            <Text style={[styles.podiumName, { color: colors.text }]} numberOfLines={1}>
              {entry.title?.icon ? `${entry.title.icon} ` : ''}{entry.username}
            </Text>
            <Text style={[styles.podiumValue, { color: BrandColors.gold }]}>
              {entry.value.toLocaleString()}
            </Text>
            <View style={[styles.medal, { backgroundColor: medals[idx as 1 | 2 | 3] }]}>
              <Text style={styles.medalText}>{idx + 1}</Text>
            </View>
          </Animated.View>
        );
      })}
    </View>
  );
}

export default function LeaderboardScreen() {
  const colors = useTheme();
  const [metric, setMetric] = useState<Metric>('xp');
  const [period, setPeriod] = useState<Period>('ALL_TIME');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['leaderboard', metric, period],
    queryFn: () => progressionApi.getLeaderboard(metric, period, 100),
  });

  const entries = (data?.data?.data ?? []) as LeaderboardEntry[];

  return (
    <Screen header={<Header title="Leaderboard" subtitle="Global rankings" />}>
      <View style={styles.controls}>
        <View style={styles.metricRow}>
          {METRICS.map((m) => (
            <Pressable key={m.key} onPress={() => setMetric(m.key)}>
              <Badge label={m.label} tone={metric === m.key ? 'gold' : 'neutral'} />
            </Pressable>
          ))}
        </View>
        <View style={styles.periodRow}>
          {(['WEEKLY', 'MONTHLY', 'YEARLY', 'ALL_TIME'] as Period[]).map((p) => (
            <Pressable key={p} onPress={() => setPeriod(p)}>
              <Badge label={p.replace('_', ' ')} tone={period === p ? 'blue' : 'neutral'} />
            </Pressable>
          ))}
        </View>
      </View>

      {isLoading ? (
        <Loader text="Loading rankings..." />
      ) : isError ? (
        <EmptyState
          icon={<Ionicons name="cloud-offline-outline" size={36} color={colors.textSecondary} />}
          title="Couldn't load leaderboard"
          message="Check your connection."
          action={
            <Pressable onPress={() => refetch()}>
              <Text style={{ color: colors.primary, fontWeight: '700' }}>Retry</Text>
            </Pressable>
          }
        />
      ) : entries.length === 0 ? (
        <EmptyState
          icon={<Ionicons name="podium-outline" size={36} color={colors.textSecondary} />}
          title="No players ranked yet"
          message="Play matches to climb the leaderboard."
        />
      ) : (
        <View>
          <Podium entries={entries} />
          <Text style={[styles.listTitle, { color: colors.text }]}>Rankings</Text>
          {entries.slice(3).map((e, i) => (
            <Animated.View key={e.id} entering={FadeInUp.duration(300).delay(i * 40)}>
              <View style={[styles.row, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
                <Text style={[styles.rankNum, { color: colors.textSecondary }]}>{e.rank}</Text>
                <Avatar username={e.username} uri={e.avatarUrl} avatarId={e.avatarId} size="md" />
                <View style={styles.rowInfo}>
                  <Text style={[styles.rowName, { color: colors.text }]} numberOfLines={1}>
                    {e.title?.icon ? `${e.title.icon} ` : ''}{e.username}
                  </Text>
                  {e.title && <Text style={[styles.rowTitle, { color: colors.textSecondary }]} numberOfLines={1}>"{e.title.name}"</Text>}
                  <XpBar level={e.level} xp={e.xp} xpToNext={0} showLabel={false} />
                </View>
                <View style={styles.rowRight}>
                  <Text style={[styles.value, { color: BrandColors.gold }]}>
                    {metric === 'earnings' ? `KES ${e.value.toLocaleString()}` : metric === 'xp' ? `${e.value.toLocaleString()} XP` : metric === 'level' ? `Lvl ${e.value}` : e.value.toLocaleString()}
                  </Text>
                </View>
              </View>
            </Animated.View>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  controls: { marginBottom: 16 },
  metricRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 },
  periodRow: { flexDirection: 'row', gap: 6 },
  podium: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 24,
    paddingVertical: 16,
  },
  podiumItem: {
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  podiumName: { fontSize: 13, fontWeight: '800', textAlign: 'center' },
  podiumValue: { fontSize: 12, fontWeight: '700' },
  medal: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  medalText: { color: '#000', fontWeight: '900', fontSize: 12 },
  listTitle: { fontSize: 16, fontWeight: '800', marginBottom: 12, marginLeft: 4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: Radius.lg,
    borderWidth: 1,
    marginBottom: 8,
  },
  rankNum: { width: 28, textAlign: 'center', fontWeight: '800', fontSize: 13 },
  rowInfo: { flex: 1 },
  rowName: { fontSize: 14, fontWeight: '800' },
  rowTitle: { fontSize: 11, fontStyle: 'italic', fontWeight: '600' },
  rowRight: { alignItems: 'flex-end' },
  value: { fontSize: 14, fontWeight: '900' },
});
