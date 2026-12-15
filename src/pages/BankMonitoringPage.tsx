import React, { useMemo, useState } from 'react';
import { Eye, ShieldAlert } from 'lucide-react';
import { RiskTag, StatusTag } from '../components/StatusBadge';
import { useQuietHold } from '../context/QuietHoldContext';
import { formatINR, formatISTDateTime } from '../utils/formatters';

type BankFilter =
  | 'ALL'
  | 'LOW'
  | 'MEDIUM'
  | 'HIGH'
  | 'ON_HOLD'
  | 'APPROVED'
  | 'REJECTED'
  | 'EXPIRED';

const FILTERS: { id: BankFilter; label: string }[] = [
  { id: 'ALL', label: 'All Transactions' },
  { id: 'LOW', label: 'Low Risk' },
  { id: 'MEDIUM', label: 'Medium Risk' },
  { id: 'HIGH', label: 'High Risk' },
  { id: 'ON_HOLD', label: 'Pending Holds' },
  { id: 'APPROVED', label: 'Approved' },
  { id: 'REJECTED', label: 'Rejected' },
  { id: 'EXPIRED', label: 'Expired' },
];

export const BankMonitoringPage: React.FC = () => {
  const { snapshot, currentRole, switchRole, setSelectedTransaction } = useQuietHold();
  const [filter, setFilter] = useState<BankFilter>('ALL');

  if (!snapshot) return null;

  const { kpis, transactions } = snapshot;

  const filtered = useMemo(() => {
    return transactions.filter((tx) => {
      if (filter === 'ALL') return true;
      if (filter === 'LOW' || filter === 'MEDIUM' || filter === 'HIGH') {
        return tx.riskAssessment.classification === filter;
      }
      return tx.status === filter;
    });
  }, [transactions, filter]);

  return (
    <div className="space-y-6">
      {currentRole !== 'BANK_ADMIN' && (
        <div className="qh-surface-secondary rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-[var(--qh-text-muted)]">
            <ShieldAlert className="w-4 h-4 text-[#4388F5]" />
            <span>
              Viewing role-scoped preview. Switch to <strong>Bank Admin</strong> for full
              enterprise monitoring and case-review actions.
            </span>
          </div>
          <button
            type="button"
            onClick={() => switchRole('BANK_ADMIN', 'bank-monitoring')}
            className="px-3.5 py-1.5 rounded-lg font-semibold bg-[#4388F5] text-white"
          >
            Switch to Bank Admin
          </button>
        </div>
      )}

      {/* 7 Enterprise KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        <div className="qh-surface rounded-xl p-4">
          <span className="text-[11px] text-[var(--qh-text-muted)]">Total Txns</span>
          <p className="font-mono text-xl font-bold mt-1 text-[var(--qh-text)]">
            {kpis.totalTransactions}
          </p>
        </div>
        <div className="qh-surface rounded-xl p-4">
          <span className="text-[11px] text-[var(--qh-text-muted)]">High-Risk</span>
          <p className="font-mono text-xl font-bold mt-1 text-[#F06464]">
            {kpis.highRiskTransactions}
          </p>
        </div>
        <div className="qh-surface rounded-xl p-4">
          <span className="text-[11px] text-[var(--qh-text-muted)]">Active Holds</span>
          <p className="font-mono text-xl font-bold mt-1 text-amber-500">
            {kpis.activeHolds}
          </p>
        </div>
        <div className="qh-surface rounded-xl p-4">
          <span className="text-[11px] text-[var(--qh-text-muted)]">Approved</span>
          <p className="font-mono text-xl font-bold mt-1 text-emerald-500">
            {kpis.approvedTransactions}
          </p>
        </div>
        <div className="qh-surface rounded-xl p-4">
          <span className="text-[11px] text-[var(--qh-text-muted)]">Rejected</span>
          <p className="font-mono text-xl font-bold mt-1 text-[#F06464]">
            {kpis.rejectedTransactions}
          </p>
        </div>
        <div className="qh-surface rounded-xl p-4">
          <span className="text-[11px] text-[var(--qh-text-muted)]">Expired Holds</span>
          <p className="font-mono text-xl font-bold mt-1 text-[var(--qh-text-muted)]">
            {kpis.expiredHolds}
          </p>
        </div>
        <div className="qh-surface rounded-xl p-4 col-span-2 sm:col-span-2 lg:col-span-1">
          <span className="text-[11px] text-[var(--qh-text-muted)]">Value Protected</span>
          <p className="font-mono text-lg font-bold mt-1 text-[#16C7B7]">
            {formatINR(kpis.totalAmountProtected)}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl qh-surface-secondary">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              filter === f.id
                ? 'bg-[#4388F5] text-white'
                : 'text-[var(--qh-text-muted)] hover:text-[var(--qh-text)]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Live Transaction Monitoring Table */}
      <div className="qh-surface rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--qh-border)] text-xs text-[var(--qh-text-muted)]">
                <th className="py-3.5 px-4 font-semibold">Transaction ID</th>
                <th className="py-3.5 px-4 font-semibold">Payer</th>
                <th className="py-3.5 px-4 font-semibold">Recipient</th>
                <th className="py-3.5 px-4 font-semibold text-right">Amount</th>
                <th className="py-3.5 px-4 font-semibold">Risk Score & Tier</th>
                <th className="py-3.5 px-4 font-semibold">Hold Status</th>
                <th className="py-3.5 px-4 font-semibold">Timestamp (IST)</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--qh-border)] text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-10 text-center text-sm text-[var(--qh-text-muted)]"
                  >
                    No transactions match this filter.
                  </td>
                </tr>
              ) : (
                filtered.map((tx) => {
                  const isMaskedPayer = currentRole === 'PAYER' && tx.status === 'ON_HOLD';
                  return (
                    <tr key={tx.id} className="hover:bg-slate-500/5 transition-colors">
                      <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#4388F5]">
                        {tx.id}
                      </td>
                      <td className="py-3.5 px-4 text-[var(--qh-text)]">{tx.payerName}</td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-[var(--qh-text)]">{tx.recipientName}</div>
                        <div className="text-xs text-[var(--qh-text-muted)]">
                          {tx.recipientAccountMasked}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-right text-[var(--qh-text)]">
                        {formatINR(tx.amount)}
                      </td>
                      <td className="py-3.5 px-4">
                        {isMaskedPayer ? (
                          <span className="text-xs text-[var(--qh-text-muted)]">Processing</span>
                        ) : (
                          <RiskTag
                            classification={tx.riskAssessment.classification}
                            score={tx.riskAssessment.score}
                          />
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusTag
                          status={tx.status}
                          payerLabel={isMaskedPayer ? tx.payerFacingStatus : undefined}
                        />
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-[var(--qh-text-muted)] whitespace-nowrap">
                        {formatISTDateTime(tx.createdAt)}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedTransaction(tx)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--qh-border)] hover:bg-slate-500/10"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Inspect</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
