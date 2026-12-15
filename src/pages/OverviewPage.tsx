import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Lock,
  PauseCircle,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useQuietHold } from '../context/QuietHoldContext';
import {
  formatCountdownMMSS,
  formatINR,
  formatISTDateTime,
  getRemainingSeconds,
} from '../utils/formatters';
import { StatusTag } from '../components/StatusBadge';

export const OverviewPage: React.FC = () => {
  const {
    snapshot,
    currentRole,
    setActiveModule,
    setSelectedTransaction,
    launchScenario,
  } = useQuietHold();

  if (!snapshot) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="qh-surface rounded-xl h-28 animate-pulse" />
        ))}
      </div>
    );
  }

  const { payerProfile, trustedContact, transactions, kpis } = snapshot;

  // Trusted Person Overview Redirect / Summary
  if (currentRole === 'TRUSTED_PERSON') {
    const activeHolds = transactions.filter((t) => t.status === 'ON_HOLD');
    return (
      <div className="space-y-6">
        <div className="qh-surface rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <img
              src={snapshot.currentUser.avatarUrl}
              alt={snapshot.currentUser.name}
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-xl object-cover border border-[var(--qh-border)]"
            />
            <div>
              <p className="text-xs font-medium text-[#16C7B7]">
                Trusted Contact Console · {trustedContact?.relationship || 'Daughter'}
              </p>
              <h2 className="font-display text-2xl font-bold text-[var(--qh-text)]">
                Welcome, {snapshot.currentUser.name}
              </h2>
              <p className="text-sm text-[var(--qh-text-muted)]">
                Connected Payer: {payerProfile.name} ({payerProfile.accountNumberMasked})
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveModule('active-holds')}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-[#16C7B7] hover:bg-[#13b0a2] text-slate-950 transition-colors"
          >
            <PauseCircle className="w-4 h-4" />
            <span>Review Active Holds ({activeHolds.length})</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="qh-surface rounded-xl p-5">
            <span className="text-xs text-[var(--qh-text-muted)]">Pending Approvals</span>
            <p className="font-mono text-3xl font-bold mt-2 text-amber-500">
              {activeHolds.length}
            </p>
          </div>
          <div className="qh-surface rounded-xl p-5">
            <span className="text-xs text-[var(--qh-text-muted)]">Approved Decisions</span>
            <p className="font-mono text-3xl font-bold mt-2 text-emerald-500">
              {kpis.approvedTransactions}
            </p>
          </div>
          <div className="qh-surface rounded-xl p-5">
            <span className="text-xs text-[var(--qh-text-muted)]">Rejected & Protected</span>
            <p className="font-mono text-3xl font-bold mt-2 text-[#F06464]">
              {kpis.rejectedTransactions}
            </p>
          </div>
        </div>

        {activeHolds.length > 0 && (
          <div className="qh-surface rounded-2xl p-6 space-y-4 border border-amber-500/40">
            <div className="flex items-center justify-between gap-4">
              <div>
                <span className="text-xs font-semibold text-amber-500">
                  PAYMENT REVIEW REQUIRED
                </span>
                <h3 className="font-display text-xl font-bold text-[var(--qh-text)] mt-1">
                  {formatINR(activeHolds[0].amount)} to {activeHolds[0].recipientName}
                </h3>
              </div>
              <span className="font-mono text-sm font-semibold text-amber-500">
                {formatCountdownMMSS(getRemainingSeconds(activeHolds[0].holdExpiresAt))} remaining
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActiveModule('active-holds')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-[#16C7B7] text-slate-950"
            >
              <span>Open Full Verification Controls</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    );
  }

  // Payer Overview (Lakshmi) & Bank Admin Overview
  const recentTxs = transactions.slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Hero Balance + QuietHold Protection Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 qh-surface rounded-2xl p-6 flex flex-col justify-between gap-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              {payerProfile.avatarUrl && (
                <img
                  src={payerProfile.avatarUrl}
                  alt={payerProfile.name}
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 rounded-xl object-cover border border-[var(--qh-border)]"
                />
              )}
              <div>
                <p className="text-xs text-[var(--qh-text-muted)]">
                  Demo Savings Account · {payerProfile.accountNumberMasked}
                </p>
                <h2 className="font-display text-2xl font-bold text-[var(--qh-text)] mt-0.5">
                  Welcome back, {payerProfile.name}
                </h2>
              </div>
            </div>

            {currentRole === 'PAYER' && (
              <button
                type="button"
                onClick={() => setActiveModule('make-payment')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-[#16C7B7] hover:bg-[#13b0a2] text-slate-950 transition-colors shrink-0"
              >
                <span>Make a Secure Payment</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-[var(--qh-border)]">
            <div>
              <span className="text-xs text-[var(--qh-text-muted)]">
                Available Demo Balance
              </span>
              <p className="font-mono text-3xl sm:text-4xl font-bold mt-1 text-[var(--qh-text)]">
                {formatINR(payerProfile.availableBalance)}
              </p>
            </div>
            <div>
              <span className="text-xs text-[var(--qh-text-muted)]">
                Reserved in Active Holds
              </span>
              <p className="font-mono text-2xl sm:text-3xl font-bold mt-1 text-amber-500">
                {formatINR(payerProfile.reservedBalance)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => launchScenario('SCENARIO_A_NORMAL')}
              className="px-3.5 py-2 rounded-lg text-xs font-medium border border-[var(--qh-border)] hover:bg-slate-500/10 transition-colors"
            >
              Try Scenario A: Normal Payment
            </button>
            <button
              type="button"
              onClick={() => launchScenario('SCENARIO_B_COACHED')}
              className="px-3.5 py-2 rounded-lg text-xs font-medium border border-red-500/30 text-red-500 hover:bg-red-500/10 transition-colors"
            >
              Try Scenario B: Coached Scam
            </button>
          </div>
        </div>

        {/* Prominent QuietHold Protection Card */}
        <div className="lg:col-span-5 qh-surface rounded-2xl p-6 flex flex-col justify-between gap-4 bg-gradient-to-br from-[#16C7B7]/8 via-transparent to-[#4388F5]/8">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-[#16C7B7]/15 text-[#16C7B7]">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-[#16C7B7]">
                  QuietHold Protection: ACTIVE
                </p>
                <h3 className="font-display text-lg font-bold text-[var(--qh-text)]">
                  Coercion Guard Enabled
                </h3>
              </div>
            </div>
            <Lock className="w-4 h-4 text-[var(--qh-text-muted)]" />
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between py-2 border-b border-[var(--qh-border)]">
              <span className="text-[var(--qh-text-muted)] flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-[#16C7B7]" />
                <span>Trusted Person Connected</span>
              </span>
              <span className="font-semibold text-[var(--qh-text)]">
                {trustedContact?.connected
                  ? `${trustedContact.name} (${trustedContact.relationship})`
                  : 'Not connected'}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-[var(--qh-border)]">
              <span className="text-[var(--qh-text-muted)]">Behavioural Monitoring</span>
              <span className="font-medium text-emerald-500">Keypad & Context Active</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-[var(--qh-border)]">
              <span className="text-[var(--qh-text-muted)]">Payment Protection</span>
              <span className="font-medium text-[var(--qh-text)]">
                {payerProfile.protectionEnabled ? 'Enabled (Silent Hold)' : 'Disabled'}
              </span>
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="text-[var(--qh-text-muted)] flex items-center gap-2">
                <Clock className="w-4 h-4 text-[var(--qh-text-muted)]" />
                <span>Last Security Check</span>
              </span>
              <span className="font-mono text-xs text-[var(--qh-text-muted)]">
                {formatISTDateTime(payerProfile.lastSecurityCheck)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="qh-surface rounded-xl p-5">
          <span className="text-xs text-[var(--qh-text-muted)]">Total Transactions</span>
          <p className="font-mono text-2xl font-bold mt-1.5 text-[var(--qh-text)]">
            {kpis.totalTransactions}
          </p>
        </div>
        <div className="qh-surface rounded-xl p-5">
          <span className="text-xs text-[var(--qh-text-muted)]">Protected Reviews</span>
          <p className="font-mono text-2xl font-bold mt-1.5 text-[#16C7B7]">
            {kpis.protectedTransactions}
          </p>
        </div>
        <div className="qh-surface rounded-xl p-5">
          <span className="text-xs text-[var(--qh-text-muted)]">Active Holds</span>
          <p className="font-mono text-2xl font-bold mt-1.5 text-amber-500">
            {kpis.activeHolds}
          </p>
        </div>
        <div className="qh-surface rounded-xl p-5">
          <span className="text-xs text-[var(--qh-text-muted)]">Demo Value Held/Blocked</span>
          <p className="font-mono text-2xl font-bold mt-1.5 text-[var(--qh-text)]">
            {formatINR(kpis.totalAmountProtected)}
          </p>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="qh-surface rounded-2xl p-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <h3 className="font-display text-lg font-bold text-[var(--qh-text)]">
            Recent Activity
          </h3>
          <button
            type="button"
            onClick={() => setActiveModule('transaction-history')}
            className="text-xs font-semibold text-[#16C7B7] hover:underline"
          >
            View All History
          </button>
        </div>

        {recentTxs.length === 0 ? (
          <div className="py-10 text-center text-sm text-[var(--qh-text-muted)]">
            No transactions yet. Initiate a payment to inspect the risk engine.
          </div>
        ) : (
          <div className="divide-y divide-[var(--qh-border)]">
            {recentTxs.map((tx) => {
              const isSilentPayer = currentRole === 'PAYER' && tx.status === 'ON_HOLD';
              return (
                <button
                  key={tx.id}
                  type="button"
                  onClick={() => setSelectedTransaction(tx)}
                  className="w-full py-3.5 px-2 -mx-2 rounded-lg flex flex-wrap items-center justify-between gap-4 text-left hover:bg-slate-500/5 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-[var(--qh-text)]">
                        {tx.recipientName}
                      </span>
                      <span className="text-xs text-[var(--qh-text-muted)]">
                        · {tx.recipientCategory}
                      </span>
                    </div>
                    <div className="text-xs text-[var(--qh-text-muted)] mt-0.5 flex items-center gap-2">
                      <span className="font-mono">{tx.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatISTDateTime(tx.createdAt)}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="font-mono font-bold text-sm text-[var(--qh-text)]">
                      {formatINR(tx.amount)}
                    </span>
                    <StatusTag
                      status={tx.status}
                      payerLabel={isSilentPayer ? tx.payerFacingStatus : undefined}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
