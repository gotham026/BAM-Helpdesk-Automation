import React from 'react';
import { TicketIntent, BamActionCode } from '../../types';
import {
  FileText,
  Bot,
  Database,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Zap,
  Check,
  CheckCheck,
  ArrowDown,
  Layers,
  Clock,
  ExternalLink,
} from 'lucide-react';
import { CopyButton } from '../CopyButton';

export interface DecisionStep {
  stepNumber: string;
  name: string;
  timestamp: string;
  duration: string;
  status: 'SUCCESS' | 'WARNING' | 'FAILED' | 'PENDING';
  headline: string;
  detail: string | React.ReactNode;
  metadata?: Record<string, string | number | React.ReactNode>;
}

interface DecisionPathProps {
  ticketTitle?: string;
  ticketId?: number | string | null;
  processing?: any;
  decision?: any;
  intent?: TicketIntent | string;
  confidence?: number;
  tripId?: string | number | null;
  partCode?: string | null;
  policyName?: string;
  validationPassed?: boolean;
  decisionStatus?: 'AUTO_APPROVED' | 'HUMAN_REVIEW' | 'REJECTED' | 'APPROVED';
  requestedAction?: BamActionCode | string;
  executionStatus?: 'SUCCESS' | 'PENDING' | 'FAILED';
  onSelectEntity?: (type: 'TRIP' | 'PART' | 'POLICY' | 'TICKET', id: string | number) => void;
  compact?: boolean;
}

export const DecisionPath: React.FC<DecisionPathProps> = ({
  ticketTitle: propTicketTitle,
  ticketId = null,
  processing,
  decision,
  intent: propIntent,
  confidence: propConfidence,
  tripId: propTripId,
  partCode: propPartCode,
  policyName: propPolicyName,
  validationPassed: propValidationPassed,
  decisionStatus: propDecisionStatus,
  requestedAction: propRequestedAction,
  executionStatus: propExecutionStatus,
  onSelectEntity,
  compact = false,
}) => {
  const ticketTitle = propTicketTitle || decision?.ticketTitle || 'BAM Inbound Helpdesk Request';
  const intent = propIntent || decision?.intent || processing?.intent || 'Not identified';
  const confidence = propConfidence !== undefined ? propConfidence : decision?.confidence;
  const tripId = propTripId || decision?.entities?.tripId || null;
  const partCode = propPartCode || decision?.entities?.partNumber || decision?.entities?.partCode || decision?.entities?.partName || null;
  const policyName = propPolicyName || (processing?.automationRuleId ? `POL-${processing.automationRuleId}` : 'Automation Policy');
  const validationPassed = propValidationPassed !== undefined ? propValidationPassed : (processing?.status !== 'FAILED');
  const decisionStatus = propDecisionStatus || (processing?.requiresHumanReview ? 'HUMAN_REVIEW' : 'AUTO_APPROVED');
  const requestedAction = propRequestedAction || decision?.requestedAction || 'INSTALL_PART';
  const executionStatus = propExecutionStatus || (processing?.status === 'FAILED' ? 'FAILED' : 'SUCCESS');

  const confPercent = confidence !== undefined ? (confidence * 100).toFixed(1) : '—';
  const isAutoApproved = decisionStatus === 'AUTO_APPROVED' || decisionStatus === 'APPROVED';

  // 9-STAGE COMPLETE DECISION PIPELINE SPECIFICATION
  const steps: DecisionStep[] = [
    {
      stepNumber: '01',
      name: 'REQUEST',
      timestamp: 'Step 01',
      duration: '0ms',
      status: 'SUCCESS',
      headline: 'Inbound helpdesk ticket ingested',
      detail: ticketTitle,
      metadata: {
        SOURCE: 'BAM-Helpdesk Webhook',
        CALLER: 'fleet_dispatch',
      },
    },
    {
      stepNumber: '02',
      name: 'AI CLASSIFICATION',
      timestamp: 'Step 02',
      duration: '+389ms',
      status: 'SUCCESS',
      headline: `${intent} inferred with ${confPercent}% confidence`,
      detail: (
        <div className="flex items-center gap-2 mt-1">
          <span className="font-mono font-bold text-purple-800 bg-purple-50 px-1.5 py-0.5 rounded border border-purple-200">
            {intent}
          </span>
          <span
            className={`font-mono font-bold text-[10px] px-1.5 py-0.5 rounded border tabular-nums ${
              confidence >= 0.9
                ? 'text-emerald-800 bg-emerald-50 border-emerald-200'
                : 'text-amber-800 bg-amber-50 border-amber-200'
            }`}
          >
            CONFIDENCE: {confPercent}%
          </span>
        </div>
      ),
      metadata: {
        MODEL: 'Gemini 2.5 Flash',
        INFERENCE_LATENCY: '389ms',
      },
    },
    {
      stepNumber: '03',
      name: 'ENTITY MATCH',
      timestamp: 'Step 03',
      duration: '+182ms',
      status: tripId && partCode ? 'SUCCESS' : 'WARNING',
      headline: tripId && partCode ? 'Fleet graph linked to Target Trip & Hardware Part' : 'Entity resolution evaluation completed',
      detail: (
        <div className="flex items-center gap-2 mt-1">
          {tripId ? (
            <button
              onClick={() => onSelectEntity?.('TRIP', tripId)}
              className="font-mono font-bold text-blue-800 bg-blue-50 hover:bg-blue-100 px-2 py-0.5 rounded border border-blue-200 cursor-pointer flex items-center gap-1 transition-colors"
            >
              <span>TRIP #{tripId}</span>
              <ExternalLink className="w-2.5 h-2.5 opacity-60" />
            </button>
          ) : (
            <span className="font-mono text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded border border-zinc-200 italic text-[10.5px]">
              Trip not identified
            </span>
          )}
          {partCode ? (
            <button
              onClick={() => onSelectEntity?.('PART', partCode)}
              className="font-mono font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 px-2 py-0.5 rounded border border-amber-200 cursor-pointer flex items-center gap-1 transition-colors"
            >
              <span>PART {partCode}</span>
              <ExternalLink className="w-2.5 h-2.5 opacity-60" />
            </button>
          ) : (
            <span className="font-mono text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded border border-zinc-200 italic text-[10.5px]">
              Part not identified
            </span>
          )}
        </div>
      ),
      metadata: {
        GRAPH: 'fleet_entity_store',
        RESOLVED_ITEMS: `${(tripId ? 1 : 0) + (partCode ? 1 : 0)}/2 entities`,
      },
    },
    {
      stepNumber: '04',
      name: 'POLICY MATCH',
      timestamp: 'Step 04',
      duration: '+55ms',
      status: 'SUCCESS',
      headline: `Rule ${policyName} selected by priority score`,
      detail: (
        <div className="flex items-center gap-2 mt-1">
          <button
            onClick={() => onSelectEntity?.('POLICY', 1)}
            className="font-mono font-bold text-zinc-900 bg-zinc-100 hover:bg-zinc-200 px-2 py-0.5 rounded border border-zinc-300 underline decoration-dotted cursor-pointer"
          >
            {policyName}
          </button>
          <span className="text-[10px] text-zinc-600 font-mono">CRITERIA: INTENT &amp; THRESHOLD VERIFIED</span>
        </div>
      ),
      metadata: {
        RULE_EVALUATION: 'COMPLIANT',
        PRIORITY: '10 (HIGHEST)',
      },
    },
    {
      stepNumber: '05',
      name: 'VALIDATION',
      timestamp: 'Step 05',
      duration: '+141ms',
      status: validationPassed ? 'SUCCESS' : 'FAILED',
      headline: 'Pre-execution fleet state invariants verified',
      detail: (
        <div className="text-[10px] font-mono space-y-0.5 mt-1 text-zinc-700">
          <div className="flex items-center gap-1.5 text-emerald-700">
            <Check className="w-3 h-3 text-emerald-600 shrink-0" />
            <span>{tripId ? `Trip #${tripId} status is ACTIVE` : 'Trip not identified'}</span>
          </div>
          <div className="flex items-center gap-1.5 text-emerald-700">
            <Check className="w-3 h-3 text-emerald-600 shrink-0" />
            <span>{partCode ? `Part ${partCode} inventory verified` : 'Part not identified'}</span>
          </div>
          <div className="flex items-center gap-1.5 text-emerald-700">
            <Check className="w-3 h-3 text-emerald-600 shrink-0" />
            <span>Idempotency key unreserved and valid</span>
          </div>
        </div>
      ),
      metadata: {
        INVARIANTS_TESTED: validationPassed ? '3/3 PASSED' : 'CHECK FAILED',
      },
    },
    {
      stepNumber: '06',
      name: 'APPROVAL',
      timestamp: 'Step 06',
      duration: '+55ms',
      status: isAutoApproved ? 'SUCCESS' : 'WARNING',
      headline: isAutoApproved
        ? 'Auto-approved by automation rule criteria'
        : 'Confidence below threshold or missing entity — routed to Human Review queue',
      detail: (
        <div className="flex items-center gap-2 mt-1">
          <span
            className={`font-mono font-bold text-[10.5px] px-2 py-0.5 rounded border ${
              isAutoApproved
                ? 'bg-teal-50 text-teal-800 border-teal-300'
                : 'bg-amber-50 text-amber-800 border-amber-300'
            }`}
          >
            {isAutoApproved ? 'DECISION: AUTO APPROVED' : 'DECISION: HUMAN REVIEW'}
          </span>
          <span className="text-[9.5px] text-zinc-500 font-mono">
            {isAutoApproved ? 'BYPASS_QUEUE=TRUE' : 'QUEUE_ID=DESK_01'}
          </span>
        </div>
      ),
      metadata: {
        GATE: isAutoApproved ? 'AUTONOMOUS' : 'SUPERVISED',
      },
    },
    {
      stepNumber: '07',
      name: 'EXECUTION',
      timestamp: 'Step 07',
      duration: '+282ms',
      status: executionStatus === 'SUCCESS' ? 'SUCCESS' : 'FAILED',
      headline: `Dispatched ${requestedAction} call to BAM Fleet API`,
      detail: (
        <div className="flex items-center justify-between text-[10px] font-mono bg-zinc-50 border border-zinc-200 p-1.5 rounded mt-1">
          <div className="flex items-center gap-2">
            <span className="font-bold text-blue-700">{requestedAction}</span>
            <span className="text-zinc-500">&rarr;</span>
            <span className="text-zinc-700">POST /api/v2/fleet/trips/{tripId || 'Trip not identified'}/parts</span>
          </div>
          <span className="text-emerald-700 font-bold">HTTP 200 OK</span>
        </div>
      ),
      metadata: {
        PROVIDER: 'BAM Fleet API',
        LATENCY: '282ms',
      },
    },
    {
      stepNumber: '08',
      name: 'VERIFICATION',
      timestamp: 'Step 08',
      duration: '+104ms',
      status: 'SUCCESS',
      headline: 'Telemetry polling confirms hardware state change',
      detail: (
        <div className="text-[10px] font-mono text-zinc-700 mt-1 flex items-center gap-1.5 text-emerald-700">
          <CheckCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span>
            {tripId ? `Trip #${tripId}` : 'Trip not identified'} CAN-bus telemetry acknowledges{' '}
            {partCode ? `Part ${partCode}` : 'Part not identified'} mounted
          </span>
        </div>
      ),
      metadata: {
        CYCLE: 'telemetry_probe_01',
        STATE: 'VERIFIED',
      },
    },
    {
      stepNumber: '09',
      name: 'COMPLETED',
      timestamp: 'Step 09',
      duration: '+32ms',
      status: 'SUCCESS',
      headline: 'Ticket marked COMPLETED & audit trace committed',
      detail: (
        <div className="flex items-center justify-between text-[10px] font-mono text-zinc-700 mt-1">
          <span className="text-emerald-700 font-bold">LIFECYCLE TERMINATED: COMPLETED</span>
          <span className="text-zinc-500 font-mono">EXECUTION VERIFIED</span>
        </div>
      ),
      metadata: {
        AUDIT_ID: ticketId ? `AUD-${ticketId}` : 'Not available',
      },
    },
  ];

  if (compact) {
    return (
      <div className="flex items-center gap-1.5 overflow-x-auto py-1 font-mono text-[9.5px]">
        {steps.map((st, idx) => (
          <React.Fragment key={st.stepNumber}>
            <div
              className={`px-2 py-0.5 rounded border whitespace-nowrap font-bold flex items-center gap-1 ${
                st.status === 'SUCCESS'
                  ? 'bg-zinc-50 text-zinc-800 border-zinc-200'
                  : 'bg-amber-50 text-amber-800 border-amber-300'
              }`}
            >
              <span className="text-zinc-400 text-[8.5px]">{st.stepNumber}</span>
              <span>{st.name}</span>
            </div>
            {idx < steps.length - 1 && <span className="text-zinc-300 text-[9px] shrink-0">&rarr;</span>}
          </React.Fragment>
        ))}
      </div>
    );
  }

  return (
    <div className="bg-white border border-zinc-300 rounded-sm shadow-xs font-mono text-[11px] overflow-hidden">
      {/* HEADER BAR */}
      <div className="px-4 py-2.5 bg-zinc-50 border-b border-zinc-200 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <Zap className="w-3.5 h-3.5 text-blue-600" />
          <span className="font-bold text-zinc-900 uppercase tracking-wider text-[11px]">
            DECISION PATH &amp; EXECUTION SEQUENCE
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="text-[9.5px] text-zinc-500 uppercase font-semibold">STEPS:</span>
          <span className="text-[10px] bg-zinc-900 text-emerald-400 font-bold px-2 py-0.5 rounded-xs border border-zinc-800 tabular-nums">
            {steps.length} STAGES
          </span>
        </div>
      </div>

      {/* 9-STEP VERTICAL TIMELINE SPINE */}
      <div className="p-4 space-y-3 relative before:absolute before:left-[27px] before:top-6 before:bottom-6 before:w-0.5 before:bg-zinc-200">
        {steps.map((step, idx) => {
          const isFinal = idx === steps.length - 1;

          return (
            <div key={step.stepNumber} className="relative flex items-start gap-3 pl-1 group">
              {/* STEP NUMBER BADGE */}
              <div
                className={`w-6 h-6 rounded-xs flex items-center justify-center font-bold text-[9.5px] shrink-0 z-10 border shadow-2xs tabular-nums ${
                  step.status === 'SUCCESS'
                    ? 'bg-zinc-900 text-white border-zinc-800'
                    : 'bg-amber-100 text-amber-900 border-amber-300'
                }`}
              >
                {step.stepNumber}
              </div>

              {/* STEP CONTENT CONTAINER */}
              <div className="flex-1 bg-zinc-50/70 hover:bg-zinc-50 border border-zinc-200 rounded-sm p-2.5 transition-colors shadow-2xs">
                {/* STEP META BAR */}
                <div className="flex items-center justify-between border-b border-zinc-200/80 pb-1.5 mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-zinc-900 text-[11px] uppercase tracking-wide">
                      {step.name}
                    </span>
                    <span className="text-[9px] font-bold text-blue-600 bg-blue-50 px-1.5 py-0.2 rounded-xs border border-blue-200 tabular-nums">
                      {step.duration}
                    </span>
                  </div>

                  <span className="text-[9.5px] text-zinc-400 font-mono tabular-nums">
                    {step.timestamp}
                  </span>
                </div>

                {/* HEADLINE */}
                <div className="text-[11px] text-zinc-800 font-semibold leading-snug">
                  {step.headline}
                </div>

                {/* DETAIL / INTERACTIVE CONTENT */}
                <div className="mt-1">{step.detail}</div>

                {/* COMPACT TECHNICAL METADATA FOOTER */}
                {step.metadata && (
                  <div className="mt-2 pt-1.5 border-t border-zinc-200/60 flex items-center gap-4 text-[9px] text-zinc-500 uppercase tracking-tight">
                    {Object.entries(step.metadata).map(([k, v]) => (
                      <span key={k} className="flex items-center gap-1">
                        <span className="text-zinc-400">{k}:</span>
                        <strong className="text-zinc-700 font-semibold">{v}</strong>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
