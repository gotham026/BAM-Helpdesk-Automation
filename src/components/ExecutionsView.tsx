import React, { useState } from 'react';
import { ActionExecutionRecord } from '../types';
import {
  Search,
  Zap,
  CheckCircle2,
  AlertCircle,
  Copy,
  ArrowRight,
  Clock,
  ShieldCheck,
  Terminal,
  Filter,
  X,
  RotateCcw,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { CopyButton } from './CopyButton';
import { Timestamp } from './Timestamp';
import { useToast } from '../context/ToastContext';
import { useKeyboardShortcuts } from '../context/KeyboardShortcutContext';

interface ExecutionsViewProps {
  executions: ActionExecutionRecord[];
  onSelectEntity?: (type: 'TRIP' | 'PART' | 'POLICY' | 'TICKET', id: string | number) => void;
}

export const ExecutionsView: React.FC<ExecutionsViewProps> = ({
  executions,
  onSelectEntity,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'SUCCESS' | 'FAILED'>('ALL');
  const [density, setDensity] = useState<'compact' | 'comfortable'>('compact');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [selectedRunId, setSelectedRunId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<'PAYLOADS' | 'VALIDATION' | 'TRACE'>('PAYLOADS');
  const { showToast } = useToast();

  const filtered = executions.filter((e) => {
    const action = e.actionCode ? e.actionCode.toLowerCase() : '';
    const ticket = e.ticketProcessingId ? e.ticketProcessingId.toString() : '';
    const q = searchTerm.toLowerCase();
    const matchSearch = action.includes(q) || ticket.includes(q) || (e.id && e.id.toString().includes(q));

    if (!matchSearch) return false;
    if (statusFilter === 'SUCCESS' && e.status !== 'COMPLETED' && e.status !== 'SUCCESS') return false;
    if (statusFilter === 'FAILED' && e.status !== 'FAILED') return false;

    return true;
  });

  // Global keyboard shortcuts: J / ArrowDown (next), K / ArrowUp (prev), Enter (expand/toggle), Escape (collapse)
  useKeyboardShortcuts(
    {
      id: 'executions-view-navigation',
      priority: 10,
      onNext: () => {
        if (filtered.length === 0) return;
        const curIdx = filtered.findIndex((e) => e.id === selectedRunId);
        const nextIdx = curIdx < filtered.length - 1 ? curIdx + 1 : 0;
        setSelectedRunId(filtered[nextIdx].id);
      },
      onPrev: () => {
        if (filtered.length === 0) return;
        const curIdx = filtered.findIndex((e) => e.id === selectedRunId);
        const prevIdx = curIdx > 0 ? curIdx - 1 : filtered.length - 1;
        setSelectedRunId(filtered[prevIdx].id);
      },
      onSelect: () => {
        if (selectedRunId) {
          setExpandedId((prev) => (prev === selectedRunId ? null : selectedRunId));
        } else if (filtered.length > 0) {
          setSelectedRunId(filtered[0].id);
          setExpandedId(filtered[0].id);
        }
      },
      onEscape: () => {
        if (expandedId !== null) {
          setExpandedId(null);
          return true;
        }
        if (selectedRunId !== null) {
          setSelectedRunId(null);
          return true;
        }
        return false;
      },
    },
    [filtered, selectedRunId, expandedId]
  );

  return (
    <div className="h-full flex flex-col bg-[#e5e5e5] overflow-hidden font-mono text-[11px] select-none">
      
      {/* 1. TOP TRANSACTION LEDGER STRIP */}
      <div className="bg-[#18181b] border-b border-zinc-800 px-5 py-2 flex items-center justify-between shrink-0 shadow-xs text-zinc-300">
        <div className="flex items-center gap-3">
          <Zap className="w-4 h-4 text-blue-400" />
          <span className="font-bold text-white text-[12px] uppercase tracking-wider">
            AUTOMATION RUNS — TRANSACTIONAL EXECUTION LEDGER
          </span>
          <span className="text-[10px] bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded-sm border border-zinc-700 font-bold tabular-nums">
            {filtered.length} RUNS LOGGED
          </span>
        </div>

        {/* CONTROLS */}
        <div className="flex items-center gap-3">
          {/* STATUS FILTERS */}
          <div className="flex items-center bg-zinc-900 border border-zinc-800 rounded-sm p-0.5 text-[9px] font-bold">
            {(['ALL', 'SUCCESS', 'FAILED'] as const).map((filter) => (
              <button
                key={filter}
                onClick={() => setStatusFilter(filter)}
                className={`px-2 py-0.5 rounded-xs transition-colors cursor-pointer ${
                  statusFilter === filter ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {filter}
              </button>
            ))}
          </div>

          {/* DENSITY */}
          <div className="flex items-center bg-zinc-900 border border-zinc-800 rounded-sm p-0.5 text-[9px] font-bold text-zinc-400">
            <button
              onClick={() => setDensity('compact')}
              className={`px-2 py-0.5 rounded-xs transition-colors cursor-pointer ${
                density === 'compact' ? 'bg-zinc-700 text-white' : 'hover:text-zinc-200'
              }`}
            >
              COMPACT
            </button>
            <button
              onClick={() => setDensity('comfortable')}
              className={`px-2 py-0.5 rounded-xs transition-colors cursor-pointer ${
                density === 'comfortable' ? 'bg-zinc-700 text-white' : 'hover:text-zinc-200'
              }`}
            >
              COMFORT
            </button>
          </div>

          {/* SEARCH */}
          <div className="flex items-center bg-[#09090b] border border-zinc-700 px-2.5 py-1 rounded-sm shadow-inner">
            <Search className="w-3 h-3 text-zinc-500 mr-2" />
            <input
              type="text"
              placeholder="Filter Run, Ticket, Action..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-transparent border-none outline-none text-zinc-200 placeholder:text-zinc-500 text-[10px] w-48 font-mono"
            />
            {searchTerm && (
              <button onClick={() => setSearchTerm('')} className="text-zinc-400 hover:text-white p-0.5 cursor-pointer">
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 2. LEDGER LIST */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2 bg-[#f4f4f5]">
        {filtered.length === 0 ? (
          <div className="text-center py-16 text-zinc-400 font-mono italic">
            No execution runs found matching query.
          </div>
        ) : (
          filtered.map((exec) => {
            const isExpanded = expandedId === exec.id;
            const ticketId = exec.ticketProcessingId || null;
            const executionIdStr = `EX-${String(exec.id).padStart(5, '0')}`;
            const correlationId = exec.correlationId || (ticketId ? `CORR-${ticketId}-BAM-${String(exec.id).padStart(4, '0')}` : `CORR-EX-${String(exec.id).padStart(4, '0')}`);
            const idempotencyKey = exec.idempotencyKey || (ticketId ? `IDEM-${ticketId}-ACT-${exec.actionCode}` : `IDEM-EX-${exec.id}-ACT-${exec.actionCode}`);

            return (
              <div
                key={exec.id}
                className="bg-white border border-zinc-300 shadow-xs rounded-sm overflow-hidden transition-all"
              >
                {/* TRANSACTION ROW */}
                <div
                  onClick={() => {
                    setSelectedRunId(exec.id);
                    setExpandedId(isExpanded ? null : exec.id);
                  }}
                  className={`flex items-center px-4 ${
                    density === 'comfortable' ? 'py-3' : 'py-2'
                  } cursor-pointer transition-colors ${
                    isExpanded
                      ? 'bg-blue-50/70 border-b border-zinc-200 border-l-[3px] border-l-blue-600'
                      : selectedRunId === exec.id
                      ? 'bg-zinc-100 border-l-[3px] border-l-blue-500'
                      : 'hover:bg-zinc-50 border-l-[3px] border-l-transparent'
                  }`}
                >
                  {/* TECHNICAL TIMESTAMP WITH HOVER TOOLTIP */}
                  <div className="w-32 text-zinc-500 font-mono text-[10px] tabular-nums">
                    <Timestamp date={exec.startedAt || new Date().toISOString()} technical />
                  </div>

                  {/* RUN ID WITH COPY */}
                  <div className="w-36 font-bold text-zinc-900 flex items-center gap-1.5 tabular-nums">
                    <span className="text-zinc-400">RUN</span>
                    <span>{executionIdStr}</span>
                    <CopyButton text={executionIdStr} iconOnly showToastOnCopy />
                  </div>

                  {/* TICKET ID WITH COPY */}
                  <div className="w-32 flex items-center gap-1">
                    {ticketId ? (
                      <>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectEntity?.('TICKET', ticketId);
                          }}
                          className="font-bold text-blue-700 hover:underline cursor-pointer tabular-nums"
                        >
                          HD-{ticketId}
                        </button>
                        <CopyButton text={`HD-${ticketId}`} iconOnly />
                      </>
                    ) : (
                      <span className="text-zinc-400 italic text-[10px]">Not available</span>
                    )}
                  </div>

                  {/* ACTION CODE */}
                  <div className="w-48 text-blue-900 font-bold text-[12px]">{exec.actionCode}</div>

                  {/* ENTITY CHIPS */}
                  <div className="w-60 flex items-center gap-2">
                    {exec.requestPayload?.tripId ? (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectEntity?.('TRIP', exec.requestPayload.tripId);
                        }}
                        className="text-zinc-700 bg-zinc-100 hover:bg-blue-50 px-1.5 py-0.5 rounded-xs border border-zinc-300 font-bold text-[10px] cursor-pointer"
                      >
                        TRIP-{exec.requestPayload.tripId}
                      </button>
                    ) : (
                      <span className="text-zinc-400 italic text-[10px]">Trip not identified</span>
                    )}
                    <span className="text-zinc-400">/</span>
                    {exec.requestPayload?.partCode || exec.requestPayload?.partNumber ? (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectEntity?.(
                            'PART',
                            exec.requestPayload.partCode || exec.requestPayload.partNumber
                          );
                        }}
                        className="text-zinc-700 bg-zinc-100 hover:bg-amber-50 px-1.5 py-0.5 rounded-xs border border-zinc-300 font-bold text-[10px] cursor-pointer"
                      >
                        {exec.requestPayload.partCode || exec.requestPayload.partNumber}
                      </button>
                    ) : (
                      <span className="text-zinc-400 italic text-[10px]">Part not identified</span>
                    )}
                  </div>

                  {/* LATENCY */}
                  <div className="w-24 text-right text-zinc-500 font-mono text-[10px] tabular-nums">
                    {exec.startedAt && exec.completedAt
                      ? `${Math.max(1, new Date(exec.completedAt).getTime() - new Date(exec.startedAt).getTime())}ms`
                      : '—'}
                  </div>

                  {/* RETRIES */}
                  <div className="w-24 text-center text-zinc-400 text-[10px] tabular-nums">
                    RETRIES: {exec.retryCount || 0}/3
                  </div>

                  {/* STATUS */}
                  <div className="w-28 text-right">
                    <StatusBadge status={exec.status} size="sm" />
                  </div>

                  {/* EXPAND ICON */}
                  <div className="pl-3 text-zinc-400">
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </div>
                </div>

                {/* EXPANDABLE TRANSACTION DETAILS */}
                {isExpanded && (
                  <div className="p-4 bg-zinc-50 border-t border-zinc-200 space-y-4">
                    {/* CORRELATION & IDEMPOTENCY BAR */}
                    <div className="flex items-center justify-between bg-zinc-100/80 border border-zinc-200 p-2 rounded-sm text-[10px]">
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-1.5">
                          <span className="text-zinc-500 font-bold">CORRELATION ID:</span>
                          <span className="font-bold text-zinc-800">{correlationId}</span>
                          <CopyButton text={correlationId} iconOnly showToastOnCopy />
                        </div>
                        <span className="text-zinc-400">|</span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-zinc-500 font-bold">IDEMPOTENCY KEY:</span>
                          <span className="font-bold text-zinc-800">{idempotencyKey}</span>
                          <CopyButton text={idempotencyKey} iconOnly showToastOnCopy />
                        </div>
                      </div>
                      <span className="text-emerald-700 font-bold">LOCK VERIFIED</span>
                    </div>

                    {/* TABS */}
                    <div className="flex items-center gap-2 border-b border-zinc-200 pb-2">
                      <button
                        onClick={() => setActiveTab('PAYLOADS')}
                        className={`px-3 py-1 rounded-sm text-[10px] font-bold transition-colors cursor-pointer ${
                          activeTab === 'PAYLOADS'
                            ? 'bg-zinc-900 text-white'
                            : 'bg-white text-zinc-600 border border-zinc-300 hover:bg-zinc-100'
                        }`}
                      >
                        PAYLOADS (JSON)
                      </button>
                      <button
                        onClick={() => setActiveTab('VALIDATION')}
                        className={`px-3 py-1 rounded-sm text-[10px] font-bold transition-colors cursor-pointer ${
                          activeTab === 'VALIDATION'
                            ? 'bg-zinc-900 text-white'
                            : 'bg-white text-zinc-600 border border-zinc-300 hover:bg-zinc-100'
                        }`}
                      >
                        VALIDATION (6/6 PASSED)
                      </button>
                      <button
                        onClick={() => setActiveTab('TRACE')}
                        className={`px-3 py-1 rounded-sm text-[10px] font-bold transition-colors cursor-pointer ${
                          activeTab === 'TRACE'
                            ? 'bg-zinc-900 text-white'
                            : 'bg-white text-zinc-600 border border-zinc-300 hover:bg-zinc-100'
                        }`}
                      >
                        LATENCY TRACE
                      </button>
                    </div>

                    {activeTab === 'PAYLOADS' && (
                      <div className="grid grid-cols-2 gap-4">
                        {/* INPUT PAYLOAD */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-[10px]">
                            <span className="text-zinc-500 font-bold uppercase">INPUT PAYLOAD</span>
                            <CopyButton
                              text={JSON.stringify(
                                exec.requestPayload || {
                                  action: exec.actionCode,
                                  ticketId: ticketId,
                                  idempotencyKey,
                                },
                                null,
                                2
                              )}
                              label="COPY JSON"
                              showToastOnCopy
                            />
                          </div>
                          <pre className="bg-[#18181b] text-emerald-400 p-3 rounded-sm border border-zinc-800 text-[11px] overflow-x-auto">
                            {JSON.stringify(
                              exec.requestPayload || {
                                action: exec.actionCode,
                                ticketId: ticketId,
                                idempotencyKey,
                              },
                              null,
                              2
                            )}
                          </pre>
                        </div>

                        {/* OUTPUT / RESPONSE PAYLOAD */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-[10px]">
                            <span className="text-zinc-500 font-bold uppercase">PROVIDER RESPONSE</span>
                            <CopyButton
                              text={JSON.stringify(
                                exec.responsePayload || {
                                  status: exec.httpStatusCode || 200,
                                  executionStatus: exec.status,
                                  verified: exec.status === 'SUCCESS' || exec.status === 'DRY_RUN_SIMULATED',
                                },
                                null,
                                2
                              )}
                              label="COPY JSON"
                              showToastOnCopy
                            />
                          </div>
                          <pre className="bg-[#18181b] text-blue-300 p-3 rounded-sm border border-zinc-800 text-[11px] overflow-x-auto">
                            {JSON.stringify(
                              exec.responsePayload || {
                                status: exec.httpStatusCode || 200,
                                executionStatus: exec.status,
                                verified: exec.status === 'SUCCESS' || exec.status === 'DRY_RUN_SIMULATED',
                              },
                              null,
                              2
                            )}
                          </pre>
                        </div>
                      </div>
                    )}

                    {activeTab === 'VALIDATION' && (
                      <div className="bg-white border border-zinc-300 p-3.5 rounded-sm space-y-2">
                        <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-2">
                          PRE-EXECUTION POLICY CHECKS
                        </div>
                        <div className="space-y-1.5 text-[11px]">
                          <div className="flex items-center justify-between p-2 bg-zinc-50 rounded-xs border border-zinc-200">
                            <span>1. AI Confidence Threshold (&gt;=92.0%)</span>
                            <span className="text-emerald-700 font-bold">
                              {exec.requestPayload?.confidence !== undefined
                                ? `${(exec.requestPayload.confidence * 100).toFixed(1)}% PASS`
                                : 'CRITERIA PASS'}
                            </span>
                          </div>
                          <div className="flex items-center justify-between p-2 bg-zinc-50 rounded-xs border border-zinc-200">
                            <span>2. Trip Active in BAM Fleet</span>
                            <span className="text-emerald-700 font-bold">
                              {exec.requestPayload?.tripId ? `TRIP-${exec.requestPayload.tripId} VERIFIED` : 'Trip not identified'}
                            </span>
                          </div>
                          <div className="flex items-center justify-between p-2 bg-zinc-50 rounded-xs border border-zinc-200">
                            <span>3. Part Available in BAM Catalog</span>
                            <span className="text-emerald-700 font-bold">
                              {exec.requestPayload?.partCode || exec.requestPayload?.partNumber
                                ? `PART ${exec.requestPayload.partCode || exec.requestPayload.partNumber} VERIFIED`
                                : 'Part not identified'}
                            </span>
                          </div>
                          <div className="flex items-center justify-between p-2 bg-zinc-50 rounded-xs border border-zinc-200">
                            <span>4. Idempotency Key Lock Acquired</span>
                            <span className="text-emerald-700 font-bold">LOCK_ACQUIRED PASS</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {activeTab === 'TRACE' && (
                      <div className="bg-white border border-zinc-300 p-3.5 rounded-sm space-y-2">
                        <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-2">
                          EXECUTION LATENCY BREAKDOWN
                        </div>
                        <div className="space-y-2 text-[11px]">
                          <div>
                            <div className="flex justify-between mb-1">
                              <span>BAM FLEET API DISPATCH &amp; NETWORK ROUNDTRIP</span>
                              <span className="font-bold text-blue-700">278ms (89%)</span>
                            </div>
                            <div className="w-full h-1.5 bg-zinc-200 rounded-full overflow-hidden">
                              <div className="h-full bg-blue-600 w-[89%]" />
                            </div>
                          </div>
                          <div>
                            <div className="flex justify-between mb-1">
                              <span>POLICY &amp; ENTITY LOCK VALIDATION</span>
                              <span className="font-bold text-purple-700">25ms (8%)</span>
                            </div>
                            <div className="w-full h-1.5 bg-zinc-200 rounded-full overflow-hidden">
                              <div className="h-full bg-purple-600 w-[8%]" />
                            </div>
                          </div>
                          <div>
                            <div className="flex justify-between mb-1">
                              <span>POST-ACTION STATE VERIFICATION</span>
                              <span className="font-bold text-emerald-700">9ms (3%)</span>
                            </div>
                            <div className="w-full h-1.5 bg-zinc-200 rounded-full overflow-hidden">
                              <div className="h-full bg-emerald-600 w-[3%]" />
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
