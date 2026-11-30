/**
 * Match Invitation — opponent view of an incoming match invitation.
 * Shows match details, stake, potential winnings, accept/decline actions.
 */
import { useQuery } from '@tanstack/react-query';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { BrandColors, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { invitationsApi, matchesApi } from '@/api';
import { playSound } from '@/lib/sounds';
import { hapticMedium, hapticSuccess } from '@/lib/haptics';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/Button';
import { MoneyText } from '@/components/ui/MoneyText';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Loader } from '@/components/ui/Loader';

export default function MatchInvitationScreen() {
  const router = useRouter();
  const { id: matchId } = useLocalSearchParams<{ id: string }>();
  const colors = useTheme();
  const queryClient = useQueryClient();

  const { data: matchData, isLoading: matchLoading, isError: matchError } = useQuery({
    queryKey: ['match', matchId],
    queryFn: () => matchesApi.get(matchId),
    enabled: !!matchId,
  });

  const { data: invitationsData } = useQuery({
    queryKey: ['invitations', 'mine'],
    queryFn: () => invitationsApi.listMine(),
  });

  const acceptMutation = useMutation({
    mutationFn: () => invitationsApi.accept(matchId),
    onSuccess: () => {
      playSound('ready');
      hapticSuccess();
      queryClient.invalidateQueries({ queryKey: ['invitations'] });
      queryClient.invalidateQueries({ queryKey: ['matches'] });
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
      router.replace(`/match/${matchId}` as never);
    },
  });

  const declineMutation = useMutation({
    mutationFn: () => invitationsApi.decline(matchId),
    onSuccess: () => {
      hapticMedium();
      queryClient.invalidateQueries({ queryKey: ['invitations'] });
      router.back();
    },
  });

  if (matchLoading) {
    return (
      <Screen header={<Header title="Match Invitation" showBack />}>
        <Loader text="Loading invitation..." />
      </Screen>
    );
  }

  if (matchError || !matchData?.data?.match) {
    return (
      <Screen header={<Header title="Match Invitation" showBack />}>
        <EmptyState
          icon={<Ionicons name="alert-circle-outline" size={36} color={colors.textSecondary} />}
          title="Invitation not found"
          message="This invitation may have expired or been cancelled."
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
  const potentialWinnings = match.prizePool;

  return (
    <Screen
      header={<Header title="Match Invitation" showBack />}
    >
      <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
        <View style={styles.creatorRow}>
          <Avatar username={match.creator?.username} uri={match.creator?.avatarUrl} avatarId={match.creator?.avatarId} size="lg" />
          <View style={styles.creatorInfo}>
            <Text style={[styles.creatorName, { color: colors.text }]}>
              {match.creator?.username}
            </Text>
            <Badge label="Challenged you" tone="blue" />
          </View>
        </View>

        <Text style={[styles.inviteText, { color: colors.textSecondary }]}>
          has challenged you to an eFootball match
        </Text>
      </View>

      <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>Match Details</Text>

        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Game</Text>
          <Text style={[styles.value, { color: colors.text }]}>{match.gameMode}</Text>
        </View>

        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Stake</Text>
          <MoneyText amount={match.entryFee} variant="red" style={styles.value} />
        </View>

        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Potential Winnings</Text>
          <MoneyText amount={potentialWinnings} variant="gold" style={styles.value} />
        </View>

        {match.creator?.rating && (
          <View style={styles.row}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Opponent Rating</Text>
            <Text style={[styles.value, { color: colors.text }]}>{match.creator.rating} ELO</Text>
          </View>
        )}
      </View>

      <View style={styles.actions}>
        <Button
          title="Decline"
          variant="outline"
          onPress={() => declineMutation.mutate()}
          loading={declineMutation.isPending}
          style={{ flex: 1 }}
        />
        <View style={{ width: 12 }} />
        <Button
          title="ENTER MATCH"
          onPress={() => acceptMutation.mutate()}
          loading={acceptMutation.isPending}
          style={{ flex: 1 }}
          haptic
        />
      </View>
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
  creatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 12,
  },
  creatorInfo: { flex: 1 },
  creatorName: { fontSize: 20, fontWeight: '900', letterSpacing: -0.3 },
  inviteText: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 4,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 16,
    letterSpacing: -0.3,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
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
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
});
