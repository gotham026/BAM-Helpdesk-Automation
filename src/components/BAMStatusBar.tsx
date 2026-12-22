import React from 'react';
import { BamTicket, TicketProcessing, AiDecisionRecord, ProcessingStatus, SystemMode } from '../types';
import { CopyButton } from './CopyButton';

interface BAMStatusBarProps {
  ticket?: BamTicket | null;
  processing?: TicketProcessing | null;
  decision?: AiDecisionRecord | null;
  systemMode?: SystemMode;
  onOpenDetails?: (ticketId: number) => void;
}

export const BAMStatusBar: React.FC<BAMStatusBarProps> = ({
  ticket,
  processing,
  decision,
  systemMode,
  onOpenDetails,
}) => {
  const ticketNumber = ticket ? `HD-${ticket.id}` : 'Not available';
  const status = processing?.status || (ticket ? ticket.status : 'Not available');
  const entryDate = ticket?.createdAt
    ? new Date(ticket.createdAt).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Not available';
  const confidence =
    decision?.confidence !== undefined ? `${(decision.confidence * 100).toFixed(1)}%` : 'Not available';
  const processingTime = processing?.durationMs
    ? `${(processing.durationMs / 1000).toFixed(2)}s`
    : processing?.completedAt && processing?.processingStartedAt
    ? `${((new Date(processing.completedAt).getTime() - new Date(processing.processingStartedAt).getTime()) / 1000).toFixed(2)}s`
    : 'Not available';
  const currentAction = decision?.requestedAction || (ticket ? 'Analyzing' : 'Not available');
  const rawTrip = decision?.entities?.tripId;
  const tripNumber = rawTrip ? `#${rawTrip}` : 'Trip not identified';
  const rawPart =
    decision?.entities?.partNumber ||
    decision?.entities?.partCode ||
    decision?.entities?.partName ||
    decision?.entities?.partId;
  const partNumber = rawPart || 'Part not identified';

  return (
    <div className="bg-[#4D5D94] text-white px-4 py-1.5 flex items-center justify-between border-b border-[#3b4772] text-[11px] font-sans shadow-xs shrink-0 select-none">
      
      {/* LEFT: PRIMARY TICKET KEY-VALUE PAIRS */}
      <div className="flex items-center gap-6 overflow-x-auto text-[11px]">
        
        {/* TICKET NUMBER */}
        <div className="flex items-center gap-1.5">
          <span className="text-white/70 font-normal">Ticket Number:</span>
          {ticket ? (
            <>
              <button
                onClick={() => onOpenDetails?.(ticket.id)}
                className="font-bold text-white hover:underline cursor-pointer flex items-center gap-1"
                title="Inspect Ticket Details"
              >
                <span>{ticketNumber}</span>
              </button>
              <CopyButton text={ticketNumber} iconOnly />
            </>
          ) : (
            <span className="text-white/80 italic">{ticketNumber}</span>
          )}
        </div>

        <div className="h-3.5 w-px bg-white/20" />

        {/* STATUS */}
        <div className="flex items-center gap-1.5">
          <span className="text-white/70 font-normal">Status:</span>
          <span
            className={`font-bold px-1.5 py-0.2 rounded-[2px] text-[10px] ${
              status === ProcessingStatus.COMPLETED || status === ProcessingStatus.AUTO_APPROVED
                ? 'bg-emerald-700/80 text-white'
                : status === ProcessingStatus.HUMAN_REVIEW
                ? 'bg-amber-600 text-white'
                : status === ProcessingStatus.FAILED
                ? 'bg-rose-700 text-white'
                : status === 'Not available'
                ? 'bg-white/10 text-white/70'
                : 'bg-blue-800 text-white'
            }`}
          >
            {status}
          </span>
        </div>

        {ticket?.priority && (
          <>
            <div className="h-3.5 w-px bg-white/20" />
            <div className="flex items-center gap-1.5">
              <span className="text-white/70 font-normal">Priority:</span>
              <span
                className={`font-bold px-1.5 py-0.2 rounded-[2px] text-[9.5px] uppercase ${
                  ticket.priority === 'Critical'
                    ? 'bg-rose-700 text-white'
                    : ticket.priority === 'High'
                    ? 'bg-orange-600 text-white'
                    : ticket.priority === 'Medium'
                    ? 'bg-amber-600 text-white'
                    : 'bg-emerald-700 text-white'
                }`}
              >
                {ticket.priority}
              </span>
            </div>
          </>
        )}

        <div className="h-3.5 w-px bg-white/20" />

        {/* ENTRY DATE */}
        <div className="flex items-center gap-1.5">
          <span className="text-white/70 font-normal">Entry Date:</span>
          <span className="font-semibold text-white">{entryDate}</span>
        </div>

        <div className="h-3.5 w-px bg-white/20" />

        {/* AI CONFIDENCE */}
        <div className="flex items-center gap-1.5">
          <span className="text-white/70 font-normal">AI Confidence:</span>
          <span className="font-bold text-white tabular-nums bg-white/10 px-1 rounded-[2px]">
            {confidence}
          </span>
        </div>

        <div className="h-3.5 w-px bg-white/20" />

        {/* PROCESSING TIME */}
        <div className="flex items-center gap-1.5">
          <span className="text-white/70 font-normal">Processing Time:</span>
          <span className="font-mono text-white/90 tabular-nums">{processingTime}</span>
        </div>

        <div className="h-3.5 w-px bg-white/20" />

        {/* CURRENT ACTION */}
        <div className="flex items-center gap-1.5">
          <span className="text-white/70 font-normal">Current Action:</span>
          <span className="font-bold text-amber-200">{currentAction}</span>
        </div>

      </div>

      {/* RIGHT: ENTITY SUMMARY CHIPS */}
      <div className="hidden lg:flex items-center gap-3 text-[10.5px]">
        <div className="flex items-center gap-1 text-white/90">
          <span className="text-white/60">Trip:</span>
          <span className={`font-bold ${rawTrip ? 'text-white' : 'text-white/70 italic'}`}>{tripNumber}</span>
        </div>
        <span className="text-white/40">/</span>
        <div className="flex items-center gap-1 text-white/90">
          <span className="text-white/60">Part:</span>
          <span className={`font-bold ${rawPart ? 'text-amber-200' : 'text-white/70 italic'}`}>{partNumber}</span>
        </div>
      </div>

    </div>
  );
};
