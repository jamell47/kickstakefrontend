/**
 * Match Ready (opponent view) — Step 7.
 *
 * Opened when the opponent taps the "Your match is ready" notification
 * (or deep link). Shows opponent info, stake, room code with Copy +
 * Open eFootball, and an "I'm Ready" button.
 *
 * Also handles:
 *   - START_PENDING: both players READY → START MATCH button
 *   - 3-second countdown after both players press START
 *   - Match Finished state where players submit results.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import * as WebBrowser from 'expo-web-browser';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BrandColors, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuthStore } from '@/store/auth-store';
import { matchesApi } from '@/api';
import { extractError } from '@/api/client';
import { useSocket, joinMatchRoom, leaveMatchRoom } from '@/hooks/use-socket';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Avatar } from '@/components/ui/Avatar';
import { Loader } from '@/components/ui/Loader';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatRoomCode } from '@/lib/room-code';
import { playSound } from '@/lib/sounds';
import { hapticSuccess, hapticMedium } from '@/lib/haptics';

export default function MatchReadyScreen() {
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  const router = useRouter();
  const colors = useTheme();
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const socket = useSocket();
  const [copied, setCopied] = useState(false);
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [countdown, setCountdown] = useState<number | null>(null);
  const [matchStarted, setMatchStarted] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const countdownRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['match', matchId],
    queryFn: () => matchesApi.get(matchId),
    enabled: !!matchId,
  });

  const match = data?.data.match;

  // Join room for realtime updates.
  useEffect(() => {
    if (matchId) {
      joinMatchRoom(matchId);
      return () => leaveMatchRoom(matchId);
    }
  }, [matchId]);

  const invalidate = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['match', matchId] });
    queryClient.invalidateQueries({ queryKey: ['matches'] });
  }, [queryClient, matchId]);

  // Realtime: when the match starts, navigate to the dedicated live match screen.
  const onMatchStarted = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['match', matchId] });
    if (matchId) router.replace(`/match/play/${matchId}` as never);
  }, [queryClient, matchId, router]);

  // Realtime: when opponent confirms start, refetch match to update UI.
  const onOpponentStartConfirmed = useCallback(() => {
    invalidate();
    hapticMedium();
  }, [invalidate]);

  // Realtime: when both players confirmed and match begins, start countdown.
  const onMatchStartedSocket = useCallback((payload: { matchStartTime: string; expiresAt: string }) => {
    console.log('[SOCKET] match:started received', { matchId, matchStartTime: payload?.matchStartTime, expiresAt: payload?.expiresAt });
    // Update query cache with server-authoritative timestamps so the 20-minute
    // countdown on the play screen is synchronized across both devices.
    if (payload?.matchStartTime) {
      queryClient.setQueryData(['match', matchId], (old: any) => {
        if (!old) return old;
        return {
          ...old,
          data: {
            ...old.data,
            match: {
              ...old.data.match,
              status: 'PLAYING',
              matchStartTime: payload.matchStartTime,
              expiresAt: payload.expiresAt,
              startedAt: payload.matchStartTime,
            },
          },
        };
      });
    }
    invalidate();
    hapticSuccess();
    playSound('start_match');
    setMatchStarted(true);
    setCountdown(3);
  }, [queryClient, matchId, invalidate]);

  // Realtime: when result is submitted/verified/settled, refetch match.
  const onResultEvent = useCallback(() => {
    invalidate();
    queryClient.invalidateQueries({ queryKey: ['wallet'] });
  }, [invalidate, queryClient]);

  // Auto-redirect to the live match screen when both players are ready.
  useEffect(() => {
    if (match?.status === 'PLAYING' || match?.status === 'IN_PROGRESS') {
      router.replace(`/match/play/${matchId}` as never);
    }
  }, [match?.status, matchId, router]);

  // Realtime: when opponent presses "I'm Ready"
  const onOpponentReady = useCallback((payload: any) => {
    console.log('[SOCKET] playerReady received', { matchId, creatorReady: payload?.match?.creatorReady, opponentReady: payload?.match?.opponentReady });
    invalidate();
  }, [invalidate]);

  // Realtime: when both players are ready
  const onBothPlayersReady = useCallback((payload: any) => {
    console.log('[SOCKET] bothPlayersReady received', { matchId, status: payload?.match?.status, creatorReady: payload?.match?.creatorReady, opponentReady: payload?.match?.opponentReady });
    invalidate();
  }, [invalidate]);

  useEffect(() => {
    const unsubs = [
      socket.on('matchStarted', onMatchStarted),
      socket.on('match:started', onMatchStartedSocket),
      socket.on('match:start_confirmed', onOpponentStartConfirmed),
      socket.on('match:update', invalidate),
      socket.on('playerReady', onOpponentReady),
      socket.on('bothPlayersReady', onBothPlayersReady),
      socket.on('resultSubmitted', onResultEvent),
      socket.on('resultVerified', onResultEvent),
      socket.on('matchDisputed', onResultEvent),
      socket.on('walletUpdated', onResultEvent),
      socket.on('settlementCompleted', onResultEvent),
      socket.on('adminDecision', onResultEvent),
      socket.on('matchFinished', onResultEvent),
      socket.on('matchReviewDecision', invalidate),
      socket.on('MATCH_EXPIRED', invalidate),
      socket.on('MATCH_SCREENSHOT_UPLOADED', invalidate),
      socket.on('MATCH_BOTH_SCREENSHOTS_SUBMITTED', invalidate),
    ];
    return () => {
      unsubs.forEach((u) => u());
    };
  }, [socket, onMatchStarted, onMatchStartedSocket, onOpponentStartConfirmed, invalidate, onOpponentReady, onBothPlayersReady, onResultEvent]);

  // Copy the room code.
  const copyRoomCode = useCallback(async () => {
    if (!match?.roomCode) return;
    await Clipboard.setStringAsync(match.roomCode);
    setCopied(true);
    matchesApi.ackReceipt(match.id, 'copied').catch(() => {});
    setTimeout(() => setCopied(false), 2000);
  }, [match]);

  // Acknowledge 'read' when this screen is opened.
  useEffect(() => {
    if (match?.roomCode && user?.id === match.opponentId) {
      matchesApi.ackReceipt(match.id, 'read').catch(() => {});
    }
  }, [match?.roomCode, match?.id, user?.id, match?.opponentId]);

  // Open eFootball (deep link to the app if available).
  const openEFootball = useCallback(() => {
    WebBrowser.openBrowserAsync('https://www.konami.com/wepes/mobile/en/').catch(() => {});
  }, []);

  const readyMutation = useMutation({
    mutationFn: () => {
      setActionError(null);
      console.log('[READY] Pressing ready for match:', matchId);
      return matchesApi.declareReady(matchId);
    },
    onSuccess: (res) => {
      console.log('[READY] Success:', res);
      setActionError(null);
      invalidate();
    },
    onError: (e: any) => {
      const errMsg = extractError(e);
      console.warn('[READY] Failed:', errMsg, e);
      setActionError(errMsg);
    },
  });

  const sendRoomMutation = useMutation({
    mutationFn: (code: string) => {
      setActionError(null);
      return matchesApi.sendRoomCode(matchId, code);
    },
    onSuccess: () => {
      setActionError(null);
      setRoomCodeInput('');
      invalidate();
    },
    onError: (e: any) => {
      const errMsg = extractError(e);
      console.warn('[SEND ROOM] Failed:', errMsg);
      setActionError(errMsg);
    },
  });

  const resultMutation = useMutation({
    mutationFn: (result: 'WIN' | 'LOSS') => matchesApi.submitResult(matchId!, result),
    onSuccess: () => {
      invalidate();
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
    },
    onError: (e) => console.warn(extractError(e)),
  });

  const confirmStartMutation = useMutation({
    mutationFn: () => {
      console.log('[START] Pressing start for match:', matchId, { isCreator });
      return matchesApi.confirmStart(matchId!);
    },
    onSuccess: (res) => {
      console.log('[START] Success:', { matchStarted: res.data?.matchStarted, waitingForOpponent: res.data?.waitingForOpponent, status: res.data?.match?.status });
      invalidate();
      if (res.data?.matchStarted) {
        // Both players confirmed — start the 3-second countdown
        hapticSuccess();
        playSound('start_match');
        setMatchStarted(true);
        setCountdown(3);
      } else if (res.data?.waitingForOpponent) {
        // Only this player confirmed — opponent still needs to press Start
        hapticMedium();
      }
    },
    onError: (e: any) => {
      const errMsg = extractError(e);
      console.warn('[START] Failed:', errMsg, e);
      setActionError(errMsg);
    },
  });

  // isMatchActive is derived from the server-authoritative match status so that
  // both players always agree on whether the match has started.
  const isMatchActive = match?.status === 'PLAYING' || match?.status === 'IN_PROGRESS';

  // Sync the local matchStarted flag (used for the 3-second countdown overlay)
  // with the server status. If we observe PLAYING via refetch/polling (e.g. when
  // the match:started socket event was briefly missed), still trigger the
  // countdown so the UX is consistent.
  useEffect(() => {
    if (isMatchActive && !matchStarted) {
      console.log('[MATCH] Status is active, starting countdown', { status: match?.status, matchId });
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMatchStarted(true);
      setCountdown(3);
    }
  }, [isMatchActive, matchStarted, match?.status, matchId]);

  // 3-second countdown effect
  useEffect(() => {
    if (countdown === null || countdown <= 0) {
      if (countdown === 0 && matchStarted) {
        // Countdown finished — navigate to match play screen
        router.replace(`/match/play/${matchId}` as never);
      }
      return;
    }

    countdownRef.current = setTimeout(() => {
      setCountdown((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);

    return () => {
      if (countdownRef.current) clearTimeout(countdownRef.current);
    };
  }, [countdown, matchStarted, matchId, router]);

  // Cleanup countdown on unmount
  useEffect(() => {
    return () => {
      if (countdownRef.current) clearTimeout(countdownRef.current);
    };
  }, []);

  // Polling fallback: refresh match state every 5 seconds while on this screen
  // This ensures both players see state changes even if Socket.IO events are missed
  useEffect(() => {
    if (!matchId) return;
    const interval = setInterval(() => {
      queryClient.invalidateQueries({ queryKey: ['match', matchId] });
    }, 5000);
    return () => clearInterval(interval);
  }, [matchId, queryClient]);

  if (isLoading) {
    return <Screen header={<Header title="Match Ready" showBack />}><Loader text="Loading match..." /></Screen>;
  }

  if (isError || !match) {
    return (
      <Screen header={<Header title="Match Ready" showBack />}>
        <EmptyState
          icon={<Ionicons name="alert-circle-outline" size={36} color={colors.textSecondary} />}
          title="Match not found"
          message="This match may have been removed or expired."
          action={<Button title="Go back" onPress={() => router.back()} variant="outline" />}
        />
      </Screen>
    );
  }

  const isCreator = user?.id === match.creator?.id;
  const opponentUser = match.players.find((p: any) => p.user?.id && p.user.id !== match.creator?.id)?.user ?? null;
  const opponent = isCreator ? opponentUser : match.creator ?? null;
  const roomCode = match.roomCode ?? null;
  const ready = isCreator ? match.creatorReady : match.opponentReady;
  const otherReady = isCreator ? match.opponentReady : match.creatorReady;
  const waiting = ['WAITING_FOR_ROOM', 'INVITATION_ACCEPTED'].includes(match.status);
  
  // "I'm Ready" button is available when:
  // - Current player hasn't pressed ready yet
  // - Match is in a valid pre-start state
  // - Opponent has joined
  const canReady = !ready && !!match.opponentId && [
    'WAITING_FOR_PLAYER',
    'WAITING_FOR_ROOM',
    'INVITATION_PENDING',
    'INVITATION_ACCEPTED',
    'ROOM_SENT',
    'READY',
    'START_PENDING',
  ].includes(match.status);
  // START MATCH button condition (identical for creator & opponent):
  //   creatorReady && opponentReady && !matchStarted
  // `bothReady` is derived from both players' ready flags (server state).
  // `isMatchActive` is derived from server status (PLAYING / IN_PROGRESS).
  // `myStartConfirmed` is per-player and prevents re-pressing Start.
  const myStartConfirmed = isCreator ? !!match.creatorStartConfirmed : !!match.opponentStartConfirmed;
  const bothReady = !!match.creatorReady && !!match.opponentReady;
  const canStartMatch = bothReady && !isMatchActive && !myStartConfirmed;

  // ── Match Finished state ──
  const isFinished = ['RESULT_PENDING', 'RESULT_VERIFIED', 'DISPUTED', 'COMPLETED'].includes(match.status);

  if (isFinished) {
    const mySubmission = match.players.find((p) => p.user?.id === user?.id)?.result;
    const isDisputed = match.status === 'DISPUTED';
    const isCompleted = match.status === 'COMPLETED';

    return (
      <Screen header={<Header title="Match Result" subtitle={match.title} showBack />}>
        {/* Hero */}
        <LinearGradient colors={[BrandColors.kickstakeRed, BrandColors.kickstakeRedDark]} style={styles.hero}>
          <Text style={styles.heroTitle}>
            {isCompleted ? 'Match Completed' : isDisputed ? 'Match Under Review' : 'Result Submitted'}
          </Text>
          <Text style={styles.heroSubtitle}>
            {isCompleted
              ? `Prize pool KES ${match.prizePool.toLocaleString('en-KE')}`
              : isDisputed
              ? 'Conflicting results — admin review in progress'
              : 'Waiting for the other player to submit their result'}
          </Text>
        </LinearGradient>

        {/* Opponent + stake */}
        <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <View style={styles.row}>
            <Avatar source={opponent?.avatarUrl ?? undefined} avatarId={opponent?.avatarId} size="lg" />
            <View style={styles.rowInfo}>
              <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>Opponent</Text>
              <Text style={[styles.rowValue, { color: colors.text }]}>{opponent?.username ?? 'Unknown'}</Text>
            </View>
          </View>
          <View style={styles.divider} />
          <View style={styles.stakeRow}>
            <Text style={[styles.stakeLabel, { color: colors.textSecondary }]}>Stake amount</Text>
            <Text style={[styles.stakeValue, { color: BrandColors.gold }]}>
              KES {match.entryFee.toLocaleString('en-KE')}
            </Text>
          </View>
          <View style={styles.stakeRow}>
            <Text style={[styles.stakeLabel, { color: colors.textSecondary }]}>Prize pool</Text>
            <Text style={[styles.stakeValue, { color: BrandColors.greenLight }]}>
              KES {match.prizePool.toLocaleString('en-KE')}
            </Text>
          </View>
        </View>

        {/* My result */}
        {mySubmission ? (
          <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Your result</Text>
            <Text style={[styles.resultText, { color: mySubmission === 'WIN' ? BrandColors.greenLight : BrandColors.red }]}>
              {mySubmission === 'WIN' ? 'I Won' : 'I Lost'}
            </Text>
          </View>
        ) : null}

        {/* Winner info for completed matches */}
        {isCompleted && match.winnerId ? (
          <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Winner</Text>
            <Text style={[styles.resultText, { color: BrandColors.gold }]}>
              {match.winnerId === user?.id ? 'You won!' : `${match.winner?.username ?? 'Player'} won`}
            </Text>
            {match.winnerId === user?.id ? (
              <Text style={[styles.winnerAmount, { color: BrandColors.greenLight }]}>
                KES {match.prizePool.toLocaleString('en-KE')} credited
              </Text>
            ) : null}
          </View>
        ) : null}

        {/* Dispute info */}
        {isDisputed ? (
          <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Dispute</Text>
            <Text style={[styles.resultText, { color: BrandColors.gold }]}>
              This match is under review due to conflicting results.
            </Text>
            <Text style={[styles.hint, { color: colors.textSecondary }]}>
              An admin will review the evidence and make a decision. Stakes are frozen until resolved.
            </Text>
          </View>
        ) : null}

        {/* Result submission buttons (only if RESULT_PENDING and user hasn't submitted) */}
        {match.status === 'RESULT_PENDING' && !mySubmission ? (
          <View style={styles.buttonRow}>
            <Button
              title="I Won"
              variant="primary"
              size="lg"
              loading={resultMutation.isPending}
              onPress={() => resultMutation.mutate('WIN')}
            />
            <Button
              title="I Lost"
              variant="outline"
              size="lg"
              loading={resultMutation.isPending}
              onPress={() => resultMutation.mutate('LOSS')}
            />
          </View>
        ) : null}

        {/* Report Problem button */}
        {match.status === 'RESULT_PENDING' && !mySubmission ? (
          <Button
            title="Report Problem"
            variant="destructive"
            size="lg"
            onPress={() => router.push(`/match/${matchId}/dispute` as never)}
          />
        ) : null}

        {/* Already submitted indicator */}
        {mySubmission && match.status === 'RESULT_PENDING' ? (
          <View style={styles.pendingCard}>
            <Text style={[styles.pendingText, { color: colors.textSecondary }]}>
              You submitted: {mySubmission === 'WIN' ? 'I Won' : 'I Lost'}
              {' — Waiting for the other player to submit.'}
            </Text>
          </View>
        ) : null}
      </Screen>
    );
  }

  return (
    <Screen header={<Header title="Match Ready" subtitle={match.title} showBack />}>
      {/* Hero */}
      <LinearGradient colors={[BrandColors.kickstakeRed, BrandColors.kickstakeRedDark]} style={styles.hero}>
        <Text style={styles.heroTitle}>Your match is ready!</Text>
        <Text style={styles.heroSubtitle}>A room code was shared for this eFootball match.</Text>
      </LinearGradient>

      {/* Opponent + stake */}
      <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
        <View style={styles.row}>
          <Avatar source={opponent?.avatarUrl ?? undefined} avatarId={opponent?.avatarId} size="lg" />
          <View style={styles.rowInfo}>
            <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>Opponent</Text>
            <Text style={[styles.rowValue, { color: colors.text }]}>{opponent?.username ?? 'Unknown'}</Text>
          </View>
        </View>
        <View style={styles.divider} />
        <View style={styles.stakeRow}>
          <Text style={[styles.stakeLabel, { color: colors.textSecondary }]}>Stake amount</Text>
          <Text style={[styles.stakeValue, { color: BrandColors.gold }]}>
            KES {match.entryFee.toLocaleString('en-KE')}
          </Text>
        </View>
        <View style={styles.stakeRow}>
          <Text style={[styles.stakeLabel, { color: colors.textSecondary }]}>Prize pool</Text>
          <Text style={[styles.stakeValue, { color: BrandColors.greenLight }]}>
            KES {match.prizePool.toLocaleString('en-KE')}
          </Text>
        </View>
      </View>

      {/* Room code */}
      {roomCode ? (
        <View style={[styles.codeCard, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <Text style={[styles.codeLabel, { color: colors.textSecondary }]}>Room Code</Text>
          <Text style={[styles.code, { color: colors.text }]}>{formatRoomCode(roomCode)}</Text>
          <View style={styles.codeActions}>
            <View style={styles.codeBtn}>
              <Button
                title={copied ? 'Copied ✓' : 'Copy'}
                variant="outline"
                onPress={copyRoomCode}
              />
            </View>
            <View style={styles.codeBtn}>
              <Button title="Open eFootball" variant="gold" onPress={openEFootball} />
            </View>
          </View>
        </View>
      ) : (
        <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <Text style={[styles.waitingText, { color: colors.textSecondary }]}>
            {waiting ? 'Waiting for the room code to be shared…' : 'No room code yet.'}
          </Text>
          {isCreator && waiting && (
            <View style={styles.roomInputRow}>
              <Input
                placeholder="Enter eFootball room code"
                value={roomCodeInput}
                onChangeText={setRoomCodeInput}
                keyboardType="number-pad"
                style={{ flex: 1 }}
              />
              <View style={{ width: 10 }} />
              <Button
                title="Send"
                onPress={() => roomCodeInput.trim() && sendRoomMutation.mutate(roomCodeInput.trim())}
                loading={sendRoomMutation.isPending}
                disabled={!roomCodeInput.trim()}
              />
            </View>
          )}
        </View>
      )}

      {/* Error display */}
      {actionError ? (
        <View style={[styles.errorCard, { backgroundColor: '#FF3B3015', borderColor: '#FF3B3050' }]}>
          <Ionicons name="alert-circle" size={20} color="#FF6B6B" />
          <Text style={[styles.errorText, { color: '#FF6B6B' }]}>{actionError}</Text>
          <Pressable onPress={() => setActionError(null)} hitSlop={8}>
            <Ionicons name="close" size={18} color="#FF6B6B" />
          </Pressable>
        </View>
      ) : null}

      {/* Ready status */}
      <View style={styles.readyRow}>
        <View style={[styles.readyPill, { backgroundColor: ready ? BrandColors.green + '22' : colors.backgroundElement }]}>
          <Ionicons name={ready ? 'checkmark-circle' : 'ellipse-outline'} size={18} color={ready ? BrandColors.greenLight : colors.textSecondary} />
          <Text style={[styles.readyText, { color: ready ? BrandColors.greenLight : colors.textSecondary }]}>
            You: {ready ? 'Ready' : 'Not ready'}
          </Text>
        </View>
        <View style={[styles.readyPill, { backgroundColor: otherReady ? BrandColors.green + '22' : colors.backgroundElement }]}>
          <Ionicons name={otherReady ? 'checkmark-circle' : 'ellipse-outline'} size={18} color={otherReady ? BrandColors.greenLight : colors.textSecondary} />
          <Text style={[styles.readyText, { color: otherReady ? BrandColors.greenLight : colors.textSecondary }]}>
            Opponent: {otherReady ? 'Ready' : 'Not ready'}
          </Text>
        </View>
      </View>

      {/* Debug info - shows current match state */}
      {__DEV__ && (
        <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border, padding: 8 }]}>
          <Text style={{ fontSize: 10, color: colors.textSecondary, fontFamily: 'monospace' }}>
            Status: {match.status} | Room: {roomCode ? 'YES' : 'NO'} | isCreator: {isCreator ? 'Y' : 'N'} | Ready: {ready ? 'Y' : 'N'} | Other: {otherReady ? 'Y' : 'N'} | myStart: {myStartConfirmed ? 'Y' : 'N'} | canReady: {canReady ? 'Y' : 'N'} | canStart: {canStartMatch ? 'Y' : 'N'} | matchStarted: {matchStarted ? 'Y' : 'N'} | isMatchActive: {isMatchActive ? 'Y' : 'N'} | bothReady: {bothReady ? 'Y' : 'N'}
          </Text>
          <Text style={{ fontSize: 10, color: colors.textSecondary, fontFamily: 'monospace' }}>
            creatorReady: {match.creatorReady ? 'Y' : 'N'} | opponentReady: {match.opponentReady ? 'Y' : 'N'} | creatorStart: {match.creatorStartConfirmed ? 'Y' : 'N'} | opponentStart: {match.opponentStartConfirmed ? 'Y' : 'N'} | creatorId: {match.creator?.id ?? 'N/A'} | opponentId: {match.opponentId ?? 'N/A'} | userId: {user?.id ?? 'N/A'}
          </Text>
          <Pressable onPress={() => { console.log('[MANUAL REFRESH] Match:', match); invalidate(); }} hitSlop={8} style={{ marginTop: 4 }}>
            <Text style={{ fontSize: 10, color: colors.primary }}>Tap to log match data + refresh</Text>
          </Pressable>
        </View>
      )}

      {/* Step 1: I'm Ready button - ALWAYS VISIBLE when player can ready */}
      {canReady ? (
        <>
          <Button
            title="I'M READY"
            variant="primary"
            size="xl"
            loading={readyMutation.isPending}
            onPress={() => readyMutation.mutate()}
            style={styles.startButton}
          />
          <Text style={[styles.startBottomHint, { color: colors.textSecondary }]}>
            Step 1: Press IM READY. Step 2 (START MATCH) appears after both players are ready.
          </Text>
        </>
      ) : null}

      {/* Show waiting message after pressing I'm Ready */}
      {ready && !otherReady && match.status !== 'START_PENDING' && !['PLAYING', 'IN_PROGRESS'].includes(match.status) ? (
        <View style={[styles.waitingCard, { backgroundColor: BrandColors.green + '15', borderColor: BrandColors.green + '40' }]}>
          <Ionicons name="checkmark-circle" size={28} color={BrandColors.greenLight} />
          <Text style={[styles.waitingText, { color: colors.text, fontSize: 15 }]}>
            ✓ YOURE READY
          </Text>
          <Text style={[styles.waitingSubtext, { color: colors.textSecondary, textAlign: 'center' }]}>
            Waiting for your opponent to press "IM READY"...
          </Text>
        </View>
      ) : null}

      {/* Show message if room code hasn't been sent yet */}
      {!roomCode && ['WAITING_FOR_ROOM', 'INVITATION_ACCEPTED'].includes(match.status) ? (
        <View style={[styles.waitingCard, { backgroundColor: BrandColors.gold + '15', borderColor: BrandColors.gold + '40' }]}>
          <Ionicons name="hourglass-outline" size={28} color={BrandColors.gold} />
          <Text style={[styles.waitingText, { color: colors.text, fontSize: 15 }]}>
            {isCreator ? 'SEND THE ROOM CODE' : 'WAITING FOR ROOM CODE'}
          </Text>
          <Text style={[styles.waitingSubtext, { color: colors.textSecondary, textAlign: 'center' }]}>
            {isCreator
              ? 'Share your eFootball room code so both players can join and press I AM READY.'
              : 'Waiting for the match creator to share the eFootball room code...'}
          </Text>
        </View>
      ) : null}

      {/* ── START MATCH section (shown when both players ready, match not yet started) ── */}
      {bothReady && !isMatchActive && !matchStarted ? (() => {
        return (
          <View style={styles.startSection}>
            {/* Both players ready hero */}
            <LinearGradient colors={[BrandColors.kickstakeRed, BrandColors.kickstakeRedDark]} style={styles.startHero}>
              <Text style={styles.startHeroTitle}>🔥 BOTH PLAYERS READY</Text>
              <Text style={styles.startHeroSubtitle}>
                {myStartConfirmed ? "✓ You are ready to start!" : "Press START MATCH to begin the 20-minute match"}
              </Text>
            </LinearGradient>

            {/* Player cards */}
            <View style={styles.startPlayersRow}>
              <View style={[styles.startPlayerCard, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
                <Avatar source={match.creator?.avatarUrl ?? undefined} avatarId={match.creator?.avatarId} size="lg" />
                <Text style={[styles.startPlayerName, { color: colors.text }]} numberOfLines={1}>
                  {match.creator?.username ?? 'Player A'}
                </Text>
                <View style={[styles.startBadge, { backgroundColor: match.creatorStartConfirmed ? BrandColors.green + '22' : colors.backgroundSelected }]}>
                  <Ionicons
                    name={match.creatorStartConfirmed ? 'checkmark-circle' : 'ellipse-outline'}
                    size={16}
                    color={match.creatorStartConfirmed ? BrandColors.greenLight : colors.textSecondary}
                  />
                  <Text style={[styles.startBadgeText, { color: match.creatorStartConfirmed ? BrandColors.greenLight : colors.textSecondary }]}>
                    {match.creatorStartConfirmed ? 'STARTED ✓' : 'WAITING'}
                  </Text>
                </View>
              </View>

              <Text style={[styles.startVsText, { color: BrandColors.kickstakeRed }]}>VS</Text>

              <View style={[styles.startPlayerCard, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
                <Avatar source={opponent?.avatarUrl ?? undefined} avatarId={opponent?.avatarId} size="lg" />
                <Text style={[styles.startPlayerName, { color: colors.text }]} numberOfLines={1}>
                  {opponent?.username ?? 'Player B'}
                </Text>
                <View style={[styles.startBadge, { backgroundColor: match.opponentStartConfirmed ? BrandColors.green + '22' : colors.backgroundSelected }]}>
                  <Ionicons
                    name={match.opponentStartConfirmed ? 'checkmark-circle' : 'ellipse-outline'}
                    size={16}
                    color={match.opponentStartConfirmed ? BrandColors.greenLight : colors.textSecondary}
                  />
                  <Text style={[styles.startBadgeText, { color: match.opponentStartConfirmed ? BrandColors.greenLight : colors.textSecondary }]}>
                    {match.opponentStartConfirmed ? 'STARTED ✓' : 'WAITING'}
                  </Text>
                </View>
              </View>
            </View>

            {/* START MATCH button or waiting state */}
            {myStartConfirmed ? (
              <View style={[styles.startWaitingCard, { backgroundColor: BrandColors.gold + '15', borderColor: BrandColors.gold + '40' }]}>
                <Ionicons name="time-outline" size={28} color={BrandColors.gold} />
                <Text style={[styles.startWaitingText, { color: colors.text, fontSize: 15 }]}>
                  ✓ YOURE READY
                </Text>
                <Text style={[styles.startWaitingSubtext, { color: colors.textSecondary, textAlign: 'center' }]}>
                  Waiting for opponent to press START MATCH...
                </Text>
              </View>
            ) : (
              <Button
                title="START MATCH ⚽"
                variant="primary"
                size="xl"
                loading={confirmStartMutation.isPending}
                onPress={() => confirmStartMutation.mutate()}
                style={styles.startButton}
              />
            )}

            {/* Bottom hint */}
            <Text style={[styles.startBottomHint, { color: colors.textSecondary }]}>
              The 20-minute match begins when both players press START MATCH
            </Text>
          </View>
        );
      })() : null}

      {/* ── 3-Second Countdown Overlay ── */}
      {matchStarted && countdown !== null && countdown > 0 ? (
        <View style={styles.countdownOverlay}>
          <LinearGradient colors={[BrandColors.kickstakeRed, BrandColors.kickstakeRedDark]} style={styles.countdownCard}>
            <Text style={styles.countdownLabel}>GET READY</Text>
            <Text style={styles.countdownNumber}>{countdown}</Text>
            <Text style={styles.countdownText}>Match starting...</Text>
          </LinearGradient>
        </View>
      ) : null}

      {/* ── Match Started (countdown = 0, brief flash) ── */}
      {matchStarted && countdown === 0 ? (
        <View style={styles.countdownOverlay}>
          <LinearGradient colors={[BrandColors.green, BrandColors.greenLight]} style={styles.countdownCard}>
            <Ionicons name="football" size={48} color="#FFF" />
            <Text style={styles.matchStartedText}>⚽ MATCH STARTED!</Text>
          </LinearGradient>
        </View>
      ) : null}

      {match.status === 'PLAYING' || match.status === 'IN_PROGRESS' ? (
        <Button title="Enter match" variant="gold" size="lg" onPress={() => router.replace(`/match/play/${match.id}` as never)} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { 
    borderRadius: Radius.xl, 
    padding: 22, 
    marginBottom: 16 
  },
  heroTitle: { 
    color: '#FFF', 
    fontSize: 22, 
    fontWeight: '900', 
    letterSpacing: -0.5 
  },
  heroSubtitle: { 
    color: 'rgba(255,255,255,0.75)', 
    fontSize: 13, 
    marginTop: 6, 
    lineHeight: 18 
  },
  card: { 
    borderRadius: Radius.lg, 
    borderWidth: 1, 
    padding: 16, 
    marginBottom: 14 
  },
  row: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 12 
  },
  rowInfo: { 
    flex: 1 
  },
  rowLabel: { 
    fontSize: 12, 
    fontWeight: '600' 
  },
  rowValue: { 
    fontSize: 16, 
    fontWeight: '800', 
    marginTop: 2 
  },
  divider: { 
    height: 1, 
    backgroundColor: 'transparent', 
    marginVertical: 14 
  },
  stakeRow: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    paddingVertical: 2 
  },
  stakeLabel: { 
    fontSize: 13, 
    fontWeight: '600' 
  },
  stakeValue: { 
    fontSize: 16, 
    fontWeight: '900' 
  },
  codeCard: { 
    borderRadius: Radius.lg, 
    borderWidth: 1, 
    padding: 20, 
    alignItems: 'center', 
    marginBottom: 14 },
  codeLabel: { 
    fontSize: 12, 
    fontWeight: '700', 
    textTransform: 'uppercase', 
    letterSpacing: 0.5 
  },
  code: { 
    fontSize: 34, 
    fontWeight: '900', 
    letterSpacing: 5, 
    marginVertical: 10, 
    fontVariant: ['tabular-nums'] 
  },
  codeActions: { 
    flexDirection: 'row', 
    gap: 10, 
    alignSelf: 'stretch' 
  },
  codeBtn: { 
    flex: 1 
  },
  waitingText: { 
    fontSize: 14, 
    fontWeight: '600', 
    textAlign: 'center' 
  },
  waitingSubtext: { 
    fontSize: 12, 
    marginTop: 4, 
    textAlign: 'center' 
  },
  roomInputRow: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    marginTop: 12, 
    gap: 10 
  },
  readyRow: { 
    flexDirection: 'row', 
    gap: 10, 
    marginBottom: 16 
  },
  readyPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: Radius.lg,
  },
  readyText: { 
    fontSize: 13, 
    fontWeight: '700' 
  },
  sectionTitle: { 
    fontSize: 18, 
    fontWeight: '800', 
    letterSpacing: -0.3, 
    marginBottom: 12 
  },
  resultText: { 
    fontSize: 16, 
    fontWeight: '800', 
    marginTop: 8 
  },
  hint: { 
    fontSize: 13, 
    marginTop: 8, 
    lineHeight: 18 
  },
  winnerAmount: { 
    fontSize: 14, 
    fontWeight: '700', 
    marginTop: 4 
  },
  buttonRow: { 
    flexDirection: 'row', 
    gap: 10, 
    marginBottom: 12 
  },
  pendingCard: { 
    borderRadius: Radius.lg, 
    borderWidth: 1, 
    padding: 16, 
    marginBottom: 14 
  },
  pendingText: { 
    fontSize: 13, 
    fontWeight: '600', 
    textAlign: 'center' 
  },
  waitingCard: { 
    borderRadius: Radius.lg, 
    borderWidth: 1, 
    padding: 16, 
    marginBottom: 14, 
    alignItems: 'center', 
    gap: 8 
  },
  errorCard: { 
    borderRadius: Radius.lg, 
    borderWidth: 1, 
    padding: 12, 
    marginBottom: 14, 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 8 
  },
  errorText: { 
    fontSize: 13, 
    fontWeight: '600', 
    flex: 1 
  },
  // START MATCH UI styles
  startSection: { 
    marginBottom: 16 
  },
  startHero: { 
    borderRadius: Radius.xl, 
    padding: 22, 
    marginBottom: 16, 
    alignItems: 'center' 
  },
  startHeroTitle: { 
    color: '#FFF', 
    fontSize: 20, 
    fontWeight: '900', 
    letterSpacing: 1 
  },
  startHeroSubtitle: { 
    color: 'rgba(255,255,255,0.75)', 
    fontSize: 13, 
    marginTop: 6 
  },
  startPlayersRow: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    marginBottom: 16 
  },
  startPlayerCard: { 
    flex: 1, 
    borderRadius: Radius.lg, 
    borderWidth: 1, 
    padding: 16, 
    alignItems: 'center', 
    gap: 8 
  },
  startPlayerName: { 
    fontSize: 14, 
    fontWeight: '800', 
    textAlign: 'center' 
  },
  startVsText: { 
    fontSize: 18, 
    fontWeight: '900', 
    marginHorizontal: 12 
  },
  startBadge: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 4, 
    paddingHorizontal: 10, 
    paddingVertical: 6, 
    borderRadius: Radius.md 
  },
  startBadgeText: { 
    fontSize: 11, 
    fontWeight: '800' 
  },
  startInfoCard: { borderRadius: Radius.lg, borderWidth: 1, padding: 16, marginBottom: 16 },
  startInfoTitle: { fontSize: 16, fontWeight: '800', marginBottom: 6 },
  startInfoText: { fontSize: 13, lineHeight: 18 },
  startWaitingCard: { flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 20, borderRadius: Radius.lg, marginBottom: 12, borderWidth: 1 },
  startWaitingText: { fontSize: 16, fontWeight: '900' },
  startWaitingSubtext: { fontSize: 12 },
  startButton: { marginBottom: 12 },
  startBottomHint: { fontSize: 12, textAlign: 'center', fontWeight: '600' },
  countdownOverlay: { 
    alignItems: 'center', 
    marginVertical: 20 
  },
  countdownCard: { 
    borderRadius: Radius.xl, 
    padding: 40, 
    alignItems: 'center', 
    minWidth: 200 
  },
  countdownLabel: { 
    color: 'rgba(255,255,255,0.7)', 
    fontSize: 14, 
    fontWeight: '800', 
    letterSpacing: 2 
  },
  countdownNumber: { 
    color: '#FFF', 
    fontSize: 72, 
    fontWeight: '900', 
    marginVertical: 10 
  },
  countdownText: { 
    color: 'rgba(255,255,255,0.7)', 
    fontSize: 14, 
    fontWeight: '600' 
  },
  matchStartedText: { 
    color: '#FFF', 
    fontSize: 24, 
    fontWeight: '900',
     marginTop: 16 
    },
});
