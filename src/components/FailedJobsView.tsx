import React, { useState } from 'react';
import { TicketProcessing, ProcessingStatus } from '../types';
import {
  AlertOctagon,
  RefreshCw,
  Search,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  ShieldAlert,
  ArrowRight,
  Filter,
  UserCheck,
} from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { ConfirmModal } from './ConfirmModal';
import { CopyButton } from './CopyButton';
import { Timestamp } from './Timestamp';
import { useToast } from '../context/ToastContext';

interface FailedJobsViewProps {
  failedJobs: TicketProcessing[];
  onRetry?: (ticketId: number) => void;
  onSelectEntity?: (type: 'TRIP' | 'PART' | 'POLICY' | 'TICKET', id: string | number) => void;
  onNavigateToTab?: (tab: string) => void;
}

export const FailedJobsView: React.FC<FailedJobsViewProps> = ({
  failedJobs,
  onRetry,
  onSelectEntity,
  onNavigateToTab,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedJob, setSelectedJob] = useState<TicketProcessing | null>(failedJobs[0] || null);
  const [filterType, setFilterType] = useState<'ALL' | 'RETRIABLE' | 'BLOCKED'>('ALL');
  const [retryModalJobId, setRetryModalJobId] = useState<number | null>(null);
  const [retryingId, setRetryingId] = useState<number | null>(null);
  const { showToast } = useToast();

  const displayJobs: TicketProcessing[] = failedJobs;

  const filtered = displayJobs.filter((job) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      String(job.bamTicketId).includes(q) ||
      job.ticketTitle.toLowerCase().includes(q) ||
      (job.lastError && job.lastError.toLowerCase().includes(q)) ||
      job.correlationId.toLowerCase().includes(q);

    const isRetriable = job.retryCount < 3;
    if (filterType === 'RETRIABLE') return matchesSearch && isRetriable;
    if (filterType === 'BLOCKED') return matchesSearch && !isRetriable;
    return matchesSearch;
  });

  const handleExecuteRetry = async (ticketId: number) => {
    if (!onRetry) return;
    setRetryingId(ticketId);
    try {
      await onRetry(ticketId);
      showToast(`Retry queued for ticket HD-${ticketId}`, 'info');
    } catch {
      showToast(`Failed to dispatch retry for ticket HD-${ticketId}`, 'error');
    } finally {
      setRetryingId(null);
      setRetryModalJobId(null);
    }
  };

  return (
    <div className="h-full flex flex-col bg-[#e5e5e5] overflow-hidden font-mono text-[11px] select-none">
      
      {/* 1. TOP STRIP */}
      <div className="bg-[#18181b] border-b border-zinc-800 px-5 py-2 flex items-center justify-between shrink-0 shadow-xs text-zinc-300">
        <div className="flex items-center gap-3">
          <AlertOctagon className="w-4 h-4 text-rose-500" />
          <span className="font-bold text-white text-[12px] uppercase tracking-wider">
            EXCEPTION RECOVERY &amp; FAILED OPERATIONS
          </span>
          <span className="text-[10px] bg-rose-950 text-rose-400 px-2 py-0.5 rounded-sm border border-rose-800 font-bold tabular-nums">
            {filtered.length} EXCEPTIONS
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* SEARCH */}
          <div className="flex items-center bg-[#09090b] border border-zinc-700 px-2 py-1 rounded-sm shadow-inner">
            <Search className="w-3 h-3 text-zinc-500 mr-2" />
            <input
              type="text"
              placeholder="Search error, ticket, trace..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-transparent border-none outline-none text-zinc-200 placeholder:text-zinc-500 text-[10px] w-48 font-mono"
            />
          </div>

          {/* FILTER PILLS */}
          <div className="flex items-center bg-zinc-900 border border-zinc-800 rounded-sm p-0.5 text-[9px] font-bold">
            {(['ALL', 'RETRIABLE', 'BLOCKED'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setFilterType(t)}
                className={`px-2 py-0.5 rounded-xs transition-colors cursor-pointer ${
                  filterType === t ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 2. SPLIT WORKSPACE: FAILED LIST (LEFT) + DIAGNOSTIC INSPECTOR (RIGHT) */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* LEFT: TABLE / LIST */}
        <div className="w-[480px] bg-white border-r border-zinc-300 flex flex-col shrink-0 overflow-hidden shadow-xs">
          <div className="px-3.5 py-2 bg-zinc-100 border-b border-zinc-200 flex items-center justify-between text-[9.5px] text-zinc-500 uppercase font-semibold tracking-wider">
            <span>FAILED TRANSACTION</span>
            <span>RETRY ELIGIBILITY</span>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-zinc-200">
            {filtered.length === 0 ? (
              <div className="p-8 text-center text-zinc-500 space-y-2">
                <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto" />
                <div className="font-bold text-zinc-700 text-[12px]">NO FAILED JOBS DETECTED</div>
                <div className="text-zinc-500 font-sans text-[11px] max-w-xs mx-auto">
                  All pipeline executions are running nominal with zero unhandled exceptions.
                </div>
              </div>
            ) : (
              filtered.map((job) => {
                const isSelected = selectedJob?.id === job.id;
                const canRetry = job.retryCount < 3;
                return (
                  <div
                    key={job.id}
                    onClick={() => setSelectedJob(job)}
                    className={`p-3 cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-rose-50/80 border-l-[3px] border-l-rose-500'
                        : 'hover:bg-zinc-50 border-l-[3px] border-l-transparent'
                    }`}
                  >
                    <div className="flex justify-between items-center mb-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-zinc-900 text-[11px] tabular-nums">
                          HD-{job.bamTicketId}
                        </span>
                        <CopyButton text={`HD-${job.bamTicketId}`} iconOnly />
                      </div>
                      <StatusBadge status={canRetry ? 'FAILED' : 'BLOCKED'} size="sm" />
                    </div>

                    <div className="text-zinc-800 text-[11px] font-sans font-medium truncate mb-1">
                      {job.ticketTitle}
                    </div>

                    <div className="text-[10px] text-rose-700 font-mono line-clamp-1 mb-1.5">
                      {job.lastError || 'UNKNOWN_EXCEPTION'}
                    </div>

                    <div className="flex items-center justify-between text-[9.5px] text-zinc-500">
                      <span className="tabular-nums">RETRIES: {job.retryCount}/3</span>
                      <span className="font-bold text-zinc-700">
                        {canRetry ? 'ELIGIBLE FOR RETRY' : 'MAX RETRIES EXCEEDED'}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT: DIAGNOSTIC & RECOVERY DESK */}
        <div className="flex-1 bg-[#f4f4f5] p-5 overflow-y-auto">
          {selectedJob ? (
            <div className="max-w-2xl space-y-4">
              
              {/* WHAT FAILED */}
              <div className="bg-white border border-zinc-300 rounded-sm p-4 shadow-xs space-y-2">
                <div className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest flex items-center justify-between">
                  <span>1. WHAT FAILED</span>
                  <CopyButton text={`HD-${selectedJob.bamTicketId}`} label="COPY ID" />
                </div>
                <div className="flex items-center justify-between">
                  <div className="font-bold text-zinc-900 text-[13px]">
                    HD-{selectedJob.bamTicketId}: {selectedJob.ticketTitle}
                  </div>
                  <button
                    onClick={() => onSelectEntity?.('TICKET', selectedJob.bamTicketId)}
                    className="text-blue-600 hover:underline text-[10px] font-bold cursor-pointer"
                  >
                    INSPECT CONTEXT &rarr;
                  </button>
                </div>
                <div className="text-zinc-600 font-sans text-[11px] bg-zinc-50 p-2.5 rounded-sm border border-zinc-200">
                  {selectedJob.ticketDescription}
                </div>
              </div>

              {/* WHY IT FAILED */}
              <div className="bg-rose-50/70 border border-rose-300 rounded-sm p-4 shadow-xs space-y-2">
                <div className="text-[9px] font-bold text-rose-800 uppercase tracking-widest flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5" /> 2. WHY IT FAILED (ROOT CAUSE)
                </div>
                <div className="font-mono text-rose-950 font-bold text-[12px] bg-white/90 p-3 rounded-sm border border-rose-200 break-words">
                  {selectedJob.lastError}
                </div>
                <div className="grid grid-cols-2 gap-3 text-[10px] text-zinc-600 pt-1">
                  <div>
                    <span className="font-semibold text-zinc-500">CORRELATION TRACE ID:</span>
                    <div className="font-mono text-zinc-800 flex items-center gap-1">
                      <span className="truncate">{selectedJob.correlationId}</span>
                      <CopyButton text={selectedJob.correlationId} iconOnly showToastOnCopy />
                    </div>
                  </div>
                  <div>
                    <span className="font-semibold text-zinc-500">DETECTED:</span>
                    <div className="font-mono text-zinc-800">
                      <Timestamp date={selectedJob.detectedAt} />
                    </div>
                  </div>
                </div>
              </div>

              {/* WHETHER IT CAN BE RETRIED */}
              <div className="bg-white border border-zinc-300 rounded-sm p-4 shadow-xs space-y-2">
                <div className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest">
                  3. RETRY ELIGIBILITY &amp; ATTEMPTS
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        selectedJob.retryCount < 3 ? 'bg-emerald-500' : 'bg-rose-500'
                      }`}
                    />
                    <span className="font-bold text-zinc-800 text-[11.5px]">
                      {selectedJob.retryCount < 3
                        ? `CAN BE RETRIED (${3 - selectedJob.retryCount} ATTEMPTS REMAINING)`
                        : 'TERMINAL FAILURE — MANUAL ACTION MANDATORY'}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-zinc-500 tabular-nums">
                    {selectedJob.retryCount} of 3 RETRIES
                  </span>
                </div>
              </div>

              {/* WHAT THE USER CAN DO NEXT (CLEAR BUTTON HIERARCHY) */}
              <div className="bg-white border border-zinc-300 rounded-sm p-4 shadow-xs space-y-3">
                <div className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest">
                  4. WHAT OPERATOR CAN DO NEXT
                </div>
                <div className="flex items-center gap-3">
                  {selectedJob.retryCount < 3 ? (
                    <button
                      type="button"
                      disabled={retryingId === selectedJob.bamTicketId}
                      onClick={() => setRetryModalJobId(selectedJob.bamTicketId)}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-sm text-[10px] font-bold tracking-wider flex items-center gap-2 shadow-xs transition-colors uppercase cursor-pointer"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${
                          retryingId === selectedJob.bamTicketId ? 'animate-spin' : ''
                        }`}
                      />
                      RETRY OPERATION PIPELINE
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => onNavigateToTab?.('human-review')}
                    className="px-3.5 py-2 bg-zinc-900 hover:bg-zinc-800 text-white rounded-sm text-[10px] font-bold tracking-wider flex items-center gap-1.5 shadow-xs transition-colors uppercase cursor-pointer"
                  >
                    <UserCheck className="w-3.5 h-3.5" /> ESCALATE TO DECISION DESK
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigateToTab?.('audit')}
                    className="px-3 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-sm text-[10px] font-bold tracking-wider transition-colors uppercase border border-zinc-300 cursor-pointer"
                  >
                    VIEW FORENSIC TRACE
                  </button>
                </div>
              </div>

            </div>
          ) : (
            <div className="text-zinc-400 italic flex items-center justify-center h-full">
              SELECT AN EXCEPTION JOB TO INSPECT DIAGNOSTICS
            </div>
          )}
        </div>

      </div>

      {/* CONFIRMATION BEFORE RETRYING */}
      <ConfirmModal
        isOpen={retryModalJobId !== null}
        title="RETRY AUTOMATION OPERATION?"
        description={`Attempting to re-execute ticket HD-${retryModalJobId}. The system will re-check policies, acquire an idempotency lock, and re-invoke the backend dispatch gateway.`}
        confirmLabel="DISPATCH RETRY"
        cancelLabel="CANCEL"
        variant="primary"
        onConfirm={() => {
          if (retryModalJobId) handleExecuteRetry(retryModalJobId);
        }}
        onCancel={() => setRetryModalJobId(null)}
      />
    </div>
  );
};
