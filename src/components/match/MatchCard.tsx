/**
 * MatchCard — premium lobby card with prize, mode, players.
 */
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { BrandColors, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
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
  REFUNDED: 'Refunded',
  INVITATION_PENDING: 'Inviting',
  INVITATION_ACCEPTED: 'Joined',
};

interface MatchCardProps {
  match: Match;
  index?: number;
}

export function MatchCard({ match, index = 0 }: MatchCardProps) {
  const router = useRouter();
  const colors = useTheme();

  const gradientColors =
    match.status === 'OPEN'
      ? ([BrandColors.kickstakeRed + 'CC', BrandColors.kickstakeRedDark] as const)
      : match.status === 'IN_PROGRESS'
        ? ([BrandColors.green + 'CC', BrandColors.kickstakeRedDark] as const)
        : ([BrandColors.surfaceSecondary, BrandColors.surface] as const);

  return (
    <Animated.View entering={FadeInUp.duration(350).delay(index * 60)}>
      <Pressable
        onPress={() => router.push(`/match/${match.id}` as never)}
        style={({ pressed }) => [{ opacity: pressed ? 0.92 : 1, transform: [{ scale: pressed ? 0.985 : 1 }] }]}
      >
        <LinearGradient colors={gradientColors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
          <View style={styles.topRow}>
            <View style={styles.badges}>
              <Badge label={match.gameMode} tone="blue" />
              <Badge label={match.platform} tone="navy" />
              <Badge label={STATUS_LABEL[match.status]} tone={STATUS_TONE[match.status]} />
            </View>
            {match.joined ? <Badge label="Joined" tone="green" /> : null}
          </View>

          <Text style={styles.title} numberOfLines={1}>
            {match.title}
          </Text>

          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Ionicons name="trophy" size={18} color={BrandColors.gold} />
              <View>
                <Text style={styles.statLabel}>Prize pool</Text>
                <MoneyText amount={match.prizePool} variant="gold" style={styles.statValue} />
              </View>
            </View>
            <View style={styles.stat}>
              <Ionicons name="people" size={18} color={colors.textSecondary} />
              <View>
                <Text style={styles.statLabel}>Players</Text>
                <Text style={[styles.statValue, { color: colors.text }]}>
                  {match.playerCount}/{match.maxPlayers}
                </Text>
              </View>
            </View>
            <View style={styles.stat}>
              <Ionicons name="cash-outline" size={18} color={BrandColors.greenLight} />
              <View>
                <Text style={styles.statLabel}>Entry fee</Text>
                <MoneyText amount={match.entryFee} variant="green" style={styles.statValue} />
              </View>
            </View>
          </View>

          <View style={styles.footer}>
            <View style={styles.avatars}>
              {match.players.slice(0, 5).map((p, i) => (
                <View key={p.id} style={{ marginLeft: i === 0 ? 0 : -10 }}>
                  <Avatar source={p.user?.avatarUrl ?? undefined} avatarId={p.user?.avatarId} size="sm" />
                </View>
              ))}
              {match.players.slice(0, 5).map((p) => (
                <View key={`info-${p.id}`} style={{ marginLeft: 4 }}>
                  <Badge label={p.user?.username ?? ''} tone="neutral" />
                </View>
              ))}
              {match.playerCount === 0 ? (
                <Text style={[styles.emptyPlayers, { color: colors.textSecondary }]}>
                  No players yet — be the first
                </Text>
              ) : null}
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
          </View>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.xl,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  badges: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  title: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '800',
    marginBottom: 12,
    letterSpacing: -0.3,
  },
  statsRow: { flexDirection: 'row', gap: 20, marginBottom: 14 },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statLabel: { fontSize: 11, color: 'rgba(255,255,255,0.6)', fontWeight: '600' },
  statValue: { fontSize: 15, marginTop: 1 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  avatars: { flexDirection: 'row', alignItems: 'center' },
  emptyPlayers: { fontSize: 12.5, fontWeight: '600', marginLeft: 4 },
});

