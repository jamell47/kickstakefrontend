/**
 * Match Accepted — shown after an invitation is accepted.
 * Displays both players, stake, and current match status.
 */
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { BrandColors, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuthStore } from '@/store/auth-store';
import { matchesApi } from '@/api';
import { playSound } from '@/lib/sounds';
import { hapticSuccess } from '@/lib/haptics';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/Button';
import { MoneyText } from '@/components/ui/MoneyText';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Loader } from '@/components/ui/Loader';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export default function MatchAcceptedScreen() {
  const router = useRouter();
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  const colors = useTheme();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);

  const { data: matchData, isLoading: matchLoading, isError: matchError } = useQuery({
    queryKey: ['match', matchId],
    queryFn: () => matchesApi.get(matchId),
    enabled: !!matchId,
  });

  if (matchLoading) {
    return (
      <Screen header={<Header title="Match Accepted" showBack />}>
        <Loader text="Loading match..." />
      </Screen>
    );
  }

  if (matchError || !matchData?.data?.match) {
    return (
      <Screen header={<Header title="Match Accepted" showBack />}>
        <EmptyState
          icon={<Ionicons name="alert-circle-outline" size={36} color={colors.textSecondary} />}
          title="Match not found"
          message="This match may have been cancelled or is no longer available."
          action={
            <Pressable onPress={() => router.back()}>
              <Text style={{ color: colors.primary, fontWeight: '700' }}>Go Back</Text>
            </Pressable>
          }
        />
      </Screen>
    );
  }

  const match = matchData.data.match;
  const isCreator = user?.id === match.creator?.id;
  const opponentUser = match.players.find((p: any) => p.user?.id && p.user.id !== match.creator?.id)?.user ?? null;
  const opponent = isCreator ? opponentUser : match.creator ?? null;

  return (
    <Screen header={<Header title="Match Accepted" showBack />}>
      <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.text }]}>MATCH ACCEPTED ✓</Text>

        <View style={styles.vsRow}>
          <View style={styles.playerBlock}>
            <Avatar source={match.creator?.avatarUrl ?? undefined} avatarId={match.creator?.avatarId} size="lg" />
            <Text style={[styles.playerName, { color: colors.text }]}>
              {match.creator?.username ?? 'Player 1'}
            </Text>
            <Text style={[styles.playerHandle, { color: colors.textSecondary }]}>
              @{match.creator?.username}
            </Text>
          </View>

          <Text style={[styles.vs, { color: BrandColors.kickstakeRed }]}>VS</Text>

          <View style={styles.playerBlock}>
            {opponent && (
              <>
                <Avatar source={opponent.avatarUrl ?? undefined} avatarId={opponent.avatarId} size="lg" />
                <Text style={[styles.playerName, { color: colors.text }]}>
                  {opponent.username}
                </Text>
                <Text style={[styles.playerHandle, { color: colors.textSecondary }]}>
                  @{opponent.username}
                </Text>
              </>
            )}
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Stake</Text>
          <MoneyText amount={match.entryFee} variant="gold" style={styles.value} />
        </View>

        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Prize Pool</Text>
          <MoneyText amount={match.prizePool} variant="gold" style={styles.value} />
        </View>

        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Status</Text>
          <Badge label="Accepted" tone="green" />
        </View>
      </View>

      <Button
        title="Continue"
        size="lg"
        onPress={() => router.replace(`/match/ready?matchId=${matchId}` as never)}
        haptic
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: 20,
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.5,
    marginBottom: 20,
    textAlign: 'center',
  },
  vsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  playerBlock: {
    flex: 1,
    alignItems: 'center',
  },
  playerName: {
    fontSize: 16,
    fontWeight: '800',
    marginTop: 10,
    textAlign: 'center',
  },
  playerHandle: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  vs: {
    fontSize: 24,
    fontWeight: '900',
    marginHorizontal: 12,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
    marginVertical: 14,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
  value: {
    fontSize: 15,
    fontWeight: '800',
  },
});
