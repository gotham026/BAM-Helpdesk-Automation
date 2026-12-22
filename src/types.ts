export enum SystemMode {
  OFF = 'OFF',
  DRY_RUN = 'DRY_RUN',
  LIVE = 'LIVE',
}

export enum TicketIntent {
  UNKNOWN = 'UNKNOWN',
  PART_INSTALLATION = 'PART_INSTALLATION',
  PART_REMOVAL = 'PART_REMOVAL',
  PART_REPLACEMENT = 'PART_REPLACEMENT',
  TRIP_UPDATE = 'TRIP_UPDATE',
  TRIP_ASSIGNMENT = 'TRIP_ASSIGNMENT',
  TRIP_CANCELLATION = 'TRIP_CANCELLATION',
}

export enum BamActionCode {
  APPROVE_HELPDESK_TICKET = 'APPROVE_HELPDESK_TICKET',
  REJECT_HELPDESK_TICKET = 'REJECT_HELPDESK_TICKET',
  INSTALL_PART = 'INSTALL_PART',
  REMOVE_PART = 'REMOVE_PART',
  REPLACE_PART = 'REPLACE_PART',
  UPDATE_TRIP = 'UPDATE_TRIP',
  ASSIGN_TRIP = 'ASSIGN_TRIP',
  CANCEL_TRIP = 'CANCEL_TRIP',
  CLOSE_HELPDESK_TICKET = 'CLOSE_HELPDESK_TICKET',
}

export enum ProcessingStatus {
  NEW = 'NEW',
  DETECTED = 'DETECTED',
  PROCESSING = 'PROCESSING',
  CLASSIFYING = 'CLASSIFYING',
  CLASSIFIED = 'CLASSIFIED',
  VALIDATING = 'VALIDATING',
  WAITING_APPROVAL = 'WAITING_APPROVAL',
  AUTO_APPROVED = 'AUTO_APPROVED',
  HUMAN_REVIEW = 'HUMAN_REVIEW',
  APPROVED = 'APPROVED',
  EXECUTING = 'EXECUTING',
  VERIFYING = 'VERIFYING',
  DRY_RUN_COMPLETED = 'DRY_RUN_COMPLETED',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  REJECTED = 'REJECTED',
}

export enum ActorType {
  USER = 'USER',
  AI = 'AI',
  SYSTEM = 'SYSTEM',
  WORKER = 'WORKER',
  ADMIN = 'ADMIN',
}

export interface BamTrip {
  id: number | string;
  status: string; // ACTIVE, SCHEDULED, COMPLETED, CANCELLED
  vehicleId?: string;
  driverName?: string;
  origin?: string;
  destination?: string;
}

export interface BamPart {
  id: number;
  partId?: string | number;
  partCode?: string;
  code?: string;
  partName: string;
  name?: string;
  partNumber?: string;
  serialNumber?: string;
  partDescription?: string;
  status: string; // AVAILABLE, INSTALLED, DEFECTIVE, OUT_OF_STOCK
  category?: string;
}

export type TicketPriority = 'Low' | 'Medium' | 'High' | 'Critical';

export interface BamTicket {
  id: number;
  title: string;
  description: string;
  status: string;
  priority?: TicketPriority;
  source?: 'BAM_API' | 'DEV_SEED';
  createdAt: string;
  createdBy: string;
  correlationId?: string;
}

// Alias for Ticket
export type Ticket = BamTicket;

export interface TicketProcessing {
  id: number;
  bamTicketId: number;
  status: ProcessingStatus;
  detectedAt: string;
  processingStartedAt?: string;
  classifiedAt?: string;
  approvedAt?: string;
  executionStartedAt?: string;
  completedAt?: string;
  durationMs?: number;
  intent: TicketIntent;
  confidence: number;
  automationRuleId?: number;
  retryCount: number;
  lastError?: string;
  requiresHumanReview: boolean;
  correlationId: string;
  ticketTitle: string;
  ticketDescription: string;
}

export interface AiDecisionRecord {
  id: number;
  ticketProcessingId: number;
  bamTicketId?: number;
  model: string;
  promptVersion: string;
  intent: TicketIntent;
  confidence: number;
  requestedAction: BamActionCode;
  entities: {
    ticketId?: string | null;
    tripId?: string | null;
    partId?: string | null;
    partNumber?: string | null;
    partCode?: string | null;
    partName?: string | null;
    serialNumber?: string | null;
    partDescription?: string | null;
    [key: string]: any;
  };
  missingInformation: string[];
  reasoningSummary: string;
  requiresHumanReview: boolean;
  createdAt: string;
  rawResponse: string;
}

export interface ActionExecutionRecord {
  id: number;
  ticketProcessingId: number;
  bamTicketId?: number;
  actionCode: BamActionCode;
  idempotencyKey: string;
  requestPayload: any;
  responsePayload: any;
  status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'DRY_RUN_SIMULATED';
  startedAt: string;
  completedAt?: string;
  retryCount: number;
  httpStatusCode?: number;
  errorMessage?: string;
}

export interface AuditLogRecord {
  id: number;
  ticketId?: number;
  actorType: ActorType;
  actorId: string;
  eventType: string;
  description: string;
  oldValue?: string;
  newValue?: string;
  timestamp: string;
  correlationId: string;
}

export interface HumanReviewRecord {
  id: number;
  ticketProcessingId: number;
  bamTicketId?: number;
  reason: string;
  originalTicketTitle: string;
  originalTicketDescription: string;
  aiIntent: TicketIntent;
  aiConfidence: number;
  humanCorrectedIntent?: TicketIntent;
  extractedEntities: Record<string, string | null>;
  humanCorrectedEntities?: Record<string, string | null>;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CORRECTED';
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNotes?: string;
  createdAt: string;
}

export interface AutomationRule {
  id: number;
  name: string;
  description: string;
  intent: TicketIntent;
  enabled: boolean;
  autoApprove: boolean;
  autoExecute: boolean;
  minimumConfidence: number;
  actionCode: BamActionCode;
  requireCompleteEntities: boolean;
  requireTripValidation: boolean;
  requirePartValidation: boolean;
  maxRetries: number;
  priority: number;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardStats {
  mode: SystemMode;
  ticketsDetectedToday: number;
  ticketsProcessedToday: number;
  autoApprovedTickets: number;
  humanReviewPending: number;
  successfullyExecuted: number;
  failedExecutions: number;
  automationSuccessRate: number;
  averageAiConfidence: number;
  averageProcessingTimeMs: number;
  apiErrorCount: number;
  recentAuditLogs: AuditLogRecord[];
}

export type ContextEntityType = 'TICKET' | 'TRIP' | 'PART' | 'POLICY' | 'EXECUTION' | 'AUDIT';

export interface ContextEntity {
  type: ContextEntityType;
  id: string | number;
  title?: string;
  subtitle?: string;
  data?: any;
  processing?: TicketProcessing | null;
  decision?: AiDecisionRecord | null;
}

