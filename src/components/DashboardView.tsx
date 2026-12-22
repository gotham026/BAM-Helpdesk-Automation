import React, { useState, useRef, useMemo } from 'react';
import {
  DashboardStats,
  BamTicket,
  TicketProcessing,
  AiDecisionRecord,
  AuditLogRecord,
} from '../types';
import {
  Activity,
  Search,
  ChevronRight,
  Radio,
} from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { CopyButton } from './CopyButton';
import { Timestamp } from './Timestamp';

interface DashboardViewProps {
  stats: DashboardStats;
  ticketsData?: Array<{
    ticket: BamTicket;
    processing: TicketProcessing | null;
    decision: AiDecisionRecord | null;
  }>;
  auditLogs?: AuditLogRecord[];
  onNavigate: (tab: string) => void;
  onSelectEntity?: (type: 'TRIP' | 'PART' | 'POLICY' | 'TICKET', id: string | number, data?: any) => void;
  onOpenTicketDetails?: (ticketId: number) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  stats,
  ticketsData = [],
  auditLogs = [],
  onNavigate,
  onSelectEntity,
  onOpenTicketDetails,
}) => {
  const [eventFilter, setEventFilter] = useState<string>('ALL');
  const [streamSearch, setStreamSearch] = useState<string>('');
  const streamContainerRef = useRef<HTMLDivElement>(null);

  // Derive workflow ticket lists dynamically from real ticket data
  const incomingTickets = useMemo(() => {
    return ticketsData
      .filter(
        ({ processing }) =>
          !processing ||
          processing.status === 'NEW' ||
          processing.status === 'DETECTED' ||
          processing.status === 'WAITING'
      )
      .map(({ ticket, processing, decision }) => ({
        id: ticket.id,
        title: ticket.title,
        status: processing?.status || 'WAITING',
        time: new Date(ticket.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        trip:
          decision?.entities?.tripId ||
          (ticket.title.match(/\btrip\s*#?\s*(\d{4,6})\b/i)
            ? ticket.title.match(/\btrip\s*#?\s*(\d{4,6})\b/i)![1]
            : null),
        part:
          decision?.entities?.partNumber ||
          decision?.entities?.partCode ||
          decision?.entities?.partName ||
          null,
        ticket,
        processing,
        decision,
      }));
  }, [ticketsData]);

  const processingTickets = useMemo(() => {
    return ticketsData
      .filter(
        ({ processing }) =>
          processing &&
          (processing.status === 'PROCESSING' ||
            processing.status === 'CLASSIFYING' ||
            processing.status === 'VALIDATING' ||
            processing.status === 'EXECUTING')
      )
      .map(({ ticket, processing, decision }) => ({
        id: ticket.id,
        title: ticket.title,
        intent: processing?.intent || decision?.intent || 'PROCESSING',
        conf:
          decision?.confidence !== undefined
            ? (decision.confidence * 100).toFixed(1)
            : '—',
        time: processing?.processingStartedAt
          ? new Date(processing.processingStartedAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })
          : new Date(ticket.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        trip:
          decision?.entities?.tripId ||
          (ticket.title.match(/\btrip\s*#?\s*(\d{4,6})\b/i)
            ? ticket.title.match(/\btrip\s*#?\s*(\d{4,6})\b/i)![1]
            : null),
        part:
          decision?.entities?.partNumber ||
          decision?.entities?.partCode ||
          decision?.entities?.partName ||
          null,
        ticket,
        processing,
        decision,
      }));
  }, [ticketsData]);

  const reviewTickets = useMemo(() => {
    return ticketsData
      .filter(
        ({ processing }) =>
          processing &&
          (processing.status === 'HUMAN_REVIEW' ||
            processing.status === 'WAITING_APPROVAL')
      )
      .map(({ ticket, processing, decision }) => ({
        id: ticket.id,
        title: ticket.title,
        intent: processing?.intent || decision?.intent || 'HUMAN_REVIEW',
        conf:
          decision?.confidence !== undefined
            ? (decision.confidence * 100).toFixed(1)
            : '—',
        reason: processing?.lastError || 'REQUIRES_OPERATOR_REVIEW',
        time: new Date(ticket.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        trip:
          decision?.entities?.tripId ||
          (ticket.title.match(/\btrip\s*#?\s*(\d{4,6})\b/i)
            ? ticket.title.match(/\btrip\s*#?\s*(\d{4,6})\b/i)![1]
            : null),
        part:
          decision?.entities?.partNumber ||
          decision?.entities?.partCode ||
          decision?.entities?.partName ||
          null,
        ticket,
        processing,
        decision,
      }));
  }, [ticketsData]);

  const completedTickets = useMemo(() => {
    return ticketsData
      .filter(
        ({ processing }) =>
          processing &&
          (processing.status === 'COMPLETED' ||
            processing.status === 'AUTO_APPROVED' ||
            processing.status === 'APPROVED')
      )
      .map(({ ticket, processing, decision }) => ({
        id: ticket.id,
        title: ticket.title,
        action: decision?.requestedAction || 'PROCESSED',
        result: processing?.status || 'COMPLETED',
        latency: processing?.durationMs
          ? `${(processing.durationMs / 1000).toFixed(2)}s`
          : processing?.completedAt && processing?.processingStartedAt
          ? `${((new Date(processing.completedAt).getTime() - new Date(processing.processingStartedAt).getTime()) / 1000).toFixed(2)}s`
          : '—',
        time: processing?.completedAt
          ? new Date(processing.completedAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })
          : new Date(ticket.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        trip:
          decision?.entities?.tripId ||
          (ticket.title.match(/\btrip\s*#?\s*(\d{4,6})\b/i)
            ? ticket.title.match(/\btrip\s*#?\s*(\d{4,6})\b/i)![1]
            : null),
        part:
          decision?.entities?.partNumber ||
          decision?.entities?.partCode ||
          decision?.entities?.partName ||
          null,
        ticket,
        processing,
        decision,
      }));
  }, [ticketsData]);

  // Derive live audit events directly from real audit logs
  const liveEvents = useMemo(() => {
    const rawLogs = auditLogs.length > 0 ? auditLogs : stats.recentAuditLogs || [];
    return rawLogs.map((log) => ({
      id: log.id,
      time: new Date(log.timestamp).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
      ticketId: log.ticketId || 0,
      event: log.eventType,
      detail: log.description,
      category:
        log.eventType.includes('FAIL') || log.eventType.includes('DENIED')
          ? 'FAILURE'
          : log.eventType.includes('REVIEW')
          ? 'REVIEW'
          : log.eventType.includes('AUTO_') ||
            log.eventType.includes('SUCCESS') ||
            log.eventType.includes('COMPLETED')
          ? 'SUCCESS'
          : 'ACTION',
    }));
  }, [auditLogs, stats.recentAuditLogs]);

  const filteredEvents = liveEvents.filter((e) => {
    const matchesFilter =
      eventFilter === 'ALL'
        ? true
        : eventFilter === 'SUCCESS'
        ? e.category === 'SUCCESS'
        : eventFilter === 'REVIEW'
        ? e.category === 'REVIEW'
        : eventFilter === 'FAILURE'
        ? e.category === 'FAILURE'
        : eventFilter === 'ACTION'
        ? e.category === 'ACTION'
        : true;

    const matchesSearch =
      !streamSearch ||
      e.detail.toLowerCase().includes(streamSearch.toLowerCase()) ||
      String(e.ticketId).includes(streamSearch) ||
      e.event.toLowerCase().includes(streamSearch.toLowerCase());

    return matchesFilter && matchesSearch;
  });

  return (
    <div className="h-full flex flex-col bg-[#e5e5e5] overflow-hidden select-none font-sans">
      
      {/* 1. COMPACT KPI TELEMETRY BAR */}
      <div className="bg-[#18181b] border-b border-zinc-800 text-zinc-300 px-4 py-2 flex items-center justify-between shrink-0 shadow-xs">
        <div className="flex items-center divide-x divide-zinc-800">
          
          <div className="flex items-center gap-2.5 pr-6">
            <span className="text-[9px] text-zinc-400 font-mono font-semibold uppercase tracking-wider">DETECTED TODAY</span>
            <button
              onClick={() => onNavigate('tickets')}
              className="font-mono font-bold text-white hover:text-blue-400 text-[13px] tabular-nums cursor-pointer"
            >
              {stats.ticketsDetectedToday}
            </button>
          </div>

          <div className="flex items-center gap-2.5 px-6">
            <span className="text-[9px] text-zinc-400 font-mono font-semibold uppercase tracking-wider">PROCESSED</span>
            <span className="font-mono font-bold text-zinc-200 text-[13px] tabular-nums">
              {stats.ticketsProcessedToday}
            </span>
          </div>

          <div className="flex items-center gap-2.5 px-6">
            <span className="text-[9px] text-zinc-400 font-mono font-semibold uppercase tracking-wider">AUTO APPROVED</span>
            <span className="font-mono font-bold text-emerald-400 text-[13px] tabular-nums">
              {stats.autoApprovedTickets}
            </span>
          </div>

          <div className="flex items-center gap-2.5 px-6">
            <span className="text-[9px] text-zinc-400 font-mono font-semibold uppercase tracking-wider">REVIEW QUEUE</span>
            <button
              onClick={() => onNavigate('human-review')}
              className={`font-mono font-bold text-[13px] tabular-nums cursor-pointer ${
                stats.humanReviewPending > 0 ? 'text-amber-400 hover:text-amber-300' : 'text-zinc-400'
              }`}
            >
              {stats.humanReviewPending}
            </button>
          </div>

          <div className="flex items-center gap-2.5 px-6">
            <span className="text-[9px] text-zinc-400 font-mono font-semibold uppercase tracking-wider">EXECUTED</span>
            <button
              onClick={() => onNavigate('executions')}
              className="font-mono font-bold text-blue-400 hover:text-blue-300 text-[13px] tabular-nums cursor-pointer"
            >
              {stats.successfullyExecuted}
            </button>
          </div>

          <div className="flex items-center gap-2.5 px-6">
            <span className="text-[9px] text-zinc-400 font-mono font-semibold uppercase tracking-wider">FAILED</span>
            <button
              onClick={() => onNavigate('failed')}
              className="font-mono font-bold text-zinc-400 hover:text-red-400 text-[13px] tabular-nums cursor-pointer"
            >
              {stats.failedExecutions || 0}
            </button>
          </div>

          <div className="flex items-center gap-2.5 pl-6">
            <span className="text-[9px] text-zinc-400 font-mono font-semibold uppercase tracking-wider">AVG PROCESSING</span>
            <span className="font-mono font-bold text-blue-400 text-[13px] tabular-nums">
              {stats.averageProcessingTimeMs ? `${(stats.averageProcessingTimeMs / 1000).toFixed(2)}s` : '—'}
            </span>
          </div>

        </div>

        {/* STREAM TELEMETRY STATUS */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-[#09090b] border border-zinc-800 px-2.5 py-1 rounded-sm text-[10px] text-zinc-400 font-mono">
            <Radio className="w-2.5 h-2.5 text-emerald-500 animate-pulse" />
            <span className="font-medium text-zinc-300">REALTIME DISPATCH FEED</span>
          </div>
        </div>
      </div>

      {/* 2. SPLIT WORKSPACE: STAGED WORKFLOW BOARD (TOP) + STREAM (BOTTOM) */}
      <div className="flex-1 overflow-hidden grid grid-rows-[1.25fr_1fr] gap-px bg-zinc-300">
        
        {/* TOP: LIVE WORKFLOW BOARD (4 COMPACT COLUMNS) */}
        <div className="bg-[#f4f4f5] p-3.5 overflow-hidden flex flex-col">
          <div className="text-[9.5px] font-mono font-bold text-zinc-500 uppercase tracking-wider mb-2.5 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <Activity className="w-3.5 h-3.5 text-zinc-600" />
              <span>LIVE WORKFLOW BOARD</span>
            </div>
            <span className="text-zinc-400 font-mono">4 PIPELINE PHASES ACTIVE</span>
          </div>

          <div className="grid grid-cols-4 gap-2.5 flex-1 min-h-0">
            
            {/* STAGE 1: INCOMING */}
            <div className="bg-white border border-zinc-300 rounded-sm flex flex-col shadow-xs overflow-hidden">
              <div className="px-3 py-1.5 bg-zinc-50 border-b border-zinc-200 flex items-center justify-between shrink-0 font-mono">
                <span className="font-bold text-zinc-800 text-[10px] uppercase tracking-wide">01 INCOMING</span>
                <span className="bg-zinc-200 text-zinc-700 text-[9px] font-bold px-1.5 py-0.2 rounded-xs tabular-nums">
                  {incomingTickets.length}
                </span>
              </div>
              <div className="p-2 space-y-1.5 flex-1 overflow-y-auto">
                {incomingTickets.length === 0 ? (
                  <div className="p-4 text-center text-zinc-400 italic font-mono text-[10px]">
                    No inbound tickets waiting
                  </div>
                ) : (
                  incomingTickets.map((t) => (
                    <div
                      key={t.id}
                      onClick={() => onSelectEntity?.('TICKET', t.id, t)}
                      className="p-2.5 bg-zinc-50 hover:bg-blue-50/50 border border-zinc-200 hover:border-blue-300 rounded-sm cursor-pointer transition-colors"
                    >
                      <div className="flex justify-between items-center mb-1">
                        <div className="flex items-center gap-1">
                          <span className="font-mono font-bold text-zinc-900 text-[11px]">HD-{t.id}</span>
                          <CopyButton text={`HD-${t.id}`} iconOnly />
                        </div>
                        <StatusBadge status="WAITING" size="sm" />
                      </div>
                      <div className="text-zinc-800 text-[11px] font-medium truncate mb-1.5 leading-snug">{t.title}</div>
                      <div className="flex items-center justify-between text-[9.5px] text-zinc-500 font-mono">
                        <span>{t.trip ? `TRIP #${t.trip}` : 'Trip not identified'}</span>
                        <span className="tabular-nums">{t.time}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* STAGE 2: PROCESSING */}
            <div className="bg-white border border-zinc-300 rounded-sm flex flex-col shadow-xs overflow-hidden">
              <div className="px-3 py-1.5 bg-purple-50/70 border-b border-purple-200 flex items-center justify-between shrink-0 font-mono">
                <span className="font-bold text-purple-900 text-[10px] uppercase tracking-wide">02 PROCESSING</span>
                <span className="bg-purple-200 text-purple-900 text-[9px] font-bold px-1.5 py-0.2 rounded-xs tabular-nums animate-pulse">
                  {processingTickets.length}
                </span>
              </div>
              <div className="p-2 space-y-1.5 flex-1 overflow-y-auto">
                {processingTickets.length === 0 ? (
                  <div className="p-4 text-center text-zinc-400 italic font-mono text-[10px]">
                    No tickets actively classifying
                  </div>
                ) : (
                  processingTickets.map((t) => (
                    <div
                      key={t.id}
                      onClick={() => onSelectEntity?.('TICKET', t.id, t)}
                      className="p-2.5 bg-purple-50/30 hover:bg-purple-50 border border-purple-200 hover:border-purple-300 rounded-sm cursor-pointer transition-colors"
                    >
                      <div className="flex justify-between items-center mb-1">
                        <div className="flex items-center gap-1">
                          <span className="font-mono font-bold text-zinc-900 text-[11px]">HD-{t.id}</span>
                          <CopyButton text={`HD-${t.id}`} iconOnly />
                        </div>
                        <span className="text-[9.5px] font-mono font-semibold text-purple-800 tabular-nums">
                          AI {t.conf}%
                        </span>
                      </div>
                      <div className="font-mono font-bold text-purple-900 text-[10px] truncate mb-1.5">{t.intent}</div>
                      <div className="flex items-center justify-between text-[9.5px] text-zinc-500 font-mono">
                        <span>{t.part ? `PART ${t.part}` : 'Part not identified'}</span>
                        <span className="tabular-nums">{t.time}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* STAGE 3: REVIEW REQUIRED */}
            <div className="bg-white border border-zinc-300 rounded-sm flex flex-col shadow-xs overflow-hidden">
              <div className="px-3 py-1.5 bg-amber-50/70 border-b border-amber-200 flex items-center justify-between shrink-0 font-mono">
                <span className="font-bold text-amber-900 text-[10px] uppercase tracking-wide">03 REVIEW</span>
                <span className="bg-amber-200 text-amber-900 text-[9px] font-bold px-1.5 py-0.2 rounded-xs tabular-nums">
                  {reviewTickets.length}
                </span>
              </div>
              <div className="p-2 space-y-1.5 flex-1 overflow-y-auto">
                {reviewTickets.length === 0 ? (
                  <div className="p-4 text-center text-zinc-400 italic font-mono text-[10px]">
                    No exceptions pending review
                  </div>
                ) : (
                  reviewTickets.map((t) => (
                    <div
                      key={t.id}
                      onClick={() => onNavigate('human-review')}
                      className="p-2.5 bg-amber-50/30 hover:bg-amber-50 border border-amber-200 hover:border-amber-400 rounded-sm cursor-pointer transition-colors"
                    >
                      <div className="flex justify-between items-center mb-1">
                        <div className="flex items-center gap-1">
                          <span className="font-mono font-bold text-zinc-900 text-[11px]">HD-{t.id}</span>
                          <CopyButton text={`HD-${t.id}`} iconOnly />
                        </div>
                        <StatusBadge status="REVIEW REQUIRED" size="sm" />
                      </div>
                      <div className="text-[9.5px] font-mono text-red-700 truncate mb-1.5 font-medium">EXC: {t.reason}</div>
                      <div className="flex items-center justify-between text-[9.5px] text-zinc-500 font-mono">
                        <span>{t.trip ? `TRIP #${t.trip}` : 'Trip not identified'}</span>
                        <span className="text-amber-800 font-bold hover:underline">DESK &rarr;</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* STAGE 4: COMPLETED */}
            <div className="bg-white border border-zinc-300 rounded-sm flex flex-col shadow-xs overflow-hidden">
              <div className="px-3 py-1.5 bg-emerald-50/70 border-b border-emerald-200 flex items-center justify-between shrink-0 font-mono">
                <span className="font-bold text-emerald-900 text-[10px] uppercase tracking-wide">04 COMPLETED</span>
                <span className="bg-emerald-200 text-emerald-900 text-[9px] font-bold px-1.5 py-0.2 rounded-xs tabular-nums">
                  {completedTickets.length}
                </span>
              </div>
              <div className="p-2 space-y-1.5 flex-1 overflow-y-auto">
                {completedTickets.length === 0 ? (
                  <div className="p-4 text-center text-zinc-400 italic font-mono text-[10px]">
                    No completed executions
                  </div>
                ) : (
                  completedTickets.map((t) => (
                    <div
                      key={t.id}
                      onClick={() => onOpenTicketDetails?.(t.id)}
                      className="p-2.5 bg-emerald-50/20 hover:bg-emerald-50/50 border border-emerald-200 hover:border-emerald-300 rounded-sm cursor-pointer transition-colors"
                    >
                      <div className="flex justify-between items-center mb-1">
                        <div className="flex items-center gap-1">
                          <span className="font-mono font-bold text-zinc-900 text-[11px]">HD-{t.id}</span>
                          <CopyButton text={`HD-${t.id}`} iconOnly />
                        </div>
                        <StatusBadge status="COMPLETED" size="sm" />
                      </div>
                      <div className="font-mono font-bold text-emerald-800 text-[10px] truncate mb-1.5">{t.action}</div>
                      <div className="flex items-center justify-between text-[9.5px] text-zinc-500 font-mono">
                        <span className="tabular-nums">{t.latency}</span>
                        <span className="tabular-nums">{t.time}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>
        </div>

        {/* BOTTOM: LIVE EVENTS STREAM */}
        <div className="bg-[#18181b] text-zinc-300 flex flex-col overflow-hidden">
          <div className="h-9 px-4 border-b border-zinc-800 bg-[#09090b] flex items-center justify-between shrink-0 font-mono">
            <div className="flex items-center gap-3">
              <Activity className="w-3.5 h-3.5 text-blue-400" />
              <span className="font-bold text-zinc-200 text-[10px] uppercase tracking-wider">
                LIVE EVENTS STREAM
              </span>
            </div>
            
            <div className="flex items-center gap-2">
              {/* MINI SEARCH */}
              <div className="flex items-center bg-zinc-900 border border-zinc-700 px-2 py-0.5 rounded text-[9.5px]">
                <Search className="w-2.5 h-2.5 text-zinc-500 mr-1.5" />
                <input
                  type="text"
                  placeholder="Filter events..."
                  value={streamSearch}
                  onChange={(e) => setStreamSearch(e.target.value)}
                  className="bg-transparent border-none outline-none text-zinc-200 placeholder:text-zinc-600 w-28 text-[9.5px] font-mono"
                />
              </div>

              {/* FILTER BY SUCCESS, REVIEW, FAILURE, ACTION TYPE */}
              {(['ALL', 'SUCCESS', 'REVIEW', 'FAILURE', 'ACTION'] as const).map((filter) => (
                <button
                  key={filter}
                  onClick={() => setEventFilter(filter)}
                  className={`px-2 py-0.5 rounded text-[9px] font-bold transition-colors cursor-pointer ${
                    eventFilter === filter
                      ? 'bg-blue-600 text-white'
                      : 'bg-zinc-800 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {filter}
                </button>
              ))}
            </div>
          </div>

          <div ref={streamContainerRef} className="flex-1 overflow-y-auto p-2 space-y-0.5">
            {filteredEvents.length === 0 ? (
              <div className="py-8 text-center text-zinc-500 font-mono text-[11px] italic">
                No telemetry events recorded for current filter.
              </div>
            ) : (
              filteredEvents.map((evt) => (
                <div
                  key={evt.id}
                  className="flex items-center gap-3 py-1.5 px-3 hover:bg-zinc-800/50 rounded transition-colors text-[11px] font-mono"
                >
                  <Timestamp date={evt.time} technical className="w-24 shrink-0 text-[10px]" />
                  <div className="flex items-center gap-1 w-24 shrink-0">
                    {evt.ticketId > 0 ? (
                      <>
                        <button
                          onClick={() => onOpenTicketDetails?.(evt.ticketId)}
                          className="font-bold text-blue-400 hover:underline text-left cursor-pointer tabular-nums"
                        >
                          HD-{evt.ticketId}
                        </button>
                        <CopyButton text={`HD-${evt.ticketId}`} iconOnly />
                      </>
                    ) : (
                      <span className="text-zinc-500 italic">SYSTEM</span>
                    )}
                  </div>
                  <div className="w-28 shrink-0">
                    <StatusBadge status={evt.event} size="sm" />
                  </div>
                  <span className="text-zinc-300 flex-1 truncate text-[11px] font-sans">{evt.detail}</span>
                  {evt.ticketId > 0 && (
                    <button
                      onClick={() => onOpenTicketDetails?.(evt.ticketId)}
                      className="text-zinc-500 hover:text-zinc-200 p-1 rounded cursor-pointer"
                      title="Inspect Ticket Trace"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
