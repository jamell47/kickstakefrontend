/**
 * HallOfFame — yearly and all-time rankings by category.
 */
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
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
import type { HallOfFameEntry } from '@/api/types';

type Category = 'most_tournament_wins' | 'highest_earnings' | 'longest_win_streak' | 'highest_win_rate' | 'most_matches_played' | 'most_valuable_player';
type Period = 'YEARLY' | 'ALL_TIME';

const CATEGORIES: { key: Category; label: string }[] = [
  { key: 'most_tournament_wins', label: 'Most Tournament Wins' },
  { key: 'highest_earnings', label: 'Highest Earnings' },
  { key: 'longest_win_streak', label: 'Longest Win Streak' },
  { key: 'highest_win_rate', label: 'Highest Win Rate' },
  { key: 'most_matches_played', label: 'Most Matches Played' },
  { key: 'most_valuable_player', label: 'Most Valuable Player' },
];

export default function HallOfFameScreen() {
  const colors = useTheme();
  const [category, setCategory] = useState<Category>('most_tournament_wins');
  const [period, setPeriod] = useState<Period>('ALL_TIME');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['hallOfFame', category, period],
    queryFn: () => progressionApi.getHallOfFame(category, period),
  });

  const entries = (data?.data ?? []) as HallOfFameEntry[];

  return (
    <Screen header={<Header title="Hall of Fame" subtitle="Legends of Kickstake" />}>
      <View style={styles.controls}>
        <View style={styles.categoryRow}>
          {CATEGORIES.map((c) => (
            <Pressable key={c.key} onPress={() => setCategory(c.key)}>
              <Badge label={c.label} tone={category === c.key ? 'gold' : 'neutral'} />
            </Pressable>
          ))}
        </View>
        <View style={styles.periodRow}>
          {(['YEARLY', 'ALL_TIME'] as Period[]).map((p) => (
            <Pressable key={p} onPress={() => setPeriod(p)}>
              <Badge label={p === 'ALL_TIME' ? 'All Time' : `${new Date().getFullYear()}`} tone={period === p ? 'blue' : 'neutral'} />
            </Pressable>
          ))}
        </View>
      </View>

      {isLoading ? (
        <Loader text="Loading hall of fame..." />
      ) : isError ? (
        <EmptyState
          icon={<Ionicons name="trophy-outline" size={36} color={colors.textSecondary} />}
          title="Couldn't load hall of fame"
          message="Check your connection."
          action={
            <Pressable onPress={() => refetch()}>
              <Text style={{ color: colors.primary, fontWeight: '700' }}>Retry</Text>
            </Pressable>
          }
        />
      ) : entries.length === 0 ? (
        <EmptyState
          icon={<Ionicons name="trophy-outline" size={36} color={colors.textSecondary} />}
          title="No entries yet"
          message="Be the first to make history!"
        />
      ) : (
        entries.map((e, i) => (
          <Animated.View key={`${e.user.id}-${e.rank}`} entering={FadeInUp.duration(300).delay(i * 40)}>
            <View style={[styles.row, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
              <View style={[styles.rankBadge, { backgroundColor: i < 3 ? BrandColors.gold : colors.backgroundSelected }]}>
                <Text style={[styles.rankText, { color: i < 3 ? '#000' : colors.textSecondary }]}>{e.rank}</Text>
              </View>
              <Avatar source={e.user.avatarUrl ?? undefined} avatarId={e.user.avatarId} size="lg" />
              <View style={styles.info}>
                <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
                  {e.user.title?.icon ? `${e.user.title.icon} ` : ''}{e.user.username}
                </Text>
                <Text style={[styles.category, { color: colors.textSecondary }]}>
                  {CATEGORIES.find((c) => c.key === e.category)?.label ?? e.category}
                </Text>
                {e.user.badge && <Badge label={e.user.badge.name} tone="gold" />}
              </View>
              <View style={styles.right}>
                <Text style={[styles.value, { color: BrandColors.gold }]}>{e.value.toLocaleString()}</Text>
                {e.year && <Text style={[styles.year, { color: colors.textSecondary }]}>{e.year}</Text>}
              </View>
            </View>
          </Animated.View>
        ))
      )}
    </Screen>
  );
}

import { ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const styles = StyleSheet.create({
  controls: { 
    marginBottom: 16 
  },
  categoryRow: { 
    flexDirection: 'row', 
    flexWrap: 'wrap', 
    gap: 6, 
    marginBottom: 8 
  },
  periodRow: { 
    flexDirection: 'row', 
    gap: 6 
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: Radius.lg,
    borderWidth: 1,
    marginBottom: 8,
  },
  rankBadge: { 
    width: 28, 
    height: 28, 
    borderRadius: 14, 
    alignItems: 'center', 
    justifyContent: 'center' 
  },
  rankText: { 
    fontWeight: '900', 
    fontSize: 13 
  },
  info: { 
    flex: 1 
  },
  name: { 
    fontSize: 14, 
    fontWeight: '800' 
  },
  category: { 
    fontSize: 11, 
    fontWeight: '600',
     marginTop: 2 
    },
  right: { 
    alignItems: 'flex-end' 
  },
  value: { 
    fontSize: 16, 
    fontWeight: '900' 
  },
  year: { 
    fontSize: 11, 
    fontWeight: '600', 
    marginTop: 2 
  },
});
