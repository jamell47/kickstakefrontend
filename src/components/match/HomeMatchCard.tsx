/**
 * HomeMatchCard — compact competitive lobby card for the home screen.
 */
import { useRouter } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { BrandColors, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuthStore } from '@/store/auth-store';
import { matchesApi } from '@/api';
import { extractError } from '@/api/client';
import { playSound } from '@/lib/sounds';
import { hapticMedium } from '@/lib/haptics';
import { Badge } from '@/components/ui/Badge';
import { MoneyText } from '@/components/ui/MoneyText';
import { Avatar } from '@/components/ui/Avatar';
import type { Match, MatchStatus } from '@/api/types';

const STATUS_TONE: Record<MatchStatus, 'blue' | 'green' | 'gold' | 'red' | 'neutral' | 'navy'> = {
  OPEN: 'green',
  WAITING_FOR_PLAYER: 'blue',
  WAITING_FOR_ROOM: 'gold',
  ROOM_SENT: 'green',
  READY: 'green',
  START_PENDING: 'gold',
  PLAYING: 'blue',
  IN_PROGRESS: 'blue',
  RESULT_PENDING: 'gold',
  RESULT_SUBMISSION: 'gold',
  UNDER_REVIEW: 'navy',
  RESULT_VERIFIED: 'green',
  DISPUTED: 'red',
  COMPLETED: 'gold',
  CANCELLED: 'red',
  EXPIRED: 'red',
  REFUNDED: 'neutral',
  INVITATION_PENDING: 'gold',
  INVITATION_ACCEPTED: 'green',
};

const STATUS_LABEL: Record<MatchStatus, string> = {
  OPEN: 'Open',
  WAITING_FOR_PLAYER: 'Open',
  WAITING_FOR_ROOM: 'Room',
  ROOM_SENT: 'Ready',
  READY: 'Ready',
  START_PENDING: 'Starting',
  PLAYING: 'Live',
  IN_PROGRESS: 'Live',
  RESULT_PENDING: 'Result',
  RESULT_SUBMISSION: 'Submit',
  UNDER_REVIEW: 'Review',
  RESULT_VERIFIED: 'Verified',
  DISPUTED: 'Disputed',
  COMPLETED: 'Done',
  CANCELLED: 'Cancelled',
  EXPIRED: 'Expired',
  REFUNDED: 'Refund',
  INVITATION_PENDING: 'Inviting',
  INVITATION_ACCEPTED: 'Joined',
};

const JOINABLE_STATUSES: MatchStatus[] = ['OPEN', 'WAITING_FOR_PLAYER'];

interface HomeMatchCardProps {
  match: Match;
  index?: number;
  onJoined?: () => void;
}

export function HomeMatchCard({ match, index = 0, onJoined }: HomeMatchCardProps) {
  const router = useRouter();
  const colors = useTheme();
  const queryClient = useQueryClient();

  const isJoinable = JOINABLE_STATUSES.includes(match.status) && !match.joined;

  const joinMutation = useMutation({
    mutationFn: () => matchesApi.join(match.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['matches'] });
      queryClient.invalidateQueries({ queryKey: ['match', match.id] });
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
      queryClient.invalidateQueries({ queryKey: ['me'] });
      useAuthStore.getState().fetchMe().catch(() => {});
      onJoined?.();
      playSound('join_match');
      hapticMedium();
    },
    onError: (e) => {
      console.warn('[HomeMatchCard] join failed:', extractError(e));
    },
  });

  const handleJoin = () => {
    joinMutation.mutate();
  };

  const handleView = () => {
    router.push(`/match/${match.id}` as never);
  };

  const creator = match.creator;
  const opponent = match.players.find((p) => p.user?.id && p.user.id !== match.creator?.id)?.user;

  const playerCount = `${match.playerCount}/${match.maxPlayers}`;

  return (
    <Animated.View entering={FadeInUp.duration(350).delay(index * 60)}>
      <Pressable
        onPress={handleView}
        style={({ pressed }) => [
          styles.card,
          { backgroundColor: colors.backgroundElement, borderColor: colors.border },
          pressed && { opacity: 0.92, transform: [{ scale: 0.985 }] },
        ]}
      >
        <View style={styles.topRow}>
          <View style={styles.badges}>
            <Badge label={match.gameMode} tone="blue" />
            <Badge label={match.platform} tone="navy" />
            <Badge label={STATUS_LABEL[match.status]} tone={STATUS_TONE[match.status]} />
          </View>
        </View>

        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
          {match.title}
        </Text>

        <View style={styles.playersRow}>
          <View style={styles.playerItem}>
            <Avatar username={creator?.username} uri={creator?.avatarUrl} avatarId={creator?.avatarId} size="sm" />
            <Text style={[styles.playerName, { color: colors.textSecondary }]} numberOfLines={1}>
              {creator?.username ?? 'Player 1'}
            </Text>
          </View>
          {opponent && (
            <View style={styles.playerItem}>
              <Avatar username={opponent.username} uri={opponent.avatarUrl} avatarId={opponent.avatarId} size="sm" />
              <Text style={[styles.playerName, { color: colors.textSecondary }]} numberOfLines={1}>
                {opponent.username}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.moneyRow}>
          <View style={styles.moneyItem}>
            <Text style={[styles.moneyLabel, { color: colors.textSecondary }]}>PRIZE POOL</Text>
            <MoneyText amount={match.prizePool} variant="green" style={styles.moneyValue} />
          </View>
          <View style={styles.moneyItem}>
            <Text style={[styles.moneyLabel, { color: colors.textSecondary }]}>ENTRY FEE</Text>
            <MoneyText amount={match.entryFee} variant="gold" style={styles.moneyValue} />
          </View>
        </View>

        <View style={styles.footer}>
          <View style={styles.countRow}>
            <Ionicons name="people" size={16} color={colors.textSecondary} />
            <Text style={[styles.countText, { color: colors.textSecondary }]}>{playerCount}</Text>
          </View>

          {isJoinable ? (
            <Pressable
              onPress={handleJoin}
              disabled={joinMutation.isPending}
              style={({ pressed }) => [
                styles.joinBtn,
                { backgroundColor: BrandColors.kickstakeRed },
                pressed && { opacity: 0.85 },
                joinMutation.isPending && { opacity: 0.7 },
              ]}
            >
              <Text style={styles.joinBtnText}>JOIN</Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={handleView}
              style={({ pressed }) => [
                styles.viewBtn,
                { borderColor: colors.border },
                pressed && { opacity: 0.85 },
              ]}
            >
              <Text style={[styles.viewBtnText, { color: colors.textSecondary }]}>VIEW</Text>
              <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
            </Pressable>
          )}
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  badges: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  title: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 12,
    letterSpacing: -0.2,
  },
  playersRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  playerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  playerName: {
    fontSize: 13,
    fontWeight: '700',
  },
  moneyRow: {
    flexDirection: 'row',
    gap: 24,
    marginBottom: 14,
  },
  moneyItem: {},
  moneyLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  moneyValue: {
    fontSize: 15,
    marginTop: 2,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  countText: {
    fontSize: 13,
    fontWeight: '700',
  },
  joinBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 40,
  },
  joinBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  viewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radius.lg,
    borderWidth: 1,
  },
  viewBtnText: {
    fontSize: 13,
    fontWeight: '800',
  },
});
