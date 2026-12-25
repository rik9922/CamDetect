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

      const t1 = await sup.sendCommand('track_step', 3000, {
        frame: {
          sessionId: 'ipc-trk-1',
          sourceId: 'replay-synthetic',
          frameId: 1,
          width: 1280,
          height: 720,
          capturedAtUtc: '2026-12-25T11:00:00.000Z',
          monotonicMs: 10,
        },
        detections: [{ classLabel: 'person', confidence: 0.9, box: { x: 0.1, y: 0.2, w: 0.2, h: 0.4 } }],
      });
      expect((t1.activeTracks as any[])[0].tempLabel).toBe('Person 01');

      const t2 = await sup.sendCommand('track_step', 3000, {
        frame: {
          sessionId: 'ipc-trk-1',
          sourceId: 'replay-synthetic',
          frameId: 2,
          width: 1280,
          height: 720,
          capturedAtUtc: '2026-12-25T11:00:00.100Z',
          monotonicMs: 110,
        },
        detections: [{ classLabel: 'person', confidence: 0.91, box: { x: 0.12, y: 0.2, w: 0.2, h: 0.4 } }],
      });
      expect((t2.activeTracks as any[])[0].tempLabel).toBe('Person 01');
      expect((t2.activeTracks as any[])[0].trajectory.length).toBe(2);

      const tEnd = await sup.sendCommand('track_end_session', 3000, { sessionId: 'ipc-trk-1' });
      expect(tEnd.expiredCount).toBe(1);

      const pts = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.5, z: 0 }));
      const handRes = await sup.sendCommand('hand_analyze', 3000, {
        hand: { handedness: 'Left', landmarks: pts },
        nowMs: 250,
      });
      expect(handRes.handedness).toBe('Left');
      const resetRes = await sup.sendCommand('hand_reset');
      expect(resetRes.status).toBe('reset');

      const poseRes = await sup.sendCommand('pose_analyze', 3000, {
        pose: {
          keypoints: [
            { name: 'left_shoulder', x: 0.45, y: 0.25, visibility: 0.9 },
            { name: 'left_hip', x: 0.45, y: 0.5, visibility: 0.9 },
            { name: 'left_knee', x: 0.45, y: 0.72, visibility: 0.9 },
            { name: 'left_ankle', x: 0.45, y: 0.92, visibility: 0.9 },
          ],
        },
      });
      expect(poseRes.posture).toBe('standing-like');
      const poseReset = await sup.sendCommand('pose_reset');
      expect(poseReset.status).toBe('reset');

      const motRes = await sup.sendCommand('motion_evaluate', 3000, {
        tracks: [
          {
            trackId: 't1',
            tempLabel: 'Person 01',
            trajectory: [
              { frameId: 1, x: 0.2, y: 0.3, monotonicMs: 0 },
              { frameId: 2, x: 0.4, y: 0.3, monotonicMs: 1000 },
            ],
          },
        ],
        zones: [
          { id: 'z1', name: 'Entry', polygon: [{ x: 0.1, y: 0.1 }, { x: 0.6, y: 0.1 }, { x: 0.6, y: 0.6 }] },
        ],
        frameId: 2,
        nowMs: 1000,
      });
      expect((motRes.motions as any[])[0].direction).toBe('right');
      expect((motRes.motions as any[])[0].physicalSpeedMetersPerSec).toBeNull();

      const intRes = await sup.sendCommand('interactions_evaluate', 3000, {
        objectTracks: [
          { trackId: 'o1', tempLabel: 'Object 01', entityClass: 'cup', box: { x: 0.4, y: 0.4, w: 0.1, h: 0.1 } },
        ],
        hands: [{ handedness: 'Right', landmarks: Array.from({ length: 21 }, () => ({ x: 0.51, y: 0.45, z: 0 })) }],
        minHoldMs: 0,
      });
      expect((intRes.proximities as any[])[0].near).toBe(true);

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
