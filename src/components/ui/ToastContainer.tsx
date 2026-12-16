import React from 'react';
import { AlertCircle, CheckCircle2, Info, X, AlertTriangle } from 'lucide-react';
import { usePantrix } from '../../context/PantrixContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = usePantrix();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-4 z-50 flex flex-col gap-2.5 sm:right-6 sm:bottom-6"
    >
      {toasts.map((toast) => {
        const icon =
          toast.variant === 'success' ? (
            <CheckCircle2 className="h-5 w-5 text-[#38A169]" />
          ) : toast.variant === 'warning' ? (
            <AlertTriangle className="h-5 w-5 text-[#E8A33A]" />
          ) : toast.variant === 'danger' ? (
            <AlertCircle className="h-5 w-5 text-[#E05252]" />
          ) : (
            <Info className="h-5 w-5 text-[#FF8A3D]" />
          );

        const border =
          toast.variant === 'success'
            ? 'border-[#BCE5CE]'
            : toast.variant === 'warning'
              ? 'border-[#F6D8A8]'
              : toast.variant === 'danger'
                ? 'border-[#F5BDBD]'
                : 'border-[#FAD29B]';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center gap-3 rounded-2xl border ${border} bg-white px-4 py-3 shadow-lg transition-all`}
          >
            {icon}
            <p className="text-sm font-medium text-[#292929]">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="ml-2 rounded-lg p-1 text-[#8C847C] hover:bg-[#FFF9F1] hover:text-[#292929]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
