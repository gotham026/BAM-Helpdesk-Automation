cat << 'INNER_EOF' > src/components/AuditView.tsx
import React, { useState } from 'react';
import { AuditLogRecord } from '../types';
import { Search, Filter } from 'lucide-react';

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
    <div className="max-w-[1600px] mx-auto h-[calc(100vh-6rem)] flex flex-col bg-white border border-zinc-200 rounded-sm shadow-sm overflow-hidden">
      <div className="px-4 py-3 border-b border-zinc-200 bg-zinc-50 flex items-center justify-between shrink-0">
         <div className="flex items-center gap-4">
           <div className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest font-sans flex items-center gap-2">
             <Filter className="w-3.5 h-3.5" /> FORENSIC AUDIT TRACE
           </div>
           <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-2" />
              <input
                type="text"
                placeholder="Search trace events..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-[11px] border border-zinc-200 rounded-sm bg-white focus:outline-none focus:border-zinc-400 w-64 font-mono"
              />
           </div>
         </div>
      </div>
      
      <div className="flex-1 overflow-auto bg-white">
        <table className="w-full text-left text-[11px] border-collapse whitespace-nowrap font-mono">
          <thead className="sticky top-0 bg-white shadow-[0_1px_0_rgba(0,0,0,0.1)] z-10">
            <tr className="text-[9px] text-zinc-500 font-bold uppercase tracking-widest bg-zinc-50/80">
              <th className="py-2 px-4">Timestamp</th>
              <th className="py-2 px-4">Event Type</th>
              <th className="py-2 px-4">Actor</th>
              <th className="py-2 px-4">Target ID</th>
              <th className="py-2 px-4">Description</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {filteredLogs.map((log) => (
              <tr key={log.id} className="hover:bg-zinc-50 transition-colors">
                <td className="py-2.5 px-4 text-zinc-500">{new Date(log.timestamp).toISOString()}</td>
                <td className="py-2.5 px-4 font-bold text-zinc-700">{log.eventType}</td>
                <td className={`py-2.5 px-4 font-bold ${
                  log.actorType === 'AI' ? 'text-purple-600' :
                  log.actorType === 'SYSTEM' ? 'text-zinc-800' : 'text-blue-600'
                }`}>{log.actorType}</td>
                <td className="py-2.5 px-4 text-zinc-600">{log.ticketId ? `HD-${log.ticketId}` : '-'}</td>
                <td className="py-2.5 px-4 text-zinc-600 truncate max-w-xl" title={log.description}>{log.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
INNER_EOF

cat << 'INNER_EOF' > src/components/ExecutionsView.tsx
import React from 'react';
import { ActionExecutionRecord } from '../types';
import { CheckCircle2, XCircle } from 'lucide-react';

interface ExecutionsViewProps {
  executions: ActionExecutionRecord[];
}

export const ExecutionsView: React.FC<ExecutionsViewProps> = ({ executions }) => {
  return (
    <div className="max-w-[1600px] mx-auto h-[calc(100vh-6rem)] flex flex-col bg-white border border-zinc-200 rounded-sm shadow-sm overflow-hidden">
      <div className="px-4 py-3 border-b border-zinc-200 bg-zinc-50 flex items-center justify-between shrink-0">
         <div className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest font-sans flex items-center gap-2">
           WORKER EXECUTION LOG
         </div>
      </div>
      
      <div className="flex-1 overflow-auto bg-white">
        <table className="w-full text-left text-[11px] border-collapse whitespace-nowrap font-mono">
          <thead className="sticky top-0 bg-white shadow-[0_1px_0_rgba(0,0,0,0.1)] z-10">
            <tr className="text-[9px] text-zinc-500 font-bold uppercase tracking-widest bg-zinc-50/80">
              <th className="py-2 px-4">Correlation ID</th>
              <th className="py-2 px-4">Ticket</th>
              <th className="py-2 px-4">Action</th>
              <th className="py-2 px-4">Time</th>
              <th className="py-2 px-4">Status</th>
              <th className="py-2 px-4">Result</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {executions.map((exec) => (
              <tr key={exec.id} className="hover:bg-zinc-50 transition-colors">
                <td className="py-2.5 px-4 text-zinc-400">{exec.correlationId.split('-')[0]}...</td>
                <td className="py-2.5 px-4 font-bold text-zinc-900">HD-{exec.ticketId}</td>
                <td className="py-2.5 px-4 font-bold text-blue-600">{exec.actionCode}</td>
                <td className="py-2.5 px-4 text-zinc-500">
                  {new Date(exec.startedAt).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit',second:'2-digit'})} 
                  {exec.completedAt ? ` (${new Date(exec.completedAt).getTime() - new Date(exec.startedAt).getTime()}ms)` : ''}
                </td>
                <td className="py-2.5 px-4">
                  <span className={`inline-flex items-center gap-1.5 font-bold ${
                    exec.status === 'SUCCESS' ? 'text-emerald-600' : 
                    exec.status === 'FAILED' ? 'text-red-600' : 'text-amber-600'
                  }`}>
                    {exec.status === 'SUCCESS' ? <CheckCircle2 className="w-3 h-3"/> : exec.status === 'FAILED' ? <XCircle className="w-3 h-3"/> : null}
                    {exec.status}
                  </span>
                </td>
                <td className="py-2.5 px-4 text-zinc-500 truncate max-w-sm" title={JSON.stringify(exec.resultData)}>{JSON.stringify(exec.resultData)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
INNER_EOF
