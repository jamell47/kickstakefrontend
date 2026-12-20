/**
 * Create match — premium dark form for new lobby (real API).
 */
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { BrandColors, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { matchesApi } from '@/api';
import { extractError } from '@/api/client';
import { playSound } from '@/lib/sounds';
import { hapticMedium } from '@/lib/haptics';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Chip } from '@/components/ui/Chip';

const GAME_MODES = ['1v1', '2v2', '3v3', 'Tournament', 'Custom'] as const;
const PLATFORMS = ['PS5', 'PS4', 'PC', 'Mobile', 'Crossplay'] as const;
const ENTRY_FEES = [50, 100, 250, 500, 1000];

export default function CreateMatchScreen() {
  const router = useRouter();
  const colors = useTheme();
  const queryClient = useQueryClient();

  const [title, setTitle] = useState('');
  const [gameMode, setGameMode] = useState<string>('1v1');
  const [platform, setPlatform] = useState<string>('PS5');
  const [entryFee, setEntryFee] = useState<string>('100');
  const [maxPlayers, setMaxPlayers] = useState<string>('2');
  const [efootballRoomId, setEfootballRoomId] = useState('');
  const [error, setError] = useState<string | null>(null);

  const platformFeePercent = 10;
  const fee = Number(entryFee) || 0;
  const players = Number(maxPlayers) || 2;
  const totalStake = fee * players;
  const platformFee = Math.round(totalStake * (platformFeePercent / 100));
  const prizePool = Math.max(0, totalStake - platformFee);

  const mutation = useMutation({
    mutationFn: () =>
      matchesApi.create({
        title: title.trim(),
        gameMode,
        platform,
        entryFee: fee,
        maxPlayers: players,
        scheduledAt: undefined,
        efootballRoomId: efootballRoomId.trim() || undefined,
      }),
    onSuccess: (res) => {
      playSound('start_match');
      hapticMedium();
      // Refresh existing match queries so the new match appears on Home immediately.
      queryClient.invalidateQueries({ queryKey: ['matches'] });
      router.replace(`/match/match-created?matchId=${res.data.match.id}` as never);
    },
    onError: (e) => setError(extractError(e, 'Could not create match')),
  });

  const submit = () => {
    if (title.trim().length < 3) {
      setError('Title must be at least 3 characters');
      return;
    }
    if (!efootballRoomId.trim()) {
      setError('eFootball Room ID is required');
      return;
    }
    if (!fee || fee < 10) {
      setError('Entry fee must be at least KES 10');
      return;
    }
    if (players < 2 || players > 64) {
      setError('Players must be between 2 and 64');
      return;
    }
    setError(null);
    mutation.mutate();
  };

  return (
    <Screen
      header={<Header title="Create Match" showBack />}
    >
      <Text style={[styles.label, { color: colors.textSecondary }]}>Match title</Text>
      <Input
        placeholder="e.g. Friday Night El Clasico"
        value={title}
        onChangeText={setTitle}
        leftIcon={<Ionicons name="pricetag-outline" size={18} color={colors.textSecondary} />}
      />

      <View style={styles.spacer} />

      <Text style={[styles.label, { color: colors.textSecondary }]}>Game mode</Text>
      <View style={styles.chipWrap}>
        {GAME_MODES.map((m) => (
          <Chip key={m} label={m} selected={gameMode === m} onPress={() => setGameMode(m)} />
        ))}
      </View>

      <View style={styles.spacer} />

      <Text style={[styles.label, { color: colors.textSecondary }]}>Platform</Text>
      <View style={styles.chipWrap}>
        {PLATFORMS.map((p) => (
          <Chip key={p} label={p} selected={platform === p} onPress={() => setPlatform(p)} />
        ))}
      </View>

      <View style={styles.spacer} />

      <Text style={[styles.label, { color: colors.textSecondary }]}>Entry fee (KES)</Text>
      <Input
        placeholder="100"
        value={entryFee}
        onChangeText={setEntryFee}
        keyboardType="number-pad"
        leftIcon={<Ionicons name="cash-outline" size={18} color={colors.textSecondary} />}
      />
      <View style={styles.quickRow}>
        {ENTRY_FEES.map((f) => (
          <Chip key={f} label={`${f}`} selected={entryFee === String(f)} onPress={() => setEntryFee(String(f))} />
        ))}
      </View>

      <View style={styles.spacer} />

      <Text style={[styles.label, { color: colors.textSecondary }]}>Max players</Text>
      <Input
        placeholder="2"
        value={maxPlayers}
        onChangeText={setMaxPlayers}
        keyboardType="number-pad"
        hint="For 1v1 use 2, for 2v2 use 4, etc."
        leftIcon={<Ionicons name="people-outline" size={18} color={colors.textSecondary} />}
      />

      <View style={styles.spacer} />

      <Text style={[styles.label, { color: colors.textSecondary }]}>eFootball Room ID</Text>
      <Input
        placeholder="Enter the eFootball room code (e.g. 847291)"
        value={efootballRoomId}
        onChangeText={setEfootballRoomId}
        keyboardType="number-pad"
        leftIcon={<Ionicons name="game-controller-outline" size={18} color={colors.textSecondary} />}
        helperText="Create a room in eFootball first, then enter the room ID here."
      />

      <View style={styles.spacer} />

      <View style={[styles.breakdownCard, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
        <Text style={[styles.breakdownTitle, { color: colors.text }]}>Entry fee breakdown</Text>
        <View style={styles.breakdownRow}>
          <Text style={[styles.breakdownLabel, { color: colors.textSecondary }]}>Total stake</Text>
          <Text style={[styles.breakdownValue, { color: colors.text }]}>KES {totalStake.toLocaleString()}</Text>
        </View>
        <View style={styles.breakdownRow}>
          <Text style={[styles.breakdownLabel, { color: colors.textSecondary }]}>Platform fee ({platformFeePercent}%)</Text>
          <Text style={[styles.breakdownValue, { color: colors.red }]}>- KES {platformFee.toLocaleString()}</Text>
        </View>
        <View style={[styles.breakdownRow, styles.breakdownTotal, { borderTopColor: colors.border }]}>
          <Text style={[styles.breakdownLabel, { color: colors.textSecondary }]}>Prize pool</Text>
          <Text style={[styles.breakdownValue, { color: BrandColors.greenLight }]}>KES {prizePool.toLocaleString()}</Text>
        </View>
      </View>

      {error ? (
        <View style={[styles.errorBox, { backgroundColor: colors.red + '1A' }]}>
          <Ionicons name="alert-circle" size={18} color={colors.red} />
          <Text style={[styles.errorText, { color: colors.red }]}>{error}</Text>
        </View>
      ) : null}

      <Button
        title="Create Match"
        onPress={submit}
        loading={mutation.isPending}
        size="lg"
        haptic
      />

      <Text style={[styles.feeNote, { color: colors.textSecondary }]}>
        Entry fee is deducted from your wallet when the match is created.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { 
    fontSize: 13, 
    fontWeight: '700', 
    marginBottom: 8, 
    marginLeft: 2, 
    textTransform: 'uppercase' 
  },
  spacer: { 
    height: 18 
  },
  chipWrap: { 
    flexDirection: 'row', 
    gap: 8, 
    flexWrap: 'wrap' 
  },
  quickRow: { 
    flexDirection: 'row', 
    gap: 8,
     flexWrap: 'wrap', 
     marginTop: 12 },
  breakdownCard: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: 18,
    marginBottom: 16,
  },
  breakdownTitle: { 
    fontSize: 15, 
    fontWeight: '800', 
    marginBottom: 12 
  },
  breakdownRow: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginBottom: 8 
  },
  breakdownTotal: { 
    borderTopWidth: 1, 
    paddingTop: 10, 
    marginTop: 4, 
    marginBottom: 0 
  },
  breakdownLabel: { 
    fontSize: 13, 
    fontWeight: '600' 
  },
  breakdownValue: { 
    fontSize: 14, 
    fontWeight: '800' 
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: Radius.md,
    marginBottom: 16,
  },
  errorText: { 
    fontSize: 13.5, 
    fontWeight: '600', 
    flex: 1 
  },
  feeNote: { 
    fontSize: 12, 
    textAlign: 'center', 
    marginTop: 16, 
    lineHeight: 18 
  },
});
