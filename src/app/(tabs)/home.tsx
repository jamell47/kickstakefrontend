/**
 * Home — premium wallet-first layout, real match lobbies.
 */
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { BrandColors, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuthStore } from '@/store/auth-store';
import { matchesApi } from '@/api';
import { useSocket } from '@/hooks/use-socket';
import { getGreeting, getTagline } from '@/lib/welcome';
import { Screen } from '@/components/ui/Screen';
import { HomeMatchCard } from '@/components/match/HomeMatchCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { Loader } from '@/components/ui/Loader';
import { NotificationBadge } from '@/components/ui/NotificationBadge';

const TERMINAL_MATCH_STATUSES = ['COMPLETED', 'CANCELLED', 'EXPIRED', 'REFUNDED'];
// Matches that should be hidden from the lobby/home page
// (the user has joined them or they are already in progress)
const HIDDEN_MATCH_STATUSES = [
  ...TERMINAL_MATCH_STATUSES,
  'IN_PROGRESS',
  'PLAYING',
  'RESULT_PENDING',
  'RESULT_VERIFIED',
  'RESULT_SUBMISSION',
  'UNDER_REVIEW',
  'DISPUTED',
  'ROOM_SENT',      // Both players in, waiting for ready
  'READY',          // Ready phase
  'START_PENDING',  // Both ready, waiting for start
  'WAITING_FOR_ROOM', // Opponent joined
  'INVITATION_PENDING',
  'INVITATION_ACCEPTED',
];

export default function HomeScreen() {
  const router = useRouter();
  const colors = useTheme();
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const socket = useSocket();
  const [showBalance, setShowBalance] = useState(true);

  const { data: matchesData, isLoading: matchesLoading, isError: matchesError, refetch: refetchMatches } = useQuery({
    queryKey: ['matches', 'lobby'],
    queryFn: () => matchesApi.list({ lobby: true }),
  });

  const refresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['matches', 'lobby'] });
  }, [queryClient]);

  useEffect(() => {
    const unsubNew = socket.on('lobby:new', refresh);
    const unsubUpdate = socket.on('lobby:update', refresh);
    return () => {
      unsubNew();
      unsubUpdate();
    };
  }, [socket, refresh]);

  const featured = (matchesData?.data.matches ?? [])
    .filter((m) => {
      // Only show matches that are open for new players to join
      // Hide matches the user has already joined
      // Hide matches that are in progress or finished
      if (m.joined) return false;
      if (HIDDEN_MATCH_STATUSES.includes(m.status)) return false;
      return true;
    })
    .slice(0, 5);

  const balance = user?.balance ?? 0;

  return (
    <Screen
      header={
        <Animated.View entering={FadeInUp.duration(400)} style={styles.header}>
          <View style={styles.brandBlock}>
            <Text style={styles.brandName}>KICKSTAKE</Text>
            <Text style={styles.brandTagline}>PLAY • STAKE • WIN</Text>
          </View>
          <NotificationBadge onPress={() => router.push('/notifications' as never)} />
        </Animated.View>
      }
    >
      {/* Greeting */}
      <View style={styles.welcomeSection}>
        <Text style={[styles.welcomeGreeting, { color: colors.textSecondary }]}>
          {getGreeting(user?.username)}
        </Text>
        <Text style={[styles.welcomeTagline, { color: colors.text }]}>
          {getTagline()}
        </Text>
      </View>

      {/* Wallet Card */}
      <View style={[styles.walletCard, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
        <View style={styles.walletTopRow}>
          <Text style={[styles.walletLabel, { color: colors.textSecondary }]}>AVAILABLE BALANCE</Text>
          <Pressable
            onPress={() => setShowBalance((prev) => !prev)}
            style={({ pressed }) => [
              styles.eyeButton,
              pressed && { opacity: 0.7 },
            ]}
          >
            <Ionicons
              name={showBalance ? 'eye' : 'eye-off'}
              size={20}
              color={colors.textSecondary}
            />
          </Pressable>
        </View>
        <Text style={[styles.walletBalance, { color: BrandColors.greenLight }]}>
          {showBalance ? `KES ${balance.toLocaleString('en-KE')}` : 'KES ••••••'}
        </Text>
        <View style={styles.walletActions}>
          <Pressable
            onPress={() => router.push('/(tabs)/wallet' as never)}
            style={[styles.walletBtn, { borderColor: BrandColors.greenLight }]}
          >
            <Text style={[styles.walletBtnText, { color: BrandColors.greenLight }]}>+ DEPOSIT</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push('/(tabs)/wallet' as never)}
            style={[styles.walletBtn, { borderColor: colors.textSecondary }]}
          >
            <Text style={[styles.walletBtnText, { color: colors.textSecondary }]}>WITHDRAW</Text>
          </Pressable>
        </View>
      </View>

      {/* Create Match CTA */}
      <View style={[styles.createCard, { backgroundColor: BrandColors.kickstakeRed }]}>
        <View style={styles.createTextBlock}>
          <Text style={styles.createTitle}>READY TO COMPETE?</Text>
          <Text style={styles.createSubtitle}>Create a match and challenge another player.</Text>
        </View>
        <Pressable
          onPress={() => router.push('/match/create' as never)}
          style={({ pressed }) => [
            styles.createBtn,
            pressed && { opacity: 0.85, transform: [{ scale: 0.97 }] },
          ]}
        >
          <Ionicons name="add" size={20} color={BrandColors.black} />
          <Text style={styles.createBtnText}>CREATE MATCH</Text>
        </Pressable>
      </View>

      {/* Quick Stats */}
      <View style={styles.statsRow}>
        <View style={[styles.statCard, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>RATING</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>{user?.rating ?? 1000}</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>WINS</Text>
          <Text style={[styles.statValue, { color: BrandColors.greenLight }]}>{user?.wins ?? 0}</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>LOSSES</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>{user?.losses ?? 0}</Text>
        </View>
      </View>

      {/* Available Matches */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>AVAILABLE MATCHES</Text>
        <Pressable onPress={() => router.push('/(tabs)/matches' as never)}>
          <Text style={[styles.seeAll, { color: colors.primary }]}>See all &gt;</Text>
        </Pressable>
      </View>

      {matchesLoading ? (
        <Loader text="Loading matches..." />
      ) : matchesError ? (
        <EmptyState
          icon={<Ionicons name="cloud-offline-outline" size={36} color={colors.textSecondary} />}
          title="Couldn't load matches"
          message="Check your connection and pull to refresh."
          action={
            <Pressable onPress={() => refetchMatches()}>
              <Text style={{ color: colors.primary, fontWeight: '700' }}>Retry</Text>
            </Pressable>
          }
        />
      ) : featured.length === 0 ? (
        <EmptyState
          icon={<Ionicons name="game-controller-outline" size={36} color={colors.textSecondary} />}
          title="No matches available"
          message="Be the first player to create a match."
          action={
            <Pressable onPress={() => router.push('/match/create' as never)}>
              <Text style={{ color: colors.primary, fontWeight: '700' }}>Create a match</Text>
            </Pressable>
          }
        />
      ) : (
        <View style={styles.matchesList}>
          {featured.map((m, i) => (
            <HomeMatchCard key={m.id} match={m} index={i} />
          ))}
        </View>
      )}

      {/* Invite Section */}
      <View style={[styles.inviteCard, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
        <View style={styles.inviteTextBlock}>
          <Text style={[styles.inviteTitle, { color: colors.text }]}>INVITE FRIENDS</Text>
          <Text style={[styles.inviteSubtitle, { color: colors.textSecondary }]}>
            Bring your friends to KickStake and earn rewards.
          </Text>
        </View>
        <Pressable
          onPress={() => router.push('/(tabs)/invitations' as never)}
          style={({ pressed }) => [
            styles.inviteBtn,
            { borderColor: colors.border },
            pressed && { opacity: 0.85 },
          ]}
        >
          <Text style={[styles.inviteBtnText, { color: colors.text }]}>INVITE NOW</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  brandBlock: { 
    flex: 1, 
    paddingRight: 12 
  },
  brandName: { 
    color: '#FFFFFF', 
    fontSize: 20, 
    fontWeight: '900', 
    letterSpacing: 1 
  },
  brandTagline: { 
    color: 'rgba(255,255,255,0.6)', 
    fontSize: 11, 
    fontWeight: '700', 
    letterSpacing: 2, 
    marginTop: 2 
  },
  welcomeSection: { 
    marginBottom: 16 
  },
  welcomeGreeting: { 
    fontSize: 14, 
    fontWeight: '600' 
  },
  welcomeTagline: { 
    fontSize: 16, 
    fontWeight: '800', 
    marginTop: 2, 
    letterSpacing: -0.3 
  },

  walletCard: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: 20,
    marginBottom: 16,
  },
  walletTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  walletLabel: { 
    fontSize: 11, 
    fontWeight: '700', 
    letterSpacing: 1.2, 
    textTransform: 'uppercase' 
  },
  eyeButton: { 
    padding: 4, 
    borderRadius: 12 
  },
  walletBalance: { 
    fontSize: 36, 
    fontWeight: '900', 
    letterSpacing: -1, 
    marginTop: 8 
  },
  walletActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  walletBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  walletBtnText: { 
    fontSize: 13, 
    fontWeight: '800', 
    letterSpacing: 0.5 
  },
  createCard: {
    borderRadius: Radius.xl,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    overflow: 'hidden',
  },
  createTextBlock: { 
    flex: 1, 
    paddingRight: 12 
  },
  createTitle: { 
    color: '#FFFFFF', 
    fontSize: 16, 
    fontWeight: '900', 
    letterSpacing: 0.5 
  },
  createSubtitle: { 
    color: 'rgba(255,255,255,0.8)', 
    fontSize: 13, 
    marginTop: 4, 
    lineHeight: 18 
  },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: Radius.lg,
  },
  createBtnText: { 
    color: BrandColors.black, 
    fontSize: 13, 
    fontWeight: '900', 
    letterSpacing: 0.3 
  },

  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: 14,
    alignItems: 'center',
  },
  statLabel: { 
    fontSize: 10, 
    fontWeight: '700', 
    letterSpacing: 1, 
    textTransform: 'uppercase' 
  },
  statValue: { 
    fontSize: 20, 
    fontWeight: '900', 
    marginTop: 4 
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: { 
    fontSize: 14, 
    fontWeight: '800', 
    letterSpacing: 0.8 
  },
  seeAll: { 
    fontSize: 14, 
    fontWeight: '700' 
  },

  matchesList: { 
    marginBottom: 24 
  },

  inviteCard: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  inviteTextBlock: { 
    flex: 1, 
    paddingRight: 12 
  },
  inviteTitle: { 
    fontSize: 14, 
    fontWeight: '800', 
    letterSpacing: 0.5 
  },
  inviteSubtitle: { 
    fontSize: 13, 
    marginTop: 4, 
    lineHeight: 18 
},
  inviteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radius.lg,
    borderWidth: 1,
  },
  inviteBtnText: { 
    fontSize: 12, 
    fontWeight: '800', 
    letterSpacing: 0.3 
  },
});
