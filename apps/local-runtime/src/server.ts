import {
  CONTRACT_VERSION,
  validateHandLandmarks,
  validatePoseKeypoints,
  validateTemporaryTrack,
  validateWsEnvelope,
  validateZonePolygon,
  type CameraAdapterType,
  type CameraSessionState,
  type HandLandmarks,
  type PoseKeypoints,
  type RuntimeHealth,
  type SpatialCalibration,
  type WsEnvelope,
  type ZonePolygon,
} from '@uvi/contracts';
import { analyzeHandGeometry } from '@uvi/hands-gestures';
import { analyzeTrackMotion, ZoneActivityMonitor, type ZoneTrackInput } from '@uvi/motion-zones';
import { ObjectInteractionMonitor, type ObjectTrackInput } from '@uvi/object-interactions';
import { analyzePosePosture } from '@uvi/pose-posture';
import { createLogger, isOriginAllowed, loadRuntimeConfig, type RuntimeConfig } from '@uvi/utilities';
import { UviDatabase } from './db';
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
  const wsClients = new Set<{ send(data: string): void }>();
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
    phase: 'P11',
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
            phase: 'P11',
            platform: process.platform,
            arch: process.arch,
            bunVersion: Bun.version,
            rawVideoSavedByDefault: false,
            cloudInferenceEnabled: false,
            multiCameraEnabled: false,
            vlmConnected: false,
            visionWorker: worker ? worker.getStatus() : { running: false, healthy: false },
          },
          { headers: corsHeaders }
        );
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
        if (adapterType === 'rtsp') {
          return Response.json(
            { error: 'RTSP / network camera adapter is phase-gated (planned P16) and disabled in this build.' },
            { status: 403, headers: corsHeaders }
          );
        }
        const deviceKey =
          typeof body.data.deviceKey === 'string' && body.data.deviceKey.trim()
            ? body.data.deviceKey.trim().slice(0, 256)
            : null;
        const camera = db.upsertCamera({
          id,
          name,
          adapterType: adapterType as CameraAdapterType,
          deviceKey,
          isEnabled: typeof body.data.isEnabled === 'boolean' ? body.data.isEnabled : true,
        });
        db.recordAudit(correlationId, 'camera.upserted', { cameraId: camera.id, adapterType: camera.adapter_type });
        return Response.json({ camera }, { status: 201, headers: corsHeaders });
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
        if (!db.getCamera(sourceId)) {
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
        resetTelemetry();
        db.recordAudit(correlationId, 'session.stop_all', { stoppedCount: stopped });
        broadcast('session.stopped', correlationId, { stoppedCount: stopped });
        return Response.json({ stoppedCount: stopped, telemetry: buildHealth() }, { headers: corsHeaders });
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
            phase: 'P11',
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

      if (req.method === 'GET' && url.pathname === '/api/v1/events') {
        return Response.json({ events: db.listEvents() }, { headers: corsHeaders });
      }

      if (req.method === 'GET' && url.pathname === '/api/v1/privacy') {
        return Response.json({ policy: db.getPrivacyPolicy() }, { headers: corsHeaders });
      }

      if (req.method === 'POST' && url.pathname === '/api/v1/privacy/wipe') {
        const deny = requireAuth();
        if (deny) return deny;
        const res = db.wipeAllLocalData(correlationId);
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

  logger.info('Local runtime listening', { host: cfg.host, port: server.port, phase: 'P11' });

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
