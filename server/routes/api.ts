import express from 'express';
import type {
  BehaviouralSignals,
  RecipientCategory,
  Transaction,
  UserRole,
} from '../../src/types/quiethold';
import { dbStore } from '../database/store';
import {
  type AuthenticatedRequest,
  requireAuth,
  requireRole,
  signSessionToken,
} from '../middleware/auth';
import { baselineRiskEngine } from '../risk-engine/baselineRiskEngine';
import {
  cancelPendingTrustedContactChange,
  confirmMediumRiskReview,
  decideHold,
  getDashboardSnapshot,
  initiatePayment,
  markAllNotificationsRead,
  requestTrustedContactUpdate,
  ServiceError,
  sweepExpiredState,
  updateBankReview,
  updateSystemSettings,
} from '../services/transactionService';

export const apiRouter = express.Router();

const ROLE_TO_USER_ID: Record<UserRole, string> = {
  PAYER: 'user-lakshmi',
  TRUSTED_PERSON: 'user-priya',
  BANK_ADMIN: 'user-admin',
};

function handleError(res: express.Response, err: unknown): void {
  if (err instanceof ServiceError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }
  console.error('API Error:', err);
  res.status(500).json({ error: 'Unexpected internal error.' });
}

apiRouter.get('/health', async (_req, res) => {
  await sweepExpiredState();
  res.json({
    status: 'ok',
    service: 'QuietHold API',
    persistence: 'LOCAL_PERSISTENT_FALLBACK',
    timestamp: new Date().toISOString(),
  });
});

apiRouter.post('/auth/demo-login', async (req, res) => {
  try {
    const role = req.body?.role as UserRole;
    if (!role || !ROLE_TO_USER_ID[role]) {
      res.status(400).json({ error: 'Invalid demo role requested.' });
      return;
    }
    await sweepExpiredState();
    const state = dbStore.getStateSnapshot();
    const user = state.users[ROLE_TO_USER_ID[role]];
    if (!user) {
      res.status(404).json({ error: 'Demo user profile missing.' });
      return;
    }
    const { token, expiresAt } = signSessionToken(user.id, user.role);
    res.json({ token, user, expiresAt });
  } catch (err) {
    handleError(res, err);
  }
});

apiRouter.get('/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ user: req.user });
});

apiRouter.get('/dashboard', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const snapshot = await getDashboardSnapshot(req.user!);
    res.json(snapshot);
  } catch (err) {
    handleError(res, err);
  }
});

apiRouter.post('/risk/preview', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const state = dbStore.getStateSnapshot();
    const payer = state.users['user-lakshmi'];
    const signals = req.body?.signals as BehaviouralSignals;
    const amount = Number(req.body?.amount) || 0;
    const isNewRecipient = Boolean(req.body?.isNewRecipient);
    const recipientCategory = String(req.body?.recipientCategory || 'Individual');

    if (!signals) {
      res.status(400).json({ error: 'Signals payload required.' });
      return;
    }

    const assessment = baselineRiskEngine.evaluate(signals, {
      payer,
      recipientCategory,
      isNewRecipient,
      amount,
    });

    res.json({ assessment });
  } catch (err) {
    handleError(res, err);
  }
});

apiRouter.post(
  '/payments',
  requireAuth,
  requireRole('PAYER'),
  async (req: AuthenticatedRequest, res) => {
    try {
      const tx = await initiatePayment(req.user!, {
        recipientId: req.body?.recipientId,
        recipientName: req.body?.recipientName,
        recipientAccount: req.body?.recipientAccount,
        recipientIfsc: req.body?.recipientIfsc,
        recipientCategory: (req.body?.recipientCategory || 'Individual') as RecipientCategory,
        isNewRecipient: Boolean(req.body?.isNewRecipient),
        amount: Number(req.body?.amount),
        description: req.body?.description,
        idempotencyKey: req.body?.idempotencyKey,
        signals: req.body?.signals as BehaviouralSignals,
      });
      res.status(201).json({ transaction: tx });
    } catch (err) {
      handleError(res, err);
    }
  }
);

apiRouter.post(
  '/payments/:id/review-confirm',
  requireAuth,
  requireRole('PAYER'),
  async (req: AuthenticatedRequest, res) => {
    try {
      const action = req.body?.action;
      if (action !== 'PROCEED' && action !== 'CANCEL') {
        res.status(400).json({ error: 'Action must be PROCEED or CANCEL.' });
        return;
      }
      const tx = await confirmMediumRiskReview(String(req.params.id), req.user!, action);
      res.json({ transaction: tx });
    } catch (err) {
      handleError(res, err);
    }
  }
);

apiRouter.post(
  '/holds/:id/decide',
  requireAuth,
  requireRole('TRUSTED_PERSON'),
  async (req: AuthenticatedRequest, res) => {
    try {
      const decision = req.body?.decision;
      if (decision !== 'APPROVE' && decision !== 'REJECT') {
        res.status(400).json({ error: 'Decision must be APPROVE or REJECT.' });
        return;
      }
      const tx = await decideHold(
        String(req.params.id),
        req.user!,
        decision,
        req.body?.note
      );
      res.json({ transaction: tx });
    } catch (err) {
      handleError(res, err);
    }
  }
);

apiRouter.post(
  '/transactions/:id/bank-review',
  requireAuth,
  requireRole('BANK_ADMIN'),
  async (req: AuthenticatedRequest, res) => {
    try {
      const bankReviewStatus = req.body?.bankReviewStatus as Transaction['bankReviewStatus'];
      const allowed = ['UNREVIEWED', 'MONITORING', 'CLEARED', 'ESCALATED'];
      if (!allowed.includes(bankReviewStatus)) {
        res.status(400).json({ error: 'Invalid bank review status.' });
        return;
      }
      const tx = await updateBankReview(
        String(req.params.id),
        req.user!,
        bankReviewStatus,
        String(req.body?.note || '')
      );
      res.json({ transaction: tx });
    } catch (err) {
      handleError(res, err);
    }
  }
);

apiRouter.post(
  '/trusted-contacts',
  requireAuth,
  requireRole('PAYER'),
  async (req: AuthenticatedRequest, res) => {
    try {
      const contact = await requestTrustedContactUpdate(req.user!, {
        action: req.body?.action || 'EDIT',
        name: req.body?.name,
        relationship: req.body?.relationship,
        phone: req.body?.phone,
        holdTimeoutMinutes: Number(req.body?.holdTimeoutMinutes),
        cooldownDemoAccelerated: Boolean(req.body?.cooldownDemoAccelerated),
      });
      res.json({ trustedContact: contact });
    } catch (err) {
      handleError(res, err);
    }
  }
);

apiRouter.post(
  '/trusted-contacts/cancel-pending',
  requireAuth,
  requireRole('PAYER'),
  async (req: AuthenticatedRequest, res) => {
    try {
      const contact = await cancelPendingTrustedContactChange(req.user!);
      res.json({ trustedContact: contact });
    } catch (err) {
      handleError(res, err);
    }
  }
);

apiRouter.post('/notifications/read-all', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    await markAllNotificationsRead(req.user!.role);
    res.json({ ok: true });
  } catch (err) {
    handleError(res, err);
  }
});

apiRouter.patch('/settings', requireAuth, async (req, res) => {
  try {
    const settings = await updateSystemSettings({
      demoSpeedMode: req.body?.demoSpeedMode,
      cooldownDemoAccelerated: req.body?.cooldownDemoAccelerated,
      mlShadowModeEnabled: req.body?.mlShadowModeEnabled,
    });
    res.json({ settings });
  } catch (err) {
    handleError(res, err);
  }
});

apiRouter.post('/demo/reset', requireAuth, async (_req, res) => {
  try {
    await dbStore.resetDemoData();
    res.json({ ok: true });
  } catch (err) {
    handleError(res, err);
  }
});

apiRouter.get('/analytics/export-csv', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const snapshot = await getDashboardSnapshot(req.user!);
    const escapeCsv = (val: unknown): string => {
      const str = String(val ?? '');
      // Prevent CSV formula injection
      const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
      return `"${safe.replace(/"/g, '""')}"`;
    };

    const headers = [
      'Transaction ID',
      'Timestamp (IST)',
      'Payer',
      'Recipient',
      'Category',
      'Amount (INR)',
      'Risk Score',
      'Classification',
      'Status',
      'Trusted Person Decision',
    ];

    const rows = snapshot.transactions.map((tx) => [
      tx.id,
      new Date(tx.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
      tx.payerName,
      tx.recipientName,
      tx.recipientCategory,
      tx.amount,
      tx.riskAssessment.score,
      tx.riskAssessment.classification,
      tx.status,
      tx.decisionBy ? `${tx.decisionBy} (${tx.status})` : '-',
    ]);

    const csv = [headers.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join(
      '\n'
    );

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="quiethold-demo-report.csv"');
    res.send(csv);
  } catch (err) {
    handleError(res, err);
  }
});
