/**
 * Match detail — full lobby info, join/leave/start/report/cancel (real API + sockets).
 */
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { BrandColors, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuthStore } from '@/store/auth-store';
import { matchesApi } from '@/api';
import { extractError } from '@/api/client';
import { useSocket, joinMatchRoom, leaveMatchRoom } from '@/hooks/use-socket';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { MoneyText } from '@/components/ui/MoneyText';
import { EmptyState } from '@/components/ui/EmptyState';
import { Loader } from '@/components/ui/Loader';

const STATUS_LABEL: Record<string, { label: string; tone: 'green' | 'blue' | 'gold' | 'red' }> = {
  OPEN: { label: 'Open', tone: 'green' },
  IN_PROGRESS: { label: 'Live', tone: 'blue' },
  COMPLETED: { label: 'Completed', tone: 'gold' },
  CANCELLED: { label: 'Cancelled', tone: 'red' },
};

export default function MatchDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colors = useTheme();
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const socket = useSocket();
  const [actionError, setActionError] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['match', id],
    queryFn: () => matchesApi.get(id),
    enabled: !!id,
  });

  const match = data?.data.match;

  // Join room for realtime updates
  useEffect(() => {
    if (id) {
      joinMatchRoom(id);
      return () => leaveMatchRoom(id);
    }
  }, [id]);

  const onMatchUpdate = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['match', id] });
    queryClient.invalidateQueries({ queryKey: ['matches'] });
  }, [queryClient, id]);

  socket.on('match:update', onMatchUpdate);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['match', id] });
    queryClient.invalidateQueries({ queryKey: ['matches'] });
    queryClient.invalidateQueries({ queryKey: ['wallet'] });
    queryClient.invalidateQueries({ queryKey: ['me'] });
    useAuthStore.getState().fetchMe();
  };

  const joinMutation = useMutation({
    mutationFn: () => matchesApi.join(id),
    onSuccess: () => {
      setActionError(null);
      invalidate();
    },
    onError: (e) => setActionError(extractError(e)),
  });

  const leaveMutation = useMutation({
    mutationFn: () => matchesApi.leave(id),
    onSuccess: () => {
      setActionError(null);
      invalidate();
    },
    onError: (e) => setActionError(extractError(e)),
  });

  const startMutation = useMutation({
    mutationFn: () => matchesApi.start(id),
    onSuccess: () => {
      setActionError(null);
      invalidate();
    },
    onError: (e) => setActionError(extractError(e)),
  });

  const cancelMutation = useMutation({
    mutationFn: () => matchesApi.cancel(id),
    onSuccess: () => {
      setActionError(null);
      invalidate();
    },
    onError: (e) => setActionError(extractError(e)),
  });

  const completeMutation = useMutation({
    mutationFn: (winnerId: string) => matchesApi.complete(id, winnerId),
    onSuccess: () => {
      setActionError(null);
      invalidate();
    },
    onError: (e) => setActionError(extractError(e)),
  });

  if (isLoading) return <Screen header={<Header title="Match" showBack />}><Loader text="Loading match..." /></Screen>;

  if (isError || !match) {
    return (
      <Screen header={<Header title="Match" showBack />}>
        <EmptyState
          icon={<Ionicons name="alert-circle-outline" size={36} color={colors.textSecondary} />}
          title="Match not found"
          message="This match may have been removed."
          action={<Button title="Go back" onPress={() => router.back()} variant="outline" />}
        />
      </Screen>
    );
  }

  const isCreator = user?.id === match.creator?.id;
  const isJoined = match.joined;
  const isOpen = match.status === 'OPEN';
  const isLive = match.status === 'IN_PROGRESS';
  const canStart = isOpen && isCreator && match.playerCount >= 2;

  return (
    <Screen
      header={<Header title={match.title} showBack showBalance />}
    >
      {/* Hero */}
      <LinearGradient colors={[BrandColors.royalBlue, BrandColors.navy]} style={styles.hero}>
        <View style={styles.heroBadges}>
          <Badge label={match.gameMode} tone="blue" />
          <Badge label={match.platform} tone="navy" />
          <Badge label={STATUS_LABEL[match.status].label} tone={STATUS_LABEL[match.status].tone} />
        </View>
        <Text style={styles.heroTitle}>{match.title}</Text>
        <View style={styles.heroStats}>
          <View style={styles.heroStat}>
            <Text style={styles.heroStatLabel}>Prize pool</Text>
            <MoneyText amount={match.prizePool} variant="gold" style={styles.heroStatValue} />
          </View>
          <View style={styles.heroStat}>
            <Text style={styles.heroStatLabel}>Entry fee</Text>
            <MoneyText amount={match.entryFee} variant="green" style={styles.heroStatValue} />
          </View>
          <View style={styles.heroStat}>
            <Text style={styles.heroStatLabel}>Players</Text>
            <Text style={styles.heroStatValue}>{match.playerCount}/{match.maxPlayers}</Text>
          </View>
        </View>
        <Text style={styles.heroCreator}>
          Hosted by {match.creator?.username ?? 'Unknown'} · Created {new Date(match.createdAt).toLocaleDateString()}
        </Text>
      </LinearGradient>

      {/* Action error */}
      {actionError ? (
        <View style={[styles.errorBox, { backgroundColor: colors.red + '1A' }]}>
          <Ionicons name="alert-circle" size={18} color={colors.red} />
          <Text style={[styles.errorText, { color: colors.red }]}>{actionError}</Text>
        </View>
      ) : null}

      {/* Players */}
      <Animated.View entering={FadeInDown.duration(300)}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>👥 Players ({match.playerCount}/{match.maxPlayers})</Text>

        {match.players.length === 0 ? (
          <EmptyState title="No players yet" message="Be the first to join this match." />
        ) : (
          <View style={[styles.playerList, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
            {match.players.map((p, i) => (
              <View key={p.id} style={[styles.playerRow, { borderBottomColor: colors.border }]}>
                <Text style={[styles.playerIndex, { color: colors.textSecondary }]}>{i + 1}</Text>
                <Avatar username={p.user?.username} uri={p.user?.avatarUrl} size={40} />
                <View style={styles.playerInfo}>
                  <Text style={[styles.playerName, { color: colors.text }]}>
                    {p.user?.username}
                    {p.user?.id === match.creator?.id ? ' 👑' : ''}
                    {p.user?.id === user?.id ? ' (you)' : ''}
                  </Text>
                  <Text style={[styles.playerRating, { color: colors.textSecondary }]}>
                    ELO {p.user?.rating}
                  </Text>
                </View>
                {p.result ? <Badge label={p.result} tone={p.result === 'WIN' ? 'gold' : 'red'} /> : null}
              </View>
            ))}
          </View>
        )}
      </Animated.View>

      {/* Actions */}
      <Animated.View entering={FadeInUp.duration(350).delay(150)} style={styles.actions}>
        {isOpen && !isJoined ? (
          <Button
            title={`Join for ${match.entryFee.toLocaleString()} KES`}
            variant="gold"
            onPress={() => joinMutation.mutate()}
            loading={joinMutation.isPending}
            icon={<Ionicons name="enter-outline" size={20} color={BrandColors.black} />}
          />
        ) : null}

        {isOpen && isJoined && !isCreator ? (
          <Button
            title="Leave match"
            variant="outline"
            onPress={() => leaveMutation.mutate()}
            loading={leaveMutation.isPending}
          />
        ) : null}

        {canStart ? (
          <Button
            title="Start match"
            variant="green"
            onPress={() => startMutation.mutate()}
            loading={startMutation.isPending}
            icon={<Ionicons name="play" size={18} color="#fff" />}
          />
        ) : null}

        {isLive && isCreator ? (
          <View style={styles.report}>
            <Text style={[styles.reportTitle, { color: colors.text }]}>🏆 Report winner</Text>
            <View style={styles.reportRow}>
              {match.players.map((p) => (
                <Pressable
                  key={p.id}
                  onPress={() => completeMutation.mutate(p.userId)}
                  disabled={completeMutation.isPending}
                  style={[styles.winnerBtn, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}
                >
                  <Avatar username={p.user?.username} uri={p.user?.avatarUrl} size={34} />
                  <Text style={[styles.winnerName, { color: colors.text }]} numberOfLines={1}>
                    {p.user?.username}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        {isOpen && isCreator ? (
          <Button
            title="Cancel match"
            variant="danger"
            onPress={() => cancelMutation.mutate()}
            loading={cancelMutation.isPending}
          />
        ) : null}

        {match.status === 'COMPLETED' && match.winnerId ? (
          <View style={[styles.winnerCard, { backgroundColor: BrandColors.gold + '1A' }]}>
            <Ionicons name="trophy" size={26} color={BrandColors.gold} />
            <Text style={[styles.winnerText, { color: colors.text }]}>
              Winner: {match.players.find((p) => p.userId === match.winnerId)?.user?.username}
            </Text>
            <MoneyText amount={match.prizePool} variant="gold" style={styles.winnerPrize} />
          </View>
        ) : null}
      </Animated.View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: Radius.xl, padding: 22, marginBottom: 16 },
  heroBadges: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginBottom: 12 },
  heroTitle: { color: '#FFF', fontSize: 26, fontWeight: '900', letterSpacing: -0.6, marginBottom: 14 },
  heroStats: { flexDirection: 'row', gap: 24 },
  heroStat: { flex: 1 },
  heroStatLabel: { color: 'rgba(255,255,255,0.55)', fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
  heroStatValue: { fontSize: 18, marginTop: 2 },
  heroCreator: { color: 'rgba(255,255,255,0.55)', fontSize: 12, marginTop: 14 },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: Radius.md,
    marginBottom: 14,
  },
  errorText: { fontSize: 13.5, fontWeight: '600', flex: 1 },
  sectionTitle: { fontSize: 18, fontWeight: '800', letterSpacing: -0.3, marginBottom: 12 },
  playerList: { borderRadius: Radius.lg, borderWidth: 1, overflow: 'hidden', marginBottom: 20 },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  playerIndex: { width: 20, fontWeight: '800', fontSize: 13 },
  playerInfo: { flex: 1 },
  playerName: { fontSize: 15, fontWeight: '700' },
  playerRating: { fontSize: 12, marginTop: 1 },
  actions: { gap: 12 },
  report: { marginTop: 4 },
  reportTitle: { fontSize: 16, fontWeight: '800', marginBottom: 10 },
  reportRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  winnerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  winnerName: { fontSize: 13, fontWeight: '700', maxWidth: 90 },
  winnerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: Radius.lg,
  },
  winnerText: { flex: 1, fontSize: 15, fontWeight: '800' },
  winnerPrize: { fontSize: 16 },
});

