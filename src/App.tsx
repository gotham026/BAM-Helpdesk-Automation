import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { TicketsView } from './components/TicketsView';
import { HumanReviewView } from './components/HumanReviewView';
import { RulesView } from './components/RulesView';
import { PlaygroundView } from './components/PlaygroundView';
import { AuditView } from './components/AuditView';
import { ExecutionsView } from './components/ExecutionsView';
import { FailedJobsView } from './components/FailedJobsView';
import { SettingsView } from './components/SettingsView';
import { CommandPalette } from './components/CommandPalette';
import { ContextInspector } from './components/ContextInspector';
import { TicketDetailModal } from './components/TicketDetailModal';
import { AuthGate } from './components/AuthGate';
import { ToastProvider, useToast } from './context/ToastContext';
import { KeyboardShortcutProvider, useKeyboardShortcuts } from './context/KeyboardShortcutContext';
import { auth, testConnection } from './lib/firebase';
import { apiFetch } from './lib/apiClient';
import {
  appendAuditLog,
  bulkUpdateTicketsPriority,
  checkIdempotencyExists,
  generateNumericId,
  loadDevSeedIntoFirestore,
  loadWorkspaceData,
  persistActionExecution,
  persistAiDecision,
  persistHumanReview,
  persistProcessingRecord,
  resetDevSeedWorkspace,
  resolveHumanReview,
  saveRuleUpdate,
  saveSystemMode,
  seedDefaultRules,
  updateTicketStatus,
  upsertTickets,
} from './lib/firestoreRepo';
import {
  SystemMode,
  DashboardStats,
  BamTicket,
  TicketProcessing,
  AiDecisionRecord,
  HumanReviewRecord,
  AutomationRule,
  AuditLogRecord,
  ActionExecutionRecord,
  TicketIntent,
  ContextEntity,
  TicketPriority,
  ProcessingStatus,
  ActorType,
  BamActionCode,
} from './types';

function computeDashboardStats(
  mode: SystemMode,
  tickets: BamTicket[],
  processings: TicketProcessing[],
  decisions: AiDecisionRecord[],
  reviews: HumanReviewRecord[],
  executions: ActionExecutionRecord[],
  auditLogs: AuditLogRecord[]
): DashboardStats {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const todayMs = startOfToday.getTime();

  const isToday = (iso?: string) => {
    if (!iso) return false;
    const ms = Date.parse(iso);
    return Number.isFinite(ms) && ms >= todayMs;
  };

  const ticketsDetectedToday = tickets.filter((t) => isToday(t.createdAt)).length;
  const ticketsProcessedToday = processings.filter(
    (p) => isToday(p.completedAt || p.classifiedAt || p.detectedAt)
  ).length;
  const autoApprovedTickets = processings.filter(
    (p) =>
      p.status === ProcessingStatus.APPROVED ||
      p.status === ProcessingStatus.COMPLETED ||
      p.status === ProcessingStatus.DRY_RUN_COMPLETED
  ).length;
  const humanReviewPending = reviews.filter((r) => r.status === 'PENDING').length;
  const successfullyExecuted = executions.filter(
    (e) => e.status === 'SUCCESS' || e.status === 'DRY_RUN_SIMULATED'
  ).length;
  const failedExecutions =
    executions.filter((e) => e.status === 'FAILED').length +
    processings.filter((p) => p.status === ProcessingStatus.FAILED).length;

  const terminalCount = autoApprovedTickets + humanReviewPending + processings.filter((p) => p.status === ProcessingStatus.FAILED).length;
  const automationSuccessRate =
    terminalCount > 0 ? Math.round((autoApprovedTickets / terminalCount) * 1000) / 10 : 0;

  const averageAiConfidence =
    decisions.length > 0
      ? Math.round(
          (decisions.reduce((sum, d) => sum + (Number.isFinite(d.confidence) ? d.confidence : 0), 0) /
            decisions.length) *
            1000
        ) / 10
      : 0;

  const timedProcessings = processings.filter(
    (p) => typeof p.durationMs === 'number' && Number.isFinite(p.durationMs) && p.durationMs > 0
  );
  const averageProcessingTimeMs =
    timedProcessings.length > 0
      ? Math.round(
          timedProcessings.reduce((sum, p) => sum + (p.durationMs || 0), 0) /
            timedProcessings.length
        )
      : 0;

  const apiErrorCount = auditLogs.filter(
    (l) => l.eventType === 'ERROR' || l.eventType === 'API_ERROR'
  ).length;

  return {
    mode,
    ticketsDetectedToday,
    ticketsProcessedToday,
    autoApprovedTickets,
    humanReviewPending,
    successfullyExecuted,
    failedExecutions,
    automationSuccessRate,
    averageAiConfidence,
    averageProcessingTimeMs,
    apiErrorCount,
    recentAuditLogs: auditLogs.slice(0, 12),
  };
}

function normalizeExternalTicket(raw: any, index: number): BamTicket | null {
  const id = Number(raw?.id ?? raw?.ticketId ?? raw?.bamTicketId);
  if (!Number.isInteger(id) || id < 1) return null;
  const rawPriority = String(raw?.priority || 'Medium');
  const priority: TicketPriority =
    rawPriority === 'Low' || rawPriority === 'Medium' || rawPriority === 'High' || rawPriority === 'Critical'
      ? rawPriority
      : 'Medium';
  return {
    id,
    title: String(raw?.title || raw?.subject || `Ticket ${id}`),
    description: String(raw?.description || raw?.body || ''),
    status: String(raw?.status || 'NEW'),
    priority,
    source: 'BAM_API',
    createdAt: typeof raw?.createdAt === 'string' && raw.createdAt ? raw.createdAt : new Date().toISOString(),
    createdBy: String(raw?.createdBy || raw?.reporter || raw?.requester || `BAM 3 Sync #${index + 1}`),
  };
}

function AppContent() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [systemMode, setSystemMode] = useState<SystemMode>(SystemMode.DRY_RUN);
  const [tickets, setTickets] = useState<BamTicket[]>([]);
  const [processings, setProcessings] = useState<TicketProcessing[]>([]);
  const [decisions, setDecisions] = useState<AiDecisionRecord[]>([]);
  const [humanReviews, setHumanReviews] = useState<HumanReviewRecord[]>([]);
  const [rules, setRules] = useState<AutomationRule[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [executions, setExecutions] = useState<ActionExecutionRecord[]>([]);
  const [isCmdOpen, setIsCmdOpen] = useState(false);
  const [activeEntity, setActiveEntity] = useState<ContextEntity | null>(null);
  const [investigatingTicketId, setInvestigatingTicketId] = useState<number | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Global Escape priority fallback: dismisses inspector, active modal, or command palette
  useKeyboardShortcuts(
    {
      id: 'app-global-escape',
      priority: 1,
      onEscape: () => {
        if (isCmdOpen) {
          setIsCmdOpen(false);
          return true;
        }
        if (investigatingTicketId !== null) {
          setInvestigatingTicketId(null);
          return true;
        }
        if (activeEntity !== null) {
          setActiveEntity(null);
          return true;
        }
        return false;
      },
    },
    [isCmdOpen, investigatingTicketId, activeEntity]
  );

  const refreshAllData = useCallback(async () => {
    if (!user || !user.emailVerified) return;
    setIsRefreshing(true);
    try {
      const [conn, snapshot] = await Promise.all([
        testConnection(),
        loadWorkspaceData(),
      ]);
      setIsOnline(conn.ok);
      setSystemMode(snapshot.mode);
      setRules(snapshot.rules);
      setTickets(snapshot.tickets);
      setProcessings(snapshot.processings);
      setDecisions(snapshot.decisions);
      setHumanReviews(snapshot.reviews);
      setExecutions(snapshot.executions);
      setAuditLogs(snapshot.auditLogs);
    } catch (err: any) {
      console.error('Failed to load Firestore workspace data:', err);
      setIsOnline(false);
      showToast(err?.message || 'Failed to load workspace data from Firestore', 'error', 4000);
    } finally {
      setIsRefreshing(false);
    }
  }, [user, showToast]);

  useEffect(() => {
    if (authReady && user && user.emailVerified) {
      refreshAllData();
    }
  }, [authReady, user, refreshAllData]);

  const ticketsData = useMemo(() => {
    return tickets.map((ticket) => {
      const processing = processings.find((p) => p.bamTicketId === ticket.id) || null;
      const decision = processing
        ? decisions.find((d) => d.ticketProcessingId === processing.id) || null
        : decisions.find((d) => d.bamTicketId === ticket.id) || null;
      return { ticket, processing, decision };
    });
  }, [tickets, processings, decisions]);

  const stats = useMemo(
    () =>
      computeDashboardStats(
        systemMode,
        tickets,
        processings,
        decisions,
        humanReviews,
        executions,
        auditLogs
      ),
    [systemMode, tickets, processings, decisions, humanReviews, executions, auditLogs]
  );

  const failedJobs = useMemo(
    () => processings.filter((p) => p.status === ProcessingStatus.FAILED),
    [processings]
  );

  const actorEmail = user?.email || user?.uid || 'unknown-operator';

  const handleSignOut = async () => {
    await signOut(auth);
    setTickets([]);
    setProcessings([]);
    setDecisions([]);
    setHumanReviews([]);
    setRules([]);
    setAuditLogs([]);
    setExecutions([]);
    setActiveEntity(null);
    setInvestigatingTicketId(null);
  };

  const handleModeChange = async (newMode: SystemMode) => {
    if (!user) return;
    try {
      await saveSystemMode(newMode, systemMode, user.uid, actorEmail);
      setSystemMode(newMode);
      if (newMode === SystemMode.LIVE) {
        showToast('LIVE DISPATCH ENGAGED: Auto-approved operations will call your BAM 3 API', 'warning', 4500);
      } else if (newMode === SystemMode.OFF) {
        showToast('Automation paused (OFF mode)', 'info', 2500);
      } else {
        showToast('Switched to DRY RUN simulation mode', 'info', 2500);
      }
      await refreshAllData();
    } catch (err: any) {
      console.error(err);
      showToast(err?.message || 'Failed to update automation mode', 'error');
    }
  };

  const handleUpdatePriority = async (ticketIds: number[], priority: TicketPriority) => {
    if (!user || ticketIds.length === 0) return;
    try {
      await bulkUpdateTicketsPriority(ticketIds, priority, user.uid, actorEmail);
      showToast(`Updated priority to ${priority} for ${ticketIds.length} ticket(s)`, 'success', 2500);
      await refreshAllData();
    } catch (err: any) {
      console.error(err);
      showToast(err?.message || 'Failed to update ticket priorities', 'error');
    }
  };

  const handleInitializeRules = async () => {
    if (!user) return;
    try {
      await seedDefaultRules(user.uid, actorEmail);
      showToast('Default automation policy rules initialized in Firestore', 'success');
      await refreshAllData();
    } catch (err: any) {
      console.error(err);
      showToast(err?.message || 'Failed to initialize default rules', 'error');
    }
  };

  const handleUpdateRule = async (updatedRule: AutomationRule) => {
    if (!user) throw new Error('You must be signed in to update rules.');
    await saveRuleUpdate(updatedRule, user.uid, actorEmail);
    await refreshAllData();
  };

  const handleSyncBamTickets = async () => {
    if (!user) return;
    try {
      const res = await apiFetch<{ configured: boolean; tickets: any[]; error?: string }>('/api/bam/tickets');
      const normalized = (res.tickets || [])
        .map((t, idx) => normalizeExternalTicket(t, idx))
        .filter((t): t is BamTicket => t !== null);
      if (normalized.length === 0) {
        showToast('BAM 3 API returned 0 valid tickets.', 'info', 3000);
        return;
      }
      const saved = await upsertTickets(normalized, 'BAM_API', user.uid, actorEmail);
      showToast(`Synced ${saved} ticket(s) from BAM 3 API into Firestore`, 'success', 3000);
      await refreshAllData();
    } catch (err: any) {
      console.error(err);
      showToast(err?.message || 'Failed to sync tickets from BAM 3 API', 'error', 4500);
    }
  };

  const handleLoadDevSeed = async () => {
    if (!user) return;
    try {
      const count = await loadDevSeedIntoFirestore(user.uid, actorEmail);
      showToast(`Loaded ${count} [DEV SEED] sample ticket(s) into Firestore`, 'info', 3500);
      await refreshAllData();
    } catch (err: any) {
      console.error(err);
      showToast(err?.message || 'Failed to load development seed fixtures', 'error', 4000);
    }
  };

  const handleResetDevSeed = async () => {
    if (!user) return;
    try {
      await resetDevSeedWorkspace(
        tickets,
        processings,
        decisions,
        humanReviews,
        executions,
        user.uid,
        actorEmail
      );
      showToast('Development seed fixtures reset to NEW', 'success', 3000);
      await refreshAllData();
    } catch (err: any) {
      console.error(err);
      showToast(err?.message || 'Failed to reset development seed fixtures', 'error', 4000);
    }
  };

  const handleProcessTicket = async (bamTicketId: number) => {
    if (!user) return;
    const ticket = tickets.find((t) => t.id === bamTicketId);
    if (!ticket) {
      showToast(`Ticket HD-${bamTicketId} not found`, 'error');
      return;
    }

    const startedMs = Date.now();
    const detectedAt = new Date(startedMs).toISOString();
    const procId = generateNumericId();
    const correlationId = `CORR-${bamTicketId}-${procId}`;

    if (systemMode === SystemMode.OFF) {
      const pausedProc: TicketProcessing = {
        id: procId,
        bamTicketId,
        status: ProcessingStatus.WAITING_APPROVAL,
        detectedAt,
        completedAt: new Date().toISOString(),
        durationMs: Date.now() - startedMs,
        intent: TicketIntent.UNKNOWN,
        confidence: 0,
        retryCount: 0,
        requiresHumanReview: true,
        lastError: 'Automation mode is OFF. Processing paused.',
        correlationId,
        ticketTitle: ticket.title,
        ticketDescription: ticket.description,
      };
      await persistProcessingRecord(pausedProc, true, user.uid);
      await appendAuditLog({
        uid: user.uid,
        actorType: ActorType.SYSTEM,
        actorId: actorEmail,
        eventType: 'PROCESSING_PAUSED',
        description: `Ticket HD-${bamTicketId} paused because Automation Mode is OFF.`,
        ticketId: bamTicketId,
        correlationId,
      });
      showToast(`HD-${bamTicketId} paused — Automation mode is OFF`, 'warning', 3500);
      await refreshAllData();
      return;
    }

    const proc: TicketProcessing = {
      id: procId,
      bamTicketId,
      status: ProcessingStatus.PROCESSING,
      detectedAt,
      processingStartedAt: detectedAt,
      intent: TicketIntent.UNKNOWN,
      confidence: 0,
      retryCount: 0,
      requiresHumanReview: false,
      correlationId,
      ticketTitle: ticket.title,
      ticketDescription: ticket.description,
    };

    try {
      await persistProcessingRecord(proc, true, user.uid);

      // Best-effort fetch of live trip context if BAM 3 mentions a numeric trip id in ticket text
      let tripContext: Record<string, any> | null = null;
      const tripMatch = `${ticket.title} ${ticket.description}`.match(/\btrip(?:\s*#|\s+id\s*:?\s*|\s+)([a-zA-Z0-9_-]+)/i);
      if (tripMatch?.[1]) {
        try {
          const tripRes = await apiFetch<{ trip?: Record<string, any> | null }>(
            `/api/bam/trips/${encodeURIComponent(tripMatch[1])}`
          );
          if (tripRes?.trip) tripContext = tripRes.trip;
        } catch {
          // BAM 3 API may be unconfigured in DRY_RUN / dev seed mode; continue without inventing trip data
        }
      }

      const aiRes = await apiFetch<{
        success: boolean;
        decision: {
          model: string;
          promptVersion: string;
          intent: TicketIntent;
          confidence: number;
          requestedAction: BamActionCode;
          entities: Record<string, string | null>;
          missingInformation: string[];
          reasoningSummary: string;
          requiresHumanReview: boolean;
          rawResponse: string;
          durationMs: number;
        };
      }>('/api/ai/classify', {
        method: 'POST',
        body: JSON.stringify({
          ticket: { id: ticket.id, title: ticket.title, description: ticket.description },
          trip: tripContext,
        }),
      });

      const d = aiRes.decision;
      const decisionId = generateNumericId();
      const decisionRecord: AiDecisionRecord = {
        id: decisionId,
        ticketProcessingId: procId,
        bamTicketId,
        model: d.model,
        promptVersion: d.promptVersion,
        intent: d.intent,
        confidence: d.confidence,
        requestedAction: d.requestedAction,
        entities: d.entities,
        missingInformation: d.missingInformation,
        reasoningSummary: d.reasoningSummary,
        requiresHumanReview: d.requiresHumanReview,
        createdAt: new Date().toISOString(),
        rawResponse: d.rawResponse,
      };
      await persistAiDecision(decisionRecord, bamTicketId, user.uid);

      const matchedRule = [...rules]
        .filter((r) => r.enabled && r.intent === d.intent)
        .sort((a, b) => b.priority - a.priority)[0];

      const tripId = d.entities?.tripId || null;
      const partRef =
        d.entities?.partNumber ||
        d.entities?.partCode ||
        d.entities?.partId ||
        d.entities?.partName ||
        null;

      const reasons: string[] = [];
      if (!matchedRule) {
        reasons.push(`No active automation rule matched intent '${d.intent}'.`);
      } else {
        if (d.confidence < matchedRule.minimumConfidence) {
          reasons.push(
            `AI confidence ${(d.confidence * 100).toFixed(1)}% is below rule minimum ${(matchedRule.minimumConfidence * 100).toFixed(1)}%.`
          );
        }
        if (matchedRule.requireTripValidation && !tripId) {
          reasons.push('Trip not identified.');
        }
        if (matchedRule.requirePartValidation && !partRef) {
          reasons.push('Part not identified.');
        }
      }
      if (d.requiresHumanReview && reasons.length === 0) {
        reasons.push(
          d.missingInformation?.length
            ? `Missing required information: ${d.missingInformation.join(', ')}.`
            : 'AI flagged this ticket for Human Review.'
        );
      }

      const nowIso = new Date().toISOString();
      if (reasons.length > 0 || !matchedRule?.autoApprove) {
        const reasonText = reasons.length > 0 ? reasons.join(' ') : 'Rule requires manual approval.';
        await persistProcessingRecord(
          {
            ...proc,
            status: ProcessingStatus.HUMAN_REVIEW,
            classifiedAt: nowIso,
            completedAt: nowIso,
            durationMs: Date.now() - startedMs,
            intent: d.intent,
            confidence: d.confidence,
            automationRuleId: matchedRule?.id,
            requiresHumanReview: true,
          },
          false,
          user.uid
        );
        await persistHumanReview(
          {
            id: generateNumericId(),
            ticketProcessingId: procId,
            bamTicketId,
            reason: reasonText,
            originalTicketTitle: ticket.title,
            originalTicketDescription: ticket.description,
            aiIntent: d.intent,
            aiConfidence: d.confidence,
            extractedEntities: d.entities,
            status: 'PENDING',
            createdAt: nowIso,
          },
          bamTicketId,
          user.uid
        );
        await updateTicketStatus(bamTicketId, 'HUMAN_REVIEW');
        await appendAuditLog({
          uid: user.uid,
          actorType: ActorType.AI,
          actorId: d.model,
          eventType: 'HUMAN_REVIEW_REQUIRED',
          description: `HD-${bamTicketId} routed to Human Review: ${reasonText}`,
          ticketId: bamTicketId,
          correlationId,
        });
        showToast(`HD-${bamTicketId} routed to Human Review`, 'warning', 3500);
        await refreshAllData();
        return;
      }

      // Auto-approved path
      const actionCode = matchedRule.actionCode || d.requestedAction;
      const idempotencyKey = `exec-${bamTicketId}-${actionCode}-${tripId || 'no-trip'}-${partRef || 'no-part'}-${systemMode}`;
      const alreadyExecuted = await checkIdempotencyExists(idempotencyKey);
      if (alreadyExecuted) {
        await persistProcessingRecord(
          {
            ...proc,
            status: ProcessingStatus.APPROVED,
            classifiedAt: nowIso,
            approvedAt: nowIso,
            completedAt: nowIso,
            durationMs: Date.now() - startedMs,
            intent: d.intent,
            confidence: d.confidence,
            automationRuleId: matchedRule.id,
            requiresHumanReview: false,
            lastError: 'Skipped duplicate execution (idempotency key already exists).',
          },
          false,
          user.uid
        );
        showToast(`HD-${bamTicketId} already executed with same idempotency key`, 'info', 3500);
        await refreshAllData();
        return;
      }

      if (!matchedRule.autoExecute) {
        await persistProcessingRecord(
          {
            ...proc,
            status: ProcessingStatus.APPROVED,
            classifiedAt: nowIso,
            approvedAt: nowIso,
            completedAt: nowIso,
            durationMs: Date.now() - startedMs,
            intent: d.intent,
            confidence: d.confidence,
            automationRuleId: matchedRule.id,
            requiresHumanReview: false,
          },
          false,
          user.uid
        );
        await updateTicketStatus(bamTicketId, 'APPROVED');
        showToast(`HD-${bamTicketId} auto-approved (manual execute enabled)`, 'success', 3000);
        await refreshAllData();
        return;
      }

      const execStarted = new Date().toISOString();
      const execRes = await apiFetch<{
        status: 'SUCCESS' | 'DRY_RUN_SIMULATED' | 'FAILED';
        httpStatusCode: number;
        requestPayload: Record<string, any>;
        responsePayload: Record<string, any>;
        errorMessage?: string;
      }>('/api/bam/execute', {
        method: 'POST',
        body: JSON.stringify({
          mode: systemMode,
          ticketId: bamTicketId,
          tripId,
          partCode: partRef,
          partNumber: d.entities?.partNumber,
          partId: d.entities?.partId,
          actionCode,
          idempotencyKey,
        }),
      });

      const execCompleted = new Date().toISOString();
      await persistActionExecution(
        {
          id: generateNumericId(),
          ticketProcessingId: procId,
          bamTicketId,
          actionCode,
          idempotencyKey,
          requestPayload: execRes.requestPayload || {},
          responsePayload: execRes.responsePayload || {},
          status: execRes.status,
          startedAt: execStarted,
          completedAt: execCompleted,
          retryCount: 0,
          httpStatusCode: execRes.httpStatusCode,
          errorMessage: execRes.errorMessage,
        },
        bamTicketId,
        user.uid
      );

      const finalStatus =
        execRes.status === 'DRY_RUN_SIMULATED'
          ? ProcessingStatus.DRY_RUN_COMPLETED
          : ProcessingStatus.COMPLETED;

      await persistProcessingRecord(
        {
          ...proc,
          status: finalStatus,
          classifiedAt: nowIso,
          approvedAt: nowIso,
          executionStartedAt: execStarted,
          completedAt: execCompleted,
          durationMs: Date.now() - startedMs,
          intent: d.intent,
          confidence: d.confidence,
          automationRuleId: matchedRule.id,
          requiresHumanReview: false,
        },
        false,
        user.uid
      );
      await updateTicketStatus(
        bamTicketId,
        execRes.status === 'DRY_RUN_SIMULATED' ? 'DRY_RUN_COMPLETED' : 'COMPLETED'
      );
      await appendAuditLog({
        uid: user.uid,
        actorType: ActorType.SYSTEM,
        actorId: actorEmail,
        eventType: execRes.status === 'DRY_RUN_SIMULATED' ? 'DRY_RUN_EXECUTION' : 'ACTION_EXECUTED',
        description: `HD-${bamTicketId}: ${actionCode} finished with status ${execRes.status} (HTTP ${execRes.httpStatusCode}).`,
        ticketId: bamTicketId,
        correlationId,
      });

      showToast(
        execRes.status === 'DRY_RUN_SIMULATED'
          ? `HD-${bamTicketId} simulated in DRY RUN (${actionCode})`
          : `HD-${bamTicketId} executed LIVE (${actionCode})`,
        'success',
        3500
      );
      await refreshAllData();
    } catch (err: any) {
      const msg = err?.message || 'Processing pipeline failed.';
      console.error('Processing pipeline failed:', err);
      const failTime = new Date().toISOString();
      await persistProcessingRecord(
        {
          ...proc,
          status: ProcessingStatus.FAILED,
          completedAt: failTime,
          durationMs: Date.now() - startedMs,
          lastError: msg,
          requiresHumanReview: true,
        },
        false,
        user.uid
      ).catch(() => {});
      await appendAuditLog({
        uid: user.uid,
        actorType: ActorType.SYSTEM,
        actorId: actorEmail,
        eventType: 'API_ERROR',
        description: `HD-${bamTicketId} processing failed: ${msg}`,
        ticketId: bamTicketId,
        correlationId,
      }).catch(() => {});
      showToast(`HD-${bamTicketId} failed: ${msg}`, 'error', 5000);
      await refreshAllData();
    }
  };

  const handleSubmitHumanReview = async (
    reviewId: number,
    action: 'APPROVED' | 'REJECTED' | 'CORRECTED',
    correctedIntent?: TicketIntent,
    notes?: string
  ) => {
    if (!user) return;
    const review = humanReviews.find((r) => r.id === reviewId);
    if (!review) {
      showToast('Review record not found', 'error');
      return;
    }
    try {
      await resolveHumanReview({
        review,
        action,
        correctedIntent,
        notes,
        uid: user.uid,
        actorEmail,
      });
      showToast(`Review #${reviewId} marked ${action}`, 'success', 2500);
      await refreshAllData();
    } catch (err: any) {
      console.error(err);
      showToast(err?.message || 'Failed to submit review action', 'error');
    }
  };

  const handleAnalyzePlayground = async (
    ticketText: string,
    tripId: string,
    partCode: string
  ) => {
    return await apiFetch('/api/playground/analyze', {
      method: 'POST',
      body: JSON.stringify({
        ticketText,
        tripId,
        partCode,
        rules,
      }),
    });
  };

  const handleSelectEntity = (
    type: 'TICKET' | 'TRIP' | 'PART' | 'POLICY' | 'AUDIT',
    id: string | number,
    data?: any
  ) => {
    if (type === 'TICKET') {
      const found = ticketsData.find((t) => t.ticket.id === Number(id));
      setActiveEntity({
        type: 'TICKET',
        id,
        data: found?.ticket || data,
        processing: found?.processing,
        decision: found?.decision,
      });
    } else if (type === 'POLICY') {
      const found = rules.find((r) => r.id === Number(id));
      setActiveEntity({
        type: 'POLICY',
        id,
        data: found || data,
      });
    } else if (type === 'AUDIT') {
      const found = auditLogs.find((l) => l.id === Number(id));
      setActiveEntity({
        type: 'AUDIT',
        id,
        data: found || data,
      });
    } else {
      setActiveEntity({
        type,
        id,
        data,
      });
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#e5e5e5] flex items-center justify-center font-mono text-[11px] text-zinc-600 gap-2">
        <RefreshCw className="w-4 h-4 animate-spin text-[#4D5D94]" />
        <span>INITIALIZING AUTHENTICATION...</span>
      </div>
    );
  }

  if (!user) {
    return <AuthGate />;
  }

  if (!user.emailVerified) {
    return (
      <div className="min-h-screen bg-[#e5e5e5] flex items-center justify-center p-6 font-sans">
        <div className="bg-white border border-amber-300 shadow-sm max-w-md w-full p-6 space-y-4">
          <div className="flex items-center gap-2 text-amber-700 font-bold text-[13px] font-mono uppercase">
            <AlertTriangle className="w-4 h-4" />
            <span>Verified Email Required</span>
          </div>
          <p className="text-[12px] text-zinc-700 leading-relaxed">
            Your account (<strong>{user.email || 'unknown'}</strong>) does not have a verified email
            address. Please verify your email or sign in with a verified Google account.
          </p>
          <button
            onClick={handleSignOut}
            className="px-4 py-2 bg-[#4D5D94] hover:bg-[#3f4d7e] text-white font-bold text-[11px] uppercase cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  const pendingHumanReviewCount = humanReviews.filter((r) => r.status === 'PENDING').length;
  const investigatingTicket = investigatingTicketId
    ? ticketsData.find((t) => t.ticket.id === investigatingTicketId)
    : null;

  return (
    <div className="min-h-screen flex bg-[#e5e5e5] text-zinc-900 font-sans selection:bg-blue-200 selection:text-blue-900">
      {/* 1. NARROW LEFT NAVIGATION RAIL */}
      <Sidebar
        currentTab={currentTab}
        onTabChange={setCurrentTab}
        humanReviewCount={pendingHumanReviewCount}
        failedCount={failedJobs.length}
      />

      {/* 2. MAIN WORKSPACE CONTAINER */}
      <div className="flex-1 flex flex-col ml-14 min-w-0 h-screen overflow-hidden bg-[#e5e5e5]">
        <button id="cmd-trigger" onClick={() => setIsCmdOpen(true)} className="hidden" />
        
        {/* TOP COMMAND BAR */}
        <Header
          systemMode={systemMode}
          onModeChange={handleModeChange}
          currentTab={currentTab}
          onRefresh={refreshAllData}
          isRefreshing={isRefreshing}
          onOpenSearch={() => setIsCmdOpen(true)}
          userEmail={user.email || undefined}
          onSignOut={handleSignOut}
          isOnline={isOnline}
        />

        {/* WORKSPACE CENTRAL CANVAS WITH DYNAMIC CONTEXT RAIL */}
        <div className="flex-1 flex overflow-hidden relative">
          <main className="flex-1 overflow-hidden relative">
            {currentTab === 'dashboard' && (
              <DashboardView
                stats={stats}
                ticketsData={ticketsData}
                auditLogs={auditLogs}
                onNavigate={setCurrentTab}
                onSelectEntity={handleSelectEntity}
                onOpenTicketDetails={(id) => setInvestigatingTicketId(id)}
              />
            )}
            {currentTab === 'tickets' && (
              <TicketsView
                ticketsData={ticketsData}
                auditLogs={auditLogs}
                onSelectTicket={(id) => handleSelectEntity('TICKET', id)}
                onProcessTicket={handleProcessTicket}
                onSelectEntity={handleSelectEntity}
                isLoading={isRefreshing && ticketsData.length === 0}
                onUpdatePriority={handleUpdatePriority}
                onSyncBamTickets={handleSyncBamTickets}
                onLoadDevSeed={handleLoadDevSeed}
              />
            )}
            {currentTab === 'human-review' && (
              <HumanReviewView
                reviews={humanReviews}
                onSubmitAction={handleSubmitHumanReview}
                onSelectEntity={handleSelectEntity}
              />
            )}
            {currentTab === 'rules' && (
              <RulesView
                rules={rules}
                onUpdateRule={handleUpdateRule}
                onInitializeRules={handleInitializeRules}
                onSelectEntity={handleSelectEntity}
              />
            )}
            {currentTab === 'playground' && (
              <PlaygroundView
                onAnalyzeTicket={handleAnalyzePlayground}
                onSelectEntity={handleSelectEntity}
              />
            )}
            {currentTab === 'audit' && (
              <AuditView logs={auditLogs} onSelectEntity={handleSelectEntity} />
            )}
            {currentTab === 'executions' && (
              <ExecutionsView executions={executions} onSelectEntity={handleSelectEntity} />
            )}
            {currentTab === 'failed' && (
              <FailedJobsView
                failedJobs={failedJobs}
                onRetry={handleProcessTicket}
                onSelectEntity={handleSelectEntity}
                onNavigateToTab={setCurrentTab}
              />
            )}
            {currentTab === 'settings' && (
              <SettingsView
                systemMode={systemMode}
                onModeChange={handleModeChange}
                onSyncBamTickets={handleSyncBamTickets}
                onLoadDevSeed={handleLoadDevSeed}
                onResetDevSeed={handleResetDevSeed}
              />
            )}
          </main>

          {/* DYNAMIC CONTEXT INSPECTOR (WHEN ACTIVATED IN VIEWS WITHOUT BUILT-IN INSPECTOR) */}
          {activeEntity && currentTab !== 'tickets' && currentTab !== 'audit' && (
            <div className="w-80 border-l border-zinc-300 bg-white shrink-0 shadow-lg z-20 transition-all">
              <ContextInspector
                entity={activeEntity}
                onClose={() => setActiveEntity(null)}
                onProcessTicket={handleProcessTicket}
                onSelectEntity={handleSelectEntity}
                onNavigateToTab={setCurrentTab}
                onOpenTicketDetails={(id) => setInvestigatingTicketId(id)}
              />
            </div>
          )}
        </div>
      </div>

      {/* QUICK COMMAND PALETTE & SEARCH MATRIX */}
      <CommandPalette
        isOpen={isCmdOpen}
        onClose={() => setIsCmdOpen(false)}
        onNavigate={(t) => {
          setCurrentTab(t);
          setIsCmdOpen(false);
        }}
        ticketsData={ticketsData}
        rules={rules}
        executions={executions}
        onSelectEntity={handleSelectEntity}
        onOpenTicketDetails={(id) => setInvestigatingTicketId(id)}
        onRefresh={refreshAllData}
      />

      {/* GLOBAL TICKET INVESTIGATION WORKSPACE MODAL */}
      {investigatingTicket && (
        <TicketDetailModal
          details={{
            ticket: investigatingTicket.ticket,
            processing: investigatingTicket.processing,
            decision: investigatingTicket.decision,
            logs: auditLogs.filter((l) => l.ticketId === investigatingTicket.ticket.id),
          }}
          onClose={() => setInvestigatingTicketId(null)}
          onSelectEntity={handleSelectEntity}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <KeyboardShortcutProvider>
        <AppContent />
      </KeyboardShortcutProvider>
    </ToastProvider>
  );
}
