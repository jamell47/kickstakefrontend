/**
 * Match In Progress — dedicated live match screen.
 *
 * Shown automatically once both players are ready and the match status
 * transitions to PLAYING / IN_PROGRESS. Focuses on:
 *   - Server-authoritative 20-minute countdown
 *   - Both players VS view
 *   - Screenshot upload at any time
 *   - Result/proof workflow when the timer expires
 *
 * Reuses existing backend APIs and socket events. No fake data.
 */
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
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
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Loader } from '@/components/ui/Loader';
import { EmptyState } from '@/components/ui/EmptyState';
import { playSound } from '@/lib/sounds';
import { hapticSuccess } from '@/lib/haptics';
import Animated, { useSharedValue, useAnimatedProps } from 'react-native-reanimated';
import { Svg, Circle } from 'react-native-svg';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const MATCH_DURATION_MS = 20 * 60 * 1000;
const RADIUS = 110;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const CENTER = RADIUS + 20;

export default function MatchPlayScreen() {
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  const router = useRouter();
  const colors = useTheme();
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const socket = useSocket();

  const [now, setNow] = useState(() => new Date());
  const [evidenceFile, setEvidenceFile] = useState<{ uri: string; type?: string } | null>(null);
  const [evidenceUploading, setEvidenceUploading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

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
    queryClient.invalidateQueries({ queryKey: ['wallet'] });
    queryClient.invalidateQueries({ queryKey: ['me'] });
    useAuthStore.getState().fetchMe().catch(() => {});
  }, [queryClient, matchId]);

  // Handler for match:started socket event
  const onMatchStartedHandler = useCallback((payload: { matchStartTime: string; expiresAt: string }) => {
    // Update query cache with server-authoritative timestamps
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
  }, [queryClient, matchId, invalidate]);

  // Live clock.
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // Redirect if match is not in a playable state.
  useEffect(() => {
    if (!match || isLoading) return;
    const playable = ['PLAYING', 'IN_PROGRESS', 'START_PENDING', 'RESULT_PENDING', 'RESULT_SUBMISSION', 'UNDER_REVIEW', 'COMPLETED', 'DISPUTED'];
    if (!playable.includes(match.status)) {
      router.replace(`/match/ready?matchId=${matchId}` as never);
    }
  }, [match, match?.status, matchId, isLoading, router]);

  // Realtime updates.
  useEffect(() => {
    const unsubs = [
      socket.on('match:update', invalidate),
      socket.on('matchStarted', invalidate),
      socket.on('match:started', onMatchStartedHandler),
      socket.on('matchFinished', invalidate),
      socket.on('matchReviewDecision', invalidate),
      socket.on('matchExpired', invalidate),
      socket.on('MATCH_EXPIRED', invalidate),
      socket.on('resultSubmitted', invalidate),
      socket.on('resultVerified', invalidate),
      socket.on('matchDisputed', invalidate),
      socket.on('settlementCompleted', invalidate),
      socket.on('walletUpdated', invalidate),
      socket.on('adminDecision', invalidate),
      socket.on('match:evidence_uploaded', invalidate),
      socket.on('MATCH_SCREENSHOT_UPLOADED', invalidate),
      socket.on('MATCH_BOTH_SCREENSHOTS_SUBMITTED', invalidate),
    ];
    return () => {
      unsubs.forEach((u) => u());
    };
  }, [socket, invalidate, onMatchStartedHandler]);

  // Reconnection handling: refetch match state on socket reconnect
  useEffect(() => {
    const handleReconnect = () => {
      // Refetch match to get current server-authoritative state
      invalidate();
    };
    const unsub = socket.on('match:update', handleReconnect);
    return () => { unsub(); };
  }, [socket, invalidate]);

  const isCreator = user?.id === match?.creator?.id;
  const opponent = match
    ? match.players.find((p: any) => p.user?.id && p.user.id !== match.creator?.id)?.user ?? null
    : null;
  const resolvedOpponent = isCreator ? opponent : match?.creator ?? null;

  const isLive = match?.status === 'PLAYING' || match?.status === 'IN_PROGRESS';
  const isResultPending = ['RESULT_PENDING', 'RESULT_SUBMISSION', 'UNDER_REVIEW'].includes(match?.status ?? '');
  const isCompleted = match?.status === 'COMPLETED';
  const isDisputed = match?.status === 'DISPUTED';

  const matchTimerRemaining = match?.expiresAt && isLive
    ? Math.max(0, new Date(match.expiresAt).getTime() - now.getTime())
    : null;

  const hasSubmittedEvidence = match?.evidence && user?.id
    ? match.evidence.some((e) => e.userId === user.id)
    : false;

  const opponentHasEvidence = match?.evidence && resolvedOpponent?.id
    ? match.evidence.some((e) => e.userId === resolvedOpponent.id)
    : false;

  const progress = useSharedValue(1);
  useEffect(() => {
    if (matchTimerRemaining === null) {
      progress.value = 0;
      return;
    }
    progress.value = matchTimerRemaining / MATCH_DURATION_MS;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchTimerRemaining]);

  const animatedProps = useAnimatedProps(() => {
    return {
      strokeDashoffset: CIRCUMFERENCE * (1 - progress.value),
    };
  });

  const formatTime = (ms: number) => {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleEvidenceUpload = useCallback(async () => {
    if (!evidenceFile || !matchId || !match) return;
    setEvidenceUploading(true);
    setActionError(null);
    try {
      const formData = new FormData();
      formData.append('file', {
        uri: evidenceFile.uri,
        type: evidenceFile.type || 'image/jpeg',
        name: 'evidence.jpg',
      } as any);
      await matchesApi.uploadEvidence(match.id, formData);
      setEvidenceFile(null);
      invalidate();
      playSound('submit_result');
      hapticSuccess();
    } catch (e) {
      setActionError(extractError(e));
    } finally {
      setEvidenceUploading(false);
    }
  }, [evidenceFile, matchId, match, invalidate]);

  const resultMutation = useMutation({
    mutationFn: (result: 'WIN' | 'LOSS') => matchesApi.submitResult(matchId!, result),
    onSuccess: () => {
      setActionError(null);
      invalidate();
      playSound('submit_result');
      hapticSuccess();
    },
    onError: (e) => setActionError(extractError(e)),
  });

  const pickImage = useCallback(async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setActionError('Photo library permission required');
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.85,
        allowsEditing: true,
      });
      if (!res.canceled && res.assets[0]) {
        setEvidenceFile({ uri: res.assets[0].uri, type: res.assets[0].mimeType });
      }
    } catch {
      setActionError('Unable to open photo library');
    }
  }, []);

  if (isLoading) {
    return <Screen header={<Header title="Match" showBack />}><Loader text="Loading match..." /></Screen>;
  }

  if (isError || !match) {
    return (
      <Screen header={<Header title="Match" showBack />}>
        <EmptyState
          icon={<Ionicons name="alert-circle-outline" size={36} color={colors.textSecondary} />}
          title="Match not found"
          message="This match may have been removed or expired."
          action={<Button title="Go back" onPress={() => router.back()} variant="outline" />}
        />
      </Screen>
    );
  }

  const timerExpired = matchTimerRemaining === 0;
  const canUpload = isLive || isResultPending || match.status === 'RESULT_SUBMISSION' || match.status === 'UNDER_REVIEW';
  const mySubmission = match.players.find((p: any) => p.user?.id === user?.id)?.result;

  return (
    <Screen header={<Header title="Match Ready" subtitle={match.title} showBack />}>
      {/* Hero / Live indicator */}
      <LinearGradient colors={[BrandColors.kickstakeRed, BrandColors.kickstakeRedDark]} style={styles.hero}>
        <View style={styles.heroTop}>
          <View style={styles.liveRow}>
            <View style={[styles.liveDot, { backgroundColor: isLive ? BrandColors.greenLight : BrandColors.gold }]} />
            <Text style={styles.liveLabel}>{isLive ? 'LIVE' : timerExpired ? 'TIME EXPIRED' : 'MATCH READY'}</Text>
          </View>
          <Text style={styles.matchId}>ID: {match.id.slice(0, 8).toUpperCase()}</Text>
        </View>

        {/* Countdown */}
        {isLive && matchTimerRemaining !== null ? (
          <View style={styles.timerWrap}>
            <Svg width={CENTER * 2} height={CENTER * 2}>
              <Circle
                cx={CENTER}
                cy={CENTER}
                r={RADIUS}
                stroke="rgba(255,255,255,0.08)"
                strokeWidth={10}
                fill="none"
              />
              <AnimatedCircle
                animatedProps={animatedProps}
                cx={CENTER}
                cy={CENTER}
                r={RADIUS}
                stroke={BrandColors.kickstakeRed}
                strokeWidth={10}
                fill="none"
                strokeDasharray={CIRCUMFERENCE}
                strokeLinecap="round"
                rotation="-90"
                origin={`${CENTER}, ${CENTER}`}
              />
            </Svg>
            <View style={styles.timerCenter}>
              <Text style={styles.timerValue}>{formatTime(matchTimerRemaining)}</Text>
              <Text style={styles.timerLabel}>TIME REMAINING</Text>
              <Text style={styles.timerHint}>Play your match and submit your result before the timer expires.</Text>
            </View>
          </View>
        ) : timerExpired || isResultPending ? (
          <View style={styles.expiredCard}>
            <Ionicons name="time-outline" size={32} color={BrandColors.gold} />
            <Text style={styles.expiredTitle}>Play window expired</Text>
            <Text style={styles.expiredSub}>Submit your result and evidence now.</Text>
          </View>
        ) : null}
      </LinearGradient>

      {/* Players VS */}
      <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
        <View style={styles.vsRow}>
          <View style={styles.playerBlock}>
            <Avatar source={match.creator?.avatarUrl ?? undefined} avatarId={match.creator?.avatarId} size="lg" />
            <Text style={[styles.playerName, { color: colors.text }]} numberOfLines={1}>
              {match.creator?.username ?? 'Player 1'}
            </Text>
            {isCreator && <Badge label="You" tone="gold" />}
          </View>
          <Text style={[styles.vsText, { color: BrandColors.kickstakeRed }]}>VS</Text>
          <View style={styles.playerBlock}>
            <Avatar source={resolvedOpponent?.avatarUrl ?? undefined} avatarId={resolvedOpponent?.avatarId} size="lg" />
            <Text style={[styles.playerName, { color: colors.text }]} numberOfLines={1}>
              {resolvedOpponent?.username ?? 'Player 2'}
            </Text>
            {!isCreator && resolvedOpponent && <Badge label="You" tone="gold" />}
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.stakeRow}>
          <Text style={[styles.stakeLabel, { color: colors.textSecondary }]}>Stake</Text>
          <Text style={[styles.stakeValue, { color: BrandColors.gold }]}>
            KES {match.entryFee.toLocaleString('en-KE')}
          </Text>
        </View>
        <View style={styles.stakeRow}>
          <Text style={[styles.stakeLabel, { color: colors.textSecondary }]}>Prize Pool</Text>
          <Text style={[styles.stakeValue, { color: BrandColors.greenLight }]}>
            KES {match.prizePool.toLocaleString('en-KE')}
          </Text>
        </View>
        <View style={styles.stakeRow}>
          <Text style={[styles.stakeLabel, { color: colors.textSecondary }]}>Status</Text>
          <Badge label={isLive ? 'Stake Locked' : 'Locked'} tone="green" />
        </View>
      </View>

      {/* Screenshot Upload */}
      {canUpload && (
        <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Upload Match Screenshot</Text>
          <Text style={[styles.hint, { color: colors.textSecondary }]}>
            You can upload your screenshot at any time after playing the match. You do not need to wait for the timer to end.
          </Text>

          {!evidenceFile ? (
            hasSubmittedEvidence ? (
              <View style={[styles.submittedPill, { backgroundColor: BrandColors.green + '18' }]}>
                <Ionicons name="checkmark-circle" size={18} color={BrandColors.greenLight} />
                <Text style={[styles.submittedText, { color: BrandColors.greenLight }]}>Evidence submitted</Text>
              </View>
            ) : (
              <Button
                title="Upload Screenshot"
                variant="primary"
                size="lg"
                icon="Upload"
                onPress={pickImage}
              />
            )
          ) : (
            <View style={styles.previewWrap}>
              {/* In a real app you'd render the image preview here. For now we show status. */}
              <View style={[styles.previewBox, { backgroundColor: colors.backgroundSelected, borderColor: colors.border }]}>
                <Ionicons name="image" size={28} color={colors.textSecondary} />
                <Text style={[styles.previewText, { color: colors.text }]}>Image selected</Text>
                <Text style={[styles.previewSub, { color: colors.textSecondary }]}>JPG, PNG • Max 10 MB</Text>
              </View>
              <View style={styles.uploadActions}>
                <Button
                  title="Submit Screenshot"
                  variant="primary"
                  size="lg"
                  loading={evidenceUploading}
                  onPress={handleEvidenceUpload}
                />
                <View style={{ width: 10 }} />
                <Button
                  title="Change"
                  variant="outline"
                  size="lg"
                  onPress={() => setEvidenceFile(null)}
                  disabled={evidenceUploading}
                />
              </View>
            </View>
          )}

          {hasSubmittedEvidence && (
            <View style={[styles.submittedPill, { backgroundColor: BrandColors.green + '18' }]}>
              <Ionicons name="checkmark-circle" size={18} color={BrandColors.greenLight} />
              <Text style={[styles.submittedText, { color: BrandColors.greenLight }]}>Evidence submitted</Text>
            </View>
          )}

          {/* Evidence Status - both players */}
          {match?.evidence && match.evidence.length > 0 && (
            <View style={[styles.evidenceStatusCard, { borderColor: colors.border }]}>
              <Text style={[styles.evidenceStatusTitle, { color: colors.textSecondary }]}>Evidence Status</Text>
              <View style={styles.evidenceStatusRow}>
                <Text style={[styles.evidenceStatusName, { color: colors.text }]}>You</Text>
                <View style={styles.evidenceStatusBadge}>
                  <Ionicons
                    name={hasSubmittedEvidence ? 'checkmark-circle' : 'time-outline'}
                    size={14}
                    color={hasSubmittedEvidence ? BrandColors.greenLight : colors.textSecondary}
                  />
                  <Text style={[styles.evidenceStatusText, { color: hasSubmittedEvidence ? BrandColors.greenLight : colors.textSecondary }]}>
                    {hasSubmittedEvidence ? '✓ Submitted' : 'Waiting...'}
                  </Text>
                </View>
              </View>
              <View style={styles.evidenceStatusRow}>
                <Text style={[styles.evidenceStatusName, { color: colors.text }]}>Opponent</Text>
                <View style={styles.evidenceStatusBadge}>
                  <Ionicons
                    name={opponentHasEvidence ? 'checkmark-circle' : 'time-outline'}
                    size={14}
                    color={opponentHasEvidence ? BrandColors.greenLight : colors.textSecondary}
                  />
                  <Text style={[styles.evidenceStatusText, { color: opponentHasEvidence ? BrandColors.greenLight : colors.textSecondary }]}>
                    {opponentHasEvidence ? '✓ Submitted' : 'Waiting...'}
                  </Text>
                </View>
              </View>
            </View>
          )}
        </View>
      )}

      {/* Result / Proof Info */}
      <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Match Result</Text>
        <Text style={[styles.hint, { color: colors.textSecondary }]}>
          After playing, upload a clear screenshot showing the final score. Your submission will be reviewed according to the existing KickStake result-verification workflow.
        </Text>
      </View>

      {/* Result submission buttons (RESULT_PENDING / RESULT_SUBMISSION) */}
      {isResultPending && !mySubmission && (
        <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Submit Your Result</Text>
          <Text style={[styles.hint, { color: colors.textSecondary }]}>
            Both players must submit their result for verification.
          </Text>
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
        </View>
      )}

      {/* Winner display (COMPLETED) */}
      {isCompleted && match.winnerId && (
        <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Match Completed</Text>
          <Text style={[styles.resultText, { color: BrandColors.gold }]}>
            {match.winnerId === user?.id ? 'You won!' : `${match.winner?.username ?? 'Player'} won`}
          </Text>
          {match.winnerId === user?.id && (
            <Text style={[styles.winnerAmount, { color: BrandColors.greenLight }]}>
              KES {match.prizePool.toLocaleString('en-KE')} credited
            </Text>
          )}
        </View>
      )}

      {/* Dispute display */}
      {isDisputed && (
        <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Match Under Review</Text>
          <Text style={[styles.hint, { color: colors.textSecondary }]}>
            Conflicting results were submitted. An admin will review the evidence and make a decision.
          </Text>
        </View>
      )}

      {actionError ? (
        <View style={[styles.errorBox, { backgroundColor: colors.red + '1A' }]}>
          <Ionicons name="alert-circle" size={18} color={colors.red} />
          <Text style={[styles.errorText, { color: colors.red }]}>{actionError}</Text>
        </View>
      ) : null}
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
  heroTop: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  liveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  liveDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  liveLabel: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  matchId: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 11,
    fontWeight: '700',
  },
  timerWrap: {
    width: CENTER * 2,
    height: CENTER * 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerValue: {
    color: '#FFF',
    fontSize: 52,
    fontWeight: '900',
    letterSpacing: 2,
    fontVariant: ['tabular-nums'],
  },
  timerLabel: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginTop: 4,
  },
  timerHint: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 24,
  },
  expiredCard: {
    alignItems: 'center',
    paddingVertical: 20,
    gap: 8,
  },
  expiredTitle: {
    color: '#FFF',
    fontSize: 20,
    fontWeight: '900',
  },
  expiredSub: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 13,
    fontWeight: '600',
  },
  card: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: 16,
    marginBottom: 14,
  },
  vsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  playerBlock: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
  },
  playerName: {
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
  vsText: {
    fontSize: 22,
    fontWeight: '900',
    marginHorizontal: 12,
  },
  divider: {
    height: 1,
    marginVertical: 14,
  },
  stakeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  stakeLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  stakeValue: {
    fontSize: 16,
    fontWeight: '900',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 10,
  },
  hint: {
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 14,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  previewWrap: {
    gap: 12,
  },
  previewBox: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  previewText: {
    fontSize: 15,
    fontWeight: '800',
  },
  previewSub: {
    fontSize: 12,
    fontWeight: '600',
  },
  uploadActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  submittedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: Radius.md,
    marginTop: 12,
  },
  submittedText: {
    fontSize: 13,
    fontWeight: '800',
  },
  resultText: {
    fontSize: 16,
    fontWeight: '800',
    marginTop: 8,
  },
  winnerAmount: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 4,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    marginBottom: 14,
  },
  errorText: {
    fontSize: 13.5,
    fontWeight: '600',
    flex: 1,
  },
  evidenceStatusCard: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: 12,
    marginTop: 12,
    gap: 8,
  },
  evidenceStatusTitle: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  evidenceStatusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  evidenceStatusName: {
    fontSize: 13,
    fontWeight: '700',
  },
  evidenceStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  evidenceStatusText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
