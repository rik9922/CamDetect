import { describe, expect, test } from 'bun:test';
import { CONTRACT_VERSION } from '@uvi/contracts';
import { createLocalRuntimeServer } from './server';

describe('@uvi/local-runtime (P02 foundation)', () => {
  test('GET /api/v1/health returns honest loopback RuntimeHealth', async () => {
    const srv = createLocalRuntimeServer({ portOverride: 0 });
    try {
      const res = await fetch(`http://127.0.0.1:${srv.port}/api/v1/health`, {
        headers: { origin: 'http://127.0.0.1:4174' },
      });
      expect(res.status).toBe(200);
      expect(res.headers.get('access-control-allow-origin')).toBe('http://127.0.0.1:4174');
      const data = (await res.json()) as Record<string, unknown>;
      expect(data.contractVersion).toBe(CONTRACT_VERSION);
      expect(data.bindAddress).toBe('127.0.0.1');
      expect(data.gatewayReady).toBe(true);
      expect(data.visionWorkerHealthy).toBe(false);
      expect(data.rawVideoStored).toBe(false);
    } finally {
      srv.stop(true);
    }
  });

  test('GET /api/v1/capabilities reports honest host & planned modules', async () => {
    const srv = createLocalRuntimeServer({ portOverride: 0 });
    try {
      const res = await fetch(`http://127.0.0.1:${srv.port}/api/v1/capabilities`);
      expect(res.status).toBe(200);
      const data = (await res.json()) as Record<string, unknown>;
      expect(data.phase).toBe('P02');
      expect(data.cloudInferenceEnabled).toBe(false);
      expect(data.multiCameraEnabled).toBe(false);
    } finally {
      srv.stop(true);
    }
  });

  test('rejects untrusted cross-site Origin with 403 and unknown routes with 404', async () => {
    const srv = createLocalRuntimeServer({ portOverride: 0 });
    try {
      const bad = await fetch(`http://127.0.0.1:${srv.port}/api/v1/health`, {
        headers: { origin: 'https://evil.example' },
      });
      expect(bad.status).toBe(403);

      const miss = await fetch(`http://127.0.0.1:${srv.port}/api/v1/unknown`);
      expect(miss.status).toBe(404);
    } finally {
      srv.stop(true);
    }
  });
});
