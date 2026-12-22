import React, { useState } from 'react';
import { Play, Bot, Sparkles, Database, CheckCircle2, AlertTriangle, Code, Copy, Check } from 'lucide-react';
import { DecisionPath } from './signatures/DecisionPath';
import { TicketIntent } from '../types';

interface PlaygroundViewProps {
  onAnalyzeTicket: (text: string, tripId: string, partCode: string) => Promise<any>;
  onSelectEntity?: (type: 'TRIP' | 'PART' | 'POLICY' | 'TICKET', id: string | number) => void;
}

export const PlaygroundView: React.FC<PlaygroundViewProps> = ({
  onAnalyzeTicket,
  onSelectEntity,
}) => {
  const [ticketText, setTicketText] = useState('Please install replacement alternator ALT-8201 on trip 41082');
  const [tripId, setTripId] = useState('41082');
  const [partCode, setPartCode] = useState('ALT-8201');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [copied, setCopied] = useState(false);

  const presets = [
    { label: '[DEV SEED] Install Alternator ALT-8201', text: 'Please install replacement alternator ALT-8201 on trip 41082 for scheduled maintenance', trip: '41082', part: 'ALT-8201' },
    { label: '[SCENARIO] Ambiguous Part Request', text: 'Need maintenance on vehicle for trip 41082 to inspect charging issue', trip: '41082', part: '' },
    { label: '[SCENARIO] Emergency Trip Cancellation', text: 'Cancel trip 41090 due to emergency mechanical breakdown', trip: '41090', part: '' },
  ];

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    try {
      const res = await onAnalyzeTicket(ticketText, tripId, partCode);
      setResult(res);
    } catch (err: any) {
      console.error(err);
      setResult({ error: err?.message || 'Failed to communicate with API' });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleCopyRaw = () => {
    if (!result) return;
    navigator.clipboard.writeText(JSON.stringify(result, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="h-full flex flex-col bg-[#e5e5e5] overflow-hidden font-mono text-[11px] select-none">
      
      {/* 1. TOP STRIP */}
      <div className="bg-[#18181b] border-b border-zinc-800 px-5 py-2 flex items-center justify-between shrink-0 shadow-xs text-zinc-300">
        <div className="flex items-center gap-3">
          <Sparkles className="w-4 h-4 text-purple-400" />
          <span className="font-bold text-white text-[12px] uppercase tracking-wider">
            DEVELOPER WORKBENCH — INFERENCE &amp; POLICY SANDBOX
          </span>
          <span className="text-[10px] bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded-sm border border-zinc-700 font-bold">
            ZERO-MUTATION SANDBOX
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[9.5px] text-zinc-400 uppercase font-semibold">PRESETS:</span>
          {presets.map((p, idx) => (
            <button
              key={idx}
              onClick={() => {
                setTicketText(p.text);
                setTripId(p.trip);
                setPartCode(p.part);
              }}
              className="px-2 py-0.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-sm text-[9.5px] font-bold border border-zinc-700 transition-colors cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* 2. SPLIT WORKSPACE: INPUT (LEFT) + LIVE VISUALIZER & OUTPUT (RIGHT) */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* LEFT: INPUTS */}
        <div className="w-[420px] bg-white border-r border-zinc-300 flex flex-col shrink-0 shadow-xs p-5 space-y-4 overflow-y-auto">
          <div>
            <label className="block text-[9px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5">
              INBOUND TICKET REQUEST TEXT
            </label>
            <textarea
              className="w-full bg-zinc-50 border border-zinc-300 p-2.5 rounded-sm text-zinc-900 outline-none focus:border-blue-500 font-sans text-[12px] resize-none h-32 leading-relaxed"
              value={ticketText}
              onChange={(e) => setTicketText(e.target.value)}
              placeholder="Enter customer or operator prompt..."
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[9px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5">
                SIMULATED TRIP ID (OPTIONAL)
              </label>
              <input
                type="text"
                className="w-full bg-zinc-50 border border-zinc-300 p-2 rounded-sm text-zinc-900 font-bold outline-none focus:border-blue-500 text-[11px] tabular-nums"
                value={tripId}
                placeholder="e.g. 41082"
                onChange={(e) => setTripId(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-[9px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5">
                SIMULATED PART CODE / NUMBER (OPTIONAL)
              </label>
              <input
                type="text"
                className="w-full bg-zinc-50 border border-zinc-300 p-2 rounded-sm text-zinc-900 font-bold outline-none focus:border-blue-500 text-[11px]"
                value={partCode}
                placeholder="e.g. ALT-8201"
                onChange={(e) => setPartCode(e.target.value)}
              />
            </div>
          </div>

          <button
            onClick={handleAnalyze}
            disabled={isAnalyzing || !ticketText}
            className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-sm text-[11px] font-bold tracking-wider flex items-center justify-center gap-2 shadow-xs uppercase transition-all cursor-pointer"
          >
            <Play className={`w-3.5 h-3.5 ${isAnalyzing ? 'animate-spin' : ''}`} />
            {isAnalyzing ? 'RUNNING INFERENCE PIPELINE...' : 'RUN ANALYSIS PIPELINE'}
          </button>
        </div>

        {/* RIGHT: LIVE OUTPUT & DECISION VISUALIZATION */}
        <div className="flex-1 bg-[#f4f4f5] p-5 overflow-y-auto space-y-4">
          {result ? (
            <div className="space-y-4 max-w-3xl">
              {result.error ? (
                <div className="bg-red-50 border border-red-300 text-red-800 px-4 py-3 rounded-sm flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                  <div className="space-y-1">
                    <div className="font-bold text-[11px] uppercase">INFERENCE REQUEST FAILED</div>
                    <div className="font-sans text-[12px]">{String(result.error)}</div>
                  </div>
                </div>
              ) : (
                <DecisionPath
                  ticketTitle={ticketText}
                  intent={result.decision?.intent || 'Not identified'}
                  confidence={result.decision?.confidence}
                  tripId={result.decision?.entities?.tripId || (tripId.trim() ? tripId : null)}
                  partCode={result.decision?.entities?.partNumber || result.decision?.entities?.partCode || result.decision?.entities?.partName || (partCode.trim() ? partCode : null)}
                  policyName={result.matchedRule?.name || (result.matchedRule?.id ? `POL-${result.matchedRule.id}` : 'None matched')}
                  validationPassed={result.wouldAutoApprove}
                  decisionStatus={result.wouldAutoApprove ? 'AUTO_APPROVED' : 'HUMAN_REVIEW'}
                  requestedAction={result.decision?.requestedAction || 'Not available'}
                  executionStatus={result.wouldAutoExecute ? 'SUCCESS' : 'PENDING'}
                  onSelectEntity={onSelectEntity}
                />
              )}

              {/* RAW INFERENCE & POLICY JSON */}
              <div className="bg-[#18181b] border border-zinc-800 rounded-sm p-4 text-zinc-300 space-y-2">
                <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Code className="w-3.5 h-3.5 text-blue-400" /> RAW PIPELINE RESPONSE
                  </span>
                  <button
                    onClick={handleCopyRaw}
                    className="text-blue-400 hover:text-blue-300 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    {copied ? 'COPIED' : 'COPY'}
                  </button>
                </div>
                <pre className="text-[10.5px] text-emerald-400 overflow-x-auto max-h-64 p-2 bg-[#09090b] rounded-sm border border-zinc-800 font-mono">
                  {JSON.stringify(result, null, 2)}
                </pre>
              </div>
            </div>
          ) : (
            <div className="h-64 flex flex-col items-center justify-center border-2 border-dashed border-zinc-300 rounded text-zinc-400 space-y-2">
              <Play className="w-6 h-6 text-zinc-300" />
              <span>CLICK "RUN ANALYSIS PIPELINE" TO TEST INFERENCE</span>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
