import React from 'react';
import {
  Zap,
  CheckCircle2,
  XCircle,
  UserCheck,
  RotateCcw,
  MapPin,
  Wrench,
  ShieldCheck,
  Activity,
  FileText,
  Cpu,
  RefreshCw,
  SlidersHorizontal,
  Plus,
} from 'lucide-react';

interface ActionToolbarProps {
  onProcessTicket?: () => void;
  onApprove?: () => void;
  onReject?: () => void;
  onSendToReview?: () => void;
  onRetryAction?: () => void;
  onViewTrip?: () => void;
  onViewPart?: () => void;
  onNavigateTab: (tab: string) => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  selectedTicketId?: number | null;
  currentTab: string;
}

export const ActionToolbar: React.FC<ActionToolbarProps> = ({
  onProcessTicket,
  onApprove,
  onReject,
  onSendToReview,
  onRetryAction,
  onViewTrip,
  onViewPart,
  onNavigateTab,
  onRefresh,
  isRefreshing = false,
  selectedTicketId,
  currentTab,
}) => {
  return (
    <div className="bg-[#f2f4f8] border-b border-zinc-300 px-3 py-1 flex items-center gap-1.5 overflow-x-auto shrink-0 select-none shadow-2xs font-sans">
      
      {/* 1. PROCESS TICKET */}
      <button
        onClick={onProcessTicket}
        className="flex flex-col items-center justify-center min-w-[66px] h-[50px] px-1.5 py-1 bg-white border border-[#4D5D94] rounded-[2px] hover:bg-[#eef2fa] active:bg-[#dce4f6] text-[#4D5D94] transition-colors cursor-pointer text-center group shadow-xs shrink-0"
        title={selectedTicketId ? `Process HD-${selectedTicketId}` : 'Process active ticket'}
      >
        <Zap className="w-4 h-4 text-[#4D5D94] mb-0.5 group-hover:scale-105 transition-transform shrink-0" />
        <span className="text-[10px] font-semibold text-zinc-800 leading-tight whitespace-nowrap">
          Process Ticket
        </span>
      </button>

      {/* 2. APPROVE */}
      <button
        onClick={onApprove}
        className="flex flex-col items-center justify-center min-w-[66px] h-[50px] px-1.5 py-1 bg-white border border-[#4D5D94] rounded-[2px] hover:bg-[#eef2fa] active:bg-[#dce4f6] text-[#4D5D94] transition-colors cursor-pointer text-center group shadow-xs shrink-0"
        title="Approve Ticket or Review Decision"
      >
        <CheckCircle2 className="w-4 h-4 text-[#4D5D94] mb-0.5 group-hover:scale-105 transition-transform shrink-0" />
        <span className="text-[10px] font-semibold text-zinc-800 leading-tight whitespace-nowrap">
          Approve
        </span>
      </button>

      {/* 3. REJECT */}
      <button
        onClick={onReject}
        className="flex flex-col items-center justify-center min-w-[66px] h-[50px] px-1.5 py-1 bg-white border border-[#4D5D94] rounded-[2px] hover:bg-[#eef2fa] active:bg-[#dce4f6] text-[#4D5D94] transition-colors cursor-pointer text-center group shadow-xs shrink-0"
        title="Reject Ticket or Request"
      >
        <XCircle className="w-4 h-4 text-[#4D5D94] mb-0.5 group-hover:scale-105 transition-transform shrink-0" />
        <span className="text-[10px] font-semibold text-zinc-800 leading-tight whitespace-nowrap">
          Reject
        </span>
      </button>

      {/* 4. SEND TO REVIEW */}
      <button
        onClick={() => {
          if (onSendToReview) onSendToReview();
          else onNavigateTab('human-review');
        }}
        className={`flex flex-col items-center justify-center min-w-[66px] h-[50px] px-1.5 py-1 bg-white border border-[#4D5D94] rounded-[2px] hover:bg-[#eef2fa] active:bg-[#dce4f6] text-[#4D5D94] transition-colors cursor-pointer text-center group shadow-xs shrink-0 ${
          currentTab === 'human-review' ? 'ring-2 ring-[#4D5D94] bg-[#eef2fa]' : ''
        }`}
        title="Route ticket to Human Review Queue"
      >
        <UserCheck className="w-4 h-4 text-[#4D5D94] mb-0.5 group-hover:scale-105 transition-transform shrink-0" />
        <span className="text-[10px] font-semibold text-zinc-800 leading-tight whitespace-nowrap">
          Send to Review
        </span>
      </button>

      {/* 5. RETRY ACTION */}
      <button
        onClick={onRetryAction}
        className="flex flex-col items-center justify-center min-w-[66px] h-[50px] px-1.5 py-1 bg-white border border-[#4D5D94] rounded-[2px] hover:bg-[#eef2fa] active:bg-[#dce4f6] text-[#4D5D94] transition-colors cursor-pointer text-center group shadow-xs shrink-0"
        title="Retry Failed Execution"
      >
        <RotateCcw className="w-4 h-4 text-[#4D5D94] mb-0.5 group-hover:scale-105 transition-transform shrink-0" />
        <span className="text-[10px] font-semibold text-zinc-800 leading-tight whitespace-nowrap">
          Retry Action
        </span>
      </button>

      <div className="h-9 w-px bg-zinc-300 mx-1 shrink-0" />

      {/* 6. VIEW TRIP */}
      <button
        onClick={onViewTrip}
        className="flex flex-col items-center justify-center min-w-[66px] h-[50px] px-1.5 py-1 bg-white border border-[#4D5D94] rounded-[2px] hover:bg-[#eef2fa] active:bg-[#dce4f6] text-[#4D5D94] transition-colors cursor-pointer text-center group shadow-xs shrink-0"
        title="Inspect Associated Trip"
      >
        <MapPin className="w-4 h-4 text-[#4D5D94] mb-0.5 group-hover:scale-105 transition-transform shrink-0" />
        <span className="text-[10px] font-semibold text-zinc-800 leading-tight whitespace-nowrap">
          View Trip
        </span>
      </button>

      {/* 7. VIEW PART */}
      <button
        onClick={onViewPart}
        className="flex flex-col items-center justify-center min-w-[66px] h-[50px] px-1.5 py-1 bg-white border border-[#4D5D94] rounded-[2px] hover:bg-[#eef2fa] active:bg-[#dce4f6] text-[#4D5D94] transition-colors cursor-pointer text-center group shadow-xs shrink-0"
        title="Inspect Mounted Part"
      >
        <Wrench className="w-4 h-4 text-[#4D5D94] mb-0.5 group-hover:scale-105 transition-transform shrink-0" />
        <span className="text-[10px] font-semibold text-zinc-800 leading-tight whitespace-nowrap">
          View Part
        </span>
      </button>

      <div className="h-9 w-px bg-zinc-300 mx-1 shrink-0" />

      {/* 8. AUTOMATION RULE */}
      <button
        onClick={() => onNavigateTab('rules')}
        className={`flex flex-col items-center justify-center min-w-[66px] h-[50px] px-1.5 py-1 bg-white border border-[#4D5D94] rounded-[2px] hover:bg-[#eef2fa] active:bg-[#dce4f6] text-[#4D5D94] transition-colors cursor-pointer text-center group shadow-xs shrink-0 ${
          currentTab === 'rules' ? 'ring-2 ring-[#4D5D94] bg-[#eef2fa]' : ''
        }`}
        title="View Policy Rules"
      >
        <ShieldCheck className="w-4 h-4 text-[#4D5D94] mb-0.5 group-hover:scale-105 transition-transform shrink-0" />
        <span className="text-[10px] font-semibold text-zinc-800 leading-tight whitespace-nowrap">
          Automation Rule
        </span>
      </button>

      {/* 9. EXECUTION HISTORY */}
      <button
        onClick={() => onNavigateTab('executions')}
        className={`flex flex-col items-center justify-center min-w-[66px] h-[50px] px-1.5 py-1 bg-white border border-[#4D5D94] rounded-[2px] hover:bg-[#eef2fa] active:bg-[#dce4f6] text-[#4D5D94] transition-colors cursor-pointer text-center group shadow-xs shrink-0 ${
          currentTab === 'executions' ? 'ring-2 ring-[#4D5D94] bg-[#eef2fa]' : ''
        }`}
        title="Execution Transaction History"
      >
        <Activity className="w-4 h-4 text-[#4D5D94] mb-0.5 group-hover:scale-105 transition-transform shrink-0" />
        <span className="text-[10px] font-semibold text-zinc-800 leading-tight whitespace-nowrap">
          Execution History
        </span>
      </button>

      {/* 10. AUDIT TRAIL */}
      <button
        onClick={() => onNavigateTab('audit')}
        className={`flex flex-col items-center justify-center min-w-[66px] h-[50px] px-1.5 py-1 bg-white border border-[#4D5D94] rounded-[2px] hover:bg-[#eef2fa] active:bg-[#dce4f6] text-[#4D5D94] transition-colors cursor-pointer text-center group shadow-xs shrink-0 ${
          currentTab === 'audit' ? 'ring-2 ring-[#4D5D94] bg-[#eef2fa]' : ''
        }`}
        title="Forensic Audit Trail Logs"
      >
        <FileText className="w-4 h-4 text-[#4D5D94] mb-0.5 group-hover:scale-105 transition-transform shrink-0" />
        <span className="text-[10px] font-semibold text-zinc-800 leading-tight whitespace-nowrap">
          Audit Trail
        </span>
      </button>

      {/* 11. AI ANALYSIS */}
      <button
        onClick={() => onNavigateTab('playground')}
        className={`flex flex-col items-center justify-center min-w-[66px] h-[50px] px-1.5 py-1 bg-white border border-[#4D5D94] rounded-[2px] hover:bg-[#eef2fa] active:bg-[#dce4f6] text-[#4D5D94] transition-colors cursor-pointer text-center group shadow-xs shrink-0 ${
          currentTab === 'playground' ? 'ring-2 ring-[#4D5D94] bg-[#eef2fa]' : ''
        }`}
        title="Open AI Inference Sandbox"
      >
        <Cpu className="w-4 h-4 text-[#4D5D94] mb-0.5 group-hover:scale-105 transition-transform shrink-0" />
        <span className="text-[10px] font-semibold text-zinc-800 leading-tight whitespace-nowrap">
          AI Analysis
        </span>
      </button>

      {/* 12. REFRESH */}
      <button
        onClick={onRefresh}
        disabled={isRefreshing}
        className="flex flex-col items-center justify-center min-w-[66px] h-[50px] px-1.5 py-1 bg-white border border-[#4D5D94] rounded-[2px] hover:bg-[#eef2fa] active:bg-[#dce4f6] text-[#4D5D94] transition-colors cursor-pointer text-center group shadow-xs shrink-0 disabled:opacity-50"
        title="Refresh Telemetry Data"
      >
        <RefreshCw className={`w-4 h-4 text-[#4D5D94] mb-0.5 group-hover:scale-105 transition-transform shrink-0 ${isRefreshing ? 'animate-spin' : ''}`} />
        <span className="text-[10px] font-semibold text-zinc-800 leading-tight whitespace-nowrap">
          Refresh
        </span>
      </button>

    </div>
  );
};
