import { describe, expect, test } from 'bun:test';
import {
  BoundedDropOldestQueue,
  canEnableHighDetail,
  FramePipeline,
  HIGH_DETAIL_MAX_P95_MS,
  PROCESSING_PROFILES,
} from './index';

describe('@uvi/frame-pipeline (P05 bounded queue, profiles & backpressure)', () => {
  test('BoundedDropOldestQueue drops oldest, shrinks cleanly, and validates capacity', () => {
    expect(() => new BoundedDropOldestQueue<number>(0)).toThrow();
    expect(() => new BoundedDropOldestQueue<number>(17)).toThrow();

    const dropped: number[] = [];
    const q = new BoundedDropOldestQueue<number>(3);
    expect(q.enqueue(1, (v) => dropped.push(v))).toBeNull();
    expect(q.enqueue(2, (v) => dropped.push(v))).toBeNull();
    expect(q.enqueue(3, (v) => dropped.push(v))).toBeNull();
    expect(q.enqueue(4, (v) => dropped.push(v))).toBe(1);
    expect(q.size).toBe(3);
    expect(q.droppedCount).toBe(1);
    expect(dropped).toEqual([1]);

    // Shrinking capacity trims oldest
    expect(q.setCapacity(2, (v) => dropped.push(v))).toBe(1);
    expect(dropped).toEqual([1, 2]);
    expect(q.dequeue()).toBe(3);
    expect(q.dequeue()).toBe(4);
    expect(q.dequeue()).toBeNull();
  });

  test('10,000-frame stress test keeps queue bounded and conserves frame counts (PERF-002)', async () => {
    const droppedIds: number[] = [];
    const pipe = new FramePipeline({
      sessionId: 'sess-stress',
      sourceId: 'replay-synthetic',
      profileId: 'balanced',
      onDrop: (item) => droppedIds.push(item.metadata.frameId),
    });

    const maxCap = PROCESSING_PROFILES.balanced.maxQueueDepth;
    let t = 0;
    for (let i = 0; i < 10_000; i++) {
      t += 100; // 10 Hz arrival <= 12 Hz target so every tick enqueues
      pipe.submitPreviewFrame({ width: 1280, height: 720, nowMs: t });
      expect(pipe.getQueueDepth()).toBeLessThanOrEqual(maxCap);
      if (i % 5 === 0) {
        await pipe.consumeNext(() => {}, { nowMs: t, elapsedMsOverride: 4 });
      }
    }

    const snap = pipe.getMetrics();
    expect(snap.enqueuedFrames).toBe(10_000);
    expect(snap.enqueuedFrames).toBe(snap.processedFrames + snap.droppedFrames + snap.queueDepth);
    expect(droppedIds.length).toBe(snap.droppedFrames);
    expect(snap.queueDepth).toBeLessThanOrEqual(maxCap);
    expect(pipe.stop()).toBe(snap.queueDepth);
    expect(pipe.getQueueDepth()).toBe(0);
  });

  test('decouples preview FPS from analysis sampling FPS and tracks monotonic frameId (FRM-001/FRM-003)', () => {
    const pipe = new FramePipeline({
      sessionId: 'sess-1',
      sourceId: 'cam-1',
      profileId: 'low-resource', // 6 FPS => ~166.67 ms interval
    });

    // Submit 30 Hz preview frames over 1 second (31 ticks: 0, 33.3, ... 1000)
    let enqueued = 0;
    const ids: number[] = [];
    for (let i = 0; i <= 30; i++) {
      const res = pipe.submitPreviewFrame({
        width: 1280,
        height: 720,
        nowMs: i * (1000 / 30),
      });
      if (res.enqueued && res.metadata) {
        enqueued += 1;
        ids.push(res.metadata.frameId);
      }
    }

    // Monotonic sequential IDs starting at 1
    expect(ids).toEqual(Array.from({ length: enqueued }, (_, idx) => idx + 1));
    // Preview ~30 FPS, analysis sampled far fewer frames and zero skipped frames counted as dropped
    const snap = pipe.getMetrics();
    expect(snap.previewFps).toBeGreaterThan(28);
    expect(enqueued).toBeLessThanOrEqual(7);
    expect(snap.enqueuedFrames).toBe(enqueued);
    expect(snap.droppedFrames).toBeLessThan(enqueued); // only bounded queue evictions count
  });

  test('triggers OVERLOADED on slow latency and sustained saturation, with recovery hysteresis & profile recommendation', async () => {
    const transitions: boolean[] = [];
    const pipe = new FramePipeline({
      sessionId: 'sess-ov',
      sourceId: 'cam-1',
      profileId: 'balanced', // 12 Hz => 83.3 ms interval, overload > 125 ms
      saturationWindowMs: 500,
      onStateChange: (s) => transitions.push(s.overloaded),
    });

    // Slow latency trigger (> 1.5x interval, >= 5 samples)
    for (let i = 0; i < 6; i++) {
      const t = i * 100;
      pipe.submitPreviewFrame({ width: 640, height: 480, nowMs: t });
      await pipe.consumeNext(() => {}, { nowMs: t + 10, elapsedMsOverride: 150 });
    }
    let snap = pipe.getMetrics();
    expect(snap.overloaded).toBe(true);
    expect(snap.recommendedProfileId).toBe('low-resource');
    expect(snap.overloadReason).toContain('p95 latency');
    expect(snap.p50LatencyMs).toBe(150);
    expect(snap.p95LatencyMs).toBe(150);

    // Recover with sustained fast samples (push old 150ms samples out of 120-item window)
    for (let i = 6; i < 130; i++) {
      const t = i * 100;
      pipe.submitPreviewFrame({ width: 640, height: 480, nowMs: t });
      await pipe.consumeNext(() => {}, { nowMs: t + 5, elapsedMsOverride: 10 });
    }
    snap = pipe.getMetrics();
    expect(snap.overloaded).toBe(false);
    expect(snap.overloadReason).toBeNull();
    expect(transitions).toContain(true);
    expect(transitions).toContain(false);

    // Sustained queue saturation trigger
    const baseT = 20_000;
    for (let i = 0; i < 10; i++) {
      pipe.submitPreviewFrame({ width: 640, height: 480, nowMs: baseT + i * 100 });
    }
    snap = pipe.getMetrics();
    expect(snap.overloaded).toBe(true);
    expect(snap.overloadReason).toContain('Queue stayed full');
    expect(snap.recommendedProfileId).toBe('low-resource');
  });

  test('gates High Detail profile behind measured p95 < 35 ms baseline', async () => {
    expect(canEnableHighDetail(null).allowed).toBe(false);
    expect(canEnableHighDetail(HIGH_DETAIL_MAX_P95_MS).allowed).toBe(false);
    expect(canEnableHighDetail(20).allowed).toBe(true);

    const pipe = new FramePipeline({ sessionId: 's', sourceId: 'c', profileId: 'balanced' });
    // No samples yet -> blocked
    expect(() => pipe.setProfile('high-detail')).toThrow(/35 ms/);

    // High latency sample -> blocked
    pipe.submitPreviewFrame({ width: 640, height: 480, nowMs: 0 });
    await pipe.consumeNext(() => {}, { nowMs: 10, elapsedMsOverride: 40 });
    expect(() => pipe.setProfile('high-detail')).toThrow(/40\.00 ms/);

    // Replace with fast samples -> allowed
    const fastPipe = new FramePipeline({ sessionId: 's', sourceId: 'c', profileId: 'balanced' });
    fastPipe.submitPreviewFrame({ width: 640, height: 480, nowMs: 0 });
    await fastPipe.consumeNext(() => {}, { nowMs: 5, elapsedMsOverride: 12 });
    const next = fastPipe.setProfile('high-detail');
    expect(next.id).toBe('high-detail');
    expect(next.targetAnalysisFps).toBe(24);
  });
});
