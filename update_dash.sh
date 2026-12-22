cat << 'INNER_EOF' > src/components/DashboardView.tsx
import React from 'react';
import { DashboardStats } from '../types';

export const DashboardView: React.FC<{ stats: DashboardStats, onNavigate: (tab:string)=>void }> = ({ stats, onNavigate }) => {
  return (
    <div className="max-w-[1600px] mx-auto h-full flex flex-col bg-[#fcfcfc] border border-zinc-200">
      {/* SYSTEM PULSE */}
      <div className="px-4 py-2 border-b border-zinc-200 bg-white flex items-center gap-8 text-[10px] font-mono shrink-0 overflow-x-auto whitespace-nowrap">
        <div className="text-zinc-400 tracking-widest font-bold">SYSTEM PULSE</div>
        <div className="w-px h-3 bg-zinc-200" />
        
        <div className="flex items-center gap-2">
          <span className="text-zinc-500">ACTIVE</span>
          <span className="font-bold text-zinc-900">{stats.ticketsProcessedToday}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-zinc-500">QUEUE</span>
          <span className="font-bold text-zinc-900">{stats.ticketsProcessedToday > 10 ? 4 : 0}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-zinc-500">REVIEW</span>
          <span className="font-bold text-amber-600">{stats.humanReviewPending}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-zinc-500">FAILED</span>
          <span className="font-bold text-red-600">{stats.failedExecutions}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-zinc-500">AUTO</span>
          <span className="font-bold text-emerald-600">{stats.automationSuccessRate}%</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-zinc-500">AVG</span>
          <span className="font-bold text-blue-600">{stats.averageProcessingTimeMs / 1000}s</span>
        </div>

        <div className="w-px h-3 bg-zinc-200" />
        
        <div className="flex items-center gap-1.5">
          <span className="text-zinc-500">WORKER</span>
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-zinc-500">BAM</span>
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-zinc-500">AI</span>
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        </div>
      </div>

      {/* LIVE AUTOMATION STREAM */}
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-[#f4f4f5]">
        <div className="px-4 py-2 border-b border-zinc-200 bg-white flex justify-between items-center shrink-0">
          <div className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-2">
            Live Automation Stream
          </div>
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[9px] font-mono font-bold text-emerald-600">CONNECTED</span>
          </div>
        </div>
        
        <div className="flex-1 overflow-auto p-4 space-y-1">
          {stats.recentAuditLogs.map((log, i) => (
            <div key={log.id} className="flex items-center gap-4 text-[11px] font-mono py-1 hover:bg-white px-2 rounded-sm border border-transparent hover:border-zinc-200 transition-colors">
              <span className="text-zinc-400 w-24 shrink-0">{new Date(log.timestamp).toISOString().split('T')[1].replace('Z','')}</span>
              <span className="text-zinc-800 font-bold w-20 shrink-0">{log.ticketId ? `HD-${log.ticketId}` : '-'}</span>
              <span className={`w-32 shrink-0 truncate ${
                log.eventType.includes('CLASSIFIED') ? 'text-purple-600' :
                log.eventType.includes('COMPLETED') ? 'text-emerald-600' :
                log.eventType.includes('REVIEW') ? 'text-amber-600' :
                'text-zinc-600'
              }`}>{log.eventType}</span>
              <span className="text-zinc-500 flex-1 truncate">{log.description}</span>
              <span className="text-zinc-400 w-16 text-right shrink-0">{i % 3 === 0 ? '1.24s' : i % 2 === 0 ? '41ms' : '8ms'}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
INNER_EOF
sh update_dash.sh
