import React, { useEffect, useState } from 'react';
import { Lock, Monitor, PhoneCall, Shield, Smartphone } from 'lucide-react';
import { apiClient } from '../api/client';
import { AccountKeypad, type KeypadTelemetry } from '../components/AccountKeypad';
import { RiskMeter } from '../components/RiskMeter';
import { RiskTag } from '../components/StatusBadge';
import type { CallType, RiskAssessment } from '../types/quiethold';
import { formatINR } from '../utils/formatters';

export const RiskDetectionPage: React.FC = () => {
  const [callActive, setCallActive] = useState(true);
  const [callType, setCallType] = useState<CallType>('CELLULAR');
  const [screenSharing, setScreenSharing] = useState(true);
  const [newPayee, setNewPayee] = useState(true);
  const [amount, setAmount] = useState(480000);
  const [keypad, setKeypad] = useState<KeypadTelemetry>({
    value: '44901827361190',
    keystrokeTimings: [175, 160, 190, 1850, 170, 180, 165, 2100, 195, 160, 1750, 185, 170],
    typingBurstCount: 4,
    typingPauseDurationMs: 5700,
    maxPauseMs: 2100,
    typingCorrections: 2,
    pastedDetected: false,
    typingMode: 'DICTATED',
  });
  const [assessment, setAssessment] = useState<RiskAssessment | null>(null);

  useEffect(() => {
    apiClient
      .previewRisk({
        amount,
        isNewRecipient: newPayee,
        recipientCategory: 'Government / Legal',
        signals: {
          callActive,
          callType: callActive ? callType : 'NONE',
          callStateAvailable: callActive,
          screenSharing,
          screenSharingSource: 'SIMULATED_SWITCH',
          newPayee,
          amount,
          usualAverageAmount: 40000,
          amountRatio: Number((amount / 40000).toFixed(2)),
          typingBurstCount: keypad.typingBurstCount,
          typingPauseDurationMs: keypad.typingPauseDurationMs,
          maxPauseMs: keypad.maxPauseMs,
          typingCorrections: keypad.typingCorrections,
          pastedDetected: keypad.pastedDetected,
          keystrokeTimings: keypad.keystrokeTimings,
          typingMode: keypad.typingMode,
          rapidInitiation: false,
          repeatedAttempts: false,
          unusualRecipientBehaviour: false,
        },
      })
      .then(setAssessment)
      .catch(() => {});
  }, [callActive, callType, screenSharing, newPayee, amount, keypad]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Interactive Signal Sandbox */}
        <div className="lg:col-span-7 qh-surface rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="font-display text-xl font-bold text-[var(--qh-text)]">
              Behavioural Signal Detection Sandbox
            </h2>
            <p className="text-sm text-[var(--qh-text-muted)] mt-1">
              Test how real in-app keypad cadence and simulated device signals dynamically
              compute QuietHold’s weighted risk score.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => {
                setCallActive((v) => !v);
                setCallType('CELLULAR');
              }}
              className={`p-4 rounded-xl border text-left transition-colors ${
                callActive
                  ? 'border-[#4388F5] bg-[#4388F5]/10'
                  : 'border-[var(--qh-border)] qh-surface-secondary'
              }`}
            >
              <div className="flex items-center justify-between">
                <PhoneCall className="w-4 h-4 text-[#4388F5]" />
                <span className="text-[11px] text-[var(--qh-text-muted)]">Simulated</span>
              </div>
              <p className="font-semibold text-sm mt-2 text-[var(--qh-text)]">
                Call Active: {callActive ? 'YES (+15)' : 'NO (+0)'}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setScreenSharing((v) => !v)}
              className={`p-4 rounded-xl border text-left transition-colors ${
                screenSharing
                  ? 'border-[#F06464] bg-red-500/10'
                  : 'border-[var(--qh-border)] qh-surface-secondary'
              }`}
            >
              <div className="flex items-center justify-between">
                <Monitor className="w-4 h-4 text-[#F06464]" />
                <span className="text-[11px] text-[var(--qh-text-muted)]">Simulated</span>
              </div>
              <p className="font-semibold text-sm mt-2 text-[var(--qh-text)]">
                Screen Sharing: {screenSharing ? 'YES (+25)' : 'NO (+0)'}
              </p>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div className="qh-surface-secondary rounded-xl p-4">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="text-[var(--qh-text-muted)]">Amount vs ₹40,000 Avg</span>
                <span className="font-mono font-semibold text-[var(--qh-text)]">
                  {formatINR(amount)} ({(amount / 40000).toFixed(1)}x)
                </span>
              </div>
              <input
                type="range"
                min={5000}
                max={600000}
                step={5000}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full accent-[#16C7B7]"
              />
            </div>

            <label className="qh-surface-secondary rounded-xl p-4 flex items-center justify-between cursor-pointer">
              <div>
                <p className="text-sm font-semibold text-[var(--qh-text)]">New Recipient</p>
                <p className="text-xs text-[var(--qh-text-muted)]">Real App Input (+15)</p>
              </div>
              <input
                type="checkbox"
                checked={newPayee}
                onChange={(e) => setNewPayee(e.target.checked)}
                className="w-4 h-4 accent-[#16C7B7]"
              />
            </label>
          </div>

          <AccountKeypad telemetry={keypad} onChange={setKeypad} />
        </div>

        {/* Live Weighted Breakdown */}
        <div className="lg:col-span-5 space-y-6">
          {assessment && (
            <div className="qh-surface rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-[var(--qh-text)]">
                  Weighted Risk Output
                </h3>
                <RiskTag classification={assessment.classification} />
              </div>

              <div className="flex flex-col items-center py-2">
                <RiskMeter
                  score={assessment.score}
                  classification={assessment.classification}
                  size={164}
                />
                {assessment.shadowMlProbability !== undefined && (
                  <p className="mt-3 text-xs text-[var(--qh-text-muted)] font-mono">
                    Shadow Logistic Score (Demo): {assessment.shadowMlProbability}%
                  </p>
                )}
              </div>

              <div className="space-y-2 border-t border-[var(--qh-border)] pt-4">
                {assessment.factors.map((f) => (
                  <div key={f.id} className="flex items-start justify-between gap-3 text-xs py-1">
                    <div>
                      <p className="font-semibold text-[var(--qh-text)]">{f.label}</p>
                      <p className="text-[var(--qh-text-muted)]">{f.description}</p>
                    </div>
                    <span
                      className={`font-mono font-bold shrink-0 ${
                        f.points > 0 ? 'text-amber-500' : 'text-[var(--qh-text-muted)]'
                      }`}
                    >
                      +{f.points}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Privacy & Android Architecture Card */}
          <div className="qh-surface rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--qh-text)]">
              <Lock className="w-4 h-4 text-[#16C7B7]" />
              <span>Privacy Boundaries & Mobile Architecture</span>
            </div>
            <ul className="space-y-2 text-xs text-[var(--qh-text-muted)] leading-relaxed">
              <li>• Zero call audio recording, zero contact-list scraping, zero call-log access.</li>
              <li>• Zero capture of UPI PINs, OTPs, or banking passwords.</li>
              <li>• Keystroke cadence is measured strictly on QuietHold’s in-app account keypad.</li>
            </ul>
            <div className="qh-surface-secondary rounded-xl p-3.5 text-xs space-y-1.5">
              <div className="flex items-center gap-2 font-semibold text-[var(--qh-text)]">
                <Smartphone className="w-4 h-4 text-[#4388F5]" />
                <span>Future Native Android Integration</span>
              </div>
              <p className="text-[var(--qh-text-muted)]">
                Production Android app integrates <code>AudioManager.getMode()</code> for boolean
                active-call state and Android 15 <code>WindowManager.addScreenRecordingCallback</code>{' '}
                for screen-cast detection.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="qh-surface-secondary rounded-xl p-4 text-xs text-[var(--qh-text-muted)] flex items-center gap-2">
        <Shield className="w-4 h-4 text-[#16C7B7] shrink-0" />
        <span>
          Scoring policy: 0–29 LOW (Simulated Switch) · 30–59 MEDIUM (Payer Review) · 60–100 HIGH
          (Quiet Hold + Trusted Contact Alert). Parameters are initial demonstration weights.
        </span>
      </div>
    </div>
  );
};
