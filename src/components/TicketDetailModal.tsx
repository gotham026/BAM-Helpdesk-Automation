import React, { useState } from 'react';
import { BamTicket, TicketProcessing, AiDecisionRecord, ProcessingStatus, AuditLogRecord } from '../types';
import { X, CheckCircle2, XCircle, Play, FileText, Cpu, Activity } from 'lucide-react';
import { DecisionPath } from './signatures/DecisionPath';
import { ExecutionTrace } from './signatures/ExecutionTrace';
import { CopyButton } from './CopyButton';
import { useKeyboardShortcuts } from '../context/KeyboardShortcutContext';
import { useToast } from '../context/ToastContext';

interface TicketDetailModalProps {
  details: {
    ticket: BamTicket;
    processing: TicketProcessing | null;
    decision: AiDecisionRecord | null;
    logs: AuditLogRecord[];
  };
  onClose: () => void;
  onSelectEntity?: (type: 'TRIP' | 'PART' | 'POLICY' | 'TICKET', id: string | number) => void;
}

export const TicketDetailModal: React.FC<TicketDetailModalProps> = ({
  details,
  onClose,
  onSelectEntity,
}) => {
  const { ticket, processing, decision, logs } = details;
  const [modalTab, setModalTab] = useState<'ANALYSIS' | 'DECISION_FLOW' | 'AUDIT'>('ANALYSIS');
  const { showToast } = useToast();

  const rawTripId = decision?.entities?.tripId;
  const rawPart =
    decision?.entities?.partNumber ||
    decision?.entities?.partCode ||
    decision?.entities?.partName ||
    decision?.entities?.partId;
  const tripId = rawTripId || null;
  const partCode = rawPart || null;
  const confidence =
    decision?.confidence !== undefined ? `${(decision.confidence * 100).toFixed(1)}%` : 'Not available';
  const intent = decision?.intent || processing?.intent || 'Not identified';
  const processingTime = processing?.durationMs
    ? `${(processing.durationMs / 1000).toFixed(2)}s`
    : processing?.completedAt && processing?.processingStartedAt
    ? `${((new Date(processing.completedAt).getTime() - new Date(processing.processingStartedAt).getTime()) / 1000).toFixed(2)}s`
    : 'Not available';
  const recommendedAction = decision?.requestedAction || 'Not available';

  // High priority Escape key to close modal
  useKeyboardShortcuts(
    {
      id: 'ticket-detail-modal-shortcuts',
      priority: 50,
      onEscape: () => {
        onClose();
        return true;
      },
    },
    [onClose]
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 select-none font-sans text-[11px] animate-in fade-in duration-100">
      
      {/* BAM MODAL WINDOW */}
      <div className="bg-white border border-[#4D5D94] w-full max-w-4xl max-h-[90vh] flex flex-col rounded-none shadow-2xl overflow-hidden">
        
        {/* MODAL TITLE BAR (BAM BLUE WITH SMALL RED SQUARE CLOSE BUTTON) */}
        <div className="bg-[#4D5D94] text-white px-3 py-1 flex items-center justify-between font-bold text-[11px] shrink-0 select-none">
          <div className="flex items-center gap-2">
            <span>TICKET DETAILS & AI ANALYSIS</span>
            <span className="text-white/60">|</span>
            <span>HD-{ticket.id}</span>
          </div>

          {/* SMALL RED SQUARE CLOSE BUTTON (CLASSIC BAM / WINDOWS ENTERPRISE) */}
          <button
            onClick={onClose}
            className="w-5 h-5 bg-[#d9534f] hover:bg-[#c9302c] text-white flex items-center justify-center text-xs font-bold transition-colors cursor-pointer rounded-none"
            title="Close Modal (Esc)"
          >
            <X className="w-3.5 h-3.5 stroke-[3]" />
          </button>
        </div>

        {/* BLUE INFORMATION STRIP */}
        <div className="bg-[#3e4c7d] text-white px-4 py-1.5 flex items-center justify-between text-[10.5px] border-b border-[#323d65] shrink-0">
          <div className="flex items-center gap-4">
            <div>
              <span className="text-white/70">Ticket:</span> <strong>HD-{ticket.id}</strong>
            </div>
            <div>
              <span className="text-white/70">Status:</span> <strong>{processing?.status || ticket.status || 'Not available'}</strong>
            </div>
            {ticket.priority && (
              <div className="flex items-center gap-1.5">
                <span className="text-white/70">Priority:</span>
                <span
                  className={`px-1.5 py-0.2 rounded-[2px] font-bold text-[9.5px] uppercase ${
                    ticket.priority === 'Critical'
                      ? 'bg-rose-700 text-white'
                      : ticket.priority === 'High'
                      ? 'bg-orange-600 text-white'
                      : ticket.priority === 'Medium'
                      ? 'bg-amber-600 text-white'
                      : 'bg-emerald-700 text-white'
                  }`}
                >
                  {ticket.priority}
                </span>
              </div>
            )}
            <div>
              <span className="text-white/70">Entry Date:</span>{' '}
              <strong>
                {ticket.createdAt
                  ? new Date(ticket.createdAt).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : 'Not available'}
              </strong>
            </div>
            <div>
              <span className="text-white/70">Confidence:</span>{' '}
              <strong className="text-emerald-300">{confidence}</strong>
            </div>
          </div>
          <div>
            <span className="text-white/70">Processing Time:</span>{' '}
            <strong className="font-mono">{processingTime}</strong>
          </div>
        </div>

        {/* SUBTABS */}
        <div className="bg-[#eef1f6] border-b border-zinc-300 px-3 pt-1 flex items-center gap-1 shrink-0">
          <button
            onClick={() => setModalTab('ANALYSIS')}
            className={`px-3 py-1 font-semibold text-[11px] border-t border-x rounded-t-[2px] transition-colors cursor-pointer -mb-[1px] ${
              modalTab === 'ANALYSIS'
                ? 'bg-white text-[#4D5D94] border-zinc-300 border-b-2 border-b-[#4D5D94] font-bold'
                : 'text-zinc-600 hover:text-zinc-900 border-transparent hover:bg-[#e2e6ef]'
            }`}
          >
            AI Analysis & Form
          </button>
          <button
            onClick={() => setModalTab('DECISION_FLOW')}
            className={`px-3 py-1 font-semibold text-[11px] border-t border-x rounded-t-[2px] transition-colors cursor-pointer -mb-[1px] ${
              modalTab === 'DECISION_FLOW'
                ? 'bg-white text-[#4D5D94] border-zinc-300 border-b-2 border-b-[#4D5D94] font-bold'
                : 'text-zinc-600 hover:text-zinc-900 border-transparent hover:bg-[#e2e6ef]'
            }`}
          >
            Decision Pipeline
          </button>
          <button
            onClick={() => setModalTab('AUDIT')}
            className={`px-3 py-1 font-semibold text-[11px] border-t border-x rounded-t-[2px] transition-colors cursor-pointer -mb-[1px] ${
              modalTab === 'AUDIT'
                ? 'bg-white text-[#4D5D94] border-zinc-300 border-b-2 border-b-[#4D5D94] font-bold'
                : 'text-zinc-600 hover:text-zinc-900 border-transparent hover:bg-[#e2e6ef]'
            }`}
          >
            Audit Trail ({logs.length})
          </button>
        </div>

        {/* MODAL BODY (LIGHT GRAY BACKGROUND WITH DENSE SECTIONS) */}
        <div className="flex-1 overflow-y-auto p-4 bg-[#f4f5f8] space-y-3">
          
          {modalTab === 'ANALYSIS' && (
            <div className="space-y-3">
              {/* FORM FIELDS MATCHING BAM */}
              <div className="bg-white border border-zinc-300 p-3.5 rounded-[2px] space-y-2">
                <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider border-b border-zinc-200 pb-1 mb-2">
                  TICKET METADATA
                </div>

                <div className="grid grid-cols-12 gap-3 items-center">
                  <div className="col-span-2 text-zinc-600 font-semibold text-right">Ticket Number:</div>
                  <div className="col-span-4 font-bold text-zinc-900">HD-{ticket.id}</div>
                  <div className="col-span-2 text-zinc-600 font-semibold text-right">Created By:</div>
                  <div className="col-span-4 text-zinc-800">{ticket.createdBy || 'System'}</div>
                </div>

                <div className="grid grid-cols-12 gap-3 items-center">
                  <div className="col-span-2 text-zinc-600 font-semibold text-right">Trip Number:</div>
                  <div className="col-span-4">
                    {tripId ? (
                      <button
                        onClick={() => onSelectEntity?.('TRIP', tripId)}
                        className="font-bold text-blue-700 hover:underline cursor-pointer"
                      >
                        #{tripId}
                      </button>
                    ) : (
                      <span className="text-zinc-500 italic">Trip not identified</span>
                    )}
                  </div>
                  <div className="col-span-2 text-zinc-600 font-semibold text-right">Created Date:</div>
                  <div className="col-span-4 text-zinc-800">
                    {ticket.createdAt ? new Date(ticket.createdAt).toLocaleDateString() : 'Not available'}
                  </div>
                </div>

                <div className="grid grid-cols-12 gap-3 items-center">
                  <div className="col-span-2 text-zinc-600 font-semibold text-right">Part:</div>
                  <div className="col-span-4">
                    {partCode ? (
                      <button
                        onClick={() => onSelectEntity?.('PART', partCode)}
                        className="font-bold text-amber-800 hover:underline cursor-pointer"
                      >
                        {partCode}
                      </button>
                    ) : (
                      <span className="text-zinc-500 italic">Part not identified</span>
                    )}
                  </div>
                  <div className="col-span-2 text-zinc-600 font-semibold text-right">Status:</div>
                  <div className="col-span-4 font-semibold text-emerald-700">
                    {partCode ? 'Identified in BAM Context' : 'Part not identified'}
                  </div>
                </div>

                <div className="grid grid-cols-12 gap-3 items-center">
                  <div className="col-span-2 text-zinc-600 font-semibold text-right">Priority:</div>
                  <div className="col-span-4 flex items-center gap-1.5">
                    {ticket.priority ? (
                      <span
                        className={`px-2 py-0.5 rounded-[2px] font-bold text-[10px] uppercase border ${
                          ticket.priority === 'Critical'
                            ? 'bg-rose-50 text-rose-800 border-rose-300'
                            : ticket.priority === 'High'
                            ? 'bg-orange-50 text-orange-800 border-orange-300'
                            : ticket.priority === 'Medium'
                            ? 'bg-amber-50 text-amber-800 border-amber-300'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-300'
                        }`}
                      >
                        {ticket.priority}
                      </span>
                    ) : (
                      <span className="text-zinc-400 italic">Not set</span>
                    )}
                  </div>
                  <div className="col-span-2 text-zinc-600 font-semibold text-right">Escalation:</div>
                  <div className="col-span-4 text-zinc-700">
                    {ticket.priority === 'Critical' || ticket.priority === 'High' ? (
                      <span className="font-semibold text-rose-700">Standard Fleet SLA (P1)</span>
                    ) : (
                      <span className="text-zinc-500">Normal Dispatch Queue</span>
                    )}
                  </div>
                </div>

                <div className="border-t border-zinc-200 my-1" />

                <div className="grid grid-cols-12 gap-3 items-start">
                  <div className="col-span-2 text-zinc-600 font-semibold text-right pt-0.5">Request:</div>
                  <div className="col-span-10 font-bold text-zinc-900">{ticket.title}</div>
                </div>

                <div className="grid grid-cols-12 gap-3 items-start">
                  <div className="col-span-2 text-zinc-600 font-semibold text-right pt-0.5">Description:</div>
                  <div className="col-span-10 text-zinc-700 leading-relaxed bg-[#f9fafc] p-2 border border-zinc-200 rounded-[2px]">
                    {ticket.description}
                  </div>
                </div>
              </div>

              {/* AI ANALYSIS BLOCK (MATCHING SCREENSHOT 2 SPECIFICATION) */}
              <div className="bg-white border border-[#4D5D94] p-3.5 rounded-[2px] space-y-2">
                <div className="text-[11px] font-bold text-[#4D5D94] uppercase tracking-wider border-b border-zinc-200 pb-1">
                  AI ANALYSIS
                </div>

                <div className="grid grid-cols-12 gap-2 text-[11px]">
                  <div className="col-span-3 text-zinc-500 font-semibold">Intent:</div>
                  <div className="col-span-9 font-bold text-purple-900">{intent}</div>

                  <div className="col-span-3 text-zinc-500 font-semibold">Confidence:</div>
                  <div className="col-span-9 font-bold text-emerald-700 tabular-nums">{confidence}</div>

                  <div className="col-span-3 text-zinc-500 font-semibold">Detected Trip:</div>
                  <div className="col-span-9 font-bold text-blue-700">
                    {tripId ? `#${tripId}` : <span className="text-zinc-500 italic font-normal">Trip not identified</span>}
                  </div>

                  <div className="col-span-3 text-zinc-500 font-semibold">Detected Part:</div>
                  <div className="col-span-9 font-bold text-amber-800">
                    {partCode ? partCode : <span className="text-zinc-500 italic font-normal">Part not identified</span>}
                  </div>

                  <div className="col-span-3 text-zinc-500 font-semibold">Recommended Action:</div>
                  <div className="col-span-9 font-bold text-[#4D5D94]">{recommendedAction}</div>

                  <div className="col-span-3 text-zinc-500 font-semibold pt-1">Reason:</div>
                  <div className="col-span-9 pt-1 text-zinc-800 leading-relaxed bg-[#eef2fa] p-2 rounded-[2px] border border-[#b8c3e6]">
                    {decision?.reasoningSummary ||
                      (tripId && partCode
                        ? `Ticket requests ${intent} for part ${partCode} on trip #${tripId}.`
                        : 'Analysis generated from ticket request.')}
                  </div>
                </div>
              </div>
            </div>
          )}

          {modalTab === 'DECISION_FLOW' && (
            <div className="bg-white border border-zinc-300 p-4 rounded-[2px]">
              <DecisionPath
                processing={processing}
                decision={decision}
                ticketId={ticket.id}
                onSelectEntity={onSelectEntity}
              />
            </div>
          )}

          {modalTab === 'AUDIT' && (
            <div className="bg-white border border-zinc-300 p-4 rounded-[2px]">
              <ExecutionTrace logs={logs} correlationId={ticket.correlationId} />
            </div>
          )}

        </div>

        {/* BOTTOM ACTION BUTTONS */}
        <div className="bg-[#eef1f6] border-t border-zinc-300 px-4 py-2 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                showToast(`Ticket HD-${ticket.id} approved`, 'success');
                onClose();
              }}
              className="px-3 py-1 bg-white border border-emerald-600 hover:bg-emerald-50 text-emerald-700 font-bold rounded-[2px] transition-colors cursor-pointer text-[10.5px]"
            >
              Approve
            </button>
            <button
              onClick={() => {
                showToast(`Ticket HD-${ticket.id} routed to review`, 'info');
                onClose();
              }}
              className="px-3 py-1 bg-white border border-amber-600 hover:bg-amber-50 text-amber-700 font-bold rounded-[2px] transition-colors cursor-pointer text-[10.5px]"
            >
              Send to Review
            </button>
            <button
              onClick={() => {
                showToast(`Ticket HD-${ticket.id} rejected`, 'error');
                onClose();
              }}
              className="px-3 py-1 bg-white border border-rose-600 hover:bg-rose-50 text-rose-700 font-bold rounded-[2px] transition-colors cursor-pointer text-[10.5px]"
            >
              Reject
            </button>
          </div>

          <button
            onClick={onClose}
            className="px-4 py-1 bg-[#4D5D94] hover:bg-[#3f4d7e] text-white font-bold rounded-[2px] transition-colors cursor-pointer text-[10.5px]"
          >
            Close
          </button>
        </div>

      </div>

    </div>
  );
};
