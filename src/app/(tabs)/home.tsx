/**
 * Home — hero banner, featured matches (real API), user stats.
 */
import { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { BrandColors, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuthStore } from '@/store/auth-store';
import { matchesApi } from '@/api';
import { useSocket } from '@/hooks/use-socket';
import { Screen } from '@/components/ui/Screen';
import { MatchCard } from '@/components/match/MatchCard';
import { Badge } from '@/components/ui/Badge';
import { MoneyText } from '@/components/ui/MoneyText';
import { EmptyState } from '@/components/ui/EmptyState';
import { Loader } from '@/components/ui/Loader';
import { formatKES } from '@/components/ui/MoneyText';

export default function HomeScreen() {
  const router = useRouter();
  const colors = useTheme();
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const socket = useSocket();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['matches', 'open'],
    queryFn: () => matchesApi.list({ status: 'OPEN' }),
  });

  // Realtime lobby updates → invalidate matches
  const refresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['matches'] });
  }, [queryClient]);

  socket.on('lobby:new', refresh);
  socket.on('lobby:update', refresh);

  const featured = data?.data.matches.slice(0, 3) ?? [];
  const allOpen = data?.data.matches ?? [];

  return (
    <Screen
      header={
        <Animated.View entering={FadeInUp.duration(400)} style={styles.header}>
          <View>
            <Text style={[styles.greeting, { color: colors.textSecondary }]}>Welcome back</Text>
            <Text style={[styles.username, { color: colors.text }]}>{user?.username ?? 'Player'}</Text>
          </View>
          <Pressable onPress={() => router.push('/notifications' as never)} style={[styles.bellBtn, { backgroundColor: colors.backgroundElement }]}>
            <Ionicons name="notifications-outline" size={20} color={colors.text} />
          </Pressable>
        </Animated.View>
      }
    >
      {/* Hero */}
      <LinearGradient colors={[BrandColors.royalBlue, BrandColors.navy]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <View style={styles.heroBadgeRow}>
          <Badge label="eFootball" tone="blue" />
          <Badge label="M-Pesa" tone="green" />
        </View>
        <Text style={styles.heroTitle}>Compete. Win.{'\n'}Get paid.</Text>
        <Text style={styles.heroSubtitle}>Join eFootball matches, stake KES, and cash out real winnings via M-Pesa.</Text>
        <Pressable onPress={() => router.push('/match/create' as never)} style={styles.heroCta}>
          <Ionicons name="add-circle" size={20} color={BrandColors.black} />
          <Text style={styles.heroCtaText}>Create a match</Text>
        </Pressable>
      </LinearGradient>

      {/* Stats strip */}
      <View style={styles.statsStrip}>
        <View style={[styles.statCard, { backgroundColor: colors.backgroundElement }]}>
          <MoneyText amount={user?.balance ?? 0} variant="green" style={styles.statValue} />
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Balance</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: colors.backgroundElement }]}>
          <Text style={[styles.statValue, { color: colors.text }]}>{user?.rating ?? 1000}</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Rating</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: colors.backgroundElement }]}>
          <Text style={[styles.statValue, { color: colors.gold }]}>{user?.wins ?? 0}</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Wins</Text>
        </View>
      </View>

      {/* Featured matches */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>🔥 Featured matches</Text>
        <Pressable onPress={() => router.push('/(tabs)/matches')}>
          <Text style={[styles.seeAll, { color: colors.primary }]}>See all</Text>
        </Pressable>
      </View>

      {isLoading ? (
        <Loader text="Loading matches..." />
      ) : isError ? (
        <EmptyState
          icon={<Ionicons name="cloud-offline-outline" size={36} color={colors.textSecondary} />}
          title="Couldn't load matches"
          message="Check your connection and pull to refresh."
          action={
            <Pressable onPress={() => refetch()}>
              <Text style={{ color: colors.primary, fontWeight: '700' }}>Retry</Text>
            </Pressable>
          }
        />
      ) : featured.length === 0 ? (
        <EmptyState
          title="No open matches yet"
          message="Be the first to create a match and start competing for real money."
        />
      ) : (
        featured.map((m, i) => <MatchCard key={m.id} match={m} index={i} />)
      )}

      {/* Live matches */}
      {allOpen.length > 0 ? (
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>🎮 All open lobbies</Text>
          <Text style={{ color: colors.textSecondary, fontSize: 13 }}>{allOpen.length}</Text>
        </View>
      ) : null}
      {isLoading ? null : allOpen.slice(3).map((m, i) => <MatchCard key={m.id} match={m} index={i} />)}

      {!isLoading && !isError && allOpen.length > 0 ? (
        <Pressable
          onPress={() => router.push('/(tabs)/matches')}
          style={[styles.browseAllBtn, { borderColor: colors.border }]}
        >
          <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 15 }}>
            Browse all matches ({allOpen.length})
          </Text>
        </Pressable>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  greeting: { fontSize: 13, fontWeight: '600' },
  username: { fontSize: 24, fontWeight: '800', letterSpacing: -0.5 },
  bellBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: {
    borderRadius: Radius.xl,
    padding: 24,
    marginBottom: 16,
  },
  heroBadgeRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  heroTitle: { color: '#FFFFFF', fontSize: 30, fontWeight: '900', lineHeight: 36, letterSpacing: -0.8 },
  heroSubtitle: { color: 'rgba(255,255,255,0.75)', fontSize: 14, lineHeight: 20, marginTop: 8, maxWidth: 300 },
  heroCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: BrandColors.gold,
    borderRadius: Radius.lg,
    paddingVertical: 14,
    marginTop: 18,
  },
  heroCtaText: { color: BrandColors.black, fontWeight: '800', fontSize: 15 },
  statsStrip: { flexDirection: 'row', gap: 10, marginBottom: 24 },
  statCard: {
    flex: 1,
    borderRadius: Radius.lg,
    padding: 14,
    alignItems: 'center',
  },
  statValue: { fontSize: 17, fontWeight: '800' },
  statLabel: { fontSize: 11.5, fontWeight: '600', marginTop: 2 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 18, fontWeight: '800', letterSpacing: -0.3 },
  seeAll: { fontSize: 14, fontWeight: '700' },
  browseAllBtn: {
    borderWidth: 1.5,
    borderRadius: Radius.lg,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
});

