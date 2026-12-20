/**
 * Invite Opponent — search users, invite by username/phone, share via WhatsApp.
 */
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { BrandColors, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { invitationsApi, matchesApi } from '@/api';
import type { Match, User } from '@/api/types';
import { extractError } from '@/api/client';
import { playSound } from '@/lib/sounds';
import { hapticLight, hapticMedium, hapticSuccess } from '@/lib/haptics';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Loader } from '@/components/ui/Loader';
import { MoneyText } from '@/components/ui/MoneyText';

type UserSearchResult = User;

export default function InviteOpponentScreen() {
  const router = useRouter();
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  const colors = useTheme();
  const queryClient = useQueryClient();

  const [searchQuery, setSearchQuery] = useState('');
  const [whatsappPhone, setWhatsappPhone] = useState('');
  const [invitingId, setInvitingId] = useState<string | null>(null);

  const { data: matchData, isLoading: matchLoading, isError: matchError } = useQuery({
    queryKey: ['match', matchId],
    queryFn: () => matchesApi.get(matchId),
    enabled: !!matchId,
  });

  const { data: searchData, isLoading: searchLoading, refetch: refetchSearch } = useQuery({
    queryKey: ['users', 'search', searchQuery],
    queryFn: () => invitationsApi.searchUsers(searchQuery),
    enabled: searchQuery.length >= 1,
  });

  const { data: invitationsData, refetch: refetchMatchInvitations } = useQuery({
    queryKey: ['invitations', 'forMatch', matchId],
    queryFn: () => invitationsApi.listForMatch(matchId),
    enabled: !!matchId,
  });

  const inviteMutation = useMutation({
    mutationFn: (user: User) =>
      invitationsApi.invite(matchId, { username: user.username }),
    onSuccess: () => {
      playSound('join_match');
      hapticSuccess();
      refetchMatchInvitations();
      setInvitingId(null);
      router.replace(`/match/invitation-sent/${matchId}` as never);
    },
    onError: () => {
      setInvitingId(null);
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

  const handleInvite = async (user: User) => {
    setInvitingId(user.id);
    try {
      await inviteMutation.mutateAsync(user);
    } catch {
      // error handled by mutation
    }
  };

  const searchUsers = (searchData?.data?.users ?? []) as User[];
  const match: Match | undefined = matchData?.data?.match;

  if (matchLoading) {
    return (
      <Screen header={<Header title="Invite Opponent" showBack />}>
        <Loader text="Loading match..." />
      </Screen>
    );
  }

  if (matchError || !match) {
    return (
      <Screen header={<Header title="Invite Opponent" showBack />}>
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

  return (
    <Screen header={<Header title="Invite Opponent" showBack />}>
      <View style={[styles.matchCard, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
        <Text style={[styles.matchTitle, { color: colors.text }]}>{match.title}</Text>
        <View style={styles.matchRow}>
          <Text style={[styles.matchLabel, { color: colors.textSecondary }]}>Game</Text>
          <Text style={[styles.matchValue, { color: colors.text }]}>{match.gameMode}</Text>
        </View>
        <View style={styles.matchRow}>
          <Text style={[styles.matchLabel, { color: colors.textSecondary }]}>Stake</Text>
          <MoneyText amount={match.entryFee} variant="red" style={styles.matchValue} />
        </View>
        <View style={styles.matchRow}>
          <Text style={[styles.matchLabel, { color: colors.textSecondary }]}>Prize Pool</Text>
          <MoneyText amount={match.prizePool} variant="gold" style={styles.matchValue} />
        </View>
        {match.publicMatchCode && (
          <View style={styles.matchRow}>
            <Text style={[styles.matchLabel, { color: colors.textSecondary }]}>Match ID</Text>
            <Text style={[styles.matchValue, { color: BrandColors.kickstakeRedLight }]}>{match.publicMatchCode}</Text>
          </View>
        )}
        {match.roomCode && (
          <View style={styles.matchRow}>
            <Text style={[styles.matchLabel, { color: colors.textSecondary }]}>eFootball Room</Text>
            <Text style={[styles.matchValue, { color: colors.text }]}>{match.roomCode}</Text>
          </View>
        )}
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Search KickStake User</Text>
        <Text style={[styles.sectionHint, { color: colors.textSecondary }]}>
          Find a player by username to challenge.
        </Text>

        <View style={styles.spacer} />
        <Input
          placeholder="Search username..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          leftIcon={<Ionicons name="search-outline" size={18} color={colors.textSecondary} />}
          autoCapitalize="none"
        />

        {searchLoading ? (
          <Loader text="Searching..." />
        ) : searchQuery.length >= 1 && searchUsers.length === 0 ? (
          <EmptyState
            icon={<Ionicons name="person-outline" size={36} color={colors.textSecondary} />}
            title="No users found"
            message="Try a different username."
          />
        ) : (
          <View style={styles.userList}>
            {searchUsers.map((user) => (
              <View key={user.id} style={[styles.userRow, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
                <Avatar username={user.username} uri={user.avatarUrl} avatarId={user.avatarId} size="md" />
                <View style={styles.userInfo}>
                  <Text style={[styles.userName, { color: colors.text }]}>{user.username}</Text>
                  <View style={styles.userMeta}>
                    <Badge label={user.isOnline ? 'Online' : 'Offline'} tone={user.isOnline ? 'green' : 'neutral'} />
                    <Text style={[styles.userRating, { color: colors.textSecondary }]}>Rating: {user.rating}</Text>
                  </View>
                </View>
                <Pressable
                  onPress={() => handleInvite(user)}
                  disabled={invitingId === user.id}
                  style={[styles.inviteBtn, { backgroundColor: BrandColors.kickstakeRed }]}
                >
                  <Text style={styles.inviteBtnText}>INVITE</Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Share via WhatsApp</Text>
        <Text style={[styles.sectionHint, { color: colors.textSecondary }]}>
          Send an invitation link directly to a friends WhatsApp.
        </Text>

        <View style={styles.spacer} />
        <Input
          placeholder="07XX XXX XXX"
          value={whatsappPhone}
          onChangeText={setWhatsappPhone}
          keyboardType="phone-pad"
          leftIcon={<Ionicons name="logo-whatsapp" size={18} color="#25D366" />}
        />
        <View style={styles.spacer} />
        <Button
          title="Share via WhatsApp"
          onPress={() => {
            const phone = whatsappPhone;
            if (!phone) return;
            whatsappMutation.mutate(phone);
          }}
          loading={whatsappMutation.isPending}
        />
        <View style={styles.spacer} />
        <Button
          title="Copy Invitation Link"
          variant="outline"
          onPress={() => copyLinkMutation.mutate()}
          loading={copyLinkMutation.isPending}
        />
      </View>

      {(invitationsData?.data?.invitations ?? []).length > 0 && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Pending Invitations</Text>
          {(invitationsData?.data?.invitations ?? []).map((inv: any) => (
            <View key={inv.id} style={[styles.inviteCard, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
              <View style={styles.inviteInfo}>
                <Text style={[styles.inviteTitle, { color: colors.text }]}>
                  {inv.invitee?.username ?? 'Unknown user'}
                </Text>
                <Text style={[styles.inviteSub, { color: colors.textSecondary }]}>
                  {inv.status}
                </Text>
              </View>
              <Badge label={inv.status} tone="gold" />
            </View>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  matchCard: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: 16,
    marginBottom: 20,
  },
  matchTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 12,
    letterSpacing: -0.3,
  },
  matchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  matchLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  matchValue: {
    fontSize: 15,
    fontWeight: '800',
  },
  section: { 
    marginBottom: 24 
  },
  sectionTitle: { 
    fontSize: 18, 
    fontWeight: '800', 
    letterSpacing: -0.3, marginBottom: 4 },
  sectionHint: { fontSize: 13, color: '#9CA3AF', lineHeight: 18 },
  spacer: { height: 12 },
  userList: { gap: 8, marginTop: 12 },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: Radius.lg,
    borderWidth: 1,
  },
  userInfo: { 
    flex: 1 
  },
  userName: { 
    fontSize: 15, 
    
    fontWeight: '800' },
  userMeta: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  userRating: { fontSize: 12, fontWeight: '600' },
  inviteBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inviteBtnText: { 
    color: '#FFFFFF', 
    fontSize: 12, 
    fontWeight: '900' },
  inviteCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: Radius.lg,
    borderWidth: 1,
    marginBottom: 8,
  },
  inviteInfo: { 
    flex: 1 
  },
  inviteTitle: { 
    fontSize: 14, 
    fontWeight: '700' 
  },
  inviteSub: { 
    fontSize: 12, 
    marginTop: 2 
  },
});
