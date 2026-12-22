import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  ChevronRight,
  Terminal,
  FileText,
  MapPin,
  Wrench,
  Shield,
  Activity,
  ArrowRight,
  RefreshCw,
  Hash,
  Copy,
  Check,
} from 'lucide-react';
import { BamTicket, TicketProcessing, AiDecisionRecord, AutomationRule, ActionExecutionRecord } from '../types';
import { useToast } from '../context/ToastContext';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (tab: string) => void;
  ticketsData?: { ticket: BamTicket; processing: TicketProcessing | null; decision: AiDecisionRecord | null }[];
  rules?: AutomationRule[];
  executions?: ActionExecutionRecord[];
  onSelectEntity?: (type: 'TRIP' | 'PART' | 'POLICY' | 'TICKET', id: string | number, data?: any) => void;
  onOpenTicketDetails?: (ticketId: number) => void;
  onRefresh?: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  onNavigate,
  ticketsData = [],
  rules = [],
  executions = [],
  onSelectEntity,
  onOpenTicketDetails,
  onRefresh,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        if (isOpen) {
          onClose();
        } else {
          document.getElementById('cmd-trigger')?.click();
        }
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // Standard commands
  const commands = useMemo(
    () => [
      {
        id: 'cmd-ops',
        label: 'Open Operations',
        shortcut: 'G O',
        action: () => onNavigate('dashboard'),
        category: 'NAVIGATION',
      },
      {
        id: 'cmd-review',
        label: 'Open Review Queue',
        shortcut: 'G R',
        action: () => onNavigate('human-review'),
        category: 'NAVIGATION',
      },
      {
        id: 'cmd-failed',
        label: 'Open Failed Executions',
        shortcut: 'G F',
        action: () => onNavigate('failed'),
        category: 'NAVIGATION',
      },
      {
        id: 'cmd-rules',
        label: 'Open Automation Policies',
        shortcut: 'G P',
        action: () => onNavigate('rules'),
        category: 'NAVIGATION',
      },
      {
        id: 'cmd-settings',
        label: 'Open System Status',
        shortcut: 'G S',
        action: () => onNavigate('settings'),
        category: 'NAVIGATION',
      },
      {
        id: 'cmd-refresh',
        label: 'Refresh Current View',
        shortcut: 'R',
        action: () => {
          onRefresh?.();
          showToast('Refreshing telemetry feeds...', 'info', 1500);
        },
        category: 'SYSTEM',
      },
      {
        id: 'cmd-export-csv',
        label: 'Export Tickets to CSV Report',
        shortcut: 'CSV',
        action: () => {
          if (ticketsData.length === 0) {
            showToast('No tickets available to export', 'error', 2000);
            return;
          }
          const headers = [
            'Ticket ID',
            'Request Title',
            'Priority',
            'Status',
            'Intent',
            'Confidence (%)',
            'Trip ID',
            'Part Code',
            'Action Code',
            'Decision',
            'Created By',
            'Created At',
          ];
          const escapeCsv = (val: any): string => {
            if (val === null || val === undefined) return '""';
            return `"${String(val).replace(/"/g, '""')}"`;
          };
          const rows = ticketsData.map(({ ticket, processing, decision }) => {
            const tripId =
              decision?.entities?.tripId ||
              (ticket.title.match(/\btrip\s*#?\s*(\d{4,6})\b/i)
                ? ticket.title.match(/\btrip\s*#?\s*(\d{4,6})\b/i)![1]
                : '');
            const partCode =
              decision?.entities?.partNumber ||
              decision?.entities?.partCode ||
              decision?.entities?.partName ||
              '';
            const conf =
              decision?.confidence !== undefined
                ? (decision.confidence * 100).toFixed(1)
                : '';
            return [
              `HD-${ticket.id}`,
              ticket.title,
              ticket.priority || 'Normal',
              processing?.status || ticket.status || 'NEW',
              processing?.intent || decision?.intent || 'Not identified',
              conf,
              tripId,
              partCode,
              decision?.requestedAction || '',
              processing?.status === 'AUTO_APPROVED' || processing?.status === 'COMPLETED'
                ? 'AUTO_APPROVED'
                : processing?.status === 'HUMAN_REVIEW'
                ? 'HUMAN_REVIEW'
                : 'PROCESSING',
              ticket.createdBy || 'System',
              ticket.createdAt || '',
            ].map(escapeCsv).join(',');
          });
          const csvContent = [headers.map(escapeCsv).join(','), ...rows].join('\r\n');
          const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
          link.href = url;
          link.setAttribute('download', `bam-tickets-export-${timestamp}.csv`);
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(url);
          showToast(`Exported ${ticketsData.length} tickets to CSV`, 'success', 2500);
        },
        category: 'SYSTEM',
      },
      {
        id: 'cmd-filter-ticket',
        label: 'Search Ticket by ID',
        shortcut: 'HD-',
        action: () => setQuery('HD-'),
        category: 'QUICK FILTER',
      },
      {
        id: 'cmd-filter-trip',
        label: 'Search Trip by ID',
        shortcut: 'TRIP-',
        action: () => setQuery('TRIP-'),
        category: 'QUICK FILTER',
      },
      {
        id: 'cmd-filter-part',
        label: 'Search Part Code',
        shortcut: 'PART:',
        action: () => setQuery('PART:'),
        category: 'QUICK FILTER',
      },
      {
        id: 'cmd-filter-corr',
        label: 'Search Correlation ID',
        shortcut: 'CORR-',
        action: () => setQuery('CORR-'),
        category: 'QUICK FILTER',
      },
    ],
    [onNavigate, onRefresh, showToast]
  );

  // Grouped search results based on query
  const groupedResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    const cleanQ = q.replace(/^(hd-|trip-|part:|corr-)/i, '').trim();

    if (!q) {
      return {
        commands,
        tickets: [],
        trips: [],
        parts: [],
        rules: [],
        executions: [],
        correlations: [],
      };
    }

    // 1. Matching commands
    const matchedCommands = commands.filter(
      (c) => c.label.toLowerCase().includes(q) || c.category.toLowerCase().includes(q)
    );

    // 2. Matching Tickets
    const matchedTickets = ticketsData
      .filter(({ ticket, decision }) => {
        const idStr = `hd-${ticket.id}`.toLowerCase();
        const numStr = ticket.id.toString();
        return (
          idStr.includes(q) ||
          numStr.includes(cleanQ) ||
          ticket.title.toLowerCase().includes(q) ||
          (decision?.intent && decision.intent.toLowerCase().includes(q))
        );
      })
      .slice(0, 5)
      .map(({ ticket, processing, decision }) => ({
        id: `ticket-${ticket.id}`,
        ticketId: ticket.id,
        label: `HD-${ticket.id}`,
        subtext: ticket.title,
        status: processing?.status || 'NEW',
        type: 'TICKET' as const,
        action: () => {
          onSelectEntity?.('TICKET', ticket.id, { ticket, processing, decision });
          onOpenTicketDetails?.(ticket.id);
        },
      }));

    // 3. Matching Trips (Dynamic only from ticket/decision entities)
    const tripSet = new Map<string, any>();
    ticketsData.forEach(({ ticket, decision }) => {
      const tripId = decision?.entities?.tripId || (ticket.title.match(/\b\d{5}\b/) ? ticket.title.match(/\b\d{5}\b/)![0] : null);
      if (tripId && (`trip-${tripId}`.toLowerCase().includes(q) || tripId.includes(cleanQ) || `trip #${tripId}`.toLowerCase().includes(q))) {
        tripSet.set(tripId, {
          id: `trip-${tripId}`,
          tripId,
          label: `TRIP-${tripId}`,
          subtext: `Associated with HD-${ticket.id}`,
          type: 'TRIP' as const,
          action: () => onSelectEntity?.('TRIP', tripId),
        });
      }
    });

    // 4. Matching Parts (Dynamic only from tickets and decisions)
    const partSet = new Map<string, any>();
    ticketsData.forEach(({ decision }) => {
      const part = decision?.entities?.partNumber || decision?.entities?.partCode || decision?.entities?.partName;
      if (part && (part.toLowerCase().includes(q) || cleanQ.toUpperCase() === part.toUpperCase() || `part:${part.toLowerCase()}`.includes(q))) {
        partSet.set(part, {
          id: `part-${part}`,
          partCode: part,
          label: `PART ${part}`,
          subtext: decision?.entities?.partName || 'BAM Catalog Certified Inventory',
          type: 'PART' as const,
          action: () => onSelectEntity?.('PART', part),
        });
      }
    });

    // 5. Matching Rules
    const matchedRules = rules
      .filter((r) => r.name.toLowerCase().includes(q) || `pol-${r.id}`.toLowerCase().includes(q) || r.actionCode.toLowerCase().includes(q))
      .slice(0, 4)
      .map((r) => ({
        id: `rule-${r.id}`,
        ruleId: r.id,
        label: `${r.name}`,
        subtext: `POL-${r.id} • ${r.intent} → ${r.actionCode}`,
        type: 'RULE' as const,
        action: () => {
          onSelectEntity?.('POLICY', r.id);
          onNavigate('rules');
        },
      }));

    // 6. Matching Executions (Real execution ledger only)
    const matchedExecutions = executions
      .filter((e) => `ex-${String(e.id).padStart(5, '0')}`.toLowerCase().includes(q) || String(e.id).includes(cleanQ) || (e.actionCode && e.actionCode.toLowerCase().includes(q)))
      .slice(0, 4)
      .map((e) => ({
        id: `exec-${e.id}`,
        execId: e.id,
        label: `EX-${String(e.id).padStart(5, '0')}`,
        subtext: `${e.actionCode} (HD-${e.ticketProcessingId || 'Not available'})`,
        type: 'EXECUTION' as const,
        action: () => onNavigate('executions'),
      }));

    // 7. Correlation ID pattern matching (Dynamic from real decisions and executions)
    const correlations: any[] = [];
    const knownCorrelations = new Set<string>();
    ticketsData.forEach(({ decision }) => {
      if (decision?.correlationId) knownCorrelations.add(decision.correlationId);
    });
    executions.forEach((e) => {
      if (e.correlationId) knownCorrelations.add(e.correlationId);
    });

    Array.from(knownCorrelations).forEach((corr) => {
      if (q.includes('corr') || corr.toLowerCase().includes(cleanQ)) {
        correlations.push({
          id: `corr-${corr}`,
          label: corr,
          subtext: 'Idempotency Lock & Audit Trace Tag',
          type: 'CORRELATION' as const,
          action: () => {
            navigator.clipboard.writeText(corr);
            showToast(`Copied Correlation ID: ${corr}`, 'success');
          },
        });
      }
    });

    return {
      commands: matchedCommands,
      tickets: matchedTickets,
      trips: Array.from(tripSet.values()).slice(0, 4),
      parts: Array.from(partSet.values()).slice(0, 4),
      rules: matchedRules,
      executions: matchedExecutions,
      correlations,
    };
  }, [query, commands, ticketsData, rules, executions, onSelectEntity, onOpenTicketDetails, onNavigate, showToast]);

  // Flattened array for keyboard arrow navigation
  const flattenedItems = useMemo(() => {
    const list: any[] = [];
    if (groupedResults.tickets.length > 0) list.push(...groupedResults.tickets);
    if (groupedResults.trips.length > 0) list.push(...groupedResults.trips);
    if (groupedResults.parts.length > 0) list.push(...groupedResults.parts);
    if (groupedResults.rules.length > 0) list.push(...groupedResults.rules);
    if (groupedResults.executions.length > 0) list.push(...groupedResults.executions);
    if (groupedResults.correlations.length > 0) list.push(...groupedResults.correlations);
    if (groupedResults.commands.length > 0) list.push(...groupedResults.commands);
    return list;
  }, [groupedResults]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (flattenedItems.length === 0 ? 0 : (prev + 1) % flattenedItems.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (flattenedItems.length === 0 ? 0 : (prev - 1 + flattenedItems.length) % flattenedItems.length));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const current = flattenedItems[selectedIndex];
      if (current) {
        current.action();
        onClose();
      }
    }
  };

  if (!isOpen) return null;

  let runningIndex = -1;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[100] bg-zinc-950/60 backdrop-blur-xs flex items-start justify-center pt-24 font-mono select-none animate-in fade-in duration-100"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-zinc-900 border border-zinc-700 rounded-sm shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col focus-within:border-zinc-500"
      >
        {/* INPUT HEADER */}
        <div className="flex items-center px-4 py-3 border-b border-zinc-800 bg-[#111113]">
          <Terminal className="w-4 h-4 text-blue-400 mr-3 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Type a command or search Ticket, Trip, Part, Rule, Execution, Correlation ID..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            className="w-full bg-transparent text-[12px] text-zinc-100 focus:outline-none placeholder:text-zinc-600 font-mono"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="text-zinc-500 hover:text-zinc-300 text-[10px] px-1.5 py-0.5 rounded mr-2"
            >
              CLEAR
            </button>
          )}
          <div className="flex items-center gap-1">
            <kbd className="text-[9px] text-zinc-400 bg-zinc-800 border border-zinc-700 px-1.5 py-0.5 rounded-sm">
              ESC
            </kbd>
          </div>
        </div>

        {/* RESULTS CONTAINER */}
        <div className="max-h-[60vh] overflow-y-auto p-2 divide-y divide-zinc-800/60">
          {flattenedItems.length === 0 ? (
            <div className="py-12 text-center text-[11px] text-zinc-500 font-mono">
              No matching tickets, trips, rules, or commands for "{query}"
            </div>
          ) : (
            <>
              {/* TICKETS SECTION */}
              {groupedResults.tickets.length > 0 && (
                <div className="pb-2">
                  <div className="px-3 pt-2 pb-1 text-[9px] font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-1.5">
                    <FileText className="w-3 h-3 text-blue-400" />
                    <span>TICKETS</span>
                  </div>
                  {groupedResults.tickets.map((t) => {
                    runningIndex++;
                    const isSelected = selectedIndex === runningIndex;
                    return (
                      <button
                        key={t.id}
                        onClick={() => {
                          t.action();
                          onClose();
                        }}
                        className={`w-full text-left px-3 py-2 rounded-sm text-[11px] flex items-center justify-between transition-colors cursor-pointer ${
                          isSelected ? 'bg-zinc-800 text-white border-l-2 border-l-blue-500' : 'text-zinc-300 hover:bg-zinc-800/60'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 truncate">
                          <span className="font-bold text-blue-400 tabular-nums">{t.label}</span>
                          <span className="text-zinc-400 truncate text-[10.5px] font-sans">{t.subtext}</span>
                        </div>
                        <span className="text-[9px] text-zinc-500 bg-zinc-800 px-1.5 py-0.5 rounded border border-zinc-700 shrink-0">
                          {t.status}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* TRIPS SECTION */}
              {groupedResults.trips.length > 0 && (
                <div className="py-2">
                  <div className="px-3 pb-1 text-[9px] font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-1.5">
                    <MapPin className="w-3 h-3 text-emerald-400" />
                    <span>TRIPS</span>
                  </div>
                  {groupedResults.trips.map((tr) => {
                    runningIndex++;
                    const isSelected = selectedIndex === runningIndex;
                    return (
                      <button
                        key={tr.id}
                        onClick={() => {
                          tr.action();
                          onClose();
                        }}
                        className={`w-full text-left px-3 py-2 rounded-sm text-[11px] flex items-center justify-between transition-colors cursor-pointer ${
                          isSelected ? 'bg-zinc-800 text-white border-l-2 border-l-emerald-500' : 'text-zinc-300 hover:bg-zinc-800/60'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="font-bold text-emerald-400 tabular-nums">{tr.label}</span>
                          <span className="text-zinc-400 text-[10.5px] font-sans">{tr.subtext}</span>
                        </div>
                        <span className="text-[9px] text-zinc-500 uppercase">Context Rail</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* PARTS SECTION */}
              {groupedResults.parts.length > 0 && (
                <div className="py-2">
                  <div className="px-3 pb-1 text-[9px] font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-1.5">
                    <Wrench className="w-3 h-3 text-amber-400" />
                    <span>PARTS</span>
                  </div>
                  {groupedResults.parts.map((p) => {
                    runningIndex++;
                    const isSelected = selectedIndex === runningIndex;
                    return (
                      <button
                        key={p.id}
                        onClick={() => {
                          p.action();
                          onClose();
                        }}
                        className={`w-full text-left px-3 py-2 rounded-sm text-[11px] flex items-center justify-between transition-colors cursor-pointer ${
                          isSelected ? 'bg-zinc-800 text-white border-l-2 border-l-amber-500' : 'text-zinc-300 hover:bg-zinc-800/60'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="font-bold text-amber-400">{p.label}</span>
                          <span className="text-zinc-400 text-[10.5px] font-sans">{p.subtext}</span>
                        </div>
                        <span className="text-[9px] text-zinc-500 uppercase">Warehouse Check</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* RULES SECTION */}
              {groupedResults.rules.length > 0 && (
                <div className="py-2">
                  <div className="px-3 pb-1 text-[9px] font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-1.5">
                    <Shield className="w-3 h-3 text-purple-400" />
                    <span>RULES</span>
                  </div>
                  {groupedResults.rules.map((r) => {
                    runningIndex++;
                    const isSelected = selectedIndex === runningIndex;
                    return (
                      <button
                        key={r.id}
                        onClick={() => {
                          r.action();
                          onClose();
                        }}
                        className={`w-full text-left px-3 py-2 rounded-sm text-[11px] flex items-center justify-between transition-colors cursor-pointer ${
                          isSelected ? 'bg-zinc-800 text-white border-l-2 border-l-purple-500' : 'text-zinc-300 hover:bg-zinc-800/60'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="font-bold text-purple-400">{r.label}</span>
                          <span className="text-zinc-400 text-[10.5px] font-sans">{r.subtext}</span>
                        </div>
                        <span className="text-[9px] text-zinc-500 uppercase">Policy Canvas</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* EXECUTIONS SECTION */}
              {groupedResults.executions.length > 0 && (
                <div className="py-2">
                  <div className="px-3 pb-1 text-[9px] font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-1.5">
                    <Activity className="w-3 h-3 text-blue-400" />
                    <span>EXECUTIONS</span>
                  </div>
                  {groupedResults.executions.map((e) => {
                    runningIndex++;
                    const isSelected = selectedIndex === runningIndex;
                    return (
                      <button
                        key={e.id}
                        onClick={() => {
                          e.action();
                          onClose();
                        }}
                        className={`w-full text-left px-3 py-2 rounded-sm text-[11px] flex items-center justify-between transition-colors cursor-pointer ${
                          isSelected ? 'bg-zinc-800 text-white border-l-2 border-l-blue-500' : 'text-zinc-300 hover:bg-zinc-800/60'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="font-bold text-zinc-200 tabular-nums">{e.label}</span>
                          <span className="text-zinc-400 text-[10.5px] font-sans">{e.subtext}</span>
                        </div>
                        <span className="text-[9px] text-zinc-500 uppercase">Ledger</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* CORRELATIONS SECTION */}
              {groupedResults.correlations.length > 0 && (
                <div className="py-2">
                  <div className="px-3 pb-1 text-[9px] font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-1.5">
                    <Hash className="w-3 h-3 text-cyan-400" />
                    <span>CORRELATION IDs</span>
                  </div>
                  {groupedResults.correlations.map((c) => {
                    runningIndex++;
                    const isSelected = selectedIndex === runningIndex;
                    return (
                      <button
                        key={c.id}
                        onClick={() => {
                          c.action();
                          onClose();
                        }}
                        className={`w-full text-left px-3 py-2 rounded-sm text-[11px] flex items-center justify-between transition-colors cursor-pointer ${
                          isSelected ? 'bg-zinc-800 text-white border-l-2 border-l-cyan-500' : 'text-zinc-300 hover:bg-zinc-800/60'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="font-bold text-cyan-300 tabular-nums">{c.label}</span>
                          <span className="text-zinc-400 text-[10.5px] font-sans">{c.subtext}</span>
                        </div>
                        <span className="text-[9px] text-cyan-400 font-bold flex items-center gap-1">
                          <Copy className="w-3 h-3" /> COPY
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* COMMANDS SECTION */}
              {groupedResults.commands.length > 0 && (
                <div className="py-2">
                  <div className="px-3 pb-1 text-[9px] font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-1.5">
                    <Terminal className="w-3 h-3 text-zinc-500" />
                    <span>COMMANDS</span>
                  </div>
                  {groupedResults.commands.map((cmd) => {
                    runningIndex++;
                    const isSelected = selectedIndex === runningIndex;
                    return (
                      <button
                        key={cmd.id}
                        onClick={() => {
                          cmd.action();
                          if (cmd.id.startsWith('cmd-filter-')) {
                            // keep open to continue typing
                          } else {
                            onClose();
                          }
                        }}
                        className={`w-full text-left px-3 py-2 rounded-sm text-[11px] flex items-center justify-between transition-colors cursor-pointer ${
                          isSelected ? 'bg-zinc-800 text-white border-l-2 border-l-zinc-300' : 'text-zinc-300 hover:bg-zinc-800/60'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <ChevronRight className={`w-3.5 h-3.5 ${isSelected ? 'text-blue-400' : 'text-zinc-600'}`} />
                          <span className="font-medium">{cmd.label}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[9px] text-zinc-600">{cmd.category}</span>
                          <kbd className="text-[9px] font-mono bg-zinc-800 text-zinc-400 border border-zinc-700 px-1 py-0.2 rounded-xs">
                            {cmd.shortcut}
                          </kbd>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>

        {/* FOOTER */}
        <div className="px-4 py-2 border-t border-zinc-800 bg-[#09090b] flex items-center justify-between text-[10px] text-zinc-500 font-mono">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <kbd className="bg-zinc-850 border border-zinc-700 px-1 py-0.2 rounded text-[9px]">↑</kbd>
              <kbd className="bg-zinc-850 border border-zinc-700 px-1 py-0.2 rounded text-[9px]">↓</kbd>
              <span>to navigate</span>
            </span>
            <span className="flex items-center gap-1">
              <kbd className="bg-zinc-850 border border-zinc-700 px-1.5 py-0.2 rounded text-[9px]">↵</kbd>
              <span>to select</span>
            </span>
            <span className="flex items-center gap-1">
              <kbd className="bg-zinc-850 border border-zinc-700 px-1 py-0.2 rounded text-[9px]">ESC</kbd>
              <span>to close</span>
            </span>
          </div>
          <span className="text-zinc-600">BAM Command Matrix</span>
        </div>
      </div>
    </div>
  );
};
