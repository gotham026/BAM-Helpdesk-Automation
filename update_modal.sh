cat << 'INNER_EOF' > src/components/TicketDetailModal.tsx
import React from 'react';
import { BamTicket, TicketProcessing, AiDecisionRecord, ActionExecutionRecord, AuditLogRecord, AutomationRule, ProcessingStatus } from '../types';
import { ArrowLeft, CheckCircle2, AlertCircle, Cpu, Database, Server } from 'lucide-react';

interface TicketDetailModalProps {
  details: {
    ticket: BamTicket;
    processing: TicketProcessing | null;
    decision: AiDecisionRecord | null;
    execution: ActionExecutionRecord | null;
    matchedRule: AutomationRule | null;
    timeline: AuditLogRecord[];
    contextSent: any;
  } | null;
  onClose: () => void;
}

export const TicketDetailModal: React.FC<TicketDetailModalProps> = ({ details, onClose }) => {
  if (!details) return null;
  const { ticket, processing, decision, execution, matchedRule, timeline, contextSent } = details;

  const steps = [
    { label: 'RECEIVED', time: ticket.createdAt, done: true },
    { label: 'CONTEXT_BUILT', time: processing?.detectedAt, done: !!processing },
    { label: 'AI_CLASSIFIED', time: processing?.classifiedAt, done: !!decision },
    { label: 'RULE_MATCHED', time: processing?.approvedAt, done: !!matchedRule || processing?.status === ProcessingStatus.HUMAN_REVIEW },
    { label: 'APPROVED', time: processing?.approvedAt, done: processing?.status === ProcessingStatus.AUTO_APPROVED || processing?.status === ProcessingStatus.COMPLETED },
    { label: 'EXECUTED', time: execution?.startedAt, done: !!execution },
    { label: 'VERIFIED', time: execution?.completedAt, done: processing?.status === ProcessingStatus.COMPLETED }
  ];

  return (
    <div className="flex flex-col h-screen w-full bg-zinc-50 font-sans">
      {/* HEADER */}
      <div className="h-12 bg-zinc-950 text-white flex items-center px-4 shrink-0 shadow-md z-10 font-mono text-[11px] tracking-widest">
        <button onClick={onClose} className="flex items-center gap-2 hover:text-zinc-300 transition-colors mr-6 text-zinc-400">
          <ArrowLeft className="w-3.5 h-3.5" /> BACK
        </button>
        <span className="font-bold text-zinc-300">TICKETS <span className="mx-2 text-zinc-600">/</span> <span className="text-white">HD-{ticket.id}</span></span>
        
        <div className="ml-auto flex items-center gap-4">
           {processing?.correlationId && (
             <span className="text-zinc-500">TRACE: {processing.correlationId.split('-')[0]}</span>
           )}
           <span className={`px-2 py-0.5 rounded font-bold ${processing?.status === ProcessingStatus.COMPLETED ? 'bg-emerald-900 text-emerald-400' : 'bg-zinc-800 text-zinc-300'}`}>
             {processing?.status || 'NEW'}
           </span>
        </div>
      </div>

      {/* WORKSPACE */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-px bg-zinc-200 overflow-hidden text-[11px]">
        
        {/* COL 1: CONTEXT */}
        <div className="bg-white p-6 overflow-y-auto space-y-6">
          <div>
            <div className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest mb-2 border-b border-zinc-100 pb-1">Original Request</div>
            <div className="text-zinc-900 font-medium text-sm mb-1">{ticket.title}</div>
            <div className="text-zinc-600 leading-relaxed bg-zinc-50 p-3 border border-zinc-100 rounded-sm">
              {ticket.description}
            </div>
            <div className="mt-2 text-zinc-400 font-mono text-[9px]">
              Created by {ticket.createdBy} at {new Date(ticket.createdAt).toLocaleString()}
            </div>
          </div>

          <div>
            <div className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest mb-2 border-b border-zinc-100 pb-1">BAM 3 Trip Context</div>
            {contextSent?.trip ? (
              <div className="bg-zinc-50 border border-zinc-200 rounded-sm p-3 font-mono space-y-1.5 text-[10px]">
                <div className="flex justify-between"><span className="text-zinc-500">ID</span><span className="font-bold text-zinc-900">{contextSent.trip.id}</span></div>
                <div className="flex justify-between"><span className="text-zinc-500">Vehicle</span><span className="font-bold text-zinc-900">{contextSent.trip.vehicleId}</span></div>
                <div className="flex justify-between"><span className="text-zinc-500">Status</span><span className="font-bold text-emerald-600">{contextSent.trip.status}</span></div>
              </div>
            ) : <div className="text-zinc-400 italic">No trip context available.</div>}
          </div>

          <div>
            <div className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest mb-2 border-b border-zinc-100 pb-1">BAM 3 Part Context</div>
            {contextSent?.possibleParts?.length > 0 ? (
              <div className="space-y-2">
                {contextSent.possibleParts.map((p:any) => (
                  <div key={p.id} className="bg-zinc-50 border border-zinc-200 rounded-sm p-3 font-mono space-y-1.5 text-[10px]">
                    <div className="flex justify-between"><span className="text-zinc-500">Code</span><span className="font-bold text-zinc-900">{p.code}</span></div>
                    <div className="flex justify-between"><span className="text-zinc-500">Name</span><span className="font-bold text-zinc-900">{p.name}</span></div>
                    <div className="flex justify-between"><span className="text-zinc-500">Status</span>
                      <span className={`font-bold ${p.status === 'AVAILABLE' ? 'text-emerald-600' : 'text-red-600'}`}>{p.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : <div className="text-zinc-400 italic">No part context available.</div>}
          </div>
        </div>

        {/* COL 2: EXECUTION SPINE */}
        <div className="bg-[#fcfcfc] p-6 overflow-y-auto flex flex-col items-center">
          <div className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest w-full text-center mb-6">Processing Pipeline</div>
          
          <div className="max-w-[240px] w-full space-y-0 relative pb-12">
            {steps.map((step, idx) => (
              <div key={idx} className="flex gap-4 relative">
                <div className="flex flex-col items-center">
                  <div className={`w-6 h-6 rounded-sm flex items-center justify-center font-mono text-[9px] font-bold z-10 ${
                    step.done ? 'bg-zinc-900 text-white shadow-sm' : 'bg-zinc-100 text-zinc-400 border border-zinc-200'
                  }`}>
                    {idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                  </div>
                  {idx < steps.length - 1 && (
                    <div className={`w-px h-12 my-0.5 ${step.done && steps[idx+1].done ? 'bg-zinc-900' : 'bg-zinc-200'}`} />
                  )}
                </div>
                <div className="pt-0.5 pb-8 flex-1">
                  <div className={`font-bold text-[10px] tracking-widest font-mono ${step.done ? 'text-zinc-900' : 'text-zinc-400'}`}>
                    {step.label}
                  </div>
                  {step.time && step.done && (
                    <div className="text-[9px] text-zinc-500 font-mono mt-0.5">
                      {new Date(step.time).toISOString().split('T')[1].replace('Z','')}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* COL 3: DETAILS */}
        <div className="bg-white p-6 overflow-y-auto space-y-6">
          <div>
            <div className="flex items-center gap-2 mb-2 border-b border-zinc-100 pb-1">
              <Cpu className="w-3.5 h-3.5 text-purple-600"/>
              <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest">AI Inference Record</span>
            </div>
            {decision ? (
              <div className="bg-zinc-950 rounded-sm p-4 font-mono text-[10px] space-y-3 shadow-inner">
                <div className="flex justify-between items-center text-zinc-400"><span>INTENT</span><span className="text-purple-400 font-bold">{decision.intent}</span></div>
                <div className="flex justify-between items-center text-zinc-400"><span>CONFIDENCE</span><span className="text-blue-400 font-bold">{(decision.confidence * 100).toFixed(1)}%</span></div>
                <div className="flex justify-between items-center text-zinc-400"><span>ACTION</span><span className="text-emerald-400 font-bold">{decision.requestedAction}</span></div>
                <div className="pt-2 border-t border-zinc-800 text-zinc-300">
                  <div className="text-zinc-500 mb-1">REASONING</div>
                  <div className="leading-relaxed">{decision.reasoningSummary}</div>
                </div>
              </div>
            ) : <div className="text-zinc-400 italic">No AI decision available.</div>}
          </div>

          <div>
            <div className="flex items-center gap-2 mb-2 border-b border-zinc-100 pb-1">
              <Database className="w-3.5 h-3.5 text-amber-600"/>
              <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest">Policy Engine</span>
            </div>
            {matchedRule ? (
              <div className="bg-amber-50/50 border border-amber-200/50 rounded-sm p-4 font-mono text-[10px] space-y-2">
                <div className="font-bold text-amber-800 border-b border-amber-100 pb-2 mb-2">{matchedRule.name}</div>
                <div className="flex justify-between text-amber-700/80"><span>Min Confidence</span><span className="font-bold">{matchedRule.minimumConfidence * 100}%</span></div>
                <div className="flex justify-between text-amber-700/80"><span>Auto Approve</span><span className="font-bold">{matchedRule.autoApprove ? 'TRUE' : 'FALSE'}</span></div>
                <div className="flex justify-between text-amber-700/80"><span>Auto Execute</span><span className="font-bold">{matchedRule.autoExecute ? 'TRUE' : 'FALSE'}</span></div>
              </div>
            ) : <div className="text-red-500 font-mono text-[10px] bg-red-50 p-2 rounded-sm border border-red-100">NO RULE MATCHED / POLICY REJECTED</div>}
          </div>

          <div>
            <div className="flex items-center gap-2 mb-2 border-b border-zinc-100 pb-1">
              <Server className="w-3.5 h-3.5 text-emerald-600"/>
              <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest">Execution Log</span>
            </div>
            {execution ? (
              <div className="bg-emerald-50/50 border border-emerald-200/50 rounded-sm p-4 font-mono text-[10px] space-y-2">
                <div className="flex justify-between items-center text-emerald-700/80"><span>STATUS</span><span className="font-bold text-emerald-700">{execution.status}</span></div>
                <div className="flex justify-between items-center text-emerald-700/80"><span>HTTP CODE</span><span className="font-bold text-emerald-700">{execution.httpStatusCode}</span></div>
                <div className="pt-2 border-t border-emerald-200/50">
                   <div className="text-emerald-700/80 mb-1">IDEMPOTENCY KEY</div>
                   <div className="text-[9px] text-emerald-800 break-all">{execution.idempotencyKey}</div>
                </div>
              </div>
            ) : <div className="text-zinc-400 italic">No execution occurred.</div>}
            
            {processing?.lastError && (
              <div className="mt-3 bg-red-50 border border-red-200 rounded-sm p-3 font-mono text-[10px] text-red-700 space-y-1">
                <div className="font-bold uppercase">Validation Failure</div>
                <div>{processing.lastError}</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
INNER_EOF
