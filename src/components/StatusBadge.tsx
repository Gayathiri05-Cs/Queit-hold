import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  PauseCircle,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { RiskClassification, TransactionStatus } from '../types/quiethold';

export const StatusTag: React.FC<{
  status: TransactionStatus;
  payerLabel?: string;
}> = ({ status, payerLabel }) => {
  const label = payerLabel || status.replace('_', ' ');

  const styles: Record<TransactionStatus, { cls: string; Icon: React.ElementType }> = {
    COMPLETED: {
      cls: 'text-emerald-700 dark:text-[#22C58B] bg-emerald-500/10 border-emerald-500/25',
      Icon: CheckCircle2,
    },
    APPROVED: {
      cls: 'text-emerald-700 dark:text-[#22C58B] bg-emerald-500/10 border-emerald-500/25',
      Icon: ShieldCheck,
    },
    ON_HOLD: {
      cls: 'text-amber-700 dark:text-[#F5B942] bg-amber-500/10 border-amber-500/25',
      Icon: PauseCircle,
    },
    REVIEW_REQUIRED: {
      cls: 'text-blue-700 dark:text-[#4388F5] bg-blue-500/10 border-blue-500/25',
      Icon: AlertTriangle,
    },
    REJECTED: {
      cls: 'text-red-700 dark:text-[#F06464] bg-red-500/10 border-red-500/25',
      Icon: XCircle,
    },
    EXPIRED: {
      cls: 'text-slate-700 dark:text-[#A8B4C7] bg-slate-500/10 border-slate-500/25',
      Icon: Clock,
    },
    CANCELLED: {
      cls: 'text-slate-700 dark:text-[#A8B4C7] bg-slate-500/10 border-slate-500/25',
      Icon: XCircle,
    },
  };

  const { cls, Icon } = styles[status] || styles.COMPLETED;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium whitespace-nowrap ${cls}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
};

export const RiskTag: React.FC<{
  classification: RiskClassification;
  score?: number;
}> = ({ classification, score }) => {
  const map: Record<RiskClassification, { cls: string; Icon: React.ElementType; text: string }> = {
    LOW: {
      cls: 'text-emerald-700 dark:text-[#22C58B] bg-emerald-500/10 border-emerald-500/25',
      Icon: ShieldCheck,
      text: 'LOW RISK',
    },
    MEDIUM: {
      cls: 'text-amber-700 dark:text-[#F5B942] bg-amber-500/10 border-amber-500/25',
      Icon: AlertTriangle,
      text: 'MEDIUM RISK',
    },
    HIGH: {
      cls: 'text-red-700 dark:text-[#F06464] bg-red-500/10 border-red-500/25',
      Icon: ShieldAlert,
      text: 'HIGH RISK',
    },
  };

  const { cls, Icon, text } = map[classification];

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium whitespace-nowrap ${cls}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{score !== undefined ? `${score}/100 · ${text}` : text}</span>
    </span>
  );
};
