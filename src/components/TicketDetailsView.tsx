import React, { useState } from 'react';
import { BamTicket, TicketProcessing, AiDecisionRecord, ProcessingStatus, AuditLogRecord } from '../types';
import {
  FileText,
  Bot,
  MapPin,
  Wrench,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Play,
  Copy,
  Check,
  RotateCcw,
  UserCheck,
} from 'lucide-react';
import { CopyButton } from './CopyButton';
import { DecisionPath } from './signatures/DecisionPath';
import { ExecutionTrace } from './signatures/ExecutionTrace';
import { StatusBadge } from './StatusBadge';
import { useToast } from '../context/ToastContext';

interface TicketDetailsViewProps {
  ticket: BamTicket;
  processing: TicketProcessing | null;
  decision: AiDecisionRecord | null;
  logs: AuditLogRecord[];
  onProcessTicket: (id: number) => void;
  onSelectEntity?: (type: 'TRIP' | 'PART' | 'POLICY' | 'TICKET', id: string | number) => void;
}

export const TicketDetailsView: React.FC<TicketDetailsViewProps> = ({
  ticket,
  processing,
  decision,
  logs,
  onProcessTicket,
  onSelectEntity,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'FORM' | 'AI_ANALYSIS' | 'DECISION_FLOW' | 'TRACE'>('FORM');
  const { showToast } = useToast();

  const rawTripNumber = decision?.entities?.tripId;
  const rawPartCode =
    decision?.entities?.partNumber ||
    decision?.entities?.partCode ||
    decision?.entities?.partName ||
    decision?.entities?.partId;
  const tripNumber = rawTripNumber || null;
  const partCode = rawPartCode || null;
  const intent = decision?.intent || processing?.intent || 'Not identified';
  const confidence =
    decision?.confidence !== undefined ? `${(decision.confidence * 100).toFixed(1)}%` : 'Not available';
  const matchedRule = processing?.automationRuleId
    ? `POL-00${processing.automationRuleId}`
    : 'Not available';
  const status = processing?.status || ticket.status || 'Not available';

  return (
    <div className="h-full flex flex-col bg-[#f0f2f5] overflow-y-auto font-sans text-[11px] select-none p-4 space-y-3">
      
      {/* SECTION 1: BAM ENTERPRISE FORM HEADER & TABS */}
      <div className="bg-white border border-zinc-300 rounded-[2px] shadow-xs">
        <div className="bg-[#eef1f6] border-b border-zinc-300 px-4 py-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-bold text-[#4D5D94] text-[12px] uppercase">
              TICKET INFORMATION
            </span>
            <span className="text-zinc-400">|</span>
            <span className="font-bold text-zinc-900 text-[12px]">HD-{ticket.id}</span>
            <CopyButton text={`HD-${ticket.id}`} iconOnly />
          </div>

          <div className="flex items-center gap-1.5 text-[11px]">
            <button
              onClick={() => setActiveSubTab('FORM')}
              className={`px-3 py-1 font-semibold rounded-[2px] transition-colors cursor-pointer border ${
                activeSubTab === 'FORM'
                  ? 'bg-[#4D5D94] text-white border-[#4D5D94]'
                  : 'bg-white text-zinc-700 border-zinc-300 hover:bg-zinc-50'
              }`}
            >
              Ticket Form
            </button>
            <button
              onClick={() => setActiveSubTab('AI_ANALYSIS')}
              className={`px-3 py-1 font-semibold rounded-[2px] transition-colors cursor-pointer border ${
                activeSubTab === 'AI_ANALYSIS'
                  ? 'bg-[#4D5D94] text-white border-[#4D5D94]'
                  : 'bg-white text-zinc-700 border-zinc-300 hover:bg-zinc-50'
              }`}
            >
              AI Analysis
            </button>
            <button
              onClick={() => setActiveSubTab('DECISION_FLOW')}
              className={`px-3 py-1 font-semibold rounded-[2px] transition-colors cursor-pointer border ${
                activeSubTab === 'DECISION_FLOW'
                  ? 'bg-[#4D5D94] text-white border-[#4D5D94]'
                  : 'bg-white text-zinc-700 border-zinc-300 hover:bg-zinc-50'
              }`}
            >
              Decision Pipeline
            </button>
            <button
              onClick={() => setActiveSubTab('TRACE')}
              className={`px-3 py-1 font-semibold rounded-[2px] transition-colors cursor-pointer border ${
                activeSubTab === 'TRACE'
                  ? 'bg-[#4D5D94] text-white border-[#4D5D94]'
                  : 'bg-white text-zinc-700 border-zinc-300 hover:bg-zinc-50'
              }`}
            >
              Audit Trail ({logs.length})
            </button>
          </div>
        </div>

        {/* SUBTAB CONTENT: ENTERPRISE FORM */}
        {activeSubTab === 'FORM' && (
          <div className="p-4 space-y-4">
            
            {/* ROW 1: TICKET NUMBER / CREATED BY */}
            <div className="grid grid-cols-12 gap-3 items-center">
              <div className="col-span-2 text-zinc-600 font-semibold text-right pr-2">
                Ticket Number:
              </div>
              <div className="col-span-4">
                <input
                  type="text"
                  readOnly
                  value={`HD-${ticket.id}`}
                  className="w-full h-8 px-2.5 bg-zinc-50 border border-zinc-300 rounded-[2px] font-bold text-zinc-900 text-[11px]"
                />
              </div>

              <div className="col-span-2 text-zinc-600 font-semibold text-right pr-2">
                Created By:
              </div>
              <div className="col-span-4">
                <input
                  type="text"
                  readOnly
                  value={ticket.createdBy || 'System Dispatcher'}
                  className="w-full h-8 px-2.5 bg-zinc-50 border border-zinc-300 rounded-[2px] text-zinc-800 text-[11px]"
                />
              </div>
            </div>

            {/* ROW 2: TRIP NUMBER / CREATED DATE */}
            <div className="grid grid-cols-12 gap-3 items-center">
              <div className="col-span-2 text-zinc-600 font-semibold text-right pr-2">
                Trip Number:
              </div>
              <div className="col-span-4 flex items-center gap-1.5">
                <input
                  type="text"
                  readOnly
                  value={tripNumber ? `#${tripNumber}` : 'Trip not identified'}
                  className={`w-full h-8 px-2.5 bg-zinc-50 border border-zinc-300 rounded-[2px] font-bold text-[11px] ${
                    tripNumber ? 'text-blue-700' : 'text-zinc-500 italic font-normal'
                  }`}
                />
                {tripNumber && (
                  <button
                    onClick={() => onSelectEntity?.('TRIP', tripNumber)}
                    className="h-8 px-2 bg-white border border-[#4D5D94] text-[#4D5D94] hover:bg-[#eef2fa] rounded-[2px] font-semibold text-[10px] whitespace-nowrap cursor-pointer"
                  >
                    View Trip
                  </button>
                )}
              </div>

              <div className="col-span-2 text-zinc-600 font-semibold text-right pr-2">
                Created Date:
              </div>
              <div className="col-span-4">
                <input
                  type="text"
                  readOnly
                  value={
                    ticket.createdAt
                      ? new Date(ticket.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })
                      : 'Not available'
                  }
                  className="w-full h-8 px-2.5 bg-zinc-50 border border-zinc-300 rounded-[2px] text-zinc-800 text-[11px]"
                />
              </div>
            </div>

            {/* ROW 3: PART / STATUS */}
            <div className="grid grid-cols-12 gap-3 items-center">
              <div className="col-span-2 text-zinc-600 font-semibold text-right pr-2">
                Part:
              </div>
              <div className="col-span-4 flex items-center gap-1.5">
                <input
                  type="text"
                  readOnly
                  value={partCode || 'Part not identified'}
                  className={`w-full h-8 px-2.5 bg-zinc-50 border border-zinc-300 rounded-[2px] font-bold text-[11px] ${
                    partCode ? 'text-amber-800' : 'text-zinc-500 italic font-normal'
                  }`}
                />
                {partCode && (
                  <button
                    onClick={() => onSelectEntity?.('PART', partCode)}
                    className="h-8 px-2 bg-white border border-[#4D5D94] text-[#4D5D94] hover:bg-[#eef2fa] rounded-[2px] font-semibold text-[10px] whitespace-nowrap cursor-pointer"
                  >
                    View Part
                  </button>
                )}
              </div>

              <div className="col-span-2 text-zinc-600 font-semibold text-right pr-2">
                Status:
              </div>
              <div className="col-span-4">
                <input
                  type="text"
                  readOnly
                  value={partCode ? 'Identified in BAM Context' : 'Part not identified'}
                  className={`w-full h-8 px-2.5 bg-zinc-50 border border-zinc-300 rounded-[2px] font-semibold text-[11px] ${
                    partCode ? 'text-emerald-800' : 'text-zinc-500 italic'
                  }`}
                />
              </div>
            </div>

            {/* ROW: PRIORITY & ESCALATION */}
            <div className="grid grid-cols-12 gap-3 items-center">
              <div className="col-span-2 text-zinc-600 font-semibold text-right pr-2">
                Priority:
              </div>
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

              <div className="col-span-2 text-zinc-600 font-semibold text-right pr-2">
                Escalation:
              </div>
              <div className="col-span-4 text-zinc-700">
                {ticket.priority === 'Critical' || ticket.priority === 'High' ? (
                  <span className="font-semibold text-rose-700">Standard Fleet SLA (P1)</span>
                ) : (
                  <span className="text-zinc-500">Normal Dispatch Queue</span>
                )}
              </div>
            </div>

            <div className="border-t border-zinc-200 my-2" />

            {/* ROW 4: AI INTENT */}
            <div className="grid grid-cols-12 gap-3 items-center">
              <div className="col-span-2 text-zinc-600 font-semibold text-right pr-2">
                AI Intent:
              </div>
              <div className="col-span-10">
                <input
                  type="text"
                  readOnly
                  value={intent}
                  className="w-full h-8 px-2.5 bg-zinc-50 border border-zinc-300 rounded-[2px] font-bold text-[#4D5D94] text-[11px]"
                />
              </div>
            </div>

            {/* ROW 5: CONFIDENCE */}
            <div className="grid grid-cols-12 gap-3 items-center">
              <div className="col-span-2 text-zinc-600 font-semibold text-right pr-2">
                Confidence:
              </div>
              <div className="col-span-10">
                <input
                  type="text"
                  readOnly
                  value={confidence}
                  className="w-full h-8 px-2.5 bg-zinc-50 border border-zinc-300 rounded-[2px] font-bold text-emerald-800 text-[11px]"
                />
              </div>
            </div>

            {/* ROW 6: MATCHED RULE */}
            <div className="grid grid-cols-12 gap-3 items-center">
              <div className="col-span-2 text-zinc-600 font-semibold text-right pr-2">
                Matched Rule:
              </div>
              <div className="col-span-10">
                <input
                  type="text"
                  readOnly
                  value={matchedRule}
                  className="w-full h-8 px-2.5 bg-zinc-50 border border-zinc-300 rounded-[2px] font-semibold text-zinc-900 text-[11px]"
                />
              </div>
            </div>

            {/* ROW 7: DESCRIPTION */}
            <div className="grid grid-cols-12 gap-3 items-start">
              <div className="col-span-2 text-zinc-600 font-semibold text-right pr-2 pt-1.5">
                Ticket Title:
              </div>
              <div className="col-span-10">
                <input
                  type="text"
                  readOnly
                  value={ticket.title}
                  className="w-full h-8 px-2.5 bg-zinc-50 border border-zinc-300 rounded-[2px] font-bold text-zinc-900 text-[11px]"
                />
              </div>
            </div>

            <div className="grid grid-cols-12 gap-3 items-start">
              <div className="col-span-2 text-zinc-600 font-semibold text-right pr-2 pt-1.5">
                Description:
              </div>
              <div className="col-span-10">
                <textarea
                  readOnly
                  rows={3}
                  value={ticket.description}
                  className="w-full p-2.5 bg-zinc-50 border border-zinc-300 rounded-[2px] text-zinc-800 text-[11px] leading-relaxed resize-none"
                />
              </div>
            </div>

          </div>
        )}

        {/* SUBTAB CONTENT: AI ANALYSIS */}
        {activeSubTab === 'AI_ANALYSIS' && (
          <div className="p-4 space-y-3">
            <div className="border border-zinc-300 bg-[#f8fafc] p-4 rounded-[2px] space-y-3">
              <div className="font-bold text-[#4D5D94] text-[12px] border-b border-zinc-200 pb-1.5 uppercase">
                AI ANALYSIS SUMMARY
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-zinc-500 font-semibold text-[10.5px]">Intent:</div>
                  <div className="font-bold text-zinc-900 text-[12px]">{intent}</div>
                </div>

                <div>
                  <div className="text-zinc-500 font-semibold text-[10.5px]">Confidence:</div>
                  <div className="font-bold text-emerald-700 text-[12px] tabular-nums">{confidence}</div>
                </div>

                <div>
                  <div className="text-zinc-500 font-semibold text-[10.5px]">Detected Trip:</div>
                  <div className="font-bold text-blue-700 text-[12px]">
                    {tripNumber ? `#${tripNumber}` : <span className="text-zinc-500 italic font-normal text-[11px]">Trip not identified</span>}
                  </div>
                </div>

                <div>
                  <div className="text-zinc-500 font-semibold text-[10.5px]">Detected Part:</div>
                  <div className="font-bold text-amber-700 text-[12px]">
                    {partCode ? partCode : <span className="text-zinc-500 italic font-normal text-[11px]">Part not identified</span>}
                  </div>
                </div>

                <div>
                  <div className="text-zinc-500 font-semibold text-[10.5px]">Recommended Action:</div>
                  <div className="font-bold text-[#4D5D94] text-[12px]">
                    {decision?.requestedAction || 'Not available'}
                  </div>
                </div>

                <div>
                  <div className="text-zinc-500 font-semibold text-[10.5px]">Matched Automation Policy:</div>
                  <div className="font-bold text-zinc-900 text-[12px]">{matchedRule}</div>
                </div>
              </div>

              <div className="pt-2 border-t border-zinc-200">
                <div className="text-zinc-500 font-semibold text-[10.5px] mb-1">Reason:</div>
                <div className="p-2.5 bg-white border border-zinc-300 rounded-[2px] text-zinc-800 text-[11px] leading-relaxed">
                  {decision?.reasoningSummary ||
                    (tripNumber && partCode
                      ? `Ticket requests ${intent} for part ${partCode} on trip #${tripNumber}.`
                      : 'AI analysis evaluated against BAM policy rules.')}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUBTAB CONTENT: DECISION FLOW */}
        {activeSubTab === 'DECISION_FLOW' && (
          <div className="p-4">
            <DecisionPath
              ticketTitle={ticket.title}
              processing={processing}
              decision={decision}
              ticketId={ticket.id}
              onSelectEntity={onSelectEntity}
            />
          </div>
        )}

        {/* SUBTAB CONTENT: AUDIT TRACE */}
        {activeSubTab === 'TRACE' && (
          <div className="p-4">
            <ExecutionTrace logs={logs} correlationId={ticket.correlationId} />
          </div>
        )}

        {/* BOTTOM ACTION BUTTONS */}
        <div className="bg-[#f8f9fc] border-t border-zinc-300 px-4 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                onProcessTicket(ticket.id);
                showToast(`Queued ticket HD-${ticket.id} for processing`, 'info');
              }}
              className="px-3 py-1.5 bg-[#4D5D94] hover:bg-[#3f4d7e] text-white font-bold rounded-[2px] transition-colors cursor-pointer flex items-center gap-1.5 text-[11px]"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Process Ticket</span>
            </button>

            <button
              onClick={() => showToast(`Ticket HD-${ticket.id} approved`, 'success')}
              className="px-3 py-1.5 bg-white border border-emerald-600 hover:bg-emerald-50 text-emerald-700 font-bold rounded-[2px] transition-colors cursor-pointer flex items-center gap-1.5 text-[11px]"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Approve</span>
            </button>

            <button
              onClick={() => showToast(`Ticket HD-${ticket.id} rejected`, 'info')}
              className="px-3 py-1.5 bg-white border border-rose-600 hover:bg-rose-50 text-rose-700 font-bold rounded-[2px] transition-colors cursor-pointer flex items-center gap-1.5 text-[11px]"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>Reject</span>
            </button>
          </div>

          <div className="text-zinc-500 text-[10.5px]">
            Execution Status:{' '}
            <strong className="text-zinc-800">{processing?.status || 'COMPLETED'}</strong>
          </div>
        </div>

      </div>

    </div>
  );
};
