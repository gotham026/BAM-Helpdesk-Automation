cat << 'INNER_EOF' > src/components/ExecutionsView.tsx
import React, { useState } from 'react';
import { ActionExecutionRecord } from '../types';

interface ExecutionsViewProps {
  executions: ActionExecutionRecord[];
}

export const ExecutionsView: React.FC<ExecutionsViewProps> = ({ executions }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filtered = executions.filter(e => 
    e.actionCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
    e.ticketId.toString().includes(searchTerm)
  );

  return (
    <div className="h-full flex flex-col bg-[#e5e5e5]">
      <div className="px-6 py-3 border-b border-zinc-300 bg-white flex items-center justify-between shrink-0">
         <div className="flex items-center gap-4">
           <div className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest font-sans">Execution Trace</div>
           <input
             type="text"
             placeholder="Search trace ID, action..."
             value={searchTerm}
             onChange={e => setSearchTerm(e.target.value)}
             className="pl-3 pr-3 py-1 bg-white border border-zinc-300 text-[11px] text-zinc-800 rounded-sm focus:outline-none focus:border-zinc-500 w-64 font-mono"
           />
         </div>
         <div className="text-[10px] font-mono text-zinc-500 font-bold">{filtered.length} EXECUTIONS</div>
      </div>
      
      <div className="flex-1 overflow-auto bg-[#fcfcfc]">
        <table className="w-full text-left text-[11px] font-mono border-collapse whitespace-nowrap">
          <thead className="sticky top-0 bg-zinc-100 shadow-[0_1px_0_rgba(0,0,0,0.1)] z-10 text-[9px] text-zinc-500 uppercase tracking-widest">
            <tr>
              <th className="py-2 px-6 font-bold">Execution ID</th>
              <th className="py-2 px-6 font-bold">Ticket</th>
              <th className="py-2 px-6 font-bold">Action Code</th>
              <th className="py-2 px-6 font-bold">Status</th>
              <th className="py-2 px-6 font-bold">Time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200">
            {filtered.map((exec) => (
              <tr key={exec.id} className="hover:bg-zinc-50 transition-colors">
                <td className="py-2 px-6 font-bold text-zinc-900">EXE-{exec.id}</td>
                <td className="py-2 px-6 text-zinc-600">HD-{exec.ticketId}</td>
                <td className="py-2 px-6 text-blue-600 font-bold">{exec.actionCode}</td>
                <td className="py-2 px-6">
                  <span className={`px-1.5 py-0.5 border font-bold ${
                    exec.status === 'SUCCESS' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                    exec.status === 'FAILED' ? 'bg-red-50 text-red-700 border-red-200' :
                    'bg-amber-50 text-amber-700 border-amber-200'
                  }`}>
                    {exec.status}
                  </span>
                </td>
                <td className="py-2 px-6 text-zinc-500">{new Date(exec.executedAt).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
INNER_EOF
sh update_executions.sh
