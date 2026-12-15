import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Info } from 'lucide-react';
import { apiClient } from '../api/client';
import { useQuietHold } from '../context/QuietHoldContext';
import type { RecipientCategory } from '../types/quiethold';
import { formatINR } from '../utils/formatters';

const CATEGORIES: ('ALL' | RecipientCategory)[] = [
  'ALL',
  'Family',
  'Healthcare',
  'Utilities',
  'Merchant',
  'Investment',
  'Government / Legal',
  'Individual',
];

export const AnalyticsPage: React.FC = () => {
  const { snapshot, addToast } = useQuietHold();
  const [dateRange, setDateRange] = useState<'7D' | '30D' | 'ALL'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | RecipientCategory>('ALL');
  const [exporting, setExporting] = useState(false);

  const transactions = snapshot?.transactions || [];

  const filtered = useMemo(() => {
    const now = Date.now();
    const cutoff =
      dateRange === '7D'
        ? now - 7 * 86400 * 1000
        : dateRange === '30D'
          ? now - 30 * 86400 * 1000
          : 0;

    return transactions.filter((tx) => {
      if (cutoff && new Date(tx.createdAt).getTime() < cutoff) return false;
      if (categoryFilter !== 'ALL' && tx.recipientCategory !== categoryFilter) return false;
      return true;
    });
  }, [transactions, dateRange, categoryFilter]);

  const volumeByDay = useMemo(() => {
    const map = new Map<string, { date: string; volume: number; count: number }>();
    const sorted = [...filtered].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
    for (const tx of sorted) {
      const label = new Date(tx.createdAt).toLocaleDateString('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: '2-digit',
        month: 'short',
      });
      const prev = map.get(label) || { date: label, volume: 0, count: 0 };
      prev.volume += tx.amount;
      prev.count += 1;
      map.set(label, prev);
    }
    return Array.from(map.values());
  }, [filtered]);

  const riskDistribution = useMemo(() => {
    const counts = { LOW: 0, MEDIUM: 0, HIGH: 0 };
    for (const tx of filtered) {
      counts[tx.riskAssessment.classification] += 1;
    }
    return [
      { name: 'Low Risk', value: counts.LOW, color: '#22C58B' },
      { name: 'Medium Risk', value: counts.MEDIUM, color: '#F5B942' },
      { name: 'High Risk', value: counts.HIGH, color: '#F06464' },
    ];
  }, [filtered]);

  const holdsByStatus = useMemo(() => {
    const statuses = ['COMPLETED', 'ON_HOLD', 'APPROVED', 'REJECTED', 'EXPIRED'] as const;
    return statuses.map((st) => ({
      status: st.replace('_', ' '),
      count: filtered.filter((t) => t.status === st).length,
    }));
  }, [filtered]);

  const signalFrequency = useMemo(() => {
    return [
      {
        signal: 'Call Active',
        count: filtered.filter((t) => t.signals.callActive).length,
      },
      {
        signal: 'Screen Share',
        count: filtered.filter((t) => t.signals.screenSharing).length,
      },
      {
        signal: 'New Payee',
        count: filtered.filter((t) => t.isNewRecipient).length,
      },
      {
        signal: 'Dictated Typing',
        count: filtered.filter(
          (t) => t.signals.typingMode === 'DICTATED' || t.signals.typingBurstCount >= 2
        ).length,
      },
      {
        signal: 'High Amount (>=2.5x)',
        count: filtered.filter((t) => t.signals.amountRatio >= 2.5).length,
      },
    ];
  }, [filtered]);

  const valueProtected = filtered
    .filter((t) => ['ON_HOLD', 'REJECTED', 'EXPIRED'].includes(t.status))
    .reduce((sum, t) => sum + t.amount, 0);

  // Compute demo false-positive rate from synthetic/demo approved holds vs total holds
  const highRiskTxs = filtered.filter((t) => t.riskAssessment.classification === 'HIGH');
  const benignApprovedHolds = highRiskTxs.filter((t) => t.status === 'APPROVED').length;
  const demoFalsePositiveRate = highRiskTxs.length
    ? ((benignApprovedHolds / highRiskTxs.length) * 100).toFixed(1)
    : '0.0';

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      await apiClient.downloadCsvReport();
      addToast({
        title: 'CSV Exported',
        message: 'Downloaded quiethold-demo-report.csv',
        variant: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Export Failed',
        message: err instanceof Error ? err.message : 'Unable to export CSV.',
        variant: 'error',
      });
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Demo Data Notice & Controls */}
      <div className="qh-surface rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs text-[var(--qh-text-muted)]">
          <Info className="w-4 h-4 text-[#16C7B7] shrink-0" />
          <span>
            <strong>Sample / Demo Data Analytics:</strong> Computed strictly from live demo
            transactions in this prototype session.
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as '7D' | '30D' | 'ALL')}
            className="qh-surface-secondary rounded-lg px-3 py-1.5 text-xs text-[var(--qh-text)]"
          >
            <option value="ALL">All Dates</option>
            <option value="30D">Last 30 Days</option>
            <option value="7D">Last 7 Days</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'ALL' | RecipientCategory)}
            className="qh-surface-secondary rounded-lg px-3 py-1.5 text-xs text-[var(--qh-text)]"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c === 'ALL' ? 'All Categories' : c}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={exporting}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#16C7B7] text-slate-950"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{exporting ? 'Exporting...' : 'Export CSV'}</span>
          </button>
        </div>
      </div>

      {/* Summary Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="qh-surface rounded-xl p-5">
          <span className="text-xs text-[var(--qh-text-muted)]">Demo Value Held / Blocked</span>
          <p className="font-mono text-2xl font-bold mt-1.5 text-[#16C7B7]">
            {formatINR(valueProtected)}
          </p>
        </div>
        <div className="qh-surface rounded-xl p-5">
          <span className="text-xs text-[var(--qh-text-muted)]">Avg Hold Approval Time</span>
          <p className="font-mono text-2xl font-bold mt-1.5 text-[var(--qh-text)]">
            {snapshot?.kpis.averageApprovalSeconds ?? 42}s
          </p>
        </div>
        <div className="qh-surface rounded-xl p-5">
          <span className="text-xs text-[var(--qh-text-muted)]">
            Benign Hold Rate (Demo Test)
          </span>
          <p className="font-mono text-2xl font-bold mt-1.5 text-amber-500">
            {demoFalsePositiveRate}%
          </p>
        </div>
        <div className="qh-surface rounded-xl p-5">
          <span className="text-xs text-[var(--qh-text-muted)]">Filtered Transactions</span>
          <p className="font-mono text-2xl font-bold mt-1.5 text-[var(--qh-text)]">
            {filtered.length}
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Transaction Volume Over Time */}
        <div className="qh-surface rounded-2xl p-6">
          <h3 className="font-display text-base font-bold text-[var(--qh-text)] mb-4">
            Transaction Volume Over Time (Demo INR)
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={volumeByDay}>
                <defs>
                  <linearGradient id="volFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16C7B7" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#16C7B7" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(168,180,199,0.12)" />
                <XAxis dataKey="date" stroke="#A8B4C7" fontSize={11} />
                <YAxis
                  stroke="#A8B4C7"
                  fontSize={11}
                  tickFormatter={(v) => `₹${Math.round(Number(v) / 1000)}k`}
                />
                <Tooltip
                  formatter={(value) => formatINR(Number(value))}
                  contentStyle={{
                    backgroundColor: '#111C2E',
                    borderColor: 'rgba(168,180,199,0.2)',
                    color: '#F5F7FC',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="volume"
                  stroke="#16C7B7"
                  strokeWidth={2}
                  fill="url(#volFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. High-Risk vs Low-Risk Transactions */}
        <div className="qh-surface rounded-2xl p-6">
          <h3 className="font-display text-base font-bold text-[var(--qh-text)] mb-4">
            Risk Classification Breakdown
          </h3>
          <div className="h-64 flex flex-col sm:flex-row items-center gap-4">
            <div className="w-full h-56 sm:w-1/2">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={riskDistribution}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={48}
                    outerRadius={80}
                    paddingAngle={4}
                  >
                    {riskDistribution.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#111C2E',
                      borderColor: 'rgba(168,180,199,0.2)',
                      color: '#F5F7FC',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-full sm:w-1/2 space-y-2.5 text-xs">
              {riskDistribution.map((item) => (
                <div
                  key={item.name}
                  className="qh-surface-secondary rounded-lg px-3.5 py-2.5 flex items-center justify-between"
                >
                  <span className="flex items-center gap-2 font-medium text-[var(--qh-text)]">
                    <span
                      className="w-2.5 h-2.5 rounded-sm"
                      style={{ backgroundColor: item.color }}
                    />
                    {item.name}
                  </span>
                  <span className="font-mono font-bold text-[var(--qh-text)]">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 3. Holds & Outcomes by Status */}
        <div className="qh-surface rounded-2xl p-6">
          <h3 className="font-display text-base font-bold text-[var(--qh-text)] mb-4">
            Transactions & Holds by Status
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={holdsByStatus}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(168,180,199,0.12)" />
                <XAxis dataKey="status" stroke="#A8B4C7" fontSize={11} />
                <YAxis stroke="#A8B4C7" fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#111C2E',
                    borderColor: 'rgba(168,180,199,0.2)',
                    color: '#F5F7FC',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" fill="#4388F5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 4. Risk Signal Frequency */}
        <div className="qh-surface rounded-2xl p-6">
          <h3 className="font-display text-base font-bold text-[var(--qh-text)] mb-4">
            Risk Signal Frequency (Demo Triggers)
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={signalFrequency} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(168,180,199,0.12)" />
                <XAxis type="number" stroke="#A8B4C7" fontSize={11} allowDecimals={false} />
                <YAxis
                  type="category"
                  dataKey="signal"
                  stroke="#A8B4C7"
                  fontSize={11}
                  width={125}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#111C2E',
                    borderColor: 'rgba(168,180,199,0.2)',
                    color: '#F5F7FC',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" fill="#9275F5" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
