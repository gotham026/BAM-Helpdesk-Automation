import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ActionExecutionRecord,
  ActorType,
  AiDecisionRecord,
  AuditLogRecord,
  AutomationRule,
  BamTicket,
  HumanReviewRecord,
  ProcessingStatus,
  SystemMode,
  TicketIntent,
  TicketPriority,
  TicketProcessing,
} from '../types';
import { DEFAULT_AUTOMATION_RULES, buildDevSeedTickets } from './devSeed';
import {
  OperationType,
  WORKSPACE_ID,
  db,
  handleFirestoreError,
} from './firebase';

function stripUndefined<T extends Record<string, any>>(obj: T): Partial<T> {
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out as Partial<T>;
}

function clampStr(val: string | undefined, max: number): string {
  return String(val ?? '').slice(0, max);
}

function sanitizeDocId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 120);
  return cleaned || `doc-${Date.now()}`;
}

export function generateNumericId(): number {
  // Unique positive safe integer based on timestamp + small random suffix
  return Date.now() * 100 + Math.floor(Math.random() * 100);
}

export interface WorkspaceSnapshot {
  mode: SystemMode;
  rules: AutomationRule[];
  tickets: BamTicket[];
  processings: TicketProcessing[];
  decisions: AiDecisionRecord[];
  reviews: HumanReviewRecord[];
  executions: ActionExecutionRecord[];
  auditLogs: AuditLogRecord[];
}

export async function loadWorkspaceData(): Promise<WorkspaceSnapshot> {
  const wsFilter = where('workspaceId', '==', WORKSPACE_ID);

  // Settings
  let mode = SystemMode.DRY_RUN;
  try {
    const snap = await getDoc(doc(db, 'settings', 'default'));
    if (snap.exists()) {
      const m = snap.data().mode;
      if (m === SystemMode.OFF || m === SystemMode.DRY_RUN || m === SystemMode.LIVE) {
        mode = m;
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'settings/default');
  }

  const readList = async <T>(colName: string, maxItems = 200): Promise<T[]> => {
    try {
      const q = query(collection(db, colName), wsFilter, limit(maxItems));
      const snap = await getDocs(q);
      return snap.docs.map((d) => d.data() as T);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, colName);
    }
  };

  const [rawRules, rawTickets, rawProcessings, rawDecisions, rawReviews, rawExecutions, rawAudits] =
    await Promise.all([
      readList<any>('rules', 50),
      readList<any>('tickets', 200),
      readList<any>('ticketProcessings', 200),
      readList<any>('aiDecisions', 200),
      readList<any>('humanReviews', 200),
      readList<any>('actionExecutions', 200),
      readList<any>('auditLogs', 200),
    ]);

  const toIso = (val: any, fallback?: string): string => {
    if (typeof val === 'string' && val) return val;
    if (val && typeof val.toDate === 'function') return val.toDate().toISOString();
    return fallback || new Date().toISOString();
  };

  const rules: AutomationRule[] = rawRules
    .map((r) => ({
      id: Number(r.id),
      name: r.name,
      description: r.description,
      intent: r.intent as TicketIntent,
      enabled: Boolean(r.enabled),
      autoApprove: Boolean(r.autoApprove),
      autoExecute: Boolean(r.autoExecute),
      minimumConfidence: Number(r.minimumConfidence),
      actionCode: r.actionCode,
      requireCompleteEntities: Boolean(r.requireCompleteEntities),
      requireTripValidation: Boolean(r.requireTripValidation),
      requirePartValidation: Boolean(r.requirePartValidation),
      maxRetries: Number(r.maxRetries),
      priority: Number(r.priority),
      createdAt: toIso(r.createdAt),
      updatedAt: toIso(r.updatedAt),
    }))
    .sort((a, b) => b.priority - a.priority);

  const tickets: BamTicket[] = rawTickets
    .map((t) => ({
      id: Number(t.id),
      title: t.title,
      description: t.description,
      status: t.status,
      priority: t.priority as TicketPriority,
      source: (t.source === 'BAM_API' ? 'BAM_API' : 'DEV_SEED') as 'BAM_API' | 'DEV_SEED',
      createdAt: t.createdAtIso || toIso(t.createdAt),
      createdBy: t.createdBy || 'Unknown',
    }))
    .sort((a, b) => b.id - a.id);

  const processings: TicketProcessing[] = rawProcessings
    .map((p) => ({
      id: Number(p.id),
      bamTicketId: Number(p.bamTicketId),
      status: p.status as ProcessingStatus,
      detectedAt: p.detectedAt || toIso(p.createdAt),
      processingStartedAt: p.processingStartedAt,
      classifiedAt: p.classifiedAt,
      approvedAt: p.approvedAt,
      executionStartedAt: p.executionStartedAt,
      completedAt: p.completedAt,
      durationMs: typeof p.durationMs === 'number' ? p.durationMs : undefined,
      intent: p.intent as TicketIntent,
      confidence: Number(p.confidence),
      automationRuleId: typeof p.automationRuleId === 'number' ? p.automationRuleId : undefined,
      retryCount: Number(p.retryCount || 0),
      lastError: p.lastError,
      requiresHumanReview: Boolean(p.requiresHumanReview),
      correlationId: p.correlationId,
      ticketTitle: p.ticketTitle,
      ticketDescription: p.ticketDescription,
    }))
    .sort((a, b) => b.id - a.id);

  const decisions: AiDecisionRecord[] = rawDecisions
    .map((d) => ({
      id: Number(d.id),
      ticketProcessingId: Number(d.ticketProcessingId),
      bamTicketId: Number(d.bamTicketId),
      model: d.model,
      promptVersion: d.promptVersion,
      intent: d.intent as TicketIntent,
      confidence: Number(d.confidence),
      requestedAction: d.requestedAction,
      entities: d.entities || {},
      missingInformation: Array.isArray(d.missingInformation) ? d.missingInformation : [],
      reasoningSummary: d.reasoningSummary || '',
      requiresHumanReview: Boolean(d.requiresHumanReview),
      createdAt: d.createdAtIso || toIso(d.createdAt),
      rawResponse: d.rawResponse || '{}',
    }))
    .sort((a, b) => b.id - a.id);

  const reviews: HumanReviewRecord[] = rawReviews
    .map((r) => ({
      id: Number(r.id),
      ticketProcessingId: Number(r.ticketProcessingId),
      bamTicketId: Number(r.bamTicketId),
      reason: r.reason,
      originalTicketTitle: r.originalTicketTitle,
      originalTicketDescription: r.originalTicketDescription,
      aiIntent: r.aiIntent as TicketIntent,
      aiConfidence: Number(r.aiConfidence),
      humanCorrectedIntent: r.humanCorrectedIntent as TicketIntent | undefined,
      extractedEntities: r.extractedEntities || {},
      status: r.status,
      reviewedBy: r.reviewedBy,
      reviewedAt: r.reviewedAt,
      reviewNotes: r.reviewNotes,
      createdAt: r.createdAtIso || toIso(r.createdAt),
    }))
    .sort((a, b) => b.id - a.id);

  const executions: ActionExecutionRecord[] = rawExecutions
    .map((e) => ({
      id: Number(e.id),
      ticketProcessingId: Number(e.ticketProcessingId),
      bamTicketId: Number(e.bamTicketId),
      actionCode: e.actionCode,
      idempotencyKey: e.idempotencyKey,
      requestPayload: e.requestPayload || {},
      responsePayload: e.responsePayload || {},
      status: e.status,
      startedAt: e.startedAt,
      completedAt: e.completedAt,
      retryCount: Number(e.retryCount || 0),
      httpStatusCode: typeof e.httpStatusCode === 'number' ? e.httpStatusCode : undefined,
      errorMessage: e.errorMessage,
    }))
    .sort((a, b) => b.id - a.id);

  const auditLogs: AuditLogRecord[] = rawAudits
    .map((l) => ({
      id: Number(l.id),
      ticketId: typeof l.ticketId === 'number' ? l.ticketId : undefined,
      actorType: l.actorType as ActorType,
      actorId: l.actorId,
      eventType: l.eventType,
      description: l.description,
      oldValue: l.oldValue,
      newValue: l.newValue,
      timestamp: l.timestamp || toIso(l.createdAt),
      correlationId: l.correlationId,
    }))
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  return { mode, rules, tickets, processings, decisions, reviews, executions, auditLogs };
}

export async function appendAuditLog(params: {
  uid: string;
  actorType: ActorType;
  actorId: string;
  eventType: string;
  description: string;
  ticketId?: number;
  correlationId?: string;
  oldValue?: string;
  newValue?: string;
}): Promise<AuditLogRecord> {
  const id = generateNumericId();
  const timestamp = new Date().toISOString();
  const correlationId = params.correlationId || `CORR-${id}`;
  const docId = `log-${id}`;

  const payload = stripUndefined({
    workspaceId: WORKSPACE_ID,
    id,
    ticketId: params.ticketId,
    actorType: params.actorType,
    actorId: clampStr(params.actorId, 128),
    eventType: clampStr(params.eventType, 100),
    description: clampStr(params.description, 2000),
    oldValue: params.oldValue !== undefined ? clampStr(params.oldValue, 500) : undefined,
    newValue: params.newValue !== undefined ? clampStr(params.newValue, 500) : undefined,
    timestamp,
    correlationId: clampStr(correlationId, 128),
    ownerUid: params.uid,
    createdAt: serverTimestamp(),
  });

  try {
    await setDoc(doc(db, 'auditLogs', docId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `auditLogs/${docId}`);
  }

  return {
    id,
    ticketId: params.ticketId,
    actorType: params.actorType,
    actorId: params.actorId,
    eventType: params.eventType,
    description: params.description,
    oldValue: params.oldValue,
    newValue: params.newValue,
    timestamp,
    correlationId,
  };
}

export async function saveSystemMode(
  mode: SystemMode,
  oldMode: SystemMode,
  uid: string,
  actorEmail: string
) {
  const ref = doc(db, 'settings', 'default');
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        mode,
        updatedByUid: uid,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        workspaceId: WORKSPACE_ID,
        mode,
        updatedByUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'settings/default');
  }

  await appendAuditLog({
    uid,
    actorType: ActorType.ADMIN,
    actorId: actorEmail,
    eventType: 'CONFIGURATION_CHANGED',
    description: `Automation Mode changed from ${oldMode} to ${mode}`,
    oldValue: oldMode,
    newValue: mode,
  });
}

export async function seedDefaultRules(uid: string, actorEmail: string) {
  const batch = writeBatch(db);
  for (const r of DEFAULT_AUTOMATION_RULES) {
    const ref = doc(db, 'rules', `rule-${r.id}`);
    batch.set(ref, {
      workspaceId: WORKSPACE_ID,
      ...r,
      updatedByUid: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'rules');
  }

  await appendAuditLog({
    uid,
    actorType: ActorType.ADMIN,
    actorId: actorEmail,
    eventType: 'RULES_INITIALIZED',
    description: `Initialized ${DEFAULT_AUTOMATION_RULES.length} default automation policy rules.`,
  });
}

export async function saveRuleUpdate(rule: AutomationRule, uid: string, actorEmail: string) {
  const confidence = Number(rule.minimumConfidence);
  if (!Number.isFinite(confidence) || confidence < 0 || confidence > 1) {
    throw new Error('Minimum confidence must be between 0.0 and 1.0.');
  }
  const maxRetries = Math.round(Number(rule.maxRetries));
  if (!Number.isFinite(maxRetries) || maxRetries < 0 || maxRetries > 20) {
    throw new Error('Max retries must be between 0 and 20.');
  }
  const priority = Math.round(Number(rule.priority));
  if (!Number.isFinite(priority) || priority < 0 || priority > 1000) {
    throw new Error('Priority must be between 0 and 1000.');
  }

  const ref = doc(db, 'rules', `rule-${rule.id}`);
  try {
    await updateDoc(ref, {
      name: clampStr(rule.name.trim(), 120) || `Rule ${rule.id}`,
      description: clampStr(rule.description, 600),
      intent: rule.intent,
      enabled: Boolean(rule.enabled),
      autoApprove: Boolean(rule.autoApprove),
      autoExecute: Boolean(rule.autoExecute),
      minimumConfidence: confidence,
      actionCode: rule.actionCode,
      requireCompleteEntities: Boolean(rule.requireCompleteEntities),
      requireTripValidation: Boolean(rule.requireTripValidation),
      requirePartValidation: Boolean(rule.requirePartValidation),
      maxRetries,
      priority,
      updatedByUid: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `rules/rule-${rule.id}`);
  }

  await appendAuditLog({
    uid,
    actorType: ActorType.ADMIN,
    actorId: actorEmail,
    eventType: 'CONFIGURATION_CHANGED',
    description: `Automation Rule #${rule.id} '${rule.name}' updated (confidence >= ${(confidence * 100).toFixed(0)}%, enabled: ${rule.enabled}).`,
  });
}

export async function bulkUpdateTicketsPriority(
  ticketIds: number[],
  priority: TicketPriority,
  uid: string,
  actorEmail: string
) {
  const batch = writeBatch(db);
  for (const id of ticketIds) {
    const ref = doc(db, 'tickets', `ticket-${id}`);
    batch.update(ref, {
      priority,
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'tickets');
  }

  await appendAuditLog({
    uid,
    actorType: ActorType.USER,
    actorId: actorEmail,
    eventType: 'BULK_PRIORITY_UPDATE',
    description: `Updated priority to ${priority} for ${ticketIds.length} ticket(s): ${ticketIds.join(', ')}`,
    newValue: priority,
  });
}

export async function upsertTickets(
  tickets: BamTicket[],
  source: 'BAM_API' | 'DEV_SEED',
  uid: string,
  actorEmail: string
): Promise<number> {
  if (tickets.length === 0) return 0;
  let savedCount = 0;

  for (const t of tickets.slice(0, 50)) {
    const id = Number(t.id);
    if (!Number.isInteger(id) || id < 1) continue;
    const ref = doc(db, 'tickets', `ticket-${id}`);
    const existing = await getDoc(ref);
    const priority: TicketPriority =
      t.priority === 'Low' || t.priority === 'Medium' || t.priority === 'High' || t.priority === 'Critical'
        ? t.priority
        : 'Medium';

    try {
      if (existing.exists()) {
        await updateDoc(ref, {
          title: clampStr(t.title, 300) || `Ticket ${id}`,
          description: clampStr(t.description, 4000),
          status: clampStr(t.status || 'NEW', 64),
          priority,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          workspaceId: WORKSPACE_ID,
          id,
          title: clampStr(t.title, 300) || `Ticket ${id}`,
          description: clampStr(t.description, 4000),
          status: clampStr(t.status || 'NEW', 64),
          priority,
          source,
          createdBy: clampStr(t.createdBy || actorEmail, 128),
          ownerUid: uid,
          createdAtIso: clampStr(t.createdAt || new Date().toISOString(), 64),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      savedCount++;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `tickets/ticket-${id}`);
    }
  }

  await appendAuditLog({
    uid,
    actorType: ActorType.SYSTEM,
    actorId: actorEmail,
    eventType: source === 'DEV_SEED' ? 'DEV_SEED_LOADED' : 'BAM_TICKETS_SYNCED',
    description: `Saved ${savedCount} ticket(s) from ${source === 'DEV_SEED' ? 'development seed fixtures' : 'external BAM 3 API'}.`,
  });

  return savedCount;
}

export async function loadDevSeedIntoFirestore(uid: string, actorEmail: string) {
  const existingRules = await getDocs(
    query(collection(db, 'rules'), where('workspaceId', '==', WORKSPACE_ID), limit(1))
  );
  if (existingRules.empty) {
    await seedDefaultRules(uid, actorEmail);
  }
  const seedTickets = buildDevSeedTickets();
  return upsertTickets(seedTickets, 'DEV_SEED', uid, actorEmail);
}

export async function resetDevSeedWorkspace(
  tickets: BamTicket[],
  processings: TicketProcessing[],
  decisions: AiDecisionRecord[],
  reviews: HumanReviewRecord[],
  executions: ActionExecutionRecord[],
  uid: string,
  actorEmail: string
) {
  const devTickets = tickets.filter((t) => t.source === 'DEV_SEED');
  const devIds = new Set(devTickets.map((t) => t.id));

  try {
    for (const p of processings) {
      if (devIds.has(p.bamTicketId)) {
        await deleteDoc(doc(db, 'ticketProcessings', `proc-${p.id}`));
      }
    }
    for (const d of decisions) {
      if (d.bamTicketId && devIds.has(d.bamTicketId)) {
        await deleteDoc(doc(db, 'aiDecisions', `dec-${d.id}`));
      }
    }
    for (const r of reviews) {
      if (r.bamTicketId && devIds.has(r.bamTicketId)) {
        await deleteDoc(doc(db, 'humanReviews', `rev-${r.id}`));
      }
    }
    for (const e of executions) {
      if (e.bamTicketId && devIds.has(e.bamTicketId)) {
        await deleteDoc(doc(db, 'actionExecutions', sanitizeDocId(e.idempotencyKey)));
      }
    }
    for (const t of devTickets) {
      await updateDoc(doc(db, 'tickets', `ticket-${t.id}`), {
        status: 'NEW',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, 'devSeedReset');
  }

  await appendAuditLog({
    uid,
    actorType: ActorType.ADMIN,
    actorId: actorEmail,
    eventType: 'CONFIGURATION_CHANGED',
    description: `Reset ${devTickets.length} development seed ticket(s) and cleared their processing artifacts.`,
  });
}

export async function persistProcessingRecord(
  record: TicketProcessing,
  isNew: boolean,
  uid: string
) {
  const docId = `proc-${record.id}`;
  const ref = doc(db, 'ticketProcessings', docId);
  const baseFields = stripUndefined({
    status: record.status,
    intent: record.intent,
    confidence: Math.max(0, Math.min(1, record.confidence || 0)),
    automationRuleId: record.automationRuleId,
    retryCount: record.retryCount || 0,
    durationMs: record.durationMs,
    lastError: record.lastError !== undefined ? clampStr(record.lastError, 1000) : undefined,
    requiresHumanReview: Boolean(record.requiresHumanReview),
    correlationId: clampStr(record.correlationId, 128),
    processingStartedAt: record.processingStartedAt,
    classifiedAt: record.classifiedAt,
    approvedAt: record.approvedAt,
    executionStartedAt: record.executionStartedAt,
    completedAt: record.completedAt,
    updatedAt: serverTimestamp(),
  });

  try {
    if (isNew) {
      await setDoc(ref, {
        ...baseFields,
        workspaceId: WORKSPACE_ID,
        id: record.id,
        bamTicketId: record.bamTicketId,
        ticketTitle: clampStr(record.ticketTitle, 300),
        ticketDescription: clampStr(record.ticketDescription, 4000),
        detectedAt: record.detectedAt,
        ownerUid: uid,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, baseFields);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `ticketProcessings/${docId}`);
  }
}

export async function persistAiDecision(
  decision: AiDecisionRecord,
  bamTicketId: number,
  uid: string
) {
  const docId = `dec-${decision.id}`;
  try {
    await setDoc(doc(db, 'aiDecisions', docId), {
      workspaceId: WORKSPACE_ID,
      id: decision.id,
      ticketProcessingId: decision.ticketProcessingId,
      bamTicketId,
      model: clampStr(decision.model, 100),
      promptVersion: clampStr(decision.promptVersion, 32),
      intent: decision.intent,
      confidence: Math.max(0, Math.min(1, decision.confidence)),
      requestedAction: decision.requestedAction,
      entities: decision.entities || {},
      missingInformation: (decision.missingInformation || []).slice(0, 20),
      reasoningSummary: clampStr(decision.reasoningSummary, 2000),
      requiresHumanReview: Boolean(decision.requiresHumanReview),
      rawResponse: clampStr(decision.rawResponse, 8000),
      createdAtIso: decision.createdAt,
      ownerUid: uid,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `aiDecisions/${docId}`);
  }
}

export async function persistHumanReview(
  review: HumanReviewRecord,
  bamTicketId: number,
  uid: string
) {
  const docId = `rev-${review.id}`;
  try {
    await setDoc(doc(db, 'humanReviews', docId), {
      workspaceId: WORKSPACE_ID,
      id: review.id,
      ticketProcessingId: review.ticketProcessingId,
      bamTicketId,
      reason: clampStr(review.reason, 1500),
      originalTicketTitle: clampStr(review.originalTicketTitle, 300),
      originalTicketDescription: clampStr(review.originalTicketDescription, 4000),
      aiIntent: review.aiIntent,
      aiConfidence: Math.max(0, Math.min(1, review.aiConfidence)),
      extractedEntities: review.extractedEntities || {},
      status: 'PENDING',
      ownerUid: uid,
      createdAtIso: review.createdAt,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `humanReviews/${docId}`);
  }
}

export async function resolveHumanReview(params: {
  review: HumanReviewRecord;
  action: 'APPROVED' | 'REJECTED' | 'CORRECTED';
  correctedIntent?: TicketIntent;
  notes?: string;
  uid: string;
  actorEmail: string;
}) {
  const docId = `rev-${params.review.id}`;
  const reviewedAt = new Date().toISOString();
  const updateFields = stripUndefined({
    status: params.action,
    humanCorrectedIntent: params.correctedIntent,
    reviewedByUid: params.uid,
    reviewedBy: clampStr(params.actorEmail, 128),
    reviewedAt,
    reviewNotes: params.notes ? clampStr(params.notes, 1500) : undefined,
    updatedAt: serverTimestamp(),
  });

  try {
    await updateDoc(doc(db, 'humanReviews', docId), updateFields);
    const procRef = doc(db, 'ticketProcessings', `proc-${params.review.ticketProcessingId}`);
    await updateDoc(procRef, {
      status: params.action === 'REJECTED' ? ProcessingStatus.REJECTED : ProcessingStatus.APPROVED,
      requiresHumanReview: false,
      approvedAt: params.action === 'REJECTED' ? undefined : reviewedAt,
      updatedAt: serverTimestamp(),
    });
    if (params.review.bamTicketId) {
      await updateDoc(doc(db, 'tickets', `ticket-${params.review.bamTicketId}`), {
        status: params.action === 'REJECTED' ? 'REJECTED' : 'APPROVED',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `humanReviews/${docId}`);
  }

  await appendAuditLog({
    uid: params.uid,
    actorType: ActorType.USER,
    actorId: params.actorEmail,
    eventType: 'HUMAN_OVERRIDE',
    description: `Human Review #${params.review.id} marked ${params.action}.${params.notes ? ` Notes: ${params.notes}` : ''}`,
    ticketId: params.review.bamTicketId,
  });
}

export async function checkIdempotencyExists(idempotencyKey: string): Promise<boolean> {
  const docId = sanitizeDocId(idempotencyKey);
  try {
    const snap = await getDoc(doc(db, 'actionExecutions', docId));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function persistActionExecution(
  execution: ActionExecutionRecord,
  bamTicketId: number,
  uid: string
) {
  const docId = sanitizeDocId(execution.idempotencyKey);
  try {
    await setDoc(
      doc(db, 'actionExecutions', docId),
      stripUndefined({
        workspaceId: WORKSPACE_ID,
        id: execution.id,
        ticketProcessingId: execution.ticketProcessingId,
        bamTicketId,
        actionCode: execution.actionCode,
        idempotencyKey: clampStr(execution.idempotencyKey, 200),
        requestPayload: execution.requestPayload || {},
        responsePayload: execution.responsePayload || {},
        status: execution.status,
        startedAt: execution.startedAt,
        completedAt: execution.completedAt,
        retryCount: execution.retryCount || 0,
        httpStatusCode: execution.httpStatusCode,
        errorMessage: execution.errorMessage ? clampStr(execution.errorMessage, 1500) : undefined,
        ownerUid: uid,
        createdAt: serverTimestamp(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `actionExecutions/${docId}`);
  }
}

export async function updateTicketStatus(ticketId: number, status: string) {
  try {
    await updateDoc(doc(db, 'tickets', `ticket-${ticketId}`), {
      status: clampStr(status, 64),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `tickets/ticket-${ticketId}`);
  }
}
