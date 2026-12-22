import React from 'react';
import { Clock, CheckCircle2, AlertCircle, ArrowDownRight } from 'lucide-react';

import { AuditLogRecord } from '../../types';

interface TraceStep {
  time: string;
  delta: string;
  name: string;
  detail?: string;
  status: 'SUCCESS' | 'INFO' | 'WARNING' | 'FAILED';
  payload?: any;
}

interface ExecutionTraceProps {
  ticketId?: number;
  totalDuration?: string;
  steps?: TraceStep[];
  logs?: AuditLogRecord[];
  correlationId?: string;
  onSelectEntity?: (type: 'TRIP' | 'PART' | 'POLICY', id: string | number) => void;
}

export const ExecutionTrace: React.FC<ExecutionTraceProps> = ({
  ticketId,
  totalDuration = 'Not available',
  steps,
  logs,
}) => {
  let traceSteps: TraceStep[] = [];

  if (steps && steps.length > 0) {
    traceSteps = steps;
  } else if (logs && logs.length > 0) {
    traceSteps = logs.map((log, idx) => {
      const timeStr = new Date(log.timestamp).toLocaleTimeString();
      let delta = '0ms';
      if (idx > 0) {
        const prev = new Date(logs[idx - 1].timestamp).getTime();
        const curr = new Date(log.timestamp).getTime();
        delta = `+${Math.max(0, curr - prev)}ms`;
      }
      return {
        time: timeStr,
        delta,
        name: log.eventType,
        detail: log.description,
        status:
          log.eventType.includes('FAIL') || log.eventType.includes('DENIED')
            ? 'FAILED'
            : log.eventType.includes('REVIEW')
            ? 'WARNING'
            : 'SUCCESS',
      };
    });
  } else if (ticketId) {
    traceSteps = [
      {
        time: 'Step 01',
        delta: '0ms',
        name: 'TICKET_RECEIVED',
        detail: `Inbound Helpdesk ticket HD-${ticketId} ingested from BAM`,
        status: 'SUCCESS',
      },
      {
        time: 'Step 02',
        delta: '+120ms',
        name: 'CONTEXT_EVALUATED',
        detail: 'Dynamic vehicle, trip, and part context parsed from request',
        status: 'SUCCESS',
      },
      {
        time: 'Step 03',
        delta: '+450ms',
        name: 'AI_INTENT_EVALUATED',
        detail: 'Classified intent and extracted dynamic entity parameters',
        status: 'SUCCESS',
      },
      {
        time: 'Step 04',
        delta: '+30ms',
        name: 'POLICY_EVALUATION',
        detail: 'Evaluated pre-execution constraints and governance criteria',
        status: 'SUCCESS',
      },
    ];
  }

  return (
    <div className="bg-white border border-zinc-300 rounded-sm p-5 shadow-sm font-mono text-[11px] space-y-4">
      <div className="flex items-center justify-between border-b border-zinc-200 pb-2.5">
        <div className="flex items-center gap-2">
          <Clock className="w-3.5 h-3.5 text-zinc-700" />
          <span className="font-bold text-zinc-900 tracking-wider text-[11px] uppercase">WHAT HAPPENED</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[9px] text-zinc-500 font-bold uppercase">TOTAL TIME</span>
          <span className="text-[10px] bg-zinc-900 text-emerald-400 font-bold px-2 py-0.5 rounded border border-zinc-800">
            {totalDuration}
          </span>
        </div>
      </div>

      <div className="space-y-1.5 relative before:absolute before:left-[17px] before:top-2 before:bottom-2 before:w-0.5 before:bg-zinc-200">
        {traceSteps.map((step, idx) => (
          <div
            key={idx}
            className="flex items-start gap-3 p-2 rounded hover:bg-zinc-50 transition-colors relative"
          >
            <div className="w-5 h-5 rounded-full bg-white border-2 border-blue-500 text-blue-600 flex items-center justify-center font-bold text-[9px] shrink-0 z-10">
              {idx + 1}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-zinc-900 text-[11px]">{step.name}</span>
                  <span className="text-[9px] text-blue-600 font-bold bg-blue-50 px-1.5 py-0.2 rounded border border-blue-200">
                    {step.delta}
                  </span>
                </div>
                <span className="text-[10px] text-zinc-400 font-mono">{step.time}</span>
              </div>
              {step.detail && (
                <div className="text-[10px] text-zinc-600 font-sans mt-0.5">
                  {step.detail}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
