/**
 * Matches — browse all lobbies with filters + create CTA.
 */
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { BrandColors, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { matchesApi } from '@/api';
import { useSocket } from '@/hooks/use-socket';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { Chip } from '@/components/ui/Chip';
import { MatchCard } from '@/components/match/MatchCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { Loader } from '@/components/ui/Loader';
import { Button } from '@/components/ui/Button';
import type { MatchStatus } from '@/api/types';

const STATUS_FILTERS: { label: string; value: MatchStatus | 'ALL' }[] = [
  { label: 'All', value: 'ALL' },
  { label: 'Open', value: 'WAITING_FOR_PLAYER' },
  { label: 'Live', value: 'PLAYING' },
  { label: 'Completed', value: 'COMPLETED' },
];

const GAME_MODES = ['ALL', '1v1', '2v2', '3v3', 'Tournament'] as const;

export default function MatchesScreen() {
  const router = useRouter();
  const colors = useTheme();
  const queryClient = useQueryClient();
  const socket = useSocket();

const [status, setStatus] = useState<MatchStatus | 'ALL'>('WAITING_FOR_PLAYER');
  const [mode, setMode] = useState<string>('ALL');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['matches', status, mode],
    queryFn: () =>
      matchesApi.list({
        status: status === 'ALL' ? undefined : status,
        gameMode: mode === 'ALL' ? undefined : mode,
      }),
  });

  const refresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['matches', status, mode] });
  }, [queryClient, status, mode]);

  useEffect(() => {
    const unsubNew = socket.on('lobby:new', refresh);
    const unsubUpdate = socket.on('lobby:update', refresh);
    return () => {
      unsubNew();
      unsubUpdate();
    };
  }, [socket, refresh]);

  const matches = data?.data.matches ?? [];

  return (
    <Screen
      header={<Header title="Matches" subtitle="Browse lobbies & tournaments" />}
    >
      {/* Filter row */}
      <View style={styles.filters}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {STATUS_FILTERS.map((f) => (
            <Chip
              key={f.value}
              label={f.label}
              selected={status === f.value}
              onPress={() => setStatus(f.value)}
            />
          ))}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {GAME_MODES.map((m) => (
            <Chip
              key={m}
              label={m === 'ALL' ? 'All modes' : m}
              selected={mode === m}
              onPress={() => setMode(m)}
            />
          ))}
        </ScrollView>
      </View>

      {isLoading ? (
        <Loader text="Loading matches..." />
      ) : isError ? (
        <EmptyState
          icon={<Ionicons name="cloud-offline-outline" size={36} color={colors.textSecondary} />}
          title="Couldn't load matches"
          message="Check your connection and try again."
          action={
            <Pressable onPress={() => refetch()}>
              <Text style={{ color: colors.primary, fontWeight: '700' }}>Retry</Text>
            </Pressable>
          }
        />
      ) : matches.length === 0 ? (
        <EmptyState
          icon={<Ionicons name="game-controller-outline" size={36} color={colors.textSecondary} />}
          title="No matches here"
          message={status === 'OPEN' ? 'No open lobbies right now. Create one and invite players!' : 'Try a different filter.'}
          action={
            <Button title="Create a match" onPress={() => router.push('/match/create' as never)} />
          }
        />
      ) : (
        <>
          <Text style={[styles.count, { color: colors.textSecondary }]}>
            {matches.length} match{matches.length !== 1 ? 'es' : ''}
          </Text>
          {matches.map((m, i) => (
            <MatchCard key={m.id} match={m} index={i} />
          ))}
        </>
      )}

      <View style={styles.fab}>
<Button
          title="Create match"
          variant="gold"
          onPress={() => router.push('/match/create' as never)}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  filters: { gap: 10, marginBottom: 16 },
  chipRow: { gap: 8, paddingRight: 8 },
  count: { fontSize: 13, fontWeight: '600', marginBottom: 12 },
  fab: { marginTop: 4 },
});

