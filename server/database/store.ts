import fs from 'fs';
import path from 'path';
import type {
  AppNotification,
  DemoSpeedMode,
  SavedRecipient,
  SystemSettings,
  Transaction,
  TrustedContact,
  UserProfile,
} from '../../src/types/quiethold';

export interface QuietHoldDatabaseState {
  users: Record<string, UserProfile>;
  trustedContacts: Record<string, TrustedContact>;
  savedRecipients: SavedRecipient[];
  transactions: Transaction[];
  notifications: AppNotification[];
  settings: SystemSettings;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'quiethold-db.json');

function hoursAgoIso(hours: number): string {
  return new Date(Date.now() - hours * 3600 * 1000).toISOString();
}

function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 86400 * 1000).toISOString();
}

export function createSeedState(): QuietHoldDatabaseState {
  const now = new Date().toISOString();

  const users: Record<string, UserProfile> = {
    'user-lakshmi': {
      id: 'user-lakshmi',
      name: 'Lakshmi',
      role: 'PAYER',
      email: 'lakshmi.demo@quiethold.local',
      accountNumberMasked: 'XXXX XXXX 1190',
      availableBalance: 850000,
      reservedBalance: 0,
      averageTransactionAmount: 40000,
      protectionEnabled: true,
      lastSecurityCheck: hoursAgoIso(1),
      trustedPersonId: 'user-priya',
      trustedPersonName: 'Priya',
      avatarUrl: '/src/assets/images/avatar_lakshmi_1797307240518.jpg',
    },
    'user-priya': {
      id: 'user-priya',
      name: 'Priya',
      role: 'TRUSTED_PERSON',
      email: 'priya.demo@quiethold.local',
      accountNumberMasked: 'TRUSTED GUARDIAN',
      availableBalance: 0,
      reservedBalance: 0,
      averageTransactionAmount: 0,
      protectionEnabled: true,
      lastSecurityCheck: hoursAgoIso(1),
      assignedPayerId: 'user-lakshmi',
      assignedPayerName: 'Lakshmi',
      avatarUrl: '/src/assets/images/avatar_priya_1797307244178.jpg',
    },
    'user-admin': {
      id: 'user-admin',
      name: 'Administrator',
      role: 'BANK_ADMIN',
      email: 'fraud.ops@quiethold.local',
      accountNumberMasked: 'RISK OPS DESK',
      availableBalance: 0,
      reservedBalance: 0,
      averageTransactionAmount: 0,
      protectionEnabled: true,
      lastSecurityCheck: now,
    },
  };

  const trustedContacts: Record<string, TrustedContact> = {
    'tc-priya': {
      id: 'tc-priya',
      payerId: 'user-lakshmi',
      name: 'Priya',
      relationship: 'Daughter',
      phoneMasked: '+91 ••••• •4821',
      verified: true,
      connected: true,
      status: 'ACTIVE',
      holdTimeoutMinutes: 60,
      cooldownHours: 24,
      cooldownDemoAccelerated: false,
      pendingChange: null,
      updatedAt: daysAgoIso(14),
    },
  };

  const savedRecipients: SavedRecipient[] = [
    {
      id: 'rec-ananya',
      payerId: 'user-lakshmi',
      name: 'Ananya Sharma',
      bankName: 'HDFC Bank',
      accountNumber: '50100239481209',
      accountMasked: 'XXXX 1209',
      ifsc: 'HDFC0000240',
      category: 'Family',
      lastPaidAt: daysAgoIso(5),
      totalPaidCount: 8,
    },
    {
      id: 'rec-apollo',
      payerId: 'user-lakshmi',
      name: 'Apollo Pharmacy Care',
      bankName: 'ICICI Bank',
      accountNumber: '004905012834',
      accountMasked: 'XXXX 2834',
      ifsc: 'ICIC0000049',
      category: 'Healthcare',
      lastPaidAt: daysAgoIso(11),
      totalPaidCount: 5,
    },
    {
      id: 'rec-bescom',
      payerId: 'user-lakshmi',
      name: 'BESCOM Utility Board',
      bankName: 'State Bank of India',
      accountNumber: '30918273645',
      accountMasked: 'XXXX 3645',
      ifsc: 'SBIN0000813',
      category: 'Utilities',
      lastPaidAt: daysAgoIso(18),
      totalPaidCount: 12,
    },
    {
      id: 'rec-raghavan',
      payerId: 'user-lakshmi',
      name: 'Dr. Raghavan Clinic',
      bankName: 'Axis Bank',
      accountNumber: '918020034918271',
      accountMasked: 'XXXX 8271',
      ifsc: 'UTIB0000112',
      category: 'Healthcare',
      lastPaidAt: daysAgoIso(24),
      totalPaidCount: 3,
    },
  ];

  const transactions: Transaction[] = [
    {
      id: 'QH-2026-8410',
      payerId: 'user-lakshmi',
      payerName: 'Lakshmi',
      payerAccountMasked: 'XXXX XXXX 1190',
      recipientId: 'rec-ananya',
      recipientName: 'Ananya Sharma',
      recipientAccount: '50100239481209',
      recipientAccountMasked: 'XXXX 1209',
      recipientIfsc: 'HDFC0000240',
      recipientCategory: 'Family',
      isNewRecipient: false,
      amount: 15000,
      description: 'Monthly family support transfer',
      status: 'COMPLETED',
      payerFacingStatus: 'Completed',
      payerFacingMessage: 'Payment settled via simulated bank switch.',
      riskAssessment: {
        score: 8,
        classification: 'LOW',
        reasons: ['No coercion indicators detected. Existing family recipient and normal cadence.'],
        factors: [
          { id: 'call_active', label: 'Active Call During Payment', weight: 15, points: 0, active: false, description: 'No active call reported.', source: 'SIMULATED_DEVICE_SIGNAL' },
          { id: 'screen_sharing', label: 'Screen Sharing / Remote Cast', weight: 25, points: 0, active: false, description: 'No screen-sharing active.', source: 'SIMULATED_DEVICE_SIGNAL' },
          { id: 'new_payee', label: 'First-Time / New Recipient', weight: 15, points: 0, active: false, description: 'Existing verified recipient.', source: 'REAL_APP_INPUT' },
          { id: 'unusual_amount', label: 'Unusual Transaction Amount', weight: 20, points: 0, active: false, description: '0.38x usual average.', source: 'REAL_APP_INPUT' },
          { id: 'segmented_typing', label: 'Dictated / Segmented Account Typing', weight: 20, points: 0, active: false, description: 'Continuous typing cadence.', source: 'REAL_APP_INPUT' },
          { id: 'typing_corrections', label: 'Typing Corrections or Paste Pattern', weight: 5, points: 0, active: false, description: '0 corrections.', source: 'REAL_APP_INPUT' },
        ],
        recommendedAction: 'PROCESS_SWITCH',
        engineVersion: '1.0.0-weighted-demo',
        modelType: 'WEIGHTED_TRANSPARENT',
        shadowMlProbability: 4.2,
      },
      signals: {
        callActive: false,
        callType: 'NONE',
        callStateAvailable: false,
        screenSharing: false,
        screenSharingSource: 'SIMULATED_SWITCH',
        newPayee: false,
        amount: 15000,
        usualAverageAmount: 40000,
        amountRatio: 0.38,
        typingBurstCount: 1,
        typingPauseDurationMs: 180,
        maxPauseMs: 210,
        typingCorrections: 0,
        pastedDetected: false,
        keystrokeTimings: [145, 160, 152, 138, 170, 155],
        typingMode: 'NORMAL',
        rapidInitiation: false,
        repeatedAttempts: false,
        unusualRecipientBehaviour: false,
      },
      demoSpeedMode: 'DEMO_60S',
      trustedPersonId: 'user-priya',
      trustedPersonName: 'Priya',
      bankReviewStatus: 'CLEARED',
      createdAt: daysAgoIso(3),
      updatedAt: daysAgoIso(3),
      auditEvents: [
        {
          id: 'evt-seed-1a',
          transactionId: 'QH-2026-8410',
          timestamp: daysAgoIso(3),
          actorRole: 'PAYER',
          actorName: 'Lakshmi',
          eventType: 'PAYMENT_INITIATED',
          message: 'Payment of ₹15,000 initiated to Ananya Sharma.',
        },
        {
          id: 'evt-seed-1b',
          transactionId: 'QH-2026-8410',
          timestamp: daysAgoIso(3),
          actorRole: 'SYSTEM',
          actorName: 'Risk Engine',
          eventType: 'RISK_ASSESSED',
          message: 'Risk score 8/100 (LOW). Cleared for simulated switch.',
        },
        {
          id: 'evt-seed-1c',
          transactionId: 'QH-2026-8410',
          timestamp: daysAgoIso(3),
          actorRole: 'SYSTEM',
          actorName: 'Simulated Switch',
          eventType: 'SWITCH_SETTLED',
          message: 'Simulated bank transfer settled successfully.',
        },
      ],
    },
    {
      id: 'QH-2026-8392',
      payerId: 'user-lakshmi',
      payerName: 'Lakshmi',
      payerAccountMasked: 'XXXX XXXX 1190',
      recipientName: 'CBI Escrow Verification Account (Demo)',
      recipientAccount: '44901827361190',
      recipientAccountMasked: 'XXXX 1190',
      recipientIfsc: 'SBIN0004102',
      recipientCategory: 'Government / Legal',
      isNewRecipient: true,
      amount: 320000,
      description: 'Urgent clearance deposit',
      status: 'REJECTED',
      payerFacingStatus: 'Cancelled',
      payerFacingMessage: 'This transfer could not be completed and funds remain in your available balance.',
      riskAssessment: {
        score: 95,
        classification: 'HIGH',
        reasons: [
          'Call activity detected during payment (phone call simulation).',
          'Screen-sharing signal detected during payment entry.',
          'New recipient with no prior payment history.',
          'Account number entered in 4 bursts with pauses (max 2150ms), consistent with dictated entry.',
          "Transaction amount is 8x the payer's usual ₹40,000 average.",
        ],
        factors: [
          { id: 'call_active', label: 'Active Call During Payment', weight: 15, points: 15, active: true, description: 'Live cellular call simulation active.', source: 'SIMULATED_DEVICE_SIGNAL' },
          { id: 'screen_sharing', label: 'Screen Sharing / Remote Cast', weight: 25, points: 25, active: true, description: 'Screen-sharing signal active.', source: 'SIMULATED_DEVICE_SIGNAL' },
          { id: 'new_payee', label: 'First-Time / New Recipient', weight: 15, points: 15, active: true, description: 'First-time recipient.', source: 'REAL_APP_INPUT' },
          { id: 'unusual_amount', label: 'Unusual Transaction Amount', weight: 20, points: 20, active: true, description: '8x usual average.', source: 'REAL_APP_INPUT' },
          { id: 'segmented_typing', label: 'Dictated / Segmented Account Typing', weight: 20, points: 20, active: true, description: '4 typing bursts.', source: 'REAL_APP_INPUT' },
          { id: 'typing_corrections', label: 'Typing Corrections or Paste Pattern', weight: 5, points: 0, active: false, description: '1 correction.', source: 'REAL_APP_INPUT' },
        ],
        recommendedAction: 'QUIET_HOLD',
        engineVersion: '1.0.0-weighted-demo',
        modelType: 'WEIGHTED_TRANSPARENT',
        shadowMlProbability: 94.8,
      },
      signals: {
        callActive: true,
        callType: 'CELLULAR',
        callStateAvailable: true,
        screenSharing: true,
        screenSharingSource: 'SIMULATED_SWITCH',
        newPayee: true,
        amount: 320000,
        usualAverageAmount: 40000,
        amountRatio: 8,
        typingBurstCount: 4,
        typingPauseDurationMs: 6200,
        maxPauseMs: 2150,
        typingCorrections: 1,
        pastedDetected: false,
        keystrokeTimings: [190, 175, 1980, 180, 2150, 200, 1700, 185],
        typingMode: 'DICTATED',
        rapidInitiation: true,
        repeatedAttempts: false,
        unusualRecipientBehaviour: true,
      },
      holdCreatedAt: daysAgoIso(2),
      holdExpiresAt: daysAgoIso(2),
      holdDurationSeconds: 3600,
      demoSpeedMode: 'REALTIME_60M',
      trustedPersonId: 'user-priya',
      trustedPersonName: 'Priya',
      decisionBy: 'Priya',
      decisionAt: daysAgoIso(2),
      decisionNote: 'Called mother directly—stranger on WhatsApp claiming to be police. Rejected immediately.',
      bankReviewStatus: 'ESCALATED',
      bankReviewNote: 'Pattern consistent with digital-arrest coercion attempt (demo sample).',
      createdAt: daysAgoIso(2),
      updatedAt: daysAgoIso(2),
      auditEvents: [
        {
          id: 'evt-seed-2a',
          transactionId: 'QH-2026-8392',
          timestamp: daysAgoIso(2),
          actorRole: 'PAYER',
          actorName: 'Lakshmi',
          eventType: 'PAYMENT_INITIATED',
          message: 'Payment of ₹3,20,000 initiated to CBI Escrow Verification Account (Demo).',
        },
        {
          id: 'evt-seed-2b',
          transactionId: 'QH-2026-8392',
          timestamp: daysAgoIso(2),
          actorRole: 'SYSTEM',
          actorName: 'Risk Engine',
          eventType: 'RISK_ASSESSED',
          message: 'Risk score 95/100 (HIGH). QuietHold triggered.',
        },
        {
          id: 'evt-seed-2c',
          transactionId: 'QH-2026-8392',
          timestamp: daysAgoIso(2),
          actorRole: 'SYSTEM',
          actorName: 'QuietHold Engine',
          eventType: 'HOLD_CREATED',
          message: 'Funds reserved silently; neutral "Submitted" status shown to payer.',
        },
        {
          id: 'evt-seed-2d',
          transactionId: 'QH-2026-8392',
          timestamp: daysAgoIso(2),
          actorRole: 'TRUSTED_PERSON',
          actorName: 'Priya',
          eventType: 'HOLD_REJECTED',
          message: 'Rejected by Priya after independent phone check. ₹3,20,000 returned to available balance.',
        },
      ],
    },
    {
      id: 'QH-2026-8355',
      payerId: 'user-lakshmi',
      payerName: 'Lakshmi',
      payerAccountMasked: 'XXXX XXXX 1190',
      recipientName: 'Suresh Furniture & Home',
      recipientAccount: '882100492011',
      recipientAccountMasked: 'XXXX 2011',
      recipientIfsc: 'ICIC0001122',
      recipientCategory: 'Merchant',
      isNewRecipient: true,
      amount: 95000,
      description: 'Teak dining table final payment',
      status: 'APPROVED',
      payerFacingStatus: 'Completed',
      payerFacingMessage: 'Payment verified and settled via simulated bank switch.',
      riskAssessment: {
        score: 64,
        classification: 'HIGH',
        reasons: [
          'Call activity detected during payment (phone call simulation).',
          'New recipient with no prior payment history.',
          'Account number entered in 3 bursts with pauses (max 1400ms).',
          "Transaction amount is 2.38x the payer's usual ₹40,000 average.",
        ],
        factors: [
          { id: 'call_active', label: 'Active Call During Payment', weight: 15, points: 15, active: true, description: 'On phone with delivery store.', source: 'SIMULATED_DEVICE_SIGNAL' },
          { id: 'screen_sharing', label: 'Screen Sharing / Remote Cast', weight: 25, points: 0, active: false, description: 'No screen sharing.', source: 'SIMULATED_DEVICE_SIGNAL' },
          { id: 'new_payee', label: 'First-Time / New Recipient', weight: 15, points: 15, active: true, description: 'New merchant payee.', source: 'REAL_APP_INPUT' },
          { id: 'unusual_amount', label: 'Unusual Transaction Amount', weight: 20, points: 14, active: true, description: '2.38x usual average.', source: 'REAL_APP_INPUT' },
          { id: 'segmented_typing', label: 'Dictated / Segmented Account Typing', weight: 20, points: 20, active: true, description: 'Read aloud by shopkeeper.', source: 'REAL_APP_INPUT' },
          { id: 'typing_corrections', label: 'Typing Corrections or Paste Pattern', weight: 5, points: 0, active: false, description: '0 corrections.', source: 'REAL_APP_INPUT' },
        ],
        recommendedAction: 'QUIET_HOLD',
        engineVersion: '1.0.0-weighted-demo',
        modelType: 'WEIGHTED_TRANSPARENT',
        shadowMlProbability: 58.3,
      },
      signals: {
        callActive: true,
        callType: 'CELLULAR',
        callStateAvailable: true,
        screenSharing: false,
        screenSharingSource: 'SIMULATED_SWITCH',
        newPayee: true,
        amount: 95000,
        usualAverageAmount: 40000,
        amountRatio: 2.38,
        typingBurstCount: 3,
        typingPauseDurationMs: 2800,
        maxPauseMs: 1400,
        typingCorrections: 0,
        pastedDetected: false,
        keystrokeTimings: [160, 150, 1400, 165, 1300, 140],
        typingMode: 'DICTATED',
        rapidInitiation: false,
        repeatedAttempts: false,
        unusualRecipientBehaviour: false,
      },
      holdCreatedAt: daysAgoIso(4),
      holdExpiresAt: daysAgoIso(4),
      holdDurationSeconds: 3600,
      demoSpeedMode: 'REALTIME_60M',
      trustedPersonId: 'user-priya',
      trustedPersonName: 'Priya',
      decisionBy: 'Priya',
      decisionAt: daysAgoIso(4),
      decisionNote: 'Verified genuine furniture delivery at home.',
      bankReviewStatus: 'CLEARED',
      createdAt: daysAgoIso(4),
      updatedAt: daysAgoIso(4),
      auditEvents: [
        {
          id: 'evt-seed-3a',
          transactionId: 'QH-2026-8355',
          timestamp: daysAgoIso(4),
          actorRole: 'PAYER',
          actorName: 'Lakshmi',
          eventType: 'PAYMENT_INITIATED',
          message: 'Payment of ₹95,000 initiated to Suresh Furniture & Home.',
        },
        {
          id: 'evt-seed-3b',
          transactionId: 'QH-2026-8355',
          timestamp: daysAgoIso(4),
          actorRole: 'SYSTEM',
          actorName: 'QuietHold Engine',
          eventType: 'HOLD_CREATED',
          message: 'Score 64/100 (HIGH). Held silently awaiting Priya approval.',
        },
        {
          id: 'evt-seed-3c',
          transactionId: 'QH-2026-8355',
          timestamp: daysAgoIso(4),
          actorRole: 'TRUSTED_PERSON',
          actorName: 'Priya',
          eventType: 'HOLD_APPROVED',
          message: 'Approved by Priya after independent confirmation. Funds released.',
        },
      ],
    },
    {
      id: 'QH-2026-8318',
      payerId: 'user-lakshmi',
      payerName: 'Lakshmi',
      payerAccountMasked: 'XXXX XXXX 1190',
      recipientId: 'rec-bescom',
      recipientName: 'BESCOM Utility Board',
      recipientAccount: '30918273645',
      recipientAccountMasked: 'XXXX 3645',
      recipientIfsc: 'SBIN0000813',
      recipientCategory: 'Utilities',
      isNewRecipient: false,
      amount: 4250,
      description: 'Electricity bill settlement',
      status: 'COMPLETED',
      payerFacingStatus: 'Completed',
      payerFacingMessage: 'Payment settled via simulated bank switch.',
      riskAssessment: {
        score: 0,
        classification: 'LOW',
        reasons: ['No coercion indicators detected. Behavioural cadence and payee profile match normal baseline.'],
        factors: [
          { id: 'call_active', label: 'Active Call During Payment', weight: 15, points: 0, active: false, description: 'No call.', source: 'SIMULATED_DEVICE_SIGNAL' },
          { id: 'screen_sharing', label: 'Screen Sharing / Remote Cast', weight: 25, points: 0, active: false, description: 'No screen sharing.', source: 'SIMULATED_DEVICE_SIGNAL' },
          { id: 'new_payee', label: 'First-Time / New Recipient', weight: 15, points: 0, active: false, description: 'Existing payee.', source: 'REAL_APP_INPUT' },
          { id: 'unusual_amount', label: 'Unusual Transaction Amount', weight: 20, points: 0, active: false, description: '0.11x usual average.', source: 'REAL_APP_INPUT' },
          { id: 'segmented_typing', label: 'Dictated / Segmented Account Typing', weight: 20, points: 0, active: false, description: 'Saved account.', source: 'REAL_APP_INPUT' },
          { id: 'typing_corrections', label: 'Typing Corrections or Paste Pattern', weight: 5, points: 0, active: false, description: '0 corrections.', source: 'REAL_APP_INPUT' },
        ],
        recommendedAction: 'PROCESS_SWITCH',
        engineVersion: '1.0.0-weighted-demo',
        modelType: 'WEIGHTED_TRANSPARENT',
        shadowMlProbability: 3.1,
      },
      signals: {
        callActive: false,
        callType: 'NONE',
        callStateAvailable: false,
        screenSharing: false,
        screenSharingSource: 'SIMULATED_SWITCH',
        newPayee: false,
        amount: 4250,
        usualAverageAmount: 40000,
        amountRatio: 0.11,
        typingBurstCount: 1,
        typingPauseDurationMs: 120,
        maxPauseMs: 120,
        typingCorrections: 0,
        pastedDetected: false,
        keystrokeTimings: [130, 140, 125, 135],
        typingMode: 'NORMAL',
        rapidInitiation: false,
        repeatedAttempts: false,
        unusualRecipientBehaviour: false,
      },
      demoSpeedMode: 'DEMO_60S',
      trustedPersonId: 'user-priya',
      trustedPersonName: 'Priya',
      bankReviewStatus: 'CLEARED',
      createdAt: daysAgoIso(6),
      updatedAt: daysAgoIso(6),
      auditEvents: [
        {
          id: 'evt-seed-4a',
          transactionId: 'QH-2026-8318',
          timestamp: daysAgoIso(6),
          actorRole: 'PAYER',
          actorName: 'Lakshmi',
          eventType: 'PAYMENT_INITIATED',
          message: 'Payment of ₹4,250 initiated to BESCOM Utility Board.',
        },
        {
          id: 'evt-seed-4b',
          transactionId: 'QH-2026-8318',
          timestamp: daysAgoIso(6),
          actorRole: 'SYSTEM',
          actorName: 'Simulated Switch',
          eventType: 'SWITCH_SETTLED',
          message: 'Settled automatically (Risk Score 0/100).',
        },
      ],
    },
    {
      id: 'QH-2026-8280',
      payerId: 'user-lakshmi',
      payerName: 'Lakshmi',
      payerAccountMasked: 'XXXX XXXX 1190',
      recipientName: 'Alpha Wealth Advisory (Demo)',
      recipientAccount: '771029384756',
      recipientAccountMasked: 'XXXX 4756',
      recipientIfsc: 'UTIB0000490',
      recipientCategory: 'Investment',
      isNewRecipient: true,
      amount: 180000,
      description: 'Guaranteed return scheme transfer',
      status: 'EXPIRED',
      payerFacingStatus: 'Expired / Unblocked',
      payerFacingMessage: 'The verification window expired. Reserved funds have been returned to your available balance.',
      riskAssessment: {
        score: 79,
        classification: 'HIGH',
        reasons: [
          'New recipient with no prior payment history.',
          'Screen-sharing signal detected during payment entry.',
          'Account number entered in 3 bursts with pauses (max 1550ms).',
          "Transaction amount is 4.5x the payer's usual ₹40,000 average.",
        ],
        factors: [
          { id: 'call_active', label: 'Active Call During Payment', weight: 15, points: 0, active: false, description: 'No call reported.', source: 'SIMULATED_DEVICE_SIGNAL' },
          { id: 'screen_sharing', label: 'Screen Sharing / Remote Cast', weight: 25, points: 25, active: true, description: 'Remote desktop session active.', source: 'SIMULATED_DEVICE_SIGNAL' },
          { id: 'new_payee', label: 'First-Time / New Recipient', weight: 15, points: 15, active: true, description: 'Unverified investment payee.', source: 'REAL_APP_INPUT' },
          { id: 'unusual_amount', label: 'Unusual Transaction Amount', weight: 20, points: 14, active: true, description: '4.5x usual average.', source: 'REAL_APP_INPUT' },
          { id: 'segmented_typing', label: 'Dictated / Segmented Account Typing', weight: 20, points: 20, active: true, description: '3 bursts detected.', source: 'REAL_APP_INPUT' },
          { id: 'typing_corrections', label: 'Typing Corrections or Paste Pattern', weight: 5, points: 5, active: true, description: '3 keypad corrections.', source: 'REAL_APP_INPUT' },
        ],
        recommendedAction: 'QUIET_HOLD',
        engineVersion: '1.0.0-weighted-demo',
        modelType: 'WEIGHTED_TRANSPARENT',
        shadowMlProbability: 81.4,
      },
      signals: {
        callActive: false,
        callType: 'NONE',
        callStateAvailable: false,
        screenSharing: true,
        screenSharingSource: 'SIMULATED_SWITCH',
        newPayee: true,
        amount: 180000,
        usualAverageAmount: 40000,
        amountRatio: 4.5,
        typingBurstCount: 3,
        typingPauseDurationMs: 3100,
        maxPauseMs: 1550,
        typingCorrections: 3,
        pastedDetected: false,
        keystrokeTimings: [210, 195, 1550, 220, 1480, 190],
        typingMode: 'DICTATED',
        rapidInitiation: false,
        repeatedAttempts: false,
        unusualRecipientBehaviour: true,
      },
      holdCreatedAt: daysAgoIso(1),
      holdExpiresAt: daysAgoIso(1),
      holdDurationSeconds: 3600,
      demoSpeedMode: 'REALTIME_60M',
      trustedPersonId: 'user-priya',
      trustedPersonName: 'Priya',
      bankReviewStatus: 'MONITORING',
      bankReviewNote: 'Hold expired after 60 minutes without approval; funds returned safely.',
      createdAt: daysAgoIso(1),
      updatedAt: daysAgoIso(1),
      auditEvents: [
        {
          id: 'evt-seed-5a',
          transactionId: 'QH-2026-8280',
          timestamp: daysAgoIso(1),
          actorRole: 'PAYER',
          actorName: 'Lakshmi',
          eventType: 'PAYMENT_INITIATED',
          message: 'Payment of ₹1,80,000 initiated to Alpha Wealth Advisory (Demo).',
        },
        {
          id: 'evt-seed-5b',
          transactionId: 'QH-2026-8280',
          timestamp: daysAgoIso(1),
          actorRole: 'SYSTEM',
          actorName: 'QuietHold Engine',
          eventType: 'HOLD_CREATED',
          message: 'Score 79/100 (HIGH). Silent hold activated.',
        },
        {
          id: 'evt-seed-5c',
          transactionId: 'QH-2026-8280',
          timestamp: daysAgoIso(1),
          actorRole: 'SYSTEM',
          actorName: 'QuietHold Engine',
          eventType: 'HOLD_EXPIRED',
          message: '60-minute hold window expired without trusted-person decision. ₹1,80,000 unblocked.',
        },
      ],
    },
  ];

  const notifications: AppNotification[] = [
    {
      id: 'notif-seed-1',
      targetRoles: ['PAYER', 'TRUSTED_PERSON', 'BANK_ADMIN'],
      title: 'QuietHold Protection Active (Demo Mode)',
      message:
        'Demo data initialized with local persistent storage. Switch roles anytime from the top bar.',
      severity: 'info',
      readByRoles: [],
      createdAt: now,
    },
  ];

  const settings: SystemSettings = {
    demoSpeedMode: 'DEMO_60S' as DemoSpeedMode,
    cooldownDemoAccelerated: true,
    pushNotificationsConfigured: false,
    persistenceMode: 'LOCAL_PERSISTENT_FALLBACK',
    mlShadowModeEnabled: true,
  };

  return {
    users,
    trustedContacts,
    savedRecipients,
    transactions,
    notifications,
    settings,
  };
}

class LocalPersistentStore {
  private state: QuietHoldDatabaseState;
  private mutex: Promise<void> = Promise.resolve();

  constructor() {
    this.state = this.loadFromDisk();
  }

  private loadFromDisk(): QuietHoldDatabaseState {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(raw) as QuietHoldDatabaseState;
        if (parsed && parsed.users && Array.isArray(parsed.transactions)) {
          return parsed;
        }
      }
    } catch (err) {
      console.error('Failed to read local QuietHold store, seeding fresh state:', err);
    }
    const seed = createSeedState();
    this.persistToDisk(seed);
    return seed;
  }

  private persistToDisk(nextState: QuietHoldDatabaseState): void {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const tmpFile = `${DB_FILE}.tmp`;
      fs.writeFileSync(tmpFile, JSON.stringify(nextState, null, 2), 'utf-8');
      fs.renameSync(tmpFile, DB_FILE);
    } catch (err) {
      console.error('Failed to persist QuietHold store:', err);
    }
  }

  public getStateSnapshot(): QuietHoldDatabaseState {
    return structuredClone(this.state);
  }

  /**
   * Executes a state mutation sequentially under an in-process mutex lock
   * and writes atomically to disk to prevent race conditions and duplicate
   * approvals/releases.
   */
  public async withTransaction<T>(
    mutator: (draft: QuietHoldDatabaseState) => Promise<T> | T
  ): Promise<T> {
    let release!: () => void;
    const prev = this.mutex;
    this.mutex = new Promise<void>((resolve) => {
      release = resolve;
    });

    await prev;
    try {
      const draft = structuredClone(this.state);
      const result = await mutator(draft);
      this.state = draft;
      this.persistToDisk(this.state);
      return result;
    } finally {
      release();
    }
  }

  public async resetDemoData(): Promise<QuietHoldDatabaseState> {
    return this.withTransaction((draft) => {
      const fresh = createSeedState();
      draft.users = fresh.users;
      draft.trustedContacts = fresh.trustedContacts;
      draft.savedRecipients = fresh.savedRecipients;
      draft.transactions = fresh.transactions;
      draft.notifications = fresh.notifications;
      draft.settings = fresh.settings;
      return structuredClone(draft);
    });
  }
}

export const dbStore = new LocalPersistentStore();
