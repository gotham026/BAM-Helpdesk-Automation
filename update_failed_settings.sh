cat << 'INNER_EOF' > src/components/FailedJobsView.tsx
import React from 'react';
import { TicketProcessing, ProcessingStatus } from '../types';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface FailedJobsViewProps {
  failedJobs: TicketProcessing[];
}

export const FailedJobsView: React.FC<FailedJobsViewProps> = ({ failedJobs }) => {
  return (
    <div className="h-full flex flex-col bg-[#e5e5e5]">
      <div className="px-6 py-3 border-b border-zinc-300 bg-white flex items-center justify-between shrink-0">
         <div className="flex items-center gap-4">
           <div className="text-[10px] font-bold text-red-600 uppercase tracking-widest font-sans flex items-center gap-2">
             <AlertTriangle className="w-3.5 h-3.5"/> Failed Executions
           </div>
         </div>
         <div className="text-[10px] font-mono text-zinc-500 font-bold">{failedJobs.length} FAILED</div>
      </div>
      
      <div className="flex-1 overflow-auto bg-[#fcfcfc] p-6">
        <div className="max-w-4xl mx-auto space-y-4">
          {failedJobs.map((job) => (
            <div key={job.bamTicketId} className="bg-white border border-red-200 rounded-sm p-4 shadow-sm font-mono text-[11px]">
               <div className="flex justify-between items-center mb-3 pb-3 border-b border-red-100">
                  <div className="font-bold text-zinc-900">HD-{job.bamTicketId}</div>
                  <div className="bg-red-50 text-red-700 font-bold px-2 py-0.5 border border-red-200">FAILED</div>
               </div>
               <div className="text-zinc-600 mb-3">
                 <span className="font-bold text-zinc-400">INTENT:</span> {job.intent || 'UNKNOWN'}
               </div>
               <div className="bg-zinc-950 text-red-400 p-3 rounded-sm text-[10px] whitespace-pre-wrap">
                 Exception processing ticket HD-{job.bamTicketId}. See system audit logs for full trace.
               </div>
               <div className="mt-4 flex justify-end">
                  <button className="px-4 py-1.5 bg-white border border-zinc-300 hover:bg-zinc-50 text-zinc-700 font-bold flex items-center gap-2 transition-colors">
                    <RefreshCw className="w-3 h-3"/> RETRY
                  </button>
               </div>
            </div>
          ))}
          {failedJobs.length === 0 && (
            <div className="text-center py-12 text-[11px] font-mono text-zinc-400">
              No failed jobs detected.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
INNER_EOF

cat << 'INNER_EOF' > src/components/SettingsView.tsx
import React from 'react';
import { SystemMode } from '../types';
import { Settings, ShieldCheck, Database, Zap } from 'lucide-react';

interface SettingsViewProps {
  systemMode: SystemMode;
  onModeChange: (mode: SystemMode) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ systemMode, onModeChange }) => {
  return (
    <div className="h-full flex flex-col bg-[#e5e5e5]">
      <div className="px-6 py-3 border-b border-zinc-300 bg-white flex items-center justify-between shrink-0">
         <div className="flex items-center gap-4">
           <div className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest font-sans flex items-center gap-2">
             <Settings className="w-3.5 h-3.5"/> System Health & Configuration
           </div>
         </div>
      </div>
      
      <div className="flex-1 overflow-auto bg-[#fcfcfc] p-8">
        <div className="max-w-3xl mx-auto space-y-8">
          
          <div className="bg-white border border-zinc-200 rounded-sm p-6 shadow-sm">
             <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-4 flex items-center gap-2 border-b border-zinc-100 pb-2">
               <ShieldCheck className="w-3.5 h-3.5"/> Operating Mode
             </div>
             
             <div className="flex gap-4">
               <button 
                 onClick={() => onModeChange(SystemMode.DRY_RUN)}
                 className={`flex-1 p-4 border rounded-sm text-left transition-colors font-mono ${
                   systemMode === SystemMode.DRY_RUN 
                     ? 'bg-amber-50 border-amber-400 ring-1 ring-amber-400' 
                     : 'bg-white border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50'
                 }`}
               >
                 <div className={`font-bold text-[12px] mb-1 ${systemMode === SystemMode.DRY_RUN ? 'text-amber-700' : 'text-zinc-700'}`}>DRY RUN</div>
                 <div className="text-[10px] text-zinc-500">Log actions to database without calling external APIs. Requires manual human review for actual execution.</div>
               </button>
               
               <button 
                 onClick={() => onModeChange(SystemMode.LIVE)}
                 className={`flex-1 p-4 border rounded-sm text-left transition-colors font-mono ${
                   systemMode === SystemMode.LIVE 
                     ? 'bg-red-50 border-red-500 ring-1 ring-red-500' 
                     : 'bg-white border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50'
                 }`}
               >
                 <div className={`font-bold text-[12px] mb-1 flex items-center gap-2 ${systemMode === SystemMode.LIVE ? 'text-red-700' : 'text-zinc-700'}`}>
                   {systemMode === SystemMode.LIVE && <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"/>} LIVE EXECUTOR
                 </div>
                 <div className="text-[10px] text-zinc-500">External APIs will be called immediately for auto-approved tickets. Use with extreme caution.</div>
               </button>
             </div>
          </div>

          <div className="bg-white border border-zinc-200 rounded-sm p-6 shadow-sm font-mono text-[11px]">
             <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-4 flex items-center gap-2 border-b border-zinc-100 pb-2">
               <Database className="w-3.5 h-3.5"/> External Integrations
             </div>
             <div className="space-y-3">
               <div className="flex justify-between items-center py-2 border-b border-zinc-100">
                 <span className="font-bold text-zinc-700">BAM Core API</span>
                 <span className="text-emerald-600 font-bold">CONNECTED</span>
               </div>
               <div className="flex justify-between items-center py-2 border-b border-zinc-100">
                 <span className="font-bold text-zinc-700">Gemini Inference API</span>
                 <span className="text-emerald-600 font-bold">CONNECTED (v1.5-pro)</span>
               </div>
               <div className="flex justify-between items-center py-2 border-b border-zinc-100">
                 <span className="font-bold text-zinc-700">Azure Active Directory</span>
                 <span className="text-zinc-400">NOT CONFIGURED</span>
               </div>
             </div>
          </div>

        </div>
      </div>
    </div>
  );
};
INNER_EOF
sh update_failed_settings.sh
