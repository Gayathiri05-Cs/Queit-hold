export type UserRole = 'PAYER' | 'TRUSTED_PERSON' | 'BANK_ADMIN';

export type TransactionStatus =
  | 'COMPLETED'
  | 'ON_HOLD'
  | 'REVIEW_REQUIRED'
  | 'APPROVED'
  | 'REJECTED'
  | 'EXPIRED'
  | 'CANCELLED';

export type RiskClassification = 'LOW' | 'MEDIUM' | 'HIGH';

export type DemoSpeedMode = 'REALTIME_60M' | 'DEMO_60S';

export type CallType = 'NONE' | 'CELLULAR' | 'VOIP_SIMULATED';

export type TypingMode = 'NORMAL' | 'DICTATED';

export type RecipientCategory =
  | 'Family'
  | 'Healthcare'
  | 'Utilities'
  | 'Merchant'
  | 'Investment'
  | 'Government / Legal'
  | 'Individual';

export interface BehaviouralSignals {
  callActive: boolean;
  callType: CallType;
  callStateAvailable: boolean;
  screenSharing: boolean;
  screenSharingSource: 'BROWSER_API' | 'SIMULATED_SWITCH';
  newPayee: boolean;
  amount: number;
  usualAverageAmount: number;
  amountRatio: number;
  typingBurstCount: number;
  typingPauseDurationMs: number;
  maxPauseMs: number;
  typingCorrections: number;
  pastedDetected: boolean;
  keystrokeTimings: number[];
  typingMode: TypingMode;
  rapidInitiation: boolean;
  repeatedAttempts: boolean;
  unusualRecipientBehaviour: boolean;
}

export interface RiskFactorBreakdown {
  id: string;
  label: string;
  weight: number;
  points: number;
  active: boolean;
  description: string;
  source: 'REAL_APP_INPUT' | 'SIMULATED_DEVICE_SIGNAL';
}

export interface RiskAssessment {
  score: number;
  classification: RiskClassification;
  reasons: string[];
  factors: RiskFactorBreakdown[];
  recommendedAction: 'PROCESS_SWITCH' | 'SECURITY_REVIEW' | 'QUIET_HOLD';
  engineVersion: string;
  modelType: 'WEIGHTED_TRANSPARENT';
  shadowMlProbability?: number;
}

export interface AuditEvent {
  id: string;
  transactionId: string;
  timestamp: string;
  actorRole: UserRole | 'SYSTEM';
  actorName: string;
  eventType:
    | 'PAYMENT_INITIATED'
    | 'RISK_ASSESSED'
    | 'HOLD_CREATED'
    | 'TRUSTED_PERSON_NOTIFIED'
    | 'SECURITY_REVIEW_REQUIRED'
    | 'SECURITY_REVIEW_CONFIRMED'
    | 'HOLD_APPROVED'
    | 'HOLD_REJECTED'
    | 'HOLD_EXPIRED'
    | 'PAYMENT_CANCELLED'
    | 'SWITCH_SETTLED'
    | 'BANK_REVIEW_UPDATED';
  message: string;
  metadata?: Record<string, string | number | boolean>;
}

export interface Transaction {
  id: string;
  idempotencyKey?: string;
  payerId: string;
  payerName: string;
  payerAccountMasked: string;
  recipientId?: string;
  recipientName: string;
  recipientAccount: string;
  recipientAccountMasked: string;
  recipientIfsc: string;
  recipientCategory: RecipientCategory;
  isNewRecipient: boolean;
  amount: number;
  description: string;
  status: TransactionStatus;
  payerFacingStatus: string;
  payerFacingMessage: string;
  riskAssessment: RiskAssessment;
  signals: BehaviouralSignals;
  holdCreatedAt?: string;
  holdExpiresAt?: string;
  holdDurationSeconds?: number;
  demoSpeedMode: DemoSpeedMode;
  trustedPersonId: string;
  trustedPersonName: string;
  decisionBy?: string;
  decisionAt?: string;
  decisionNote?: string;
  bankReviewStatus: 'UNREVIEWED' | 'MONITORING' | 'CLEARED' | 'ESCALATED';
  bankReviewNote?: string;
  createdAt: string;
  updatedAt: string;
  auditEvents: AuditEvent[];
}

export interface SavedRecipient {
  id: string;
  payerId: string;
  name: string;
  bankName: string;
  accountNumber: string;
  accountMasked: string;
  ifsc: string;
  category: RecipientCategory;
  lastPaidAt?: string;
  totalPaidCount: number;
}

export interface PendingTrustedContactChange {
  action: 'ADD' | 'EDIT' | 'REMOVE';
  name: string;
  relationship: string;
  phoneMasked: string;
  requestedAt: string;
  effectiveAt: string;
}

export interface TrustedContact {
  id: string;
  payerId: string;
  name: string;
  relationship: string;
  phoneMasked: string;
  verified: boolean;
  connected: boolean;
  status: 'ACTIVE' | 'PENDING_COOLDOWN';
  holdTimeoutMinutes: number;
  cooldownHours: number;
  cooldownDemoAccelerated: boolean;
  pendingChange: PendingTrustedContactChange | null;
  updatedAt: string;
}

export interface AppNotification {
  id: string;
  targetRoles: UserRole[];
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'success' | 'danger';
  transactionId?: string;
  readByRoles: UserRole[];
  createdAt: string;
}

export interface UserProfile {
  id: string;
  name: string;
  role: UserRole;
  email: string;
  accountNumberMasked: string;
  availableBalance: number;
  reservedBalance: number;
  averageTransactionAmount: number;
  protectionEnabled: boolean;
  lastSecurityCheck: string;
  assignedPayerId?: string;
  assignedPayerName?: string;
  trustedPersonId?: string;
  trustedPersonName?: string;
  avatarUrl?: string;
}

export interface SystemSettings {
  demoSpeedMode: DemoSpeedMode;
  cooldownDemoAccelerated: boolean;
  pushNotificationsConfigured: boolean;
  persistenceMode: 'LOCAL_PERSISTENT_FALLBACK' | 'CLOUD_FIRESTORE';
  mlShadowModeEnabled: boolean;
}

export interface AuthSession {
  token: string;
  user: UserProfile;
  expiresAt: string;
}

export interface DashboardSnapshot {
  currentUser: UserProfile;
  payerProfile: UserProfile;
  trustedContact: TrustedContact | null;
  savedRecipients: SavedRecipient[];
  transactions: Transaction[];
  notifications: AppNotification[];
  settings: SystemSettings;
  kpis: {
    totalTransactions: number;
    protectedTransactions: number;
    highRiskTransactions: number;
    activeHolds: number;
    approvedTransactions: number;
    rejectedTransactions: number;
    expiredHolds: number;
    totalAmountProtected: number;
    averageApprovalSeconds: number;
  };
}
