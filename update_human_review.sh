cat << 'INNER_EOF' > src/components/HumanReviewView.tsx
import React, { useState } from 'react';
import { HumanReviewRecord, TicketIntent } from '../types';
import { Check, X, AlertTriangle, Edit3 } from 'lucide-react';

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
    <div className="flex h-[calc(100vh-6rem)] gap-4 max-w-[1600px] mx-auto">
      {/* LEFT: QUEUE */}
      <div className="w-72 bg-white border border-zinc-200 flex flex-col shrink-0 shadow-sm rounded-sm">
        <div className="px-4 py-3 border-b border-zinc-200 bg-zinc-50 flex items-center justify-between">
           <div className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest font-sans">Review Queue</div>
           <div className="bg-amber-100 text-amber-700 font-bold px-1.5 py-0.5 rounded text-[10px]">{pendingReviews.length}</div>
        </div>
        <div className="flex-1 overflow-y-auto divide-y divide-zinc-100">
          {pendingReviews.length === 0 ? (
            <div className="p-8 text-center text-[11px] text-zinc-400 italic">No tickets await human review.</div>
          ) : (
            pendingReviews.map(r => (
              <div 
                key={r.id} 
                onClick={() => { setSelectedReview(r); setCorrectedIntent(r.aiIntent || TicketIntent.PART_INSTALLATION); }}
                className={`p-3 cursor-pointer transition-colors ${selectedReview?.id === r.id ? 'bg-amber-50/50 border-l-2 border-amber-500' : 'hover:bg-zinc-50 border-l-2 border-transparent'}`}
              >
                <div className="flex justify-between items-center mb-1 text-[10px] font-mono">
                  <span className="font-bold text-zinc-900">HD-R{r.id}</span>
                  <span className="text-zinc-400">{new Date(r.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                </div>
                <div className="text-[11px] font-medium text-zinc-700 truncate">{r.originalTicketTitle}</div>
                <div className="text-[9px] text-amber-600 font-mono mt-1 flex items-center gap-1.5 truncate">
                  <AlertTriangle className="w-3 h-3"/> {r.reason}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* CENTER: CONTEXT */}
      <div className="flex-1 bg-white border border-zinc-200 rounded-sm shadow-sm overflow-y-auto p-6 space-y-6">
        {selectedReview ? (
          <>
            <div>
               <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-3 border-b border-zinc-100 pb-1">Ticket Source</div>
               <h2 className="text-lg font-bold text-zinc-900 mb-2">{selectedReview.originalTicketTitle}</h2>
               <div className="bg-zinc-50 border border-zinc-200 rounded-sm p-4 text-[11px] text-zinc-700 leading-relaxed font-mono">
                 {selectedReview.originalTicketDescription}
               </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
               <div>
                  <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2 border-b border-zinc-100 pb-1">AI Inference</div>
                  <div className="bg-zinc-950 text-zinc-300 rounded-sm p-4 text-[10px] font-mono space-y-2">
                     <div className="flex justify-between"><span>INTENT</span> <span className="font-bold text-blue-400">{selectedReview.aiIntent}</span></div>
                     <div className="flex justify-between"><span>CONFIDENCE</span> <span className="font-bold text-emerald-400">{(selectedReview.aiConfidence*100).toFixed(1)}%</span></div>
                  </div>
               </div>
               <div>
                  <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2 border-b border-zinc-100 pb-1">Extracted Entities</div>
                  <div className="bg-zinc-50 border border-zinc-200 rounded-sm p-4 text-[10px] font-mono text-zinc-700 space-y-2">
                     {Object.entries(selectedReview.extractedEntities).map(([k,v]) => (
                        <div key={k} className="flex justify-between"><span className="text-zinc-500">{k}</span> <span className="font-bold text-zinc-900">{v as string}</span></div>
                     ))}
                  </div>
               </div>
            </div>

            <div className="bg-red-50 border border-red-200 rounded-sm p-4">
               <div className="text-[10px] font-bold text-red-700 uppercase tracking-widest mb-1 flex items-center gap-1.5"><AlertTriangle className="w-3.5 h-3.5"/> System Block Reason</div>
               <div className="text-[11px] font-mono text-red-800">{selectedReview.reason}</div>
            </div>
          </>
        ) : (
          <div className="h-full flex items-center justify-center text-[11px] text-zinc-400 italic">Select a ticket from the queue to begin review.</div>
        )}
      </div>

      {/* RIGHT: CONTROLS */}
      <div className="w-80 bg-zinc-50 border border-zinc-200 rounded-sm shadow-sm shrink-0 flex flex-col p-5">
        <div className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest mb-4 border-b border-zinc-200 pb-2">Decision Matrix</div>
        
        {selectedReview ? (
          <div className="space-y-6 flex-1 text-[11px]">
            <div>
              <label className="block font-bold text-zinc-700 mb-1.5 text-[10px] uppercase tracking-widest">Correction (If Needed)</label>
              <select 
                value={correctedIntent} 
                onChange={(e) => setCorrectedIntent(e.target.value as TicketIntent)}
                className="w-full bg-white border border-zinc-300 rounded-sm p-2 font-mono text-zinc-900 focus:outline-none focus:border-blue-500"
              >
                {Object.values(TicketIntent).map(i => <option key={i} value={i}>{i}</option>)}
              </select>
            </div>

            <div>
              <label className="block font-bold text-zinc-700 mb-1.5 text-[10px] uppercase tracking-widest">Audit Note</label>
              <textarea 
                rows={4}
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                placeholder="Required reasoning for action..."
                className="w-full bg-white border border-zinc-300 rounded-sm p-2 font-mono text-zinc-900 focus:outline-none focus:border-blue-500 resize-none"
              />
            </div>

            <div className="pt-4 mt-auto space-y-2">
              <button 
                onClick={() => onSubmitAction(selectedReview.id, 'APPROVED', undefined, reviewNotes)}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-sm text-[10px] tracking-widest flex items-center justify-center gap-2 transition-colors"
              >
                <Check className="w-3.5 h-3.5"/> OVERRIDE & APPROVE
              </button>
              <button 
                onClick={() => onSubmitAction(selectedReview.id, 'CORRECTED', correctedIntent, reviewNotes)}
                className="w-full py-2.5 bg-white border border-zinc-300 hover:bg-zinc-50 text-zinc-800 font-bold rounded-sm text-[10px] tracking-widest flex items-center justify-center gap-2 transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5"/> APPLY CORRECTION
              </button>
              <button 
                onClick={() => onSubmitAction(selectedReview.id, 'REJECTED', undefined, reviewNotes)}
                className="w-full py-2.5 bg-red-50 hover:bg-red-100 text-red-700 font-bold rounded-sm text-[10px] tracking-widest flex items-center justify-center gap-2 transition-colors"
              >
                <X className="w-3.5 h-3.5"/> REJECT TICKET
              </button>
            </div>
          </div>
        ) : (
          <div className="text-[11px] text-zinc-400 italic text-center mt-10">Controls locked.</div>
        )}
      </div>
    </div>
  );
};
INNER_EOF
