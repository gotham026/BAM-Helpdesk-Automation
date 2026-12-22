cat << 'INNER_EOF' > src/components/DashboardView.tsx
import React from 'react';
import { DashboardStats } from '../types';
import { Activity, Database, Server, Cpu, ArrowRight } from 'lucide-react';

export const DashboardView: React.FC<{ stats: DashboardStats, onNavigate: (tab:string)=>void }> = ({ stats, onNavigate }) => {
  return (
    <div className="max-w-[1400px] mx-auto space-y-6 pb-12">
      {/* SYSTEM PULSE */}
      <div className="bg-white border border-zinc-200 flex flex-wrap items-center divide-x divide-zinc-200 text-[11px] font-mono shadow-sm rounded-sm">
        <div className="px-6 py-4 flex flex-col gap-1 min-w-[160px]">
          <span className="text-zinc-500 uppercase tracking-widest text-[9px] font-bold">Processed (24H)</span>
          <span className="font-bold text-zinc-900 text-xl tracking-tight">{stats.ticketsProcessedToday}</span>
        </div>
        <div className="px-6 py-4 flex flex-col gap-1 min-w-[160px]">
          <span className="text-zinc-500 uppercase tracking-widest text-[9px] font-bold">Automation %</span>
          <span className="font-bold text-emerald-600 text-xl tracking-tight">{stats.automationSuccessRate}%</span>
        </div>
        <div className="px-6 py-4 flex flex-col gap-1 min-w-[160px]">
          <span className="text-zinc-500 uppercase tracking-widest text-[9px] font-bold">Avg Confidence</span>
          <span className="font-bold text-blue-600 text-xl tracking-tight">{stats.averageAiConfidence}%</span>
        </div>
        <div className="px-6 py-4 flex flex-col gap-1 min-w-[160px]">
          <span className="text-zinc-500 uppercase tracking-widest text-[9px] font-bold">Review Queue</span>
          <span className="font-bold text-amber-600 text-xl tracking-tight">{stats.humanReviewPending}</span>
        </div>
        <div className="px-6 py-4 flex flex-col gap-1 min-w-[160px]">
          <span className="text-zinc-500 uppercase tracking-widest text-[9px] font-bold">Failed Actions</span>
          <span className="font-bold text-red-600 text-xl tracking-tight">{stats.failedExecutions}</span>
        </div>
        <div className="px-6 py-4 flex flex-col gap-1 min-w-[160px] flex-1">
          <span className="text-zinc-500 uppercase tracking-widest text-[9px] font-bold">Sys Latency</span>
          <span className="font-bold text-zinc-900 text-xl tracking-tight">{stats.averageProcessingTimeMs}ms</span>
        </div>
      </div>

      {/* METRICS ROW */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
         <div className="bg-white border border-zinc-200 rounded-sm shadow-sm p-5">
            <h3 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-sans mb-4">Automation vs Manual</h3>
            <div className="h-4 w-full bg-zinc-100 rounded-sm flex overflow-hidden">
               <div className="bg-emerald-500 h-full" style={{width: `${stats.automationSuccessRate}%`}}></div>
               <div className="bg-amber-400 h-full" style={{width: `${100 - stats.automationSuccessRate}%`}}></div>
            </div>
            <div className="flex justify-between mt-2 font-mono text-[10px]">
               <span className="text-emerald-700 font-bold">AUTO {stats.automationSuccessRate}%</span>
               <span className="text-amber-700 font-bold">HUMAN {100 - stats.automationSuccessRate}%</span>
            </div>
         </div>
         <div className="bg-white border border-zinc-200 rounded-sm shadow-sm p-5">
            <h3 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-sans mb-4">Intent Distribution</h3>
            <div className="flex items-end gap-1.5 h-6">
               <div className="bg-blue-500 w-full rounded-t-sm" style={{height: '100%'}}></div>
               <div className="bg-purple-500 w-full rounded-t-sm" style={{height: '60%'}}></div>
               <div className="bg-indigo-500 w-full rounded-t-sm" style={{height: '30%'}}></div>
               <div className="bg-zinc-300 w-full rounded-t-sm" style={{height: '10%'}}></div>
            </div>
            <div className="flex justify-between mt-2 font-mono text-[9px] text-zinc-400">
               <span>INSTALL</span>
               <span>REMOVE</span>
               <span>INSPECT</span>
               <span>OTHER</span>
            </div>
         </div>
         <div className="bg-white border border-zinc-200 rounded-sm shadow-sm p-5">
            <h3 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-sans mb-4">Processing Volume</h3>
            <div className="flex items-end gap-1 h-6">
               {[40, 60, 45, 80, 50, 90, 100, 75, 40, 55, 30, 20].map((h, i) => (
                  <div key={i} className="bg-zinc-300 hover:bg-blue-400 transition-colors w-full rounded-t-sm" style={{height: `${h}%`}}></div>
               ))}
            </div>
            <div className="flex justify-between mt-2 font-mono text-[9px] text-zinc-400">
               <span>12H AGO</span>
               <span>NOW</span>
            </div>
         </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LIVE OPERATIONS STREAM */}
        <div className="lg:col-span-2 flex flex-col h-[500px] bg-white border border-zinc-200 rounded-sm shadow-sm">
          <div className="px-4 py-3 border-b border-zinc-200 flex items-center justify-between bg-zinc-50/80">
            <h3 className="text-[10px] font-bold text-zinc-700 uppercase tracking-widest font-sans">Live Operations Stream</h3>
            <span className="flex items-center gap-2 text-[10px] font-mono text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200 font-bold">
              <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"/>
              STREAMING
            </span>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-zinc-100 p-2 text-[11px] font-mono">
            {stats.recentAuditLogs.slice(0, 15).map(log => (
              <div key={log.id} className="px-4 py-2.5 hover:bg-zinc-50 flex items-start gap-4 transition-colors">
                <span className="text-zinc-400 shrink-0 w-20">{new Date(log.timestamp).toLocaleTimeString([], {hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit'})}</span>
                <span className={`shrink-0 w-20 font-bold ${
                  log.actorType === 'AI' ? 'text-purple-600' :
                  log.actorType === 'SYSTEM' ? 'text-zinc-800' : 'text-blue-600'
                }`}>{log.actorType}</span>
                <span className="shrink-0 w-48 text-zinc-700 truncate" title={log.eventType}>{log.eventType}</span>
                <span className="text-zinc-500 truncate flex-1" title={log.description}>{log.description}</span>
              </div>
            ))}
          </div>
        </div>

        {/* TELEMETRY & HEALTH */}
        <div className="space-y-6">
          <div className="bg-white border border-zinc-200 rounded-sm shadow-sm flex flex-col">
            <div className="px-4 py-3 border-b border-zinc-200 bg-zinc-50/80">
              <h3 className="text-[10px] font-bold text-zinc-700 uppercase tracking-widest font-sans">System Health</h3>
            </div>
            <div className="p-4 space-y-4 font-mono text-[11px]">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2.5 text-zinc-600"><Server className="w-3.5 h-3.5"/> BAM REST API</div>
                <div className="text-emerald-600 font-bold">MOCK ONLINE</div>
              </div>
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2.5 text-zinc-600"><Database className="w-3.5 h-3.5"/> POSTGRES DB</div>
                <div className="text-emerald-600 font-bold">HEALTHY</div>
              </div>
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2.5 text-zinc-600"><Cpu className="w-3.5 h-3.5"/> AI PROVIDER</div>
                <div className="text-emerald-600 font-bold">{stats.averageProcessingTimeMs - 120 > 0 ? stats.averageProcessingTimeMs - 120 : 42}ms</div>
              </div>
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2.5 text-zinc-600"><Activity className="w-3.5 h-3.5"/> WORKER QUEUE</div>
                <div className="text-blue-600 font-bold">IDLE</div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-zinc-200 rounded-sm shadow-sm flex flex-col">
            <div className="px-4 py-3 border-b border-zinc-200 bg-zinc-50/80">
              <h3 className="text-[10px] font-bold text-zinc-700 uppercase tracking-widest font-sans">Operations Actions</h3>
            </div>
            <div className="p-2 space-y-1">
              <button onClick={() => onNavigate('tickets')} className="w-full text-left px-3 py-2.5 hover:bg-zinc-50 rounded text-[11px] font-medium text-zinc-700 flex justify-between items-center transition-colors">
                Review Pending Tickets <ArrowRight className="w-3.5 h-3.5 text-zinc-400"/>
              </button>
              <button onClick={() => onNavigate('human-review')} className="w-full text-left px-3 py-2.5 hover:bg-zinc-50 rounded text-[11px] font-medium text-zinc-700 flex justify-between items-center transition-colors">
                Open Human Review Queue <ArrowRight className="w-3.5 h-3.5 text-zinc-400"/>
              </button>
              <button onClick={() => onNavigate('rules')} className="w-full text-left px-3 py-2.5 hover:bg-zinc-50 rounded text-[11px] font-medium text-zinc-700 flex justify-between items-center transition-colors">
                Configure Policies <ArrowRight className="w-3.5 h-3.5 text-zinc-400"/>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
INNER_EOF
sh update_dashboard.sh
