import { describe, expect, test } from 'bun:test';
import { CONTRACT_VERSION } from '@uvi/contracts';
import { createLocalRuntimeServer } from './server';

describe('@uvi/local-runtime (P03 control plane & security)', () => {
  test('health/ready/capabilities work on loopback and return honest state', async () => {
    const h = createLocalRuntimeServer({ portOverride: 0 });
    try {
      const res = await fetch(`http://127.0.0.1:${h.port}/api/v1/health`, {
        headers: { origin: 'http://127.0.0.1:4174' },
      });
      expect(res.status).toBe(200);
      expect(res.headers.get('access-control-allow-origin')).toBe('http://127.0.0.1:4174');
      const data = (await res.json()) as Record<string, unknown>;
      expect(data.contractVersion).toBe(CONTRACT_VERSION);
      expect(data.phase).toBe('P03');
      expect(data.bindAddress).toBe('127.0.0.1');
      expect(data.rawVideoStored).toBe(false);

      const ready = await fetch(`http://127.0.0.1:${h.port}/api/v1/ready`);
      expect(ready.status).toBe(200);
    } finally {
      await h.stop();
    }
  });

  test('blocks untrusted Origin (403), DNS-rebinding Host (403), missing token (401), oversized body (413) and rate limits (429)', async () => {
    const h = createLocalRuntimeServer({ portOverride: 0, rateLimitMax: 2 });
    try {
      const badOrigin = await fetch(`http://127.0.0.1:${h.port}/api/v1/health`, {
        headers: { origin: 'https://evil.example' },
      });
      expect(badOrigin.status).toBe(403);

      const badHost = await fetch(`http://127.0.0.1:${h.port}/api/v1/health`, {
        headers: { host: 'evil.example' },
      });
      expect(badHost.status).toBe(403);

      const unauth = await fetch(`http://127.0.0.1:${h.port}/api/v1/settings`);
      expect(unauth.status).toBe(401);

      const bigBody = await fetch(`http://127.0.0.1:${h.port}/api/v1/settings`, {
        method: 'PUT',
        headers: { 'x-uvi-token': h.pairingToken, 'content-type': 'application/json' },
        body: JSON.stringify({ huge: 'x'.repeat(70_000) }),
      });
      expect(bigBody.status).toBe(413);

      // 3rd request passing Host/Origin checks hits rate limit (max=2)
      const limited = await fetch(`http://127.0.0.1:${h.port}/api/v1/health`);
      expect(limited.status).toBe(429);
    } finally {
      await h.stop();
    }
  });

  test('authenticated session, settings, privacy wipe & redacted diagnostics', async () => {
    const h = createLocalRuntimeServer({ portOverride: 0 });
    const headers = { 'x-uvi-token': h.pairingToken, 'content-type': 'application/json' };
    try {
      const created = await fetch(`http://127.0.0.1:${h.port}/api/v1/sessions`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ sourceId: 'replay-synthetic' }),
      });
      expect(created.status).toBe(201);

      const stopped = await fetch(`http://127.0.0.1:${h.port}/api/v1/stop-all`, { method: 'POST', headers });
      expect(((await stopped.json()) as any).stoppedCount).toBe(1);

      await fetch(`http://127.0.0.1:${h.port}/api/v1/settings`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ profile: 'balanced' }),
      });
      const diagText = await fetch(`http://127.0.0.1:${h.port}/api/v1/diagnostics`, { headers }).then((r) => r.text());
      expect(diagText).not.toContain(h.pairingToken);

      const wiped = await fetch(`http://127.0.0.1:${h.port}/api/v1/privacy/wipe`, { method: 'POST', headers });
      expect(((await wiped.json()) as any).wiped).toBe(true);
    } finally {
      await h.stop();
    }
  });

  test('WebSocket enforces token auth, sends runtime.status, and rejects embedded frames (FRM-004)', async () => {
    const h = createLocalRuntimeServer({ portOverride: 0 });
    try {
      const unauth = await fetch(`http://127.0.0.1:${h.port}/api/v1/ws`);
      expect(unauth.status).toBe(401);

      const ws = new WebSocket(`ws://127.0.0.1:${h.port}/api/v1/ws?token=${h.pairingToken}`);
      const messages: any[] = [];
      await new Promise<void>((resolve, reject) => {
        ws.onmessage = (evt) => {
          const parsed = JSON.parse(String(evt.data));
          messages.push(parsed);
          if (messages.length === 1) {
            ws.send(
              JSON.stringify({
                contractVersion: CONTRACT_VERSION,
                type: 'ping',
                correlationId: 'ws-1',
                sentAtUtc: new Date().toISOString(),
                payload: {},
              })
            );
          } else if (messages.length === 2) {
            ws.send(
              JSON.stringify({
                contractVersion: CONTRACT_VERSION,
                type: 'event.fake',
                correlationId: 'ws-2',
                sentAtUtc: new Date().toISOString(),
                payload: { imageBase64: 'AAAA' },
              })
            );
          } else if (messages.length === 3) {
            resolve();
          }
        };
        ws.onerror = () => reject(new Error('WebSocket error'));
      });
      ws.close();

      expect(messages[0].type).toBe('runtime.status');
      expect(messages[1].type).toBe('pong');
      expect(messages[2].type).toBe('error');
      expect(messages[2].payload.code).toBe('SCHEMA_VALIDATION_FAILED');
    } finally {
      await h.stop();
    }
  });
});
