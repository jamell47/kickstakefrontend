/**
 * Socket.IO realtime hook — live lobby + per-match updates + presence.
 *
 * The backend emits event names for the match-room workflow:
 *   matchCreated, matchJoined, waitingForRoom, roomCodeSent, roomCodeReceived,
 *   playerReady, matchStarted, matchFinished, matchCancelled, matchExpired,
 *   receiptUpdated, presence
 *
 * This hook exposes a generic `on(event, cb)` API and auto-connects as the
 * authenticated user so the backend can deliver targeted realtime events
 * to the user's private room (`user:{id}`).
 */
import { useEffect } from 'react';
import { io, Socket } from 'socket.io-client';
import { API_URL } from '@/api/client';
import { useAuthStore } from '@/store/auth-store';

export type MatchSocketEvent =
  | 'lobby:new'
  | 'lobby:update'
  | 'match:update'
  | 'matchCreated'
  | 'matchJoined'
  | 'waitingForRoom'
  | 'roomCodeSent'
  | 'roomCodeReceived'
  | 'playerReady'
  | 'bothPlayersReady'
  | 'match:start_confirmed'
  | 'match:started'
  | 'matchStarted'
  | 'matchFinished'
  | 'matchCancelled'
  | 'matchExpired'
  | 'MATCH_EXPIRED'
  | 'receiptUpdated'
  | 'presence'
  | 'resultSubmitted'
  | 'resultVerified'
  | 'matchDisputed'
  | 'walletUpdated'
  | 'settlementCompleted'
  | 'adminDecision'
  | 'matchResultSubmissionStarted'
  | 'matchUnderReview'
  | 'matchReviewDecision'
  | 'match:evidence_uploaded'
  | 'MATCH_SCREENSHOT_UPLOADED'
  | 'MATCH_BOTH_SCREENSHOTS_SUBMITTED'
  | 'match:invitation-received'
  | 'match:invitation-accepted'
  | 'match:invitation-declined'
  | 'match:invitation-cancelled'
  | 'xpAwarded'
  | 'levelUp'
  | 'badgeEarned'
  | 'titleUnlocked'
  | 'tournamentWon'
  | 'hallOfFameUpdated'
  | 'leaderboardUpdated'
  | 'achievementUnlocked';

let sharedSocket: Socket | null = null;

/**
 * Module-level listener registry shared across all useSocket() callers.
 *
 * Previously this was a per-component `useRef`, which meant the socket's
 * internal event handlers (registered once when the socket is first created)
 * were permanently bound to the *first* component's `emit` closure. Any
 * component mounted later would register callbacks into its own ref that was
 * never read by the socket, silently dropping all realtime events for that
 * component. Using a module-level Map ensures every component receives events.
 */
const eventListeners = new Map<string, Set<(data: any) => void>>();

function emit(event: string, data: any) {
  eventListeners.get(event)?.forEach((cb) => cb(data));
}

export function getSocket(): Socket | null {
  return sharedSocket;
}

export function useSocket() {
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    if (!user) return;

    if (!sharedSocket) {
      sharedSocket = io(API_URL, {
        transports: ['websocket', 'polling'],
        autoConnect: true,
        reconnection: true,
        reconnectionAttempts: Infinity,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
      });

      // Route all supported events to the shared module-level listener map.
      const events: MatchSocketEvent[] = [
        'lobby:new',
        'lobby:update',
        'match:update',
        'matchCreated',
        'matchJoined',
        'waitingForRoom',
        'roomCodeSent',
        'roomCodeReceived',
        'playerReady',
        'bothPlayersReady',
        'match:start_confirmed',
        'match:started',
        'matchStarted',
        'matchFinished',
        'matchCancelled',
        'matchExpired',
        'receiptUpdated',
        'presence',
        'resultSubmitted',
        'resultVerified',
        'matchDisputed',
        'walletUpdated',
        'settlementCompleted',
        'adminDecision',
        'matchResultSubmissionStarted',
        'matchUnderReview',
        'matchReviewDecision',
        'match:evidence_uploaded',
        'match:invitation-received',
        'match:invitation-accepted',
        'match:invitation-declined',
        'match:invitation-cancelled',
        'xpAwarded',
        'levelUp',
        'badgeEarned',
        'titleUnlocked',
        'tournamentWon',
        'hallOfFameUpdated',
        'leaderboardUpdated',
        'achievementUnlocked',
      ];
      events.forEach((ev) => {
        sharedSocket!.on(ev, (data) => emit(ev, data));
      });

      // Ensure the new uppercase events are also registered
      for (const ev of ['MATCH_SCREENSHOT_UPLOADED', 'MATCH_BOTH_SCREENSHOTS_SUBMITTED', 'MATCH_EXPIRED'] as const) {
        sharedSocket!.on(ev, (data) => emit(ev, data));
      }
    }

    const token = useAuthStore.getState().token;
    sharedSocket?.emit('auth', { token });

    const onConnect = () => {
      const currentToken = useAuthStore.getState().token;
      if (sharedSocket) {
        sharedSocket.emit('auth', { token: currentToken });
      }
    };
    sharedSocket?.on('connect', onConnect);

    return () => {
      sharedSocket?.off('connect', onConnect);
      // keep socket alive globally; individual listeners cleaned by component
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  return {
    on(event: MatchSocketEvent, cb: (data: any) => void) {
      const set = eventListeners.get(event) ?? new Set();
      set.add(cb);
      eventListeners.set(event, set);
      return () => {
        const s = eventListeners.get(event);
        if (s) {
          s.delete(cb);
          if (s.size === 0) eventListeners.delete(event);
        }
      };
    },
  };
}

export function joinMatchRoom(matchId: string) {
  sharedSocket?.emit('join:match', matchId);
}

export function leaveMatchRoom(matchId: string) {
  sharedSocket?.emit('leave:match', matchId);
}
