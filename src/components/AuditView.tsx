import React, { useState, useEffect } from 'react';
import { AuditLogRecord } from '../types';
import {
  Terminal,
  Search,
  Download,
  Copy,
  Check,
  X,
  Eye,
  FileText,
  Clock,
  ExternalLink,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import { CopyButton } from './CopyButton';
import { useKeyboardShortcuts } from '../context/KeyboardShortcutContext';

interface AuditViewProps {
  logs: AuditLogRecord[];
  onSelectEntity?: (type: 'TRIP' | 'PART' | 'POLICY' | 'TICKET' | 'AUDIT', id: string | number, data?: any) => void;
}

export const AuditView: React.FC<AuditViewProps> = ({ logs, onSelectEntity }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedActor, setSelectedActor] = useState<string>('ALL');
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [selectedRowId, setSelectedRowId] = useState<number | null>(logs[0]?.id || null);
  const [isInspectorOpen, setIsInspectorOpen] = useState(false);

  const filteredLogs = logs.filter((log) => {
    const matchSearch =
      log.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.eventType.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.actorId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (log.ticketId && log.ticketId.toString().includes(searchTerm)) ||
      log.correlationId.toLowerCase().includes(searchTerm.toLowerCase());

    const matchActor = selectedActor === 'ALL' || log.actorType === selectedActor;

    return matchSearch && matchActor;
  });

  const selectedLog = filteredLogs.find((l) => l.id === selectedRowId) || null;

  // Auto-scroll selected row into view when navigating via arrow keys
  useEffect(() => {
    if (selectedRowId !== null) {
      const el = document.getElementById(`audit-row-${selectedRowId}`);
      if (el) {
        el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }
  }, [selectedRowId]);

  // Listen directly for arrow key events to update selectedRowId and ensure selection persists
  useEffect(() => {
    const handleArrowKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tagName = (target?.tagName || '').toLowerCase();
      if (tagName === 'input' || tagName === 'textarea' || tagName === 'select' || target?.isContentEditable) {
        return;
      }

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (filteredLogs.length === 0) return;
        setSelectedRowId((prevId) => {
          const curIdx = filteredLogs.findIndex((l) => l.id === prevId);
          const nextIdx = curIdx < filteredLogs.length - 1 ? curIdx + 1 : 0;
          const nextLog = filteredLogs[nextIdx];
          if (nextLog && isInspectorOpen) {
            if (nextLog.ticketId) {
              onSelectEntity?.('TICKET', nextLog.ticketId, { auditLog: nextLog });
            } else {
              onSelectEntity?.('AUDIT', nextLog.id, nextLog);
            }
          }
          return nextLog ? nextLog.id : prevId;
        });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (filteredLogs.length === 0) return;
        setSelectedRowId((prevId) => {
          const curIdx = filteredLogs.findIndex((l) => l.id === prevId);
          const prevIdx = curIdx > 0 ? curIdx - 1 : filteredLogs.length - 1;
          const prevLog = filteredLogs[prevIdx];
          if (prevLog && isInspectorOpen) {
            if (prevLog.ticketId) {
              onSelectEntity?.('TICKET', prevLog.ticketId, { auditLog: prevLog });
            } else {
              onSelectEntity?.('AUDIT', prevLog.id, prevLog);
            }
          }
          return prevLog ? prevLog.id : prevId;
        });
      }
    };

    window.addEventListener('keydown', handleArrowKeyDown);
    return () => window.removeEventListener('keydown', handleArrowKeyDown);
  }, [filteredLogs, isInspectorOpen, onSelectEntity]);

  const handleExportJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(filteredLogs, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `bam_audit_traces_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleCopyTrace = (log: AuditLogRecord) => {
    navigator.clipboard.writeText(JSON.stringify(log, null, 2));
    setCopiedId(log.id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  // Global keyboard shortcuts: J / ArrowDown (next trace), K / ArrowUp (prev trace), Enter (trigger inspector open), Escape (close inspector/deselect)
  useKeyboardShortcuts(
    {
      id: 'audit-view-navigation',
      priority: 10,
      onNext: () => {
        if (filteredLogs.length === 0) return;
        const curIdx = filteredLogs.findIndex((l) => l.id === selectedRowId);
        const nextIdx = curIdx < filteredLogs.length - 1 ? curIdx + 1 : 0;
        const nextLog = filteredLogs[nextIdx];
        if (nextLog) {
          setSelectedRowId(nextLog.id);
          if (isInspectorOpen) {
            if (nextLog.ticketId) {
              onSelectEntity?.('TICKET', nextLog.ticketId, { auditLog: nextLog });
            } else {
              onSelectEntity?.('AUDIT', nextLog.id, nextLog);
            }
          }
        }
      },
      onPrev: () => {
        if (filteredLogs.length === 0) return;
        const curIdx = filteredLogs.findIndex((l) => l.id === selectedRowId);
        const prevIdx = curIdx > 0 ? curIdx - 1 : filteredLogs.length - 1;
        const prevLog = filteredLogs[prevIdx];
        if (prevLog) {
          setSelectedRowId(prevLog.id);
          if (isInspectorOpen) {
            if (prevLog.ticketId) {
              onSelectEntity?.('TICKET', prevLog.ticketId, { auditLog: prevLog });
            } else {
              onSelectEntity?.('AUDIT', prevLog.id, prevLog);
            }
          }
        }
      },
      onSelect: () => {
        const found = filteredLogs.find((l) => l.id === selectedRowId) || filteredLogs[0];
        if (found) {
          setSelectedRowId(found.id);
          setIsInspectorOpen(true);
          if (found.ticketId) {
            onSelectEntity?.('TICKET', found.ticketId, { auditLog: found });
          } else {
            onSelectEntity?.('AUDIT', found.id, found);
          }
        }
      },
      onEscape: () => {
        if (isInspectorOpen) {
          setIsInspectorOpen(false);
          return true;
        }
        if (selectedRowId !== null) {
          setSelectedRowId(null);
          return true;
        }
        return false;
      },
    },
    [filteredLogs, selectedRowId, isInspectorOpen, onSelectEntity]
  );

  return (
    <div className="h-full flex flex-col bg-[#09090b] text-zinc-300 font-mono text-[11px] select-none">
      
      {/* 1. TOP TERMINAL TOOLBAR */}
      <div className="px-5 py-2 border-b border-zinc-800 bg-[#18181b] flex items-center justify-between shrink-0 shadow-xs">
        <div className="flex items-center gap-3">
          <Terminal className="w-4 h-4 text-emerald-400" />
          <span className="font-bold text-white text-[12px] uppercase tracking-wider">
            FORENSIC TRACE LOG TERMINAL
          </span>
          <span className="text-[10px] text-zinc-400 font-bold bg-zinc-900 px-2 py-0.5 rounded-sm border border-zinc-800 tabular-nums">
            {filteredLogs.length} TRACES RECORDED
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {/* ACTOR FILTER BUTTONS */}
          <div className="flex items-center gap-1 bg-zinc-900 border border-zinc-800 rounded-sm p-0.5 text-[9px] font-bold">
            {['ALL', 'AI', 'SYSTEM', 'USER', 'WORKER'].map((actor) => (
              <button
                key={actor}
                onClick={() => setSelectedActor(actor)}
                className={`px-2 py-0.5 rounded-xs transition-colors cursor-pointer ${
                  selectedActor === actor
                    ? 'bg-blue-600 text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {actor}
              </button>
            ))}
          </div>

          {/* SEARCH / GREP */}
          <div className="flex items-center bg-[#09090b] border border-zinc-700 px-2.5 py-1 rounded-sm shadow-inner">
            <Search className="w-3 h-3 text-zinc-500 mr-2" />
            <input
              type="text"
              placeholder="grep trace, actor, ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-transparent border-none outline-none text-zinc-200 placeholder:text-zinc-500 text-[10px] w-48 font-mono"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="text-zinc-400 hover:text-white p-0.5 cursor-pointer ml-1"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* TOGGLE INSPECTOR BUTTON */}
          <button
            onClick={() => {
              if (selectedLog) {
                setIsInspectorOpen(!isInspectorOpen);
              } else if (filteredLogs.length > 0) {
                setSelectedRowId(filteredLogs[0].id);
                setIsInspectorOpen(true);
              }
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-[9.5px] font-bold uppercase transition-colors cursor-pointer ${
              isInspectorOpen
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700'
            }`}
            title="Toggle Inspector Drawer (Enter)"
          >
            <Eye className="w-3 h-3" />
            <span>INSPECTOR {isInspectorOpen ? 'ACTIVE' : 'READY'}</span>
            <kbd className="bg-zinc-900/60 text-zinc-300 border border-zinc-600 px-1 rounded text-[8px]">↵</kbd>
          </button>

          {/* EXPORT LOGS */}
          <button
            onClick={handleExportJson}
            className="flex items-center gap-1.5 px-2.5 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-sm text-[9.5px] font-bold border border-zinc-700 transition-colors uppercase cursor-pointer"
            title="Export filtered traces to JSON"
          >
            <Download className="w-3 h-3" /> EXPORT
          </button>
        </div>
      </div>

      {/* 2. SPLIT WORKSPACE: AUDIT STREAM (LEFT) & FORENSIC INSPECTOR DRAWER (RIGHT) */}
      <div className="flex-1 flex overflow-hidden min-h-0">
        
        {/* TERMINAL STREAM TABLE */}
        <div className="flex-1 overflow-auto p-3 space-y-0.5 min-w-0">
          {filteredLogs.length === 0 ? (
            <div className="py-16 text-center text-zinc-500 italic">
              No audit records match the grep filter.
            </div>
          ) : (
            filteredLogs.map((log) => {
              const isSelected = selectedRowId === log.id;
              const timeStr = log.timestamp
                ? new Date(log.timestamp).toISOString().split('T')[1].replace('Z', '')
                : '12:41:18.023';

              return (
                <div
                  key={log.id}
                  id={`audit-row-${log.id}`}
                  data-selected={isSelected ? 'true' : 'false'}
                  tabIndex={isSelected ? 0 : -1}
                  aria-selected={isSelected}
                  onClick={() => {
                    setSelectedRowId(log.id);
                    setIsInspectorOpen(true);
                    if (log.ticketId) {
                      onSelectEntity?.('TICKET', log.ticketId, { auditLog: log });
                    } else {
                      onSelectEntity?.('AUDIT', log.id, log);
                    }
                  }}
                  className={`flex items-start gap-3 py-2 px-3 rounded-xs transition-colors group cursor-pointer relative outline-none select-none ${
                    isSelected
                      ? 'bg-zinc-800/95 text-white border-l-[4px] border-l-blue-500 ring-2 ring-blue-500 ring-inset shadow-lg z-10'
                      : 'hover:bg-zinc-900/80 border-l-[4px] border-l-transparent text-zinc-300'
                  }`}
                >
                  {/* SELECTION CURSOR INDICATOR */}
                  <span className="w-3 text-center shrink-0 pt-0.5">
                    {isSelected ? (
                      <span className="text-blue-400 font-bold text-[10px] leading-none animate-pulse">▶</span>
                    ) : (
                      <span className="text-zinc-600 text-[9px]">•</span>
                    )}
                  </span>

                  {/* TIMESTAMP */}
                  <span className="text-zinc-400 w-24 shrink-0 font-mono text-[10px] tabular-nums pt-0.5">
                    {timeStr}
                  </span>

                  {/* ACTOR CHIP */}
                  <span
                    className={`w-18 shrink-0 font-bold text-[10px] px-1.5 py-0.5 rounded-xs text-center border ${
                      log.actorType === 'AI'
                        ? 'bg-purple-950/80 text-purple-300 border-purple-800'
                        : log.actorType === 'SYSTEM'
                        ? 'bg-zinc-900 text-zinc-400 border-zinc-800'
                        : log.actorType === 'USER'
                        ? 'bg-amber-950/80 text-amber-300 border-amber-800'
                        : 'bg-emerald-950/80 text-emerald-300 border-emerald-800'
                    }`}
                  >
                    {log.actorType}
                  </span>

                  {/* EVENT TYPE */}
                  <span className="w-48 shrink-0 font-bold text-zinc-200 truncate pt-0.5">
                    {log.eventType}
                  </span>

                  {/* TICKET ID */}
                  <span className="w-20 shrink-0 pt-0.5">
                    {log.ticketId ? (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedRowId(log.id);
                          onSelectEntity?.('TICKET', log.ticketId!, { auditLog: log });
                        }}
                        className="text-blue-400 hover:text-blue-300 hover:underline font-bold tabular-nums cursor-pointer"
                        title="Inspect ticket context"
                      >
                        HD-{log.ticketId}
                      </button>
                    ) : (
                      <span className="text-zinc-600">—</span>
                    )}
                  </span>

                  {/* DESCRIPTION */}
                  <span className="flex-1 text-zinc-300 font-mono text-[10.5px] leading-relaxed break-words pt-0.5">
                    {log.description}
                  </span>

                  {/* QUICK ACTIONS: INSPECT BUTTON & COPY */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedRowId(log.id);
                        setIsInspectorOpen(true);
                        if (log.ticketId) {
                          onSelectEntity?.('TICKET', log.ticketId, { auditLog: log });
                        } else {
                          onSelectEntity?.('AUDIT', log.id, log);
                        }
                      }}
                      className={`px-1.5 py-0.5 rounded-xs text-[9px] font-bold uppercase transition-all cursor-pointer flex items-center gap-1 ${
                        isSelected && isInspectorOpen
                          ? 'bg-blue-600 text-white'
                          : 'opacity-0 group-hover:opacity-100 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700'
                      }`}
                      title="Open Trace Inspector (Enter)"
                    >
                      <Eye className="w-3 h-3" />
                      <span>INSPECT</span>
                      <kbd className="text-[8px] text-zinc-400 font-normal">↵</kbd>
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCopyTrace(log);
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 text-zinc-500 hover:text-zinc-200 transition-opacity cursor-pointer"
                      title="Copy Trace JSON"
                    >
                      {copiedId === log.id ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* 3. DEDICATED FORENSIC TRACE INSPECTOR PANEL */}
        {selectedLog && isInspectorOpen && (
          <div className="w-[450px] bg-[#121215] border-l border-zinc-800 flex flex-col shrink-0 overflow-hidden shadow-2xl font-mono text-[11px]">
            {/* INSPECTOR HEADER */}
            <div className="h-11 px-4 border-b border-zinc-800 bg-[#18181b] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <Terminal className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="font-bold text-white text-[11px] uppercase tracking-wider truncate">
                  TRACE #{selectedLog.id} INSPECTOR
                </span>
                <span
                  className={`text-[9px] font-bold px-1.5 py-0.5 rounded-xs border ${
                    selectedLog.actorType === 'AI'
                      ? 'bg-purple-950 text-purple-300 border-purple-800'
                      : selectedLog.actorType === 'SYSTEM'
                      ? 'bg-zinc-900 text-zinc-400 border-zinc-800'
                      : selectedLog.actorType === 'USER'
                      ? 'bg-amber-950 text-amber-300 border-amber-800'
                      : 'bg-emerald-950 text-emerald-300 border-emerald-800'
                  }`}
                >
                  {selectedLog.actorType}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <kbd className="bg-zinc-900 text-zinc-400 border border-zinc-700 px-1 py-0.5 rounded text-[8.5px]">
                  ESC
                </kbd>
                <button
                  onClick={() => setIsInspectorOpen(false)}
                  className="p-1 hover:bg-zinc-800 text-zinc-400 hover:text-white rounded-xs transition-colors cursor-pointer"
                  title="Close Inspector (Esc)"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* INSPECTOR BODY */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              
              {/* PRIMARY METADATA CARD */}
              <div className="p-3 bg-zinc-900/90 border border-zinc-800 rounded-sm space-y-2">
                <div className="flex items-center justify-between text-[9px] text-zinc-500 font-bold uppercase tracking-widest border-b border-zinc-800 pb-1.5">
                  <span>EVENT DISPATCH DETAILS</span>
                  <CopyButton text={JSON.stringify(selectedLog, null, 2)} showToastOnCopy />
                </div>
                
                <div className="flex justify-between items-center text-[10.5px]">
                  <span className="text-zinc-500 font-semibold">EVENT TYPE</span>
                  <span className="font-bold text-zinc-200">{selectedLog.eventType}</span>
                </div>

                <div className="flex justify-between items-center text-[10.5px]">
                  <span className="text-zinc-500 font-semibold">ACTOR ID</span>
                  <span className="font-bold text-zinc-300 font-mono">{selectedLog.actorId}</span>
                </div>

                <div className="flex justify-between items-center text-[10.5px]">
                  <span className="text-zinc-500 font-semibold">TIMESTAMP</span>
                  <span className="font-mono text-zinc-300 tabular-nums">
                    {selectedLog.timestamp ? new Date(selectedLog.timestamp).toISOString() : '2026-09-29T12:41:18.023Z'}
                  </span>
                </div>

                <div className="flex justify-between items-center text-[10.5px]">
                  <span className="text-zinc-500 font-semibold">CORRELATION ID</span>
                  <div className="flex items-center gap-1">
                    <span className="font-mono text-zinc-400 text-[10px] truncate max-w-[160px]">
                      {selectedLog.correlationId}
                    </span>
                    <CopyButton text={selectedLog.correlationId} iconOnly />
                  </div>
                </div>

                {selectedLog.ticketId && (
                  <div className="flex justify-between items-center text-[10.5px] pt-1 border-t border-zinc-800/80">
                    <span className="text-zinc-500 font-semibold">ASSOCIATED TICKET</span>
                    <button
                      onClick={() => onSelectEntity?.('TICKET', selectedLog.ticketId!, { auditLog: selectedLog })}
                      className="font-bold text-blue-400 hover:text-blue-300 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <FileText className="w-3 h-3" />
                      <span>HD-{selectedLog.ticketId} &rarr;</span>
                    </button>
                  </div>
                )}
              </div>

              {/* FORENSIC DESCRIPTION */}
              <div className="p-3 bg-zinc-900/90 border border-zinc-800 rounded-sm space-y-1.5">
                <div className="text-[9px] text-zinc-500 font-bold uppercase tracking-widest">
                  AUDIT LOG SUMMARY
                </div>
                <div className="text-zinc-200 text-[11px] font-sans leading-relaxed bg-[#09090b] p-2.5 rounded-xs border border-zinc-800/80">
                  {selectedLog.description}
                </div>
              </div>

              {/* STATE TRANSITION DIFF (IF AVAILABLE) */}
              {(selectedLog.oldValue || selectedLog.newValue) && (
                <div className="p-3 bg-zinc-900/90 border border-zinc-800 rounded-sm space-y-2">
                  <div className="text-[9px] text-zinc-500 font-bold uppercase tracking-widest">
                    STATE MUTATION DIFF
                  </div>
                  <div className="space-y-1.5 text-[10px] font-mono">
                    {selectedLog.oldValue && (
                      <div className="p-2 rounded bg-rose-950/40 border border-rose-900/60 text-rose-300">
                        <span className="text-rose-500 font-bold mr-1.5">- BEFORE:</span>
                        <span>{selectedLog.oldValue}</span>
                      </div>
                    )}
                    {selectedLog.newValue && (
                      <div className="p-2 rounded bg-emerald-950/40 border border-emerald-900/60 text-emerald-300">
                        <span className="text-emerald-500 font-bold mr-1.5">+ AFTER:</span>
                        <span>{selectedLog.newValue}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* RAW JSON AUDIT RECORD */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[9px] text-zinc-500 font-bold uppercase tracking-widest">
                  <span>RAW TRACE PAYLOAD</span>
                  <button
                    onClick={() => handleCopyTrace(selectedLog)}
                    className="flex items-center gap-1 text-zinc-400 hover:text-white cursor-pointer"
                  >
                    {copiedId === selectedLog.id ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{copiedId === selectedLog.id ? 'COPIED' : 'COPY'}</span>
                  </button>
                </div>
                <pre className="p-2.5 bg-[#09090b] border border-zinc-800 rounded-sm text-[10px] text-emerald-400 overflow-x-auto max-h-56 leading-relaxed select-text">
                  {JSON.stringify(selectedLog, null, 2)}
                </pre>
              </div>

              {/* ACTION: JUMP TO TICKET IF PRESENT */}
              {selectedLog.ticketId && (
                <button
                  onClick={() => onSelectEntity?.('TICKET', selectedLog.ticketId!, { auditLog: selectedLog })}
                  className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xs text-[10px] font-bold tracking-wider flex items-center justify-center gap-1.5 transition-colors shadow-xs cursor-pointer uppercase"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> INSPECT TICKET HD-{selectedLog.ticketId} CONTEXT
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 4. STICKY AUDIT FOOTER */}
      <div className="h-8 px-4 border-t border-zinc-800 bg-[#141417] flex items-center justify-between shrink-0 font-mono text-[9.5px] text-zinc-400">
        <div className="flex items-center gap-3">
          <span>
            Total: <strong className="text-zinc-200">{filteredLogs.length}</strong> forensic records
          </span>
          <span className="text-zinc-600">|</span>
          <span>
            Selected:{' '}
            {selectedRowId ? (
              <strong className="text-blue-400">TRACE #{selectedRowId}</strong>
            ) : (
              <span className="text-zinc-500">None</span>
            )}
          </span>
        </div>

        <div className="flex items-center gap-2 text-zinc-500">
          <span>Keyboard:</span>
          <kbd className="bg-zinc-800 text-zinc-300 px-1 py-0.2 rounded border border-zinc-700">↑</kbd>
          <kbd className="bg-zinc-800 text-zinc-300 px-1 py-0.2 rounded border border-zinc-700">↓</kbd>
          <span>or</span>
          <kbd className="bg-zinc-800 text-amber-400 px-1 py-0.2 rounded border border-zinc-700 font-bold">J</kbd>
          <kbd className="bg-zinc-800 text-amber-400 px-1 py-0.2 rounded border border-zinc-700 font-bold">K</kbd>
          <span>select row</span>
          <span className="text-zinc-600">•</span>
          <kbd className="bg-zinc-800 text-blue-400 px-1.5 py-0.2 rounded border border-zinc-700 font-bold">↵ ENTER</kbd>
          <span>open inspector</span>
          <span className="text-zinc-600">•</span>
          <kbd className="bg-zinc-800 text-rose-400 px-1 py-0.2 rounded border border-zinc-700 font-bold">ESC</kbd>
          <span>close</span>
        </div>
      </div>

    </div>
  );
};
