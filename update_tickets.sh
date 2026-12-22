cat << 'INNER_EOF' > src/components/TicketsView.tsx
import React, { useState } from 'react';
import { BamTicket, TicketProcessing, AiDecisionRecord, ProcessingStatus, TicketIntent } from '../types';
import { Search, Play, Eye, AlertCircle, CheckCircle2, ChevronRight, X } from 'lucide-react';

interface TicketsViewProps {
  ticketsData: { ticket: BamTicket; processing: TicketProcessing | null; decision: AiDecisionRecord | null }[];
  onSelectTicket: (ticketId: number) => void;
  onProcessTicket: (ticketId: number) => void;
}

export const TicketsView: React.FC<TicketsViewProps> = ({ ticketsData, onSelectTicket, onProcessTicket }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isProcessing, setIsProcessing] = useState<number | null>(null);

  const filtered = ticketsData.filter(({ ticket, processing }) => 
    ticket.title.toLowerCase().includes(searchTerm.toLowerCase()) || ticket.id.toString().includes(searchTerm)
  );

  const handleProcess = async (id: number) => {
    setIsProcessing(id);
    await onProcessTicket(id);
    setIsProcessing(null);
  };

  return (
    <div className="h-full flex flex-col bg-white border border-zinc-200">
      {/* TABLE WORKSPACE */}
      <div className="flex-1 flex flex-col min-h-0">
        <div className="px-4 py-2 border-b border-zinc-200 bg-zinc-50 flex items-center justify-between shrink-0">
           <div className="flex items-center gap-4">
             <div className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest font-sans">Ticket Feed</div>
             <div className="relative">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1.5" />
                <input
                  type="text"
                  placeholder="Search HD-..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="pl-8 pr-3 py-1 text-[11px] border border-zinc-300 rounded-sm bg-white focus:outline-none focus:border-blue-500 w-64 font-mono"
                />
             </div>
           </div>
           <div className="text-[10px] font-mono text-zinc-500 font-bold uppercase tracking-widest">{filtered.length} TICKETS</div>
        </div>
        
        <div className="flex-1 overflow-auto bg-[#fcfcfc]">
          <table className="w-full text-left text-[11px] font-mono border-collapse whitespace-nowrap">
            <thead className="sticky top-0 bg-zinc-100 shadow-[0_1px_0_rgba(0,0,0,0.1)] z-10 text-[9px] text-zinc-500 uppercase tracking-widest">
              <tr>
                <th className="py-2 px-4 font-bold">Ticket</th>
                <th className="py-2 px-4 font-bold">Trip</th>
                <th className="py-2 px-4 font-bold">Part</th>
                <th className="py-2 px-4 font-bold">Intent</th>
                <th className="py-2 px-4 font-bold">Confidence</th>
                <th className="py-2 px-4 font-bold">Status</th>
                <th className="py-2 px-4 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {filtered.map(({ ticket, processing, decision }) => (
                <tr 
                  key={ticket.id} 
                  className="hover:bg-zinc-50 cursor-pointer transition-colors"
                >
                  <td className="py-2.5 px-4">
                    <div className="text-zinc-900 font-bold">HD-{ticket.id}</div>
                  </td>
                  <td className="py-2.5 px-4 text-zinc-600">{decision?.entities?.tripId || '-'}</td>
                  <td className="py-2.5 px-4 text-zinc-600">{decision?.entities?.partCode || '-'}</td>
                  <td className="py-2.5 px-4 text-zinc-800">{processing?.intent || '-'}</td>
                  <td className="py-2.5 px-4">
                    {decision ? (
                      <span className={`font-bold ${decision.confidence > 0.9 ? 'text-emerald-600' : decision.confidence > 0.7 ? 'text-amber-600' : 'text-red-600'}`}>
                        {(decision.confidence * 100).toFixed(1)}%
                      </span>
                    ) : '-'}
                  </td>
                  <td className="py-2.5 px-4">
                    {processing ? (
                      <span className={`font-bold px-1.5 py-0.5 border ${
                         processing.status === ProcessingStatus.COMPLETED || processing.status === ProcessingStatus.AUTO_APPROVED ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                         processing.status === ProcessingStatus.HUMAN_REVIEW ? 'bg-amber-50 text-amber-700 border-amber-200' :
                         'bg-zinc-100 text-zinc-700 border-zinc-200'
                      }`}>
                        {processing.status}
                      </span>
                    ) : '-'}
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleProcess(ticket.id); }}
                        disabled={isProcessing === ticket.id || processing?.status === ProcessingStatus.COMPLETED}
                        className="px-2 py-0.5 bg-white border border-zinc-300 hover:bg-zinc-100 text-zinc-700 font-bold disabled:opacity-50 transition-colors"
                      >
                        {isProcessing === ticket.id ? 'RUNNING' : 'RUN'}
                      </button>
                      <button 
                        onClick={(e) => { e.stopPropagation(); onSelectTicket(ticket.id); }}
                        className="px-2 py-0.5 bg-zinc-800 border border-zinc-900 hover:bg-zinc-700 text-white font-bold transition-colors"
                      >
                        TRACE
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
INNER_EOF
sh update_tickets.sh
