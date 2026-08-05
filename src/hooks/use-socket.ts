/**
 * Socket.IO realtime hook — live lobby + per-match updates.
 */
import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { API_URL } from '@/api/client';
import { useAuthStore } from '@/store/auth-store';

type LobbyListener = (payload: { matchId: string; status: string; playerCount: number }) => void;

let sharedSocket: Socket | null = null;

export function getSocket(): Socket | null {
  return sharedSocket;
}

export function useSocket() {
  const user = useAuthStore((s) => s.user);
  const listeners = useRef<Map<string, Set<LobbyListener>>>(new Map());

  useEffect(() => {
    if (!user) return;

    if (!sharedSocket) {
      sharedSocket = io(API_URL, { transports: ['websocket'], autoConnect: true });
      sharedSocket.on('lobby:new', (data) => emit('lobby:new', data));
      sharedSocket.on('lobby:update', (data) => emit('lobby:update', data));
      sharedSocket.on('match:update', (data) => emit('match:update', data));
    }

    sharedSocket.emit('auth', { userId: user.id });

    return () => {
      // keep socket alive globally; individual listeners cleaned by component
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  function emit(event: string, data: any) {
    listeners.current.get(event)?.forEach((cb) => cb(data));
  }

  return {
    on(event: 'lobby:new' | 'lobby:update' | 'match:update', cb: (data: any) => void) {
      const set = listeners.current.get(event) ?? new Set();
      set.add(cb);
      listeners.current.set(event, set);
      return () => {
        const s = listeners.current.get(event);
        if (s) {
          s.delete(cb);
          if (s.size === 0) listeners.current.delete(event);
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

