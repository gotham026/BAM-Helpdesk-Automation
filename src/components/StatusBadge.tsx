import React from 'react';
import { ProcessingStatus } from '../types';

export type UnifiedStatus =
  | 'PROCESSING'
  | 'WAITING'
  | 'REVIEW REQUIRED'
  | 'AUTO APPROVED'
  | 'EXECUTING'
  | 'VERIFIED'
  | 'COMPLETED'
  | 'FAILED'
  | 'BLOCKED'
  | 'DISABLED';

interface StatusBadgeProps {
  status: string | ProcessingStatus;
  size?: 'sm' | 'md';
  showDot?: boolean;
  className?: string;
}

export function normalizeStatus(rawStatus: string | ProcessingStatus): UnifiedStatus {
  const s = String(rawStatus || '').toUpperCase().trim();

  if (s === 'PROCESSING' || s === 'CLASSIFYING' || s === 'VALIDATING' || s === 'NEW' || s === 'DETECTED') {
    return 'PROCESSING';
  }
  if (s === 'WAITING' || s === 'WAITING_APPROVAL' || s === 'PENDING' || s === 'IN_QUEUE' || s === 'JUST ARRIVED') {
    return 'WAITING';
  }
  if (s === 'REVIEW REQUIRED' || s === 'HUMAN_REVIEW' || s === 'REVIEW' || s === 'NEEDS REVIEW') {
    return 'REVIEW REQUIRED';
  }
  if (s === 'AUTO APPROVED' || s === 'AUTO_APPROVED' || s === 'APPROVED') {
    return 'AUTO APPROVED';
  }
  if (s === 'EXECUTING' || s === 'RUNNING') {
    return 'EXECUTING';
  }
  if (s === 'VERIFIED' || s === 'VERIFYING') {
    return 'VERIFIED';
  }
  if (s === 'COMPLETED' || s === 'SUCCESS' || s === 'DRY_RUN_SIMULATED' || s === 'DRY_RUN_COMPLETED') {
    return 'COMPLETED';
  }
  if (s === 'FAILED' || s === 'REJECTED' || s === 'ERROR') {
    return 'FAILED';
  }
  if (s === 'BLOCKED') {
    return 'BLOCKED';
  }
  if (s === 'DISABLED' || s === 'OFF') {
    return 'DISABLED';
  }

  return 'PROCESSING';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  size = 'sm',
  showDot = true,
  className = '',
}) => {
  const unified = normalizeStatus(status);

  // Semantic styles adhering to zero-pill discipline: subtle backgrounds, 1px border, compact monospace
  let dotColor = 'bg-blue-500';
  let badgeClasses = 'bg-blue-50 text-blue-700 border-blue-200';

  switch (unified) {
    case 'PROCESSING':
      dotColor = 'bg-purple-500 animate-pulse';
      badgeClasses = 'bg-purple-50 text-purple-700 border-purple-200';
      break;
    case 'WAITING':
      dotColor = 'bg-zinc-400';
      badgeClasses = 'bg-zinc-100 text-zinc-600 border-zinc-200';
      break;
    case 'REVIEW REQUIRED':
      dotColor = 'bg-amber-500';
      badgeClasses = 'bg-amber-50 text-amber-700 border-amber-300';
      break;
    case 'AUTO APPROVED':
      dotColor = 'bg-teal-500';
      badgeClasses = 'bg-teal-50 text-teal-700 border-teal-300';
      break;
    case 'EXECUTING':
      dotColor = 'bg-blue-600 animate-ping';
      badgeClasses = 'bg-blue-50 text-blue-700 border-blue-300';
      break;
    case 'VERIFIED':
      dotColor = 'bg-emerald-600';
      badgeClasses = 'bg-emerald-50 text-emerald-800 border-emerald-300';
      break;
    case 'COMPLETED':
      dotColor = 'bg-emerald-500';
      badgeClasses = 'bg-emerald-50 text-emerald-700 border-emerald-200';
      break;
    case 'FAILED':
      dotColor = 'bg-rose-500';
      badgeClasses = 'bg-rose-50 text-rose-700 border-rose-300';
      break;
    case 'BLOCKED':
      dotColor = 'bg-red-600';
      badgeClasses = 'bg-red-50 text-red-800 border-red-300';
      break;
    case 'DISABLED':
      dotColor = 'bg-zinc-400';
      badgeClasses = 'bg-zinc-100 text-zinc-500 border-zinc-200';
      break;
  }

  const sizeClass =
    size === 'sm'
      ? 'text-[9.5px] px-1.5 py-0.5 tracking-tight'
      : 'text-[10px] px-2 py-0.5 tracking-normal';

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-mono font-medium rounded-sm border shrink-0 uppercase select-none ${sizeClass} ${badgeClasses} ${className}`}
    >
      {showDot && (
        <span className="relative flex h-1.5 w-1.5 shrink-0">
          <span className={`inline-flex rounded-full h-1.5 w-1.5 ${dotColor}`} />
        </span>
      )}
      <span>{unified}</span>
    </span>
  );
};
