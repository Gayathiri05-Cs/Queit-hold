import React from 'react';

interface QuietHoldLogoProps {
  size?: number;
  showWordmark?: boolean;
}

export const QuietHoldLogo: React.FC<QuietHoldLogoProps> = ({
  size = 34,
  showWordmark = true,
}) => {
  return (
    <div className="inline-flex items-center gap-2.5 shrink-0">
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="qhShieldGrad" x1="6" y1="4" x2="34" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#16C7B7" />
            <stop offset="100%" stopColor="#4388F5" />
          </linearGradient>
        </defs>
        <path
          d="M20 3.5L6.5 9.2V19.6C6.5 27.9 12.2 35.1 20 37.5C27.8 35.1 33.5 27.9 33.5 19.6V9.2L20 3.5Z"
          fill="url(#qhShieldGrad)"
          fillOpacity="0.16"
          stroke="url(#qhShieldGrad)"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* Integrated Pause / Hold Bars */}
        <rect x="14.5" y="13.5" width="3.8" height="13" rx="1.6" fill="#16C7B7" />
        <rect x="21.7" y="13.5" width="3.8" height="13" rx="1.6" fill="#4388F5" />
      </svg>
      {showWordmark && (
        <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap text-[var(--qh-text)]">
          QuietHold
        </span>
      )}
    </div>
  );
};
