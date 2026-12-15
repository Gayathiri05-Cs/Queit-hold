import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { RiskTag, StatusTag } from '../components/StatusBadge';
import { useQuietHold } from '../context/QuietHoldContext';
import type { TransactionStatus } from '../types/quiethold';
import { formatINR, formatISTDateTime } from '../utils/formatters';

const STATUS_FILTERS: { value: 'ALL' | TransactionStatus; label: string }[] = [
  { value: 'ALL', label: 'All Statuses' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'ON_HOLD', label: 'On Hold' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'EXPIRED', label: 'Expired' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

export const TransactionHistoryPage: React.FC = () => {
  const { snapshot, currentRole, setSelectedTransaction } = useQuietHold();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | TransactionStatus>('ALL');

  const transactions = snapshot?.transactions || [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (statusFilter !== 'ALL' && tx.status !== statusFilter) return false;
      if (!q) return true;
      return (
        tx.id.toLowerCase().includes(q) ||
        tx.recipientName.toLowerCase().includes(q) ||
        tx.payerName.toLowerCase().includes(q) ||
        tx.recipientCategory.toLowerCase().includes(q)
      );
    });
  }, [transactions, search, statusFilter]);

  return (
    <div className="space-y-6">
      {/* Search & Filter Toolbar */}
      <div className="qh-surface rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[var(--qh-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by transaction ID, recipient, payer, or category..."
            className="w-full qh-surface-secondary rounded-lg pl-10 pr-4 py-2 text-sm text-[var(--qh-text)]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'ALL' | TransactionStatus)}
          className="qh-surface-secondary rounded-lg px-3.5 py-2 text-sm text-[var(--qh-text)]"
        >
          {STATUS_FILTERS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
      </div>

      {/* Desktop Table */}
      <div className="qh-surface rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-[var(--qh-text-muted)]">
            No transactions match your current filter.
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--qh-border)] text-xs text-[var(--qh-text-muted)]">
                    <th className="py-3.5 px-5 font-semibold">Transaction ID</th>
                    <th className="py-3.5 px-4 font-semibold">Date & Time (IST)</th>
                    <th className="py-3.5 px-4 font-semibold">Payer</th>
                    <th className="py-3.5 px-4 font-semibold">Recipient</th>
                    <th className="py-3.5 px-4 font-semibold text-right">Amount</th>
                    <th className="py-3.5 px-4 font-semibold">Risk</th>
                    <th className="py-3.5 px-5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--qh-border)] text-sm">
                  {filtered.map((tx) => {
                    const isSilentPayer = currentRole === 'PAYER' && tx.status === 'ON_HOLD';
                    return (
                      <tr
                        key={tx.id}
                        onClick={() => setSelectedTransaction(tx)}
                        className="hover:bg-slate-500/5 cursor-pointer transition-colors"
                      >
                        <td className="py-3.5 px-5 font-mono text-xs font-semibold text-[#16C7B7]">
                          {tx.id}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-[var(--qh-text-muted)] whitespace-nowrap">
                          {formatISTDateTime(tx.createdAt)}
                        </td>
                        <td className="py-3.5 px-4 text-[var(--qh-text)]">{tx.payerName}</td>
                        <td className="py-3.5 px-4">
                          <div className="font-medium text-[var(--qh-text)]">{tx.recipientName}</div>
                          <div className="text-xs text-[var(--qh-text-muted)]">
                            {tx.recipientCategory}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-right text-[var(--qh-text)]">
                          {formatINR(tx.amount)}
                        </td>
                        <td className="py-3.5 px-4">
                          {isSilentPayer ? (
                            <span className="text-xs text-[var(--qh-text-muted)]">Processing</span>
                          ) : (
                            <RiskTag
                              classification={tx.riskAssessment.classification}
                              score={tx.riskAssessment.score}
                            />
                          )}
                        </td>
                        <td className="py-3.5 px-5">
                          <StatusTag
                            status={tx.status}
                            payerLabel={isSilentPayer ? tx.payerFacingStatus : undefined}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-[var(--qh-border)]">
              {filtered.map((tx) => {
                const isSilentPayer = currentRole === 'PAYER' && tx.status === 'ON_HOLD';
                return (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => setSelectedTransaction(tx)}
                    className="w-full p-4 text-left space-y-2 hover:bg-slate-500/5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[#16C7B7]">
                        {tx.id}
                      </span>
                      <StatusTag
                        status={tx.status}
                        payerLabel={isSilentPayer ? tx.payerFacingStatus : undefined}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-[var(--qh-text)]">
                        {tx.recipientName}
                      </span>
                      <span className="font-mono font-bold text-sm text-[var(--qh-text)]">
                        {formatINR(tx.amount)}
                      </span>
                    </div>
                    <div className="text-xs text-[var(--qh-text-muted)]">
                      {formatISTDateTime(tx.createdAt)}
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
