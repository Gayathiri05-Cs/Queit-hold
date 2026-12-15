import React, { useEffect, useState } from 'react';
import { Clock, ShieldCheck, UserCheck, UserX } from 'lucide-react';
import { apiClient } from '../api/client';
import { useQuietHold } from '../context/QuietHoldContext';
import { formatCountdownMMSS, formatISTDateTime, getRemainingSeconds } from '../utils/formatters';

export const TrustedContactsPage: React.FC = () => {
  const { snapshot, currentRole, refreshDashboard, addToast, tickMs } = useQuietHold();

  const tc = snapshot?.trustedContact;
  const [name, setName] = useState(tc?.name || 'Priya');
  const [relationship, setRelationship] = useState(tc?.relationship || 'Daughter');
  const [phone, setPhone] = useState(tc?.phoneMasked || '+91 ••••• •4821');
  const [holdTimeoutMinutes, setHoldTimeoutMinutes] = useState(tc?.holdTimeoutMinutes || 60);
  const [cooldownAccelerated, setCooldownAccelerated] = useState(
    tc?.cooldownDemoAccelerated ?? true
  );
  const [saving, setSaving] = useState(false);

  void tickMs;

  useEffect(() => {
    if (tc) {
      setName(tc.name);
      setRelationship(tc.relationship);
      setPhone(tc.phoneMasked);
      setHoldTimeoutMinutes(tc.holdTimeoutMinutes);
      setCooldownAccelerated(tc.cooldownDemoAccelerated);
    }
  }, [tc]);

  if (!tc) return null;

  const isPayer = currentRole === 'PAYER';
  const pending = tc.pendingChange;
  const pendingRemaining = pending ? getRemainingSeconds(pending.effectiveAt) : 0;

  const handleSave = async (action: 'EDIT' | 'REMOVE') => {
    setSaving(true);
    try {
      await apiClient.updateTrustedContact({
        action,
        name,
        relationship,
        phone,
        holdTimeoutMinutes,
        cooldownDemoAccelerated: cooldownAccelerated,
      });
      await refreshDashboard();
      addToast({
        title: action === 'REMOVE' ? 'Removal Queued' : 'Settings Updated',
        message:
          action === 'REMOVE' || name !== tc.name || relationship !== tc.relationship
            ? cooldownAccelerated
              ? 'Change queued for 15s accelerated demo cooldown (real policy: 24 hours).'
              : 'Change queued for mandatory 24-hour security waiting period.'
            : 'Hold timeout configuration saved.',
        variant: 'info',
      });
    } catch (err) {
      addToast({
        title: 'Update Failed',
        message: err instanceof Error ? err.message : 'Unable to update trusted contact.',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCancelPending = async () => {
    setSaving(true);
    try {
      await apiClient.cancelPendingTrustedContact();
      await refreshDashboard();
      addToast({
        title: 'Pending Change Cancelled',
        message: 'Existing verified trusted contact remains active.',
        variant: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Cancel Failed',
        message: err instanceof Error ? err.message : 'Unable to cancel change.',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Current Verified Trusted Person */}
      <div className="qh-surface rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#16C7B7]/15 text-[#16C7B7] flex items-center justify-center">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 text-xs text-emerald-500 font-semibold">
              <ShieldCheck className="w-4 h-4" />
              <span>{tc.verified ? 'Verified Trusted Contact' : 'Unverified'}</span>
              <span aria-hidden="true">·</span>
              <span>{tc.connected ? 'Connected' : 'Disconnected'}</span>
            </div>
            <h2 className="font-display text-xl font-bold text-[var(--qh-text)] mt-0.5">
              {tc.name} ({tc.relationship})
            </h2>
            <p className="text-xs text-[var(--qh-text-muted)] mt-0.5 font-mono">
              {tc.phoneMasked} · Hold Policy: {tc.holdTimeoutMinutes} minutes · Updated{' '}
              {formatISTDateTime(tc.updatedAt)}
            </p>
          </div>
        </div>
      </div>

      {/* Security Waiting Period Explanation */}
      <div className="qh-surface-secondary rounded-2xl p-5 flex items-start gap-3">
        <Clock className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
        <div className="text-sm space-y-1">
          <p className="font-semibold text-[var(--qh-text)]">
            24-Hour Security Waiting Period Policy
          </p>
          <p className="text-xs text-[var(--qh-text-muted)] leading-relaxed">
            This delay helps prevent a fraudster from replacing your trusted contact during an
            ongoing scam. Unverified contacts can never approve or release a held payment.
          </p>
        </div>
      </div>

      {/* Pending Cooldown Banner */}
      {pending && (
        <div className="qh-surface rounded-2xl p-5 border border-amber-500/40 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs font-semibold text-amber-500">
              PENDING CONFIGURATION CHANGE
            </span>
            <h3 className="font-display text-base font-bold text-[var(--qh-text)] mt-0.5">
              {pending.action}: {pending.name} ({pending.relationship})
            </h3>
            <p className="text-xs text-[var(--qh-text-muted)] mt-1">
              Activates in{' '}
              <strong className="font-mono text-[var(--qh-text)]">
                {formatCountdownMMSS(pendingRemaining)}
              </strong>{' '}
              ({tc.cooldownDemoAccelerated ? '15s Demo Acceleration' : '24h Real Policy'})
            </p>
          </div>
          {isPayer && (
            <button
              type="button"
              disabled={saving}
              onClick={handleCancelPending}
              className="px-4 py-2 rounded-lg text-xs font-semibold border border-[var(--qh-border)] hover:bg-slate-500/10"
            >
              Cancel Pending Change
            </button>
          )}
        </div>
      )}

      {/* Edit / Manage Form */}
      <div className="qh-surface rounded-2xl p-6 space-y-5">
        <h3 className="font-display text-lg font-bold text-[var(--qh-text)]">
          Manage Trusted Contact & Hold Policy
        </h3>

        {!isPayer && (
          <p className="text-xs text-amber-500">
            Switch to Payer role (Lakshmi) to modify trusted contact settings.
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[var(--qh-text-muted)] mb-1.5">
              Trusted Person Name
            </label>
            <input
              type="text"
              disabled={!isPayer}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full qh-surface-secondary rounded-lg px-3.5 py-2.5 text-sm text-[var(--qh-text)] disabled:opacity-60"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--qh-text-muted)] mb-1.5">
              Relationship
            </label>
            <input
              type="text"
              disabled={!isPayer}
              value={relationship}
              onChange={(e) => setRelationship(e.target.value)}
              className="w-full qh-surface-secondary rounded-lg px-3.5 py-2.5 text-sm text-[var(--qh-text)] disabled:opacity-60"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--qh-text-muted)] mb-1.5">
              Verified Mobile Number
            </label>
            <input
              type="text"
              disabled={!isPayer}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full qh-surface-secondary rounded-lg px-3.5 py-2.5 font-mono text-sm text-[var(--qh-text)] disabled:opacity-60"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--qh-text-muted)] mb-1.5">
              Policy Hold Timeout (Minutes)
            </label>
            <input
              type="number"
              min={5}
              max={180}
              disabled={!isPayer}
              value={holdTimeoutMinutes}
              onChange={(e) => setHoldTimeoutMinutes(Number(e.target.value))}
              className="w-full qh-surface-secondary rounded-lg px-3.5 py-2.5 font-mono text-sm text-[var(--qh-text)] disabled:opacity-60"
            />
          </div>
        </div>

        <label className="flex items-center justify-between qh-surface-secondary rounded-xl p-4 cursor-pointer">
          <div>
            <p className="text-sm font-semibold text-[var(--qh-text)]">
              Accelerated Demo Waiting Period (15 seconds)
            </p>
            <p className="text-xs text-[var(--qh-text-muted)]">
              Demo simulation only. Real policy enforces a strict 24-hour cooling-off period.
            </p>
          </div>
          <input
            type="checkbox"
            disabled={!isPayer}
            checked={cooldownAccelerated}
            onChange={(e) => setCooldownAccelerated(e.target.checked)}
            className="w-4 h-4 accent-[#16C7B7]"
          />
        </label>

        {isPayer && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('REMOVE')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border border-red-500/30 text-red-500 hover:bg-red-500/10"
            >
              <UserX className="w-4 h-4" />
              <span>Remove Trusted Contact</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('EDIT')}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#16C7B7] hover:bg-[#13b0a2] text-slate-950"
            >
              {saving ? 'Saving...' : 'Save Trusted Contact Settings'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
