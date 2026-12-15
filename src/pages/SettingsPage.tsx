import React, { useState } from 'react';
import { Clock, Cpu, Database, Moon, RotateCcw, Sun } from 'lucide-react';
import { apiClient } from '../api/client';
import { useQuietHold } from '../context/QuietHoldContext';
import type { DemoSpeedMode } from '../types/quiethold';

export const SettingsPage: React.FC = () => {
  const { snapshot, theme, toggleTheme, refreshDashboard, resetDemoData, addToast } =
    useQuietHold();
  const [saving, setSaving] = useState(false);

  if (!snapshot) return null;

  const { settings } = snapshot;

  const updateSpeed = async (mode: DemoSpeedMode) => {
    setSaving(true);
    try {
      await apiClient.updateSettings({ demoSpeedMode: mode });
      await refreshDashboard();
      addToast({
        title: 'Hold Timer Mode Updated',
        message:
          mode === 'DEMO_60S'
            ? 'Accelerated Demo Timer (60 seconds) active for live judging.'
            : 'Real-Time Policy (60 minutes) active.',
        variant: 'info',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Hold Timer Policy */}
      <div className="qh-surface rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Clock className="w-5 h-5 text-[#16C7B7]" />
          <h2 className="font-display text-lg font-bold text-[var(--qh-text)]">
            Quiet Hold Countdown Policy
          </h2>
        </div>
        <p className="text-xs text-[var(--qh-text-muted)] leading-relaxed">
          In production, held payments wait up to 60 minutes for trusted-person verification before
          safely expiring. For hackathon live demos, use the accelerated 60-second timer to verify
          automatic unblocking without waiting an hour.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            disabled={saving}
            onClick={() => updateSpeed('DEMO_60S')}
            className={`p-4 rounded-xl border text-left transition-colors ${
              settings.demoSpeedMode === 'DEMO_60S'
                ? 'border-[#16C7B7] bg-[#16C7B7]/10'
                : 'border-[var(--qh-border)] qh-surface-secondary'
            }`}
          >
            <p className="font-semibold text-sm text-[var(--qh-text)]">
              Demo Mode: 60 Seconds (Accelerated)
            </p>
            <p className="text-xs text-[var(--qh-text-muted)] mt-1">
              Recommended for hackathon judging to demonstrate expiry & fund release live.
            </p>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => updateSpeed('REALTIME_60M')}
            className={`p-4 rounded-xl border text-left transition-colors ${
              settings.demoSpeedMode === 'REALTIME_60M'
                ? 'border-[#16C7B7] bg-[#16C7B7]/10'
                : 'border-[var(--qh-border)] qh-surface-secondary'
            }`}
          >
            <p className="font-semibold text-sm text-[var(--qh-text)]">
              Real-Time Mode: 60 Minutes
            </p>
            <p className="text-xs text-[var(--qh-text-muted)] mt-1">
              Matches the real QuietHold one-hour verification policy window.
            </p>
          </button>
        </div>
      </div>

      {/* Appearance & Demo Reset */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div className="qh-surface rounded-2xl p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-[var(--qh-text)]">
            Appearance Theme
          </h3>
          <button
            type="button"
            onClick={toggleTheme}
            className="w-full flex items-center justify-between qh-surface-secondary rounded-xl px-4 py-3 text-sm font-medium text-[var(--qh-text)]"
          >
            <span>{theme === 'dark' ? 'Dark Fintech Theme' : 'Light Fintech Theme'}</span>
            {theme === 'dark' ? <Moon className="w-4 h-4 text-[#16C7B7]" /> : <Sun className="w-4 h-4 text-amber-500" />}
          </button>
        </div>

        <div className="qh-surface rounded-2xl p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-[var(--qh-text)]">
            Hackathon Demo Data
          </h3>
          <button
            type="button"
            onClick={resetDemoData}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold border border-[var(--qh-border)] hover:bg-slate-500/10 text-[var(--qh-text)]"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Demo Data Now</span>
          </button>
        </div>
      </div>

      {/* Persistence & ML Architecture Disclosure */}
      <div className="qh-surface rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Database className="w-5 h-5 text-[#4388F5]" />
          <h3 className="font-display text-base font-bold text-[var(--qh-text)]">
            Storage & External Integration Status
          </h3>
        </div>
        <div className="space-y-2 text-xs text-[var(--qh-text-muted)] leading-relaxed">
          <p>
            • <strong>Database Persistence:</strong> Running on the server-side{' '}
            <code className="font-mono text-[var(--qh-text)]">LocalPersistentStore</code>{' '}
            (atomic file-backed JSON with mutex locking in <code>data/quiethold-db.json</code>),
            cleanly separated from production Cloud Firestore so transactions, balances, and
            audit events survive page refreshes.
          </p>
          <p>
            • <strong>External Push Notifications:</strong> Firebase Cloud Messaging is not
            configured in this prototype; live in-app notifications update across Payer, Trusted
            Person, and Bank Admin views.
          </p>
          <p>
            • <strong>Banking Connectivity:</strong> Uses a simulated bank payment switch. No live
            UPI, NPCI, or real bank rails are connected.
          </p>
        </div>

        <div className="pt-3 border-t border-[var(--qh-border)] flex items-start gap-2.5 text-xs text-[var(--qh-text-muted)]">
          <Cpu className="w-4 h-4 text-[#9275F5] shrink-0 mt-0.5" />
          <div>
            <strong className="text-[var(--qh-text)]">Modular ML Readiness:</strong>{' '}
            <code>BaselineWeightedRiskEngine</code> implements the modular{' '}
            <code>RiskEngine</code> interface alongside <code>OnnxRuntimeRiskEngine</code> and a
            synthetic dataset in <code>data/synthetic_coercion_dataset.csv</code> (see{' '}
            <code>docs/ml-architecture.md</code>).
          </div>
        </div>
      </div>
    </div>
  );
};
