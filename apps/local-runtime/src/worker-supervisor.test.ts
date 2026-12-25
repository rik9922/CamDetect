import { describe, expect, test } from 'bun:test';
import { VisionWorkerSupervisor } from './worker-supervisor';

describe('VisionWorkerSupervisor (P03 bounded IPC)', () => {
  test('starts Python worker, runs ping & capabilities, and shuts down cleanly', async () => {
    const sup = new VisionWorkerSupervisor({ maxRestarts: 2, startupTimeoutMs: 5000 });
    try {
      const st = await sup.start();
      expect(st.healthy).toBe(true);
      expect(st.running).toBe(true);
      expect(st.lastCapabilities?.engine).toBe('uvi-vision');
      expect(st.lastCapabilities?.raw_video_saved_by_default).toBe(false);

      const pong = await sup.sendCommand('ping');
      expect(pong.status).toBe('pong');

      const metaRes = await sup.sendCommand('analyze_meta', 3000, {
        sessionId: 'sess-1',
        sourceId: 'replay-synthetic',
        frameId: 1,
        width: 1280,
        height: 720,
        capturedAtUtc: '2026-12-25T11:00:00.000Z',
        monotonicMs: 42.5,
      });
      expect(metaRes.frameId).toBe(1);
      expect(metaRes.modelsLoaded).toBe(false);
      expect(metaRes.detections).toEqual([]);

      const detStatus = await sup.sendCommand('detect_status');
      expect(detStatus.status).toBe('model_unavailable');
      expect(detStatus.modelLoaded).toBe(false);
      expect(detStatus.approvedModelsCount).toBe(0);

      await expect(
        sup.sendCommand('analyze_meta', 3000, {
          nested: { imageBase64: 'AAAA' },
        })
      ).rejects.toThrow(/FRM-004/);
    } finally {
      await sup.stop();
    }
    expect(sup.getStatus().healthy).toBe(false);
    expect(sup.getStatus().running).toBe(false);
  });

  test('enforces restart limit guard against crash loops', async () => {
    const sup = new VisionWorkerSupervisor({ maxRestarts: 1 });
    await sup.start();
    const r1 = await sup.restart();
    expect(r1.restarts).toBe(1);
    expect(r1.healthy).toBe(true);
    const r2 = await sup.restart();
    expect(r2.healthy).toBe(false);
    expect(r2.lastError).toContain('restart limit');
    await sup.stop();
  });
});
