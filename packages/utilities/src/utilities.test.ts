import { describe, expect, test } from 'bun:test';
import { createLogger, isOriginAllowed, loadRuntimeConfig, redactValue } from './index';

describe('@uvi/utilities', () => {
  test('redacts sensitive keys, RTSP credentials, and embedded media data URLs', () => {
    const out = redactValue({
      token: 'secret-123',
      rtspUrl: 'rtsp://admin:pass@192.168.1.5/stream1',
      nested: {
        imageBase64: 'AAAA',
        preview: 'data:image/png;base64,iVBORw0KGgo=',
        safe: 'ok',
        note: 'rtsp://user:pw@10.0.0.2/live',
        secureNote: 'rtsps://admin:p@ssword@10.0.0.3:322/cam1',
      },
    }) as any;

    expect(out.token).toBe('[REDACTED]');
    expect(out.rtspUrl).toBe('[REDACTED]');
    expect(out.nested.imageBase64).toBe('[REDACTED]');
    expect(out.nested.preview).toBe('[REDACTED_MEDIA_DATA_URL]');
    expect(out.nested.note).toBe('rtsp://[REDACTED]@10.0.0.2/live');
    expect(out.nested.secureNote).toBe('rtsps://[REDACTED]@10.0.0.3:322/cam1');
    expect(out.nested.safe).toBe('ok');
  });

  test('emits structured JSON log lines with correlationId and redaction', () => {
    const lines: string[] = [];
    const log = createLogger('test-component', (l) => lines.push(l));
    log.info('session started', { token: 'abc', frameId: 7 }, 'corr-42');
    expect(lines.length).toBe(1);
    const parsed = JSON.parse(lines[0]!);
    expect(parsed.component).toBe('test-component');
    expect(parsed.correlationId).toBe('corr-42');
    expect(parsed.meta.token).toBe('[REDACTED]');
    expect(parsed.meta.frameId).toBe(7);
  });

  test('loadRuntimeConfig enforces loopback-only host, valid port & allowed origins', () => {
    const ok = loadRuntimeConfig({});
    expect(ok.host).toBe('127.0.0.1');
    expect(ok.port).toBe(4310);

    expect(() => loadRuntimeConfig({ UVI_RUNTIME_HOST: '0.0.0.0' })).toThrow(/loopback/);
    expect(() => loadRuntimeConfig({ UVI_RUNTIME_PORT: '80' })).toThrow(/UVI_RUNTIME_PORT/);
    expect(() => loadRuntimeConfig({ UVI_ALLOWED_ORIGINS: 'https://evil.example' })).toThrow(/non-loopback/);
  });

  test('isOriginAllowed permits missing or allowlisted loopback origins and rejects others', () => {
    const allowed = ['http://127.0.0.1:4174', 'http://localhost:4174'];
    expect(isOriginAllowed(null, allowed)).toBe(true);
    expect(isOriginAllowed('http://127.0.0.1:4174', allowed)).toBe(true);
    expect(isOriginAllowed('https://evil.example', allowed)).toBe(false);
  });
});
