/**
 * Shared API types — mirrors backend Prisma models / API responses.
 */

export type Role = 'USER' | 'ADMIN';
export type MatchStatus =
  | 'OPEN'
  | 'WAITING_FOR_PLAYER'
  | 'WAITING_FOR_ROOM'
  | 'ROOM_SENT'
  | 'READY'
  | 'START_PENDING'
  | 'PLAYING'
  | 'IN_PROGRESS'
  | 'RESULT_PENDING'
  | 'RESULT_SUBMISSION'
  | 'UNDER_REVIEW'
  | 'RESULT_VERIFIED'
  | 'DISPUTED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'REFUNDED'
  | 'INVITATION_PENDING'
  | 'INVITATION_ACCEPTED';
export type GameMode = '1v1' | '2v2' | '3v3' | 'Tournament' | 'Custom';
export type Platform = 'PS5' | 'PS4' | 'PC' | 'Mobile' | 'Crossplay';
export type MatchResult = 'WIN' | 'LOSS' | 'DRAW';
export type TransactionType = 'DEPOSIT' | 'WITHDRAWAL' | 'ENTRY_FEE' | 'PRIZE' | 'REFUND' | 'ADJUSTMENT' | 'BONUS' | 'WALLET_FREEZE';
export type TransactionStatus = 'PENDING' | 'COMPLETED' | 'FAILED';
export type NotificationType = 'WELCOME' | 'MATCH_JOIN' | 'MATCH_START' | 'MATCH_RESULT' | 'MATCH_CANCELLED' | 'DEPOSIT' | 'ROOM_CODE' | 'MATCH_EXPIRED' | 'MATCH_WIN' | 'MATCH_LOSS' | 'MATCH_DISPUTED' | 'ADMIN_DECISION' | 'WALLET_CREDIT' | 'NEW_MATCH' | 'MATCH_INVITE' | 'MATCH_INVITE_DECLINED' | 'MPESA_FAILED' | 'WITHDRAWAL' | 'TOURNAMENT' | 'MATCH_TIME_UP' | 'RESULT_SUBMISSION_CLOSED' | 'EVIDENCE_DEADLINE_WARNING';
export type ReceiptStatus = 'sent' | 'delivered' | 'read' | 'copied';
export type DisputeStatus = 'OPEN' | 'DISPUTED' | 'RESOLVED' | 'ESCALATED' | 'CLOSED';
export type EvidenceType = 'IMAGE' | 'VIDEO';

export interface User {
  id: string;
  username: string;
  email: string;
  phone?: string | null;
  avatarUrl?: string | null;
  avatarId?: string | null;
  balance: number;
  heldBalance: number;
  rating: number;
  wins: number;
  losses: number;
  draws: number;
  role: Role;
  createdAt: string;
  isOnline?: boolean;
  notificationsEnabled?: boolean;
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
  winner?: User | null;
  /** The opponent (Player B) who joined Player A's 1v1 match. */
  opponent?: User | null;
  /** The second player who joined (1v1 room-code flow). */
  opponentId?: string | null;
  /** eFootball match room code (only exposed to participants). */
  roomCode?: string | null;
  roomCodeSentAt?: string | null;
  /** Whether the creator/opponent pressed "I'm Ready". */
  creatorReady?: boolean;
  opponentReady?: boolean;
  /** Whether the creator/opponent confirmed START MATCH. */
  creatorStartConfirmed?: boolean;
  opponentStartConfirmed?: boolean;
  /** Server-authoritative match start timestamp. */
  matchStartTime?: string | null;
  countdownStartedAt?: string | null;
  expiresAt?: string | null;
  resultSubmissionStartedAt?: string | null;
  resultSubmissionEndsAt?: string | null;
  winnerId?: string | null;
  scheduledAt?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  createdAt: string;
  publicMatchCode?: string | null;
  invitationStatus?: string | null;
  invitationExpiresAt?: string | null;
  players: MatchPlayer[];
  playerCount: number;
  joined?: boolean;
  evidence?: MatchEvidence[];
}

export interface MatchReceipt {
  id: string;
  matchId: string;
  userId: string;
  status: ReceiptStatus;
  deliveredAt?: string | null;
  readAt?: string | null;
  copiedAt?: string | null;
  createdAt: string;
}

export interface MatchResultSubmission {
  id: string;
  matchId: string;
  userId: string;
  result: MatchResult;
  submittedAt: string;
  user?: User;
}

export interface MatchSettlement {
  id: string;
  matchId: string;
  winnerId: string;
  loserId: string;
  amount: number;
  transferredAt: string;
}

export interface MatchEvidence {
  id: string;
  matchId: string;
  userId: string;
  type: EvidenceType;
  url: string;
  mimeType?: string | null;
  createdAt: string;
  user?: User;
}

export interface Dispute {
  id: string;
  matchId: string;
  reporterId: string;
  playerOneId: string;
  playerTwoId: string;
  reason: string;
  evidence?: string | null;
  status: DisputeStatus;
  winnerId?: string | null;
  createdAt: string;
  resolvedAt?: string | null;
  match?: Match;
  reporter?: User;
  playerOne?: User;
  playerTwo?: User;
  winner?: User;
}

export interface WalletTransaction {
  id: string;
  type: TransactionType;
  amount: number;
  status: TransactionStatus;
  description: string;
  mpesaReceipt?: string | null;
  balanceBefore?: number | null;
  balanceAfter?: number | null;
  reference?: string | null;
  createdAt: string;
}

export interface MatchTimelineEntry {
  id: string;
  matchId: string;
  actorId?: string | null;
  action: string;
  meta?: string | null;
  createdAt: string;
  actor?: { id: string; username: string } | null;
}

export interface AdminDecisionEvent {
  matchId: string;
  action: string;
  winnerId?: string | null;
  disputeId?: string | null;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  status: TransactionStatus;
  description: string;
  mpesaReceipt?: string | null;
  balanceBefore?: number | null;
  balanceAfter?: number | null;
  reference?: string | null;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  type: string;
  title: string;
  body: string;
  read: boolean;
  data?: Record<string, any>;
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

export interface AuthResponse {
  token: string;
  user: User;
}

export interface MatchesResponse {
  matches: Match[];
}

export interface MatchResponse {
  match: Match;
  /** Whether the match has started (both players confirmed). */
  matchStarted?: boolean;
  /** Whether waiting for opponent to confirm start. */
  waitingForOpponent?: boolean;
  /** Status message. */
  message?: string;
  /** Server-authoritative match start timestamp. */
  matchStartTime?: string;
  /** Match expiration timestamp. */
  expiresAt?: string;
}

export interface WalletResponse {
  balance: number;
  heldBalance: number;
  transactions: WalletTransaction[];
  withdrawals: WithdrawalRecord[];
}

export interface LeaderboardResponse {
  success: boolean;
  data: LeaderboardEntry[];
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

export interface SubmitResultResponse {
  match: Match;
  submission: MatchResultSubmission;
  verified?: boolean;
  pending?: boolean;
  disputed?: boolean;
}

export interface UploadEvidenceResponse {
  evidence: {
    id: string;
    type: EvidenceType;
    url: string;
    createdAt: string;
  };
}

export interface DisputeResponse {
  dispute: Dispute;
}

export interface DisputesResponse {
  disputes: Dispute[];
  total: number;
  page: number;
  pageSize: number;
  pages: number;
}

export interface AdminDecisionResponse {
  id: string;
  message: string;
}

export interface ProgressionStats {
  matchesPlayed: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
  currentWinStreak: number;
  longestWinStreak: number;
  tournamentWins: number;
  totalEarnings: number;
  totalPrizeMoney: number;
  highestPrizeWon: number;
  currentRank: number;
  globalRank: number;
  reputationRating: number;
  level: number;
  xp: number;
  xpToNext: number;
}

export interface PlayerLevel {
  level: number;
  xp: number;
  xpToNext: number;
}

export interface PlayerTitle {
  id: string;
  titleId: string;
  name: string;
  description: string;
  icon: string;
  category: string;
  isActive: boolean;
  unlockedAt: string;
}

export interface ActiveTitle {
  id: string;
  name: string;
  description: string;
  icon: string;
}

export interface PlayerBadge {
  id: string;
  badgeId: string;
  name: string;
  description: string;
  icon: string;
  rarity: string;
  category: string;
  earnedAt: string;
}

export interface TournamentTrophy {
  id: string;
  tournamentId: string;
  tournamentName: string;
  placement: number;
  prize: number;
  participants: number;
  logoUrl?: string | null;
  wonAt: string;
}

export interface ProfileBanner {
  id: string;
  bannerId: string;
  name: string;
  type: string;
  description: string;
  icon?: string | null;
  isActive: boolean;
  unlockedAt: string;
}

export interface ActiveBanner {
  id: string;
  name: string;
  type: string;
  description: string;
  icon?: string | null;
}

export interface AvatarFrame {
  id: string;
  frameId: string;
  name: string;
  type: string;
  description: string;
  icon?: string | null;
  isActive: boolean;
  unlockedAt: string;
}

export interface ActiveFrame {
  id: string;
  name: string;
  type: string;
  description: string;
  icon?: string | null;
}

export interface XpHistoryItem {
  id: string;
  type: string;
  amount: number;
  source?: string | null;
  reason?: string | null;
  createdAt: string;
}

export interface ProgressionResponse {
  success: boolean;
  data: {
    stats: ProgressionStats;
    level: PlayerLevel;
    titles: PlayerTitle[];
    activeTitle: ActiveTitle | null;
    badges: PlayerBadge[];
    trophies: TournamentTrophy[];
    banners: ProfileBanner[];
    activeBanner: ActiveBanner | null;
    frames: AvatarFrame[];
    activeFrame: ActiveFrame | null;
    xpHistory: XpHistoryItem[];
  };
}

export interface LeaderboardEntry {
  rank: number;
  id: string;
  username: string;
  avatarUrl?: string | null;
  avatarId?: string | null;
  level: number;
  xp: number;
  title?: { name: string; icon: string } | null;
  badge?: { name: string; icon: string } | null;
  trophy?: { tournamentName: string } | null;
  value: number;
}

export interface HallOfFameEntry {
  rank: number;
  category: string;
  period: string;
  year?: number | null;
  value: number;
  user: {
    id: string;
    username: string;
    avatarUrl?: string | null;
    avatarId?: string | null;
    level: number;
    title?: { name: string; icon: string } | null;
    badge?: { name: string; icon: string } | null;
    trophy?: { tournamentName: string } | null;
  };
}

export interface SelectTitleRequest {
  titleId: string;
}

export interface SelectBannerRequest {
  bannerId: string;
}

export interface SelectFrameRequest {
  frameId: string;
}

export interface InitializeProgressionResponse {
  success: boolean;
  message: string;
}

export interface WithdrawalRequestPayload {
  phone: string;
  amount: number;
}

export interface WithdrawalRequestResponse {
  amount: number;
  fee: number;
  netAmount: number;
}

export interface WithdrawalRecord {
  id: string;
  userId: string;
  phone: string;
  amount: number;
  fee: number;
  netAmount: number;
  status: string;
  reference: string | null;
  transactionReference: string | null;
  adminNotes: string | null;
  rejectionReason: string | null;
  approvedAt: string | null;
  processedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WithdrawalsResponse {
  items: WithdrawalRecord[];
  total: number;
  page: number;
  pageSize: number;
  pages: number;
}

export interface SettingsResponse {
  withdrawalLimitMin: number;
  withdrawalLimitMax: number;
  withdrawalFeePercent: number;
  withdrawalFeeFixed: number;
  dailyWithdrawalLimit: number;
  withdrawalsEnabled: boolean;
}

export interface MatchInvitation {
  id: string;
  matchId: string;
  inviterId: string;
  inviteeId: string | null;
  inviteePhone: string | null;
  status: string;
  channel: string;
  message: string | null;
  acceptedAt: string | null;
  declinedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  match?: {
    id: string;
    title: string;
    gameMode: string;
    platform: string;
    entryFee: number;
    prizePool: number;
    status: string;
    creator: {
      id: string;
      username: string;
      avatarUrl: string | null;
      avatarId?: string | null;
      rating: number;
    };
  };
  inviter?: {
    id: string;
    username: string;
    avatarUrl: string | null;
    avatarId?: string | null;
  };
  invitee?: {
    id: string;
    username: string;
    avatarUrl: string | null;
    avatarId?: string | null;
  } | null;
}

export interface InvitationsResponse {
  invitations: MatchInvitation[];
}

export interface InviteOpponentPayload {
  username?: string;
  phone?: string;
  message?: string;
}

export interface InviteOpponentResponse {
  invitation: MatchInvitation;
}

export interface WhatsAppShareResponse {
  whatsappUrl: string;
  message: string;
  phone: string;
}


