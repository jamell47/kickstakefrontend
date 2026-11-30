/**
 * useActiveMatchLock — root-level hook that detects when a user has an
 * in-progress match and keeps them locked inside the active match screen.
 *
 * Responsibilities:
 *  - Poll /api/matches/active after auth bootstrap and on app resume
 *  - Listen for Socket.IO events that change match state (finished, expired,
 *    both screenshots submitted, etc.) and invalidate the query
 *  - Listen for AppState (background → foreground) transitions
 *  - Return the active match (or null) so the root layout can decide what to render
 */
import { useEffect, useCallback, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/store/auth-store';
import { matchesApi } from '@/api';
import { useSocket } from '@/hooks/use-socket';
import { Match } from '@/api/types';

export interface ActiveMatchInfo {
  match: Match | null;
  matchStartedAt: string | null;
  matchDeadline: string | null;
  currentUserScreenshotUploaded: boolean;
  opponentScreenshotUploaded: boolean;
}

export function useActiveMatchLock() {
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const socket = useSocket();
  const queryClient = useQueryClient();

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['match', 'active'],
    queryFn: () => matchesApi.getActiveMatch(),
    enabled: !!token && isHydrated,
    staleTime: 10_000,
    gcTime: 0,
  });

  const activeMatch: ActiveMatchInfo = data?.data
    ? {
        match: data.data.match,
        matchStartedAt: data.data.matchStartedAt,
        matchDeadline: data.data.matchDeadline,
        currentUserScreenshotUploaded: data.data.currentUserScreenshotUploaded,
        opponentScreenshotUploaded: data.data.opponentScreenshotUploaded,
      }
    : { match: null, matchStartedAt: null, matchDeadline: null, currentUserScreenshotUploaded: false, opponentScreenshotUploaded: false };

  const refreshActiveMatch = useCallback(() => {
    if (token && isHydrated) {
      refetch();
    }
  }, [refetch, token, isHydrated]);

  // Socket events that should refetch the active match state
  useEffect(() => {
    if (!socket) return;

    const invalidate = () => {
      refetch();
    };

    const unsubs = [
      socket.on('match:update', invalidate),
      socket.on('matchStarted', invalidate),
      socket.on('match:started', invalidate),
      socket.on('matchFinished', invalidate),
      socket.on('matchExpired', invalidate),
      socket.on('MATCH_EXPIRED', invalidate),
      socket.on('matchReviewDecision', invalidate),
      socket.on('adminDecision', invalidate),
      socket.on('settlementCompleted', invalidate),
      socket.on('walletUpdated', invalidate),
      socket.on('MATCH_SCREENSHOT_UPLOADED', invalidate),
      socket.on('MATCH_BOTH_SCREENSHOTS_SUBMITTED', invalidate),
      socket.on('match:evidence_uploaded', invalidate),
    ];

    return () => unsubs.forEach((u) => u());
  }, [socket, refetch]);

  // AppState: refetch active match when the app returns to the foreground
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        refreshActiveMatch();
      }
    });
    return () => sub.remove();
  }, [refreshActiveMatch]);

  // Periodic refetch every 15s while an active match exists
  useEffect(() => {
    const hasActive = !!activeMatch.match;
    if (!hasActive) return;

    const interval = setInterval(() => {
      refetch();
    }, 15_000);
    return () => clearInterval(interval);
  }, [activeMatch.match, refetch]);

  const isLoadingActive = isLoading || (isFetching && !activeMatch.match);

  return {
    activeMatch: activeMatch.match,
    matchStartedAt: activeMatch.matchStartedAt,
    matchDeadline: activeMatch.matchDeadline,
    currentUserScreenshotUploaded: activeMatch.currentUserScreenshotUploaded,
    opponentScreenshotUploaded: activeMatch.opponentScreenshotUploaded,
    isActive: !!activeMatch.match,
    isLoading: isLoadingActive,
    refreshActiveMatch,
  };
}
