/**
 * Match Created — shown after creator successfully creates a match.
 * Fetches the real match data and provides invite/share options.
 */
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BrandColors, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { matchesApi } from '@/api';
import { playSound } from '@/lib/sounds';
import { hapticMedium } from '@/lib/haptics';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/Button';
import { MoneyText } from '@/components/ui/MoneyText';
import { EmptyState } from '@/components/ui/EmptyState';
import { Loader } from '@/components/ui/Loader';

export default function MatchCreatedScreen() {
  const router = useRouter();
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  const colors = useTheme();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['match', matchId],
    queryFn: () => matchesApi.get(matchId),
    enabled: !!matchId,
  });

  if (isLoading) {
    return (
      <Screen header={<Header title="Match Created" showBack />}>
        <Loader text="Loading match..." />
      </Screen>
    );
  }

  if (isError || !data?.data?.match) {
    return (
      <Screen header={<Header title="Match Created" showBack />}>
        <EmptyState
          icon={<Ionicons name="alert-circle-outline" size={36} color={colors.textSecondary} />}
          title="Could not load match"
          message="Please try again."
          action={
            <Pressable onPress={() => refetch()}>
              <Text style={{ color: colors.primary, fontWeight: '700' }}>Retry</Text>
            </Pressable>
          }
        />
      </Screen>
    );
  }

  const match = data.data.match;

  return (
    <Screen
      header={<Header title="Match Created" showBack />}
    >
      <LinearGradient colors={[BrandColors.kickstakeRed, BrandColors.kickstakeRedDark]} style={styles.hero}>
        <Text style={styles.heroTitle}>Match Created</Text>
        <Text style={styles.heroSubtitle}>Your match is ready. Invite an opponent to start playing.</Text>
      </LinearGradient>

      <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>Match Details</Text>

        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Stake</Text>
          <MoneyText amount={match.entryFee} variant="green" style={styles.value} />
        </View>

        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Game</Text>
          <Text style={[styles.value, { color: colors.text }]}>{match.gameMode}</Text>
        </View>

        {match.roomCode ? (
          <View style={styles.row}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>eFootball Room</Text>
            <View style={styles.codeRow}>
              <Text style={[styles.value, { color: BrandColors.gold }]}>{match.roomCode}</Text>
              <Pressable
                onPress={() => {
                  // Copy room code to clipboard
                }}
                style={[styles.copyBtn, { backgroundColor: colors.backgroundSelected }]}
              >
                <Ionicons name="copy-outline" size={18} color={colors.text} />
              </Pressable>
            </View>
          </View>
        ) : null}

        {match.publicMatchCode ? (
          <View style={styles.row}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Match ID</Text>
            <Text style={[styles.value, { color: BrandColors.kickstakeRedLight }]}>{match.publicMatchCode}</Text>
          </View>
        ) : null}

        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Prize Pool</Text>
          <MoneyText amount={match.prizePool} variant="gold" style={styles.value} />
        </View>
      </View>

      <View style={styles.actions}>
        <Button
          title="Invite Opponent"
          onPress={() => router.push(`/match/invite/${match.id}` as never)}
          size="lg"
          haptic
        />
        <View style={styles.spacer} />
        <Button
          title="Share Match Link"
          variant="outline"
          onPress={() => router.push(`/match/invite/${match.id}` as never)}
          size="lg"
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: Radius.xl,
    padding: 24,
    marginBottom: 16,
    alignItems: 'center',
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  heroSubtitle: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  card: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: 20,
    marginBottom: 20,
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
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  copyBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    gap: 12,
  },
  spacer: {
    height: 12,
  },
});
