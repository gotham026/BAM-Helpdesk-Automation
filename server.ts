import express, { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { initializeApp as initAdminApp, getApps as getAdminApps, getApp as getAdminApp } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';

dotenv.config();

const app = express();
app.use(express.json({ limit: '1mb' }));

// Cloud Run injects PORT; fallback to 3000 locally
const PORT = Number(process.env.PORT) || 3000;
const startedAtMs = Date.now();

// Domain enums (aligned with src/types.ts)
enum SystemMode {
  OFF = 'OFF',
  DRY_RUN = 'DRY_RUN',
  LIVE = 'LIVE',
}

enum TicketIntent {
  UNKNOWN = 'UNKNOWN',
  PART_INSTALLATION = 'PART_INSTALLATION',
  PART_REMOVAL = 'PART_REMOVAL',
  PART_REPLACEMENT = 'PART_REPLACEMENT',
  TRIP_UPDATE = 'TRIP_UPDATE',
  TRIP_ASSIGNMENT = 'TRIP_ASSIGNMENT',
  TRIP_CANCELLATION = 'TRIP_CANCELLATION',
}

enum BamActionCode {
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

// Gemini Interactions API configuration
const GEMINI_MODEL = 'gemini-helium';

function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim() || '';
  return key.length > 0 && key !== 'MY_GEMINI_API_KEY' && key !== 'dummy_key';
}

function getGeminiClient(): GoogleGenAI {
  if (!isGeminiConfigured()) {
    const err = new Error(
      'GEMINI_API_KEY is not configured. Add it in Settings > Secrets (AI Studio) or Secret Manager (Cloud Run).'
    );
    (err as any).statusCode = 503;
    throw err;
  }
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Firebase Admin SDK (ONLY used for zero-IAM verifyIdToken)
let firebaseProjectId = '';
let firebaseAuthReady = false;
try {
  const cfgPath = path.join(process.cwd(), 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf-8'));
    if (cfg?.projectId && cfg.projectId !== 'remixed-project-id') {
      firebaseProjectId = String(cfg.projectId);
    }
  }
  if (!firebaseProjectId && process.env.FIREBASE_PROJECT_ID) {
    firebaseProjectId = process.env.FIREBASE_PROJECT_ID.trim();
  }
  if (firebaseProjectId) {
    const adminApp = getAdminApps().length
      ? getAdminApp()
      : initAdminApp({ projectId: firebaseProjectId });
    getAdminAuth(adminApp);
    firebaseAuthReady = true;
  }
} catch (err: any) {
  console.error('[Auth] Failed to initialize Firebase ID token verifier:', err?.message || err);
}

interface AuthenticatedUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  name?: string;
}

interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

async function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!firebaseAuthReady) {
    return res.status(503).json({ error: 'Firebase Authentication verifier is not configured on the server.' });
  }
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing Authorization Bearer token. Please sign in.' });
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return res.status(401).json({ error: 'Empty authentication token.' });
  }
  try {
    const adminApp = getAdminApp();
    const decoded = await getAdminAuth(adminApp).verifyIdToken(token);
    if (!decoded.email_verified) {
      return res.status(403).json({ error: 'A verified email address is required.' });
    }
    req.user = {
      uid: decoded.uid,
      email: decoded.email || 'unknown',
      emailVerified: true,
      name: decoded.name,
    };
    return next();
  } catch (err: any) {
    return res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

// External BAM 3 API configuration (never hardcode fake hosts)
const bamEndpointTemplates = {
  listTickets: process.env.BAM_API_LIST_TICKETS_ENDPOINT || '/api/v1/helpdesk/tickets',
  getTrip: process.env.BAM_API_GET_TRIP_ENDPOINT || '/api/v1/fleet/trips/{tripId}',
  listParts: process.env.BAM_API_LIST_PARTS_ENDPOINT || '/api/v1/fleet/parts',
  approveTicket: process.env.BAM_API_APPROVE_TICKET_ENDPOINT || '/api/v1/helpdesk/tickets/{id}/approve',
  rejectTicket: process.env.BAM_API_REJECT_TICKET_ENDPOINT || '/api/v1/helpdesk/tickets/{id}/reject',
  installPart: process.env.BAM_API_INSTALL_PART_ENDPOINT || '/api/v1/fleet/trips/{tripId}/parts/install',
  removePart: process.env.BAM_API_REMOVE_PART_ENDPOINT || '/api/v1/fleet/trips/{tripId}/parts/remove',
  replacePart: process.env.BAM_API_REPLACE_PART_ENDPOINT || '/api/v1/fleet/trips/{tripId}/parts/replace',
  updateTrip: process.env.BAM_API_UPDATE_TRIP_ENDPOINT || '/api/v1/fleet/trips/{id}',
  assignTrip: process.env.BAM_API_ASSIGN_TRIP_ENDPOINT || '/api/v1/fleet/trips/{id}/assign',
  cancelTrip: process.env.BAM_API_CANCEL_TRIP_ENDPOINT || '/api/v1/fleet/trips/{id}/cancel',
  closeTicket: process.env.BAM_API_CLOSE_TICKET_ENDPOINT || '/api/v1/helpdesk/tickets/{id}/close',
};

function getValidatedBamBaseUrl(): URL | null {
  const raw = process.env.BAM_API_BASE_URL?.trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function isBamApiKeyConfigured(): boolean {
  return Boolean(process.env.BAM_API_KEY?.trim());
}

function getBamTimeoutMs(): number {
  const parsed = Number(process.env.BAM_API_TIMEOUT_MS);
  if (!Number.isFinite(parsed) || parsed < 1000 || parsed > 60000) return 10000;
  return parsed;
}

function buildBamUrl(template: string, params: Record<string, string | number>): URL {
  const baseUrl = getValidatedBamBaseUrl();
  if (!baseUrl) {
    const err = new Error('BAM_API_BASE_URL is not configured or invalid.');
    (err as any).statusCode = 503;
    throw err;
  }
  let resolvedPath = template;
  for (const [key, value] of Object.entries(params)) {
    resolvedPath = resolvedPath.replace(`{${key}}`, encodeURIComponent(String(value)));
  }
  if (!resolvedPath.startsWith('/')) {
    resolvedPath = `/${resolvedPath}`;
  }
  // Combine cleanly preserving baseUrl path prefix if any
  const basePrefix = baseUrl.pathname.endsWith('/') ? baseUrl.pathname.slice(0, -1) : baseUrl.pathname;
  const fullUrl = new URL(`${baseUrl.origin}${basePrefix}${resolvedPath}`);
  // Strictly enforce same origin as configured BAM_API_BASE_URL
  if (fullUrl.origin !== baseUrl.origin) {
    throw new Error('Constructed BAM 3 URL origin mismatch.');
  }
  return fullUrl;
}

async function fetchWithRetry(
  url: URL,
  init: RequestInit,
  maxRetries = 2
): Promise<{ status: number; ok: boolean; body: any; latencyMs: number }> {
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (isBamApiKeyConfigured()) {
    headers.set('Authorization', `Bearer ${process.env.BAM_API_KEY!.trim()}`);
  }
  const timeoutMs = getBamTimeoutMs();
  let lastError: any = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const start = Date.now();
    try {
      const response = await fetch(url.toString(), {
        ...init,
        headers,
        signal: AbortSignal.timeout(timeoutMs),
      });
      const latencyMs = Date.now() - start;
      const contentType = response.headers.get('content-type') || '';
      let parsedBody: any;
      if (contentType.includes('application/json')) {
        parsedBody = await response.json().catch(() => ({}));
      } else {
        const text = await response.text().catch(() => '');
        parsedBody = { raw: text.slice(0, 2000) };
      }

      if (response.status >= 500 && attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 300 * Math.pow(2, attempt)));
        continue;
      }

      return { status: response.status, ok: response.ok, body: parsedBody, latencyMs };
    } catch (err: any) {
      lastError = err;
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 300 * Math.pow(2, attempt)));
        continue;
      }
    }
  }

  const err = new Error(
    `Failed to reach external BAM 3 API: ${lastError?.message || 'Unknown network error'}`
  );
  (err as any).statusCode = 502;
  throw err;
}

function resolveActionEndpoint(
  actionCode: BamActionCode,
  ticketId: number,
  tripId: string | null
): { method: 'POST' | 'PUT' | 'PATCH'; template: string; params: Record<string, string | number> } {
  switch (actionCode) {
    case BamActionCode.INSTALL_PART:
      if (!tripId) throw Object.assign(new Error('Trip ID is required for INSTALL_PART.'), { statusCode: 400 });
      return { method: 'POST', template: bamEndpointTemplates.installPart, params: { tripId, id: ticketId } };
    case BamActionCode.REMOVE_PART:
      if (!tripId) throw Object.assign(new Error('Trip ID is required for REMOVE_PART.'), { statusCode: 400 });
      return { method: 'POST', template: bamEndpointTemplates.removePart, params: { tripId, id: ticketId } };
    case BamActionCode.REPLACE_PART:
      if (!tripId) throw Object.assign(new Error('Trip ID is required for REPLACE_PART.'), { statusCode: 400 });
      return { method: 'POST', template: bamEndpointTemplates.replacePart, params: { tripId, id: ticketId } };
    case BamActionCode.UPDATE_TRIP:
      if (!tripId) throw Object.assign(new Error('Trip ID is required for UPDATE_TRIP.'), { statusCode: 400 });
      return { method: 'PATCH', template: bamEndpointTemplates.updateTrip, params: { tripId, id: tripId } };
    case BamActionCode.ASSIGN_TRIP:
      if (!tripId) throw Object.assign(new Error('Trip ID is required for ASSIGN_TRIP.'), { statusCode: 400 });
      return { method: 'POST', template: bamEndpointTemplates.assignTrip, params: { tripId, id: tripId } };
    case BamActionCode.CANCEL_TRIP:
      if (!tripId) throw Object.assign(new Error('Trip ID is required for CANCEL_TRIP.'), { statusCode: 400 });
      return { method: 'POST', template: bamEndpointTemplates.cancelTrip, params: { tripId, id: tripId } };
    case BamActionCode.APPROVE_HELPDESK_TICKET:
      return { method: 'POST', template: bamEndpointTemplates.approveTicket, params: { id: ticketId } };
    case BamActionCode.REJECT_HELPDESK_TICKET:
      return { method: 'POST', template: bamEndpointTemplates.rejectTicket, params: { id: ticketId } };
    case BamActionCode.CLOSE_HELPDESK_TICKET:
      return { method: 'POST', template: bamEndpointTemplates.closeTicket, params: { id: ticketId } };
    default:
      throw Object.assign(new Error(`Unsupported BAM action code: ${actionCode}`), { statusCode: 400 });
  }
}

// Helper to normalize empty strings / literal "null" to null
function cleanEntityValue(val: unknown): string | null {
  if (val === null || val === undefined) return null;
  const s = String(val).trim();
  if (!s || s.toLowerCase() === 'null' || s.toLowerCase() === 'none' || s.toLowerCase() === 'n/a') {
    return null;
  }
  return s.slice(0, 200);
}

// Server-side Gemini classification using Interactions API
async function classifyWithGemini(input: {
  ticket: { id: number; title: string; description: string };
  trip?: Record<string, any> | null;
  possibleParts?: Array<Record<string, any>>;
}) {
  const ai = getGeminiClient();
  const started = Date.now();

  const contextData = {
    ticket: {
      id: input.ticket.id,
      title: String(input.ticket.title || '').slice(0, 300),
      description: String(input.ticket.description || '').slice(0, 4000),
    },
    trip: input.trip || null,
    possibleParts: Array.isArray(input.possibleParts) ? input.possibleParts.slice(0, 50) : [],
  };

  const systemInstruction = `You are the core AI Classifier for BAM 3 Enterprise Helpdesk Automation.
Analyze the ticket and extract structured entities dynamically.
NEVER generate SQL, URL paths, or execution code.
Return ONLY valid JSON matching the schema.
Supported intents: PART_INSTALLATION, PART_REMOVAL, PART_REPLACEMENT, TRIP_UPDATE, TRIP_ASSIGNMENT, TRIP_CANCELLATION, UNKNOWN.
Supported requestedAction values: INSTALL_PART, REMOVE_PART, REPLACE_PART, UPDATE_TRIP, ASSIGN_TRIP, CANCEL_TRIP, APPROVE_HELPDESK_TICKET, REJECT_HELPDESK_TICKET, CLOSE_HELPDESK_TICKET.
Confidence must be a number between 0.0 and 1.0.

CRITICAL ENTITY EXTRACTION RULES:
- Extract entities ONLY from the ticket text and provided context.
- If a field is not identified, return an empty string "" for that field (do NOT invent values).
- If no part is identified, return "" for partId, partNumber, partName, partCode, serialNumber, partDescription and include "partId" in missingInformation.
- If no trip is identified, return "" for tripId and include "tripId" in missingInformation.
- Never invent part names, part numbers, trip IDs, customer names, or serial numbers.`;

  const promptText = `Analyze this BAM Helpdesk Ticket context and extract intent and dynamic entities:\n${JSON.stringify(contextData, null, 2)}`;

  const schema = {
    type: 'object',
    properties: {
      intent: {
        type: 'string',
        enum: Object.values(TicketIntent),
      },
      confidence: { type: 'number' },
      entities: {
        type: 'object',
        properties: {
          ticketId: { type: 'string' },
          tripId: { type: 'string' },
          partId: { type: 'string' },
          partNumber: { type: 'string' },
          partName: { type: 'string' },
          partCode: { type: 'string' },
          serialNumber: { type: 'string' },
          partDescription: { type: 'string' },
        },
        required: [
          'ticketId',
          'tripId',
          'partId',
          'partNumber',
          'partName',
          'partCode',
          'serialNumber',
          'partDescription',
        ],
      },
      requestedAction: {
        type: 'string',
        enum: Object.values(BamActionCode),
      },
      missingInformation: {
        type: 'array',
        items: { type: 'string' },
      },
      requiresHumanReview: { type: 'boolean' },
      explanation: { type: 'string' },
    },
    required: [
      'intent',
      'confidence',
      'entities',
      'requestedAction',
      'missingInformation',
      'requiresHumanReview',
      'explanation',
    ],
  };

  let lastErr: any = null;
  for (let attempt = 0; attempt <= 2; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        system_instruction: systemInstruction,
        input: promptText,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema,
        },
      });

      const rawText = interaction.output_text?.trim() || '';
      if (!rawText) {
        throw new Error('Gemini API returned an empty classification response.');
      }
      const parsed = JSON.parse(rawText);
      const durationMs = Date.now() - started;

      const intent = Object.values(TicketIntent).includes(parsed.intent)
        ? (parsed.intent as TicketIntent)
        : TicketIntent.UNKNOWN;
      const requestedAction = Object.values(BamActionCode).includes(parsed.requestedAction)
        ? (parsed.requestedAction as BamActionCode)
        : BamActionCode.REJECT_HELPDESK_TICKET;
      const confidence =
        typeof parsed.confidence === 'number' && Number.isFinite(parsed.confidence)
          ? Math.max(0, Math.min(1, parsed.confidence))
          : 0;

      const rawEntities = parsed.entities || {};
      const entities: Record<string, string | null> = {
        ticketId: cleanEntityValue(rawEntities.ticketId) || String(input.ticket.id),
        tripId: cleanEntityValue(rawEntities.tripId),
        partId: cleanEntityValue(rawEntities.partId),
        partNumber: cleanEntityValue(rawEntities.partNumber),
        partName: cleanEntityValue(rawEntities.partName),
        partCode: cleanEntityValue(rawEntities.partCode) || cleanEntityValue(rawEntities.partNumber),
        serialNumber: cleanEntityValue(rawEntities.serialNumber),
        partDescription: cleanEntityValue(rawEntities.partDescription),
      };

      const missingSet = new Set<string>(
        Array.isArray(parsed.missingInformation)
          ? parsed.missingInformation.slice(0, 20).map((item: unknown) => String(item).slice(0, 64))
          : []
      );
      if (!entities.tripId) missingSet.add('tripId');
      if (
        (intent === TicketIntent.PART_INSTALLATION ||
          intent === TicketIntent.PART_REMOVAL ||
          intent === TicketIntent.PART_REPLACEMENT) &&
        !entities.partId &&
        !entities.partNumber &&
        !entities.partCode &&
        !entities.partName
      ) {
        missingSet.add('partId');
      }

      const missingInformation = Array.from(missingSet).slice(0, 20);
      const requiresHumanReview =
        Boolean(parsed.requiresHumanReview) ||
        confidence < 0.9 ||
        intent === TicketIntent.UNKNOWN ||
        missingInformation.length > 0;

      return {
        model: GEMINI_MODEL,
        promptVersion: 'v2.0',
        intent,
        confidence,
        requestedAction,
        entities,
        missingInformation,
        reasoningSummary: String(parsed.explanation || 'Classified by Gemini.').slice(0, 2000),
        requiresHumanReview,
        rawResponse: rawText.slice(0, 8000),
        durationMs,
      };
    } catch (err: any) {
      lastErr = err;
      const status = err?.status || err?.statusCode || 500;
      if ((status === 429 || status >= 500) && attempt < 2) {
        await new Promise((r) => setTimeout(r, 400 * Math.pow(2, attempt)));
        continue;
      }
      break;
    }
  }

  const upstreamStatus = lastErr?.status || lastErr?.statusCode;
  const msg = String(lastErr?.message || 'Gemini classification failed.');
  const error = new Error(
    upstreamStatus === 403 || upstreamStatus === 400
      ? `Gemini API error (${upstreamStatus}): Please check GEMINI_API_KEY in Settings > Secrets. ${msg}`
      : upstreamStatus === 429
      ? `Gemini API quota exceeded (429). Retry shortly or check billing tier. ${msg}`
      : `Gemini classification failed: ${msg}`
  );
  (error as any).statusCode = upstreamStatus === 429 ? 429 : upstreamStatus === 503 ? 503 : 502;
  throw error;
}

// ============================================================================
// REST API ROUTES
// ============================================================================

// 1. Public Health Check (Cloud Run startup & liveness probe)
app.get('/api/health', (_req: Request, res: Response) => {
  const bamUrl = getValidatedBamBaseUrl();
  res.json({
    status: 'Healthy',
    service: 'BAM AI Helpdesk Automation API',
    uptimeSec: Math.round((Date.now() - startedAtMs) / 1000),
    port: PORT,
    defaultMode: (process.env.AUTOMATION_MODE as SystemMode) || SystemMode.DRY_RUN,
    timestamp: new Date().toISOString(),
    geminiKeyConfigured: isGeminiConfigured(),
    geminiModel: GEMINI_MODEL,
    bamApiConfigured: Boolean(bamUrl),
    bamApiKeyConfigured: isBamApiKeyConfigured(),
    firebaseAuthReady,
  });
});

// 2. Non-secret System Configuration (Auth required)
app.get('/api/system/config', requireAuth, (_req: AuthenticatedRequest, res: Response) => {
  const bamUrl = getValidatedBamBaseUrl();
  res.json({
    bamApi: {
      configured: Boolean(bamUrl),
      origin: bamUrl ? bamUrl.origin : null,
      authKeyConfigured: isBamApiKeyConfigured(),
      timeoutMs: getBamTimeoutMs(),
      endpoints: bamEndpointTemplates,
    },
    defaultAutomationMode: (process.env.AUTOMATION_MODE as SystemMode) || SystemMode.DRY_RUN,
    configuredActions: Object.values(BamActionCode),
    aiProvider: {
      provider: 'Gemini',
      model: GEMINI_MODEL,
      configured: isGeminiConfigured(),
      status: isGeminiConfigured() ? 'CONFIGURED' : 'KEY_MISSING',
    },
    auth: {
      firebaseProjectId: firebaseProjectId || null,
      verifierReady: firebaseAuthReady,
    },
  });
});

// 3. Server-side Gemini Ticket Classification (Auth required)
app.post('/api/ai/classify', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const { ticket, trip, possibleParts } = req.body || {};
  if (!ticket || typeof ticket.id !== 'number' || typeof ticket.title !== 'string') {
    return res.status(400).json({ error: 'Invalid ticket payload. Expected { id: number, title: string, description: string }.' });
  }
  try {
    const decision = await classifyWithGemini({
      ticket: {
        id: ticket.id,
        title: ticket.title,
        description: typeof ticket.description === 'string' ? ticket.description : '',
      },
      trip: trip && typeof trip === 'object' ? trip : null,
      possibleParts: Array.isArray(possibleParts) ? possibleParts : [],
    });
    res.json({ success: true, decision });
  } catch (err: any) {
    res.status(err?.statusCode || 502).json({
      error: err?.message || 'AI classification failed.',
    });
  }
});

// 4. AI Inference Playground Sandbox (Auth required, zero external mutation)
app.post('/api/playground/analyze', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const { ticketText, tripId, partCode, rules: clientRules, trip: clientTrip, possibleParts } = req.body || {};
  if (!ticketText || typeof ticketText !== 'string' || !ticketText.trim()) {
    return res.status(400).json({ error: 'ticketText is required.' });
  }
  try {
    const decision = await classifyWithGemini({
      ticket: {
        id: 0,
        title: 'Playground Inference Test',
        description: ticketText.trim(),
      },
      trip: clientTrip || (tripId ? { id: String(tripId).trim() } : null),
      possibleParts: Array.isArray(possibleParts)
        ? possibleParts
        : partCode
        ? [{ partNumber: String(partCode).trim(), partCode: String(partCode).trim() }]
        : [],
    });

    const activeRules = Array.isArray(clientRules) ? clientRules : [];
    const matchingRule = activeRules
      .filter((r: any) => r && r.enabled && r.intent === decision.intent)
      .sort((a: any, b: any) => (b.priority || 0) - (a.priority || 0))[0] || null;

    const validations: Array<{ condition: string; passed: boolean; detail: string }> = [];
    if (!matchingRule) {
      validations.push({
        condition: 'Rule Exists',
        passed: false,
        detail: `No active rule matched intent '${decision.intent}'.`,
      });
    } else {
      validations.push({
        condition: 'AI Confidence Threshold',
        passed: decision.confidence >= matchingRule.minimumConfidence,
        detail: `Confidence ${(decision.confidence * 100).toFixed(1)}% vs minimum ${(matchingRule.minimumConfidence * 100).toFixed(1)}%`,
      });
      const resolvedTripId = decision.entities.tripId || (tripId ? String(tripId).trim() : null);
      validations.push({
        condition: 'Trip Identified',
        passed: !matchingRule.requireTripValidation || Boolean(resolvedTripId),
        detail: resolvedTripId ? `Trip #${resolvedTripId} identified.` : 'Trip not identified in request.',
      });
      const resolvedPart =
        decision.entities.partNumber ||
        decision.entities.partCode ||
        decision.entities.partId ||
        decision.entities.partName ||
        (partCode ? String(partCode).trim() : null);
      validations.push({
        condition: 'Part Identified',
        passed: !matchingRule.requirePartValidation || Boolean(resolvedPart),
        detail: resolvedPart ? `Part '${resolvedPart}' identified.` : 'Part not identified in request.',
      });
    }

    const allPassed = validations.every((v) => v.passed);
    res.json({
      decision,
      matchedRule: matchingRule,
      validations,
      wouldAutoApprove: Boolean(allPassed && matchingRule?.autoApprove),
      wouldAutoExecute: Boolean(allPassed && matchingRule?.autoExecute),
      requiresHumanReview: !allPassed || decision.requiresHumanReview,
      disclaimer: 'PLAYGROUND MODE: Live Gemini inference only. No external BAM 3 operations were executed.',
    });
  } catch (err: any) {
    res.status(err?.statusCode || 502).json({
      error: err?.message || 'Playground analysis failed.',
    });
  }
});

// 5. External BAM 3 API Connectivity Test (Auth required)
app.post('/api/bam/test-connection', requireAuth, async (_req: AuthenticatedRequest, res: Response) => {
  const baseUrl = getValidatedBamBaseUrl();
  if (!baseUrl) {
    return res.status(503).json({
      connected: false,
      configured: false,
      error: 'BAM_API_BASE_URL is not configured on the server.',
    });
  }
  try {
    const url = buildBamUrl(bamEndpointTemplates.listTickets, {});
    const result = await fetchWithRetry(url, { method: 'GET' }, 0);
    res.json({
      connected: result.ok,
      configured: true,
      origin: baseUrl.origin,
      statusCode: result.status,
      latencyMs: result.latencyMs,
      error: result.ok ? null : `BAM 3 API returned HTTP ${result.status}`,
    });
  } catch (err: any) {
    res.status(err?.statusCode || 502).json({
      connected: false,
      configured: true,
      origin: baseUrl.origin,
      error: err?.message || 'Failed to connect to BAM 3 API.',
    });
  }
});

// 6. External BAM 3 Tickets Read Proxy (Auth required)
app.get('/api/bam/tickets', requireAuth, async (_req: AuthenticatedRequest, res: Response) => {
  if (!getValidatedBamBaseUrl()) {
    return res.status(503).json({
      configured: false,
      error: 'BAM_API_BASE_URL is not configured. Set it in server environment variables to sync live tickets.',
      tickets: [],
    });
  }
  try {
    const url = buildBamUrl(bamEndpointTemplates.listTickets, {});
    const result = await fetchWithRetry(url, { method: 'GET' }, 1);
    if (!result.ok) {
      return res.status(result.status).json({
        configured: true,
        error: `BAM 3 API returned HTTP ${result.status}`,
        details: result.body,
      });
    }
    const rawList = Array.isArray(result.body)
      ? result.body
      : Array.isArray(result.body?.tickets)
      ? result.body.tickets
      : Array.isArray(result.body?.data)
      ? result.body.data
      : [];
    res.json({ configured: true, tickets: rawList, latencyMs: result.latencyMs });
  } catch (err: any) {
    res.status(err?.statusCode || 502).json({
      configured: true,
      error: err?.message || 'Failed to fetch tickets from BAM 3 API.',
    });
  }
});

// 7. External BAM 3 Trip Read Proxy (Auth required)
app.get('/api/bam/trips/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const tripId = String(req.params.id || '').trim();
  if (!/^[a-zA-Z0-9_\-]+$/.test(tripId) || tripId.length > 64) {
    return res.status(400).json({ error: 'Invalid trip ID format.' });
  }
  if (!getValidatedBamBaseUrl()) {
    return res.status(503).json({ configured: false, error: 'BAM_API_BASE_URL is not configured.' });
  }
  try {
    const url = buildBamUrl(bamEndpointTemplates.getTrip, { tripId, id: tripId });
    const result = await fetchWithRetry(url, { method: 'GET' }, 1);
    res.status(result.status).json({ configured: true, trip: result.ok ? result.body : null, latencyMs: result.latencyMs });
  } catch (err: any) {
    res.status(err?.statusCode || 502).json({ configured: true, error: err?.message || 'Failed to load trip.' });
  }
});

// 8. External BAM 3 Parts Read Proxy (Auth required)
app.get('/api/bam/parts', requireAuth, async (_req: AuthenticatedRequest, res: Response) => {
  if (!getValidatedBamBaseUrl()) {
    return res.status(503).json({ configured: false, error: 'BAM_API_BASE_URL is not configured.', parts: [] });
  }
  try {
    const url = buildBamUrl(bamEndpointTemplates.listParts, {});
    const result = await fetchWithRetry(url, { method: 'GET' }, 1);
    if (!result.ok) {
      return res.status(result.status).json({ configured: true, error: `BAM 3 API returned HTTP ${result.status}` });
    }
    const rawList = Array.isArray(result.body)
      ? result.body
      : Array.isArray(result.body?.parts)
      ? result.body.parts
      : Array.isArray(result.body?.data)
      ? result.body.data
      : [];
    res.json({ configured: true, parts: rawList, latencyMs: result.latencyMs });
  } catch (err: any) {
    res.status(err?.statusCode || 502).json({ configured: true, error: err?.message || 'Failed to load parts.' });
  }
});

// 9. External BAM 3 Action Executor Proxy (Auth required)
app.post('/api/bam/execute', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const { mode, ticketId, tripId, partCode, partNumber, partId, actionCode, idempotencyKey } = req.body || {};

  if (!Object.values(SystemMode).includes(mode)) {
    return res.status(400).json({ error: 'Invalid mode. Must be OFF, DRY_RUN, or LIVE.' });
  }
  if (!Object.values(BamActionCode).includes(actionCode)) {
    return res.status(400).json({ error: `Invalid actionCode: ${actionCode}` });
  }
  if (typeof ticketId !== 'number' || !Number.isInteger(ticketId) || ticketId < 1) {
    return res.status(400).json({ error: 'Valid positive integer ticketId is required.' });
  }
  if (typeof idempotencyKey !== 'string' || !idempotencyKey.trim() || idempotencyKey.length > 200) {
    return res.status(400).json({ error: 'Valid idempotencyKey is required.' });
  }

  const normalizedTripId = cleanEntityValue(tripId);
  const normalizedPart = cleanEntityValue(partNumber) || cleanEntityValue(partCode) || cleanEntityValue(partId);

  if (mode === SystemMode.OFF) {
    return res.status(409).json({ error: 'Automation mode is OFF. Execution blocked.' });
  }

  try {
    const endpoint = resolveActionEndpoint(actionCode as BamActionCode, ticketId, normalizedTripId);
    const requestPayload = {
      ticketId,
      tripId: normalizedTripId,
      partCode: normalizedPart,
      actionCode,
      requestedBy: req.user?.email || req.user?.uid || 'operator',
      idempotencyKey,
    };

    if (mode === SystemMode.DRY_RUN) {
      return res.json({
        status: 'DRY_RUN_SIMULATED',
        httpStatusCode: 200,
        requestPayload: {
          ...requestPayload,
          mode: 'DRY_RUN',
          method: endpoint.method,
          endpointTemplate: endpoint.template,
        },
        responsePayload: {
          status: 'WOULD_EXECUTE_SUCCESSFULLY',
          note: getValidatedBamBaseUrl()
            ? 'DRY_RUN active — external BAM 3 API was not called.'
            : 'DRY_RUN active — set BAM_API_BASE_URL for LIVE execution.',
        },
      });
    }

    // LIVE mode calls the configured external BAM 3 API endpoint
    if (!getValidatedBamBaseUrl()) {
      return res.status(503).json({
        status: 'FAILED',
        httpStatusCode: 503,
        errorMessage: 'BAM_API_BASE_URL is not configured. Cannot execute LIVE action.',
        requestPayload,
        responsePayload: { error: 'BAM_API_BASE_URL missing' },
      });
    }

    const url = buildBamUrl(endpoint.template, endpoint.params);
    const result = await fetchWithRetry(
      url,
      {
        method: endpoint.method,
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': idempotencyKey,
        },
        body: JSON.stringify(requestPayload),
      },
      2
    );

    if (!result.ok) {
      return res.status(result.status).json({
        status: 'FAILED',
        httpStatusCode: result.status,
        errorMessage: `External BAM 3 API returned HTTP ${result.status}`,
        requestPayload: { ...requestPayload, mode: 'LIVE', method: endpoint.method },
        responsePayload: result.body,
        latencyMs: result.latencyMs,
      });
    }

    res.json({
      status: 'SUCCESS',
      httpStatusCode: result.status,
      requestPayload: { ...requestPayload, mode: 'LIVE', method: endpoint.method },
      responsePayload: result.body,
      latencyMs: result.latencyMs,
    });
  } catch (err: any) {
    res.status(err?.statusCode || 502).json({
      status: 'FAILED',
      httpStatusCode: err?.statusCode || 502,
      errorMessage: err?.message || 'Execution failed.',
      requestPayload: { ticketId, tripId: normalizedTripId, partCode: normalizedPart, actionCode, mode },
      responsePayload: { error: err?.message || 'Execution failed.' },
    });
  }
});

// Unknown /api route JSON 404
app.use('/api/*', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Integrate Vite Middleware in Dev or serve isolated dist/client in Production
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const clientDistPath = path.join(process.cwd(), 'dist', 'client');
    app.use(express.static(clientDistPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(clientDistPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `[BAM AI Automation] Server listening on http://0.0.0.0:${PORT} (Gemini: ${isGeminiConfigured() ? GEMINI_MODEL : 'unconfigured'}, BAM 3: ${getValidatedBamBaseUrl() ? 'configured' : 'unconfigured'})`
    );
  });
}

startServer();
