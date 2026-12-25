import {
  CONTRACT_VERSION,
  validateWsEnvelope,
  type CameraAdapterType,
  type CameraSessionState,
  type RuntimeHealth,
  type WsEnvelope,
} from '@uvi/contracts';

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
import { createLogger, isOriginAllowed, loadRuntimeConfig, type RuntimeConfig } from '@uvi/utilities';
import { UviDatabase } from './db';
import { ModelRegistry } from './model-registry';
import { generatePairingToken, isHostLoopback, isValidToken, RateLimiter, readJsonBodyBounded } from './security';
import { VisionWorkerSupervisor } from './worker-supervisor';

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

  const buildHealth = (): RuntimeHealth & { contractVersion: string; phase: string } => ({
    contractVersion: CONTRACT_VERSION,
    phase: 'P03',
    bindAddress: '127.0.0.1',
    gatewayReady: true,
    visionWorkerHealthy: worker ? worker.getStatus().healthy : false,
    activeSessions: db.listSessions().filter((s) => s.state === 'LIVE' || s.state === 'IDLE').length,
    queueDepth: 0,
    droppedFrames: 0,
    previewFps: null,
    analysisFps: null,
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
            'access-control-allow-methods': 'GET,POST,PUT,PATCH,OPTIONS',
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
            phase: 'P03',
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
        const sessionId = decodeURIComponent(sessionStateMatch[1]!);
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
        db.recordAudit(correlationId, 'session.stop_all', { stoppedCount: stopped });
        broadcast('session.stopped', correlationId, { stoppedCount: stopped });
        return Response.json({ stoppedCount: stopped }, { headers: corsHeaders });
      }

      if (req.method === 'GET' && url.pathname === '/api/v1/modules') {
        return Response.json({ modules: db.listModules() }, { headers: corsHeaders });
      }

      if (req.method === 'GET' && url.pathname === '/api/v1/models') {
        return Response.json({ models: models.list() }, { headers: corsHeaders });
      }

      const modelToggle = url.pathname.match(/^\/api\/v1\/models\/([^/]+)\/(enable|disable)$/);
      if (req.method === 'POST' && modelToggle) {
        const deny = requireAuth();
        if (deny) return deny;
        const [, modelId, action] = modelToggle;
        try {
          const updated = models.setEnabled(modelId!, action === 'enable');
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

  logger.info('Local runtime listening', { host: cfg.host, port: server.port, phase: 'P03' });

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
