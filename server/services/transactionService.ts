import crypto from 'crypto';
import type {
  AppNotification,
  AuditEvent,
  BehaviouralSignals,
  DashboardSnapshot,
  DemoSpeedMode,
  RecipientCategory,
  SystemSettings,
  Transaction,
  TrustedContact,
  UserProfile,
} from '../../src/types/quiethold';
import { dbStore, type QuietHoldDatabaseState } from '../database/store';
import { baselineRiskEngine } from '../risk-engine/baselineRiskEngine';

export class ServiceError extends Error {
  public readonly statusCode: number;
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

function makeId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

function maskAccount(accountNumber: string): string {
  const clean = accountNumber.replace(/\s+/g, '');
  if (clean.length <= 4) return `XXXX ${clean}`;
  return `XXXX ${clean.slice(-4)}`;
}

function pushNotification(
  draft: QuietHoldDatabaseState,
  notif: Omit<AppNotification, 'id' | 'readByRoles' | 'createdAt'>
): void {
  draft.notifications.unshift({
    ...notif,
    id: makeId('NTF'),
    readByRoles: [],
    createdAt: new Date().toISOString(),
  });
  // Keep notifications bounded to latest 60 items
  if (draft.notifications.length > 60) {
    draft.notifications = draft.notifications.slice(0, 60);
  }
}

function appendAudit(
  tx: Transaction,
  event: Omit<AuditEvent, 'id' | 'transactionId' | 'timestamp'>
): void {
  tx.auditEvents.push({
    ...event,
    id: makeId('EVT'),
    transactionId: tx.id,
    timestamp: new Date().toISOString(),
  });
}

function processExpiriesInDraft(draft: QuietHoldDatabaseState): boolean {
  const nowMs = Date.now();
  let mutated = false;

  for (const tx of draft.transactions) {
    if (tx.status === 'ON_HOLD' && tx.holdExpiresAt) {
      const expMs = new Date(tx.holdExpiresAt).getTime();
      if (Number.isFinite(expMs) && nowMs >= expMs) {
        const payer = draft.users[tx.payerId];
        if (payer) {
          payer.reservedBalance = Math.max(0, payer.reservedBalance - tx.amount);
          payer.availableBalance += tx.amount;
        }
        tx.status = 'EXPIRED';
        tx.payerFacingStatus = 'Expired / Unblocked';
        tx.payerFacingMessage =
          'The verification window expired. Reserved funds have been returned to your available balance.';
        tx.updatedAt = new Date().toISOString();

        appendAudit(tx, {
          actorRole: 'SYSTEM',
          actorName: 'QuietHold Timer',
          eventType: 'HOLD_EXPIRED',
          message: `Hold window expired with no trusted-person response. ${formatInr(tx.amount)} released back to ${tx.payerName}'s available balance.`,
        });

        pushNotification(draft, {
          targetRoles: ['PAYER', 'TRUSTED_PERSON', 'BANK_ADMIN'],
          title: 'Payment Hold Expired',
          message: `${tx.id} (${formatInr(tx.amount)} to ${tx.recipientName}) expired without confirmation. Reserved demo funds have been unblocked.`,
          severity: 'warning',
          transactionId: tx.id,
        });

        mutated = true;
      }
    }
  }

  for (const tc of Object.values(draft.trustedContacts)) {
    if (tc.status === 'PENDING_COOLDOWN' && tc.pendingChange) {
      const effMs = new Date(tc.pendingChange.effectiveAt).getTime();
      if (Number.isFinite(effMs) && nowMs >= effMs) {
        const change = tc.pendingChange;
        if (change.action === 'REMOVE') {
          tc.connected = false;
          tc.verified = false;
          tc.name = 'No Trusted Person Assigned';
          tc.relationship = 'Unassigned';
          tc.phoneMasked = '—';
        } else {
          tc.name = change.name;
          tc.relationship = change.relationship;
          tc.phoneMasked = change.phoneMasked;
          tc.verified = true;
          tc.connected = true;
        }
        tc.status = 'ACTIVE';
        tc.pendingChange = null;
        tc.updatedAt = new Date().toISOString();

        const payer = draft.users[tc.payerId];
        const trustedUser = draft.users['user-priya'];
        if (payer && change.action !== 'REMOVE') {
          payer.trustedPersonName = tc.name;
        }
        if (trustedUser && change.action !== 'REMOVE') {
          trustedUser.name = tc.name;
        }

        pushNotification(draft, {
          targetRoles: ['PAYER', 'TRUSTED_PERSON', 'BANK_ADMIN'],
          title: 'Trusted Contact Change Active',
          message: `Security waiting period completed. Trusted contact is now ${tc.name} (${tc.relationship}).`,
          severity: 'success',
        });

        mutated = true;
      }
    }
  }

  return mutated;
}

export async function sweepExpiredState(): Promise<void> {
  const snapshot = dbStore.getStateSnapshot();
  const nowMs = Date.now();
  const hasDueHold = snapshot.transactions.some(
    (tx) => tx.status === 'ON_HOLD' && tx.holdExpiresAt && new Date(tx.holdExpiresAt).getTime() <= nowMs
  );
  const hasDueCooldown = Object.values(snapshot.trustedContacts).some(
    (tc) =>
      tc.status === 'PENDING_COOLDOWN' &&
      tc.pendingChange &&
      new Date(tc.pendingChange.effectiveAt).getTime() <= nowMs
  );

  if (!hasDueHold && !hasDueCooldown) {
    return;
  }

  await dbStore.withTransaction((draft) => {
    processExpiriesInDraft(draft);
  });
}

function sanitizeTransactionForRole(tx: Transaction, user: UserProfile): Transaction {
  if (user.role === 'PAYER' && tx.status === 'ON_HOLD') {
    // Coercion safety: payer view during an active hold remains neutral
    // and never leaks frightening fraud warnings to a scammer watching the screen.
    return {
      ...tx,
      riskAssessment: {
        ...tx.riskAssessment,
        reasons: ['Standard processing verification in progress.'],
      },
      auditEvents: tx.auditEvents.filter(
        (evt) => evt.eventType === 'PAYMENT_INITIATED'
      ),
    };
  }
  return tx;
}

export async function getDashboardSnapshot(user: UserProfile): Promise<DashboardSnapshot> {
  await sweepExpiredState();
  const state = dbStore.getStateSnapshot();
  const freshCurrentUser = state.users[user.id] || user;
  const payerId =
    freshCurrentUser.role === 'PAYER'
      ? freshCurrentUser.id
      : freshCurrentUser.assignedPayerId || 'user-lakshmi';
  const payerProfile = state.users[payerId];

  const scopedTransactions = state.transactions
    .filter((tx) => {
      if (freshCurrentUser.role === 'BANK_ADMIN') return true;
      if (freshCurrentUser.role === 'PAYER') return tx.payerId === freshCurrentUser.id;
      if (freshCurrentUser.role === 'TRUSTED_PERSON') {
        return (
          tx.payerId === freshCurrentUser.assignedPayerId &&
          tx.trustedPersonId === freshCurrentUser.id
        );
      }
      return false;
    })
    .map((tx) => sanitizeTransactionForRole(tx, freshCurrentUser));

  const trustedContact =
    Object.values(state.trustedContacts).find((tc) => tc.payerId === payerId) || null;

  const savedRecipients =
    freshCurrentUser.role === 'PAYER'
      ? state.savedRecipients.filter((r) => r.payerId === freshCurrentUser.id)
      : state.savedRecipients;

  const notifications = state.notifications.filter((n) =>
    n.targetRoles.includes(freshCurrentUser.role)
  );

  const allTxs =
    freshCurrentUser.role === 'BANK_ADMIN' ? state.transactions : scopedTransactions;

  const approvedWithDuration = allTxs.filter(
    (t) => t.status === 'APPROVED' && t.holdCreatedAt && t.decisionAt
  );
  const avgApprovalSeconds = approvedWithDuration.length
    ? Math.round(
        approvedWithDuration.reduce((acc, t) => {
          const diff =
            (new Date(t.decisionAt!).getTime() - new Date(t.holdCreatedAt!).getTime()) / 1000;
          return acc + Math.max(1, diff);
        }, 0) / approvedWithDuration.length
      )
    : 42;

  const totalAmountProtected = allTxs
    .filter((t) => ['ON_HOLD', 'REJECTED', 'EXPIRED'].includes(t.status))
    .reduce((sum, t) => sum + t.amount, 0);

  return {
    currentUser: freshCurrentUser,
    payerProfile,
    trustedContact,
    savedRecipients,
    transactions: scopedTransactions,
    notifications,
    settings: state.settings,
    kpis: {
      totalTransactions: allTxs.length,
      protectedTransactions: allTxs.filter((t) => t.riskAssessment.classification === 'HIGH').length,
      highRiskTransactions: allTxs.filter((t) => t.riskAssessment.classification === 'HIGH').length,
      activeHolds: allTxs.filter((t) => t.status === 'ON_HOLD').length,
      approvedTransactions: allTxs.filter((t) => t.status === 'APPROVED').length,
      rejectedTransactions: allTxs.filter((t) => t.status === 'REJECTED').length,
      expiredHolds: allTxs.filter((t) => t.status === 'EXPIRED').length,
      totalAmountProtected,
      averageApprovalSeconds: avgApprovalSeconds,
    },
  };
}

export interface InitiatePaymentInput {
  recipientId?: string;
  recipientName: string;
  recipientAccount: string;
  recipientIfsc: string;
  recipientCategory: RecipientCategory;
  isNewRecipient: boolean;
  amount: number;
  description: string;
  idempotencyKey?: string;
  signals: BehaviouralSignals;
}

export async function initiatePayment(
  payerUser: UserProfile,
  input: InitiatePaymentInput
): Promise<Transaction> {
  if (payerUser.role !== 'PAYER') {
    throw new ServiceError(403, 'Only a Payer account can initiate payments.');
  }

  const recipientName = String(input.recipientName || '').trim();
  const recipientAccount = String(input.recipientAccount || '').replace(/\s+/g, '');
  const recipientIfsc = String(input.recipientIfsc || '').trim().toUpperCase();
  const description = String(input.description || '').trim();
  const amount = Number(input.amount);

  if (recipientName.length < 2 || recipientName.length > 80) {
    throw new ServiceError(400, 'Recipient name must be between 2 and 80 characters.');
  }
  if (!/^\d{9,18}$/.test(recipientAccount)) {
    throw new ServiceError(400, 'Account number must contain 9 to 18 digits.');
  }
  if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(recipientIfsc)) {
    throw new ServiceError(400, 'Invalid IFSC format (expected e.g. HDFC0000240).');
  }
  if (!Number.isFinite(amount) || amount <= 0 || amount > 5000000) {
    throw new ServiceError(400, 'Amount must be a positive number within demo limits.');
  }
  if (description.length < 2 || description.length > 140) {
    throw new ServiceError(400, 'Payment description is required (max 140 characters).');
  }

  return dbStore.withTransaction((draft) => {
    processExpiriesInDraft(draft);

    if (input.idempotencyKey) {
      const existing = draft.transactions.find(
        (t) => t.idempotencyKey && t.idempotencyKey === input.idempotencyKey
      );
      if (existing) {
        return sanitizeTransactionForRole(existing, payerUser);
      }
    }

    const payer = draft.users[payerUser.id];
    if (!payer) {
      throw new ServiceError(404, 'Payer profile not found.');
    }

    if (payer.availableBalance < amount) {
      throw new ServiceError(
        400,
        `Insufficient available balance. Available: ${formatInr(payer.availableBalance)}.`
      );
    }

    const trustedContact = Object.values(draft.trustedContacts).find(
      (tc) => tc.payerId === payer.id
    );

    const hasPriorRecipient = draft.savedRecipients.some(
      (r) => r.payerId === payer.id && r.accountNumber === recipientAccount
    );
    const effectiveNewPayee = input.isNewRecipient || !hasPriorRecipient;

    const normalizedSignals: BehaviouralSignals = {
      ...input.signals,
      newPayee: effectiveNewPayee,
      amount,
      usualAverageAmount: payer.averageTransactionAmount,
      amountRatio: Number((amount / Math.max(1, payer.averageTransactionAmount)).toFixed(2)),
    };

    const assessment = baselineRiskEngine.evaluate(normalizedSignals, {
      payer,
      recipientCategory: input.recipientCategory,
      isNewRecipient: effectiveNewPayee,
      amount,
    });

    const now = new Date().toISOString();
    const txId = `QH-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const demoSpeedMode = draft.settings.demoSpeedMode;

    const tx: Transaction = {
      id: txId,
      idempotencyKey: input.idempotencyKey,
      payerId: payer.id,
      payerName: payer.name,
      payerAccountMasked: payer.accountNumberMasked,
      recipientId: input.recipientId,
      recipientName,
      recipientAccount,
      recipientAccountMasked: maskAccount(recipientAccount),
      recipientIfsc,
      recipientCategory: input.recipientCategory,
      isNewRecipient: effectiveNewPayee,
      amount,
      description,
      status: 'COMPLETED',
      payerFacingStatus: 'Completed',
      payerFacingMessage: 'Payment settled via simulated bank switch.',
      riskAssessment: assessment,
      signals: normalizedSignals,
      demoSpeedMode,
      trustedPersonId: payer.trustedPersonId || 'user-priya',
      trustedPersonName: trustedContact?.name || payer.trustedPersonName || 'Priya',
      bankReviewStatus: 'UNREVIEWED',
      createdAt: now,
      updatedAt: now,
      auditEvents: [],
    };

    appendAudit(tx, {
      actorRole: 'PAYER',
      actorName: payer.name,
      eventType: 'PAYMENT_INITIATED',
      message: `Payment of ${formatInr(amount)} initiated to ${recipientName} (${tx.recipientAccountMasked}).`,
    });

    appendAudit(tx, {
      actorRole: 'SYSTEM',
      actorName: 'Risk Engine',
      eventType: 'RISK_ASSESSED',
      message: `Calculated risk score ${assessment.score}/100 (${assessment.classification}).`,
    });

    if (assessment.classification === 'HIGH' && payer.protectionEnabled) {
      const durationSec =
        demoSpeedMode === 'DEMO_60S'
          ? 60
          : (trustedContact?.holdTimeoutMinutes || 60) * 60;
      const expiresAt = new Date(Date.now() + durationSec * 1000).toISOString();

      payer.availableBalance -= amount;
      payer.reservedBalance += amount;
      payer.lastSecurityCheck = now;

      tx.status = 'ON_HOLD';
      tx.holdCreatedAt = now;
      tx.holdExpiresAt = expiresAt;
      tx.holdDurationSeconds = durationSec;
      tx.payerFacingStatus = 'Submitted';
      tx.payerFacingMessage =
        'Your payment is being processed. You will receive an update when it is complete.';
      tx.bankReviewStatus = 'MONITORING';

      appendAudit(tx, {
        actorRole: 'SYSTEM',
        actorName: 'QuietHold Engine',
        eventType: 'HOLD_CREATED',
        message: `Quiet Hold engaged (${demoSpeedMode === 'DEMO_60S' ? '60s accelerated demo' : '60m policy'}). ${formatInr(amount)} reserved without alarming payer.`,
      });

      appendAudit(tx, {
        actorRole: 'SYSTEM',
        actorName: 'Notification Dispatch',
        eventType: 'TRUSTED_PERSON_NOTIFIED',
        message: `Independent verification alert dispatched to ${tx.trustedPersonName}.`,
      });

      pushNotification(draft, {
        targetRoles: ['TRUSTED_PERSON'],
        title: 'Payment Review Required',
        message: `${payer.name} initiated ${formatInr(amount)} to ${recipientName} (Risk ${assessment.score}/100). Independent check requested.`,
        severity: 'danger',
        transactionId: tx.id,
      });

      pushNotification(draft, {
        targetRoles: ['BANK_ADMIN'],
        title: 'High-Risk Hold Triggered',
        message: `${tx.id}: ${formatInr(amount)} from ${payer.name} placed on Quiet Hold (Score ${assessment.score}/100).`,
        severity: 'warning',
        transactionId: tx.id,
      });

      pushNotification(draft, {
        targetRoles: ['PAYER'],
        title: 'Submitted',
        message: `Your payment of ${formatInr(amount)} to ${recipientName} is being processed.`,
        severity: 'info',
        transactionId: tx.id,
      });
    } else if (assessment.classification === 'MEDIUM' && payer.protectionEnabled) {
      payer.availableBalance -= amount;
      payer.reservedBalance += amount;
      payer.lastSecurityCheck = now;

      tx.status = 'REVIEW_REQUIRED';
      tx.payerFacingStatus = 'Verification Required';
      tx.payerFacingMessage =
        'Please complete an additional voluntary-payment confirmation before this transfer settles.';
      tx.bankReviewStatus = 'MONITORING';

      appendAudit(tx, {
        actorRole: 'SYSTEM',
        actorName: 'QuietHold Engine',
        eventType: 'SECURITY_REVIEW_REQUIRED',
        message: `Medium risk (${assessment.score}/100). Additional payer verification requested.`,
      });

      pushNotification(draft, {
        targetRoles: ['PAYER', 'BANK_ADMIN'],
        title: 'Additional Verification Requested',
        message: `${tx.id} (${formatInr(amount)}) scored ${assessment.score}/100 and awaits payer confirmation.`,
        severity: 'warning',
        transactionId: tx.id,
      });
    } else {
      payer.availableBalance -= amount;
      payer.lastSecurityCheck = now;

      tx.status = 'COMPLETED';
      tx.payerFacingStatus = 'Completed';
      tx.payerFacingMessage = 'Payment completed through the simulated bank payment switch.';
      tx.bankReviewStatus = 'CLEARED';

      appendAudit(tx, {
        actorRole: 'SYSTEM',
        actorName: 'Simulated Switch',
        eventType: 'SWITCH_SETTLED',
        message: `Low risk (${assessment.score}/100). Settled ${formatInr(amount)} via simulated switch.`,
      });

      pushNotification(draft, {
        targetRoles: ['PAYER'],
        title: 'Payment Completed',
        message: `${formatInr(amount)} sent to ${recipientName} via simulated switch.`,
        severity: 'success',
        transactionId: tx.id,
      });
    }

    draft.transactions.unshift(tx);
    return sanitizeTransactionForRole(tx, payerUser);
  });
}

export async function confirmMediumRiskReview(
  txId: string,
  payerUser: UserProfile,
  action: 'PROCEED' | 'CANCEL'
): Promise<Transaction> {
  if (payerUser.role !== 'PAYER') {
    throw new ServiceError(403, 'Only the payer can complete this review.');
  }

  return dbStore.withTransaction((draft) => {
    processExpiriesInDraft(draft);

    const tx = draft.transactions.find((t) => t.id === txId);
    if (!tx) {
      throw new ServiceError(404, 'Transaction not found.');
    }
    if (tx.payerId !== payerUser.id) {
      throw new ServiceError(403, 'You are not authorized for this transaction.');
    }
    if (tx.status !== 'REVIEW_REQUIRED') {
      throw new ServiceError(409, `Transaction is already finalized (${tx.status}).`);
    }

    const payer = draft.users[tx.payerId];
    if (!payer) {
      throw new ServiceError(404, 'Payer not found.');
    }

    const now = new Date().toISOString();
    tx.updatedAt = now;

    if (action === 'PROCEED') {
      payer.reservedBalance = Math.max(0, payer.reservedBalance - tx.amount);
      tx.status = 'COMPLETED';
      tx.payerFacingStatus = 'Completed';
      tx.payerFacingMessage = 'Verified by payer and settled via simulated bank switch.';
      tx.bankReviewStatus = 'CLEARED';

      appendAudit(tx, {
        actorRole: 'PAYER',
        actorName: payer.name,
        eventType: 'SECURITY_REVIEW_CONFIRMED',
        message: 'Payer confirmed voluntary transfer after security review.',
      });
      appendAudit(tx, {
        actorRole: 'SYSTEM',
        actorName: 'Simulated Switch',
        eventType: 'SWITCH_SETTLED',
        message: `${formatInr(tx.amount)} settled to ${tx.recipientName}.`,
      });

      pushNotification(draft, {
        targetRoles: ['PAYER', 'BANK_ADMIN'],
        title: 'Payment Completed After Review',
        message: `${tx.id} (${formatInr(tx.amount)}) confirmed by ${payer.name} and settled.`,
        severity: 'success',
        transactionId: tx.id,
      });
    } else {
      payer.reservedBalance = Math.max(0, payer.reservedBalance - tx.amount);
      payer.availableBalance += tx.amount;
      tx.status = 'CANCELLED';
      tx.payerFacingStatus = 'Cancelled';
      tx.payerFacingMessage = 'Payment cancelled. Reserved funds returned to available balance.';

      appendAudit(tx, {
        actorRole: 'PAYER',
        actorName: payer.name,
        eventType: 'PAYMENT_CANCELLED',
        message: 'Payer cancelled transfer during security review.',
      });

      pushNotification(draft, {
        targetRoles: ['PAYER', 'BANK_ADMIN'],
        title: 'Payment Cancelled',
        message: `${tx.id} (${formatInr(tx.amount)}) cancelled by payer; funds restored.`,
        severity: 'info',
        transactionId: tx.id,
      });
    }

    return sanitizeTransactionForRole(tx, payerUser);
  });
}

export async function decideHold(
  txId: string,
  trustedUser: UserProfile,
  decision: 'APPROVE' | 'REJECT',
  note?: string
): Promise<Transaction> {
  if (trustedUser.role !== 'TRUSTED_PERSON') {
    throw new ServiceError(403, 'Only an authorized Trusted Person can approve or reject holds.');
  }

  return dbStore.withTransaction((draft) => {
    processExpiriesInDraft(draft);

    const tx = draft.transactions.find((t) => t.id === txId);
    if (!tx) {
      throw new ServiceError(404, 'Transaction not found.');
    }

    if (
      tx.payerId !== trustedUser.assignedPayerId ||
      tx.trustedPersonId !== trustedUser.id
    ) {
      throw new ServiceError(
        403,
        'Authorization denied: You can only review transactions for your assigned payer.'
      );
    }

    const contact = Object.values(draft.trustedContacts).find(
      (tc) => tc.payerId === tx.payerId
    );
    if (!contact || !contact.verified || !contact.connected) {
      throw new ServiceError(
        403,
        'Unverified or disconnected trusted contact cannot finalize a hold.'
      );
    }

    // Strict atomic state gate preventing duplicate approval/rejection
    if (tx.status !== 'ON_HOLD') {
      throw new ServiceError(
        409,
        `Duplicate action blocked: Transaction ${tx.id} is already finalized as ${tx.status}.`
      );
    }

    const payer = draft.users[tx.payerId];
    if (!payer) {
      throw new ServiceError(404, 'Payer account not found.');
    }

    const now = new Date().toISOString();
    const cleanNote = String(note || '').trim().slice(0, 240);
    tx.decisionBy = contact.name;
    tx.decisionAt = now;
    tx.decisionNote = cleanNote || undefined;
    tx.updatedAt = now;

    if (decision === 'APPROVE') {
      payer.reservedBalance = Math.max(0, payer.reservedBalance - tx.amount);
      tx.status = 'APPROVED';
      tx.payerFacingStatus = 'Completed';
      tx.payerFacingMessage =
        'Your payment was verified and completed through the simulated bank switch.';
      tx.bankReviewStatus = 'CLEARED';

      appendAudit(tx, {
        actorRole: 'TRUSTED_PERSON',
        actorName: contact.name,
        eventType: 'HOLD_APPROVED',
        message: `Approved by trusted person ${contact.name}.${cleanNote ? ` Note: ${cleanNote}` : ''}`,
      });

      appendAudit(tx, {
        actorRole: 'SYSTEM',
        actorName: 'Simulated Switch',
        eventType: 'SWITCH_SETTLED',
        message: `Reserved funds (${formatInr(tx.amount)}) released to ${tx.recipientName}.`,
      });

      pushNotification(draft, {
        targetRoles: ['PAYER', 'TRUSTED_PERSON', 'BANK_ADMIN'],
        title: 'Payment Approved & Settled',
        message: `${tx.id} (${formatInr(tx.amount)} to ${tx.recipientName}) approved by ${contact.name}.`,
        severity: 'success',
        transactionId: tx.id,
      });
    } else {
      payer.reservedBalance = Math.max(0, payer.reservedBalance - tx.amount);
      payer.availableBalance += tx.amount;
      tx.status = 'REJECTED';
      tx.payerFacingStatus = 'Cancelled';
      tx.payerFacingMessage =
        'Your payment could not be completed and the funds have been returned to your available balance.';
      tx.bankReviewStatus = 'ESCALATED';

      appendAudit(tx, {
        actorRole: 'TRUSTED_PERSON',
        actorName: contact.name,
        eventType: 'HOLD_REJECTED',
        message: `Rejected by trusted person ${contact.name}. ${formatInr(tx.amount)} returned to ${payer.name}'s available balance.${cleanNote ? ` Note: ${cleanNote}` : ''}`,
      });

      pushNotification(draft, {
        targetRoles: ['PAYER'],
        title: 'Payment Returned to Balance',
        message: `Your transfer of ${formatInr(tx.amount)} to ${tx.recipientName} was cancelled and funds remain in your account.`,
        severity: 'warning',
        transactionId: tx.id,
      });

      pushNotification(draft, {
        targetRoles: ['TRUSTED_PERSON', 'BANK_ADMIN'],
        title: 'Coerced Payment Blocked',
        message: `${contact.name} rejected ${tx.id} (${formatInr(tx.amount)}). Alert escalated to bank fraud monitoring.`,
        severity: 'danger',
        transactionId: tx.id,
      });
    }

    return tx;
  });
}

export async function updateBankReview(
  txId: string,
  adminUser: UserProfile,
  bankReviewStatus: Transaction['bankReviewStatus'],
  note: string
): Promise<Transaction> {
  if (adminUser.role !== 'BANK_ADMIN') {
    throw new ServiceError(403, 'Bank Admin access required.');
  }

  return dbStore.withTransaction((draft) => {
    processExpiriesInDraft(draft);

    const tx = draft.transactions.find((t) => t.id === txId);
    if (!tx) {
      throw new ServiceError(404, 'Transaction not found.');
    }

    tx.bankReviewStatus = bankReviewStatus;
    tx.bankReviewNote = String(note || '').trim().slice(0, 280);
    tx.updatedAt = new Date().toISOString();

    appendAudit(tx, {
      actorRole: 'BANK_ADMIN',
      actorName: adminUser.name,
      eventType: 'BANK_REVIEW_UPDATED',
      message: `Bank ops marked case as ${bankReviewStatus}.${tx.bankReviewNote ? ` Note: ${tx.bankReviewNote}` : ''}`,
    });

    pushNotification(draft, {
      targetRoles: ['BANK_ADMIN'],
      title: 'Bank Review Updated',
      message: `${tx.id} flagged ${bankReviewStatus} by ${adminUser.name}.`,
      severity: 'info',
      transactionId: tx.id,
    });

    return tx;
  });
}

export async function requestTrustedContactUpdate(
  payerUser: UserProfile,
  input: {
    action: 'ADD' | 'EDIT' | 'REMOVE';
    name: string;
    relationship: string;
    phone: string;
    holdTimeoutMinutes: number;
    cooldownDemoAccelerated: boolean;
  }
): Promise<TrustedContact> {
  if (payerUser.role !== 'PAYER') {
    throw new ServiceError(403, 'Only the payer can update their trusted contact settings.');
  }

  return dbStore.withTransaction((draft) => {
    processExpiriesInDraft(draft);

    const existing = Object.values(draft.trustedContacts).find(
      (tc) => tc.payerId === payerUser.id
    );
    if (!existing) {
      throw new ServiceError(404, 'Trusted contact configuration not found.');
    }

    const cleanName = String(input.name || '').trim().slice(0, 60);
    const cleanRel = String(input.relationship || '').trim().slice(0, 40);
    const cleanPhone = String(input.phone || '').trim().slice(0, 24);
    const timeoutMin = Math.min(180, Math.max(5, Number(input.holdTimeoutMinutes) || 60));

    existing.holdTimeoutMinutes = timeoutMin;
    existing.cooldownDemoAccelerated = Boolean(input.cooldownDemoAccelerated);

    const identityChanged =
      input.action === 'REMOVE' ||
      cleanName !== existing.name ||
      cleanRel !== existing.relationship ||
      (cleanPhone && cleanPhone !== existing.phoneMasked);

    if (identityChanged) {
      if (input.action !== 'REMOVE' && (!cleanName || !cleanRel)) {
        throw new ServiceError(400, 'Trusted contact name and relationship are required.');
      }
      const waitMs = input.cooldownDemoAccelerated
        ? 15 * 1000 // 15-second demo simulation
        : 24 * 60 * 60 * 1000; // 24-hour policy
      const now = new Date();
      existing.status = 'PENDING_COOLDOWN';
      existing.pendingChange = {
        action: input.action,
        name: input.action === 'REMOVE' ? 'Removed' : cleanName,
        relationship: input.action === 'REMOVE' ? 'None' : cleanRel,
        phoneMasked: cleanPhone || existing.phoneMasked,
        requestedAt: now.toISOString(),
        effectiveAt: new Date(now.getTime() + waitMs).toISOString(),
      };

      pushNotification(draft, {
        targetRoles: ['PAYER', 'TRUSTED_PERSON', 'BANK_ADMIN'],
        title: 'Trusted Contact Change Queued',
        message: input.cooldownDemoAccelerated
          ? `Trusted contact change scheduled to activate after 15s accelerated demo cooldown (real policy: 24 hours).`
          : `Trusted contact change scheduled to activate after the mandatory 24-hour security delay.`,
        severity: 'warning',
      });
    } else {
      pushNotification(draft, {
        targetRoles: ['PAYER'],
        title: 'Hold Timeout Updated',
        message: `Quiet Hold timeout set to ${timeoutMin} minutes.`,
        severity: 'info',
      });
    }

    existing.updatedAt = new Date().toISOString();
    return existing;
  });
}

export async function cancelPendingTrustedContactChange(
  payerUser: UserProfile
): Promise<TrustedContact> {
  if (payerUser.role !== 'PAYER') {
    throw new ServiceError(403, 'Only the payer can cancel pending changes.');
  }
  return dbStore.withTransaction((draft) => {
    const existing = Object.values(draft.trustedContacts).find(
      (tc) => tc.payerId === payerUser.id
    );
    if (!existing) {
      throw new ServiceError(404, 'Trusted contact not found.');
    }
    existing.pendingChange = null;
    existing.status = 'ACTIVE';
    existing.updatedAt = new Date().toISOString();
    return existing;
  });
}

export async function updateSystemSettings(
  input: Partial<SystemSettings>
): Promise<SystemSettings> {
  return dbStore.withTransaction((draft) => {
    if (input.demoSpeedMode === 'DEMO_60S' || input.demoSpeedMode === 'REALTIME_60M') {
      draft.settings.demoSpeedMode = input.demoSpeedMode as DemoSpeedMode;
    }
    if (typeof input.cooldownDemoAccelerated === 'boolean') {
      draft.settings.cooldownDemoAccelerated = input.cooldownDemoAccelerated;
    }
    if (typeof input.mlShadowModeEnabled === 'boolean') {
      draft.settings.mlShadowModeEnabled = input.mlShadowModeEnabled;
    }
    return draft.settings;
  });
}

export async function markAllNotificationsRead(role: UserProfile['role']): Promise<void> {
  await dbStore.withTransaction((draft) => {
    for (const n of draft.notifications) {
      if (n.targetRoles.includes(role) && !n.readByRoles.includes(role)) {
        n.readByRoles.push(role);
      }
    }
  });
}
