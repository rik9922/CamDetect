import { describe, expect, test } from 'bun:test';
import { validateTemporaryTrack, validateTrajectoryPoint, type FrameMetadata } from '@uvi/contracts';
import { AnonymousSessionTracker } from './index';

function mkFrame(sessionId: string, frameId: number, ms = frameId * 100): FrameMetadata {
  return {
    sessionId,
    sourceId: 'replay-synthetic',
    frameId,
    width: 1280,
    height: 720,
    capturedAtUtc: '2026-12-25T11:00:00.000Z',
    monotonicMs: ms,
  };
}

describe('@uvi/tracker (P07 anonymous temporary tracker & trajectories)', () => {
  test('tracks moving person and object anonymously across frames with contract validation', () => {
    const tracker = new AnonymousSessionTracker({ sessionId: 'sess-a', sourceId: 'replay-synthetic' });

    const r1 = tracker.update(mkFrame('sess-a', 1), [
      { classLabel: 'person', confidence: 0.9, task: 'detect', box: { x: 0.1, y: 0.2, w: 0.2, h: 0.4 } },
      { classLabel: 'backpack', confidence: 0.78, task: 'detect', box: { x: 0.5, y: 0.5, w: 0.15, h: 0.2 } },
      { classLabel: 'smiling', confidence: 0.99, task: 'detect', box: { x: 0.12, y: 0.22, w: 0.1, h: 0.1 } },
    ]);
    expect(r1.droppedProhibitedCount).toBe(1);
    expect(r1.activeTracks.map((t) => t.tempLabel)).toEqual(['Person 01', 'Object 01']);
    for (const trk of r1.activeTracks) {
      expect(validateTemporaryTrack(trk).ok).toBe(true);
    }

    const r2 = tracker.update(mkFrame('sess-a', 2), [
      { classLabel: 'person', confidence: 0.92, task: 'detect', box: { x: 0.13, y: 0.2, w: 0.2, h: 0.4 } },
      { classLabel: 'backpack', confidence: 0.8, task: 'detect', box: { x: 0.5, y: 0.5, w: 0.15, h: 0.2 } },
    ]);
    expect(r2.activeTracks.map((t) => t.tempLabel)).toEqual(['Person 01', 'Object 01']);
    const person = r2.activeTracks.find((t) => t.tempLabel === 'Person 01')!;
    expect(person.trajectory.length).toBe(2);
    expect(person.trajectory[1]!.x).toBeGreaterThan(person.trajectory[0]!.x);
    expect(validateTrajectoryPoint(person.trajectory[1]).ok).toBe(true);
  });

  test('recovers across short occlusion using velocity prediction and expires after maxMissedFrames', () => {
    const tracker = new AnonymousSessionTracker({
      sessionId: 'sess-occ',
      sourceId: 'cam-1',
      iouThreshold: 0.3,
      maxMissedFrames: 3,
    });

    tracker.update(mkFrame('sess-occ', 1), [
      { classLabel: 'person', confidence: 0.9, task: 'detect', box: { x: 0.1, y: 0.2, w: 0.2, h: 0.4 } },
    ]);
    tracker.update(mkFrame('sess-occ', 2), [
      { classLabel: 'person', confidence: 0.9, task: 'detect', box: { x: 0.14, y: 0.2, w: 0.2, h: 0.4 } },
    ]);

    // 2 missed frames (within maxMissedFrames=3)
    expect(tracker.update(mkFrame('sess-occ', 3), []).activeTracks.length).toBe(1);
    expect(tracker.update(mkFrame('sess-occ', 4), []).activeTracks.length).toBe(1);

    // Reappear near predicted position (0.14 + ~0.016*3 ~= 0.19..0.22)
    const recovered = tracker.update(mkFrame('sess-occ', 5), [
      { classLabel: 'person', confidence: 0.88, task: 'detect', box: { x: 0.21, y: 0.2, w: 0.2, h: 0.4 } },
    ]);
    expect(recovered.activeTracks.length).toBe(1);
    expect(recovered.activeTracks[0]!.tempLabel).toBe('Person 01');
    expect(recovered.activeTracks[0]!.missedFrames).toBe(0);

    // Miss 4 consecutive frames -> expired
    let expiredCount = 0;
    for (let f = 6; f <= 9; f++) {
      expiredCount += tracker.update(mkFrame('sess-occ', f), []).expiredTracks.length;
    }
    expect(expiredCount).toBe(1);
    expect(tracker.getActiveTracks().length).toBe(0);
  });

  test('bounds trajectory length and strictly isolates sessions with hard expiry on endSession()', () => {
    const t1 = new AnonymousSessionTracker({
      sessionId: 'sess-1',
      sourceId: 'cam-1',
      maxTrajectoryPoints: 10,
    });
    const t2 = new AnonymousSessionTracker({
      sessionId: 'sess-2',
      sourceId: 'cam-2',
    });

    for (let f = 1; f <= 50; f++) {
      t1.update(mkFrame('sess-1', f), [
        { classLabel: 'person', confidence: 0.9, task: 'detect', box: { x: 0.2, y: 0.2, w: 0.2, h: 0.3 } },
      ]);
    }
    expect(t1.getActiveTracks()[0]!.trajectory.length).toBe(10);

    // Cross-session update rejected
    expect(() => t1.update(mkFrame('sess-2', 1), [])).toThrow(/Cross-session/i);

    // Independent session numbering starts fresh at Person 01
    const r2 = t2.update(mkFrame('sess-2', 1), [
      { classLabel: 'person', confidence: 0.9, task: 'detect', box: { x: 0.3, y: 0.3, w: 0.2, h: 0.3 } },
    ]);
    expect(r2.activeTracks[0]!.tempLabel).toBe('Person 01');

    // endSession() expires all active tracks and rejects subsequent updates
    const ended = t1.endSession();
    expect(ended.length).toBe(1);
    expect(t1.getActiveTracks().length).toBe(0);
    expect(t1.isClosed()).toBe(true);
    expect(() => t1.update(mkFrame('sess-1', 51), [])).toThrow(/already ended/i);
  });
});
