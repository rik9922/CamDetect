import { CONTRACT_VERSION, type RuntimeHealth } from '@uvi/contracts';
import { createLogger, isOriginAllowed, loadRuntimeConfig, type RuntimeConfig } from '@uvi/utilities';

const logger = createLogger('local-runtime');

export interface LocalRuntimeServerOptions {
  config?: RuntimeConfig;
  portOverride?: number;
}

export function createLocalRuntimeServer(opts: LocalRuntimeServerOptions = {}) {
  const cfg = opts.config ?? loadRuntimeConfig();
  const port = opts.portOverride ?? cfg.port;

  const server = Bun.serve({
    hostname: cfg.host,
    port,
    fetch(req) {
      const correlationId = req.headers.get('x-correlation-id') ?? crypto.randomUUID();
      const origin = req.headers.get('origin');
      const url = new URL(req.url);

      if (!isOriginAllowed(origin, cfg.allowedOrigins)) {
        logger.warn('Rejected untrusted origin', { path: url.pathname, origin }, correlationId);
        return Response.json(
          { error: 'Forbidden origin. UVI local runtime only trusts configured loopback origins.' },
          { status: 403, headers: { 'x-correlation-id': correlationId } }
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
            'access-control-allow-methods': 'GET,OPTIONS',
            'access-control-allow-headers': 'content-type,x-correlation-id',
          },
        });
      }

      if (req.method === 'GET' && url.pathname === '/api/v1/health') {
        const payload: RuntimeHealth & { contractVersion: string; phase: string } = {
          contractVersion: CONTRACT_VERSION,
          phase: 'P02',
          bindAddress: '127.0.0.1',
          gatewayReady: true,
          visionWorkerHealthy: false,
          activeSessions: 0,
          queueDepth: 0,
          droppedFrames: 0,
          previewFps: null,
          analysisFps: null,
          rawVideoStored: false,
          checkedAtUtc: new Date().toISOString(),
        };
        return Response.json(payload, { headers: corsHeaders });
      }

      if (req.method === 'GET' && url.pathname === '/api/v1/capabilities') {
        return Response.json(
          {
            contractVersion: CONTRACT_VERSION,
            phase: 'P02',
            platform: process.platform,
            arch: process.arch,
            bunVersion: Bun.version,
            rawVideoSavedByDefault: false,
            cloudInferenceEnabled: false,
            multiCameraEnabled: false,
            vlmConnected: false,
            modules: {
              cameraStudio: { status: 'planned', phase: 'P04' },
              personObjectDetection: { status: 'planned', phase: 'P06' },
              handsAndGestures: { status: 'planned', phase: 'P08' },
              localAiCompanion: { status: 'planned', phase: 'P13' },
              multiCameraRtsp: { status: 'phase-gated', phase: 'P16' },
            },
          },
          { headers: corsHeaders }
        );
      }

      return Response.json({ error: 'Not Found' }, { status: 404, headers: corsHeaders });
    },
  });

  logger.info('Local runtime listening', { host: cfg.host, port: server.port, phase: 'P02' });
  return server;
}

if (import.meta.main) {
  createLocalRuntimeServer();
}
