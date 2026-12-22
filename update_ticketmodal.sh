cat << 'INNER_EOF' > src/components/TicketDetailModal.tsx
import React from 'react';
import { BamTicket, TicketProcessing, AiDecisionRecord, ProcessingStatus, AuditLogRecord } from '../types';
import { X, ArrowRight, ArrowDown } from 'lucide-react';

interface TicketDetailModalProps {
  details: {
    ticket: BamTicket;
    processing: TicketProcessing | null;
    decision: AiDecisionRecord | null;
    logs: AuditLogRecord[];
  };
  onClose: () => void;
}

export const TicketDetailModal: React.FC<TicketDetailModalProps> = ({ details, onClose }) => {
  const { ticket, processing, decision, logs } = details;

  return (
    <div className="h-full w-full flex flex-col bg-[#e5e5e5]">
      {/* HEADER */}
      <div className="h-12 bg-white border-b border-zinc-300 flex items-center justify-between px-6 shrink-0">
        <div className="flex items-center gap-4 text-[11px] font-mono tracking-widest">
           <span className="text-zinc-400 font-bold">WORKSTATION</span>
           <span className="text-zinc-800 font-bold">HD-{ticket.id}</span>
        </div>
        <button onClick={onClose} className="p-1 hover:bg-zinc-100 rounded text-zinc-500 transition-colors">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* WORKSPACE */}
      <div className="flex-1 overflow-hidden flex divide-x divide-zinc-300 max-w-[1800px] w-full mx-auto">
        
        {/* LEFT: REQUEST & CONTEXT */}
        <div className="w-[400px] flex flex-col bg-[#fcfcfc] shrink-0 p-6 overflow-y-auto">
          <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-4">Request</div>
          <div className="bg-white border border-zinc-200 p-4 rounded-sm text-[12px] text-zinc-800 leading-relaxed font-mono shadow-sm">
            <div className="font-bold mb-2 pb-2 border-b border-zinc-100">{ticket.title}</div>
            {ticket.description}
          </div>

          <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-8 mb-4">Entity Context</div>
          <div className="space-y-3">
             <div className="bg-white border border-zinc-200 p-4 rounded-sm shadow-sm flex justify-between items-center font-mono">
                <div>
                  <div className="text-[10px] text-zinc-500">TRIP</div>
                  <div className="font-bold text-zinc-900">{decision?.entities?.tripId || ticket.tripId || 'UNKNOWN'}</div>
                </div>
                <div className="px-2 py-0.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold rounded-sm">ACTIVE</div>
             </div>
             <div className="bg-white border border-zinc-200 p-4 rounded-sm shadow-sm flex justify-between items-center font-mono">
                <div>
                  <div className="text-[10px] text-zinc-500">PART</div>
                  <div className="font-bold text-zinc-900">{decision?.entities?.partCode || 'UNKNOWN'}</div>
                </div>
                <div className="px-2 py-0.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold rounded-sm">AVAILABLE</div>
             </div>
          </div>
        </div>

        {/* CENTER: EXECUTION TRACE */}
        <div className="flex-1 flex flex-col bg-[#f4f4f5] overflow-y-auto p-8 items-center">
          <div className="w-full max-w-lg">
            <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-8 text-center">Execution Trace</div>
            
            <div className="space-y-2 relative">
               <div className="absolute left-[50%] top-0 bottom-0 w-px bg-zinc-300 transform -translate-x-1/2 z-0" />
               
               {/* 01 RECEIVED */}
               <div className="relative z-10 flex flex-col items-center group">
                 <div className="bg-white border border-zinc-300 px-4 py-2 rounded-sm shadow-sm font-mono text-[11px] text-zinc-800 flex items-center justify-between w-64 group-hover:border-blue-400 transition-colors">
                   <span className="font-bold">01 RECEIVED</span>
                   <span className="text-zinc-400">12ms</span>
                 </div>
                 <ArrowDown className="w-3 h-3 text-zinc-400 my-2" />
               </div>

               {/* 02 CONTEXT BUILT */}
               <div className="relative z-10 flex flex-col items-center group">
                 <div className="bg-white border border-zinc-300 px-4 py-2 rounded-sm shadow-sm font-mono text-[11px] text-zinc-800 flex items-center justify-between w-64 group-hover:border-blue-400 transition-colors">
                   <span className="font-bold">02 CONTEXT BUILT</span>
                   <span className="text-zinc-400">41ms</span>
                 </div>
                 <ArrowDown className="w-3 h-3 text-zinc-400 my-2" />
               </div>

               {/* 03 AI ANALYSIS */}
               <div className="relative z-10 flex flex-col items-center group">
                 <div className="bg-zinc-900 border border-zinc-800 px-4 py-3 rounded-sm shadow-md font-mono text-[11px] w-72 flex flex-col items-center group-hover:border-purple-500 transition-colors">
                   <div className="flex justify-between w-full text-zinc-300 mb-2">
                     <span className="font-bold text-purple-400">03 AI ANALYSIS</span>
                     <span>624ms</span>
                   </div>
                   {decision ? (
                     <div className="flex justify-between w-full">
                       <span className="text-white">{decision.intent}</span>
                       <span className="text-emerald-400">{(decision.confidence * 100).toFixed(1)}%</span>
                     </div>
                   ) : (
                     <span className="text-zinc-500 italic">PENDING</span>
                   )}
                 </div>
                 <ArrowDown className="w-3 h-3 text-zinc-400 my-2" />
               </div>

               {/* 04 POLICY CHECK */}
               <div className="relative z-10 flex flex-col items-center group">
                 <div className="bg-white border border-zinc-300 px-4 py-3 rounded-sm shadow-sm font-mono text-[11px] w-64 flex flex-col items-center group-hover:border-blue-400 transition-colors">
                   <div className="font-bold text-zinc-800 w-full mb-1">04 POLICY CHECK</div>
                   <div className="text-blue-600 w-full">{processing?.matchedRuleId ? `RULE-${processing.matchedRuleId}` : 'DEFAULT'}</div>
                 </div>
                 <ArrowDown className="w-3 h-3 text-zinc-400 my-2" />
               </div>

               {/* 05 VALIDATION */}
               <div className="relative z-10 flex flex-col items-center group">
                 <div className="bg-white border border-zinc-300 px-4 py-2 rounded-sm shadow-sm font-mono text-[11px] text-zinc-800 flex items-center justify-between w-64 group-hover:border-blue-400 transition-colors">
                   <span className="font-bold">05 VALIDATION</span>
                   <span className="text-emerald-600 font-bold">6 / 6 PASS</span>
                 </div>
                 <ArrowDown className="w-3 h-3 text-zinc-400 my-2" />
               </div>

               {/* 06 AUTO APPROVED / HUMAN REVIEW */}
               <div className="relative z-10 flex flex-col items-center group">
                 <div className={`border px-4 py-2 rounded-sm shadow-sm font-mono text-[11px] font-bold flex items-center justify-center w-64 ${
                   processing?.status === ProcessingStatus.HUMAN_REVIEW ? 'bg-amber-50 border-amber-300 text-amber-700' :
                   processing?.status === ProcessingStatus.COMPLETED || processing?.status === ProcessingStatus.AUTO_APPROVED ? 'bg-emerald-50 border-emerald-300 text-emerald-700' :
                   'bg-zinc-100 border-zinc-300 text-zinc-500'
                 }`}>
                   {processing?.status === ProcessingStatus.HUMAN_REVIEW ? '06 HUMAN REVIEW' : 
                    processing?.status === ProcessingStatus.COMPLETED || processing?.status === ProcessingStatus.AUTO_APPROVED ? '06 AUTO APPROVED' :
                    '06 PENDING APPROVAL'}
                 </div>
                 <ArrowDown className="w-3 h-3 text-zinc-400 my-2" />
               </div>

               {/* 07 ACTION */}
               <div className="relative z-10 flex flex-col items-center group">
                 <div className="bg-white border border-zinc-300 px-4 py-2 rounded-sm shadow-sm font-mono text-[11px] text-zinc-800 flex items-center justify-between w-64 group-hover:border-blue-400 transition-colors">
                   <span className="font-bold">07 {decision?.requestedAction || 'ACTION'}</span>
                   <span className="text-zinc-400">312ms</span>
                 </div>
                 <ArrowDown className="w-3 h-3 text-zinc-400 my-2" />
               </div>

               {/* 08 VERIFIED */}
               <div className="relative z-10 flex flex-col items-center group">
                 <div className="bg-white border border-zinc-300 px-4 py-2 rounded-sm shadow-sm font-mono text-[11px] text-zinc-800 flex items-center justify-between w-64 group-hover:border-blue-400 transition-colors">
                   <span className="font-bold">08 VERIFIED</span>
                 </div>
                 <ArrowDown className="w-3 h-3 text-zinc-400 my-2" />
               </div>

               {/* 09 COMPLETE */}
               <div className="relative z-10 flex flex-col items-center group">
                 <div className={`border px-4 py-2 rounded-sm shadow-sm font-mono text-[11px] font-bold flex items-center justify-center w-64 ${
                   processing?.status === ProcessingStatus.COMPLETED ? 'bg-emerald-600 border-emerald-700 text-white' :
                   processing?.status === ProcessingStatus.FAILED ? 'bg-red-600 border-red-700 text-white' :
                   'bg-zinc-200 border-zinc-300 text-zinc-500'
                 }`}>
                   09 {processing?.status === ProcessingStatus.COMPLETED ? 'COMPLETE' : processing?.status === ProcessingStatus.FAILED ? 'FAILED' : 'PENDING'}
                 </div>
               </div>
            </div>
          </div>
        </div>

        {/* RIGHT: DECISION & METRICS */}
        <div className="w-[360px] bg-[#fcfcfc] shrink-0 p-6 overflow-y-auto">
          <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-4">Decision Trace</div>
          <div className="space-y-1 text-[11px] font-mono">
            <div className="flex justify-between items-center py-2 border-b border-zinc-200">
              <span className="text-zinc-500">Intent</span>
              <span className="font-bold text-zinc-900">{decision?.intent || '-'}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-zinc-200">
              <span className="text-zinc-500">Confidence</span>
              <span className="font-bold text-emerald-600">{decision ? `${(decision.confidence*100).toFixed(1)}%` : '-'}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-zinc-200">
              <span className="text-zinc-500">Threshold</span>
              <span className="font-bold text-zinc-400">92.0%</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-zinc-200">
              <span className="text-zinc-500">Action</span>
              <span className="font-bold text-blue-600">{decision?.requestedAction || '-'}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-zinc-200">
              <span className="text-zinc-500">Policy</span>
              <span className="font-bold text-zinc-900">{processing?.matchedRuleId ? `RULE-${processing.matchedRuleId}` : '-'}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-zinc-200">
              <span className="text-zinc-500">Mode</span>
              <span className="font-bold text-amber-500">DRY RUN</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-zinc-200">
              <span className="text-zinc-500">Correlation</span>
              <span className="font-bold text-zinc-400">9FD2-A71C</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
INNER_EOF
sh update_ticketmodal.sh
