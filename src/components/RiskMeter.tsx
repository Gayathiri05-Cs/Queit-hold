import React from 'react';
import { motion } from 'motion/react';
import type { RiskClassification } from '../types/quiethold';

interface RiskMeterProps {
  score: number;
  classification: RiskClassification;
  size?: number;
}

export const RiskMeter: React.FC<RiskMeterProps> = ({
  score,
  classification,
  size = 152,
}) => {
  const clamped = Math.min(100, Math.max(0, score));
  const strokeWidth = 11;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  const colorMap: Record<RiskClassification, string> = {
    LOW: '#22C58B',
    MEDIUM: '#F5B942',
    HIGH: '#F06464',
  };
  const strokeColor = colorMap[classification];

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          className="text-slate-200 dark:text-slate-700/60"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono text-3xl font-bold tabular-nums text-[var(--qh-text)]">
          {clamped}
        </span>
        <span className="text-xs font-medium text-[var(--qh-text-muted)]">
          of 100 · {classification}
        </span>
      </div>
    </div>
  );
};
