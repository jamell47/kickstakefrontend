/**
 * Invitations — list of pending match invitations for the logged-in user.
 *
 * The database MatchInvitation is the source of truth: an invitee who missed
 * the push notification can still open KickStake → Invitations → a specific
 * match. Tapping an invitation opens that match's accept/decline view.
 */
import { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { BrandColors, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { invitationsApi } from '@/api';
import type { MatchInvitation } from '@/api/types';
import { useSocket } from '@/hooks/use-socket';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { MoneyText } from '@/components/ui/MoneyText';
import { Loader } from '@/components/ui/Loader';
import { EmptyState } from '@/components/ui/EmptyState';

export default function InvitationsScreen() {
  const router = useRouter();
  const colors = useTheme();
  const queryClient = useQueryClient();
  const socket = useSocket();

  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ['invitations', 'mine'],
    queryFn: () => invitationsApi.listMine(),
  });

  const invitations = (data?.data?.invitations ?? []) as MatchInvitation[];
  const pendingCount = invitations.length;

  // Per-card action lock so only the card being acted on shows a spinner.
  const [actingId, setActingId] = useState<string | null>(null);

  // CRUD — Update (accept) / Delete (decline) an invitation.
  // All calls hit the deployed backend via invitationsApi (EXPO_PUBLIC_API_URL).
  const acceptMutation = useMutation({
    mutationFn: (matchId: string) => invitationsApi.accept(matchId),
    onSuccess: (_res, matchId) => {
      queryClient.invalidateQueries({ queryKey: ['invitations', 'mine'] });
      queryClient.invalidateQueries({ queryKey: ['matches'] });
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
      router.replace(`/match/${matchId}` as never);
    },
    onError: () => setActingId(null),
  });

  const declineMutation = useMutation({
    mutationFn: (matchId: string) => invitationsApi.decline(matchId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invitations', 'mine'] });
      setActingId(null);
    },
    onError: () => setActingId(null),
  });

  const handleAccept = (inv: MatchInvitation) => {
    setActingId(inv.id);
    acceptMutation.mutate(inv.matchId);
  };

  const handleDecline = (inv: MatchInvitation) => {
    setActingId(inv.id);
    declineMutation.mutate(inv.matchId);
  };

  // Real-time: a new invitation arrives → refresh the list + tab badge.
  useEffect(() => {
    const unsub = socket.on('match:invitation-received', () => {
      queryClient.invalidateQueries({ queryKey: ['invitations', 'mine'] });
    });
    return unsub;
  }, [socket, queryClient]);

  const openMatch = useCallback(
    (matchId: string) => {
      router.push(`/match/${matchId}` as never);
    },
    [router]
  );

  return (
    <Screen header={<Header title="Invitations" showBack={false} />}>
      <View style={styles.headerRow}>
        <Text style={[styles.heading, { color: colors.text }]}>Invitations</Text>
        {pendingCount > 0 ? (
          <Badge label={`${pendingCount} Pending`} tone="red" />
        ) : (
          <Badge label="Up to date" tone="green" />
        )}
      </View>

      {isLoading ? (
        <Loader text="Loading invitations..." />
      ) : isError ? (
        <EmptyState
          icon={<Ionicons name="cloud-offline-outline" size={36} color={colors.textSecondary} />}
          title="Couldn't load invitations"
          message="Check your connection and pull to refresh."
          action={
            <Pressable onPress={() => refetch()}>
              <Text style={{ color: colors.primary, fontWeight: '700' }}>Retry</Text>
            </Pressable>
          }
        />
      ) : pendingCount === 0 ? (
        <EmptyState
          icon={<Ionicons name="mail-outline" size={36} color={colors.textSecondary} />}
          title="No invitations yet."
          message="When another player invites you to a match, their invitation will appear here."
          action={
            <Pressable onPress={() => refetch()}>
              <Text style={{ color: colors.primary, fontWeight: '700' }}>Refresh</Text>
            </Pressable>
          }
        />
      ) : (
        <ScrollView
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={isFetching}
              onRefresh={() => refetch()}
              tintColor={colors.primary}
            />
          }
        >
          {invitations.map((inv) => {
            const match = inv.match;
            const inviter = match?.creator;
            return (
              <View
                key={inv.id}
                style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}
              >
                <View style={styles.cardTop}>
                  <Avatar
                    username={inviter?.username}
                    uri={inviter?.avatarUrl ?? undefined}
                    avatarId={inviter?.avatarId}
                    size="md"
                  />
                  <View style={styles.cardTopInfo}>
                    <Text style={[styles.inviterName, { color: colors.text }]}>
                      {inviter?.username ?? 'A player'}
                    </Text>
                    <Text style={[styles.inviterSub, { color: colors.textSecondary }]}>
                      invited you to a match
                    </Text>
                  </View>
                  <Badge label={match?.gameMode ?? 'Match'} tone="blue" />
                </View>

                <Text style={[styles.matchTitle, { color: colors.text }]}>{match?.title}</Text>

                <View style={styles.metaRow}>
                  <View style={styles.metaItem}>
                    <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>STAKE</Text>
                    <MoneyText amount={match?.entryFee ?? 0} variant="gold" style={styles.metaValue} />
                  </View>
                  <View style={styles.metaItem}>
                    <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>PRIZE</Text>
                    <MoneyText amount={match?.prizePool ?? 0} variant="green" style={styles.metaValue} />
                  </View>
                  <View style={styles.metaItem}>
                    <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>PLATFORM</Text>
                    <Text style={[styles.metaValue, { color: colors.text }]}>{match?.platform}</Text>
                  </View>
                </View>

                <View style={styles.actionRow}>
                  <Button
                    title="Decline"
                    variant="outline"
                    size="md"
                    onPress={() => handleDecline(inv)}
                    loading={actingId === inv.id && declineMutation.isPending}
                    disabled={actingId === inv.id}
                    style={styles.actionBtn}
                  />
                  <View style={styles.actionSpacer} />
                  <Button
                    title="ENTER MATCH"
                    variant="primary"
                    size="md"
                    onPress={() => handleAccept(inv)}
                    loading={actingId === inv.id && acceptMutation.isPending}
                    disabled={actingId === inv.id}
                    style={styles.actionBtn}
                  />
                </View>

                <Button
                  title="VIEW MATCH"
                  variant="ghost"
                  size="sm"
                  icon="ChevronRight"
                  onPress={() => openMatch(inv.matchId)}
                  style={styles.viewButton}
                />
              </View>
            );
          })}
          <View style={{ height: 24 }} />
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  heading: {
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  list: {
    paddingBottom: 24,
  },
  card: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: 16,
    marginBottom: 14,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  cardTopInfo: {
    flex: 1,
  },
  inviterName: {
    fontSize: 16,
    fontWeight: '800',
  },
  inviterSub: {
    fontSize: 13,
    marginTop: 2,
  },
  matchTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 18,
    marginBottom: 14,
  },
  metaItem: {},
  metaLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  metaValue: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 2,
  },
  viewButton: {
    alignSelf: 'stretch',
    marginTop: 10,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  actionBtn: {
    flex: 1,
  },
  actionSpacer: {
    width: 10,
  },
});
