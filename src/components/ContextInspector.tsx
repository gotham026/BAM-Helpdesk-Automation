import React, { useState, useEffect } from 'react';
import { ContextEntity } from '../types';
import {
  X,
  Layers,
  MapPin,
  Wrench,
  Shield,
  FileText,
  Activity,
  ExternalLink,
  ChevronLeft,
  Copy,
  Check,
  Clock,
  History,
  AlertTriangle,
  Play,
  RotateCcw,
  Terminal,
} from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { CopyButton } from './CopyButton';
import { Timestamp } from './Timestamp';
import { useKeyboardShortcuts } from '../context/KeyboardShortcutContext';

interface ContextInspectorProps {
  entity: ContextEntity | null;
  onClose: () => void;
  onNavigateToTab?: (tab: string) => void;
  onSelectEntity?: (type: 'TRIP' | 'PART' | 'POLICY' | 'TICKET', id: string | number, data?: any) => void;
  onOpenTicketDetails?: (ticketId: number) => void;
  onProcessTicket?: (ticketId: number) => void;
}

export const ContextInspector: React.FC<ContextInspectorProps> = ({
  entity,
  onClose,
  onNavigateToTab,
  onSelectEntity,
  onOpenTicketDetails,
  onProcessTicket,
}) => {
  // Nested history stack so user can explore related entities and go Back
  const [history, setHistory] = useState<ContextEntity[]>([]);

  // When parent entity changes, push to history if different
  useEffect(() => {
    if (entity) {
      setHistory((prev) => {
        const last = prev[prev.length - 1];
        if (!last || last.type !== entity.type || last.id !== entity.id) {
          return [...prev, entity];
        }
        return prev;
      });
    }
  }, [entity]);

  if (!entity && history.length === 0) return null;

  const currentEntity = history[history.length - 1] || entity;
  if (!currentEntity) return null;

  const handleBack = () => {
    if (history.length > 1) {
      setHistory((prev) => prev.slice(0, prev.length - 1));
    } else {
      onClose();
    }
  };

  // Keyboard shortcut: Escape navigates back or closes inspector (high priority)
  useKeyboardShortcuts(
    {
      id: 'context-inspector-shortcuts',
      priority: 30,
      onEscape: () => {
        handleBack();
        return true;
      },
    },
    [history]
  );

  const pushNestedEntity = (type: 'TRIP' | 'PART' | 'POLICY' | 'TICKET' | 'EXECUTION', id: string | number, extra?: any) => {
    const nextEntity: ContextEntity = {
      type: type as any,
      id,
      ...extra,
    };
    setHistory((prev) => [...prev, nextEntity]);
    if (type !== 'EXECUTION') {
      onSelectEntity?.(type as any, id, extra);
    }
  };

  return (
    <aside className="w-80 bg-white border-l border-zinc-300 flex flex-col h-full shrink-0 shadow-lg font-mono text-[11px] z-30 transition-all select-none">
      {/* HEADER WITH BACK BUTTON AND TITLE */}
      <div className="h-11 px-3 border-b border-zinc-200 bg-zinc-50 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          {history.length > 1 ? (
            <button
              onClick={handleBack}
              className="p-1 hover:bg-zinc-200 text-zinc-700 rounded-sm flex items-center gap-1 text-[10px] font-bold cursor-pointer transition-colors mr-1"
              title="Back to previous context in history"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>BACK</span>
            </button>
          ) : (
            <div className="p-1 text-zinc-400">
              <History className="w-3.5 h-3.5" />
            </div>
          )}

          <div className="flex items-center gap-1.5 truncate">
            {currentEntity.type === 'TICKET' && <FileText className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
            {currentEntity.type === 'TRIP' && <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
            {currentEntity.type === 'PART' && <Wrench className="w-3.5 h-3.5 text-amber-600 shrink-0" />}
            {currentEntity.type === 'POLICY' && <Shield className="w-3.5 h-3.5 text-purple-600 shrink-0" />}
            {currentEntity.type === 'EXECUTION' && <Activity className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
            {currentEntity.type === 'AUDIT' && <Terminal className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
            <span className="font-bold text-zinc-900 uppercase text-[10px] tracking-wider truncate">
              {currentEntity.type} CONTEXT
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {history.length > 1 && (
            <span className="text-[9px] text-zinc-400 font-bold bg-zinc-200 px-1 rounded">
              L{history.length}
            </span>
          )}
          <button
            onClick={onClose}
            className="p-1 hover:bg-zinc-200 text-zinc-500 rounded-sm transition-colors cursor-pointer"
            title="Close Context Rail"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* BODY */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* IDENTIFIER CHIP WITH ONE-CLICK COPY */}
        <div className="p-3 bg-zinc-50 border border-zinc-200 rounded-sm">
          <div className="flex items-center justify-between text-[9px] text-zinc-400 font-bold uppercase tracking-widest mb-1">
            <span>SELECTED ENTITY</span>
            <CopyButton
              text={
                currentEntity.type === 'TICKET'
                  ? `HD-${currentEntity.id}`
                  : currentEntity.type === 'TRIP'
                  ? `TRIP-${currentEntity.id}`
                  : currentEntity.type === 'PART'
                  ? String(currentEntity.id)
                  : `POL-${currentEntity.id}`
              }
              showToastOnCopy
            />
          </div>
          <div className="font-bold text-zinc-900 text-[13px] tabular-nums">
            {currentEntity.type === 'TICKET'
              ? `HD-${currentEntity.id}`
              : currentEntity.type === 'TRIP'
              ? `TRIP #${currentEntity.id}`
              : currentEntity.type === 'PART'
              ? `PART ${currentEntity.id}`
              : `POL-${currentEntity.id}`}
          </div>
          {currentEntity.title && (
            <div className="text-zinc-600 text-[10.5px] font-sans mt-0.5 leading-snug">
              {currentEntity.title}
            </div>
          )}
        </div>

        {/* TRIP CONTEXT */}
        {currentEntity.type === 'TRIP' && (
          <div className="space-y-3">
            <div className="bg-white border border-zinc-200 rounded-sm p-3 space-y-2">
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-zinc-500 font-semibold">TRIP STATUS</span>
                <StatusBadge status={currentEntity.data?.status || 'VERIFIED'} size="sm" />
              </div>
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-zinc-500 font-semibold">ORIGIN / DEST</span>
                <span className="font-bold text-zinc-800">
                  {currentEntity.data?.origin && currentEntity.data?.destination
                    ? `${currentEntity.data.origin} → ${currentEntity.data.destination}`
                    : currentEntity.data?.route || 'Not available'}
                </span>
              </div>
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-zinc-500 font-semibold">DRIVER</span>
                <span className="font-bold text-zinc-800">
                  {currentEntity.data?.driverName || (currentEntity.data?.driverId ? `Driver #${currentEntity.data.driverId}` : 'Not available')}
                </span>
              </div>
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-zinc-500 font-semibold">VEHICLE</span>
                <span className="font-bold text-zinc-800 font-mono">
                  {currentEntity.data?.vehicleId || 'Not available'}
                </span>
              </div>
            </div>

            {/* NESTED ENTITY LINKS: PARTS */}
            <div className="p-3 bg-zinc-50 border border-zinc-200 rounded-sm space-y-2">
              <div className="text-[9px] text-zinc-400 font-bold uppercase tracking-widest">
                MOUNTED / ASSIGNED PARTS
              </div>
              {currentEntity.data?.parts && currentEntity.data.parts.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {currentEntity.data.parts.map((p: any) => {
                    const code = p.partNumber || p.code || p.id;
                    return (
                      <button
                        key={code}
                        onClick={() => pushNestedEntity('PART', code, { title: p.partName || p.name || `Part ${code}` })}
                        className="px-2 py-1 bg-white border border-zinc-300 rounded-xs font-bold text-blue-700 hover:bg-blue-50 text-[10px] cursor-pointer"
                      >
                        {code} {p.partName ? `(${p.partName})` : ''} &rarr;
                      </button>
                    );
                  })}
                </div>
              ) : currentEntity.data?.partCode || currentEntity.data?.partNumber ? (
                <div className="flex flex-wrap gap-1.5">
                  <button
                    onClick={() => pushNestedEntity('PART', currentEntity.data.partCode || currentEntity.data.partNumber, { title: currentEntity.data.partName || `Part ${currentEntity.data.partCode || currentEntity.data.partNumber}` })}
                    className="px-2 py-1 bg-white border border-zinc-300 rounded-xs font-bold text-blue-700 hover:bg-blue-50 text-[10px] cursor-pointer"
                  >
                    {currentEntity.data.partCode || currentEntity.data.partNumber} &rarr;
                  </button>
                </div>
              ) : (
                <span className="text-zinc-500 italic text-[10px]">No assigned parts identified</span>
              )}
            </div>

            {/* NESTED ENTITY LINKS: TICKETS */}
            <div className="p-3 bg-zinc-50 border border-zinc-200 rounded-sm space-y-2">
              <div className="text-[9px] text-zinc-400 font-bold uppercase tracking-widest">
                RELATED TICKETS
              </div>
              {currentEntity.data?.tickets && currentEntity.data.tickets.length > 0 ? (
                <div className="space-y-1">
                  {currentEntity.data.tickets.map((t: any) => (
                    <button
                      key={t.id}
                      onClick={() => pushNestedEntity('TICKET', t.id, { title: t.title })}
                      className="w-full text-left p-1.5 bg-white border border-zinc-200 rounded-xs hover:border-blue-400 text-[10px] flex justify-between items-center cursor-pointer"
                    >
                      <span className="font-bold text-zinc-900 tabular-nums">HD-{t.id} &rarr;</span>
                      <StatusBadge status={t.status || 'COMPLETED'} size="sm" />
                    </button>
                  ))}
                </div>
              ) : currentEntity.data?.ticketId ? (
                <div className="space-y-1">
                  <button
                    onClick={() => pushNestedEntity('TICKET', currentEntity.data.ticketId, { title: currentEntity.data.ticketTitle || `Ticket #${currentEntity.data.ticketId}` })}
                    className="w-full text-left p-1.5 bg-white border border-zinc-200 rounded-xs hover:border-blue-400 text-[10px] flex justify-between items-center cursor-pointer"
                  >
                    <span className="font-bold text-zinc-900 tabular-nums">HD-{currentEntity.data.ticketId} &rarr;</span>
                    <StatusBadge status="ACTIVE" size="sm" />
                  </button>
                </div>
              ) : (
                <span className="text-zinc-500 italic text-[10px]">No related tickets</span>
              )}
            </div>
          </div>
        )}

        {/* PART CONTEXT */}
        {currentEntity.type === 'PART' && (
          <div className="space-y-3">
            <div className="bg-white border border-zinc-200 rounded-sm p-3 space-y-2">
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-zinc-500 font-semibold">INVENTORY STATE</span>
                <StatusBadge status={currentEntity.data?.status || 'VERIFIED'} size="sm" />
              </div>
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-zinc-500 font-semibold">CATEGORY</span>
                <span className="font-bold text-zinc-800">{currentEntity.data?.category || 'BAM Catalog Item'}</span>
              </div>
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-zinc-500 font-semibold">SERIAL NUMBER</span>
                <span className="font-bold text-zinc-800 font-mono">{currentEntity.data?.serialNumber || 'Not available'}</span>
              </div>
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-zinc-500 font-semibold">AUTO-APPROVE READY</span>
                <span className="font-bold text-emerald-700">
                  {currentEntity.data?.status === 'AVAILABLE' ? 'YES (In Stock)' : currentEntity.data?.status || 'VERIFIED'}
                </span>
              </div>
            </div>

            {/* NESTED ENTITY LINKS: TRIPS */}
            <div className="p-3 bg-zinc-50 border border-zinc-200 rounded-sm space-y-2">
              <div className="text-[9px] text-zinc-400 font-bold uppercase tracking-widest">
                COMPATIBLE ACTIVE TRIPS
              </div>
              {currentEntity.data?.tripId ? (
                <div className="flex flex-wrap gap-1.5">
                  <button
                    onClick={() => pushNestedEntity('TRIP', currentEntity.data.tripId, { title: `Trip #${currentEntity.data.tripId}` })}
                    className="px-2 py-1 bg-white border border-zinc-300 rounded-xs font-bold text-blue-700 hover:bg-blue-50 text-[10px] cursor-pointer"
                  >
                    TRIP #{currentEntity.data.tripId} &rarr;
                  </button>
                </div>
              ) : (
                <span className="text-zinc-500 italic text-[10px]">Trip not identified</span>
              )}
            </div>

            {/* NESTED ENTITY LINKS: POLICIES */}
            <div className="p-3 bg-zinc-50 border border-zinc-200 rounded-sm space-y-2">
              <div className="text-[9px] text-zinc-400 font-bold uppercase tracking-widest">
                GOVERNING POLICIES
              </div>
              <button
                onClick={() => pushNestedEntity('POLICY', 1, { title: 'Part Installation Standard' })}
                className="w-full text-left p-1.5 bg-white border border-zinc-200 rounded-xs hover:border-purple-400 text-[10px] flex justify-between items-center cursor-pointer"
              >
                <span className="font-bold text-purple-700">POL-001 (PART-INSTALL-01)</span>
                <span className="text-[9px] text-zinc-400">&gt;=92.0%</span>
              </button>
            </div>
          </div>
        )}

        {/* POLICY CONTEXT */}
        {currentEntity.type === 'POLICY' && (
          <div className="space-y-3">
            <div className="bg-white border border-zinc-200 rounded-sm p-3 space-y-2">
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-zinc-500 font-semibold">POLICY STATE</span>
                <StatusBadge status="VERIFIED" size="sm" />
              </div>
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-zinc-500 font-semibold">MIN CONFIDENCE</span>
                <span className="font-bold text-zinc-800 tabular-nums">&gt;= 92.0%</span>
              </div>
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-zinc-500 font-semibold">AUTO EXECUTE</span>
                <span className="font-bold text-blue-700">INSTALL_PART</span>
              </div>
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-zinc-500 font-semibold">PRIORITY</span>
                <span className="font-bold text-zinc-900 tabular-nums">10 (Highest)</span>
              </div>
            </div>

            <button
              onClick={() => onNavigateToTab?.('rules')}
              className="w-full py-2 bg-zinc-900 hover:bg-zinc-800 text-white rounded-sm text-[10px] font-bold tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer uppercase"
            >
              <ExternalLink className="w-3.5 h-3.5" /> OPEN IN POLICY EDITOR
            </button>
          </div>
        )}

        {/* TICKET CONTEXT */}
        {currentEntity.type === 'TICKET' && (
          <div className="space-y-3">
            <div className="bg-white border border-zinc-200 rounded-sm p-3 space-y-2">
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-zinc-500 font-semibold">AI INFERENCE</span>
                <span className="font-bold text-purple-700">
                  {currentEntity.data?.intent || 'Not identified'}
                </span>
              </div>
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-zinc-500 font-semibold">CONFIDENCE</span>
                <span className="font-bold text-emerald-700 tabular-nums">
                  {currentEntity.data?.confidence !== undefined
                    ? `${(currentEntity.data.confidence * 100).toFixed(1)}%`
                    : 'Not available'}
                </span>
              </div>
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-zinc-500 font-semibold">LINKED TRIP</span>
                {currentEntity.data?.tripId ? (
                  <button
                    onClick={() => pushNestedEntity('TRIP', currentEntity.data.tripId, { title: `Trip #${currentEntity.data.tripId}` })}
                    className="font-bold text-blue-700 hover:underline cursor-pointer"
                  >
                    TRIP #{currentEntity.data.tripId} &rarr;
                  </button>
                ) : (
                  <span className="text-zinc-400 italic">Trip not identified</span>
                )}
              </div>
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-zinc-500 font-semibold">LINKED PART</span>
                {currentEntity.data?.partCode || currentEntity.data?.partNumber ? (
                  <button
                    onClick={() => pushNestedEntity('PART', currentEntity.data.partCode || currentEntity.data.partNumber, { title: currentEntity.data.partName || `Part ${currentEntity.data.partCode || currentEntity.data.partNumber}` })}
                    className="font-bold text-amber-700 hover:underline cursor-pointer"
                  >
                    PART {currentEntity.data.partCode || currentEntity.data.partNumber} &rarr;
                  </button>
                ) : (
                  <span className="text-zinc-400 italic">Part not identified</span>
                )}
              </div>
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-zinc-500 font-semibold">RULE MATCH</span>
                {currentEntity.data?.policyId ? (
                  <button
                    onClick={() => pushNestedEntity('POLICY', currentEntity.data.policyId, { title: currentEntity.data.policyName || 'Automation Policy' })}
                    className="font-bold text-purple-700 hover:underline cursor-pointer"
                  >
                    POL-{currentEntity.data.policyId} &rarr;
                  </button>
                ) : (
                  <span className="text-zinc-400 italic">Not evaluated</span>
                )}
              </div>
            </div>

            {/* ACTION: OPEN FULL WORKSPACE */}
            <button
              onClick={() => onOpenTicketDetails?.(Number(currentEntity.id))}
              className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-sm text-[10px] font-bold tracking-wider flex items-center justify-center gap-1.5 transition-colors shadow-xs cursor-pointer uppercase"
            >
              <ExternalLink className="w-3.5 h-3.5" /> INVESTIGATE DECISION WORKSPACE
            </button>
          </div>
        )}

        {/* AUDIT LOG TRACE CONTEXT */}
        {currentEntity.type === 'AUDIT' && (
          <div className="space-y-3">
            <div className="bg-white border border-zinc-200 rounded-sm p-3 space-y-2">
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-zinc-500 font-semibold">EVENT TYPE</span>
                <span className="font-bold text-zinc-900">{currentEntity.data?.eventType || 'SYSTEM_EVENT'}</span>
              </div>
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-zinc-500 font-semibold">ACTOR</span>
                <span className="font-bold text-emerald-700">{currentEntity.data?.actorType} ({currentEntity.data?.actorId})</span>
              </div>
              {currentEntity.data?.ticketId && (
                <div className="flex justify-between items-center text-[10px]">
                  <span className="text-zinc-500 font-semibold">LINKED TICKET</span>
                  <button
                    onClick={() => pushNestedEntity('TICKET', currentEntity.data.ticketId)}
                    className="font-bold text-blue-700 hover:underline cursor-pointer"
                  >
                    HD-{currentEntity.data.ticketId} &rarr;
                  </button>
                </div>
              )}
              {currentEntity.data?.correlationId && (
                <div className="flex justify-between items-center text-[10px]">
                  <span className="text-zinc-500 font-semibold">CORRELATION ID</span>
                  <span className="font-mono text-zinc-600 text-[9px] truncate max-w-[140px]">{currentEntity.data.correlationId}</span>
                </div>
              )}
            </div>

            {currentEntity.data?.description && (
              <div className="p-3 bg-zinc-50 border border-zinc-200 rounded-sm space-y-1">
                <div className="text-[9px] text-zinc-400 font-bold uppercase tracking-widest">
                  DESCRIPTION
                </div>
                <div className="text-zinc-700 text-[10.5px] font-sans leading-relaxed">
                  {currentEntity.data.description}
                </div>
              </div>
            )}

            {currentEntity.data?.ticketId && (
              <button
                onClick={() => onOpenTicketDetails?.(Number(currentEntity.data.ticketId))}
                className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-sm text-[10px] font-bold tracking-wider flex items-center justify-center gap-1.5 transition-colors shadow-xs cursor-pointer uppercase"
              >
                <ExternalLink className="w-3.5 h-3.5" /> INSPECT TICKET WORKSPACE
              </button>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
