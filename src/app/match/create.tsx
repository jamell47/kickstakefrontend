/**
 * Create match — form for new lobby (real API).
 */
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useMutation } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { BrandColors, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { matchesApi } from '@/api';
import { extractError } from '@/api/client';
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

  const [title, setTitle] = useState('');
  const [gameMode, setGameMode] = useState<string>('1v1');
  const [platform, setPlatform] = useState<string>('PS5');
  const [entryFee, setEntryFee] = useState<string>('100');
  const [maxPlayers, setMaxPlayers] = useState<string>('2');
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () =>
      matchesApi.create({
        title: title.trim(),
        gameMode,
        platform,
        entryFee: Number(entryFee),
        maxPlayers: Number(maxPlayers),
      }),
    onSuccess: (res) => {
      router.replace(`/match/${res.data.match.id}` as never);
    },
    onError: (e) => setError(extractError(e, 'Could not create match')),
  });

  const submit = () => {
    if (title.trim().length < 3) {
      setError('Title must be at least 3 characters');
      return;
    }
    const fee = Number(entryFee);
    if (!fee || fee < 10) {
      setError('Entry fee must be at least KES 10');
      return;
    }
    const max = Number(maxPlayers);
    if (!max || max < 2 || max > 64) {
      setError('Players must be between 2 and 64');
      return;
    }
    setError(null);
    mutation.mutate();
  };

  const estimatedPrize = Number(entryFee) * Number(maxPlayers) * 0.9 || 0;

  return (
    <Screen
      header={<Header title="Create match" showBack />}
    >
      <Input
        label="Match title"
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

      <Input
        label="Entry fee (KES)"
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

      <Input
        label="Max players"
        placeholder="2"
        value={maxPlayers}
        onChangeText={setMaxPlayers}
        keyboardType="number-pad"
        hint="For 1v1 use 2, for 2v2 use 4, etc."
        leftIcon={<Ionicons name="people-outline" size={18} color={colors.textSecondary} />}
      />

      <View style={styles.spacer} />

      <View style={[styles.prizeBox, { backgroundColor: BrandColors.gold + '14', borderColor: BrandColors.gold + '44' }]}>
        <Ionicons name="trophy-outline" size={22} color={BrandColors.gold} />
        <View>
          <Text style={[styles.prizeLabel, { color: colors.textSecondary }]}>Estimated prize pool</Text>
          <Text style={[styles.prizeValue, { color: BrandColors.gold }]}>
            KES {estimatedPrize.toLocaleString('en-KE')}
          </Text>
        </View>
      </View>

      {error ? (
        <View style={[styles.errorBox, { backgroundColor: colors.red + '1A' }]}>
          <Ionicons name="alert-circle" size={18} color={colors.red} />
          <Text style={[styles.errorText, { color: colors.red }]}>{error}</Text>
        </View>
      ) : null}

      <Button
        title="Create match"
        variant="gold"
        size="lg"
        onPress={submit}
        loading={mutation.isPending}
      />

      <Text style={[styles.feeNote, { color: colors.textSecondary }]}>
        A 10% platform fee is included. Entry fee is deducted from your wallet on creation.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  spacer: { height: 16 },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 8, marginLeft: 2 },
  chipWrap: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  quickRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 12 },
  prizeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: Radius.lg,
    borderWidth: 1,
    marginBottom: 16,
  },
  prizeLabel: { fontSize: 12, fontWeight: '600' },
  prizeValue: { fontSize: 22, fontWeight: '900', marginTop: 2 },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: Radius.md,
    marginBottom: 16,
  },
  errorText: { fontSize: 13.5, fontWeight: '600', flex: 1 },
  feeNote: { fontSize: 12, textAlign: 'center', marginTop: 16, lineHeight: 18 },
});

