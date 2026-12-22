import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { useToast } from '../context/ToastContext';

interface CopyButtonProps {
  text: string;
  label?: string;
  showToastOnCopy?: boolean;
  toastMessage?: string;
  className?: string;
  iconOnly?: boolean;
}

export const CopyButton: React.FC<CopyButtonProps> = ({
  text,
  label,
  showToastOnCopy = false,
  toastMessage,
  className = '',
  iconOnly = false,
}) => {
  const [copied, setCopied] = useState(false);
  const { showToast } = useToast();

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopied(true);

    if (showToastOnCopy) {
      showToast(toastMessage || `Copied ${text}`, 'info', 2000);
    }

    setTimeout(() => {
      setCopied(false);
    }, 1500);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={copied ? 'Copied to clipboard' : `Copy "${text}"`}
      className={`inline-flex items-center gap-1 font-mono transition-colors cursor-pointer select-none ${
        copied
          ? 'text-emerald-600 bg-emerald-50 border-emerald-300'
          : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200/60'
      } ${className}`}
    >
      {copied ? (
        <>
          <Check className="w-3 h-3 text-emerald-600 shrink-0" />
          {!iconOnly && <span className="text-[9.5px] font-bold text-emerald-600">Copied</span>}
        </>
      ) : (
        <>
          <Copy className="w-3 h-3 shrink-0" />
          {!iconOnly && label && <span className="text-[9.5px]">{label}</span>}
        </>
      )}
    </button>
  );
};
