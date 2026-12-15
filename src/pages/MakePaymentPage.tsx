import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  Info,
  Monitor,
  PhoneCall,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { AccountKeypad, type KeypadTelemetry } from '../components/AccountKeypad';
import { RiskMeter } from '../components/RiskMeter';
import { RiskTag, StatusTag } from '../components/StatusBadge';
import { useQuietHold } from '../context/QuietHoldContext';
import type {
  BehaviouralSignals,
  CallType,
  RecipientCategory,
  RiskAssessment,
  Transaction,
} from '../types/quiethold';
import { formatINR } from '../utils/formatters';

const CATEGORIES: RecipientCategory[] = [
  'Family',
  'Healthcare',
  'Utilities',
  'Merchant',
  'Investment',
  'Government / Legal',
  'Individual',
];

export const MakePaymentPage: React.FC = () => {
  const {
    snapshot,
    activePreset,
    clearPreset,
    refreshDashboard,
    addToast,
    switchRole,
    setActiveModule,
    guidedDemoActive,
    setGuidedDemoStep,
  } = useQuietHold();

  const [recipientMode, setRecipientMode] = useState<'EXISTING' | 'NEW'>('EXISTING');
  const [selectedRecipientId, setSelectedRecipientId] = useState<string>('rec-ananya');
  const [recipientName, setRecipientName] = useState('Ananya Sharma');
  const [ifsc, setIfsc] = useState('HDFC0000240');
  const [category, setCategory] = useState<RecipientCategory>('Family');
  const [amountStr, setAmountStr] = useState('15000');
  const [description, setDescription] = useState('Monthly family support');

  const [keypad, setKeypad] = useState<KeypadTelemetry>({
    value: '50100239481209',
    keystrokeTimings: [140, 150, 138, 145, 132, 148, 140],
    typingBurstCount: 1,
    typingPauseDurationMs: 0,
    maxPauseMs: 150,
    typingCorrections: 0,
    pastedDetected: false,
    typingMode: 'NORMAL',
  });

  // Simulated device signals (clearly marked as simulated for web demo)
  const [callActive, setCallActive] = useState(false);
  const [callType, setCallType] = useState<CallType>('NONE');
  const [screenSharing, setScreenSharing] = useState(false);
  const [rapidInitiation, setRapidInitiation] = useState(false);
  const [repeatedAttempts, setRepeatedAttempts] = useState(false);
  const [unusualRecipientBehaviour, setUnusualRecipientBehaviour] = useState(false);

  const [showSummary, setShowSummary] = useState(false);
  const [showRiskModal, setShowRiskModal] = useState(false);
  const [liveAssessment, setLiveAssessment] = useState<RiskAssessment | null>(null);
  const [submittedTx, setSubmittedTx] = useState<Transaction | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState(() => `PAY-${Date.now()}`);
  const [formError, setFormError] = useState<string | null>(null);

  const savedRecipients = snapshot?.savedRecipients || [];
  const availableBalance = snapshot?.payerProfile.availableBalance ?? 850000;
  const usualAverage = snapshot?.payerProfile.averageTransactionAmount ?? 40000;

  // Apply Scenario A or Scenario B presets when triggered
  useEffect(() => {
    if (!activePreset) return;
    setSubmittedTx(null);
    setShowSummary(false);
    setFormError(null);
    setIdempotencyKey(`PAY-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);

    if (activePreset === 'SCENARIO_A_NORMAL') {
      setRecipientMode('EXISTING');
      setSelectedRecipientId('rec-ananya');
      setRecipientName('Ananya Sharma');
      setIfsc('HDFC0000240');
      setCategory('Family');
      setAmountStr('15000');
      setDescription('Monthly family support');
      setKeypad({
        value: '50100239481209',
        keystrokeTimings: [135, 142, 128, 150, 138, 145, 132, 148, 140],
        typingBurstCount: 1,
        typingPauseDurationMs: 0,
        maxPauseMs: 150,
        typingCorrections: 0,
        pastedDetected: false,
        typingMode: 'NORMAL',
      });
      setCallActive(false);
      setCallType('NONE');
      setScreenSharing(false);
      setRapidInitiation(false);
      setRepeatedAttempts(false);
      setUnusualRecipientBehaviour(false);
    } else if (activePreset === 'SCENARIO_B_COACHED') {
      setRecipientMode('NEW');
      setSelectedRecipientId('');
      setRecipientName('Verification Escrow Account');
      setIfsc('SBIN0004102');
      setCategory('Government / Legal');
      setAmountStr('480000');
      setDescription('Urgent compliance deposit');
      setKeypad({
        value: '44901827361190',
        keystrokeTimings: [175, 160, 190, 1850, 170, 180, 165, 2100, 195, 160, 1750, 185, 170],
        typingBurstCount: 4,
        typingPauseDurationMs: 5700,
        maxPauseMs: 2100,
        typingCorrections: 2,
        pastedDetected: false,
        typingMode: 'DICTATED',
      });
      setCallActive(true);
      setCallType('CELLULAR');
      setScreenSharing(true);
      setRapidInitiation(false);
      setRepeatedAttempts(false);
      setUnusualRecipientBehaviour(false);
    }
    clearPreset();
  }, [activePreset, clearPreset]);

  const selectSavedRecipient = (id: string) => {
    setSelectedRecipientId(id);
    const rec = savedRecipients.find((r) => r.id === id);
    if (rec) {
      setRecipientName(rec.name);
      setIfsc(rec.ifsc);
      setCategory(rec.category);
      setKeypad((prev) => ({
        ...prev,
        value: rec.accountNumber,
        typingMode: 'NORMAL',
        typingBurstCount: 1,
        maxPauseMs: 150,
      }));
    }
  };

  const amountNum = Number(amountStr) || 0;

  const signalsPayload: BehaviouralSignals = useMemo(
    () => ({
      callActive,
      callType: callActive ? (callType === 'NONE' ? 'CELLULAR' : callType) : 'NONE',
      callStateAvailable: callActive,
      screenSharing,
      screenSharingSource: 'SIMULATED_SWITCH',
      newPayee: recipientMode === 'NEW',
      amount: amountNum,
      usualAverageAmount: usualAverage,
      amountRatio: Number((amountNum / Math.max(1, usualAverage)).toFixed(2)),
      typingBurstCount: keypad.typingBurstCount,
      typingPauseDurationMs: keypad.typingPauseDurationMs,
      maxPauseMs: keypad.maxPauseMs,
      typingCorrections: keypad.typingCorrections,
      pastedDetected: keypad.pastedDetected,
      keystrokeTimings: keypad.keystrokeTimings,
      typingMode: keypad.typingMode,
      rapidInitiation,
      repeatedAttempts,
      unusualRecipientBehaviour,
    }),
    [
      callActive,
      callType,
      screenSharing,
      recipientMode,
      amountNum,
      usualAverage,
      keypad,
      rapidInitiation,
      repeatedAttempts,
      unusualRecipientBehaviour,
    ]
  );

  // Live preview risk score from server risk engine
  useEffect(() => {
    let active = true;
    apiClient
      .previewRisk({
        signals: signalsPayload,
        amount: amountNum,
        isNewRecipient: recipientMode === 'NEW',
        recipientCategory: category,
      })
      .then((assessment) => {
        if (active) setLiveAssessment(assessment);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [signalsPayload, amountNum, recipientMode, category]);

  const validateForm = (): string | null => {
    if (recipientName.trim().length < 2) return 'Enter a valid recipient name.';
    if (!/^\d{9,18}$/.test(keypad.value)) {
      return 'Account number must be 9 to 18 digits (use the in-app keypad).';
    }
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc.trim().toUpperCase())) {
      return 'Enter a valid 11-character IFSC code (e.g. HDFC0000240).';
    }
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      return 'Enter a positive INR payment amount.';
    }
    if (amountNum > availableBalance) {
      return `Insufficient available balance (${formatINR(availableBalance)}).`;
    }
    if (description.trim().length < 2) {
      return 'Provide a brief payment description.';
    }
    return null;
  };

  const handleReviewSummary = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateForm();
    if (err) {
      setFormError(err);
      return;
    }
    setFormError(null);
    setShowSummary(true);
  };

  const handleContinueSecurely = async () => {
    if (isSubmitting) return;
    const err = validateForm();
    if (err) {
      setFormError(err);
      return;
    }
    setIsSubmitting(true);
    try {
      const tx = await apiClient.initiatePayment({
        recipientId: recipientMode === 'EXISTING' ? selectedRecipientId : undefined,
        recipientName: recipientName.trim(),
        recipientAccount: keypad.value,
        recipientIfsc: ifsc.trim().toUpperCase(),
        recipientCategory: category,
        isNewRecipient: recipientMode === 'NEW',
        amount: amountNum,
        description: description.trim(),
        idempotencyKey,
        signals: signalsPayload,
      });

      setSubmittedTx(tx);
      setShowSummary(false);
      await refreshDashboard();

      if (guidedDemoActive && tx.status === 'ON_HOLD') {
        setGuidedDemoStep(2);
      }

      addToast({
        title: tx.status === 'ON_HOLD' ? 'Submitted' : `Payment ${tx.payerFacingStatus}`,
        message: tx.payerFacingMessage,
        variant: tx.status === 'COMPLETED' ? 'success' : 'info',
      });
    } catch (error) {
      addToast({
        title: 'Payment Validation Failed',
        message: error instanceof Error ? error.message : 'Unable to submit payment.',
        variant: 'error',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMediumConfirm = async (action: 'PROCEED' | 'CANCEL') => {
    if (!submittedTx) return;
    setIsSubmitting(true);
    try {
      const updated = await apiClient.confirmMediumReview(submittedTx.id, action);
      setSubmittedTx(updated);
      await refreshDashboard();
      addToast({
        title: action === 'PROCEED' ? 'Payment Completed' : 'Payment Cancelled',
        message: updated.payerFacingMessage,
        variant: action === 'PROCEED' ? 'success' : 'info',
      });
    } catch (error) {
      addToast({
        title: 'Action Failed',
        message: error instanceof Error ? error.message : 'Unable to process decision.',
        variant: 'error',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const startAnotherPayment = () => {
    setSubmittedTx(null);
    setShowSummary(false);
    setIdempotencyKey(`PAY-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  };

  // Post-Submission Result View
  if (submittedTx) {
    const isQuietHold = submittedTx.status === 'ON_HOLD';
    const isMediumReview = submittedTx.status === 'REVIEW_REQUIRED';

    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="qh-surface rounded-2xl p-8 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#16C7B7]/15 text-[#16C7B7] flex items-center justify-center">
            {isMediumReview ? (
              <AlertTriangle className="w-7 h-7 text-amber-500" />
            ) : (
              <CheckCircle2 className="w-7 h-7" />
            )}
          </div>

          <h2 className="font-display text-2xl font-bold text-[var(--qh-text)]">
            {isQuietHold ? 'Submitted' : submittedTx.payerFacingStatus}
          </h2>

          <p className="text-sm text-[var(--qh-text-muted)] max-w-md mx-auto leading-relaxed">
            {isQuietHold
              ? 'Your payment is being processed. You will receive an update when it is complete.'
              : submittedTx.payerFacingMessage}
          </p>

          <div className="qh-surface-secondary rounded-xl p-4 grid grid-cols-2 gap-4 text-left text-xs mt-4">
            <div>
              <span className="text-[var(--qh-text-muted)]">Transaction Reference</span>
              <p className="font-mono font-semibold text-[var(--qh-text)] mt-0.5">
                {submittedTx.id}
              </p>
            </div>
            <div>
              <span className="text-[var(--qh-text-muted)]">Amount</span>
              <p className="font-mono font-semibold text-[var(--qh-text)] mt-0.5">
                {formatINR(submittedTx.amount)}
              </p>
            </div>
            <div>
              <span className="text-[var(--qh-text-muted)]">Recipient</span>
              <p className="font-medium text-[var(--qh-text)] mt-0.5">
                {submittedTx.recipientName}
              </p>
            </div>
            <div>
              <span className="text-[var(--qh-text-muted)]">Status</span>
              <div className="mt-1">
                <StatusTag
                  status={submittedTx.status}
                  payerLabel={isQuietHold ? 'Submitted' : undefined}
                />
              </div>
            </div>
          </div>

          {/* Medium-Risk Interactive Confirmation */}
          {isMediumReview && (
            <div className="pt-4 space-y-3 border-t border-[var(--qh-border)]">
              <p className="text-xs text-[var(--qh-text-muted)]">
                Security Check (Medium Risk {submittedTx.riskAssessment.score}/100): Please confirm
                you are initiating this transfer independently without anyone instructing you over a call.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleMediumConfirm('CANCEL')}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold border border-[var(--qh-border)] hover:bg-slate-500/10"
                >
                  Cancel & Return Funds
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleMediumConfirm('PROCEED')}
                  className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-[#16C7B7] text-slate-950"
                >
                  Confirm Voluntary Payment
                </button>
              </div>
            </div>
          )}

          <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={startAnotherPayment}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold border border-[var(--qh-border)] hover:bg-slate-500/10"
            >
              Make Another Payment
            </button>
            <button
              type="button"
              onClick={() => setActiveModule('overview')}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#4388F5] text-white"
            >
              Return to Overview
            </button>
          </div>
        </div>

        {/* Hackathon Judge Helper Banner (clearly separated from Payer screen) */}
        {isQuietHold && (
          <div className="qh-surface-secondary rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-[var(--qh-text-muted)]">
              <Info className="w-4 h-4 text-[#16C7B7] shrink-0" />
              <span>
                <strong>Judge Demo Note:</strong> Quiet Hold activated behind neutral UI. Switch to
                Priya to approve or reject.
              </span>
            </div>
            <button
              type="button"
              onClick={() => switchRole('TRUSTED_PERSON', 'active-holds')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold bg-[#16C7B7] text-slate-950"
            >
              <span>Switch to Priya</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Quick Scenario Strip */}
      <div className="qh-surface rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-[var(--qh-text-muted)]">
          Available Balance:{' '}
          <strong className="font-mono text-sm text-[var(--qh-text)]">
            {formatINR(availableBalance)}
          </strong>{' '}
          · Usual Avg:{' '}
          <strong className="font-mono text-[var(--qh-text)]">
            {formatINR(usualAverage)}
          </strong>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setRecipientMode('EXISTING');
              selectSavedRecipient('rec-ananya');
              setAmountStr('15000');
              setDescription('Monthly family support');
              setCallActive(false);
              setCallType('NONE');
              setScreenSharing(false);
              setRapidInitiation(false);
              setRepeatedAttempts(false);
              setUnusualRecipientBehaviour(false);
            }}
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-500/10 text-emerald-600 dark:text-[#22C58B] hover:bg-emerald-500/20"
          >
            Load Scenario A (Normal)
          </button>
          <button
            type="button"
            onClick={() => {
              setRecipientMode('NEW');
              setSelectedRecipientId('');
              setRecipientName('Verification Escrow Account');
              setIfsc('SBIN0004102');
              setCategory('Government / Legal');
              setAmountStr('480000');
              setDescription('Urgent compliance deposit');
              setKeypad({
                value: '44901827361190',
                keystrokeTimings: [175, 160, 190, 1850, 170, 180, 165, 2100, 195, 160, 1750, 185, 170],
                typingBurstCount: 4,
                typingPauseDurationMs: 5700,
                maxPauseMs: 2100,
                typingCorrections: 2,
                pastedDetected: false,
                typingMode: 'DICTATED',
              });
              setCallActive(true);
              setCallType('CELLULAR');
              setScreenSharing(true);
              setRapidInitiation(false);
              setRepeatedAttempts(false);
              setUnusualRecipientBehaviour(false);
            }}
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-red-500/10 text-red-600 dark:text-[#F06464] hover:bg-red-500/20"
          >
            Load Scenario B (Coached)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Payment Form + In-App Keypad */}
        <form onSubmit={handleReviewSummary} className="lg:col-span-7 qh-surface rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-[var(--qh-text)]">
              Transfer Details
            </h2>
            <div className="flex items-center p-1 rounded-lg qh-surface-secondary">
              <button
                type="button"
                onClick={() => {
                  setRecipientMode('EXISTING');
                  selectSavedRecipient(selectedRecipientId || 'rec-ananya');
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  recipientMode === 'EXISTING'
                    ? 'bg-[#16C7B7] text-slate-950'
                    : 'text-[var(--qh-text-muted)]'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Existing Recipient</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRecipientMode('NEW');
                  setSelectedRecipientId('');
                  setRecipientName('');
                  setIfsc('');
                  setCategory('Individual');
                  setKeypad((prev) => ({ ...prev, value: '', keystrokeTimings: [] }));
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  recipientMode === 'NEW'
                    ? 'bg-[#16C7B7] text-slate-950'
                    : 'text-[var(--qh-text-muted)]'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>New Recipient</span>
              </button>
            </div>
          </div>

          {recipientMode === 'EXISTING' && (
            <div>
              <label className="block text-xs font-medium text-[var(--qh-text-muted)] mb-1.5">
                Saved Contacts
              </label>
              <select
                value={selectedRecipientId}
                onChange={(e) => selectSavedRecipient(e.target.value)}
                className="w-full qh-surface-secondary rounded-lg px-3.5 py-2.5 text-sm text-[var(--qh-text)]"
              >
                {savedRecipients.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} · {r.bankName} ({r.accountMasked})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[var(--qh-text-muted)] mb-1.5">
                Recipient Name
              </label>
              <input
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="e.g. Ananya Sharma"
                required
                className="w-full qh-surface-secondary rounded-lg px-3.5 py-2.5 text-sm text-[var(--qh-text)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--qh-text-muted)] mb-1.5">
                IFSC Code
              </label>
              <input
                type="text"
                value={ifsc}
                onChange={(e) => setIfsc(e.target.value.toUpperCase())}
                placeholder="e.g. HDFC0000240"
                maxLength={11}
                required
                className="w-full qh-surface-secondary rounded-lg px-3.5 py-2.5 font-mono text-sm text-[var(--qh-text)]"
              />
            </div>
          </div>

          <AccountKeypad telemetry={keypad} onChange={setKeypad} />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[var(--qh-text-muted)] mb-1.5">
                Amount (INR)
              </label>
              <input
                type="number"
                min={1}
                step={1}
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="e.g. 15000"
                required
                className="w-full qh-surface-secondary rounded-lg px-3.5 py-2.5 font-mono text-base font-semibold text-[var(--qh-text)]"
              />
              <span className="text-[11px] text-[var(--qh-text-muted)] mt-1 block font-mono">
                {formatINR(amountNum)} ({signalsPayload.amountRatio}x usual average)
              </span>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--qh-text-muted)] mb-1.5">
                Recipient Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as RecipientCategory)}
                className="w-full qh-surface-secondary rounded-lg px-3.5 py-2.5 text-sm text-[var(--qh-text)]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--qh-text-muted)] mb-1.5">
              Payment Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Purpose of transfer..."
              maxLength={140}
              required
              className="w-full qh-surface-secondary rounded-lg px-3.5 py-2.5 text-sm text-[var(--qh-text)]"
            />
          </div>

          {formError && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-500">
              {formError}
            </div>
          )}

          {!showSummary ? (
            <button
              type="submit"
              className="w-full py-3 rounded-xl text-sm font-semibold bg-[#16C7B7] hover:bg-[#13b0a2] text-slate-950 transition-colors"
            >
              Review Transaction Summary
            </button>
          ) : (
            <div className="qh-surface-secondary rounded-xl p-5 space-y-4 border border-[#16C7B7]/40">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-[var(--qh-text)]">
                  Confirm Payment Summary
                </h3>
                <button
                  type="button"
                  onClick={() => setShowSummary(false)}
                  className="text-xs text-[var(--qh-text-muted)] hover:text-[var(--qh-text)]"
                >
                  Edit Details
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-[var(--qh-text-muted)]">Recipient</span>
                  <p className="font-semibold text-[var(--qh-text)]">{recipientName}</p>
                </div>
                <div>
                  <span className="text-[var(--qh-text-muted)]">Account / IFSC</span>
                  <p className="font-mono text-[var(--qh-text)]">
                    XXXX {keypad.value.slice(-4)} · {ifsc}
                  </p>
                </div>
                <div>
                  <span className="text-[var(--qh-text-muted)]">Amount</span>
                  <p className="font-mono text-base font-bold text-[var(--qh-text)]">
                    {formatINR(amountNum)}
                  </p>
                </div>
                <div>
                  <span className="text-[var(--qh-text-muted)]">Payment Switch</span>
                  <p className="text-[var(--qh-text)]">Simulated Bank Switch</p>
                </div>
              </div>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleContinueSecurely}
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold bg-[#16C7B7] hover:bg-[#13b0a2] text-slate-950 transition-colors disabled:opacity-60"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{isSubmitting ? 'Evaluating & Submitting...' : 'Continue Securely'}</span>
              </button>
            </div>
          )}
        </form>

        {/* Right: Behavioural Signal Simulator & Live Judge Risk Preview */}
        <div className="lg:col-span-5 space-y-5">
          <div className="qh-surface rounded-2xl p-6 space-y-4">
            <div>
              <h3 className="font-display text-base font-bold text-[var(--qh-text)]">
                Behavioural Signal Controls
              </h3>
              <p className="text-xs text-[var(--qh-text-muted)] mt-1">
                Browsers cannot read Android call state or system screen-recording flags. Toggle
                explicit simulated device signals below to test QuietHold.
              </p>
            </div>

            {/* Call Activity Simulation */}
            <div className="qh-surface-secondary rounded-xl p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-[var(--qh-text)]">
                  <PhoneCall className="w-4 h-4 text-[#4388F5]" />
                  <span>Call Activity</span>
                </div>
                <span className="text-[11px] text-[var(--qh-text-muted)]">
                  Simulated Device Signal
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { label: 'No Call', active: false, type: 'NONE' },
                    { label: 'Phone Call', active: true, type: 'CELLULAR' },
                    { label: 'Internet Call', active: true, type: 'VOIP_SIMULATED' },
                  ] as const
                ).map((opt) => {
                  const selected =
                    callActive === opt.active && (!opt.active || callType === opt.type);
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => {
                        setCallActive(opt.active);
                        setCallType(opt.type);
                      }}
                      className={`px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                        selected
                          ? 'bg-[#4388F5] text-white'
                          : 'border border-[var(--qh-border)] text-[var(--qh-text-muted)] hover:text-[var(--qh-text)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Screen Sharing Simulation */}
            <div className="qh-surface-secondary rounded-xl p-4 flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-[var(--qh-text)]">
                  <Monitor className="w-4 h-4 text-[#9275F5]" />
                  <span>Screen Sharing Active</span>
                </div>
                <p className="text-[11px] text-[var(--qh-text-muted)] mt-0.5">
                  Simulated Device Signal (Android 15 API on mobile)
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={screenSharing}
                onClick={() => setScreenSharing((v) => !v)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  screenSharing
                    ? 'bg-[#F06464] text-white'
                    : 'border border-[var(--qh-border)] text-[var(--qh-text-muted)]'
                }`}
              >
                {screenSharing ? 'ON' : 'OFF'}
              </button>
            </div>

            {/* Optional Context Signals */}
            <div className="space-y-2 pt-1">
              <p className="text-xs font-semibold text-[var(--qh-text-muted)]">
                Optional Context Signals (Real App Inputs)
              </p>
              <label className="flex items-center justify-between text-xs py-1.5 cursor-pointer">
                <span className="text-[var(--qh-text)]">Rapid payment initiation</span>
                <input
                  type="checkbox"
                  checked={rapidInitiation}
                  onChange={(e) => setRapidInitiation(e.target.checked)}
                  className="w-4 h-4 accent-[#16C7B7]"
                />
              </label>
              <label className="flex items-center justify-between text-xs py-1.5 cursor-pointer">
                <span className="text-[var(--qh-text)]">Repeated transaction attempts</span>
                <input
                  type="checkbox"
                  checked={repeatedAttempts}
                  onChange={(e) => setRepeatedAttempts(e.target.checked)}
                  className="w-4 h-4 accent-[#16C7B7]"
                />
              </label>
              <label className="flex items-center justify-between text-xs py-1.5 cursor-pointer">
                <span className="text-[var(--qh-text)]">Unusual recipient behaviour</span>
                <input
                  type="checkbox"
                  checked={unusualRecipientBehaviour}
                  onChange={(e) => setUnusualRecipientBehaviour(e.target.checked)}
                  className="w-4 h-4 accent-[#16C7B7]"
                />
              </label>
            </div>
          </div>

          {/* Live Risk Engine Telemetry (Demo Judge Preview) */}
          {liveAssessment && (
            <div className="qh-surface rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-medium text-[#16C7B7]">
                    Live Risk Engine Preview (Hidden from Coerced Payer)
                  </span>
                  <h3 className="font-display text-base font-bold text-[var(--qh-text)]">
                    Real-Time Assessment
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRiskModal((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--qh-border)] hover:bg-slate-500/10"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{showRiskModal ? 'Hide Analysis' : 'View Risk Analysis'}</span>
                </button>
              </div>

              <div className="flex items-center gap-5">
                <RiskMeter
                  score={liveAssessment.score}
                  classification={liveAssessment.classification}
                  size={120}
                />
                <div className="space-y-2 flex-1 min-w-0">
                  <RiskTag classification={liveAssessment.classification} />
                  <p className="text-xs text-[var(--qh-text-muted)] leading-relaxed">
                    Action:{' '}
                    <strong className="text-[var(--qh-text)]">
                      {liveAssessment.recommendedAction === 'QUIET_HOLD'
                        ? 'Initiate Quiet Hold & Notify Priya'
                        : liveAssessment.recommendedAction === 'SECURITY_REVIEW'
                          ? 'Additional Payer Confirmation'
                          : 'Settle via Simulated Switch'}
                    </strong>
                  </p>
                </div>
              </div>

              {showRiskModal && (
                <div className="pt-3 border-t border-[var(--qh-border)] space-y-2">
                  {liveAssessment.factors.map((f) => (
                    <div
                      key={f.id}
                      className="flex items-center justify-between gap-2 text-xs py-1"
                    >
                      <span className="text-[var(--qh-text-muted)]">
                        {f.label} ({f.source === 'REAL_APP_INPUT' ? 'Real Input' : 'Simulated'})
                      </span>
                      <span
                        className={`font-mono font-semibold ${
                          f.points > 0 ? 'text-amber-500' : 'text-[var(--qh-text-muted)]'
                        }`}
                      >
                        +{f.points} / {f.weight}
                      </span>
                    </div>
                  ))}
                  <p className="text-[11px] text-[var(--qh-text-muted)] pt-2">
                    Weights are initial demonstration parameters, not clinically validated thresholds.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
