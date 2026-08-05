/**
 * Leaderboard — top players by rating (real API).
 */
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { BrandColors, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { leaderboardApi } from '@/api';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Loader } from '@/components/ui/Loader';
import type { User } from '@/api/types';

function RankBadge({ rank }: { rank: number }) {
  const colors = {
    1: BrandColors.gold,
    2: '#C0C0C0',
    3: '#CD7F32',
  } as const;
  if (rank <= 3) {
    return (
      <View style={[styles.rankMedal, { backgroundColor: colors[rank as 1 | 2 | 3] }]}>
        <Text style={styles.rankMedalText}>{rank}</Text>
      </View>
    );
  }
  return <Text style={[styles.rankNum, { color: '#8E94A3' }]}>{rank}</Text>;
}

function Row({ user, rank }: { user: User; rank: number }) {
  const colors = useTheme();
  return (
    <Animated.View entering={FadeInUp.duration(300).delay(rank * 40)}>
      <View style={[styles.row, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
        <RankBadge rank={rank} />
        <Avatar username={user.username} uri={user.avatarUrl} size={42} />
        <View style={styles.rowInfo}>
          <Text style={[styles.rowName, { color: colors.text }]} numberOfLines={1}>
            {user.username}
          </Text>
          <Text style={[styles.rowRecord, { color: colors.textSecondary }]}>
            {user.wins}W · {user.losses}L · {user.draws}D
          </Text>
        </View>
        <View style={styles.rowRight}>
          <Text style={[styles.rating, { color: colors.gold }]}>{user.rating}</Text>
          <Text style={[styles.ratingLabel, { color: colors.textSecondary }]}>rating</Text>
        </View>
      </View>
    </Animated.View>
  );
}

export default function LeaderboardScreen() {
  const colors = useTheme();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['leaderboard'],
    queryFn: () => leaderboardApi.get(),
  });

  const users = data?.data.users ?? [];

  return (
    <Screen header={<Header title="Leaderboard" subtitle="Kenya's top eFootball players" />}>
      <View style={styles.podium}>
        {users.slice(0, 3).map((u, i) => {
          const rank = i + 1;
          const isTop = rank === 1;
          return (
            <View
              key={u.id}
              style={[
                styles.podiumCard,
                {
                  backgroundColor: colors.backgroundElement,
                  borderColor: isTop ? BrandColors.gold : colors.border,
                  transform: [{ scale: isTop ? 1.06 : 0.94 }],
                },
              ]}
            >
              <Text style={{ fontSize: 22, marginBottom: 4 }}>
                {rank === 1 ? '🥇' : rank === 2 ? '🥈' : '🥉'}
              </Text>
              <Avatar username={u.username} uri={u.avatarUrl} size={isTop ? 58 : 48} />
              <Text style={[styles.podiumName, { color: colors.text }]} numberOfLines={1}>
                {u.username}
              </Text>
              <Text style={[styles.podiumRating, { color: BrandColors.gold }]}>{u.rating}</Text>
            </View>
          );
        })}
      </View>

      {isLoading ? (
        <Loader text="Loading leaderboard..." />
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
      ) : users.length === 0 ? (
        <EmptyState
          icon={<Ionicons name="podium-outline" size={36} color={colors.textSecondary} />}
          title="No players ranked yet"
          message="Play matches to climb the leaderboard. First place is up for grabs!"
        />
      ) : (
        users.map((u, i) => <Row key={u.id} user={u} rank={i + 1} />)
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  podium: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    gap: 10,
    marginBottom: 20,
  },
  podiumCard: {
    alignItems: 'center',
    padding: 14,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    minWidth: 96,
  },
  podiumName: { fontSize: 13, fontWeight: '800', marginTop: 8, maxWidth: 84 },
  podiumRating: { fontSize: 16, fontWeight: '900', marginTop: 2 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: Radius.lg,
    borderWidth: 1,
    marginBottom: 8,
  },
  rankMedal: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankMedalText: { color: '#000', fontWeight: '900', fontSize: 14 },
  rankNum: { width: 30, textAlign: 'center', fontWeight: '800', fontSize: 14 },
  rowInfo: { flex: 1 },
  rowName: { fontSize: 15, fontWeight: '800' },
  rowRecord: { fontSize: 12, marginTop: 2 },
  rowRight: { alignItems: 'flex-end' },
  rating: { fontSize: 18, fontWeight: '900' },
  ratingLabel: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase' },
});

