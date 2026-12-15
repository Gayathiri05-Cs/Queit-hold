import React, { useEffect, useRef } from 'react';
import { Delete, Eraser, Keyboard, Play } from 'lucide-react';
import type { TypingMode } from '../types/quiethold';

export interface KeypadTelemetry {
  value: string;
  keystrokeTimings: number[];
  typingBurstCount: number;
  typingPauseDurationMs: number;
  maxPauseMs: number;
  typingCorrections: number;
  pastedDetected: boolean;
  typingMode: TypingMode;
}

interface AccountKeypadProps {
  telemetry: KeypadTelemetry;
  onChange: (next: KeypadTelemetry) => void;
  disabled?: boolean;
}

const BURST_GAP_THRESHOLD_MS = 900;

export const AccountKeypad: React.FC<AccountKeypadProps> = ({
  telemetry,
  onChange,
  disabled = false,
}) => {
  const lastKeyTimeRef = useRef<number | null>(null);
  const simTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (simTimerRef.current) {
        window.clearTimeout(simTimerRef.current);
      }
    };
  }, []);

  const recomputeMetrics = (
    nextValue: string,
    timings: number[],
    corrections: number,
    pasted: boolean,
    modeOverride?: TypingMode
  ): KeypadTelemetry => {
    const pauses = timings.filter((t) => t >= BURST_GAP_THRESHOLD_MS);
    const burstCount = nextValue.length === 0 ? 1 : 1 + pauses.length;
    const totalPause = pauses.reduce((acc, p) => acc + p, 0);
    const maxPause = timings.length > 0 ? Math.max(...timings) : 0;
    const inferredMode: TypingMode =
      modeOverride || (burstCount >= 2 || maxPause >= 1000 ? 'DICTATED' : 'NORMAL');

    return {
      value: nextValue,
      keystrokeTimings: timings,
      typingBurstCount: burstCount,
      typingPauseDurationMs: totalPause,
      maxPauseMs: maxPause,
      typingCorrections: corrections,
      pastedDetected: pasted,
      typingMode: inferredMode,
    };
  };

  const handleDigit = (digit: string) => {
    if (disabled || telemetry.value.length >= 18) return;
    const now = performance.now();
    const delta =
      lastKeyTimeRef.current !== null ? Math.round(now - lastKeyTimeRef.current) : 160;
    lastKeyTimeRef.current = now;

    const nextTimings =
      telemetry.value.length === 0
        ? telemetry.keystrokeTimings
        : [...telemetry.keystrokeTimings, delta];
    onChange(
      recomputeMetrics(
        telemetry.value + digit,
        nextTimings,
        telemetry.typingCorrections,
        telemetry.pastedDetected
      )
    );
  };

  const handleBackspace = () => {
    if (disabled || telemetry.value.length === 0) return;
    lastKeyTimeRef.current = performance.now();
    const nextVal = telemetry.value.slice(0, -1);
    onChange(
      recomputeMetrics(
        nextVal,
        telemetry.keystrokeTimings,
        telemetry.typingCorrections + 1,
        telemetry.pastedDetected
      )
    );
  };

  const handleClear = () => {
    if (disabled) return;
    lastKeyTimeRef.current = null;
    onChange({
      value: '',
      keystrokeTimings: [],
      typingBurstCount: 1,
      typingPauseDurationMs: 0,
      maxPauseMs: 0,
      typingCorrections: 0,
      pastedDetected: false,
      typingMode: 'NORMAL',
    });
  };

  const handleSimulatedTyping = (mode: TypingMode) => {
    if (disabled) return;
    if (simTimerRef.current) {
      window.clearTimeout(simTimerRef.current);
    }

    const sampleAccount = mode === 'DICTATED' ? '44901827361190' : '50100239481209';
    const timings =
      mode === 'DICTATED'
        ? [175, 160, 190, 1850, 170, 180, 165, 2100, 195, 160, 1750, 185, 170]
        : [135, 142, 128, 150, 138, 145, 132, 148, 140, 136, 152, 144, 139];

    onChange(
      recomputeMetrics(
        sampleAccount,
        timings,
        mode === 'DICTATED' ? 2 : 0,
        false,
        mode
      )
    );
  };

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLR', '0', 'DEL'];

  return (
    <div className="qh-surface-secondary rounded-xl p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--qh-text)]">
          <Keyboard className="w-4 h-4 text-[#16C7B7]" />
          <span>In-App Account Keypad (Real Keystroke Capture)</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={disabled}
            onClick={() => handleSimulatedTyping('NORMAL')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
              telemetry.typingMode === 'NORMAL'
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-[#22C58B]'
                : 'border border-[var(--qh-border)] text-[var(--qh-text-muted)] hover:text-[var(--qh-text)]'
            }`}
          >
            <Play className="w-3 h-3" />
            <span>Normal Cadence</span>
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => handleSimulatedTyping('DICTATED')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
              telemetry.typingMode === 'DICTATED'
                ? 'bg-red-500/15 text-red-600 dark:text-[#F06464]'
                : 'border border-[var(--qh-border)] text-[var(--qh-text-muted)] hover:text-[var(--qh-text)]'
            }`}
          >
            <Play className="w-3 h-3" />
            <span>Dictated Typing</span>
          </button>
        </div>
      </div>

      {/* Account Number Readout */}
      <div className="qh-surface rounded-lg px-3.5 py-2.5 flex items-center justify-between gap-2">
        <input
          type="text"
          readOnly
          value={telemetry.value}
          onPaste={(e) => {
            e.preventDefault();
            const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 18);
            if (pasted) {
              onChange(
                recomputeMetrics(
                  pasted,
                  [25, 25, 25],
                  telemetry.typingCorrections,
                  true,
                  'DICTATED'
                )
              );
            }
          }}
          placeholder="Tap digits below or use cadence demo..."
          aria-label="Recipient bank account number"
          className="w-full bg-transparent font-mono text-base font-semibold tracking-wider text-[var(--qh-text)] focus:outline-none"
        />
        <span className="font-mono text-xs text-[var(--qh-text-muted)] shrink-0">
          {telemetry.value.length}/18
        </span>
      </div>

      {/* Numeric Keypad Grid */}
      <div className="grid grid-cols-3 gap-2">
        {keys.map((k) => {
          if (k === 'CLR') {
            return (
              <button
                key={k}
                type="button"
                disabled={disabled}
                onClick={handleClear}
                className="h-11 rounded-lg border border-[var(--qh-border)] text-xs font-semibold text-[var(--qh-text-muted)] hover:bg-slate-500/10 flex items-center justify-center gap-1.5 transition-colors"
              >
                <Eraser className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            );
          }
          if (k === 'DEL') {
            return (
              <button
                key={k}
                type="button"
                disabled={disabled}
                onClick={handleBackspace}
                className="h-11 rounded-lg border border-[var(--qh-border)] text-xs font-semibold text-[var(--qh-text-muted)] hover:bg-slate-500/10 flex items-center justify-center gap-1.5 transition-colors"
              >
                <Delete className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            );
          }
          return (
            <button
              key={k}
              type="button"
              disabled={disabled}
              onClick={() => handleDigit(k)}
              className="h-11 rounded-lg qh-surface font-mono text-base font-semibold text-[var(--qh-text)] hover:border-[#16C7B7]/60 active:scale-[0.98] transition-all"
            >
              {k}
            </button>
          );
        })}
      </div>

      {/* Live Typing Timeline Visualization */}
      <div className="pt-2 border-t border-[var(--qh-border)] space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--qh-text-muted)]">
          <span>
            Bursts:{' '}
            <strong className="font-mono text-[var(--qh-text)]">
              {telemetry.typingBurstCount}
            </strong>{' '}
            · Max Pause:{' '}
            <strong className="font-mono text-[var(--qh-text)]">
              {Math.round(telemetry.maxPauseMs)}ms
            </strong>{' '}
            · Corrections:{' '}
            <strong className="font-mono text-[var(--qh-text)]">
              {telemetry.typingCorrections}
            </strong>
          </span>
          <span
            className={`font-medium ${
              telemetry.typingBurstCount >= 2 || telemetry.maxPauseMs >= 1000
                ? 'text-amber-500'
                : 'text-emerald-500'
            }`}
          >
            {telemetry.typingBurstCount >= 2 || telemetry.maxPauseMs >= 1000
              ? 'Segmented / Dictated Cadence'
              : 'Continuous Cadence'}
          </span>
        </div>

        {/* Inter-keystroke bars */}
        <div className="flex items-end gap-1 h-12 px-2 py-1.5 rounded-lg bg-slate-950/15 dark:bg-slate-950/50">
          {telemetry.keystrokeTimings.length === 0 ? (
            <span className="text-[11px] text-[var(--qh-text-muted)] m-auto">
              Tap keypad digits to observe real-time keystroke intervals
            </span>
          ) : (
            telemetry.keystrokeTimings.map((ms, idx) => {
              const heightPct = Math.min(100, Math.max(18, Math.round((ms / 2200) * 100)));
              const isPause = ms >= BURST_GAP_THRESHOLD_MS;
              return (
                <div
                  key={idx}
                  title={`Key interval #${idx + 1}: ${ms}ms`}
                  className={`flex-1 min-w-[6px] max-w-[20px] rounded-t transition-all ${
                    isPause ? 'bg-[#F06464]' : 'bg-[#16C7B7]'
                  }`}
                  style={{ height: `${heightPct}%` }}
                />
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
