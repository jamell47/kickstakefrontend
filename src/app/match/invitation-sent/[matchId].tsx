/**
 * Invitation Sent — shown to the creator after successfully inviting an opponent.
 * Displays match info, opponent info, and sharing/cancel options.
 */
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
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
import { Loader } from '@/components/ui/Loader';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export default function InvitationSentScreen() {
  const router = useRouter();
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  const colors = useTheme();
  const queryClient = useQueryClient();

  const { data: matchData, isLoading: matchLoading, isError: matchError } = useQuery({
    queryKey: ['match', matchId],
    queryFn: () => matchesApi.get(matchId),
    enabled: !!matchId,
  });

  const { data: invitationsData, refetch: refetchInvitations } = useQuery({
    queryKey: ['invitations', 'forMatch', matchId],
    queryFn: () => invitationsApi.listForMatch(matchId),
    enabled: !!matchId,
  });

  const pendingInvitation = (invitationsData?.data?.invitations ?? []).find(
    (inv: any) => inv.matchId === matchId && inv.status === 'PENDING'
  );

  const opponent = pendingInvitation?.invitee ?? null;

  const cancelMutation = useMutation({
    mutationFn: () => invitationsApi.cancel(matchId, pendingInvitation!.id),
    onSuccess: () => {
      hapticMedium();
      queryClient.invalidateQueries({ queryKey: ['invitations', 'forMatch', matchId] });
      queryClient.invalidateQueries({ queryKey: ['match', matchId] });
      router.replace(`/match/${matchId}` as never);
    },
  });

  const whatsappMutation = useMutation({
    mutationFn: (phone: string) => invitationsApi.whatsappShare(matchId, phone),
    onSuccess: (data) => {
      if (data.data?.whatsappUrl) {
        window.open(data.data.whatsappUrl, '_blank');
      }
    },
  });

  const copyLinkMutation = useMutation({
    mutationFn: () => invitationsApi.whatsappShare(matchId, ''),
    onSuccess: (data) => {
      if (data.data?.message) {
        window.navigator.clipboard.writeText(data.data.message);
        hapticSuccess();
      }
    },
  });

  if (matchLoading) {
    return (
      <Screen header={<Header title="Invitation Sent" showBack />}>
        <Loader text="Loading..." />
      </Screen>
    );
  }

  if (matchError || !matchData?.data?.match) {
    return (
      <Screen header={<Header title="Invitation Sent" showBack />}>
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

  return (
    <Screen header={<Header title="Invitation Sent" showBack />}>
      <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.text }]}>INVITATION SENT</Text>

        {opponent && (
          <View style={styles.opponentRow}>
            <Avatar username={opponent.username} uri={opponent.avatarUrl} avatarId={opponent.avatarId} size="lg" />
            <View style={styles.opponentInfo}>
              <Text style={[styles.opponentName, { color: colors.text }]}>
                {opponent.username}
              </Text>
              <Text style={[styles.opponentHandle, { color: colors.textSecondary }]}>
                @{opponent.username}
              </Text>
            </View>
          </View>
        )}

        <View style={styles.divider} />

        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Match</Text>
          <Text style={[styles.value, { color: colors.text }]}>{match.gameMode}</Text>
        </View>

        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Stake</Text>
          <MoneyText amount={match.entryFee} variant="red" style={styles.value} />
        </View>

        {match.roomCode && (
          <View style={styles.row}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>eFootball Room</Text>
            <Text style={[styles.value, { color: colors.text }]}>{match.roomCode}</Text>
          </View>
        )}

        {match.publicMatchCode && (
          <View style={styles.row}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Match ID</Text>
            <Text style={[styles.value, { color: BrandColors.kickstakeRedLight }]}>{match.publicMatchCode}</Text>
          </View>
        )}

        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Status</Text>
          <Badge label="Waiting for opponent" tone="gold" />
        </View>
      </View>

      <View style={styles.actions}>
        <Button
          title="Share via WhatsApp"
          onPress={() => {
            const phone = prompt('Enter phone number (e.g. 07XX XXX XXX)') ?? '';
            if (phone) whatsappMutation.mutate(phone);
          }}
          loading={whatsappMutation.isPending}
          style={{ flex: 1 }}
        />
        <View style={{ width: 12 }} />
        <Button
          title="Copy Invitation Link"
          variant="outline"
          onPress={() => copyLinkMutation.mutate()}
          loading={copyLinkMutation.isPending}
          style={{ flex: 1 }}
        />
      </View>

      <View style={styles.actions}>
        <Button
          title="View Match"
          variant="secondary"
          onPress={() => router.replace(`/match/${matchId}` as never)}
          style={{ flex: 1 }}
        />
        <View style={{ width: 12 }} />
        <Button
          title="Cancel Invitation"
          variant="destructive"
          onPress={() => cancelMutation.mutate()}
          loading={cancelMutation.isPending}
          disabled={!pendingInvitation}
          style={{ flex: 1 }}
        />
      </View>
    </Screen>
  ); }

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
    marginBottom: 16,
    textAlign: 'center',
  },
  opponentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 12,
  },
  opponentInfo: { 
    flex: 1 
  },
  opponentName: { 
    fontSize: 18, 
    fontWeight: '800', 
    letterSpacing: -0.3 
  },
  opponentHandle: { 
    fontSize: 14,
     fontWeight: '600', 
     marginTop: 2 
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
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
  },
});
