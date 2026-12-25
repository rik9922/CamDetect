import { describe, expect, test } from 'bun:test';
import { computeAnalyticsSummary, type AnalyticsEventRecord } from '@uvi/analytics';
import { SafeAutomationEngine } from '@uvi/automations-experiences';
import { EventLifecycleEngine } from '@uvi/event-engine';
import { FramePipeline } from '@uvi/frame-pipeline';
import { AnonymousSessionTracker } from '@uvi/tracker';

/**
 * Automated 20,000-frame multi-module endurance soak (PERF-001 / PERF-002).
 * NOTE: Verifies bounded queues, trajectories, cooldowns, and heap stability in-process;
 * does NOT replace an interactive 30-minute physical browser webcam soak.
 */
describe('P17 automated multi-module endurance soak (20,000 frames)', () => {
  test('maintains bounded queue depth, trajectory rings, lifecycle correctness, and bounded heap', async () => {
    const pipeline = new FramePipeline({
      sessionId: 'sess-soak',
      sourceId: 'replay-synthetic',
      profileId: 'balanced',
    });
    const tracker = new AnonymousSessionTracker({
      sessionId: 'sess-soak',
      sourceId: 'replay-synthetic',
      maxMissedFrames: 3,
      maxTrajectoryPoints: 60,
    });
    const eventEngine = new EventLifecycleEngine({
      minConfirmFrames: 3,
      maxGapFrames: 2,
      cooldownMs: 2000,
    });
    const automationEngine = new SafeAutomationEngine({
      circuitBreakerMaxBurst: 5,
      circuitBreakerWindowMs: 5000,
      maxExecutionsPerMinute: 20,
    });

    const rules = [
      {
        id: 'soak-rule',
        name: 'Highlight Confirmed',
        triggerEventType: 'gesture.*',
        conditions: [{ field: 'category', op: 'eq' as const, value: 'gesture' }],
        actionType: 'VISUAL_HIGHLIGHT' as const,
        cooldownMs: 2000,
        enabled: true,
      },
    ];

    const analyticsRecords: AnalyticsEventRecord[] = [];
    const seenConfirmed = new Set<string>();
    const totalFrames = 20_000;
    let maxObservedQueue = 0;
    let transientConfirmed = 0;
    const t0 = performance.now();

    if (typeof Bun.gc === 'function') Bun.gc(true);
    const heapBeforeMb = process.memoryUsage().heapUsed / (1024 * 1024);

    for (let i = 0; i < totalFrames; i += 1) {
      const ms = i * 33.33;
      const submitted = pipeline.submitPreviewFrame({ width: 1280, height: 720, nowMs: ms });
      const snap = pipeline.getMetrics(ms);
      if (snap.queueDepth > maxObservedQueue) maxObservedQueue = snap.queueDepth;

      if (submitted.enqueued) {
        await pipeline.consumeNext(
          (item) => {
            const frame = item.metadata;
            const x = 0.1 + (i % 40) / 80;
            const trkRes = tracker.update(frame, [
              {
                classLabel: 'person',
                box: { x, y: 0.25, w: 0.15, h: 0.45 },
                confidence: 0.9,
                task: 'human-detection',
              },
            ]);
            for (const trk of trkRes.activeTracks) {
              expect(trk.trajectory.length).toBeLessThanOrEqual(60);
            }

            // Every 200 frames emit a 3-frame sustained gesture; every 73 frames emit a 1-frame noise pulse
            const mod200 = frame.frameId % 200;
            if (mod200 === 1 || mod200 === 2 || mod200 === 3) {
              const res = eventEngine.ingest({
                sessionId: 'sess-soak',
                sourceId: 'replay-synthetic',
                eventType: 'gesture.open_palm',
                category: 'gesture',
                summary: 'Open palm gesture observed',
                frameId: frame.frameId,
                moduleId: 'hands-gestures',
                modelVersion: 'builtin-1.0.0',
                monotonicMs: ms,
              });
              if (res.event.lifecycleState === 'CONFIRMED' && !seenConfirmed.has(res.event.id)) {
                seenConfirmed.add(res.event.id);
                analyticsRecords.push({
                  id: res.event.id,
                  sourceId: res.event.sourceId,
                  eventType: res.event.eventType,
                  category: res.event.category,
                  lifecycleState: res.event.lifecycleState,
                  startedAtUtc: res.event.startedAtUtc,
                  confirmedAtUtc: res.event.confirmedAtUtc,
                });
                automationEngine.evaluateConfirmedEvent(
                  rules,
                  {
                    id: res.event.id,
                    sessionId: res.event.sessionId,
                    sourceId: res.event.sourceId,
                    eventType: res.event.eventType,
                    category: res.event.category,
                    lifecycleState: res.event.lifecycleState,
                    summary: res.event.summary,
                  },
                  ms
                );
              }
            } else if (frame.frameId % 73 === 0) {
              const noise = eventEngine.ingest({
                sessionId: 'sess-soak',
                sourceId: 'replay-synthetic',
                eventType: 'gesture.noise_pulse',
                category: 'gesture',
                summary: 'Single frame pulse',
                frameId: frame.frameId,
                moduleId: 'hands-gestures',
                modelVersion: 'builtin-1.0.0',
                monotonicMs: ms,
              });
              if (noise.event.lifecycleState === 'CONFIRMED') transientConfirmed += 1;
            }
          },
          { nowMs: ms, elapsedMsOverride: 0.2 }
        );
      }
    }

    const elapsedMs = performance.now() - t0;
    const finalSnap = pipeline.getMetrics();
    const report = computeAnalyticsSummary(analyticsRecords, { sourceId: 'replay-synthetic' });
    if (typeof Bun.gc === 'function') Bun.gc(true);
    const heapAfterMb = process.memoryUsage().heapUsed / (1024 * 1024);
    const heapDeltaMb = heapAfterMb - heapBeforeMb;

    expect(maxObservedQueue).toBeLessThanOrEqual(4);
    expect(finalSnap.processedFrames + finalSnap.droppedFrames).toBe(finalSnap.enqueuedFrames);
    expect(transientConfirmed).toBe(0);
    expect(report.confirmedCount).toBe(seenConfirmed.size);
    expect(seenConfirmed.size).toBeGreaterThan(0);
    expect(heapDeltaMb).toBeLessThan(64);
    expect(elapsedMs).toBeLessThan(15_000);
  });
});
