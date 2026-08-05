/**
 * Shared API types — mirrors backend Prisma models / API responses.
 */

export type Role = 'USER' | 'ADMIN';
export type MatchStatus = 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
export type GameMode = '1v1' | '2v2' | '3v3' | 'Tournament' | 'Custom';
export type Platform = 'PS5' | 'PS4' | 'PC' | 'Mobile' | 'Crossplay';
export type MatchResult = 'WIN' | 'LOSS' | 'DRAW';
export type TransactionType = 'DEPOSIT' | 'WITHDRAWAL' | 'ENTRY_FEE' | 'PRIZE' | 'REFUND';
export type TransactionStatus = 'PENDING' | 'COMPLETED' | 'FAILED';
export type NotificationType = 'WELCOME' | 'MATCH_JOIN' | 'MATCH_START' | 'MATCH_RESULT' | 'MATCH_CANCELLED' | 'DEPOSIT';

export interface User {
  id: string;
  username: string;
  email: string;
  phone?: string | null;
  avatarUrl?: string | null;
  balance: number;
  rating: number;
  wins: number;
  losses: number;
  draws: number;
  role: Role;
  createdAt: string;
}

export interface MatchPlayer {
  id: string;
  score?: number | null;
  result?: MatchResult | null;
  joinedAt: string;
  user: User | null;
}

export interface Match {
  id: string;
  title: string;
  gameMode: GameMode;
  platform: Platform;
  entryFee: number;
  prizePool: number;
  maxPlayers: number;
  status: MatchStatus;
  creator: User | null;
  winnerId?: string | null;
  scheduledAt?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  createdAt: string;
  players: MatchPlayer[];
  playerCount: number;
  joined?: boolean;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  status: TransactionStatus;
  description: string;
  mpesaReceipt?: string | null;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  type: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}

export interface MatchHistoryItem {
  matchId: string;
  title: string;
  gameMode: GameMode;
  platform: Platform;
  entryFee: number;
  prizePool: number;
  result?: MatchResult | null;
  score?: number | null;
  joinedAt: string;
  status: MatchStatus;
}

export interface LeaderboardEntry extends User {}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface MatchesResponse {
  matches: Match[];
}

export interface MatchResponse {
  match: Match;
}

export interface WalletResponse {
  balance: number;
  transactions: Transaction[];
}

export interface LeaderboardResponse {
  users: User[];
}

export interface UserProfileResponse {
  user: User;
  matchHistory: MatchHistoryItem[];
}

export interface NotificationsResponse {
  notifications: AppNotification[];
}

export interface StkPushResponse {
  success: boolean;
  message: string;
  checkoutRequestId: string;
}

