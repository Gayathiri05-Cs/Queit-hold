import React from 'react';
import { ArrowRight, Building2, Play, ShieldCheck, UserCheck, Users } from 'lucide-react';
import { useQuietHold } from '../context/QuietHoldContext';
import type { UserRole } from '../types/quiethold';
import { QuietHoldLogo } from './QuietHoldLogo';

export const AuthOnboarding: React.FC = () => {
  const { switchRole, startGuidedDemo, isLoading, theme, toggleTheme } = useQuietHold();

  const roles: {
    role: UserRole;
    name: string;
    subtitle: string;
    detail: string;
    icon: React.ElementType;
    avatar?: string;
  }[] = [
    {
      role: 'PAYER',
      name: 'Lakshmi',
      subtitle: 'Protected Payer Account',
      detail: 'Balance ₹8,50,000 · Account XXXX 1190 · Trusted Contact: Priya',
      icon: UserCheck,
      avatar: '/src/assets/images/avatar_lakshmi_1797307240518.jpg',
    },
    {
      role: 'TRUSTED_PERSON',
      name: 'Priya',
      subtitle: 'Trusted Person (Daughter)',
      detail: 'Independent approval authority for Lakshmi’s high-risk payment holds',
      icon: Users,
      avatar: '/src/assets/images/avatar_priya_1797307244178.jpg',
    },
    {
      role: 'BANK_ADMIN',
      name: 'Administrator',
      subtitle: 'Bank Fraud Operations',
      detail: 'Live transaction telemetry, signal breakdown & immutable audit trail',
      icon: Building2,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[var(--qh-bg)] text-[var(--qh-text)]">
      {/* Clean 3-Zone Top Bar */}
      <header className="w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between gap-8">
        <QuietHoldLogo />
        <div className="hidden md:flex items-center gap-4 text-xs text-[var(--qh-text-muted)]">
          <span>OMRHACK '26</span>
          <span aria-hidden="true">·</span>
          <span>Team Void Breakers</span>
          <span aria-hidden="true">·</span>
          <span>St. Joseph's College of Engineering</span>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            className="px-3 py-2 text-xs font-medium rounded-lg border border-[var(--qh-border)] hover:bg-slate-500/10 transition-colors whitespace-nowrap"
          >
            {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
          </button>
          <button
            type="button"
            onClick={startGuidedDemo}
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-[#16C7B7] hover:bg-[#13b0a2] text-slate-950 transition-colors whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Start Guided Demo</span>
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-6">
          <div className="text-xs font-medium text-[#16C7B7]">
            Coercion-Aware Payment Protection Prototype
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight leading-tight text-[var(--qh-text)]">
            Is the payer free?
          </h1>
          <p className="text-base sm:text-lg leading-relaxed text-[var(--qh-text-muted)] max-w-xl">
            Detect the coaching. Hold the payment quietly. Protect the person.
            QuietHold verifies whether a payment is made voluntarily before simulated
            funds ever leave the account.
          </p>

          <div className="qh-surface rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-[var(--qh-text)]">
              <ShieldCheck className="w-5 h-5 text-[#16C7B7]" />
              <span>Why PIN & OTP Alone Fail Under Coercion</span>
            </div>
            <p className="text-sm leading-relaxed text-[var(--qh-text-muted)]">
              In digital-arrest and impersonation scams, victims use their own phone,
              PIN, and OTP while coached live over a call. QuietHold analyses
              in-app typing cadence and contextual signals, holds suspicious payments
              silently behind a calm status, and routes independent verification to a
              trusted family member.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <button
              type="button"
              onClick={() => switchRole('PAYER')}
              disabled={isLoading}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold rounded-xl bg-[#16C7B7] hover:bg-[#13b0a2] text-slate-950 transition-colors"
            >
              <span>Enter Demo as Lakshmi</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={startGuidedDemo}
              disabled={isLoading}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold rounded-xl border border-[var(--qh-border)] hover:bg-slate-500/10 transition-colors"
            >
              <span>Launch Guided Coercion Demo</span>
            </button>
          </div>

          <p className="text-xs text-[var(--qh-text-muted)]">
            Simulated Bank Payment Switch · Local Persistent Storage Mode (no live UPI/NPCI connectivity).
          </p>
        </div>

        <div className="lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[var(--qh-text)]">
              Select Hackathon Demo Role
            </h2>
            <span className="text-xs text-[var(--qh-text-muted)]">
              Instant role switching inside app
            </span>
          </div>

          <div className="space-y-3">
            {roles.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.role}
                  type="button"
                  onClick={() => switchRole(item.role)}
                  disabled={isLoading}
                  className="w-full text-left qh-surface rounded-xl p-5 hover:border-[#16C7B7]/60 transition-colors flex items-center justify-between gap-4 group"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    {item.avatar ? (
                      <img
                        src={item.avatar}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-xl object-cover shrink-0 border border-[var(--qh-border)]"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-[#4388F5]/15 text-[#4388F5] flex items-center justify-center shrink-0">
                        <Icon className="w-6 h-6" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-display font-semibold text-base text-[var(--qh-text)]">
                          {item.name}
                        </span>
                        <span className="text-xs text-[#16C7B7] font-medium">
                          {item.subtitle}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--qh-text-muted)] mt-1 truncate">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-5 h-5 text-[var(--qh-text-muted)] group-hover:text-[#16C7B7] shrink-0 transition-colors" />
                </button>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
};
