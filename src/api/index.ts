/**
 * API endpoint modules — thin typed wrappers over the axios client.
 */
import { api } from './client';
import type {
  AppNotification,
  AuthResponse,
  LeaderboardResponse,
  Match,
  MatchResponse,
  MatchesResponse,
  NotificationsResponse,
  StkPushResponse,
  User,
  UserProfileResponse,
  WalletResponse,
} from './types';

/* ---------- Auth ---------- */
export const authApi = {
  register: (data: { username: string; email: string; password: string; phone?: string }) =>
    api.post<AuthResponse>('/api/auth/register', data),
  login: (identifier: string, password: string) =>
    api.post<AuthResponse>('/api/auth/login', { identifier, password }),
  me: () => api.get<{ user: User }>('/api/auth/me'),
};

/* ---------- Matches ---------- */
export const matchesApi = {
  list: (params?: { status?: string; gameMode?: string; platform?: string }) =>
    api.get<MatchesResponse>('/api/matches', { params }),
  get: (id: string) => api.get<MatchResponse>(`/api/matches/${id}`),
  create: (data: {
    title: string;
    gameMode: string;
    platform: string;
    entryFee: number;
    maxPlayers: number;
    scheduledAt?: string;
  }) => api.post<MatchResponse>('/api/matches', data),
  join: (id: string) => api.post<MatchResponse>(`/api/matches/${id}/join`),
  leave: (id: string) => api.post<MatchResponse>(`/api/matches/${id}/leave`),
  start: (id: string) => api.post<MatchResponse>(`/api/matches/${id}/start`),
  complete: (id: string, winnerId: string, scores?: Record<string, number>) =>
    api.post<MatchResponse>(`/api/matches/${id}/complete`, { winnerId, scores }),
  cancel: (id: string) => api.post<MatchResponse>(`/api/matches/${id}/cancel`),
};

/* ---------- Wallet / M-Pesa ---------- */
export const walletApi = {
  get: () => api.get<WalletResponse>('/api/wallet'),
  stkPush: (phone: string, amount: number) =>
    api.post<StkPushResponse>('/api/mpesa/stkpush', { phone, amount }),
};

/* ---------- Leaderboard ---------- */
export const leaderboardApi = {
  get: () => api.get<LeaderboardResponse>('/api/users/leaderboard'),
};

/* ---------- Users ---------- */
export const usersApi = {
  getProfile: (id: string) => api.get<UserProfileResponse>(`/api/users/${id}`),
  uploadAvatar: (formData: FormData) =>
    api.put<{ user: User }>('/api/users/me/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
};

/* ---------- Notifications ---------- */
export const notificationsApi = {
  list: () => api.get<NotificationsResponse>('/api/notifications'),
  readAll: () => api.post<{ success: boolean }>('/api/notifications/read-all'),
};

export type { Match };
export { api };

