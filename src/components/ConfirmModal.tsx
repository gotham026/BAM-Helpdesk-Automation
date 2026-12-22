import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'primary';
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  title,
  description,
  confirmLabel = 'CONFIRM ACTION',
  cancelLabel = 'CANCEL',
  variant = 'danger',
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[110] bg-zinc-950/60 backdrop-blur-[2px] flex items-center justify-center p-4 font-mono select-none">
      <div className="bg-[#18181b] border border-zinc-700 w-full max-w-md rounded-sm shadow-2xl overflow-hidden flex flex-col text-zinc-200">
        
        {/* HEADER */}
        <div className="px-5 py-3.5 border-b border-zinc-800 flex items-center justify-between bg-[#111113]">
          <div className="flex items-center gap-2.5">
            <div className={`p-1 rounded ${variant === 'danger' ? 'bg-red-950/80 text-red-400' : 'bg-amber-950/80 text-amber-400'}`}>
              <AlertTriangle className="w-4 h-4" />
            </div>
            <span className="font-bold text-[12px] uppercase tracking-wider text-white">
              {title}
            </span>
          </div>
          <button
            onClick={onCancel}
            className="p-1 text-zinc-500 hover:text-zinc-200 transition-colors rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* CONTENT */}
        <div className="p-5 space-y-3">
          <p className="text-zinc-300 font-sans text-[12px] leading-relaxed">
            {description}
          </p>
          <div className="bg-zinc-900 border border-zinc-800 p-2.5 rounded-sm text-[10px] text-zinc-400">
            <span className="text-amber-400 font-bold">WARNING:</span> This action will be recorded in the forensic audit ledger with your operator ID.
          </div>
        </div>

        {/* ACTIONS */}
        <div className="px-5 py-3 border-t border-zinc-800 bg-[#111113] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[10px] font-bold rounded-sm border border-zinc-700 transition-colors uppercase tracking-wider"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onCancel();
            }}
            className={`px-3.5 py-1.5 text-white text-[10px] font-bold rounded-sm shadow-sm transition-all uppercase tracking-wider flex items-center gap-1.5 ${
              variant === 'danger'
                ? 'bg-red-600 hover:bg-red-700 text-white'
                : 'bg-amber-600 hover:bg-amber-700 text-white'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
