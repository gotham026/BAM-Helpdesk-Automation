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
    <div className="flex h-[calc(100vh-6rem)] gap-4 max-w-[1600px] mx-auto">
      {/* LEFT: INPUT */}
      <div className="w-96 bg-white border border-zinc-200 flex flex-col shrink-0 shadow-sm rounded-sm">
        <div className="px-4 py-3 border-b border-zinc-200 bg-zinc-50 flex items-center justify-between">
           <div className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest font-sans">Developer Workbench</div>
        </div>
        <div className="p-5 flex-1 overflow-y-auto space-y-5 text-[11px] font-mono">
           <div>
              <label className="block text-[9px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5">Simulation Input (Ticket)</label>
              <textarea 
                className="w-full bg-white border border-zinc-300 rounded-sm p-3 focus:outline-none focus:border-blue-500 text-zinc-800 resize-none h-32"
                value={ticketText}
                onChange={e => setTicketText(e.target.value)}
              />
           </div>
           <div>
              <label className="block text-[9px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5">Mock Context: Trip ID</label>
              <input 
                type="text"
                className="w-full bg-white border border-zinc-300 rounded-sm p-2 focus:outline-none focus:border-blue-500 text-zinc-800"
                value={tripId}
                onChange={e => setTripId(e.target.value)}
              />
           </div>
           <div>
              <label className="block text-[9px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5">Mock Context: Part Code</label>
              <input 
                type="text"
                className="w-full bg-white border border-zinc-300 rounded-sm p-2 focus:outline-none focus:border-blue-500 text-zinc-800"
                value={partCode}
                onChange={e => setPartCode(e.target.value)}
              />
           </div>

           <div className="pt-4 border-t border-zinc-100">
             <button 
                onClick={handleRun}
                disabled={loading}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold rounded-sm text-[10px] tracking-widest flex items-center justify-center gap-2 transition-colors font-sans"
             >
                {loading ? 'SIMULATING...' : <><Play className="w-3.5 h-3.5"/> RUN INFERENCE</>}
             </button>
           </div>
        </div>
      </div>

      {/* CENTER & RIGHT: RESULTS */}
      <div className="flex-1 bg-white border border-zinc-200 rounded-sm shadow-sm flex overflow-hidden">
        {result ? (
          <div className="grid grid-cols-2 w-full divide-x divide-zinc-200">
            {/* AI OUTPUT */}
            <div className="p-6 overflow-y-auto space-y-6">
               <div className="text-[10px] font-bold text-purple-600 uppercase tracking-widest mb-4 border-b border-zinc-100 pb-2">AI Inference Output</div>
               
               <div className="bg-zinc-950 text-zinc-300 rounded-sm p-4 text-[10px] font-mono space-y-3">
                  <div className="flex justify-between"><span>INTENT</span> <span className="font-bold text-purple-400">{result.decision.intent}</span></div>
                  <div className="flex justify-between"><span>CONFIDENCE</span> <span className="font-bold text-emerald-400">{(result.decision.confidence*100).toFixed(1)}%</span></div>
                  <div className="flex justify-between"><span>ACTION</span> <span className="font-bold text-blue-400">{result.decision.requestedAction}</span></div>
               </div>

               <div>
                 <div className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest mb-2 border-b border-zinc-100 pb-1">Extracted Entities</div>
                 <pre className="bg-zinc-50 border border-zinc-200 rounded-sm p-3 font-mono text-[10px] text-zinc-700">
                   {JSON.stringify(result.decision.entities, null, 2)}
                 </pre>
               </div>
            </div>

            {/* POLICY OUTPUT */}
            <div className="p-6 overflow-y-auto space-y-6">
               <div className="text-[10px] font-bold text-amber-600 uppercase tracking-widest mb-4 border-b border-zinc-100 pb-2">Policy Evaluation</div>
               
               {result.matchedRule ? (
                 <div className="bg-amber-50 border border-amber-200 rounded-sm p-4 font-mono text-[10px] space-y-2 text-amber-800">
                   <div className="font-bold border-b border-amber-200/50 pb-2 mb-2">MATCHED: {result.matchedRule.name}</div>
                   <div className="flex justify-between"><span>Auto Approve</span> <span>{result.matchedRule.autoApprove ? 'YES' : 'NO'}</span></div>
                   <div className="flex justify-between"><span>Auto Execute</span> <span>{result.matchedRule.autoExecute ? 'YES' : 'NO'}</span></div>
                 </div>
               ) : (
                 <div className="bg-red-50 border border-red-200 rounded-sm p-4 font-mono text-[10px] text-red-700">
                   NO RULE MATCHED
                 </div>
               )}

               {result.validationErrors && result.validationErrors.length > 0 && (
                 <div>
                   <div className="text-[9px] font-bold text-red-600 uppercase tracking-widest mb-2 border-b border-red-100 pb-1">Validation Errors</div>
                   <ul className="list-disc pl-4 text-[10px] font-mono text-red-700 space-y-1">
                     {result.validationErrors.map((err: string, i: number) => <li key={i}>{err}</li>)}
                   </ul>
                 </div>
               )}
            </div>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center text-[11px] text-zinc-400 italic font-mono">
            Enter test parameters and run inference to see simulated results.
          </div>
        )}
      </div>
    </div>
  );
};
INNER_EOF

cat << 'INNER_EOF' > src/components/FailedJobsView.tsx
import React from 'react';
import { TicketProcessing } from '../types';
import { AlertOctagon } from 'lucide-react';

interface FailedJobsViewProps {
  failedJobs: TicketProcessing[];
}

export const FailedJobsView: React.FC<FailedJobsViewProps> = ({ failedJobs }) => {
  return (
    <div className="max-w-[1600px] mx-auto h-[calc(100vh-6rem)] flex flex-col bg-white border border-zinc-200 rounded-sm shadow-sm overflow-hidden">
      <div className="px-4 py-3 border-b border-zinc-200 bg-red-50 flex items-center justify-between shrink-0">
         <div className="text-[10px] font-bold text-red-700 uppercase tracking-widest font-sans flex items-center gap-2">
           <AlertOctagon className="w-3.5 h-3.5"/> FAILED OPERATIONS
         </div>
         <div className="text-[10px] font-mono text-red-600 font-bold tracking-widest">{failedJobs.length} JOBS</div>
      </div>

      <div className="flex-1 overflow-auto bg-white">
        <table className="w-full text-left text-[11px] border-collapse font-mono">
          <thead className="sticky top-0 bg-white shadow-[0_1px_0_rgba(0,0,0,0.1)] z-10">
            <tr className="text-[9px] text-zinc-500 font-bold uppercase tracking-widest bg-zinc-50/80">
              <th className="py-2.5 px-4">Ticket ID</th>
              <th className="py-2.5 px-4">Intent</th>
              <th className="py-2.5 px-4">Trace ID</th>
              <th className="py-2.5 px-4">Failure Reason</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {failedJobs.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-8 text-center text-zinc-400 italic">No failed jobs detected.</td>
              </tr>
            ) : (
              failedJobs.map((job) => (
                <tr key={job.id} className="hover:bg-red-50/30 transition-colors">
                  <td className="py-3 px-4 font-bold text-zinc-900">HD-{job.ticketId}</td>
                  <td className="py-3 px-4 text-zinc-700">{job.intent || '-'}</td>
                  <td className="py-3 px-4 text-zinc-400">{job.correlationId ? job.correlationId.split('-')[0] : '-'}</td>
                  <td className="py-3 px-4 text-red-600 font-bold">{job.lastError || 'UNKNOWN_ERROR'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
INNER_EOF

cat << 'INNER_EOF' > src/components/SettingsView.tsx
import React from 'react';
import { SystemMode } from '../types';
import { Server, Database, Cpu, Activity, LayoutDashboard, Globe } from 'lucide-react';

interface SettingsViewProps {
  systemMode: SystemMode;
  onModeChange: (newMode: SystemMode) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ systemMode, onModeChange }) => {
  return (
    <div className="max-w-[1200px] mx-auto space-y-6">
      
      <div className="bg-white border border-zinc-200 rounded-sm shadow-sm p-8">
        <div className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest font-sans mb-8">System Architecture Health</div>
        
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 max-w-4xl mx-auto">
           {/* UI */}
           <div className="flex flex-col items-center">
             <div className="w-16 h-16 rounded bg-zinc-50 border border-zinc-200 flex items-center justify-center text-zinc-600 shadow-sm mb-3">
                <LayoutDashboard className="w-6 h-6"/>
             </div>
             <div className="text-[11px] font-bold text-zinc-900">React Client</div>
             <div className="text-[9px] font-mono text-emerald-600 mt-1">ONLINE</div>
           </div>

           <div className="flex-1 h-px bg-zinc-200 relative"><div className="absolute right-0 -top-1 w-2 h-2 border-t-2 border-r-2 border-zinc-300 transform rotate-45"/></div>

           {/* API */}
           <div className="flex flex-col items-center">
             <div className="w-16 h-16 rounded bg-zinc-50 border border-zinc-200 flex items-center justify-center text-blue-600 shadow-sm mb-3 relative">
                <Server className="w-6 h-6"/>
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full border-2 border-white"/>
             </div>
             <div className="text-[11px] font-bold text-zinc-900">Orchestrator</div>
             <div className="text-[9px] font-mono text-emerald-600 mt-1">v1.2.0</div>
           </div>

           <div className="flex-1 h-px bg-zinc-200 relative"><div className="absolute right-0 -top-1 w-2 h-2 border-t-2 border-r-2 border-zinc-300 transform rotate-45"/></div>

           {/* AI */}
           <div className="flex flex-col items-center">
             <div className="w-16 h-16 rounded bg-purple-50 border border-purple-200 flex items-center justify-center text-purple-600 shadow-sm mb-3">
                <Cpu className="w-6 h-6"/>
             </div>
             <div className="text-[11px] font-bold text-zinc-900">Gemini Engine</div>
             <div className="text-[9px] font-mono text-emerald-600 mt-1">112ms</div>
           </div>

           <div className="flex-1 h-px bg-zinc-200 relative"><div className="absolute right-0 -top-1 w-2 h-2 border-t-2 border-r-2 border-zinc-300 transform rotate-45"/></div>

           {/* BAM API */}
           <div className="flex flex-col items-center">
             <div className="w-16 h-16 rounded bg-zinc-900 border border-zinc-800 flex items-center justify-center text-white shadow-sm mb-3">
                <Globe className="w-6 h-6"/>
             </div>
             <div className="text-[11px] font-bold text-zinc-900">BAM 3 API</div>
             <div className="text-[9px] font-mono text-amber-600 mt-1">MOCKED</div>
           </div>
        </div>
      </div>

      <div className="bg-white border border-zinc-200 rounded-sm shadow-sm p-8">
        <div className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest font-sans mb-6">Environment Control</div>
        
        <div className="flex items-center justify-between p-4 bg-zinc-50 border border-zinc-200 rounded-sm">
           <div>
              <div className="font-bold text-zinc-900 text-[13px] mb-1">Global Automation State</div>
              <div className="text-[11px] text-zinc-500">Controls whether actions are actually transmitted to the BAM API.</div>
           </div>
           
           <select 
             value={systemMode} 
             onChange={(e) => onModeChange(e.target.value as SystemMode)}
             className={`px-4 py-2 border rounded shadow-sm font-bold text-[11px] outline-none cursor-pointer appearance-none ${
               systemMode === SystemMode.LIVE ? 'bg-red-50 text-red-700 border-red-200' :
               systemMode === SystemMode.DRY_RUN ? 'bg-amber-50 text-amber-700 border-amber-200' :
               'bg-zinc-100 text-zinc-700 border-zinc-300'
             }`}
           >
             <option value={SystemMode.OFF}>OFF - MANUAL ONLY</option>
             <option value={SystemMode.DRY_RUN}>DRY RUN - SIMULATED EXECUTION</option>
             <option value={SystemMode.LIVE}>LIVE - PRODUCTION WRITES</option>
           </select>
        </div>
      </div>
    </div>
  );
};
INNER_EOF
