cat << 'INNER_EOF' > src/components/HumanReviewView.tsx
import React, { useState } from 'react';
import { HumanReviewRecord, TicketIntent } from '../types';
import { AlertTriangle, Check, X, Edit3 } from 'lucide-react';

interface HumanReviewViewProps {
  reviews: HumanReviewRecord[];
  onSubmitAction: (reviewId: number, action: 'APPROVED' | 'REJECTED' | 'CORRECTED', correctedIntent?: TicketIntent, notes?: string) => void;
}

export const HumanReviewView: React.FC<HumanReviewViewProps> = ({ reviews, onSubmitAction }) => {
  const pendingReviews = reviews.filter((r) => r.status === 'PENDING');
  const [selectedReview, setSelectedReview] = useState<HumanReviewRecord | null>(pendingReviews[0] || null);
  const [correctedIntent, setCorrectedIntent] = useState<TicketIntent>(TicketIntent.PART_INSTALLATION);
  const [reviewNotes, setReviewNotes] = useState('');

  return (
    <div className="h-full flex flex-col bg-[#e5e5e5] border border-zinc-200">
      <div className="flex-1 overflow-hidden flex divide-x divide-zinc-300 w-full">
        
        {/* LEFT: QUEUE */}
        <div className="w-[300px] flex flex-col bg-[#fcfcfc] shrink-0">
          <div className="px-4 py-3 border-b border-zinc-200 bg-white flex items-center justify-between">
             <div className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">Review Queue</div>
             <div className="text-[10px] font-mono font-bold text-amber-600">{pendingReviews.length} PENDING</div>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-zinc-200">
            {pendingReviews.length === 0 ? (
              <div className="p-8 text-center text-[11px] font-mono text-zinc-400">Queue is empty.</div>
            ) : (
              pendingReviews.map(r => (
                <div 
                  key={r.id} 
                  onClick={() => { setSelectedReview(r); setCorrectedIntent(r.aiIntent || TicketIntent.PART_INSTALLATION); }}
                  className={`p-4 cursor-pointer transition-colors border-l-[3px] ${
                    selectedReview?.id === r.id ? 'bg-amber-50/50 border-amber-500' : 'hover:bg-zinc-50 border-transparent'
                  }`}
                >
                  <div className="flex justify-between items-center mb-1.5 text-[10px] font-mono">
                    <span className="font-bold text-zinc-900">HD-R{r.id}</span>
                    <span className="text-zinc-400">{new Date(r.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                  </div>
                  <div className="text-[11px] text-zinc-800 truncate mb-1">{r.originalTicketTitle}</div>
                  <div className="text-[9px] text-amber-600 font-mono flex items-center gap-1.5 truncate">
                    <AlertTriangle className="w-3 h-3"/> {r.reason}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* CENTER: CONTEXT */}
        <div className="flex-1 bg-[#f4f4f5] overflow-y-auto p-6 flex flex-col items-center">
          {selectedReview ? (
            <div className="w-full max-w-2xl space-y-6">
              <div>
                 <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-2">Request Source</div>
                 <div className="bg-white border border-zinc-200 p-5 rounded-sm shadow-sm text-[12px] text-zinc-800 leading-relaxed font-mono">
                   <div className="font-bold border-b border-zinc-100 pb-2 mb-2">{selectedReview.originalTicketTitle}</div>
                   {selectedReview.originalTicketDescription}
                 </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                 <div>
                    <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-2">Extracted Entities</div>
                    <div className="bg-white border border-zinc-200 rounded-sm p-4 text-[11px] font-mono shadow-sm space-y-3">
                       {Object.entries(selectedReview.extractedEntities).map(([k,v]) => (
                          <div key={k} className="flex justify-between border-b border-zinc-100 pb-1">
                            <span className="text-zinc-500">{k}</span>
                            <span className="font-bold text-zinc-900">{v as string}</span>
                          </div>
                       ))}
                       {Object.keys(selectedReview.extractedEntities).length === 0 && (
                         <div className="text-zinc-400 italic">No entities extracted.</div>
                       )}
                    </div>
                 </div>
                 
                 <div>
                    <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-2">System Block Reason</div>
                    <div className="bg-red-50 border border-red-200 rounded-sm p-4 shadow-sm h-[calc(100%-24px)] flex flex-col justify-center">
                       <div className="text-[10px] font-bold text-red-700 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                         <AlertTriangle className="w-3.5 h-3.5"/> EXCEPTION
                       </div>
                       <div className="text-[11px] font-mono text-red-800">{selectedReview.reason}</div>
                    </div>
                 </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-[11px] font-mono text-zinc-400">
              SELECT A TICKET TO REVIEW
            </div>
          )}
        </div>

        {/* RIGHT: CONTROLS */}
        <div className="w-[320px] bg-[#fcfcfc] shrink-0 flex flex-col">
          <div className="px-4 py-3 border-b border-zinc-200 bg-white">
             <div className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">Decision Matrix</div>
          </div>
          
          {selectedReview ? (
            <div className="p-6 space-y-6 flex-1 flex flex-col">
              <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-sm shadow-sm font-mono text-[11px]">
                 <div className="text-[9px] font-bold text-zinc-500 mb-3 border-b border-zinc-800 pb-1">AI INFERENCE</div>
                 <div className="space-y-2">
                   <div className="flex justify-between">
                     <span className="text-zinc-400">INTENT</span>
                     <span className="font-bold text-purple-400">{selectedReview.aiIntent}</span>
                   </div>
                   <div className="flex justify-between">
                     <span className="text-zinc-400">CONFIDENCE</span>
                     <span className="font-bold text-amber-400">{(selectedReview.aiConfidence*100).toFixed(1)}%</span>
                   </div>
                   <div className="flex justify-between">
                     <span className="text-zinc-400">POLICY MINIMUM</span>
                     <span className="font-bold text-zinc-300">92.0%</span>
                   </div>
                 </div>
              </div>

              <div className="space-y-4 flex-1">
                <div>
                  <label className="block font-bold text-zinc-500 mb-1.5 text-[9px] uppercase tracking-widest">Correct Intent</label>
                  <select 
                     value={correctedIntent} 
                     onChange={(e) => setCorrectedIntent(e.target.value as TicketIntent)}
                    className="w-full bg-white border border-zinc-300 rounded-sm p-2 font-mono text-[11px] text-zinc-900 outline-none focus:border-blue-500"
                  >
                    {Object.values(TicketIntent).map(i => <option key={i} value={i}>{i}</option>)}
                  </select>
                </div>
                
                <div>
                  <label className="block font-bold text-zinc-500 mb-1.5 text-[9px] uppercase tracking-widest">Audit Note</label>
                  <textarea 
                    rows={3}
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    placeholder="Operator reasoning..."
                    className="w-full bg-white border border-zinc-300 rounded-sm p-2 font-mono text-[11px] text-zinc-900 outline-none focus:border-blue-500 resize-none"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-zinc-200 space-y-2 mt-auto">
                <button 
                  onClick={() => onSubmitAction(selectedReview.id, 'APPROVED', undefined, reviewNotes)}
                  className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-sm text-[10px] tracking-widest flex items-center justify-center gap-2 transition-colors"
                >
                  <Check className="w-3.5 h-3.5"/> APPROVE AS IS
                </button>
                <button 
                  onClick={() => onSubmitAction(selectedReview.id, 'CORRECTED', correctedIntent, reviewNotes)}
                  className="w-full py-2 bg-white border border-zinc-300 hover:bg-zinc-100 text-zinc-800 font-bold rounded-sm text-[10px] tracking-widest flex items-center justify-center gap-2 transition-colors"
                >
                  <Edit3 className="w-3.5 h-3.5"/> APPLY CORRECTION
                </button>
                <button 
                  onClick={() => onSubmitAction(selectedReview.id, 'REJECTED', undefined, reviewNotes)}
                  className="w-full py-2 bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 font-bold rounded-sm text-[10px] tracking-widest flex items-center justify-center gap-2 transition-colors"
                >
                  <X className="w-3.5 h-3.5"/> REJECT
                </button>
              </div>
            </div>
          ) : (
             <div className="flex-1 flex items-center justify-center text-[11px] font-mono text-zinc-400">
               CONTROLS LOCKED
             </div>
          )}
        </div>
      </div>
    </div>
  );
};
INNER_EOF
sh update_review.sh
