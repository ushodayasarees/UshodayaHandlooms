import React from 'react';
import { X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useStore();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0 no-print">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 text-sm shadow-lg border ${
            toast.type === 'error'
              ? 'bg-[#3B1816] text-[#FAF6F0] border-[#7D322E]'
              : toast.type === 'info'
              ? 'bg-white text-[#2A1810] border-[#E8DDD0]'
              : 'bg-[#2A1810] text-[#FAF6F0] border-[#B88A44]/50'
          }`}
        >
          <span>{toast.text}</span>
          <button
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="opacity-75 hover:opacity-100 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};
