/**
 * Match Room — state-driven screen for the full 1v1 realtime workflow.
 *
 * Handles every match state:
 *   WAITING_FOR_PLAYER → creator waits for opponent
 *   WAITING_FOR_ROOM   → creator creates eFootball room, clipboard detection
 *   ROOM_SENT / READY  → both players press "I'm Ready"
 *   PLAYING            → countdown + live match
 *   COMPLETED / CANCELLED / EXPIRED / REFUNDED → terminal states
 *
 * Creator sees read receipts (Sent / Delivered / Read / Copied).
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import * as WebBrowser from 'expo-web-browser';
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
import { Input } from '@/components/ui/Input';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Loader } from '@/components/ui/Loader';
import { EmptyState } from '@/components/ui/EmptyState';
import { RoomCodeModal } from '@/components/match/RoomCodeModal';
import { useClipboardDetection } from '@/hooks/use-clipboard-detection';
import { normalizeRoomCode, formatRoomCode } from '@/lib/room-code';
import { playSound } from '@/lib/sounds';
import { hapticLight, hapticMedium, hapticSuccess } from '@/lib/haptics';

const STATUS_LABEL: Record<string, { label: string; tone: 'green' | 'blue' | 'gold' | 'red' | 'navy' }> = {
  WAITING_FOR_PLAYER: { label: 'Waiting for player', tone: 'blue' },
  WAITING_FOR_ROOM: { label: 'Waiting for room', tone: 'gold' },
  ROOM_SENT: { label: 'Room sent', tone: 'green' },
  READY: { label: 'Ready', tone: 'green' },
  PLAYING: { label: 'Playing', tone: 'blue' },
  IN_PROGRESS: { label: 'Live', tone: 'blue' },
  RESULT_PENDING: { label: 'Result pending', tone: 'gold' },
  RESULT_SUBMISSION: { label: 'Submit result', tone: 'gold' },
  UNDER_REVIEW: { label: 'Under review', tone: 'navy' },
  RESULT_VERIFIED: { label: 'Result verified', tone: 'green' },
  DISPUTED: { label: 'Disputed', tone: 'red' },
  COMPLETED: { label: 'Completed', tone: 'green' },
  CANCELLED: { label: 'Cancelled', tone: 'red' },
  EXPIRED: { label: 'Expired', tone: 'red' },
  REFUNDED: { label: 'Refunded', tone: 'navy' },
  OPEN: { label: 'Open', tone: 'green' },
  INVITATION_PENDING: { label: 'Invitation pending', tone: 'gold' },
  INVITATION_ACCEPTED: { label: 'Opponent joined', tone: 'green' },
};

export default function MatchRoomScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colors = useTheme();
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();

  const [actionError, setActionError] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState('');
  const [detectedCode, setDetectedCode] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{ status: string; lastAt?: string } | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [evidenceFile, setEvidenceFile] = useState<{ uri: string; type?: string } | null>(null);
  const [evidenceUploading, setEvidenceUploading] = useState(false);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['match', id],
    queryFn: () => matchesApi.get(id),
    enabled: !!id,
  });

  const match = data?.data.match;
  const socket = useSocket();

  // Join room for realtime updates.
  useEffect(() => {
    if (id) {
      joinMatchRoom(id);
      return () => leaveMatchRoom(id);
    }
  }, [id]);

  const invalidate = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['match', id] });
    queryClient.invalidateQueries({ queryKey: ['matches'] });
    queryClient.invalidateQueries({ queryKey: ['wallet'] });
    queryClient.invalidateQueries({ queryKey: ['me'] });
    useAuthStore.getState().fetchMe().catch(() => {});
  }, [queryClient, id]);

  // Realtime event → refetch the match (instant updates, no refresh).
  const onUpdate = useCallback(() => invalidate(), [invalidate]);

  useEffect(() => {
    const unsubs = [
      socket.on('match:update', onUpdate),
      socket.on('matchJoined', onUpdate),
      socket.on('waitingForRoom', onUpdate),
      socket.on('roomCodeReceived', onUpdate),
      socket.on('playerReady', onUpdate),
      socket.on('matchStarted', onUpdate),
      socket.on('matchFinished', onUpdate),
      socket.on('matchCancelled', onUpdate),
      socket.on('matchExpired', onUpdate),
      socket.on('resultSubmitted', onUpdate),
      socket.on('resultVerified', onUpdate),
      socket.on('matchDisputed', onUpdate),
      socket.on('walletUpdated', onUpdate),
      socket.on('settlementCompleted', (payload: { winnerId?: string }) => {
        if (payload?.winnerId === user?.id) {
          playSound('match_win');
          hapticSuccess();
        }
        onUpdate();
      }),
      socket.on('adminDecision', onUpdate),
      socket.on('matchFinished', onUpdate),
      socket.on('matchReviewDecision', onUpdate),
      socket.on('match:evidence_uploaded', onUpdate),
      socket.on('matchExpired', onUpdate),
      socket.on('MATCH_EXPIRED', onUpdate),
      socket.on('MATCH_SCREENSHOT_UPLOADED', onUpdate),
      socket.on('MATCH_BOTH_SCREENSHOTS_SUBMITTED', onUpdate),
    ];
    const unsubReceipt = socket.on('receiptUpdated', (payload: { matchId: string; status: string }) => {
      if (payload.matchId !== id) return;
      setReceipt({ status: payload.status, lastAt: new Date().toISOString() });
    });
    return () => {
      unsubs.forEach((u) => u());
      unsubReceipt();
    };
  }, [socket, onUpdate, id]);

  const isCreator = !!user && !!match && user.id === match.creator?.id;
  const isParticipant =
    !!user && !!match && (user.id === match.creator?.id || user.id === match.opponentId);

  // Clipboard detection (creator only, while waiting for room).
  useClipboardDetection({
    enabled: isCreator && match?.status === 'WAITING_FOR_ROOM',
    onDetected: (code) => setDetectedCode(code),
  });

  // Load the current receipt when the match is already in ROOM_SENT state.
  useEffect(() => {
    setReceipt(null);
  }, [match?.status]);

  // Live clock for countdown timers.
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // Redirect to the dedicated ready screen when both players are ready
  // (START_PENDING). The [id].tsx screen does not have the Start MATCH button;
  // the opponent must be routed to ready.tsx to see it.
  useEffect(() => {
    if (match?.status === 'START_PENDING' && isParticipant) {
      router.replace(`/match/ready?matchId=${match.id}` as never);
    }
  }, [match?.status, match?.id, isParticipant, router]);

  const formatTime = (ms: number) => {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const matchTimerRemaining =
    match?.expiresAt && (match.status === 'PLAYING' || match.status === 'IN_PROGRESS')
      ? Math.max(0, new Date(match.expiresAt).getTime() - now.getTime())
      : null;

  const evidenceDeadlineRemaining =
    match?.resultSubmissionEndsAt &&
    (match.status === 'RESULT_PENDING' || match.status === 'RESULT_SUBMISSION' || match.status === 'UNDER_REVIEW')
      ? Math.max(0, new Date(match.resultSubmissionEndsAt).getTime() - now.getTime())
      : null;

  const hasSubmittedEvidence = useMemo(() => {
    if (!match?.evidence || !user?.id) return false;
    return match.evidence.some((e) => e.userId === user.id);
  }, [match?.evidence, user?.id]);

  const handleEvidenceUpload = useCallback(async () => {
    if (!evidenceFile || !id || !match) return;
    setEvidenceUploading(true);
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
  }, [evidenceFile, id, match, invalidate]);

  const sendRoomCodeMutation = useMutation({
    mutationFn: (code: string) => matchesApi.sendRoomCode(id, code),
    onSuccess: () => {
      setDetectedCode(null);
      setManualCode('');
      setActionError(null);
      invalidate();
    },
    onError: (e) => setActionError(extractError(e)),
  });

  const readyMutation = useMutation({
    mutationFn: () => matchesApi.declareReady(id),
    onSuccess: () => {
      setActionError(null);
      invalidate();
      playSound('ready');
      hapticMedium();
    },
    onError: (e) => setActionError(extractError(e)),
  });

  const joinMutation = useMutation({
    mutationFn: () => matchesApi.join(id),
    onSuccess: () => {
      setActionError(null);
      invalidate();
      playSound('join_match');
      hapticMedium();
    },
    onError: (e) => setActionError(extractError(e)),
  });

  const cancelMutation = useMutation({
    mutationFn: () => matchesApi.cancel(id),
    onSuccess: () => {
      setActionError(null);
      invalidate();
    },
    onError: (e) => setActionError(extractError(e)),
  });

  const expireMutation = useMutation({
    mutationFn: () => matchesApi.expire(id),
    onSuccess: () => {
      setActionError(null);
      invalidate();
    },
    onError: (e) => setActionError(extractError(e)),
  });

  const resultMutation = useMutation({
    mutationFn: (result: 'WIN' | 'LOSS') => matchesApi.submitResult(id, result),
    onSuccess: () => {
      setActionError(null);
      invalidate();
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
      playSound('submit_result');
      hapticSuccess();
    },
    onError: (e) => setActionError(extractError(e)),
  });

  const reportDisputeMutation = useMutation({
    mutationFn: () => Promise.resolve(router.push(`/match/${id}/dispute` as never)),
    onError: (e) => console.warn(extractError(e)),
  });

  const receiptLabel = useMemo(() => {
    if (!match?.roomCode) return null;
    if (receipt?.status === 'copied') return '✓✓✓ Copied';
    if (receipt?.status === 'read') return '✓✓ Read';
    if (receipt?.status === 'delivered') return '✓✓ Delivered';
    return '✓ Sent';
  }, [receipt, match?.roomCode]);

  const copyRoomCode = useCallback(async () => {
    if (!match?.roomCode) return;
    await Clipboard.setStringAsync(match.roomCode);
    matchesApi.ackReceipt(match.id, 'copied').catch(() => {});
  }, [match]);

  const openEFootball = useCallback(() => {
    WebBrowser.openBrowserAsync('https://www.konami.com/wepes/mobile/en/').catch(() => {});
  }, []);

  const handleManualSend = () => {
    const code = normalizeRoomCode(manualCode);
    if (!code) {
      setActionError('Enter a valid room code (6-10 digits)');
      return;
    }
    setActionError(null);
    sendRoomCodeMutation.mutate(code);
  };

  if (isLoading) {
    return <Screen header={<Header title="Match" showBack />}><Loader text="Loading match..." /></Screen>;
  }

  if (isError || !match) {
    return (
      <Screen header={<Header title="Match" showBack />}>
        <EmptyState
          icon={<Ionicons name="alert-circle-outline" size={36} color={colors.textSecondary} />}
          title="Match not found"
          message="This match may have been removed."
          action={<Button title="Go back" onPress={() => router.back()} variant="outline" />}
        />
      </Screen>
    );
  }

const status = STATUS_LABEL[match.status] ?? { label: match.status, tone: 'blue' as const };
  const opponentUser =
    match.players.find((p) => p.user?.id && p.user.id !== match.creator?.id)?.user ?? null;
  const opponent = isCreator ? opponentUser : match.creator ?? null;
  const showJoin = match.status === 'WAITING_FOR_PLAYER' && !isParticipant;
  const canSendRoomCode = isCreator && match.status === 'WAITING_FOR_ROOM';
  const showInvite = isCreator && match.status === 'INVITATION_PENDING';
  const canProceedToReady = isParticipant && match.status === 'INVITATION_ACCEPTED';
  const myReady = isCreator ? match.creatorReady : match.opponentReady;
  const otherReady = isCreator ? match.opponentReady : match.creatorReady;
  const canReady =
    isParticipant && !!match.roomCode && !myReady && ['ROOM_SENT', 'READY'].includes(match.status);
  const isPlaying = match.status === 'PLAYING' || match.status === 'IN_PROGRESS';
  const isResultPending = match.status === 'RESULT_PENDING';
  const isDisputed = match.status === 'DISPUTED';
  const isCompleted = match.status === 'COMPLETED';
  const isVerified = match.status === 'RESULT_VERIFIED';

  return (
    <Screen header={<Header title={match.title} showBack showBalance />}>
      {/* Hero */}
      <LinearGradient colors={[BrandColors.kickstakeRed, BrandColors.kickstakeRedDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <View style={styles.heroBadges}>
          <Badge label={match.gameMode} tone="blue" />
          <Badge label={match.platform} tone="navy" />
          <Badge label={status.label} tone={status.tone} />
        </View>
        <Text style={styles.heroTitle}>{match.title}</Text>

        {/* VS Players */}
        <View style={styles.vsRow}>
          <View style={styles.vsPlayer}>
            <Avatar source={match.creator?.avatarUrl ?? undefined} avatarId={match.creator?.avatarId} size="md" />
            <Text style={styles.vsName} numberOfLines={1}>{match.creator?.username ?? 'Player 1'}</Text>
            {isCreator && <Badge label="You" tone="gold" />}
          </View>
          <Text style={styles.vsText}>VS</Text>
          <View style={styles.vsPlayer}>
            <Avatar source={opponent?.avatarUrl ?? undefined} avatarId={opponent?.avatarId} size="md" />
            <Text style={styles.vsName} numberOfLines={1}>{opponent?.username ?? 'Waiting...'}</Text>
            {!isCreator && opponent && <Badge label="You" tone="gold" />}
          </View>
        </View>

        <View style={styles.heroStats}>
          <View style={styles.heroStat}>
            <Text style={styles.heroStatLabel}>Prize pool</Text>
            <Text style={[styles.heroStatValue, { color: BrandColors.gold }]}>
              KES {match.prizePool.toLocaleString('en-KE')}
            </Text>
          </View>
          <View style={styles.heroStat}>
            <Text style={styles.heroStatLabel}>Entry fee</Text>
            <Text style={[styles.heroStatValue, { color: BrandColors.greenLight }]}>
              KES {match.entryFee.toLocaleString('en-KE')}
            </Text>
          </View>
        </View>
      </LinearGradient>

      {actionError ? (
        <View style={[styles.errorBox, { backgroundColor: colors.red + '1A' }]}>
          <Ionicons name="alert-circle" size={18} color={colors.red} />
          <Text style={[styles.errorText, { color: colors.red }]}>{actionError}</Text>
        </View>
      ) : null}

      {showInvite ? (
        <Button
          title="Invite Opponent"
          variant="primary"
          size="lg"
          onPress={() => router.push(`/match/invite/${match.id}` as never)}
        />
      ) : null}

      {/* Players */}
      <Text style={[styles.sectionTitle, { color: colors.text }]}>👥 Players</Text>
      <View style={[styles.playerList, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
        {match.players.map((p, i) => (
          <View key={p.id} style={[styles.playerRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.playerIndex, { color: colors.textSecondary }]}>{i + 1}</Text>
            <Avatar source={p.user?.avatarUrl ?? undefined} avatarId={p.user?.avatarId} size="md" />
            <View style={styles.playerInfo}>
              <Text style={[styles.playerName, { color: colors.text }]}>
                {p.user?.username}
                {p.user?.id === match.creator?.id ? ' 👑' : ''}
                {p.user?.id === user?.id ? ' (you)' : ''}
              </Text>
            </View>
            {p.user?.id === match.opponentId ? <Badge label="Opponent" tone="gold" /> : null}
          </View>
        ))}
      </View>

      {/* Join CTA */}
      {showJoin ? (
        <Button
          title={`Join for KES ${match.entryFee.toLocaleString('en-KE')}`}
          variant="gold"
          size="lg"
          loading={joinMutation.isPending}
          onPress={() => joinMutation.mutate()}
        />
      ) : null}

      {/* Invitation accepted: proceed to Match Ready */}
      {canProceedToReady ? (
        <Button
          title="Match Accepted — Continue"
          variant="primary"
          size="lg"
          onPress={() => router.replace(`/match/ready?matchId=${match.id}` as never)}
          haptic
        />
      ) : null}

      {/* Creator: send room code (Step 3-5) */}
      {canSendRoomCode ? (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>🎮 Create eFootball Room</Text>
          <Text style={[styles.hint, { color: colors.textSecondary }]}>
            Open eFootball, create a Match Room, then copy the room code. We'll detect it automatically.
          </Text>
          <View style={styles.codeActions}>
            <View style={styles.codeBtn}>
              <Button title="Open eFootball" variant="gold" onPress={openEFootball} />
            </View>
            <View style={styles.codeBtn}>
              <Button title="Copy room code" variant="outline" onPress={() => Clipboard.setStringAsync('')} />
            </View>
          </View>

          <View style={styles.spacer} />

          <Input
            label="Or enter room code manually"
            placeholder="e.g. 483291002"
            value={manualCode}
            onChangeText={setManualCode}
            keyboardType="number-pad"
            helperText="6-10 digits, e.g. 483-291-002"
          />
          <View style={styles.spacer} />
          <Button
            title="Send room code"
            variant="primary"
            loading={sendRoomCodeMutation.isPending}
            onPress={handleManualSend}
            disabled={!manualCode.trim()}
          />
        </View>
      ) : null}

      {/* Room code shown (ROOM_SENT / READY / PLAYING) */}
      {match.roomCode ? (
        <View style={[styles.codeCard, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <Text style={[styles.codeLabel, { color: colors.textSecondary }]}>Room Code</Text>
          <Text style={[styles.code, { color: colors.text }]}>{formatRoomCode(match.roomCode)}</Text>
          <View style={styles.codeActions}>
            <View style={styles.codeBtn}>
              <Button title="Copy" variant="outline" onPress={copyRoomCode} />
            </View>
            <View style={styles.codeBtn}>
              <Button title="Open eFootball" variant="gold" onPress={openEFootball} />
            </View>
          </View>
          {isCreator ? (
            <View style={styles.receiptRow}>
              <Text style={[styles.receiptText, { color: colors.textSecondary }]}>
                Opponent: {receiptLabel ?? '✓ Sent'}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Ready status */}
      {isParticipant && match.roomCode ? (
        <View style={styles.readyRow}>
          <View style={[styles.readyPill, { backgroundColor: myReady ? BrandColors.green + '22' : colors.backgroundElement }]}>
            <Ionicons name={myReady ? 'checkmark-circle' : 'ellipse-outline'} size={18} color={myReady ? BrandColors.greenLight : colors.textSecondary} />
            <Text style={[styles.readyText, { color: myReady ? BrandColors.greenLight : colors.textSecondary }]}>
              You: {myReady ? 'Ready' : 'Not ready'}
            </Text>
          </View>
          <View style={[styles.readyPill, { backgroundColor: otherReady ? BrandColors.green + '22' : colors.backgroundElement }]}>
            <Ionicons name={otherReady ? 'checkmark-circle' : 'ellipse-outline'} size={18} color={otherReady ? BrandColors.greenLight : colors.textSecondary} />
            <Text style={[styles.readyText, { color: otherReady ? BrandColors.greenLight : colors.textSecondary }]}>
              Opponent: {otherReady ? 'Ready' : 'Not ready'}
            </Text>
          </View>
        </View>
      ) : null}

      {canReady ? (
        <Button
          title="I'm Ready"
          variant="primary"
          size="lg"
          loading={readyMutation.isPending}
          onPress={() => readyMutation.mutate()}
        />
      ) : null}

      {isPlaying ? (
        <View style={[styles.liveCard, { backgroundColor: BrandColors.green + '1A' }]}>
          <Ionicons name="play-circle" size={26} color={BrandColors.greenLight} />
          <Text style={[styles.liveText, { color: colors.text }]}>Match is live! Good luck. ⚽</Text>
        </View>
      ) : null}

      {/* 20-minute server-authoritative countdown */}
      {matchTimerRemaining !== null && isParticipant ? (
        <View style={[styles.timerCard, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <Text style={[styles.timerLabel, { color: colors.textSecondary }]}>Time remaining</Text>
          <Text style={[styles.timerValue, { color: BrandColors.gold }]}>
            {formatTime(matchTimerRemaining)}
          </Text>
          <Text style={[styles.timerHint, { color: colors.textSecondary }]}>
            Server-authoritative countdown — do not rely on your device clock.
          </Text>
        </View>
      ) : null}

      {/* Result / evidence states */}
      {(isResultPending || match.status === 'RESULT_SUBMISSION' || match.status === 'UNDER_REVIEW') && isParticipant ? (
        <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {match.status === 'UNDER_REVIEW' ? '🔎 Match Under Review' : 'Submit Result'}
          </Text>

          {evidenceDeadlineRemaining !== null && match.status !== 'UNDER_REVIEW' ? (
            <Text style={[styles.hint, { color: colors.textSecondary }]}>
              Evidence deadline: {formatTime(evidenceDeadlineRemaining)}
            </Text>
          ) : null}

          {match.status === 'RESULT_PENDING' || match.status === 'RESULT_SUBMISSION' ? (
            <>
              <Text style={[styles.hint, { color: colors.textSecondary }]}>
                Submit your official eFootball result screenshot. Both players must submit evidence for admin review.
              </Text>
              <View style={styles.spacer} />
              <Button
                title={hasSubmittedEvidence ? '✓ Evidence Submitted' : '📸 Upload Result Screenshot'}
                variant={hasSubmittedEvidence ? 'outline' : 'primary'}
                size="lg"
                loading={evidenceUploading}
                onPress={async () => {
                try {
                  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
                  if (!perm.granted) {
                    setActionError('Photo library permission required');
                    return;
                  }
                  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.8 });
                  if (!res.canceled && res.assets[0]) {
                    setEvidenceFile({ uri: res.assets[0].uri, type: res.assets[0].mimeType });
                  }
                } catch {
                  setActionError('Unable to open photo library');
                }
              }}
                disabled={hasSubmittedEvidence}
              />
              {evidenceFile ? (
                <View style={styles.spacer}>
                  <Button title="Confirm Upload" onPress={handleEvidenceUpload} loading={evidenceUploading} />
                  <Button title="Cancel" variant="outline" onPress={() => setEvidenceFile(null)} />
                </View>
              ) : null}
            </>
          ) : null}

          {match.status === 'UNDER_REVIEW' ? (
            <Text style={[styles.hint, { color: colors.textSecondary }]}>
              KickStake is reviewing your match evidence. You'll receive a notification when the result is finalized.
            </Text>
          ) : null}

          <View style={styles.spacer} />
          <Button
            title="Report Problem"
            variant="destructive"
            size="lg"
            onPress={() => router.push(`/match/${id}/dispute` as never)}
          />
        </View>
      ) : null}

      {/* Dispute state */}
      {isDisputed ? (
        <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Dispute</Text>
          <Text style={[styles.resultText, { color: BrandColors.gold }]}>
            This match is under review due to conflicting results.
          </Text>
          <Text style={[styles.hint, { color: colors.textSecondary }]}>
            An admin will review the evidence and make a decision. Stakes are frozen until resolved.
          </Text>
          <Button
            title="Upload Evidence"
            variant="outline"
            size="lg"
            onPress={() => router.push(`/match/${id}/dispute` as never)}
          />
        </View>
      ) : null}

      {/* Completed state */}
      {isCompleted && match.winnerId ? (
        <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Match Completed</Text>
          <Text style={[styles.resultText, { color: BrandColors.gold }]}>
            {match.winnerId === user?.id ? 'You won!' : `${match.winner?.username ?? 'Player'} won`}
          </Text>
          {match.winnerId === user?.id ? (
            <Text style={[styles.winnerAmount, { color: BrandColors.greenLight }]}>
              KES {match.prizePool.toLocaleString('en-KE')} credited to your wallet
            </Text>
          ) : null}
        </View>
      ) : null}

      {/* Verified state */}
      {isVerified ? (
        <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Result Verified</Text>
          <Text style={[styles.resultText, { color: BrandColors.greenLight }]}>
            {match.winnerId === user?.id ? 'You won!' : 'Match completed'}
          </Text>
          {match.winnerId === user?.id ? (
            <Text style={[styles.winnerAmount, { color: BrandColors.greenLight }]}>
              KES {match.prizePool.toLocaleString('en-KE')} credited to your wallet
            </Text>
          ) : null}
        </View>
      ) : null}

      {/* Creator controls */}
      {isCreator && match.status === 'WAITING_FOR_PLAYER' ? (
        <Button title="Cancel match" variant="destructive" onPress={() => cancelMutation.mutate()} loading={cancelMutation.isPending} />
      ) : null}

      {isCreator && ['WAITING_FOR_ROOM', 'ROOM_SENT'].includes(match.status) ? (
        <View style={styles.spacer} />
      ) : null}

      {/* Opponent info */}
      {opponent ? (
        <View style={[styles.opponentCard, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <Text style={[styles.opponentLabel, { color: colors.textSecondary }]}>Opponent</Text>
          <View style={styles.opponentRow}>
            <Avatar source={opponent.avatarUrl ?? undefined} avatarId={opponent.avatarId} size="md" />
            <Text style={[styles.opponentName, { color: colors.text }]}>{opponent.username}</Text>
          </View>
        </View>
      ) : null}

      {/* Room Code Detected modal */}
      <RoomCodeModal
        visible={!!detectedCode}
        code={detectedCode ?? ''}
        sending={sendRoomCodeMutation.isPending}
        onCancel={() => setDetectedCode(null)}
        onSend={(code) => sendRoomCodeMutation.mutate(code)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 20, padding: 22, marginBottom: 16 },




  heroBadges: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginBottom: 12 },
  
  heroTitle: { color: '#FFF', fontSize: 26, fontWeight: '900', letterSpacing: -0.6, marginBottom: 14 },
  vsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    gap: 12,
  },
  vsPlayer: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
  },
  vsName: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
  },
  vsText: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 20,
    fontWeight: '900',
  },
  heroStats: { flexDirection: 'row', gap: 24 },
  heroStat: { flex: 1 },
  heroStatLabel: { color: 'rgba(255,255,255,0.55)', fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
  heroStatValue: { fontSize: 18, marginTop: 2 },
  errorBox: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 12, marginBottom: 14 },
  errorText: { fontSize: 13.5, fontWeight: '600', flex: 1 },
  sectionTitle: { fontSize: 18, fontWeight: '800', letterSpacing: -0.3, marginBottom: 12 },
  hint: { fontSize: 13, lineHeight: 19, marginBottom: 12 },
  playerList: { borderRadius: 16, borderWidth: 1, overflow: 'hidden', marginBottom: 20 },
  playerRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  playerIndex: { width: 20, fontWeight: '800', fontSize: 13 },
  playerInfo: { flex: 1 },
  playerName: { fontSize: 15, fontWeight: '700' },
  section: { marginBottom: 20 },
  spacer: { height: 12 },
  codeActions: { flexDirection: 'row', gap: 10 },
  codeBtn: { flex: 1 },
  codeCard: { borderRadius: 16, borderWidth: 1, padding: 20, alignItems: 'center', marginBottom: 16 },
  codeLabel: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  code: { fontSize: 34, fontWeight: '900', letterSpacing: 5, marginVertical: 10, fontVariant: ['tabular-nums'] },
  receiptRow: { marginTop: 12, alignSelf: 'stretch', alignItems: 'flex-start' },
  receiptText: { fontSize: 13, fontWeight: '700' },
  readyRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  readyPill: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, borderRadius: 16 },
  readyText: { fontSize: 13, fontWeight: '700' },
  liveCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 16, marginBottom: 16 },
  liveText: { flex: 1, fontSize: 15, fontWeight: '800' },
  timerCard: { borderRadius: Radius.lg, borderWidth: 1, padding: 16, alignItems: 'center', marginBottom: 14 },
  timerLabel: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  timerValue: { fontSize: 48, fontWeight: '900', letterSpacing: 2, marginVertical: 6, fontVariant: ['tabular-nums'] },
  timerHint: { fontSize: 11, fontWeight: '600', textAlign: 'center' },
  opponentCard: { borderRadius: 16, borderWidth: 1, padding: 16, marginTop: 16 },
  opponentLabel: { fontSize: 12, fontWeight: '600', marginBottom: 8 },
  opponentRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  opponentName: { fontSize: 16, fontWeight: '800' },
  card: { borderRadius: Radius.lg, borderWidth: 1, padding: 16, marginBottom: 14 },
  buttonRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  resultText: { fontSize: 16, fontWeight: '800', marginTop: 8 },
  winnerAmount: { fontSize: 14, fontWeight: '700', marginTop: 4 },
});
