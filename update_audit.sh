cat << 'INNER_EOF' > src/components/AuditView.tsx
import React, { useState } from 'react';
import { AuditLogRecord } from '../types';
import { Filter } from 'lucide-react';

interface AuditViewProps {
  logs: AuditLogRecord[];
}

export const AuditView: React.FC<AuditViewProps> = ({ logs }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredLogs = logs.filter(
    (log) =>
      log.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.eventType.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.ticketId?.toString().includes(searchTerm)
  );

  return (
    <div className="h-full flex flex-col bg-[#09090b]">
      <div className="px-6 py-3 border-b border-zinc-800 bg-[#09090b] flex items-center justify-between shrink-0">
         <div className="flex items-center gap-4">
           <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-sans flex items-center gap-2">
             <Filter className="w-3.5 h-3.5" /> SYSTEM TRACE
           </div>
           
           <div className="relative ml-4">
              <input
                type="text"
                placeholder="grep event, target, action..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="pl-3 pr-3 py-1 bg-zinc-900 border border-zinc-800 text-[11px] text-zinc-300 rounded-sm focus:outline-none focus:border-zinc-600 w-64 font-mono placeholder:text-zinc-600"
              />
           </div>
         </div>
         <div className="text-[10px] font-mono text-zinc-600 font-bold">
           {filteredLogs.length} TRACES
         </div>
      </div>
      
      <div className="flex-1 overflow-auto p-4 bg-[#09090b]">
        <div className="font-mono text-[11px] w-full max-w-[1400px] mx-auto space-y-px">
          {filteredLogs.map((log) => {
            const timeStr = new Date(log.timestamp).toISOString().split('T')[1].replace('Z', '');
            return (
              <div 
                key={log.id} 
                className="flex items-center gap-6 py-1.5 px-3 hover:bg-zinc-900 transition-colors rounded-sm"
              >
                <div className="text-zinc-500 w-24 shrink-0">{timeStr}</div>
                <div className={`font-bold w-20 shrink-0 ${
                  log.actorType === 'AI' ? 'text-purple-400' :
                  log.actorType === 'SYSTEM' ? 'text-zinc-300' : 'text-emerald-400'
                }`}>{log.actorType}</div>
                <div className="w-48 shrink-0 font-bold text-zinc-300">{log.eventType}</div>
                <div className="flex-1 text-zinc-500 truncate">{log.description}</div>
                <div className="w-24 shrink-0 text-right text-zinc-600">{log.ticketId ? `HD-${log.ticketId}` : '-'}</div>
              </div>
            )
          })}
          {filteredLogs.length === 0 && (
            <div className="text-zinc-600 p-4">No matching traces found...</div>
          )}
        </div>
      </div>
    </div>
  );
};
INNER_EOF
sh update_audit.sh
