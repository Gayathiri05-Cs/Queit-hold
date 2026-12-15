import React from 'react';
import { ArrowRight, CheckCircle2, Play, X } from 'lucide-react';
import { useQuietHold } from '../context/QuietHoldContext';

const DEMO_STEPS = [
  {
    step: 1,
    title: 'Step 1 · Payer Enters Coerced Payment',
    role: 'PAYER: Lakshmi',
    body: 'Scenario B is preloaded in Make a Payment: ₹4,80,000 to a new account while on a simulated call with screen-sharing active. Try tapping the account keypad or use the Dictated Typing simulator, then click "Continue Securely".',
    actionLabel: 'Go to Make a Payment',
  },
  {
    step: 2,
    title: 'Step 2 · Silent Hold Protects Without Escalating Panic',
    role: 'PAYER: Lakshmi',
    body: 'Once submitted, Lakshmi sees only a calm neutral "Submitted — Your payment is being processed" status so a scammer watching her screen is not tipped off, while ₹4,80,000 is quietly reserved.',
    actionLabel: 'Switch to Trusted Person Priya',
  },
  {
    step: 3,
    title: 'Step 3 · Trusted Person Reviews & Decides',
    role: 'TRUSTED PERSON: Priya',
    body: 'Priya receives the urgent alert showing the exact Risk Score, reasons (Call active, Screen share, 12x amount, Dictated bursts), and live countdown. Use "Call Payer" or click Approve / Reject.',
    actionLabel: 'Inspect Bank Monitoring',
  },
  {
    step: 4,
    title: 'Step 4 · Bank Fraud Ops Audits Full Trail',
    role: 'BANK ADMIN: Administrator',
    body: 'Bank Monitoring displays live KPIs, all signal telemetry, and the immutable audit log from initiation through trusted-person decision or hold expiry.',
    actionLabel: 'Finish Guided Demo',
  },
];

export const GuidedDemoPanel: React.FC = () => {
  const {
    guidedDemoActive,
    guidedDemoStep,
    setGuidedDemoStep,
    closeGuidedDemo,
    switchRole,
    setActiveModule,
    launchScenario,
  } = useQuietHold();

  if (!guidedDemoActive || guidedDemoStep < 1) return null;

  const current = DEMO_STEPS[Math.min(DEMO_STEPS.length - 1, guidedDemoStep - 1)];

  const handleStepAction = async () => {
    if (guidedDemoStep === 1) {
      await launchScenario('SCENARIO_B_COACHED');
      setGuidedDemoStep(2);
    } else if (guidedDemoStep === 2) {
      await switchRole('TRUSTED_PERSON', 'active-holds');
      setGuidedDemoStep(3);
    } else if (guidedDemoStep === 3) {
      await switchRole('BANK_ADMIN', 'bank-monitoring');
      setGuidedDemoStep(4);
    } else {
      closeGuidedDemo();
    }
  };

  return (
    <div className="fixed bottom-4 left-4 z-40 w-[calc(100%-2rem)] max-w-md qh-surface rounded-2xl p-5 shadow-2xl border border-[#16C7B7]/40">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="text-xs font-medium text-[#16C7B7]">
            Guided Hackathon Walkthrough · {current.role}
          </span>
          <h4 className="font-display text-base font-bold text-[var(--qh-text)] mt-0.5">
            {current.title}
          </h4>
        </div>
        <button
          type="button"
          onClick={closeGuidedDemo}
          className="p-1.5 rounded-lg text-[var(--qh-text-muted)] hover:bg-slate-500/10"
          aria-label="Close guided demo"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-[var(--qh-text-muted)]">
        {current.body}
      </p>

      <div className="mt-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          {DEMO_STEPS.map((s) => (
            <button
              key={s.step}
              type="button"
              onClick={() => setGuidedDemoStep(s.step)}
              className={`h-2 rounded-full transition-all ${
                s.step === guidedDemoStep
                  ? 'w-6 bg-[#16C7B7]'
                  : s.step < guidedDemoStep
                    ? 'w-2 bg-emerald-500'
                    : 'w-2 bg-slate-500/40'
              }`}
              aria-label={`Jump to step ${s.step}`}
            />
          ))}
        </div>

        <div className="flex items-center gap-2">
          {guidedDemoStep === 1 && (
            <button
              type="button"
              onClick={() => setActiveModule('make-payment')}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[var(--qh-border)] text-[var(--qh-text)] hover:bg-slate-500/10"
            >
              Stay Here
            </button>
          )}
          <button
            type="button"
            onClick={handleStepAction}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#16C7B7] hover:bg-[#13b0a2] text-slate-950 transition-colors"
          >
            {guidedDemoStep === 4 ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{current.actionLabel}</span>
              </>
            ) : (
              <>
                <Play className="w-3 h-3" />
                <span>{current.actionLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
