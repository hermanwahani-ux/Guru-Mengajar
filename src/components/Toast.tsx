import React, { useEffect } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface Props {
  toast: ToastMessage | null;
  onClose: () => void;
}

export const Toast: React.FC<Props> = ({ toast, onClose }) => {
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onClose, 4200);
    return () => clearTimeout(t);
  }, [toast, onClose]);

  if (!toast) return null;

  return (
    <div
      className="no-print fixed bottom-5 right-5 z-50 max-w-sm flex items-start gap-3 px-4 py-3 rounded-2xl shadow-xl border text-sm font-medium"
      style={{
        backgroundColor: toast.type === 'error' ? '#FEF2F2' : '#FFFFFF',
        borderColor: toast.type === 'error' ? '#FECACA' : '#D9CEF0',
        color: toast.type === 'error' ? '#991B1B' : '#211245',
      }}
      role="status"
      aria-live="polite"
    >
      {toast.type === 'error' ? (
        <AlertCircle className="w-5 h-5 shrink-0 text-red-600 mt-0.5" />
      ) : (
        <CheckCircle2 className="w-5 h-5 shrink-0 text-[#4E967D] mt-0.5" />
      )}
      <span className="leading-snug flex-1">{toast.text}</span>
      <button
        type="button"
        onClick={onClose}
        className="text-[#665888] hover:text-[#211245] p-0.5 rounded-lg"
        aria-label="Tutup pemberitahuan"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};
