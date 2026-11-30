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
  SubmitResultResponse,
  UploadEvidenceResponse,
  DisputeResponse,
  DisputesResponse,
  AdminDecisionResponse,
  User,
  UserProfileResponse,
  WalletResponse,
  ProgressionResponse,
  LeaderboardEntry,
  HallOfFameEntry,
  InitializeProgressionResponse,
  WithdrawalRequestResponse,
  WithdrawalsResponse,
  SettingsResponse,
  MatchInvitation,
  InvitationsResponse,
  InviteOpponentPayload,
  InviteOpponentResponse,
  WhatsAppShareResponse,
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
  list: (params?: { status?: string; gameMode?: string; platform?: string; lobby?: boolean }) =>
    api.get<MatchesResponse>('/api/matches', { params }),
  get: (id: string) => api.get<MatchResponse>(`/api/matches/${id}`),
  create: (data: {
    title: string;
    gameMode: string;
    platform: string;
    entryFee: number;
    maxPlayers: number;
    scheduledAt?: string;
    efootballRoomId?: string;
  }) => api.post<MatchResponse>('/api/matches', data),
  join: (id: string) => api.post<MatchResponse>(`/api/matches/${id}/join`),
  leave: (id: string) => api.post<MatchResponse>(`/api/matches/${id}/leave`),
  /** Step 5: creator sends the room code to the opponent. */
  sendRoomCode: (id: string, roomCode: string) =>
    api.post<MatchResponse>(`/api/matches/${id}/room-code`, { roomCode }),
  /** Invited user accepts the match invitation (when room code already exists). */
  acceptInvitation: (id: string) => api.post<MatchResponse>(`/api/matches/${id}/accept-invitation`),
  /** Step 8: player declares "I'm Ready". */
  declareReady: (id: string) => api.post<MatchResponse>(`/api/matches/${id}/ready`),
  /** Player confirms START MATCH — both players must confirm before timer begins. */
  confirmStart: (id: string) => api.post<MatchResponse>(`/api/matches/${id}/confirm-start`),
  /** Acknowledge a room-code receipt (delivered / read / copied). */
  ackReceipt: (id: string, status: 'delivered' | 'read' | 'copied') =>
    api.post<{ receipt: import('./types').MatchReceipt }>(`/api/matches/${id}/receipts`, { status }),
  /** Expire a match waiting for a room code (automatic timeout). */
  expire: (id: string) => api.post<MatchResponse>(`/api/matches/${id}/expire`),
  complete: (id: string, winnerId: string, scores?: Record<string, number>) =>
    api.post<MatchResponse>(`/api/matches/${id}/complete`, { winnerId, scores }),
  /** Get the user's currently active (PLAYING) match — used for lock-screen recovery. */
  getActiveMatch: () =>
    api.get<{
      match: Match | null;
      matchStartedAt: string | null;
      matchDeadline: string | null;
      currentUserScreenshotUploaded: boolean;
      opponentScreenshotUploaded: boolean;
    }>('/api/matches/active'),
  cancel: (id: string) => api.post<MatchResponse>(`/api/matches/${id}/cancel`),
  /** Submit match result (WIN / LOSS) after the eFootball match finishes. */
  submitResult: (id: string, result: 'WIN' | 'LOSS') =>
    api.post<SubmitResultResponse>(`/api/matches/${id}/result`, { result }),
  /** Upload evidence (screenshot / recording) for a disputed match. */
  uploadEvidence: (id: string, formData: FormData) =>
    api.post<UploadEvidenceResponse>(`/api/matches/${id}/evidence`, formData, {
      headers: {},
    }),
};

/* ---------- Invitations ---------- */
export const invitationsApi = {
  invite: (matchId: string, data: InviteOpponentPayload) =>
    api.post<InviteOpponentResponse>(`/api/matches/${matchId}/invite`, data),
  accept: (matchId: string) =>
    api.post<MatchResponse>(`/api/matches/${matchId}/invite/accept`),
  decline: (matchId: string) =>
    api.post<{ success: boolean }>(`/api/matches/${matchId}/invite/decline`),
  listForMatch: (matchId: string) =>
    api.get<{ invitations: MatchInvitation[] }>(`/api/matches/${matchId}/invitations`),
  listMine: () =>
    api.get<InvitationsResponse>('/api/invitations'),
  cancel: (matchId: string, invitationId: string) =>
    api.delete<{ success: boolean }>(`/api/matches/${matchId}/invite/${invitationId}`),
  searchUsers: (query: string) =>
    api.get<{ users: import('./types').User[] }>('/api/matches/users/search', { params: { q: query } }),
  whatsappShare: (matchId: string, phone: string) =>
    api.post<WhatsAppShareResponse>(`/api/matches/${matchId}/invite/whatsapp`, { phone }),
};

/* ---------- Disputes ---------- */
export const disputesApi = {
  list: (params?: { status?: string; page?: number; pageSize?: number }) =>
    api.get<DisputesResponse>('/api/admin/disputes', { params }),
  get: (id: string) => api.get<DisputeResponse>(`/api/admin/disputes/${id}`),
  refund: (id: string) => api.post<AdminDecisionResponse>(`/api/admin/disputes/${id}/refund`),
  declareWinner: (id: string, winnerId: string) =>
    api.post<AdminDecisionResponse>(`/api/admin/disputes/${id}/declare-winner`, { winnerId }),
  escalate: (id: string) => api.post<AdminDecisionResponse>(`/api/admin/disputes/${id}/escalate`),
  close: (id: string) => api.post<AdminDecisionResponse>(`/api/admin/disputes/${id}/close`),
  replay: (id: string) => api.post<AdminDecisionResponse>(`/api/admin/disputes/${id}/replay`),
  cancel: (id: string) => api.post<AdminDecisionResponse>(`/api/admin/disputes/${id}/cancel`),
};

/* ---------- Admin Matches ---------- */
export const adminMatchesApi = {
  getTimeline: (id: string) => api.get<{ timeline: import('./types').MatchTimelineEntry[] }>(`/api/admin/matches/${id}/timeline`),
  getEvidence: (id: string) => api.get<{ evidence: import('./types').MatchEvidence[] }>(`/api/admin/matches/${id}/evidence`),
  getSubmissions: (id: string) => api.get<{ submissions: import('./types').MatchResultSubmission[] }>(`/api/admin/matches/${id}/submissions`),
  decision: (id: string, action: string, winnerId?: string) =>
    api.post<AdminDecisionResponse>(`/api/admin/matches/${id}/decision`, { action, winnerId }),
  reviewDecision: (id: string, decision: string, notes?: string) =>
    api.post<AdminDecisionResponse>(`/api/admin/matches/${id}/review-decision`, { decision, notes }),
  fairPlayFlag: (id: string, userId: string, type: string, reason?: string) =>
    api.post<AdminDecisionResponse>(`/api/admin/matches/${id}/fair-play-flag`, { userId, type, reason }),
  reviewQueue: (params?: { status?: string; search?: string }) =>
    api.get<{ items: any[]; total: number }>(`/api/admin/matches/review-queue`, { params }),
};

/* ---------- Wallet / M-Pesa ---------- */
export const walletApi = {
  get: () => api.get<WalletResponse>('/api/wallet'),
  stkPush: (phone: string, amount: number) =>
    api.post<StkPushResponse>('/api/mpesa/stkpush', { phone, amount }),
  requestWithdrawal: (phone: string, amount: number) =>
    api.post<WithdrawalRequestResponse>('/api/withdrawals/request', { phone, amount }),
  getWithdrawals: (page = 1, pageSize = 20) =>
    api.get<WithdrawalsResponse>(`/api/withdrawals?page=${page}&pageSize=${pageSize}`),
};

/* ---------- Settings ---------- */
export const settingsApi = {
  get: () => api.get<SettingsResponse>('/api/settings'),
};

/* ---------- Leaderboard ---------- */
export const leaderboardApi = {
  get: () => api.get<LeaderboardResponse>('/api/users/leaderboard'),
};

/* ---------- Users ---------- */
export const usersApi = {
  getProfile: (id: string) => api.get<UserProfileResponse>(`/api/users/${id}`),
  uploadAvatar: (formData: FormData) =>
    api.post<{ user: User }>('/api/users/me/avatar', formData, {
      headers: {},
    }),
  selectAvatar: (avatarId: string) =>
    api.post<{ user: User }>('/api/users/me/avatar', { avatarId }),
  deleteAvatar: () =>
    api.delete<{ user: User }>('/api/users/me/avatar'),
  updateNotificationSettings: (enabled: boolean) =>
    api.patch<{ success: boolean; notificationsEnabled: boolean }>('/api/users/me/notification-settings', { notificationsEnabled: enabled }),
};

/* ---------- Notifications ---------- */
export const notificationsApi = {
  list: () => api.get<NotificationsResponse>('/api/notifications'),
  readAll: () => api.post<{ success: boolean }>('/api/notifications/read-all'),
  markAsRead: (id: string) => api.patch<{ notification: AppNotification }>(`/api/notifications/${id}/read`),
};

/* ---------- Push Tokens ---------- */
export const notifyApi = {
  registerPushToken: (token: string, provider: string = 'expo', platform: string = 'android') =>
    api.post<{ success: boolean }>('/api/push-tokens', { token, provider, platform }),
  unregisterPushTokens: () =>
    api.delete('/api/push-tokens'),
};

/* ---------- Progression ---------- */
export const progressionApi = {
  getMyProgression: () =>
    api.get<ProgressionResponse>('/api/progression/me'),
  getLeaderboard: (metric: string, period?: string, limit?: number) =>
    api.get<{ success: boolean; data: LeaderboardEntry[] }>(`/api/progression/leaderboard/${metric}`, { params: { period, limit } }),
  getHallOfFame: (category: string, period?: string) =>
    api.get<{ success: boolean; data: HallOfFameEntry[] }>(`/api/progression/hall-of-fame/${category}`, { params: { period } }),
  selectTitle: (titleId: string) =>
    api.post<{ success: boolean; titleId: string }>('/api/progression/titles/select', { titleId }),
  selectBanner: (bannerId: string) =>
    api.post<{ success: boolean; bannerId: string }>('/api/progression/banners/select', { bannerId }),
  selectFrame: (frameId: string) =>
    api.post<{ success: boolean; frameId: string }>('/api/progression/frames/select', { frameId }),
  initialize: () =>
    api.post<InitializeProgressionResponse>('/api/progression/initialize'),
};

export type { Match };
export { api };

