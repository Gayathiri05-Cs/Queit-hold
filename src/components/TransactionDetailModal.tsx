import React, { useState } from 'react';
import { CheckCircle2, Clock, Shield, UserCheck, X } from 'lucide-react';
import { apiClient } from '../api/client';
import { useQuietHold } from '../context/QuietHoldContext';
import type { Transaction } from '../types/quiethold';
import {
  formatCountdownMMSS,
  formatINR,
  formatISTDateTime,
  getRemainingSeconds,
} from '../utils/formatters';
import { RiskMeter } from './RiskMeter';
import { RiskTag, StatusTag } from './StatusBadge';

export const TransactionDetailModal: React.FC = () => {
  const {
    selectedTransaction,
    setSelectedTransaction,
    currentRole,
    refreshDashboard,
    addToast,
  } = useQuietHold();

  const [reviewStatus, setReviewStatus] =
    useState<Transaction['bankReviewStatus']>('MONITORING');
  const [reviewNote, setReviewNote] = useState('');
  const [savingReview, setSavingReview] = useState(false);

  if (!selectedTransaction) return null;

  const tx = selectedTransaction;
  const isPayerSilentHold = currentRole === 'PAYER' && tx.status === 'ON_HOLD';
  const remainingSec =
    tx.status === 'ON_HOLD' && tx.holdExpiresAt
      ? getRemainingSeconds(tx.holdExpiresAt)
      : 0;

  const handleSaveBankReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingReview(true);
    try {
      await apiClient.updateBankReview(tx.id, reviewStatus, reviewNote);
      await refreshDashboard();
      addToast({
        title: 'Bank Review Logged',
        message: `Case ${tx.id} updated to ${reviewStatus}.`,
        variant: 'success',
      });
      setReviewNote('');
    } catch (err) {
      addToast({
        title: 'Update Failed',
        message: err instanceof Error ? err.message : 'Unable to save review.',
        variant: 'error',
      });
    } finally {
      setSavingReview(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="qh-surface w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--qh-border)]">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--qh-text-muted)]">
              <span className="font-mono font-semibold text-[var(--qh-text)]">{tx.id}</span>
              <span aria-hidden="true">·</span>
              <span>{formatISTDateTime(tx.createdAt)}</span>
              <span aria-hidden="true">·</span>
              <span>{tx.recipientCategory}</span>
            </div>
            <h2 className="font-display text-xl font-bold mt-1 text-[var(--qh-text)]">
              {formatINR(tx.amount)} to {tx.recipientName}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setSelectedTransaction(null)}
            className="p-2 rounded-lg text-[var(--qh-text-muted)] hover:bg-slate-500/10"
            aria-label="Close transaction details"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status Summary Row */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[var(--qh-border)]">
          <div className="flex flex-wrap items-center gap-3">
            <StatusTag
              status={tx.status}
              payerLabel={isPayerSilentHold ? tx.payerFacingStatus : undefined}
            />
            {!isPayerSilentHold && (
              <RiskTag
                classification={tx.riskAssessment.classification}
                score={tx.riskAssessment.score}
              />
            )}
          </div>
          {tx.status === 'ON_HOLD' && !isPayerSilentHold && (
            <div className="flex items-center gap-2 text-sm font-mono text-amber-500">
              <Clock className="w-4 h-4" />
              <span>Hold expires in {formatCountdownMMSS(remainingSec)}</span>
            </div>
          )}
        </div>

        {/* Payer-safe neutral hold message if viewing as Payer during ON_HOLD */}
        {isPayerSilentHold ? (
          <div className="mt-6 qh-surface-secondary rounded-xl p-5">
            <h3 className="font-display text-base font-semibold text-[var(--qh-text)]">
              {tx.payerFacingStatus}
            </h3>
            <p className="mt-1.5 text-sm text-[var(--qh-text-muted)]">
              {tx.payerFacingMessage}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-[var(--qh-text-muted)]">Recipient Account</span>
                <p className="font-mono font-medium mt-0.5 text-[var(--qh-text)]">
                  {tx.recipientAccountMasked} · {tx.recipientIfsc}
                </p>
              </div>
              <div>
                <span className="text-[var(--qh-text-muted)]">Payment Description</span>
                <p className="font-medium mt-0.5 text-[var(--qh-text)]">{tx.description}</p>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Risk & Signal Breakdown */}
            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6 items-center pb-6 border-b border-[var(--qh-border)]">
              <div className="flex flex-col items-center">
                <RiskMeter
                  score={tx.riskAssessment.score}
                  classification={tx.riskAssessment.classification}
                  size={136}
                />
                <span className="mt-2 text-xs text-[var(--qh-text-muted)]">
                  Engine: {tx.riskAssessment.engineVersion}
                </span>
              </div>
              <div className="md:col-span-2 space-y-2.5">
                <h3 className="text-sm font-semibold text-[var(--qh-text)]">
                  Risk Reasons & Behavioural Factors
                </h3>
                <ul className="space-y-1.5 text-sm text-[var(--qh-text-muted)]">
                  {tx.riskAssessment.reasons.map((reason, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#16C7B7] shrink-0" />
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
                <div className="pt-2 grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  {tx.riskAssessment.factors.map((f) => (
                    <div
                      key={f.id}
                      className="qh-surface-secondary rounded-lg px-3 py-2 flex items-center justify-between gap-2"
                    >
                      <span className="truncate text-[var(--qh-text-muted)]">{f.label}</span>
                      <span
                        className={`font-mono font-semibold ${
                          f.points > 0 ? 'text-amber-500' : 'text-[var(--qh-text-muted)]'
                        }`}
                      >
                        +{f.points}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Keystroke & Telemetry Metadata */}
            <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-4 pb-5 border-b border-[var(--qh-border)] text-xs">
              <div>
                <span className="text-[var(--qh-text-muted)]">Call Signal</span>
                <p className="font-medium mt-0.5 text-[var(--qh-text)]">
                  {tx.signals.callActive ? `Active (${tx.signals.callType})` : 'Inactive'}
                </p>
              </div>
              <div>
                <span className="text-[var(--qh-text-muted)]">Screen Sharing</span>
                <p className="font-medium mt-0.5 text-[var(--qh-text)]">
                  {tx.signals.screenSharing ? 'Detected (Simulated)' : 'Inactive'}
                </p>
              </div>
              <div>
                <span className="text-[var(--qh-text-muted)]">Typing Cadence</span>
                <p className="font-mono font-medium mt-0.5 text-[var(--qh-text)]">
                  {tx.signals.typingBurstCount} bursts · {Math.round(tx.signals.maxPauseMs)}ms max pause
                </p>
              </div>
              <div>
                <span className="text-[var(--qh-text-muted)]">Amount Ratio</span>
                <p className="font-mono font-medium mt-0.5 text-[var(--qh-text)]">
                  {tx.signals.amountRatio}x usual avg
                </p>
              </div>
            </div>

            {/* Trusted Person Decision Summary */}
            {tx.decisionBy && (
              <div className="mt-5 qh-surface-secondary rounded-xl p-4 flex items-start gap-3">
                <UserCheck className="w-5 h-5 text-[#16C7B7] shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-semibold text-[var(--qh-text)]">
                    Decision by {tx.decisionBy} · {tx.status}
                  </p>
                  <p className="text-xs text-[var(--qh-text-muted)] mt-0.5">
                    {formatISTDateTime(tx.decisionAt)}
                  </p>
                  {tx.decisionNote && (
                    <p className="text-xs text-[var(--qh-text)] mt-1.5">{tx.decisionNote}</p>
                  )}
                </div>
              </div>
            )}

            {/* Immutable Audit Timeline */}
            <div className="mt-6">
              <h3 className="text-sm font-semibold text-[var(--qh-text)] mb-3">
                Immutable Transaction & Audit Timeline
              </h3>
              <div className="space-y-3">
                {tx.auditEvents.map((evt) => (
                  <div
                    key={evt.id}
                    className="flex items-start gap-3 text-xs pb-3 border-b border-[var(--qh-border)] last:border-b-0"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#16C7B7] shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-[var(--qh-text)]">
                          {evt.eventType.replace(/_/g, ' ')} · {evt.actorName}
                        </span>
                        <span className="font-mono text-[var(--qh-text-muted)]">
                          {formatISTDateTime(evt.timestamp)}
                        </span>
                      </div>
                      <p className="text-[var(--qh-text-muted)] mt-0.5">{evt.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Bank Admin Review Controls */}
            {currentRole === 'BANK_ADMIN' && (
              <form
                onSubmit={handleSaveBankReview}
                className="mt-6 pt-5 border-t border-[var(--qh-border)] space-y-3"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-[var(--qh-text)]">
                  <Shield className="w-4 h-4 text-[#4388F5]" />
                  <span>Bank Ops Case Review (Current: {tx.bankReviewStatus})</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <select
                    value={reviewStatus}
                    onChange={(e) =>
                      setReviewStatus(e.target.value as Transaction['bankReviewStatus'])
                    }
                    className="qh-surface-secondary rounded-lg px-3 py-2 text-sm text-[var(--qh-text)]"
                  >
                    <option value="MONITORING">MONITORING</option>
                    <option value="CLEARED">CLEARED</option>
                    <option value="ESCALATED">ESCALATED</option>
                  </select>
                  <input
                    type="text"
                    value={reviewNote}
                    onChange={(e) => setReviewNote(e.target.value)}
                    placeholder="Add analyst audit note..."
                    className="sm:col-span-2 qh-surface-secondary rounded-lg px-3 py-2 text-sm text-[var(--qh-text)]"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingReview}
                    className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#4388F5] hover:bg-blue-600 text-white transition-colors"
                  >
                    {savingReview ? 'Saving...' : 'Log Bank Review'}
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
};
