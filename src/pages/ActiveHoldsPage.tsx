import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Info,
  PauseCircle,
  PhoneCall,
  ShieldAlert,
  X,
  XCircle,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { RiskMeter } from '../components/RiskMeter';
import { RiskTag, StatusTag } from '../components/StatusBadge';
import { useQuietHold } from '../context/QuietHoldContext';
import type { Transaction } from '../types/quiethold';
import {
  formatCountdownMMSS,
  formatINR,
  formatISTDateTime,
  getRemainingSeconds,
} from '../utils/formatters';

export const ActiveHoldsPage: React.FC = () => {
  const {
    snapshot,
    currentRole,
    refreshDashboard,
    addToast,
    setSelectedTransaction,
    guidedDemoActive,
    setGuidedDemoStep,
    tickMs,
  } = useQuietHold();

  const [pendingDecision, setPendingDecision] = useState<{
    tx: Transaction;
    action: 'APPROVE' | 'REJECT';
  } | null>(null);
  const [decisionNote, setDecisionNote] = useState('');
  const [isDeciding, setIsDeciding] = useState(false);
  const [simCallTx, setSimCallTx] = useState<Transaction | null>(null);

  if (!snapshot) return null;

  const activeHolds = snapshot.transactions.filter((t) => t.status === 'ON_HOLD');
  const reviewRequired = snapshot.transactions.filter((t) => t.status === 'REVIEW_REQUIRED');
  const resolvedHolds = snapshot.transactions.filter((t) =>
    ['APPROVED', 'REJECTED', 'EXPIRED'].includes(t.status)
  );

  // Reference tickMs so countdowns stay live every second
  void tickMs;

  const handleConfirmDecision = async () => {
    if (!pendingDecision || isDeciding) return;
    setIsDeciding(true);
    try {
      await apiClient.decideHold(
        pendingDecision.tx.id,
        pendingDecision.action,
        decisionNote
      );
      await refreshDashboard();
      addToast({
        title:
          pendingDecision.action === 'APPROVE'
            ? 'Payment Approved & Released'
            : 'Payment Rejected & Protected',
        message:
          pendingDecision.action === 'APPROVE'
            ? `${formatINR(pendingDecision.tx.amount)} settled via simulated bank switch.`
            : `${formatINR(pendingDecision.tx.amount)} returned to ${pendingDecision.tx.payerName}'s available balance.`,
        variant: pendingDecision.action === 'APPROVE' ? 'success' : 'warning',
      });
      if (guidedDemoActive) {
        setGuidedDemoStep(4);
      }
      setPendingDecision(null);
      setDecisionNote('');
    } catch (err) {
      addToast({
        title: 'Decision Blocked',
        message: err instanceof Error ? err.message : 'Unable to finalize hold.',
        variant: 'error',
      });
    } finally {
      setIsDeciding(false);
    }
  };

  // PAYER VIEW: Calm, neutral "Submitted" state without scary coercion alerts
  if (currentRole === 'PAYER') {
    return (
      <div className="space-y-6">
        <div className="qh-surface rounded-2xl p-6">
          <h2 className="font-display text-xl font-bold text-[var(--qh-text)]">
            Pending Payment Status
          </h2>
          <p className="text-sm text-[var(--qh-text-muted)] mt-1">
            Payments awaiting completion are shown below.
          </p>

          {activeHolds.length === 0 && reviewRequired.length === 0 ? (
            <div className="py-12 text-center text-sm text-[var(--qh-text-muted)]">
              You have no pending payments at this moment.
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              {activeHolds.map((tx) => (
                <div
                  key={tx.id}
                  className="qh-surface-secondary rounded-xl p-5 flex flex-wrap items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[var(--qh-text-muted)]">
                      <span className="font-mono font-semibold text-[var(--qh-text)]">
                        {tx.id}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatISTDateTime(tx.createdAt)}</span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-[var(--qh-text)] mt-1">
                      {formatINR(tx.amount)} to {tx.recipientName}
                    </h3>
                    <p className="text-sm text-[var(--qh-text-muted)] mt-1">
                      Your payment is being processed. You will receive an update when it is complete.
                    </p>
                  </div>
                  <StatusTag status={tx.status} payerLabel="Submitted" />
                </div>
              ))}

              {reviewRequired.map((tx) => (
                <div
                  key={tx.id}
                  className="qh-surface-secondary rounded-xl p-5 flex flex-wrap items-center justify-between gap-4 border border-[#4388F5]/40"
                >
                  <div>
                    <h3 className="font-display text-lg font-bold text-[var(--qh-text)]">
                      {formatINR(tx.amount)} to {tx.recipientName}
                    </h3>
                    <p className="text-sm text-[var(--qh-text-muted)] mt-1">
                      Additional confirmation requested before settlement.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await apiClient.confirmMediumReview(tx.id, 'CANCEL');
                        await refreshDashboard();
                      }}
                      className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-[var(--qh-border)]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiClient.confirmMediumReview(tx.id, 'PROCEED');
                        await refreshDashboard();
                      }}
                      className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#16C7B7] text-slate-950"
                    >
                      Confirm Voluntary Payment
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // TRUSTED PERSON (Priya) & BANK ADMIN VIEW
  return (
    <div className="space-y-6">
      {currentRole === 'TRUSTED_PERSON' && (
        <div className="qh-surface rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img
              src={snapshot.currentUser.avatarUrl}
              alt={snapshot.currentUser.name}
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-xl object-cover border border-[var(--qh-border)]"
            />
            <div>
              <p className="text-xs font-semibold text-[#16C7B7]">
                Trusted Person Authorization · Connected Payer: {snapshot.payerProfile.name}
              </p>
              <h2 className="font-display text-lg font-bold text-[var(--qh-text)]">
                Pending Payment Approvals ({activeHolds.length})
              </h2>
            </div>
          </div>
          <div className="text-xs text-[var(--qh-text-muted)] flex items-center gap-2">
            <Info className="w-4 h-4 text-[#16C7B7]" />
            <span>Please independently verify with the payer before approving.</span>
          </div>
        </div>
      )}

      {activeHolds.length === 0 ? (
        <div className="qh-surface rounded-2xl p-10 text-center space-y-2">
          <PauseCircle className="w-8 h-8 text-[var(--qh-text-muted)] mx-auto" />
          <h3 className="font-display text-lg font-semibold text-[var(--qh-text)]">
            No Active Quiet Holds
          </h3>
          <p className="text-sm text-[var(--qh-text-muted)] max-w-md mx-auto">
            When a high-risk payment is initiated by {snapshot.payerProfile.name}, it will appear
            here immediately with full behavioural risk reasons and countdown controls.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {activeHolds.map((tx) => {
            const remainingSec = getRemainingSeconds(tx.holdExpiresAt);
            const isAccelerated = tx.demoSpeedMode === 'DEMO_60S';
            return (
              <div
                key={tx.id}
                className="qh-surface rounded-2xl p-6 border border-amber-500/40 space-y-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[var(--qh-border)]">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold text-amber-500">
                      <ShieldAlert className="w-4 h-4" />
                      <span>PAYMENT REVIEW REQUIRED</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{tx.id}</span>
                    </div>
                    <h3 className="font-display text-2xl font-bold text-[var(--qh-text)] mt-1">
                      {formatINR(tx.amount)} to {tx.recipientName}
                    </h3>
                    <p className="text-sm text-[var(--qh-text-muted)] mt-1">
                      Payer: <strong className="text-[var(--qh-text)]">{tx.payerName}</strong> ·
                      Account: <span className="font-mono">{tx.recipientAccountMasked}</span> ·
                      IFSC: <span className="font-mono">{tx.recipientIfsc}</span>
                    </p>
                  </div>

                  <div className="qh-surface-secondary rounded-xl px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1.5 text-xs text-amber-500 font-semibold">
                      <Clock className="w-3.5 h-3.5" />
                      <span>Time Remaining</span>
                    </div>
                    <p className="font-mono text-2xl font-bold text-[var(--qh-text)] mt-0.5">
                      {formatCountdownMMSS(remainingSec)}
                    </p>
                    <span className="text-[11px] text-[var(--qh-text-muted)]">
                      {isAccelerated ? 'Accelerated 60s Demo Timer' : '60-Minute Policy'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  <div className="lg:col-span-4 flex flex-col items-center gap-2">
                    <RiskMeter
                      score={tx.riskAssessment.score}
                      classification={tx.riskAssessment.classification}
                      size={148}
                    />
                    <RiskTag classification={tx.riskAssessment.classification} />
                  </div>

                  <div className="lg:col-span-8 space-y-4">
                    <div>
                      <h4 className="text-xs font-bold tracking-wide text-[var(--qh-text-muted)]">
                        WHY WAS THIS PAYMENT HELD?
                      </h4>
                      <ul className="mt-2.5 space-y-2 text-sm text-[var(--qh-text)]">
                        {tx.riskAssessment.reasons.map((reason, idx) => (
                          <li key={idx} className="flex items-start gap-2.5">
                            <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#F06464] shrink-0" />
                            <span>{reason}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="qh-surface-secondary rounded-xl p-3.5 text-xs text-[var(--qh-text-muted)]">
                      <strong>Verification Guideline:</strong> Please independently verify with{' '}
                      {tx.payerName} over a separate trusted voice call before approving. Do not
                      rely on messages sent during the suspicious call.
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="pt-4 border-t border-[var(--qh-border)] flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setSimCallTx(tx)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border border-[var(--qh-border)] hover:bg-slate-500/10 transition-colors"
                    >
                      <PhoneCall className="w-4 h-4 text-[#4388F5]" />
                      <span>Call Payer ({tx.payerName})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedTransaction(tx)}
                      className="px-3.5 py-2.5 rounded-xl text-xs font-medium text-[var(--qh-text-muted)] hover:text-[var(--qh-text)]"
                    >
                      Inspect Full Audit Log
                    </button>
                  </div>

                  {currentRole === 'TRUSTED_PERSON' && (
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setDecisionNote('');
                          setPendingDecision({ tx, action: 'REJECT' });
                        }}
                        className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-[#F06464] hover:bg-red-600 text-white transition-colors"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>REJECT PAYMENT</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDecisionNote('');
                          setPendingDecision({ tx, action: 'APPROVE' });
                        }}
                        className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-[#22C58B] hover:bg-emerald-600 text-slate-950 transition-colors"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>APPROVE PAYMENT</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Completed Decisions History */}
      {resolvedHolds.length > 0 && (
        <div className="qh-surface rounded-2xl p-6 space-y-4">
          <h3 className="font-display text-lg font-bold text-[var(--qh-text)]">
            Completed Hold Decisions
          </h3>
          <div className="divide-y divide-[var(--qh-border)]">
            {resolvedHolds.map((tx) => (
              <button
                key={tx.id}
                type="button"
                onClick={() => setSelectedTransaction(tx)}
                className="w-full py-3.5 px-2 -mx-2 rounded-lg flex flex-wrap items-center justify-between gap-4 text-left hover:bg-slate-500/5 transition-colors"
              >
                <div>
                  <p className="font-semibold text-sm text-[var(--qh-text)]">
                    {formatINR(tx.amount)} to {tx.recipientName}
                  </p>
                  <p className="text-xs text-[var(--qh-text-muted)] mt-0.5">
                    {tx.id} · {formatISTDateTime(tx.decisionAt || tx.updatedAt)}
                    {tx.decisionBy ? ` · Decided by ${tx.decisionBy}` : ''}
                  </p>
                </div>
                <StatusTag status={tx.status} />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Confirmation Dialog for Approve / Reject */}
      <ConfirmDialog
        open={Boolean(pendingDecision)}
        title={
          pendingDecision?.action === 'APPROVE'
            ? 'Confirm Payment Approval'
            : 'Confirm Payment Rejection'
        }
        description={
          pendingDecision?.action === 'APPROVE'
            ? `Have you independently spoken with ${pendingDecision.tx.payerName} to confirm this ${formatINR(pendingDecision.tx.amount)} transfer to ${pendingDecision.tx.recipientName}? Approving will release the reserved funds via the simulated switch.`
            : `Rejecting this ${formatINR(pendingDecision?.tx.amount || 0)} transfer will cancel the hold, return the funds to ${pendingDecision?.tx.payerName}'s available balance, and alert bank fraud monitoring.`
        }
        confirmLabel={
          pendingDecision?.action === 'APPROVE'
            ? 'Yes, Approve & Release Funds'
            : 'Yes, Reject & Protect Funds'
        }
        variant={pendingDecision?.action === 'APPROVE' ? 'primary' : 'danger'}
        isBusy={isDeciding}
        onConfirm={handleConfirmDecision}
        onCancel={() => setPendingDecision(null)}
      >
        <div>
          <label className="block text-xs font-medium text-[var(--qh-text-muted)] mb-1">
            Verification Note (optional)
          </label>
          <input
            type="text"
            value={decisionNote}
            onChange={(e) => setDecisionNote(e.target.value)}
            placeholder={
              pendingDecision?.action === 'APPROVE'
                ? 'e.g. Verified directly over phone with mother'
                : 'e.g. Caller impersonating police on WhatsApp'
            }
            className="w-full qh-surface-secondary rounded-lg px-3 py-2 text-sm text-[var(--qh-text)]"
          />
        </div>
      </ConfirmDialog>

      {/* Simulated Call Payer Modal */}
      {simCallTx && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="qh-surface w-full max-w-md rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 text-[#4388F5]">
                <PhoneCall className="w-5 h-5" />
                <h3 className="font-display text-base font-bold text-[var(--qh-text)]">
                  Simulated Independent Verification Call
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSimCallTx(null)}
                className="p-1.5 rounded-lg text-[var(--qh-text-muted)] hover:bg-slate-500/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="qh-surface-secondary rounded-xl p-4 space-y-2 text-xs">
              <p className="font-semibold text-sm text-[var(--qh-text)]">
                Calling {simCallTx.payerName} (Demo Simulation)
              </p>
              <p className="text-[var(--qh-text-muted)]">
                Ask these verification questions before deciding:
              </p>
              <ul className="space-y-1 text-[var(--qh-text)] pt-1">
                <li>1. Are you currently on another call or sharing your screen?</li>
                <li>2. Did someone threaten legal action or promise guaranteed returns?</li>
                <li>3. Do you personally know {simCallTx.recipientName}?</li>
              </ul>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setSimCallTx(null)}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#16C7B7] text-slate-950"
              >
                End Simulated Call
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
