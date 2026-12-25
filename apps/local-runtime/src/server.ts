import { LocalAiCompanion, SUGGESTED_AI_PROMPTS } from '@uvi/ai-companion';
import {
  computeAnalyticsSummary,
  computeSpatialHeatmap,
  formatAnalyticsReportCsv,
  type AnalyticsEventRecord,
} from '@uvi/analytics';
import {
  ExperienceManager,
  SafeAutomationEngine,
  type AutomationEventInput,
  type AutomationRuleSpec,
} from '@uvi/automations-experiences';
import { MultiCameraCoordinator, sanitizeRtspEndpoint } from '@uvi/camera-interfaces';
import {
  CONTRACT_VERSION,
  isValidEventTransition,
  validateAiQuestionRequest,
  validateAutomationRuleCreate,
  validateHandLandmarks,
  validateHeatmapRequest,
  validatePoseKeypoints,
  validatePrivacyPolicyUpdate,
  validateRtspRegistration,
  validateSelectiveDeleteRequest,
  validateTemporaryTrack,
  validateWsEnvelope,
  validateZonePolygon,
  type AiEvidenceContext,
  type AutomationCondition,
  type CameraAdapterType,
  type CameraSessionState,
  type EventLifecycleState,
  type HandLandmarks,
  type LocalAutomationActionType,
  type PoseKeypoints,
  type PrivacyDeleteScope,
  type RuntimeHealth,
  type SpatialCalibration,
  type WsEnvelope,
  type ZonePolygon,
} from '@uvi/contracts';
import { containsProhibitedClaim, EventLifecycleEngine } from '@uvi/event-engine';
import { analyzeHandGeometry } from '@uvi/hands-gestures';
import { analyzeTrackMotion, ZoneActivityMonitor, type ZoneTrackInput } from '@uvi/motion-zones';
import { ObjectInteractionMonitor, type ObjectTrackInput } from '@uvi/object-interactions';
import { analyzePosePosture } from '@uvi/pose-posture';
import { createLogger, isOriginAllowed, loadRuntimeConfig, type RuntimeConfig } from '@uvi/utilities';
import { UviDatabase, type AutomationRuleRow, type EventWithEvidence } from './db';
import { ModelRegistry } from './model-registry';
import { generatePairingToken, isHostLoopback, isValidToken, RateLimiter, readJsonBodyBounded } from './security';
import { VisionWorkerSupervisor } from './worker-supervisor';

const HIGH_DETAIL_MAX_P95_MS = 35;

const VALID_CAMERA_STATES = new Set<CameraSessionState>([
  'IDLE',
  'REQUESTING_PERMISSION',
  'LIVE',
  'STOPPED',
  'PERMISSION_DENIED',
  'DEVICE_LOST',
  'OVERLOADED',
  'ERROR',
]);

const VALID_ADAPTER_TYPES = new Set<CameraAdapterType>(['browser', 'usb', 'rtsp', 'replay']);

const VALID_EVENT_STATES = new Set<EventLifecycleState>([
  'DETECTED',
  'OBSERVING',
  'CONFIRMED',
  'EXPIRED',
  'RESOLVED',
  'DISMISSED',
]);

function csvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function safeDecodeParam(raw: string): string | null {
  try {
    return decodeURIComponent(raw);
  } catch {
    return null;
  }
}

interface LiveTelemetryState {
  queueDepth: number;
  droppedFrames: number;
  previewFps: number | null;
  analysisFps: number | null;
  p50LatencyMs: number | null;
  p95LatencyMs: number | null;
  overloaded: boolean;
  overloadReason: string | null;
}

const logger = createLogger('local-runtime');

export interface LocalRuntimeServerOptions {
  config?: RuntimeConfig;
  portOverride?: number;
  db?: UviDatabase;
  modelRegistry?: ModelRegistry;
  pairingToken?: string;
  rateLimitMax?: number;
  workerSupervisor?: VisionWorkerSupervisor;
  aiCompanion?: LocalAiCompanion;
  rtspEnabled?: boolean;
  multiCameraEnabled?: boolean;
  maxConcurrentCameras?: number;
}

export interface LocalRuntimeHandle {
  server: ReturnType<typeof Bun.serve>;
  port: number;
  pairingToken: string;
  db: UviDatabase;
  models: ModelRegistry;
  worker: VisionWorkerSupervisor | null;
  stop: () => Promise<void>;
}

function makeWsEnvelope<T>(type: string, correlationId: string, payload: T): WsEnvelope<T> {
  return {
    contractVersion: CONTRACT_VERSION,
    type,
    correlationId,
    sentAtUtc: new Date().toISOString(),
    payload,
  };
}

export function createLocalRuntimeServer(opts: LocalRuntimeServerOptions = {}): LocalRuntimeHandle {
  const cfg = opts.config ?? loadRuntimeConfig();
  const port = opts.portOverride ?? cfg.port;
  const pairingToken = opts.pairingToken ?? generatePairingToken();
  const db = opts.db ?? new UviDatabase(':memory:');
  const ownsDb = !opts.db;
  const models = opts.modelRegistry ?? new ModelRegistry();
  const worker = opts.workerSupervisor ?? null;
  const limiter = new RateLimiter(opts.rateLimitMax ?? 120, 60_000);
  const eventEngine = new EventLifecycleEngine();
  const aiCompanion = opts.aiCompanion ?? new LocalAiCompanion();
  const automationEngine = new SafeAutomationEngine();
  const experienceManager = new ExperienceManager();
  const rtspEnabled = opts.rtspEnabled ?? process.env.UVI_ENABLE_RTSP === '1';
  const multiCameraEnabled = opts.multiCameraEnabled ?? process.env.UVI_ENABLE_MULTI_CAMERA === '1';
  const multiCamera = new MultiCameraCoordinator({
    rtspEnabled,
    multiCameraEnabled,
    maxConcurrentCameras: opts.maxConcurrentCameras,
  });
  const wsClients = new Set<{ send(data: string): void }>();

  const parseRuleRow = (r: AutomationRuleRow): AutomationRuleSpec => ({
    id: r.id,
    name: r.name,
    triggerEventType: r.trigger_event_type,
    conditions: JSON.parse(r.conditions_json) as AutomationCondition[],
    actionType: r.action_type,
    actionConfig: JSON.parse(r.action_config_json) as Record<string, unknown>,
    cooldownMs: r.cooldown_ms,
    enabled: r.is_enabled === 1,
  });

  const dispatchConfirmedEvent = (
    ev: EventWithEvidence,
    correlationId: string,
    extra: { fingerCount?: number | null } = {}
  ) => {
    if (ev.lifecycle_state !== 'CONFIRMED') return;
    const autoEvent: AutomationEventInput = {
      id: ev.id,
      sessionId: ev.session_id,
      sourceId: ev.source_id,
      zoneId: ev.zone_id,
      eventType: ev.event_type,
      category: ev.category,
      lifecycleState: ev.lifecycle_state,
      summary: ev.summary,
      fingerCount: extra.fingerCount ?? null,
      evidenceCount: ev.evidence.length,
    };
    const rules = db.listAutomationRules().map(parseRuleRow);
    const execs = automationEngine.evaluateConfirmedEvent(rules, autoEvent);
    for (const rec of execs) {
      db.recordAutomationExecution({
        id: rec.id,
        ruleId: rec.ruleId,
        eventId: rec.eventId,
        status: rec.status,
        detail: rec.detail,
        executedAtUtc: rec.executedAtUtc,
      });
      broadcast('automation.executed', correlationId, rec);
    }
    const updatedExps = experienceManager.handleConfirmedEvent(autoEvent);
    if (updatedExps.length > 0) {
      broadcast('experience.updated', correlationId, { states: experienceManager.getStates(), updated: updatedExps });
    }
  };
  const telemetry: LiveTelemetryState = {
    queueDepth: 0,
    droppedFrames: 0,
    previewFps: null,
    analysisFps: null,
    p50LatencyMs: null,
    p95LatencyMs: null,
    overloaded: false,
    overloadReason: null,
  };

  const resetTelemetry = () => {
    telemetry.queueDepth = 0;
    telemetry.previewFps = null;
    telemetry.analysisFps = null;
    telemetry.overloaded = false;
    telemetry.overloadReason = null;
  };

  const broadcast = (type: string, correlationId: string, payload: unknown) => {
    const msg = JSON.stringify(makeWsEnvelope(type, correlationId, payload));
    for (const c of wsClients) {
      try {
        c.send(msg);
      } catch {
        // drop dead client
      }
    }
  };

  const buildAnalyticsSummary = (sourceId?: string, sessionId?: string, bucketMinutes = 60) => {
    const safeMin = Number.isFinite(bucketMinutes) ? Math.max(1, Math.min(1440, Math.floor(bucketMinutes))) : 60;
    const rows = db.listEventsFiltered({ sourceId, sessionId, limit: 500 });
    const records: AnalyticsEventRecord[] = rows.map((r) => ({
      id: r.id,
      sourceId: r.source_id,
      zoneId: r.zone_id,
      eventType: r.event_type,
      category: r.category,
      lifecycleState: r.lifecycle_state,
      startedAtUtc: r.started_at_utc,
      confirmedAtUtc: r.confirmed_at_utc,
      endedAtUtc: r.ended_at_utc,
    }));
    const zonesById = new Map(db.listZones(sourceId).map((z) => [z.id, z.name]));
    return computeAnalyticsSummary(records, {
      sourceId: sourceId ?? null,
      zonesById,
      bucketSizeMs: safeMin * 60_000,
    });
  };

  const buildHealth = (): RuntimeHealth & {
    contractVersion: string;
    phase: string;
    activeProfile: string;
    overloaded: boolean;
    overloadReason: string | null;
    p50LatencyMs: number | null;
    p95LatencyMs: number | null;
  } => ({
    contractVersion: CONTRACT_VERSION,
    phase: 'P17',
    activeProfile: db.getActiveProfile()?.id ?? 'balanced',
    overloaded: telemetry.overloaded,
    overloadReason: telemetry.overloadReason,
    p50LatencyMs: telemetry.p50LatencyMs,
    p95LatencyMs: telemetry.p95LatencyMs,
    bindAddress: '127.0.0.1',
    gatewayReady: true,
    visionWorkerHealthy: worker ? worker.getStatus().healthy : false,
    activeSessions: db.listSessions().filter((s) => s.state === 'LIVE' || s.state === 'IDLE').length,
    queueDepth: telemetry.queueDepth,
    droppedFrames: telemetry.droppedFrames,
    previewFps: telemetry.previewFps,
    analysisFps: telemetry.analysisFps,
    rawVideoStored: false,
    checkedAtUtc: new Date().toISOString(),
  });

  const server = Bun.serve<{ correlationId: string }>({
    hostname: cfg.host,
    port,
    async fetch(req, srv) {
      const correlationId = req.headers.get('x-correlation-id') ?? crypto.randomUUID();
      const host = req.headers.get('host');
      const origin = req.headers.get('origin');
      const url = new URL(req.url);

      // 1. Strict DNS-rebinding Host validation
      if (!isHostLoopback(host)) {
        logger.warn('Rejected non-loopback Host header', { host, path: url.pathname }, correlationId);
        return Response.json(
          { error: 'Forbidden Host header. Loopback binding required.' },
          { status: 403, headers: { 'x-correlation-id': correlationId } }
        );
      }

      // 2. Strict Origin allowlist validation
      if (!isOriginAllowed(origin, cfg.allowedOrigins)) {
        logger.warn('Rejected untrusted origin', { path: url.pathname, origin }, correlationId);
        return Response.json(
          { error: 'Forbidden origin. UVI local runtime only trusts configured loopback origins.' },
          { status: 403, headers: { 'x-correlation-id': correlationId } }
        );
      }

      // 3. Sliding-window rate limit
      const rl = limiter.check(origin ?? 'local');
      if (!rl.allowed) {
        return Response.json(
          { error: 'Rate limit exceeded.' },
          { status: 429, headers: { 'retry-after': String(Math.ceil(rl.retryAfterMs / 1000)), 'x-correlation-id': correlationId } }
        );
      }

      const corsHeaders: Record<string, string> = {
        'x-correlation-id': correlationId,
        'cache-control': 'no-store',
        ...(origin ? { 'access-control-allow-origin': origin, vary: 'Origin' } : {}),
      };

      if (req.method === 'OPTIONS') {
        return new Response(null, {
          status: 204,
          headers: {
            ...corsHeaders,
            'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
            'access-control-allow-headers': 'content-type,x-correlation-id,x-uvi-token',
          },
        });
      }

      const requireAuth = (): Response | null => {
        const provided = req.headers.get('x-uvi-token');
        if (!isValidToken(provided, pairingToken)) {
          logger.warn('Unauthorized access attempt', { path: url.pathname, method: req.method }, correlationId);
          return Response.json(
            { error: 'Unauthorized. Valid local pairing token (x-uvi-token) required.' },
            { status: 401, headers: corsHeaders }
          );
        }
        return null;
      };

      // WebSocket upgrade (strictly authenticated + validated Origin/Host)
      if (url.pathname === '/api/v1/ws') {
        const provided = req.headers.get('x-uvi-token') ?? url.searchParams.get('token');
        if (!isValidToken(provided, pairingToken)) {
          return Response.json({ error: 'Unauthorized WebSocket handshake.' }, { status: 401, headers: corsHeaders });
        }
        const ok = srv.upgrade(req, { data: { correlationId } });
        return ok ? undefined : Response.json({ error: 'WebSocket upgrade failed.' }, { status: 400, headers: corsHeaders });
      }

      // Public loopback liveness & readiness
      if (req.method === 'GET' && (url.pathname === '/api/v1/health' || url.pathname === '/api/v1/ready')) {
        return Response.json(buildHealth(), { headers: corsHeaders });
      }

      if (req.method === 'GET' && url.pathname === '/api/v1/capabilities') {
        return Response.json(
          {
            contractVersion: CONTRACT_VERSION,
            phase: 'P17',
            platform: process.platform,
            arch: process.arch,
            bunVersion: Bun.version,
            rawVideoSavedByDefault: false,
            cloudInferenceEnabled: false,
            multiCameraEnabled,
            rtspEnabled,
            crossCameraReIdEnabled: false,
            vlmConnected: false,
            visionWorker: worker ? worker.getStatus() : { running: false, healthy: false },
          },
          { headers: corsHeaders }
        );
      }

      if (req.method === 'GET' && url.pathname === '/api/v1/multi-camera/status') {
        return Response.json(multiCamera.getSnapshot(), { headers: corsHeaders });
      }

      if (req.method === 'GET' && url.pathname === '/api/v1/cameras') {
        return Response.json({ cameras: db.listCameras() }, { headers: corsHeaders });
      }

      if (req.method === 'POST' && url.pathname === '/api/v1/cameras') {
        const deny = requireAuth();
        if (deny) return deny;
        const body = await readJsonBodyBounded(req);
        if (!body.ok) return Response.json({ error: body.error }, { status: body.status, headers: corsHeaders });
        if (!isPlainObject(body.data)) {
          return Response.json({ error: 'Camera payload must be a JSON object.' }, { status: 400, headers: corsHeaders });
        }
        const camRaw = validateWsEnvelope({
          contractVersion: CONTRACT_VERSION,
          type: 'camera.upsert',
          correlationId,
          sentAtUtc: new Date().toISOString(),
          payload: body.data,
        });
        if (!camRaw.ok) {
          return Response.json({ error: camRaw.errors.join('; ') }, { status: 400, headers: corsHeaders });
        }
        const id = typeof body.data.id === 'string' ? body.data.id.trim() : '';
        const name = typeof body.data.name === 'string' ? body.data.name.trim() : '';
        const adapterType = typeof body.data.adapterType === 'string' ? body.data.adapterType.trim() : '';
        if (!id || !/^[a-zA-Z0-9._:-]{1,128}$/.test(id)) {
          return Response.json({ error: 'Valid camera id is required (alphanumeric, . _ : -).' }, { status: 400, headers: corsHeaders });
        }
        if (!name || name.length > 160) {
          return Response.json({ error: 'Camera name is required (max 160 chars).' }, { status: 400, headers: corsHeaders });
        }
        if (!VALID_ADAPTER_TYPES.has(adapterType as CameraAdapterType)) {
          return Response.json({ error: 'Invalid adapterType.' }, { status: 400, headers: corsHeaders });
        }
        let redactedEndpoint: string | null = null;
        if (adapterType === 'rtsp') {
          if (!rtspEnabled) {
            return Response.json(
              {
                error:
                  'RTSP / network camera adapter is phase-gated (default disabled). Set UVI_ENABLE_RTSP=1 after codec/licence review.',
              },
              { status: 403, headers: corsHeaders }
            );
          }
          const regCheck = validateRtspRegistration(body.data);
          if (!regCheck.ok) {
            return Response.json({ error: regCheck.errors.join('; ') }, { status: 400, headers: corsHeaders });
          }
          const sanitized = sanitizeRtspEndpoint(String(body.data.endpoint));
          if (!sanitized.ok) {
            return Response.json({ error: sanitized.error }, { status: 400, headers: corsHeaders });
          }
          redactedEndpoint = sanitized.redactedEndpoint;
        }
        const deviceKey =
          adapterType === 'rtsp'
            ? null
            : typeof body.data.deviceKey === 'string' && body.data.deviceKey.trim()
              ? body.data.deviceKey.trim().slice(0, 256)
              : null;
        const camera = db.upsertCamera({
          id,
          name,
          adapterType: adapterType as CameraAdapterType,
          deviceKey,
          redactedEndpoint,
          isEnabled: typeof body.data.isEnabled === 'boolean' ? body.data.isEnabled : true,
        });
        db.recordAudit(correlationId, 'camera.upserted', {
          cameraId: camera.id,
          adapterType: camera.adapter_type,
          redactedEndpoint: camera.redacted_endpoint,
        });
        if (adapterType === 'rtsp') {
          return Response.json(
            {
              camera,
              credentialStored: false,
              licenseAcknowledged: true,
              ingestStatus: 'PHASE_GATED_NO_ACTIVE_DECODER',
            },
            { status: 201, headers: corsHeaders }
          );
        }
        return Response.json({ camera }, { status: 201, headers: corsHeaders });
      }

      const cameraIdMatch = url.pathname.match(/^\/api\/v1\/cameras\/([^/]+)$/);
      if (cameraIdMatch && (req.method === 'GET' || req.method === 'DELETE')) {
        const camId = safeDecodeParam(cameraIdMatch[1]!);
        if (camId === null) {
          return Response.json({ error: 'Malformed URL parameter encoding.' }, { status: 400, headers: corsHeaders });
        }
        if (req.method === 'GET') {
          const cam = db.getCamera(camId);
          if (!cam) {
            return Response.json({ error: `Camera "${camId}" not found.` }, { status: 404, headers: corsHeaders });
          }
          return Response.json({ camera: cam }, { headers: corsHeaders });
        }
        const deny = requireAuth();
        if (deny) return deny;
        if (camId === 'replay-synthetic') {
          return Response.json(
            { error: 'Built-in synthetic replay source cannot be deleted.' },
            { status: 409, headers: corsHeaders }
          );
        }
        const deleted = db.deleteCamera(camId);
        if (!deleted) {
          return Response.json({ error: `Camera "${camId}" not found.` }, { status: 404, headers: corsHeaders });
        }
        const clearedSlots = multiCamera.stopSource(camId);
        db.recordAudit(correlationId, 'camera.deleted', { cameraId: camId, clearedSlots });
        return Response.json({ deleted: true, cameraId: camId, clearedSlots }, { headers: corsHeaders });
      }

      if (req.method === 'GET' && url.pathname === '/api/v1/sessions') {
        return Response.json({ sessions: db.listSessions() }, { headers: corsHeaders });
      }

      if (req.method === 'POST' && url.pathname === '/api/v1/sessions') {
        const deny = requireAuth();
        if (deny) return deny;
        const body = await readJsonBodyBounded(req);
        if (!body.ok) return Response.json({ error: body.error }, { status: body.status, headers: corsHeaders });
        if (!isPlainObject(body.data)) {
          return Response.json({ error: 'Session payload must be a JSON object.' }, { status: 400, headers: corsHeaders });
        }
        const sourceId =
          typeof body.data.sourceId === 'string' && body.data.sourceId.trim()
            ? body.data.sourceId.trim()
            : 'replay-synthetic';
        const cam = db.getCamera(sourceId);
        if (!cam) {
          return Response.json(
            { error: `Unknown camera sourceId "${sourceId}". Register the camera source first.` },
            { status: 404, headers: corsHeaders }
          );
        }
        const session = db.createSession({
          sourceId,
          width: typeof body.data.width === 'number' && Number.isFinite(body.data.width) ? body.data.width : undefined,
          height: typeof body.data.height === 'number' && Number.isFinite(body.data.height) ? body.data.height : undefined,
          fps: typeof body.data.fps === 'number' && Number.isFinite(body.data.fps) ? body.data.fps : undefined,
        });
        multiCamera.registerSession({
          sessionId: session.id,
          sourceId: session.source_id,
          adapterType: cam.adapter_type,
          state: 'IDLE',
          isSimulatedReplay: cam.adapter_type === 'replay',
          startedAtUtc: session.started_at_utc,
        });
        db.recordAudit(correlationId, 'session.created', { sessionId: session.id, sourceId });
        broadcast('camera.state', correlationId, { sessionId: session.id, sourceId: session.source_id, state: session.state });
        return Response.json({ session }, { status: 201, headers: corsHeaders });
      }

      const sessionStateMatch = url.pathname.match(/^\/api\/v1\/sessions\/([^/]+)\/state$/);
      if (req.method === 'PATCH' && sessionStateMatch) {
        const deny = requireAuth();
        if (deny) return deny;
        const sessionId = safeDecodeParam(sessionStateMatch[1]!);
        if (sessionId === null) {
          return Response.json({ error: 'Malformed URL parameter encoding.' }, { status: 400, headers: corsHeaders });
        }
        const body = await readJsonBodyBounded(req);
        if (!body.ok) return Response.json({ error: body.error }, { status: body.status, headers: corsHeaders });
        if (!isPlainObject(body.data)) {
          return Response.json({ error: 'Session state payload must be a JSON object.' }, { status: 400, headers: corsHeaders });
        }
        const nextState = typeof body.data.state === 'string' ? body.data.state.trim() : '';
        if (!VALID_CAMERA_STATES.has(nextState as CameraSessionState)) {
          return Response.json({ error: `Invalid camera session state "${nextState}".` }, { status: 400, headers: corsHeaders });
        }
        const existingSess = db.getSession(sessionId);
        if (!existingSess) {
          return Response.json({ error: `Session "${sessionId}" not found.` }, { status: 404, headers: corsHeaders });
        }
        if (nextState === 'LIVE' || nextState === 'REQUESTING_PERMISSION' || nextState === 'OVERLOADED') {
          const gateCheck = multiCamera.canActivate(existingSess.source_id);
          if (!gateCheck.ok) {
            return Response.json({ error: gateCheck.error, code: gateCheck.code }, { status: 409, headers: corsHeaders });
          }
        }
        const updated = db.updateSessionState(sessionId, {
          state: nextState as CameraSessionState,
          width: typeof body.data.width === 'number' && Number.isFinite(body.data.width) ? body.data.width : undefined,
          height: typeof body.data.height === 'number' && Number.isFinite(body.data.height) ? body.data.height : undefined,
          fps: typeof body.data.fps === 'number' && Number.isFinite(body.data.fps) ? body.data.fps : undefined,
          endReason: typeof body.data.endReason === 'string' ? body.data.endReason.slice(0, 128) : undefined,
        });
        if (!updated) {
          return Response.json({ error: `Session "${sessionId}" not found.` }, { status: 404, headers: corsHeaders });
        }
        const camForSess = db.getCamera(updated.source_id);
        multiCamera.syncSessionState({
          sessionId: updated.id,
          sourceId: updated.source_id,
          adapterType: camForSess?.adapter_type ?? 'browser',
          state: updated.state as CameraSessionState,
          isSimulatedReplay: camForSess?.adapter_type === 'replay',
          startedAtUtc: updated.started_at_utc,
        });
        db.recordAudit(correlationId, 'session.state_updated', {
          sessionId: updated.id,
          state: updated.state,
          endReason: updated.end_reason,
        });
        broadcast('camera.state', correlationId, {
          sessionId: updated.id,
          sourceId: updated.source_id,
          state: updated.state,
          width: updated.negotiated_width,
          height: updated.negotiated_height,
          fps: updated.negotiated_fps,
        });
        return Response.json({ session: updated }, { headers: corsHeaders });
      }

      if (req.method === 'POST' && url.pathname === '/api/v1/stop-all') {
        const deny = requireAuth();
        if (deny) return deny;
        const stopped = db.stopAllSessions('USER_STOP_ALL');
        eventEngine.expireAllActive();
        const expiredEvents = db.expireOpenEvents();
        const stoppedExperiences = experienceManager.stopAll();
        multiCamera.stopAll();
        automationEngine.reset();
        resetTelemetry();
        db.recordAudit(correlationId, 'session.stop_all', { stoppedCount: stopped, expiredEvents, stoppedExperiences });
        broadcast('session.stopped', correlationId, { stoppedCount: stopped, expiredEvents, stoppedExperiences });
        return Response.json(
          { stoppedCount: stopped, expiredEvents, stoppedExperiences, telemetry: buildHealth() },
          { headers: corsHeaders }
        );
      }

      if (req.method === 'GET' && url.pathname === '/api/v1/profiles') {
        return Response.json(
          {
            activeProfileId: db.getActiveProfile()?.id ?? 'balanced',
            profiles: db.listProfiles(),
          },
          { headers: corsHeaders }
        );
      }

      if (req.method === 'POST' && url.pathname === '/api/v1/profiles/active') {
        const deny = requireAuth();
        if (deny) return deny;
        const body = await readJsonBodyBounded(req);
        if (!body.ok) return Response.json({ error: body.error }, { status: body.status, headers: corsHeaders });
        if (!isPlainObject(body.data)) {
          return Response.json({ error: 'Profile payload must be a JSON object.' }, { status: 400, headers: corsHeaders });
        }
        const profileId = typeof body.data.profileId === 'string' ? body.data.profileId.trim() : '';
        const profile = db.getProfile(profileId);
        if (!profile) {
          return Response.json({ error: `Unknown processing profile "${profileId}".` }, { status: 404, headers: corsHeaders });
        }
        if (profile.id === 'high-detail' && (telemetry.p95LatencyMs === null || telemetry.p95LatencyMs >= HIGH_DETAIL_MAX_P95_MS)) {
          return Response.json(
            {
              error: `High Detail profile is gated until measured p95 latency is < ${HIGH_DETAIL_MAX_P95_MS} ms (current: ${
                telemetry.p95LatencyMs === null ? 'unmeasured' : `${telemetry.p95LatencyMs.toFixed(2)} ms`
              }).`,
            },
            { status: 409, headers: corsHeaders }
          );
        }
        const updated = db.setActiveProfile(profile.id)!;
        db.recordAudit(correlationId, 'profile.changed', { profileId: updated.id });
        broadcast('runtime.profile_changed', correlationId, {
          activeProfileId: updated.id,
          targetAnalysisFps: updated.target_analysis_fps,
          maxQueueDepth: updated.max_queue_depth,
        });
        return Response.json({ activeProfileId: updated.id, profile: updated }, { headers: corsHeaders });
      }

      if (req.method === 'POST' && url.pathname === '/api/v1/pipeline/telemetry') {
        const deny = requireAuth();
        if (deny) return deny;
        const body = await readJsonBodyBounded(req);
        if (!body.ok) return Response.json({ error: body.error }, { status: body.status, headers: corsHeaders });
        if (!isPlainObject(body.data)) {
          return Response.json({ error: 'Telemetry payload must be a JSON object.' }, { status: 400, headers: corsHeaders });
        }
        const rawCheck = validateWsEnvelope({
          contractVersion: CONTRACT_VERSION,
          type: 'runtime.telemetry',
          correlationId,
          sentAtUtc: new Date().toISOString(),
          payload: body.data,
        });
        if (!rawCheck.ok) {
          return Response.json({ error: rawCheck.errors.join('; ') }, { status: 400, headers: corsHeaders });
        }
        const d = body.data;
        const prevOverloaded = telemetry.overloaded;
        if (typeof d.queueDepth === 'number' && Number.isFinite(d.queueDepth) && d.queueDepth >= 0) {
          telemetry.queueDepth = Math.floor(d.queueDepth);
        }
        if (typeof d.droppedFrames === 'number' && Number.isFinite(d.droppedFrames) && d.droppedFrames >= 0) {
          telemetry.droppedFrames = Math.floor(d.droppedFrames);
        }
        if (d.previewFps === null || (typeof d.previewFps === 'number' && Number.isFinite(d.previewFps) && d.previewFps >= 0)) {
          telemetry.previewFps = d.previewFps;
        }
        if (d.analysisFps === null || (typeof d.analysisFps === 'number' && Number.isFinite(d.analysisFps) && d.analysisFps >= 0)) {
          telemetry.analysisFps = d.analysisFps;
        }
        if (d.p50LatencyMs === null || (typeof d.p50LatencyMs === 'number' && Number.isFinite(d.p50LatencyMs) && d.p50LatencyMs >= 0)) {
          telemetry.p50LatencyMs = d.p50LatencyMs;
        }
        if (d.p95LatencyMs === null || (typeof d.p95LatencyMs === 'number' && Number.isFinite(d.p95LatencyMs) && d.p95LatencyMs >= 0)) {
          telemetry.p95LatencyMs = d.p95LatencyMs;
        }
        if (typeof d.overloaded === 'boolean') {
          telemetry.overloaded = d.overloaded;
        }
        if (d.overloadReason === null || typeof d.overloadReason === 'string') {
          telemetry.overloadReason = d.overloadReason === null ? null : d.overloadReason.slice(0, 240);
        }
        const snap = buildHealth();
        if (!prevOverloaded && telemetry.overloaded) {
          broadcast('runtime.overloaded', correlationId, {
            reason: telemetry.overloadReason,
            recommendedProfileId: 'low-resource',
            queueDepth: telemetry.queueDepth,
            droppedFrames: telemetry.droppedFrames,
            p95LatencyMs: telemetry.p95LatencyMs,
          });
        } else {
          broadcast('runtime.status', correlationId, snap);
        }
        return Response.json({ health: snap }, { headers: corsHeaders });
      }

      if (req.method === 'GET' && url.pathname === '/api/v1/modules') {
        return Response.json({ modules: db.listModules() }, { headers: corsHeaders });
      }

      const modulePatchMatch = url.pathname.match(/^\/api\/v1\/modules\/([^/]+)$/);
      if (req.method === 'PATCH' && modulePatchMatch) {
        const deny = requireAuth();
        if (deny) return deny;
        const moduleId = safeDecodeParam(modulePatchMatch[1]!);
        if (moduleId === null) {
          return Response.json({ error: 'Malformed URL parameter encoding.' }, { status: 400, headers: corsHeaders });
        }
        const body = await readJsonBodyBounded(req);
        if (!body.ok) return Response.json({ error: body.error }, { status: body.status, headers: corsHeaders });
        if (!isPlainObject(body.data)) {
          return Response.json({ error: 'Module patch payload must be a JSON object.' }, { status: 400, headers: corsHeaders });
        }
        const d = body.data;
        if (d.isEnabled !== undefined && typeof d.isEnabled !== 'boolean') {
          return Response.json({ error: 'isEnabled must be a boolean.' }, { status: 400, headers: corsHeaders });
        }
        if (
          d.samplingFps !== undefined &&
          (typeof d.samplingFps !== 'number' || !Number.isFinite(d.samplingFps) || d.samplingFps < 1 || d.samplingFps > 30)
        ) {
          return Response.json({ error: 'samplingFps must be a number between 1 and 30.' }, { status: 400, headers: corsHeaders });
        }
        if (
          d.threshold !== undefined &&
          (typeof d.threshold !== 'number' || !Number.isFinite(d.threshold) || d.threshold < 0.1 || d.threshold > 0.95)
        ) {
          return Response.json({ error: 'threshold must be a number between 0.1 and 0.95.' }, { status: 400, headers: corsHeaders });
        }
        const updated = db.updateModule(moduleId, {
          isEnabled: d.isEnabled,
          samplingFps: d.samplingFps,
          threshold: d.threshold,
        });
        if (!updated) {
          return Response.json({ error: `Module "${moduleId}" not found.` }, { status: 404, headers: corsHeaders });
        }
        db.recordAudit(correlationId, 'module.updated', {
          moduleId: updated.id,
          isEnabled: updated.is_enabled === 1,
          samplingFps: updated.sampling_fps,
          threshold: updated.threshold,
        });
        broadcast('module.updated', correlationId, { module: updated });
        return Response.json({ module: updated }, { headers: corsHeaders });
      }

      const sessionTracksMatch = url.pathname.match(/^\/api\/v1\/sessions\/([^/]+)\/tracks$/);
      if (sessionTracksMatch && (req.method === 'GET' || req.method === 'POST')) {
        const sessionId = safeDecodeParam(sessionTracksMatch[1]!);
        if (sessionId === null) {
          return Response.json({ error: 'Malformed URL parameter encoding.' }, { status: 400, headers: corsHeaders });
        }
        if (req.method === 'GET') {
          if (!db.getSession(sessionId)) {
            return Response.json({ error: `Session "${sessionId}" not found.` }, { status: 404, headers: corsHeaders });
          }
          return Response.json({ sessionId, tracks: db.listSessionTracks(sessionId) }, { headers: corsHeaders });
        }
        const deny = requireAuth();
        if (deny) return deny;
        if (!db.getSession(sessionId)) {
          return Response.json({ error: `Session "${sessionId}" not found.` }, { status: 404, headers: corsHeaders });
        }
        const body = await readJsonBodyBounded(req);
        if (!body.ok) return Response.json({ error: body.error }, { status: body.status, headers: corsHeaders });
        const check = validateTemporaryTrack(body.data);
        if (!check.ok) {
          return Response.json({ error: check.errors.join('; ') }, { status: 400, headers: corsHeaders });
        }
        const t = body.data as Record<string, unknown>;
        if (t.sessionId !== sessionId) {
          return Response.json({ error: 'Track sessionId must match URL sessionId.' }, { status: 400, headers: corsHeaders });
        }
        if (
          typeof t.trackId !== 'string' ||
          !t.trackId.trim() ||
          typeof t.entityClass !== 'string' ||
          !t.entityClass.trim() ||
          typeof t.firstFrameId !== 'number' ||
          !Number.isInteger(t.firstFrameId) ||
          t.firstFrameId <= 0 ||
          typeof t.lastFrameId !== 'number' ||
          !Number.isInteger(t.lastFrameId) ||
          t.lastFrameId < t.firstFrameId
        ) {
          return Response.json(
            { error: 'trackId, entityClass, positive firstFrameId, and lastFrameId >= firstFrameId are required.' },
            { status: 400, headers: corsHeaders }
          );
        }
        const saved = db.upsertTrackedEntity({
          id: t.trackId.trim(),
          sessionId,
          tempLabel: String(t.tempLabel),
          entityClass: t.entityClass.trim().toLowerCase(),
          firstFrameId: t.firstFrameId,
          lastFrameId: t.lastFrameId,
        });
        db.recordAudit(correlationId, 'track.upserted', { sessionId, trackId: saved.id, tempLabel: saved.temp_label });
        broadcast('track.updated', correlationId, { track: saved });
        return Response.json({ track: saved }, { status: 201, headers: corsHeaders });
      }

      if (req.method === 'GET' && url.pathname === '/api/v1/detections/status') {
        const approvedReady = models
          .list()
          .filter((m) => m.approvalStatus === 'APPROVED' && m.lifecycleState === 'READY').length;
        return Response.json(
          {
            contractVersion: CONTRACT_VERSION,
            phase: 'P17',
            status: approvedReady > 0 ? 'READY' : 'MODEL_UNAVAILABLE',
            modelLoaded: approvedReady > 0,
            approvedModelsCount: approvedReady,
            workerStatus: worker ? worker.getStatus() : null,
            modules: db.listModules(),
            reason:
              approvedReady > 0
                ? 'Approved local detection model ready.'
                : 'No approved, SHA-256-verified detection model is installed. Candidate manifests remain UNDER_EVALUATION; zero fabricated detections are emitted.',
          },
          { headers: corsHeaders }
        );
      }

      if (req.method === 'POST' && url.pathname === '/api/v1/gestures/evaluate') {
        const deny = requireAuth();
        if (deny) return deny;
        const body = await readJsonBodyBounded(req);
        if (!body.ok) return Response.json({ error: body.error }, { status: body.status, headers: corsHeaders });
        if (!isPlainObject(body.data)) {
          return Response.json({ error: 'Gesture evaluate payload must be a JSON object.' }, { status: 400, headers: corsHeaders });
        }
        const topRaw = validateWsEnvelope({
          contractVersion: CONTRACT_VERSION,
          type: 'gestures.evaluate',
          correlationId,
          sentAtUtc: new Date().toISOString(),
          payload: body.data,
        });
        if (!topRaw.ok) {
          return Response.json({ error: topRaw.errors.join('; ') }, { status: 400, headers: corsHeaders });
        }
        const check = validateHandLandmarks(body.data.hand);
        if (!check.ok) {
          return Response.json({ error: check.errors.join('; ') }, { status: 400, headers: corsHeaders });
        }
        const configPatch = isPlainObject(body.data.config) ? body.data.config : undefined;
        const observation = analyzeHandGeometry(body.data.hand as HandLandmarks, configPatch);
        return Response.json({ observation }, { headers: corsHeaders });
      }

      if (req.method === 'POST' && url.pathname === '/api/v1/pose/evaluate') {
        const deny = requireAuth();
        if (deny) return deny;
        const body = await readJsonBodyBounded(req);
        if (!body.ok) return Response.json({ error: body.error }, { status: body.status, headers: corsHeaders });
        if (!isPlainObject(body.data)) {
          return Response.json({ error: 'Pose evaluate payload must be a JSON object.' }, { status: 400, headers: corsHeaders });
        }
        const topRaw = validateWsEnvelope({
          contractVersion: CONTRACT_VERSION,
          type: 'pose.evaluate',
          correlationId,
          sentAtUtc: new Date().toISOString(),
          payload: body.data,
        });
        if (!topRaw.ok) {
          return Response.json({ error: topRaw.errors.join('; ') }, { status: 400, headers: corsHeaders });
        }
        const check = validatePoseKeypoints(body.data.pose);
        if (!check.ok) {
          return Response.json({ error: check.errors.join('; ') }, { status: 400, headers: corsHeaders });
        }
        const configPatch = isPlainObject(body.data.config) ? body.data.config : undefined;
        const observation = analyzePosePosture(body.data.pose as PoseKeypoints, configPatch);
        return Response.json({ observation }, { headers: corsHeaders });
      }

      if (req.method === 'GET' && url.pathname === '/api/v1/zones') {
        const sourceId = url.searchParams.get('sourceId') ?? undefined;
        const zones = db.listZones(sourceId).map((r) => ({
          id: r.id,
          sourceId: r.source_id,
          name: r.name,
          polygon: JSON.parse(r.polygon_norm_json) as ZonePolygon['polygon'],
          createdAtUtc: r.created_at_utc,
        }));
        return Response.json({ zones }, { headers: corsHeaders });
      }

      if (req.method === 'POST' && url.pathname === '/api/v1/zones') {
        const deny = requireAuth();
        if (deny) return deny;
        const body = await readJsonBodyBounded(req);
        if (!body.ok) return Response.json({ error: body.error }, { status: body.status, headers: corsHeaders });
        const check = validateZonePolygon(body.data);
        if (!check.ok) {
          return Response.json({ error: check.errors.join('; ') }, { status: 400, headers: corsHeaders });
        }
        const z = body.data as ZonePolygon;
        if (!db.getCamera(z.sourceId)) {
          return Response.json({ error: `Unknown camera sourceId "${z.sourceId}".` }, { status: 404, headers: corsHeaders });
        }
        const saved = db.upsertZone({ id: z.id.trim(), sourceId: z.sourceId.trim(), name: z.name.trim(), polygon: z.polygon });
        const dto = {
          id: saved.id,
          sourceId: saved.source_id,
          name: saved.name,
          polygon: JSON.parse(saved.polygon_norm_json) as ZonePolygon['polygon'],
          createdAtUtc: saved.created_at_utc,
        };
        db.recordAudit(correlationId, 'zone.upserted', { zoneId: dto.id, sourceId: dto.sourceId });
        broadcast('zone.updated', correlationId, { zone: dto });
        return Response.json({ zone: dto }, { status: 201, headers: corsHeaders });
      }

      const zoneDeleteMatch = url.pathname.match(/^\/api\/v1\/zones\/([^/]+)$/);
      if (req.method === 'DELETE' && zoneDeleteMatch) {
        const deny = requireAuth();
        if (deny) return deny;
        const zoneId = safeDecodeParam(zoneDeleteMatch[1]!);
        if (zoneId === null) {
          return Response.json({ error: 'Malformed URL parameter encoding.' }, { status: 400, headers: corsHeaders });
        }
        const deleted = db.deleteZone(zoneId);
        if (!deleted) {
          return Response.json({ error: `Zone "${zoneId}" not found.` }, { status: 404, headers: corsHeaders });
        }
        db.recordAudit(correlationId, 'zone.deleted', { zoneId });
        broadcast('zone.deleted', correlationId, { zoneId });
        return Response.json({ deleted: true, zoneId }, { headers: corsHeaders });
      }

      if (req.method === 'POST' && url.pathname === '/api/v1/motion/evaluate') {
        const deny = requireAuth();
        if (deny) return deny;
        const body = await readJsonBodyBounded(req);
        if (!body.ok) return Response.json({ error: body.error }, { status: body.status, headers: corsHeaders });
        if (!isPlainObject(body.data)) {
          return Response.json({ error: 'Motion evaluate payload must be a JSON object.' }, { status: 400, headers: corsHeaders });
        }
        const topRaw = validateWsEnvelope({
          contractVersion: CONTRACT_VERSION,
          type: 'motion.evaluate',
          correlationId,
          sentAtUtc: new Date().toISOString(),
          payload: body.data,
        });
        if (!topRaw.ok) {
          return Response.json({ error: topRaw.errors.join('; ') }, { status: 400, headers: corsHeaders });
        }
        if (!Array.isArray(body.data.tracks)) {
          return Response.json({ error: 'tracks must be an array.' }, { status: 400, headers: corsHeaders });
        }
        const tracks = body.data.tracks as ZoneTrackInput[];
        const sourceId = typeof body.data.sourceId === 'string' ? body.data.sourceId : undefined;
        let zones: ZonePolygon[];
        if (Array.isArray(body.data.zones)) {
          for (const z of body.data.zones) {
            const zCheck = validateZonePolygon(z);
            if (!zCheck.ok) {
              return Response.json({ error: `Invalid inline zone: ${zCheck.errors.join('; ')}` }, { status: 400, headers: corsHeaders });
            }
          }
          zones = body.data.zones as ZonePolygon[];
        } else {
          zones = db.listZones(sourceId).map((r) => ({
            id: r.id,
            sourceId: r.source_id,
            name: r.name,
            polygon: JSON.parse(r.polygon_norm_json) as ZonePolygon['polygon'],
          }));
        }
        const calibration = isPlainObject(body.data.calibration)
          ? (body.data.calibration as unknown as SpatialCalibration)
          : null;
        const frameId = typeof body.data.frameId === 'number' && Number.isInteger(body.data.frameId) ? body.data.frameId : 1;
        const nowMs = typeof body.data.nowMs === 'number' && Number.isFinite(body.data.nowMs) ? body.data.nowMs : Date.now();
        const motions = tracks.map((t) =>
          analyzeTrackMotion(
            { trackId: t.trackId, tempLabel: t.tempLabel, trajectory: t.trajectory ?? [] },
            { calibration }
          )
        );
        const mon = new ZoneActivityMonitor(zones);
        const zres = mon.evaluate(tracks, frameId, nowMs);
        return Response.json({ motions, ...zres }, { headers: corsHeaders });
      }

      if (req.method === 'POST' && url.pathname === '/api/v1/interactions/evaluate') {
        const deny = requireAuth();
        if (deny) return deny;
        const body = await readJsonBodyBounded(req);
        if (!body.ok) return Response.json({ error: body.error }, { status: body.status, headers: corsHeaders });
        if (!isPlainObject(body.data)) {
          return Response.json({ error: 'Interactions payload must be a JSON object.' }, { status: 400, headers: corsHeaders });
        }
        const topRaw = validateWsEnvelope({
          contractVersion: CONTRACT_VERSION,
          type: 'interactions.evaluate',
          correlationId,
          sentAtUtc: new Date().toISOString(),
          payload: body.data,
        });
        if (!topRaw.ok) {
          return Response.json({ error: topRaw.errors.join('; ') }, { status: 400, headers: corsHeaders });
        }
        if (!Array.isArray(body.data.objectTracks)) {
          return Response.json({ error: 'objectTracks must be an array.' }, { status: 400, headers: corsHeaders });
        }
        const hands: HandLandmarks[] = [];
        if (Array.isArray(body.data.hands)) {
          for (const h of body.data.hands) {
            const hCheck = validateHandLandmarks(h);
            if (!hCheck.ok) {
              return Response.json({ error: `Invalid hand: ${hCheck.errors.join('; ')}` }, { status: 400, headers: corsHeaders });
            }
            hands.push(h as HandLandmarks);
          }
        }
        const sourceId = typeof body.data.sourceId === 'string' ? body.data.sourceId : undefined;
        let zones: ZonePolygon[];
        if (Array.isArray(body.data.zones)) {
          for (const z of body.data.zones) {
            const zCheck = validateZonePolygon(z);
            if (!zCheck.ok) {
              return Response.json({ error: `Invalid inline zone: ${zCheck.errors.join('; ')}` }, { status: 400, headers: corsHeaders });
            }
          }
          zones = body.data.zones as ZonePolygon[];
        } else {
          zones = db.listZones(sourceId).map((r) => ({
            id: r.id,
            sourceId: r.source_id,
            name: r.name,
            polygon: JSON.parse(r.polygon_norm_json) as ZonePolygon['polygon'],
          }));
        }
        const proximityThresholdNorm =
          typeof body.data.proximityThresholdNorm === 'number' && Number.isFinite(body.data.proximityThresholdNorm)
            ? body.data.proximityThresholdNorm
            : 0.08;
        const minHoldMs =
          typeof body.data.minHoldMs === 'number' && Number.isFinite(body.data.minHoldMs) ? body.data.minHoldMs : 0;
        const mon = new ObjectInteractionMonitor({ zones, proximityThresholdNorm, minHoldMs });
        const frameId = typeof body.data.frameId === 'number' && Number.isInteger(body.data.frameId) ? body.data.frameId : 1;
        const nowMs = typeof body.data.nowMs === 'number' && Number.isFinite(body.data.nowMs) ? body.data.nowMs : Date.now();
        const res = mon.evaluate({
          objectTracks: body.data.objectTracks as ObjectTrackInput[],
          hands,
          frameId,
          nowMs,
        });
        return Response.json(res, { headers: corsHeaders });
      }

      if (req.method === 'GET' && url.pathname === '/api/v1/models') {
        return Response.json({ models: models.list() }, { headers: corsHeaders });
      }

      const modelToggle = url.pathname.match(/^\/api\/v1\/models\/([^/]+)\/(enable|disable)$/);
      if (req.method === 'POST' && modelToggle) {
        const deny = requireAuth();
        if (deny) return deny;
        const modelId = safeDecodeParam(modelToggle[1]!);
        if (modelId === null) {
          return Response.json({ error: 'Malformed URL parameter encoding.' }, { status: 400, headers: corsHeaders });
        }
        const action = modelToggle[2]!;
        try {
          const updated = models.setEnabled(modelId, action === 'enable');
          db.recordAudit(correlationId, `model.${action}`, { modelId, state: updated.lifecycleState });
          return Response.json({ model: updated }, { headers: corsHeaders });
        } catch (err) {
          return Response.json({ error: err instanceof Error ? err.message : String(err) }, { status: 404, headers: corsHeaders });
        }
      }

      if (req.method === 'GET' && url.pathname === '/api/v1/events/export') {
        const deny = requireAuth();
        if (deny) return deny;
        const format = (url.searchParams.get('format') ?? 'json').toLowerCase();
        if (format !== 'json' && format !== 'csv') {
          return Response.json({ error: 'format must be "json" or "csv".' }, { status: 400, headers: corsHeaders });
        }
        const stateParam = url.searchParams.get('state') ?? undefined;
        if (stateParam && !VALID_EVENT_STATES.has(stateParam as EventLifecycleState)) {
          return Response.json({ error: `Invalid event lifecycle state "${stateParam}".` }, { status: 400, headers: corsHeaders });
        }
        const limitRaw = Number(url.searchParams.get('limit') ?? '200');
        const rows = db.listEventsFiltered({
          sessionId: url.searchParams.get('sessionId') ?? undefined,
          sourceId: url.searchParams.get('sourceId') ?? undefined,
          category: url.searchParams.get('category') ?? undefined,
          state: stateParam,
          search: url.searchParams.get('search') ?? undefined,
          limit: Number.isFinite(limitRaw) ? limitRaw : 200,
        });
        const exported = rows.map((r) => db.getEvent(r.id)!);
        db.recordAudit(correlationId, 'events.exported', { format, count: exported.length });
        if (format === 'csv') {
          const header = [
            'id',
            'session_id',
            'source_id',
            'zone_id',
            'event_type',
            'category',
            'lifecycle_state',
            'summary',
            'started_at_utc',
            'confirmed_at_utc',
            'ended_at_utc',
            'evidence_count',
            'module_ids',
            'model_versions',
          ].join(',');
          const lines = exported.map((ev) =>
            [
              ev.id,
              ev.session_id,
              ev.source_id,
              ev.zone_id ?? '',
              ev.event_type,
              ev.category,
              ev.lifecycle_state,
              ev.summary,
              ev.started_at_utc,
              ev.confirmed_at_utc ?? '',
              ev.ended_at_utc ?? '',
              ev.evidence.length,
              [...new Set(ev.evidence.map((e) => e.module_id))].join(';'),
              [...new Set(ev.evidence.map((e) => e.model_version))].join(';'),
            ]
              .map(csvCell)
              .join(',')
          );
          return new Response([header, ...lines].join('\n'), {
            status: 200,
            headers: {
              ...corsHeaders,
              'content-type': 'text/csv; charset=utf-8',
              'content-disposition': 'attachment; filename="uvi-events-export.csv"',
            },
          });
        }
        return Response.json(
          {
            exportedAtUtc: new Date().toISOString(),
            rawVideoIncluded: false,
            total: exported.length,
            events: exported,
          },
          { headers: corsHeaders }
        );
      }

      if (req.method === 'POST' && url.pathname === '/api/v1/events/ingest') {
        const deny = requireAuth();
        if (deny) return deny;
        const body = await readJsonBodyBounded(req);
        if (!body.ok) return Response.json({ error: body.error }, { status: body.status, headers: corsHeaders });
        if (!isPlainObject(body.data)) {
          return Response.json({ error: 'Event ingest payload must be a JSON object.' }, { status: 400, headers: corsHeaders });
        }
        const topRaw = validateWsEnvelope({
          contractVersion: CONTRACT_VERSION,
          type: 'event.ingest',
          correlationId,
          sentAtUtc: new Date().toISOString(),
          payload: body.data,
        });
        if (!topRaw.ok) {
          return Response.json({ error: topRaw.errors.join('; ') }, { status: 400, headers: corsHeaders });
        }
        const d = body.data;
        const sessionId = typeof d.sessionId === 'string' ? d.sessionId.trim() : '';
        const sourceId = typeof d.sourceId === 'string' ? d.sourceId.trim() : '';
        const eventType = typeof d.eventType === 'string' ? d.eventType.trim() : '';
        const category = typeof d.category === 'string' ? d.category.trim() : '';
        const summary = typeof d.summary === 'string' ? d.summary.trim() : '';
        const moduleId = typeof d.moduleId === 'string' ? d.moduleId.trim() : '';
        const modelVersion = typeof d.modelVersion === 'string' ? d.modelVersion.trim() : '';
        const frameId = typeof d.frameId === 'number' ? d.frameId : NaN;
        const monotonicMs = typeof d.monotonicMs === 'number' ? d.monotonicMs : NaN;
        if (!sessionId || !sourceId || !eventType || !category || !summary || !moduleId || !modelVersion) {
          return Response.json(
            { error: 'sessionId, sourceId, eventType, category, summary, moduleId, and modelVersion are required.' },
            { status: 400, headers: corsHeaders }
          );
        }
        if (!Number.isInteger(frameId) || frameId <= 0) {
          return Response.json({ error: 'frameId must be a positive integer.' }, { status: 400, headers: corsHeaders });
        }
        if (!Number.isFinite(monotonicMs) || monotonicMs < 0) {
          return Response.json({ error: 'monotonicMs must be a finite non-negative number.' }, { status: 400, headers: corsHeaders });
        }
        if (containsProhibitedClaim(summary)) {
          return Response.json(
            { error: 'Event summary contains a prohibited identity, emotion, demographic, or medical claim.' },
            { status: 400, headers: corsHeaders }
          );
        }
        if (!db.getSession(sessionId)) {
          return Response.json({ error: `Session "${sessionId}" not found.` }, { status: 404, headers: corsHeaders });
        }
        if (!db.getCamera(sourceId)) {
          return Response.json({ error: `Camera source "${sourceId}" not found.` }, { status: 404, headers: corsHeaders });
        }
        const zoneId = typeof d.zoneId === 'string' && d.zoneId.trim() ? d.zoneId.trim() : null;
        if (zoneId && !db.getZone(zoneId)) {
          return Response.json({ error: `Zone "${zoneId}" not found.` }, { status: 404, headers: corsHeaders });
        }
        const trackId = typeof d.trackId === 'string' && d.trackId.trim() ? d.trackId.trim() : null;
        if (trackId) {
          const trk = db.getTrackedEntity(trackId);
          if (!trk) {
            return Response.json({ error: `Track "${trackId}" not found.` }, { status: 404, headers: corsHeaders });
          }
          if (trk.session_id !== sessionId) {
            return Response.json(
              { error: `Track "${trackId}" does not belong to session "${sessionId}".` },
              { status: 400, headers: corsHeaders }
            );
          }
        }
        const confidence = typeof d.confidence === 'number' && Number.isFinite(d.confidence) ? d.confidence : null;
        const observedAtUtc =
          typeof d.observedAtUtc === 'string' && !Number.isNaN(Date.parse(d.observedAtUtc))
            ? d.observedAtUtc
            : new Date().toISOString();
        const evidencePayload = isPlainObject(d.evidencePayload) ? d.evidencePayload : {};
        const ruleOverride = isPlainObject(d.rule)
          ? {
              ...(typeof d.rule.minConfirmFrames === 'number' ? { minConfirmFrames: d.rule.minConfirmFrames } : {}),
              ...(typeof d.rule.maxGapFrames === 'number' ? { maxGapFrames: d.rule.maxGapFrames } : {}),
              ...(typeof d.rule.cooldownMs === 'number' ? { cooldownMs: d.rule.cooldownMs } : {}),
            }
          : undefined;

        let ingested: ReturnType<EventLifecycleEngine['ingest']>;
        try {
          ingested = eventEngine.ingest(
            {
              sessionId,
              sourceId,
              zoneId,
              trackId,
              eventType,
              category,
              summary,
              frameId,
              moduleId,
              modelVersion,
              confidence,
              observedAtUtc,
              monotonicMs,
              evidencePayload,
            },
            ruleOverride
          );
        } catch (err) {
          return Response.json(
            { error: err instanceof Error ? err.message : String(err) },
            { status: 400, headers: corsHeaders }
          );
        }

        const obs = db.recordObservation({
          sessionId,
          moduleId,
          trackId,
          frameId,
          observationType: eventType,
          value: { summary, ...evidencePayload },
          confidence,
          observedAtUtc,
        });

        for (const expiredId of ingested.expiredEventIds) {
          db.updateEventLifecycle(expiredId, 'EXPIRED', observedAtUtc);
        }

        if (ingested.fromState === null) {
          db.createEvent({
            id: ingested.event.id,
            sessionId,
            sourceId,
            zoneId,
            eventType,
            category,
            lifecycleState: ingested.event.lifecycleState,
            summary,
            startedAtUtc: ingested.event.startedAtUtc,
          });
          db.addEventEvidence({
            eventId: ingested.event.id,
            frameIdStart: ingested.evidenceAdded.frameIdStart,
            frameIdEnd: ingested.evidenceAdded.frameIdEnd,
            moduleId: ingested.evidenceAdded.moduleId,
            modelVersion: ingested.evidenceAdded.modelVersion,
            evidence: { observationId: obs.id, ...evidencePayload },
            createdAtUtc: ingested.evidenceAdded.capturedAtUtc,
          });
        } else if (!ingested.suppressedByCooldown) {
          if (ingested.transitioned) {
            db.updateEventLifecycle(ingested.event.id, ingested.event.lifecycleState, observedAtUtc);
          }
          db.addEventEvidence({
            eventId: ingested.event.id,
            frameIdStart: ingested.evidenceAdded.frameIdStart,
            frameIdEnd: ingested.evidenceAdded.frameIdEnd,
            moduleId: ingested.evidenceAdded.moduleId,
            modelVersion: ingested.evidenceAdded.modelVersion,
            evidence: { observationId: obs.id, ...evidencePayload },
            createdAtUtc: ingested.evidenceAdded.capturedAtUtc,
          });
        }

        const stored = db.getEvent(ingested.event.id);
        db.recordAudit(correlationId, 'event.ingested', {
          eventId: ingested.event.id,
          state: ingested.event.lifecycleState,
          fromState: ingested.fromState,
          suppressedByCooldown: ingested.suppressedByCooldown,
          observationId: obs.id,
        });
        broadcast('event.updated', correlationId, {
          event: stored,
          transitioned: ingested.transitioned,
          suppressedByCooldown: ingested.suppressedByCooldown,
        });
        if (stored && ingested.transitioned && ingested.event.lifecycleState === 'CONFIRMED') {
          const fc = typeof evidencePayload.fingerCount === 'number' ? evidencePayload.fingerCount : null;
          dispatchConfirmedEvent(stored, correlationId, { fingerCount: fc });
        }
        return Response.json(
          {
            event: stored,
            transitioned: ingested.transitioned,
            fromState: ingested.fromState,
            suppressedByCooldown: ingested.suppressedByCooldown,
            expiredEventIds: ingested.expiredEventIds,
            observationId: obs.id,
          },
          { status: ingested.fromState === null ? 201 : 200, headers: corsHeaders }
        );
      }

      const eventStateMatch = url.pathname.match(/^\/api\/v1\/events\/([^/]+)\/state$/);
      if (req.method === 'PATCH' && eventStateMatch) {
        const deny = requireAuth();
        if (deny) return deny;
        const eventId = safeDecodeParam(eventStateMatch[1]!);
        if (eventId === null) {
          return Response.json({ error: 'Malformed URL parameter encoding.' }, { status: 400, headers: corsHeaders });
        }
        const body = await readJsonBodyBounded(req);
        if (!body.ok) return Response.json({ error: body.error }, { status: body.status, headers: corsHeaders });
        if (!isPlainObject(body.data)) {
          return Response.json({ error: 'State payload must be a JSON object.' }, { status: 400, headers: corsHeaders });
        }
        const nextState = typeof body.data.state === 'string' ? body.data.state.trim() : '';
        if (!VALID_EVENT_STATES.has(nextState as EventLifecycleState)) {
          return Response.json({ error: `Invalid event lifecycle state "${nextState}".` }, { status: 400, headers: corsHeaders });
        }
        const res = db.updateEventLifecycle(eventId, nextState as EventLifecycleState);
        if (!res.ok) {
          return Response.json(
            { error: res.message },
            { status: res.code === 'NOT_FOUND' ? 404 : 409, headers: corsHeaders }
          );
        }
        const inMem = eventEngine.getEvent(eventId);
        if (inMem && isValidEventTransition(inMem.lifecycleState, nextState as EventLifecycleState)) {
          eventEngine.transition(eventId, nextState as EventLifecycleState);
        }
        db.recordAudit(correlationId, 'event.state_updated', { eventId, state: nextState });
        broadcast('event.updated', correlationId, { event: res.event, transitioned: true });
        if (nextState === 'CONFIRMED') {
          dispatchConfirmedEvent(res.event, correlationId);
        }
        return Response.json({ event: res.event }, { headers: corsHeaders });
      }

      const eventDetailMatch = url.pathname.match(/^\/api\/v1\/events\/([^/]+)$/);
      if (req.method === 'GET' && eventDetailMatch) {
        const eventId = safeDecodeParam(eventDetailMatch[1]!);
        if (eventId === null) {
          return Response.json({ error: 'Malformed URL parameter encoding.' }, { status: 400, headers: corsHeaders });
        }
        const ev = db.getEvent(eventId);
        if (!ev) {
          return Response.json({ error: `Event "${eventId}" not found.` }, { status: 404, headers: corsHeaders });
        }
        return Response.json({ event: ev }, { headers: corsHeaders });
      }

      if (req.method === 'GET' && url.pathname === '/api/v1/events') {
        const stateParam = url.searchParams.get('state') ?? undefined;
        if (stateParam && !VALID_EVENT_STATES.has(stateParam as EventLifecycleState)) {
          return Response.json({ error: `Invalid event lifecycle state "${stateParam}".` }, { status: 400, headers: corsHeaders });
        }
        const limitRaw = Number(url.searchParams.get('limit') ?? '50');
        const events = db.listEventsFiltered({
          sessionId: url.searchParams.get('sessionId') ?? undefined,
          sourceId: url.searchParams.get('sourceId') ?? undefined,
          category: url.searchParams.get('category') ?? undefined,
          state: stateParam,
          search: url.searchParams.get('search') ?? undefined,
          limit: Number.isFinite(limitRaw) ? limitRaw : 50,
        });
        return Response.json({ events, total: events.length }, { headers: corsHeaders });
      }

      if (req.method === 'GET' && url.pathname === '/api/v1/ai/status') {
        const status = await aiCompanion.getStatus();
        return Response.json({ status, suggestedPrompts: SUGGESTED_AI_PROMPTS }, { headers: corsHeaders });
      }

      if (req.method === 'POST' && url.pathname === '/api/v1/ai/ask') {
        const deny = requireAuth();
        if (deny) return deny;
        const body = await readJsonBodyBounded(req);
        if (!body.ok) return Response.json({ error: body.error }, { status: body.status, headers: corsHeaders });
        const check = validateAiQuestionRequest(body.data);
        if (!check.ok) {
          return Response.json({ error: check.errors.join('; ') }, { status: 400, headers: corsHeaders });
        }
        const d = body.data as Record<string, unknown>;
        const question = String(d.question).trim();
        const sessionId = typeof d.sessionId === 'string' ? d.sessionId.trim() : undefined;
        const maxEvents = typeof d.maxEvents === 'number' ? d.maxEvents : 15;
        const preferVlm = typeof d.preferVlm === 'boolean' ? d.preferVlm : true;
        const eventIds = Array.isArray(d.eventIds)
          ? [...new Set((d.eventIds as string[]).map((x) => x.trim()))]
          : undefined;

        let confirmedRows = eventIds
          ? eventIds
              .map((id) => db.getEvent(id))
              .filter(
                (ev): ev is NonNullable<typeof ev> =>
                  ev !== null && ev.lifecycle_state === 'CONFIRMED' && (!sessionId || ev.session_id === sessionId)
              )
          : db
              .listEventsFiltered({ sessionId, state: 'CONFIRMED', limit: maxEvents })
              .map((r) => db.getEvent(r.id)!)
              .filter((ev) => ev !== null);

        const context: AiEvidenceContext = {
          sessionId,
          confirmedEvents: confirmedRows.map((ev) => {
            const lastRef = ev.evidence[ev.evidence.length - 1];
            return {
              id: ev.id,
              eventType: ev.event_type,
              category: ev.category,
              summary: ev.summary,
              startedAtUtc: ev.started_at_utc,
              confirmedAtUtc: ev.confirmed_at_utc,
              frameRange: lastRef ? `${lastRef.frame_id_start}..${lastRef.frame_id_end}` : undefined,
            };
          }),
          activeTracks: sessionId
            ? db
                .listSessionTracks(sessionId)
                .filter((t) => t.ended_at_utc === null)
                .map((t) => ({
                  trackId: t.id,
                  tempLabel: t.temp_label,
                  entityClass: t.entity_class,
                  lastFrameId: t.last_frame_id,
                }))
            : [],
        };

        const answer = await aiCompanion.ask(question, context, { preferVlm });
        db.recordAudit(correlationId, 'ai.asked', {
          questionLength: question.length,
          abstained: answer.commentary.abstained,
          vlmUsed: answer.vlmUsed,
          evidenceRefCount: answer.commentary.evidenceRefs.length,
        });
        broadcast('ai.commentary', correlationId, answer);
        return Response.json(answer, { headers: corsHeaders });
      }

      if (req.method === 'GET' && url.pathname === '/api/v1/experiences') {
        return Response.json(
          { catalog: experienceManager.listCatalog(), states: experienceManager.getStates() },
          { headers: corsHeaders }
        );
      }

      if (req.method === 'POST' && url.pathname === '/api/v1/experiences/stop-all') {
        const deny = requireAuth();
        if (deny) return deny;
        const stoppedCount = experienceManager.stopAll();
        db.recordAudit(correlationId, 'experiences.stop_all', { stoppedCount });
        const states = experienceManager.getStates();
        broadcast('experience.updated', correlationId, { states, stoppedCount });
        return Response.json({ stoppedCount, states }, { headers: corsHeaders });
      }

      const expActionMatch = url.pathname.match(/^\/api\/v1\/experiences\/([^/]+)\/(start|stop)$/);
      if (req.method === 'POST' && expActionMatch) {
        const deny = requireAuth();
        if (deny) return deny;
        const expId = safeDecodeParam(expActionMatch[1]!);
        if (expId === null) {
          return Response.json({ error: 'Malformed URL parameter encoding.' }, { status: 400, headers: corsHeaders });
        }
        const action = expActionMatch[2]!;
        try {
          const state = action === 'start' ? experienceManager.start(expId) : experienceManager.stop(expId);
          db.recordAudit(correlationId, `experience.${action}`, { expId, active: state.active });
          broadcast('experience.updated', correlationId, { states: experienceManager.getStates(), updated: [state] });
          return Response.json({ state }, { headers: corsHeaders });
        } catch (err) {
          return Response.json({ error: err instanceof Error ? err.message : String(err) }, { status: 404, headers: corsHeaders });
        }
      }

      if (req.method === 'GET' && url.pathname === '/api/v1/automations/executions') {
        const ruleId = url.searchParams.get('ruleId') ?? undefined;
        const limitRaw = Number(url.searchParams.get('limit') ?? '50');
        const executions = db.listAutomationExecutions({ ruleId, limit: Number.isFinite(limitRaw) ? limitRaw : 50 });
        return Response.json({ executions }, { headers: corsHeaders });
      }

      if (req.method === 'POST' && url.pathname === '/api/v1/automations/preview') {
        const deny = requireAuth();
        if (deny) return deny;
        const body = await readJsonBodyBounded(req);
        if (!body.ok) return Response.json({ error: body.error }, { status: body.status, headers: corsHeaders });
        if (!isPlainObject(body.data) || !isPlainObject(body.data.rule)) {
          return Response.json({ error: 'Preview payload requires a rule object.' }, { status: 400, headers: corsHeaders });
        }
        const topRaw = validateWsEnvelope({
          contractVersion: CONTRACT_VERSION,
          type: 'automations.preview',
          correlationId,
          sentAtUtc: new Date().toISOString(),
          payload: body.data,
        });
        if (!topRaw.ok) {
          return Response.json({ error: topRaw.errors.join('; ') }, { status: 400, headers: corsHeaders });
        }
        const rCheck = validateAutomationRuleCreate(body.data.rule);
        const rData = body.data.rule;
        const spec: AutomationRuleSpec = {
          id: typeof rData.id === 'string' && rData.id.trim() ? rData.id.trim() : 'preview',
          name: String(rData.name ?? ''),
          triggerEventType: String(rData.triggerEventType ?? ''),
          conditions: Array.isArray(rData.conditions) ? (rData.conditions as AutomationCondition[]) : [],
          actionType: rData.actionType as LocalAutomationActionType,
          cooldownMs: typeof rData.cooldownMs === 'number' ? rData.cooldownMs : 1000,
          enabled: true,
        };
        let evInput: AutomationEventInput | null = null;
        if (typeof body.data.eventId === 'string' && body.data.eventId.trim()) {
          const dbEv = db.getEvent(body.data.eventId.trim());
          if (!dbEv) {
            return Response.json({ error: `Event "${body.data.eventId.trim()}" not found.` }, { status: 404, headers: corsHeaders });
          }
          evInput = {
            id: dbEv.id,
            sessionId: dbEv.session_id,
            sourceId: dbEv.source_id,
            zoneId: dbEv.zone_id,
            eventType: dbEv.event_type,
            category: dbEv.category,
            lifecycleState: dbEv.lifecycle_state,
            summary: dbEv.summary,
            evidenceCount: dbEv.evidence.length,
          };
        } else if (isPlainObject(body.data.event)) {
          const e = body.data.event;
          evInput = {
            id: typeof e.id === 'string' ? e.id : 'preview_evt',
            sessionId: typeof e.sessionId === 'string' ? e.sessionId : 'preview_sess',
            sourceId: typeof e.sourceId === 'string' ? e.sourceId : 'replay-synthetic',
            zoneId: typeof e.zoneId === 'string' ? e.zoneId : null,
            eventType: typeof e.eventType === 'string' ? e.eventType : '',
            category: typeof e.category === 'string' ? e.category : '',
            lifecycleState: (typeof e.lifecycleState === 'string' ? e.lifecycleState : 'DETECTED') as EventLifecycleState,
            summary: typeof e.summary === 'string' ? e.summary : '',
            confidence: typeof e.confidence === 'number' ? e.confidence : null,
            fingerCount: typeof e.fingerCount === 'number' ? e.fingerCount : null,
            evidenceCount: typeof e.evidenceCount === 'number' ? e.evidenceCount : 0,
          };
        }
        if (!evInput) {
          return Response.json({ error: 'Preview requires either eventId or event object.' }, { status: 400, headers: corsHeaders });
        }
        const preview = automationEngine.evaluateRulePreview(spec, evInput);
        return Response.json(
          { ...preview, wouldExecute: preview.wouldExecute && rCheck.ok, ruleValid: rCheck.ok, ruleErrors: rCheck.errors },
          { headers: corsHeaders }
        );
      }

      if (req.method === 'GET' && url.pathname === '/api/v1/automations') {
        return Response.json({ rules: db.listAutomationRules().map(parseRuleRow) }, { headers: corsHeaders });
      }

      if (req.method === 'POST' && url.pathname === '/api/v1/automations') {
        const deny = requireAuth();
        if (deny) return deny;
        const body = await readJsonBodyBounded(req);
        if (!body.ok) return Response.json({ error: body.error }, { status: body.status, headers: corsHeaders });
        const check = validateAutomationRuleCreate(body.data);
        if (!check.ok) {
          return Response.json({ error: check.errors.join('; ') }, { status: 400, headers: corsHeaders });
        }
        const d = body.data as Record<string, unknown>;
        const saved = db.upsertAutomationRule({
          name: String(d.name).trim(),
          triggerEventType: String(d.triggerEventType).trim(),
          conditions: d.conditions as unknown[],
          actionType: d.actionType as LocalAutomationActionType,
          actionConfig: isPlainObject(d.actionConfig) ? d.actionConfig : {},
          cooldownMs: d.cooldownMs as number,
          enabled: d.enabled === true,
        });
        const dto = parseRuleRow(saved);
        db.recordAudit(correlationId, 'automation.created', { ruleId: dto.id, actionType: dto.actionType, enabled: dto.enabled });
        broadcast('automation.updated', correlationId, { rule: dto });
        return Response.json({ rule: dto }, { status: 201, headers: corsHeaders });
      }

      const autoIdMatch = url.pathname.match(/^\/api\/v1\/automations\/([^/]+)$/);
      if (autoIdMatch && (req.method === 'PATCH' || req.method === 'DELETE')) {
        const deny = requireAuth();
        if (deny) return deny;
        const ruleId = safeDecodeParam(autoIdMatch[1]!);
        if (ruleId === null) {
          return Response.json({ error: 'Malformed URL parameter encoding.' }, { status: 400, headers: corsHeaders });
        }
        if (req.method === 'DELETE') {
          const deleted = db.deleteAutomationRule(ruleId);
          if (!deleted) {
            return Response.json({ error: `Automation rule "${ruleId}" not found.` }, { status: 404, headers: corsHeaders });
          }
          db.recordAudit(correlationId, 'automation.deleted', { ruleId });
          broadcast('automation.deleted', correlationId, { ruleId });
          return Response.json({ deleted: true, ruleId }, { headers: corsHeaders });
        }
        const body = await readJsonBodyBounded(req);
        if (!body.ok) return Response.json({ error: body.error }, { status: body.status, headers: corsHeaders });
        if (!isPlainObject(body.data) || typeof body.data.enabled !== 'boolean') {
          return Response.json({ error: 'enabled boolean is required.' }, { status: 400, headers: corsHeaders });
        }
        const updated = db.setAutomationRuleEnabled(ruleId, body.data.enabled);
        if (!updated) {
          return Response.json({ error: `Automation rule "${ruleId}" not found.` }, { status: 404, headers: corsHeaders });
        }
        const dto = parseRuleRow(updated);
        db.recordAudit(correlationId, 'automation.toggled', { ruleId: dto.id, enabled: dto.enabled });
        broadcast('automation.updated', correlationId, { rule: dto });
        return Response.json({ rule: dto }, { headers: corsHeaders });
      }

      if (req.method === 'GET' && url.pathname === '/api/v1/analytics/summary') {
        const sourceId = url.searchParams.get('sourceId') ?? undefined;
        const sessionId = url.searchParams.get('sessionId') ?? undefined;
        const bucketMinutes = Number(url.searchParams.get('bucketMinutes') ?? '60');
        const report = buildAnalyticsSummary(sourceId, sessionId, bucketMinutes);
        return Response.json({ report }, { headers: corsHeaders });
      }

      if (req.method === 'GET' && url.pathname === '/api/v1/analytics/snapshots') {
        const sourceId = url.searchParams.get('sourceId') ?? undefined;
        const limitRaw = Number(url.searchParams.get('limit') ?? '50');
        const snapshots = db.listAnalyticsSnapshots({ sourceId, limit: Number.isFinite(limitRaw) ? limitRaw : 50 });
        return Response.json({ snapshots }, { headers: corsHeaders });
      }

      if (req.method === 'POST' && url.pathname === '/api/v1/analytics/snapshots') {
        const deny = requireAuth();
        if (deny) return deny;
        const body = await readJsonBodyBounded(req);
        if (!body.ok) return Response.json({ error: body.error }, { status: body.status, headers: corsHeaders });
        if (!isPlainObject(body.data)) {
          return Response.json({ error: 'Snapshot payload must be a JSON object.' }, { status: 400, headers: corsHeaders });
        }
        const sourceId = typeof body.data.sourceId === 'string' && body.data.sourceId.trim() ? body.data.sourceId.trim() : undefined;
        if (sourceId && !db.getCamera(sourceId)) {
          return Response.json({ error: `Camera source "${sourceId}" not found.` }, { status: 404, headers: corsHeaders });
        }
        const sessionId = typeof body.data.sessionId === 'string' && body.data.sessionId.trim() ? body.data.sessionId.trim() : undefined;
        if (sessionId && !db.getSession(sessionId)) {
          return Response.json({ error: `Session "${sessionId}" not found.` }, { status: 404, headers: corsHeaders });
        }
        const bucketMinutes = typeof body.data.bucketMinutes === 'number' ? body.data.bucketMinutes : 60;
        const report = buildAnalyticsSummary(sourceId, sessionId, bucketMinutes);
        const snapshot = db.saveAnalyticsSnapshot({
          sourceId: sourceId ?? null,
          bucketStartUtc: report.windowStartUtc ?? report.generatedAtUtc,
          bucketEndUtc: report.windowEndUtc ?? report.generatedAtUtc,
          sampleSize: report.sampleSize,
          coverageRatio: report.coverageRatio,
          metrics: report as unknown as Record<string, unknown>,
        });
        db.recordAudit(correlationId, 'analytics.snapshot_saved', {
          snapshotId: snapshot.id,
          sampleSize: snapshot.sample_size,
        });
        return Response.json({ snapshot, report }, { status: 201, headers: corsHeaders });
      }

      if (req.method === 'POST' && url.pathname === '/api/v1/analytics/heatmap') {
        const deny = requireAuth();
        if (deny) return deny;
        const body = await readJsonBodyBounded(req);
        if (!body.ok) return Response.json({ error: body.error }, { status: body.status, headers: corsHeaders });
        const check = validateHeatmapRequest(body.data);
        if (!check.ok) {
          return Response.json({ error: check.errors.join('; ') }, { status: 400, headers: corsHeaders });
        }
        const d = body.data as { points: Array<{ x: number; y: number }>; cols?: number; rows?: number };
        const heatmap = computeSpatialHeatmap(d.points, { cols: d.cols, rows: d.rows });
        return Response.json({ heatmap }, { headers: corsHeaders });
      }

      if (req.method === 'GET' && url.pathname === '/api/v1/analytics/export') {
        const deny = requireAuth();
        if (deny) return deny;
        const format = (url.searchParams.get('format') ?? 'json').toLowerCase();
        if (format !== 'json' && format !== 'csv') {
          return Response.json({ error: 'format must be "json" or "csv".' }, { status: 400, headers: corsHeaders });
        }
        const sourceId = url.searchParams.get('sourceId') ?? undefined;
        const sessionId = url.searchParams.get('sessionId') ?? undefined;
        const bucketMinutes = Number(url.searchParams.get('bucketMinutes') ?? '60');
        const report = buildAnalyticsSummary(sourceId, sessionId, bucketMinutes);
        db.recordAudit(correlationId, 'analytics.exported', { format, sampleSize: report.sampleSize });
        if (format === 'csv') {
          return new Response(formatAnalyticsReportCsv(report), {
            status: 200,
            headers: {
              ...corsHeaders,
              'content-type': 'text/csv; charset=utf-8',
              'content-disposition': 'attachment; filename="uvi-analytics-report.csv"',
            },
          });
        }
        return Response.json({ report }, { headers: corsHeaders });
      }

      if (req.method === 'GET' && url.pathname === '/api/v1/privacy') {
        return Response.json({ policy: db.getPrivacyPolicy() }, { headers: corsHeaders });
      }

      if (req.method === 'PUT' && url.pathname === '/api/v1/privacy') {
        const deny = requireAuth();
        if (deny) return deny;
        const body = await readJsonBodyBounded(req);
        if (!body.ok) return Response.json({ error: body.error }, { status: body.status, headers: corsHeaders });
        const check = validatePrivacyPolicyUpdate(body.data);
        if (!check.ok) {
          return Response.json({ error: check.errors.join('; ') }, { status: 400, headers: corsHeaders });
        }
        const d = body.data as Record<string, unknown>;
        if (d.rawMediaStorageEnabled === true) {
          return Response.json(
            { error: 'Raw media storage is disabled in this build (SEC-002). Raw footage is never saved by default.' },
            { status: 403, headers: corsHeaders }
          );
        }
        const policy = db.updatePrivacyPolicy({
          eventRetentionDays: typeof d.eventRetentionDays === 'number' ? d.eventRetentionDays : undefined,
          snapshotRetentionDays: typeof d.snapshotRetentionDays === 'number' ? d.snapshotRetentionDays : undefined,
          logRetentionDays: typeof d.logRetentionDays === 'number' ? d.logRetentionDays : undefined,
          rawMediaStorageEnabled: false,
        });
        db.recordAudit(correlationId, 'privacy.policy_updated', {
          eventRetentionDays: policy.event_retention_days,
          snapshotRetentionDays: policy.snapshot_retention_days,
          logRetentionDays: policy.log_retention_days,
        });
        return Response.json({ policy }, { headers: corsHeaders });
      }

      if (req.method === 'POST' && url.pathname === '/api/v1/privacy/retention/apply') {
        const deny = requireAuth();
        if (deny) return deny;
        const res = db.applyRetentionPolicy();
        db.recordAudit(correlationId, 'privacy.retention_applied', {
          deletedEvents: res.deletedEvents,
          deletedSnapshots: res.deletedSnapshots,
          deletedAuditLogs: res.deletedAuditLogs,
        });
        return Response.json({ applied: true, ...res }, { headers: corsHeaders });
      }

      if (req.method === 'POST' && url.pathname === '/api/v1/privacy/delete') {
        const deny = requireAuth();
        if (deny) return deny;
        const body = await readJsonBodyBounded(req);
        if (!body.ok) return Response.json({ error: body.error }, { status: body.status, headers: corsHeaders });
        const check = validateSelectiveDeleteRequest(body.data);
        if (!check.ok) {
          return Response.json({ error: check.errors.join('; ') }, { status: 400, headers: corsHeaders });
        }
        const d = body.data as {
          scopes: PrivacyDeleteScope[];
          olderThanDays?: number;
          sessionId?: string;
          category?: string;
        };
        const res = db.deleteSelectedData({
          scopes: d.scopes,
          olderThanDays: d.olderThanDays,
          sessionId: d.sessionId?.trim(),
          category: d.category?.trim(),
          correlationId,
        });
        if (d.scopes.includes('events') && d.olderThanDays === undefined && !d.sessionId && !d.category) {
          eventEngine.reset();
        }
        if (d.scopes.includes('automations') && d.olderThanDays === undefined) {
          automationEngine.reset();
        }
        if (d.scopes.includes('sessions') && d.olderThanDays === undefined && !d.sessionId) {
          multiCamera.stopAll();
        }
        broadcast('privacy.data_deleted', correlationId, res);
        return Response.json({ deleted: true, ...res }, { headers: corsHeaders });
      }

      if (req.method === 'POST' && url.pathname === '/api/v1/privacy/wipe') {
        const deny = requireAuth();
        if (deny) return deny;
        const body = await readJsonBodyBounded(req);
        if (!body.ok) return Response.json({ error: body.error }, { status: body.status, headers: corsHeaders });
        if (isPlainObject(body.data) && body.data.confirm !== undefined && body.data.confirm !== 'WIPE_ALL_LOCAL_DATA') {
          return Response.json(
            { error: 'confirm must equal "WIPE_ALL_LOCAL_DATA" when provided (SEC-003).' },
            { status: 400, headers: corsHeaders }
          );
        }
        const res = db.wipeAllLocalData(correlationId);
        eventEngine.reset();
        experienceManager.stopAll();
        multiCamera.stopAll();
        automationEngine.reset();
        return Response.json({ wiped: true, ...res }, { headers: corsHeaders });
      }

      if (req.method === 'GET' && url.pathname === '/api/v1/settings') {
        const deny = requireAuth();
        if (deny) return deny;
        return Response.json({ settings: db.getSettings() }, { headers: corsHeaders });
      }

      if (req.method === 'PUT' && url.pathname === '/api/v1/settings') {
        const deny = requireAuth();
        if (deny) return deny;
        const body = await readJsonBodyBounded(req);
        if (!body.ok) return Response.json({ error: body.error }, { status: body.status, headers: corsHeaders });
        if (!isPlainObject(body.data)) {
          return Response.json(
            { error: 'Settings payload must be a plain JSON object.' },
            { status: 400, headers: corsHeaders }
          );
        }
        for (const [k, v] of Object.entries(body.data)) {
          db.setSetting(k, v);
        }
        db.recordAudit(correlationId, 'settings.updated', { keys: Object.keys(body.data) });
        return Response.json({ settings: db.getSettings() }, { headers: corsHeaders });
      }

      if (req.method === 'POST' && url.pathname === '/api/v1/settings/reset') {
        const deny = requireAuth();
        if (deny) return deny;
        db.resetSettings();
        db.recordAudit(correlationId, 'settings.reset', {});
        return Response.json({ settings: {} }, { headers: corsHeaders });
      }

      if (req.method === 'GET' && url.pathname === '/api/v1/diagnostics') {
        const deny = requireAuth();
        if (deny) return deny;
        return Response.json(
          {
            health: buildHealth(),
            tableCount: db.getTableCount(),
            auditLogs: db.listAuditLogs(20),
            worker: worker ? worker.getStatus() : null,
            modelsCount: models.list().length,
          },
          { headers: corsHeaders }
        );
      }

      return Response.json({ error: 'Not Found' }, { status: 404, headers: corsHeaders });
    },
    websocket: {
      open(ws) {
        wsClients.add(ws);
        ws.send(JSON.stringify(makeWsEnvelope('runtime.status', ws.data.correlationId, buildHealth())));
      },
      message(ws, message) {
        let parsed: unknown;
        try {
          parsed = JSON.parse(typeof message === 'string' ? message : new TextDecoder().decode(message));
        } catch {
          ws.send(
            JSON.stringify(
              makeWsEnvelope('error', ws.data.correlationId, {
                code: 'MALFORMED_JSON',
                message: 'Inbound WebSocket message must be valid JSON.',
              })
            )
          );
          return;
        }
        const check = validateWsEnvelope(parsed);
        if (!check.ok) {
          ws.send(
            JSON.stringify(
              makeWsEnvelope('error', ws.data.correlationId, {
                code: 'SCHEMA_VALIDATION_FAILED',
                errors: check.errors,
              })
            )
          );
          return;
        }
        const env = parsed as WsEnvelope;
        if (env.type === 'ping') {
          ws.send(JSON.stringify(makeWsEnvelope('pong', env.correlationId, { ok: true })));
        }
      },
      close(ws) {
        wsClients.delete(ws);
      },
    },
  });

  logger.info('Local runtime listening', { host: cfg.host, port: server.port, phase: 'P17' });

  return {
    server,
    port: server.port ?? port,
    pairingToken,
    db,
    models,
    worker,
    async stop() {
      server.stop(true);
      if (worker) await worker.stop();
      if (ownsDb) db.close();
    },
  };
}

if (import.meta.main) {
  const handle = createLocalRuntimeServer();
  process.stdout.write(`UVI local pairing token (keep private): ${handle.pairingToken}\n`);
}
