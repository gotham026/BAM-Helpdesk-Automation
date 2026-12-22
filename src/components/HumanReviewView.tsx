import React, { useState, useEffect, useCallback } from 'react';
import { HumanReviewRecord, TicketIntent } from '../types';
import {
  Check,
  X,
  Edit3,
  AlertTriangle,
  UserCheck,
  Bot,
  Database,
  ChevronLeft,
  ChevronRight,
  Info,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { ConfirmModal } from './ConfirmModal';
import { CopyButton } from './CopyButton';
import { useToast } from '../context/ToastContext';
import { useKeyboardShortcuts } from '../context/KeyboardShortcutContext';

interface HumanReviewViewProps {
  reviews: HumanReviewRecord[];
  onSubmitAction: (
    reviewId: number,
    action: 'APPROVED' | 'REJECTED' | 'CORRECTED',
    correctedIntent?: TicketIntent,
    notes?: string
  ) => Promise<void> | void;
  onSelectEntity?: (type: 'TRIP' | 'PART' | 'POLICY' | 'TICKET', id: string | number) => void;
}

export const HumanReviewView: React.FC<HumanReviewViewProps> = ({
  reviews,
  onSubmitAction,
  onSelectEntity,
}) => {
  const pendingReviews = reviews.filter((r) => r.status === 'PENDING');
  const [selectedReviewId, setSelectedReviewId] = useState<number | null>(
    pendingReviews[0]?.id || null
  );
  const [reviewNotes, setReviewNotes] = useState('');
  const [showRejectConfirm, setShowRejectConfirm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { showToast } = useToast();

  // Find currently selected review
  const currentIndex = pendingReviews.findIndex((r) => r.id === selectedReviewId);
  const selectedReview = currentIndex >= 0 ? pendingReviews[currentIndex] : pendingReviews[0] || null;

  const [correctedIntent, setCorrectedIntent] = useState<TicketIntent>(
    selectedReview?.aiIntent || TicketIntent.PART_INSTALLATION
  );

  useEffect(() => {
    if (selectedReview) {
      setCorrectedIntent(selectedReview.aiIntent || TicketIntent.PART_INSTALLATION);
      setReviewNotes('');
    }
  }, [selectedReview?.id]);

  // Sync selected review if current review disappears after resolution
  useEffect(() => {
    if (!selectedReview && pendingReviews.length > 0) {
      setSelectedReviewId(pendingReviews[0].id);
    }
  }, [pendingReviews.length]);

  const totalCount = pendingReviews.length;
  const currentNum = currentIndex >= 0 ? currentIndex + 1 : totalCount > 0 ? 1 : 0;

  // Next and Previous navigation
  const handleNext = useCallback(() => {
    if (currentIndex < pendingReviews.length - 1) {
      setSelectedReviewId(pendingReviews[currentIndex + 1].id);
    }
  }, [currentIndex, pendingReviews]);

  const handlePrev = useCallback(() => {
    if (currentIndex > 0) {
      setSelectedReviewId(pendingReviews[currentIndex - 1].id);
    }
  }, [currentIndex, pendingReviews]);

  // Global keyboard shortcuts: J / ArrowDown (next), K / ArrowUp (prev), Enter (approve/execute), Escape (cancel modal)
  useKeyboardShortcuts(
    {
      id: 'human-review-navigation',
      priority: 10,
      onNext: handleNext,
      onPrev: handlePrev,
      onSelect: () => {
        if (showRejectConfirm) {
          handleConfirmReject();
        } else if (selectedReview && !isSubmitting) {
          handleApprove();
        }
      },
      onEscape: () => {
        if (showRejectConfirm) {
          setShowRejectConfirm(false);
          return true;
        }
        return false;
      },
    },
    [handleNext, handlePrev, showRejectConfirm, selectedReview, isSubmitting]
  );

  // Move to next ticket in queue automatically after approval/rejection/correction
  const advanceToNextTicket = () => {
    if (pendingReviews.length > 1) {
      // Pick next index, or wrap to previous
      const nextIndex = currentIndex < pendingReviews.length - 1 ? currentIndex + 1 : Math.max(0, currentIndex - 1);
      setSelectedReviewId(pendingReviews[nextIndex].id);
    } else {
      setSelectedReviewId(null);
    }
  };

  const isIntentDirty = selectedReview && correctedIntent !== selectedReview.aiIntent;
  const isDirty = isIntentDirty || reviewNotes.trim().length > 0;

  const handleApprove = async () => {
    if (!selectedReview) return;
    setIsSubmitting(true);
    const reviewId = selectedReview.id;
    try {
      await onSubmitAction(reviewId, 'APPROVED', undefined, reviewNotes);
      showToast(`HD-R${reviewId} approved & queued for execution`, 'success');
      advanceToNextTicket();
    } catch {
      showToast(`Failed to approve review HD-R${reviewId}`, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCorrectAndExecute = async () => {
    if (!selectedReview) return;
    setIsSubmitting(true);
    const reviewId = selectedReview.id;
    try {
      await onSubmitAction(reviewId, 'CORRECTED', correctedIntent, reviewNotes);
      showToast(`Override applied to HD-R${reviewId} & executed`, 'success');
      advanceToNextTicket();
    } catch {
      showToast(`Failed to apply override`, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmReject = async () => {
    if (!selectedReview) return;
    setIsSubmitting(true);
    const reviewId = selectedReview.id;
    try {
      await onSubmitAction(reviewId, 'REJECTED', undefined, reviewNotes);
      showToast(`Ticket HD-R${reviewId} permanently rejected`, 'warning');
      setShowRejectConfirm(false);
      advanceToNextTicket();
    } catch {
      showToast(`Failed to reject ticket`, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="h-full flex flex-col bg-[#e5e5e5] overflow-hidden font-mono text-[11px] select-none">
      
      {/* 1. TOP OPERATOR HEADER STRIP WITH STEP COUNTER & SHORTCUTS */}
      <div className="bg-[#18181b] border-b border-zinc-800 px-5 py-2 flex items-center justify-between shrink-0 shadow-xs text-zinc-300">
        <div className="flex items-center gap-3">
          <UserCheck className="w-4 h-4 text-amber-400" />
          <span className="font-bold text-white text-[12px] uppercase tracking-wider">
            DECISION DESK — EXCEPTION RESOLUTION & AUDIT
          </span>
          <span className="text-[10px] bg-amber-950 text-amber-400 px-2 py-0.5 rounded-sm border border-amber-800 font-bold tabular-nums">
            {pendingReviews.length} PENDING IN QUEUE
          </span>
        </div>

        {/* STEP COUNTER & RAPID NAVIGATION CONTROLS */}
        <div className="flex items-center gap-4">
          {totalCount > 0 && (
            <div className="flex items-center gap-2 bg-[#09090b] border border-zinc-700 px-3 py-1 rounded-sm text-[10px]">
              <span className="text-zinc-400 font-bold">ITEM:</span>
              <span className="font-mono font-bold text-amber-400 tabular-nums">
                {currentNum} OF {totalCount}
              </span>
              <div className="h-3 w-px bg-zinc-700 mx-1" />
              <button
                type="button"
                disabled={currentIndex <= 0}
                onClick={handlePrev}
                className="hover:text-white disabled:opacity-30 disabled:pointer-events-none p-0.5 flex items-center gap-0.5 cursor-pointer"
                title="Previous Exception (K)"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <kbd className="text-[9px] bg-zinc-800 px-1 rounded border border-zinc-700">K</kbd>
              </button>
              <button
                type="button"
                disabled={currentIndex >= totalCount - 1}
                onClick={handleNext}
                className="hover:text-white disabled:opacity-30 disabled:pointer-events-none p-0.5 flex items-center gap-0.5 cursor-pointer"
                title="Next Exception (J)"
              >
                <kbd className="text-[9px] bg-zinc-800 px-1 rounded border border-zinc-700">J</kbd>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="text-[10px] text-zinc-400 hidden sm:block">
            STATION: <span className="text-zinc-200 font-bold">OPERATIONS DESK 01</span>
          </div>
        </div>
      </div>

      {/* 2. 3-PANE WORKSPACE: QUEUE | CONTEXT & PROPOSAL | OPERATOR DECISION */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* PANE 1: EXCEPTION QUEUE (LEFT 300px) */}
        <div className="w-[300px] bg-white border-r border-zinc-300 flex flex-col shrink-0 shadow-xs">
          <div className="px-3.5 py-2 bg-zinc-100 border-b border-zinc-200 flex items-center justify-between text-[9.5px] text-zinc-500 uppercase font-semibold tracking-wider">
            <span>PENDING QUEUE ({pendingReviews.length})</span>
            <span>NAV: J / K</span>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-zinc-200">
            {pendingReviews.length === 0 ? (
              <div className="p-8 text-center text-zinc-500 space-y-2">
                <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto" />
                <div className="font-bold text-zinc-700 text-[12px]">ALL EXCEPTIONS RESOLVED</div>
                <div className="text-zinc-500 font-sans text-[11px] leading-relaxed">
                  All eligible inbound tickets have been processed automatically by policy rules.
                </div>
              </div>
            ) : (
              pendingReviews.map((r, idx) => {
                const isSelected = selectedReview?.id === r.id;
                return (
                  <div
                    key={r.id}
                    onClick={() => setSelectedReviewId(r.id)}
                    className={`p-3 cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-amber-50/80 border-l-[3px] border-l-amber-500'
                        : 'hover:bg-zinc-50 border-l-[3px] border-l-transparent'
                    }`}
                  >
                    <div className="flex justify-between items-center mb-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[9px] text-zinc-400 font-mono">#{idx + 1}</span>
                        <span className="font-bold text-zinc-900 text-[11px] tabular-nums">HD-R{r.id}</span>
                      </div>
                      <StatusBadge status="REVIEW REQUIRED" size="sm" />
                    </div>
                    <div className="text-zinc-800 text-[11px] font-sans truncate mb-1.5 font-medium">
                      {r.originalTicketTitle}
                    </div>
                    <div className="flex items-center justify-between text-[9.5px] text-zinc-500">
                      <span>CONF: {((r.aiConfidence || 0.71) * 100).toFixed(1)}%</span>
                      <span className="text-red-700 font-bold">{r.reason.split('_')[0]}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* PANE 2: CURRENT TICKET CONTEXT & PROPOSAL (CENTER) */}
        <div className="flex-1 bg-[#f4f4f5] p-5 overflow-y-auto space-y-4">
          {selectedReview ? (
            <>
              {/* REASON FOR REVIEW PROMINENT BANNER */}
              <div className="bg-amber-50/80 border border-amber-300 rounded-sm p-3.5 shadow-xs space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-amber-900 font-bold text-[11.5px] uppercase tracking-wide">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>EXCEPTION TRIGGER: {selectedReview.reason}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CopyButton text={`HD-R${selectedReview.id}`} label="COPY ID" showToastOnCopy />
                    <span className="text-[9.5px] bg-amber-200/80 text-amber-900 font-bold px-2 py-0.5 rounded-xs border border-amber-300">
                      MANUAL INTERVENTION REQUIRED
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 bg-white/90 border border-amber-200 p-2.5 rounded-sm text-[10px]">
                  <div>
                    <div className="text-zinc-500 uppercase font-semibold">AI CONFIDENCE</div>
                    <div className="font-bold text-amber-800 text-[12px] tabular-nums">
                      {(selectedReview.aiConfidence * 100).toFixed(1)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-zinc-500 uppercase font-semibold">REQUIRED THRESHOLD</div>
                    <div className="font-bold text-zinc-800 text-[12px] tabular-nums">92.0%</div>
                  </div>
                  <div>
                    <div className="text-zinc-500 uppercase font-semibold">CONFIDENCE DEFICIT</div>
                    <div className="font-bold text-red-700 text-[12px] tabular-nums">
                      -{(92.0 - selectedReview.aiConfidence * 100).toFixed(1)}%
                    </div>
                  </div>
                </div>
              </div>

              {/* CURRENT TICKET PAYLOAD */}
              <div className="bg-white border border-zinc-300 rounded-sm p-4 shadow-xs space-y-2">
                <div className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Info className="w-3 h-3 text-zinc-500" />
                    <span>ORIGINAL INBOUND PAYLOAD</span>
                  </div>
                  <CopyButton text={selectedReview.originalTicketTitle} label="COPY TITLE" showToastOnCopy />
                </div>
                <div className="font-bold text-zinc-900 text-[13px]">
                  {selectedReview.originalTicketTitle}
                </div>
                <div className="text-zinc-700 font-sans text-[11.5px] leading-relaxed whitespace-pre-wrap bg-zinc-50 p-3 rounded-sm border border-zinc-200">
                  {selectedReview.originalTicketDescription}
                </div>
              </div>

              {/* AI PROPOSAL & ENTITY RESOLUTION */}
              <div className="grid grid-cols-2 gap-4">
                {/* AI PROPOSAL */}
                <div className="bg-white border border-zinc-300 rounded-sm p-3.5 shadow-xs space-y-2">
                  <div className="text-[9px] font-bold text-purple-700 uppercase tracking-widest flex items-center gap-1">
                    <Bot className="w-3.5 h-3.5" /> AI INFERENCE PROPOSAL
                  </div>
                  <div className="bg-purple-50/60 border border-purple-200 p-2.5 rounded-sm space-y-1.5 text-[10.5px]">
                    <div className="flex justify-between">
                      <span className="text-zinc-600">INFERRED INTENT:</span>
                      <span className="font-bold text-purple-900">{selectedReview.aiIntent}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-600">SCORE:</span>
                      <span className="font-bold text-amber-700 tabular-nums">
                        {(selectedReview.aiConfidence * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-600">REQUESTED ACTION:</span>
                      <span className="font-bold text-blue-700">
                        {selectedReview.extractedEntities?.requestedAction ||
                          (selectedReview.aiIntent === 'PART_INSTALLATION' ? 'INSTALL_PART' : selectedReview.aiIntent)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* SYSTEM CONTEXT */}
                <div className="bg-white border border-zinc-300 rounded-sm p-3.5 shadow-xs space-y-2">
                  <div className="text-[9px] font-bold text-blue-700 uppercase tracking-widest flex items-center gap-1">
                    <Database className="w-3.5 h-3.5" /> FLEET CONTEXT CHECK
                  </div>
                  <div className="bg-zinc-50 border border-zinc-200 p-2.5 rounded-sm space-y-2 text-[10.5px]">
                    <div className="flex justify-between items-center">
                      <span className="text-zinc-600">TRIP STATUS:</span>
                      {selectedReview.extractedEntities?.tripId ? (
                        <button
                          onClick={() => onSelectEntity?.('TRIP', selectedReview.extractedEntities.tripId!)}
                          className="font-bold text-blue-700 hover:underline cursor-pointer"
                        >
                          TRIP #{selectedReview.extractedEntities.tripId}
                        </button>
                      ) : (
                        <span className="text-zinc-500 italic">Trip not identified</span>
                      )}
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-zinc-600">PART AVAILABILITY:</span>
                      {selectedReview.extractedEntities?.partNumber ||
                      selectedReview.extractedEntities?.partCode ||
                      selectedReview.extractedEntities?.partName ? (
                        <button
                          onClick={() =>
                            onSelectEntity?.(
                              'PART',
                              selectedReview.extractedEntities.partNumber ||
                                selectedReview.extractedEntities.partCode ||
                                selectedReview.extractedEntities.partName!
                            )
                          }
                          className="font-bold text-amber-700 hover:underline cursor-pointer"
                        >
                          PART {selectedReview.extractedEntities.partNumber ||
                            selectedReview.extractedEntities.partCode ||
                            selectedReview.extractedEntities.partName}
                        </button>
                      ) : (
                        <span className="text-zinc-500 italic">Part not identified</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="text-zinc-400 italic flex items-center justify-center h-full">
              NO EXCEPTION TICKET SELECTED
            </div>
          )}
        </div>

        {/* PANE 3: OPERATOR DECISION & PERSISTENT ACTION CONTROLS (RIGHT 340px) */}
        <div className="w-[340px] bg-white border-l border-zinc-300 flex flex-col shrink-0 shadow-xs">
          <div className="px-4 py-2.5 bg-zinc-100 border-b border-zinc-200 flex items-center justify-between text-[9.5px] text-zinc-500 uppercase font-semibold tracking-wider">
            <span>OPERATOR RESOLUTION MATRIX</span>
            {isDirty && (
              <span className="text-blue-600 font-bold text-[9px] bg-blue-50 px-1.5 py-0.2 rounded border border-blue-200">
                MODIFIED
              </span>
            )}
          </div>

          {selectedReview ? (
            <div className="p-4 flex-1 flex flex-col justify-between space-y-4 overflow-y-auto">
              <div className="space-y-4">
                {/* CORRECT INTENT */}
                <div>
                  <label className="block text-[9px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5">
                    INTENT CLASSIFICATION OVERRIDE
                  </label>
                  <select
                    value={correctedIntent}
                    onChange={(e) => setCorrectedIntent(e.target.value as TicketIntent)}
                    className="w-full bg-zinc-50 border border-zinc-300 rounded-sm p-2 text-zinc-900 font-bold outline-none focus:border-blue-500 text-[11px] cursor-pointer"
                  >
                    {Object.values(TicketIntent).map((i) => (
                      <option key={i} value={i}>
                        {i}
                      </option>
                    ))}
                  </select>
                  {isIntentDirty && (
                    <div className="text-[9.5px] text-amber-700 font-bold mt-1">
                      Overriding from {selectedReview.aiIntent} to {correctedIntent}
                    </div>
                  )}
                </div>

                {/* OPERATOR NOTES */}
                <div>
                  <label className="block text-[9px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5">
                    OPERATOR AUDIT JUSTIFICATION
                  </label>
                  <textarea
                    rows={4}
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    placeholder="Enter resolution reasoning for forensic audit log..."
                    className="w-full bg-zinc-50 border border-zinc-300 rounded-sm p-2.5 text-zinc-900 outline-none focus:border-blue-500 text-[11px] resize-none font-sans"
                  />
                </div>
              </div>

              {/* PERSISTENT DECISION BUTTONS BAR WITH CLEAR SAFETY AND FEEDBACK */}
              <div className="space-y-2 pt-3 border-t border-zinc-200">
                {/* PRIMARY: APPROVE & EXECUTE */}
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleApprove}
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-sm text-[11px] font-bold tracking-wider flex items-center justify-center gap-2 shadow-xs transition-colors uppercase cursor-pointer"
                >
                  <Check className="w-4 h-4" /> {isSubmitting ? 'PROCESSING...' : 'APPROVE & EXECUTE'}
                </button>

                {/* SECONDARY: APPLY CORRECTION */}
                <button
                  type="button"
                  disabled={isSubmitting || !isIntentDirty}
                  onClick={handleCorrectAndExecute}
                  className="w-full py-2 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 disabled:pointer-events-none text-white rounded-sm text-[10px] font-bold tracking-wider flex items-center justify-center gap-2 shadow-xs transition-colors uppercase cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" /> APPLY OVERRIDE &amp; EXECUTE
                </button>

                {/* DANGER: REJECT TICKET (REQUIRES CONFIRMATION) */}
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setShowRejectConfirm(true)}
                  className="w-full py-2 bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-700 rounded-sm text-[10px] font-bold tracking-wider flex items-center justify-center gap-2 transition-colors uppercase cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" /> REJECT TICKET...
                </button>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-zinc-400 italic">
              SELECT EXCEPTION ITEM TO ACT
            </div>
          )}
        </div>

      </div>

      {/* REJECT CONFIRMATION MODAL */}
      <ConfirmModal
        isOpen={showRejectConfirm}
        title="REJECT INBOUND TICKET?"
        description={`Are you sure you want to reject ticket HD-R${selectedReview?.id}? This will terminate automated processing and mark the ticket as permanently REJECTED in the database.`}
        confirmLabel="CONFIRM REJECTION"
        cancelLabel="CANCEL"
        variant="danger"
        onConfirm={handleConfirmReject}
        onCancel={() => setShowRejectConfirm(false)}
      />
    </div>
  );
};
