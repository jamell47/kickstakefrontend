/**
 * ActiveMatchLockScreen — full-screen locked experience shown when a match
 * is in PLAYING/IN_PROGRESS state.
 *
 * This screen:
 *  - Uses the server-authoritative matchDeadline for the timer
 *  - Shows both players' names/avatars
 *  - Shows per-player screenshot upload status
 *  - Allows the current user to upload their screenshot
 *  - Intercepts the Android hardware back button (stays locked)
 *  - Listens for Socket.IO events to update state in real time
 *  - On mount, joins the match room for realtime updates
 */
import { useCallback, useEffect, useState, useRef } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, View, AppState, Platform } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BrandColors, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuthStore } from '@/store/auth-store';
import { matchesApi } from '@/api';
import { extractError } from '@/api/client';
import { useSocket, joinMatchRoom, leaveMatchRoom } from '@/hooks/use-socket';
import { playSound } from '@/lib/sounds';
import { hapticSuccess, hapticMedium, hapticWarning } from '@/lib/haptics';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Match } from '@/api/types';

const MATCH_DURATION_MS = 20 * 60 * 1000;
const RADIUS = 110;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const CENTER = RADIUS + 20;

interface ActiveMatchLockScreenProps {
  match: Match;
}

export function ActiveMatchLockScreen({ match }: ActiveMatchLockScreenProps) {
  const colors = useTheme();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const socket = useSocket();

  const [now, setNow] = useState(() => new Date());
  const [evidenceFile, setEvidenceFile] = useState<{ uri: string; type?: string } | null>(null);
  const [evidenceUploading, setEvidenceUploading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [backPressCount, setBackPressCount] = useState(0);
  const backPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const matchId = match.id;

  const invalidate = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['match', 'active'] });
    queryClient.invalidateQueries({ queryKey: ['match', matchId] });
    queryClient.invalidateQueries({ queryKey: ['matches'] });
  }, [queryClient, matchId]);

  // Join match room for real-time updates
  useEffect(() => {
    if (matchId) {
      joinMatchRoom(matchId);
      return () => leaveMatchRoom(matchId);
    }
  }, [matchId]);

  // Live clock
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // Android hardware back button — prevent leaving the match
  useEffect(() => {
    if (Platform.OS !== 'android') return;

    const onBackPress = (e: any) => {
      e.preventDefault();
      e.returnValue = false;

      if (backPressTimerRef.current) {
        clearTimeout(backPressTimerRef.current);
      }

      setBackPressCount((prev) => {
        const next = prev + 1;
        if (next >= 2) {
          setBackPressCount(0);
          return 0;
        }
        backPressTimerRef.current = setTimeout(() => {
          setBackPressCount(0);
        }, 2000);
        return next;
      });

      return true;
    };

    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);

    return () => {
      sub.remove();
      if (backPressTimerRef.current) {
        clearTimeout(backPressTimerRef.current);
      }
    };
  }, []);

  // Socket event listeners for real-time state updates
  useEffect(() => {
    if (!socket) return;

    const handleBothSubmitted = (payload: any) => {
      hapticSuccess();
      playSound('submit_result');
      invalidate();
    };

    const handleScreenshotUploaded = () => {
      invalidate();
    };

    const handleMatchExpired = () => {
      invalidate();
    };

    const unsubs = [
      socket.on('MATCH_BOTH_SCREENSHOTS_SUBMITTED', handleBothSubmitted),
      socket.on('MATCH_SCREENSHOT_UPLOADED', handleScreenshotUploaded),
      socket.on('MATCH_EXPIRED', handleMatchExpired),
      socket.on('match:evidence_uploaded', handleScreenshotUploaded),
      socket.on('matchExpired', handleMatchExpired),
      socket.on('matchFinished', invalidate),
    ];

    return () => unsubs.forEach((u) => u());
  }, [socket, invalidate]);

  // AppState — refetch active match on resume
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        invalidate();
      }
    });
    return () => sub.remove();
  }, [invalidate]);

  // Compute derived state
  const isCreator = user?.id === match.creator?.id;
  const opponent = match.opponent ?? null;

  const matchStartedAt = match.matchStartTime ?? match.startedAt ?? null;
  const matchDeadline = match.expiresAt ?? null;

  const matchTimerRemaining = matchDeadline
    ? Math.max(0, new Date(matchDeadline).getTime() - now.getTime())
    : null;

  const timerExpired = matchTimerRemaining === 0;

  const hasSubmittedEvidence = match.evidence?.some((e) => e.userId === user?.id) ?? false;
  const opponentHasEvidence = opponent?.id
    ? match.evidence?.some((e) => e.userId === opponent.id) ?? false
    : false;

  const bothSubmitted = hasSubmittedEvidence && opponentHasEvidence;

  // The root layout handles navigation when the match transitions out of
  // PLAYING. This component only renders the locked UI.

  const formatTime = (ms: number) => {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleEvidenceUpload = useCallback(async () => {
    if (!evidenceFile || !match) return;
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
      hapticWarning();
    } finally {
      setEvidenceUploading(false);
    }
  }, [evidenceFile, match, invalidate]);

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
    } catch (e) {
      setActionError('Unable to open photo library');
    }
  }, []);

  // Render
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]} pointerEvents="box-none">
      {/* Back press hint — shows when back button is pressed once */}
      {backPressCount === 1 ? (
        <View
          style={[
            styles.backHint,
            { backgroundColor: BrandColors.kickstakeRed + '22', borderColor: BrandColors.kickstakeRed },
          ]}
        >
          <Text style={[styles.backHintText, { color: BrandColors.kickstakeRedLight }]}>
            Press back again to exit app
          </Text>
        </View>
      ) : null}

      {/* Header — locked notice */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <View style={styles.lockRow}>
          <Ionicons name="lock-closed" size={18} color={BrandColors.kickstakeRed} />
          <Text style={[styles.lockLabel, { color: BrandColors.kickstakeRedLight }]}>
            MATCH IN PROGRESS
          </Text>
        </View>
        <Text style={[styles.headerHint, { color: colors.textSecondary }]}>
          You cannot leave this screen until the match is complete.
        </Text>
      </View>

      {/* Hero — timer */}
      <LinearGradient
        colors={[BrandColors.kickstakeRed, BrandColors.kickstakeRedDark]}
        style={styles.hero}
      >
        <View style={styles.heroTop}>
          <View style={styles.liveRow}>
            <View style={[styles.liveDot, { backgroundColor: BrandColors.greenLight }]} />
            <Text style={styles.liveLabel}>
              {timerExpired ? 'TIME EXPIRED' : 'LIVE'}
            </Text>
          </View>
          <Text style={styles.matchId}>ID: {match.id.slice(0, 8).toUpperCase()}</Text>
        </View>

        {matchTimerRemaining !== null && !timerExpired ? (
          <View style={styles.timerWrap}>
            <Ionicons name="time" size={48} color="#FFF" style={styles.timerIcon} />
            <View style={styles.timerCenter}>
              <Text style={styles.timerValue}>{formatTime(matchTimerRemaining)}</Text>
              <Text style={styles.timerLabel}>TIME REMAINING</Text>
              <Text style={styles.timerHint}>
                Play your match and submit your result before the timer expires.
              </Text>
            </View>
          </View>
        ) : (
          <View style={styles.timerWrap}>
            <Ionicons name="time-outline" size={48} color={BrandColors.gold} style={styles.timerIcon} />
            <View style={styles.timerCenter}>
              <Text style={[styles.timerValue, { color: BrandColors.gold }]}>00:00</Text>
              <Text style={styles.timerLabel}>TIME EXPIRED</Text>
              <Text style={styles.timerHint}>
                Submit your result screenshot if you haven&apos;t already.
              </Text>
            </View>
          </View>
        )}
      </LinearGradient>

      {/* Players VS */}
      <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
        <View style={styles.vsRow}>
          <View style={styles.playerBlock}>
            <Avatar
              source={match.creator?.avatarUrl ?? undefined}
              avatarId={match.creator?.avatarId}
              size="lg"
            />
            <Text style={[styles.playerName, { color: colors.text }]} numberOfLines={1}>
              {match.creator?.username ?? 'Player A'}
            </Text>
            <Badge
              label={isCreator ? 'You' : ''}
              tone="gold"
            />
          </View>
          <Text style={[styles.vsText, { color: BrandColors.kickstakeRed }]}>VS</Text>
          <View style={styles.playerBlock}>
            <Avatar
              source={opponent?.avatarUrl ?? undefined}
              avatarId={opponent?.avatarId}
              size="lg"
            />
            <Text style={[styles.playerName, { color: colors.text }]} numberOfLines={1}>
              {opponent?.username ?? 'Player B'}
            </Text>
            {!isCreator && opponent && <Badge label="You" tone="gold" />}
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.stakeRow}>
          <Text style={[styles.stakeLabel, { color: colors.textSecondary }]}>Stake</Text>
          <Text style={[styles.stakeValue, { color: BrandColors.gold }]}>
            KES {match.entryFee?.toLocaleString('en-KE') ?? '0'}
          </Text>
        </View>
        <View style={styles.stakeRow}>
          <Text style={[styles.stakeLabel, { color: colors.textSecondary }]}>Prize Pool</Text>
          <Text style={[styles.stakeValue, { color: BrandColors.greenLight }]}>
            KES {match.prizePool?.toLocaleString('en-KE') ?? '0'}
          </Text>
        </View>
        <View style={styles.stakeRow}>
          <Text style={[styles.stakeLabel, { color: colors.textSecondary }]}>Status</Text>
          <Badge label={timerExpired ? 'Result pending' : 'Stake locked'} tone="green" />
        </View>
      </View>

      {/* Screenshot Upload Section */}
      <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Upload Match Screenshot</Text>
        <Text style={[styles.hint, { color: colors.textSecondary }]}>
          Upload a screenshot of your final score at any time during the match.
          Both players must submit for the match to proceed.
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
            <View
              style={[
                styles.previewBox,
                { backgroundColor: colors.backgroundSelected, borderColor: colors.border },
              ]}
            >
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

        {/* Evidence Status — both players */}
        <View style={[styles.evidenceStatusCard, { borderColor: colors.border }]}>
          <Text style={[styles.evidenceStatusTitle, { color: colors.textSecondary }]}>
            Evidence Status
          </Text>
          <View style={styles.evidenceStatusRow}>
            <Text style={[styles.evidenceStatusName, { color: colors.text }]}>You</Text>
            <View style={styles.evidenceStatusBadge}>
              <Ionicons
                name={hasSubmittedEvidence ? 'checkmark-circle' : 'time-outline'}
                size={14}
                color={hasSubmittedEvidence ? BrandColors.greenLight : colors.textSecondary}
              />
              <Text
                style={[
                  styles.evidenceStatusText,
                  { color: hasSubmittedEvidence ? BrandColors.greenLight : colors.textSecondary },
                ]}
              >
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
              <Text
                style={[
                  styles.evidenceStatusText,
                  { color: opponentHasEvidence ? BrandColors.greenLight : colors.textSecondary },
                ]}
              >
                {opponentHasEvidence ? '✓ Submitted' : 'Waiting...'}
              </Text>
            </View>
          </View>
        </View>

        {bothSubmitted ? (
          <View style={[styles.submittedPill, { backgroundColor: BrandColors.green + '18' }]}>
            <Ionicons name="checkmark-circle" size={18} color={BrandColors.greenLight} />
            <Text style={[styles.submittedText, { color: BrandColors.greenLight }]}>
              Both players submitted — match moving to review
            </Text>
          </View>
        ) : null}
      </View>

      {/* Notice */}
      <View style={[styles.notice, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
        <Ionicons name="information-circle" size={18} color={BrandColors.gold} />
        <Text style={[styles.noticeText, { color: colors.textSecondary }]}>
          Match in progress. You cannot leave this screen until the match is complete.
        </Text>
      </View>

      {actionError ? (
        <View style={[styles.errorBox, { backgroundColor: colors.red + '1A' }]}>
          <Ionicons name="alert-circle" size={18} color={colors.red} />
          <Text style={[styles.errorText, { color: colors.red }]}>{actionError}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  backHint: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: Radius.md,
    borderWidth: 1,
    marginBottom: 8,
  },
  backHintText: {
    fontSize: 13,
    fontWeight: '800',
  },
  header: {
    paddingBottom: 12,
    borderBottomWidth: 1,
    alignItems: 'center',
  },
  lockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  lockLabel: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1,
  },
  headerHint: {
    fontSize: 12,
  },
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
    marginBottom: 16,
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerIcon: {
    position: 'absolute',
    opacity: 0.15,
  },
  timerCenter: {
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
    marginBottom: 8,
  },
  hint: {
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 14,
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
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: Radius.md,
    borderWidth: 1,
    marginBottom: 14,
  },
  noticeText: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
    textAlign: 'center',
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
});
