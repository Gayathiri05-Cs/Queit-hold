import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useQuietHold } from '../context/QuietHoldContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useQuietHold();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-full max-w-sm px-4 sm:px-0 pointer-events-none">
      {toasts.map((toast) => {
        const Icon =
          toast.variant === 'success'
            ? CheckCircle2
            : toast.variant === 'error' || toast.variant === 'warning'
              ? AlertCircle
              : Info;
        const accent =
          toast.variant === 'success'
            ? 'text-emerald-500'
            : toast.variant === 'error'
              ? 'text-red-500'
              : toast.variant === 'warning'
                ? 'text-amber-500'
                : 'text-[#16C7B7]';

        return (
          <div
            key={toast.id}
            className="qh-surface pointer-events-auto rounded-xl p-4 shadow-xl flex items-start gap-3"
          >
            <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${accent}`} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[var(--qh-text)]">{toast.title}</p>
              <p className="text-xs text-[var(--qh-text-muted)] mt-0.5 leading-relaxed">
                {toast.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="p-1 rounded-md text-[var(--qh-text-muted)] hover:bg-slate-500/10"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
