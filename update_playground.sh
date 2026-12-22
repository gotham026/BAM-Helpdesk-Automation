cat << 'INNER_EOF' > src/components/PlaygroundView.tsx
import React, { useState } from 'react';
import { Play } from 'lucide-react';

interface PlaygroundViewProps {
  onAnalyzeTicket: (ticketText: string, tripId: string, partCode: string) => Promise<any>;
}

export const PlaygroundView: React.FC<PlaygroundViewProps> = ({ onAnalyzeTicket }) => {
  const [ticketText, setTicketText] = useState('Please replace the damaged brake pad ABC on trip 14588 immediately.');
  const [tripId, setTripId] = useState('14588');
  const [partCode, setPartCode] = useState('ABC');
  
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const handleRun = async () => {
    setLoading(true);
    try {
      const res = await onAnalyzeTicket(ticketText, tripId, partCode);
      setResult(res);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  return (
    <div className="h-full flex flex-col bg-[#e5e5e5] border border-zinc-200">
      <div className="flex-1 overflow-hidden flex divide-x divide-zinc-300 w-full">
        
        {/* LEFT: INPUT */}
        <div className="w-[360px] flex flex-col bg-[#fcfcfc] shrink-0">
          <div className="px-4 py-3 border-b border-zinc-200 bg-white">
             <div className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">Developer Workbench</div>
          </div>
          <div className="p-6 flex-1 overflow-y-auto space-y-6 text-[11px] font-mono">
             <div>
                <label className="block text-[9px] font-bold text-zinc-500 uppercase tracking-widest mb-2">Simulation Input (Ticket)</label>
                <textarea 
                   className="w-full bg-white border border-zinc-300 rounded-sm p-3 focus:outline-none focus:border-zinc-500 text-zinc-800 resize-none h-32 shadow-sm"
                  value={ticketText}
                  onChange={e => setTicketText(e.target.value)}
                />
             </div>
             <div>
                <label className="block text-[9px] font-bold text-zinc-500 uppercase tracking-widest mb-2">Mock Context: Trip ID</label>
                <input 
                   type="text"
                  className="w-full bg-white border border-zinc-300 rounded-sm p-2 focus:outline-none focus:border-zinc-500 text-zinc-800 shadow-sm"
                  value={tripId}
                  onChange={e => setTripId(e.target.value)}
                />
             </div>
             <div>
                <label className="block text-[9px] font-bold text-zinc-500 uppercase tracking-widest mb-2">Mock Context: Part Code</label>
                <input 
                   type="text"
                  className="w-full bg-white border border-zinc-300 rounded-sm p-2 focus:outline-none focus:border-zinc-500 text-zinc-800 shadow-sm"
                  value={partCode}
                  onChange={e => setPartCode(e.target.value)}
                />
             </div>
             
             <div className="pt-6 border-t border-zinc-200 mt-auto">
               <button 
                  onClick={handleRun}
                  disabled={loading}
                  className="w-full py-3 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50 text-white font-bold rounded-sm text-[10px] tracking-widest flex items-center justify-center gap-2 transition-colors font-sans shadow-sm"
               >
                  {loading ? 'SIMULATING...' : <><Play className="w-3.5 h-3.5"/> RUN INFERENCE</>}
               </button>
             </div>
          </div>
        </div>

        {/* RIGHT: RESULTS */}
        <div className="flex-1 bg-[#f4f4f5] flex overflow-hidden">
          {result ? (
            <div className="grid grid-cols-2 w-full divide-x divide-zinc-300">
              
              {/* AI OUTPUT */}
              <div className="p-8 overflow-y-auto space-y-8 flex flex-col">
                 <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest border-b border-zinc-200 pb-2">AI Inference Model</div>
                 
                 <div className="bg-zinc-900 text-zinc-300 rounded-sm p-5 text-[11px] font-mono space-y-4 shadow-md">
                    <div className="flex justify-between border-b border-zinc-800 pb-2">
                      <span className="text-zinc-500">INTENT</span> 
                      <span className="font-bold text-purple-400">{result.decision.intent}</span>
                    </div>
                    <div className="flex justify-between border-b border-zinc-800 pb-2">
                      <span className="text-zinc-500">CONFIDENCE</span> 
                      <span className="font-bold text-amber-400">{(result.decision.confidence*100).toFixed(1)}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-500">ACTION</span> 
                      <span className="font-bold text-blue-400">{result.decision.requestedAction}</span>
                    </div>
                 </div>

                 <div>
                   <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-3">Extracted Entities Payload</div>
                   <pre className="bg-white border border-zinc-200 rounded-sm p-4 font-mono text-[11px] text-zinc-800 shadow-sm overflow-x-auto">
                     {JSON.stringify(result.decision.entities, null, 2)}
                   </pre>
                 </div>
              </div>

              {/* POLICY OUTPUT */}
              <div className="p-8 overflow-y-auto space-y-8 flex flex-col">
                 <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest border-b border-zinc-200 pb-2">Policy Evaluation Engine</div>
                 
                 {result.matchedRule ? (
                   <div className="bg-white border border-zinc-200 rounded-sm p-5 font-mono text-[11px] space-y-4 text-zinc-800 shadow-sm">
                     <div className="font-bold border-b border-zinc-100 pb-3 mb-3 text-blue-600 flex items-center gap-2">
                       <div className="w-2 h-2 rounded-full bg-blue-500"/> MATCHED: {result.matchedRule.name}
                     </div>
                     <div className="flex justify-between">
                       <span className="text-zinc-500">Auto Approve</span> 
                       <span className={result.matchedRule.autoApprove ? 'text-emerald-600 font-bold' : 'text-zinc-400'}>{result.matchedRule.autoApprove ? 'TRUE' : 'FALSE'}</span>
                     </div>
                     <div className="flex justify-between">
                       <span className="text-zinc-500">Auto Execute</span> 
                       <span className={result.matchedRule.autoExecute ? 'text-emerald-600 font-bold' : 'text-zinc-400'}>{result.matchedRule.autoExecute ? 'TRUE' : 'FALSE'}</span>
                     </div>
                   </div>
                 ) : (
                   <div className="bg-zinc-100 border border-zinc-300 rounded-sm p-5 font-mono text-[11px] text-zinc-500 font-bold flex items-center gap-2">
                     <div className="w-2 h-2 rounded-full bg-zinc-400"/> NO POLICY MATCHED
                   </div>
                 )}

                 {result.validationErrors && result.validationErrors.length > 0 && (
                   <div>
                     <div className="text-[10px] font-bold text-red-600 uppercase tracking-widest mb-3 border-b border-red-200 pb-1 flex items-center gap-2">
                       Validation Exception
                     </div>
                     <div className="bg-red-50 border border-red-200 p-4 rounded-sm shadow-sm">
                       <ul className="list-disc pl-4 text-[11px] font-mono text-red-800 space-y-2">
                         {result.validationErrors.map((err: string, i: number) => <li key={i}>{err}</li>)}
                       </ul>
                     </div>
                   </div>
                 )}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-[11px] text-zinc-400 font-mono gap-4">
              <div className="w-12 h-12 border border-zinc-300 rounded-sm flex items-center justify-center bg-zinc-100 text-zinc-300">
                 <Play className="w-6 h-6"/>
              </div>
              <div>ENTER PARAMETERS AND RUN INFERENCE TO SIMULATE TRACE</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
INNER_EOF
sh update_playground.sh
