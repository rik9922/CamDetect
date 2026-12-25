import { describe, expect, test } from 'bun:test';
import type { EventCandidateInput } from '@uvi/contracts';
import { containsProhibitedClaim, EventLifecycleEngine } from './index';

function baseCandidate(frameId: number, monotonicMs: number, patch: Partial<EventCandidateInput> = {}): EventCandidateInput {
  return {
    sessionId: 'sess-1',
    sourceId: 'replay-synthetic',
    zoneId: 'zone-entry',
    trackId: 'trk-1',
    eventType: 'zone.entered',
    category: 'motion',
    summary: 'Person 01 entered Entry Zone',
    frameId,
    moduleId: 'motion-zones',
    modelVersion: 'builtin-1.0.0',
    monotonicMs,
    observedAtUtc: new Date(1_700_000_000_000 + monotonicMs).toISOString(),
    ...patch,
  };
}

describe('@uvi/event-engine (EVT-001 / EVT-002 / EVT-003)', () => {
  test('confirms event only after multi-frame DETECTED -> OBSERVING -> CONFIRMED sequence', () => {
    const engine = new EventLifecycleEngine({ minConfirmFrames: 3, maxGapFrames: 2, cooldownMs: 2000 });
    const r1 = engine.ingest(baseCandidate(1, 100));
    expect(r1.event.lifecycleState).toBe('DETECTED');
    expect(r1.fromState).toBeNull();
    expect(r1.event.evidence.length).toBe(1);

    const r2 = engine.ingest(baseCandidate(2, 200));
    expect(r2.event.id).toBe(r1.event.id);
    expect(r2.event.lifecycleState).toBe('OBSERVING');
    expect(r2.fromState).toBe('DETECTED');
    expect(r2.event.evidence.length).toBe(2);

    const r3 = engine.ingest(baseCandidate(3, 300));
    expect(r3.event.id).toBe(r1.event.id);
    expect(r3.event.lifecycleState).toBe('CONFIRMED');
    expect(r3.fromState).toBe('OBSERVING');
    expect(r3.event.confirmedAtUtc).toBeTruthy();
    expect(r3.event.evidence.length).toBe(3);
    expect(r3.event.evidence[2]?.frameIdStart).toBe(1);
    expect(r3.event.evidence[2]?.frameIdEnd).toBe(3);
  });

  test('expires transient 1-frame and 2-frame detections on gap or expireStale without confirming', () => {
    const engine = new EventLifecycleEngine({ minConfirmFrames: 3, maxGapFrames: 1, cooldownMs: 2000 });
    const r1 = engine.ingest(baseCandidate(1, 100));
    expect(r1.event.lifecycleState).toBe('DETECTED');

    // Frame gap > maxGapFrames + 1 (jump 1 -> 5) expires r1 and creates a fresh DETECTED candidate
    const rGap = engine.ingest(baseCandidate(5, 500));
    expect(rGap.expiredEventIds).toEqual([r1.event.id]);
    expect(rGap.event.id).not.toBe(r1.event.id);
    expect(rGap.event.lifecycleState).toBe('DETECTED');
    expect(engine.getEvent(r1.event.id)?.lifecycleState).toBe('EXPIRED');

    // 2-frame observing candidate expires via expireStale
    const r2 = engine.ingest(baseCandidate(6, 600));
    expect(r2.event.lifecycleState).toBe('OBSERVING');
    const expired = engine.expireStale('sess-1', 12);
    expect(expired.map((e) => e.id)).toEqual([r2.event.id]);
    expect(engine.getEvent(r2.event.id)?.lifecycleState).toBe('EXPIRED');
  });

  test('suppresses duplicate confirmations during cooldown and allows confirmation after cooldown elapses', () => {
    const engine = new EventLifecycleEngine({ minConfirmFrames: 3, maxGapFrames: 2, cooldownMs: 1000 });
    engine.ingest(baseCandidate(1, 0));
    engine.ingest(baseCandidate(2, 100));
    const conf = engine.ingest(baseCandidate(3, 200));
    expect(conf.event.lifecycleState).toBe('CONFIRMED');

    const dup = engine.ingest(baseCandidate(4, 500));
    expect(dup.suppressedByCooldown).toBe(true);
    expect(dup.event.id).toBe(conf.event.id);
    expect(dup.transitioned).toBe(false);

    // After cooldown expires (200 + 1000 = 1200)
    const after = engine.ingest(baseCandidate(15, 1300));
    expect(after.suppressedByCooldown).toBe(false);
    expect(after.event.id).not.toBe(conf.event.id);
    expect(after.event.lifecycleState).toBe('DETECTED');
  });

  test('rejects illegal transitions and enforces deep-clone evidence immutability', () => {
    const engine = new EventLifecycleEngine();
    const r1 = engine.ingest(baseCandidate(1, 0));
    expect(() => engine.transition(r1.event.id, 'CONFIRMED')).toThrow(/INVALID_TRANSITION/);

    engine.ingest(baseCandidate(2, 100));
    const conf = engine.ingest(baseCandidate(3, 200));
    // Mutate caller copy
    conf.event.evidence.length = 0;
    expect(engine.getEvent(conf.event.id)?.evidence.length).toBe(3);

    const resolved = engine.transition(conf.event.id, 'RESOLVED');
    expect(resolved.lifecycleState).toBe('RESOLVED');
    expect(resolved.endedAtUtc).toBeTruthy();
    expect(() => engine.transition(conf.event.id, 'OBSERVING')).toThrow(/INVALID_TRANSITION/);

    const d1 = engine.ingest(baseCandidate(10, 5000, { trackId: 'trk-2' }));
    engine.ingest(baseCandidate(11, 5100, { trackId: 'trk-2' }));
    engine.ingest(baseCandidate(12, 5200, { trackId: 'trk-2' }));
    engine.transition(d1.event.id, 'DISMISSED');
    expect(() => engine.transition(d1.event.id, 'CONFIRMED')).toThrow(/INVALID_TRANSITION/);
  });

  test('rejects prohibited claims, raw media payloads, and minConfirmFrames < 3', () => {
    expect(() => new EventLifecycleEngine({ minConfirmFrames: 2 })).toThrow(/minConfirmFrames/);
    expect(containsProhibitedClaim('Smiling face detected')).toBe(true);
    expect(containsProhibitedClaim('Open palm gesture detected')).toBe(false);

    const engine = new EventLifecycleEngine();
    expect(() =>
      engine.ingest(baseCandidate(1, 0, { summary: 'Suspicious person looked angry' }))
    ).toThrow(/prohibited/);
    expect(() =>
      engine.ingest(baseCandidate(1, 0, { evidencePayload: { imageBase64: 'AAAA' } }))
    ).toThrow(/FRM-004/);
  });

  test('expireAllActive transitions all open DETECTED/OBSERVING events to EXPIRED', () => {
    const engine = new EventLifecycleEngine();
    const a = engine.ingest(baseCandidate(1, 0, { trackId: 'trk-a' }));
    engine.ingest(baseCandidate(1, 0, { trackId: 'trk-b' }));
    const b = engine.ingest(baseCandidate(2, 100, { trackId: 'trk-b' }));
    expect(a.event.lifecycleState).toBe('DETECTED');
    expect(b.event.lifecycleState).toBe('OBSERVING');

    const expired = engine.expireAllActive('2026-12-25T12:00:00.000Z');
    expect(expired.length).toBe(2);
    expect(engine.getEvent(a.event.id)?.lifecycleState).toBe('EXPIRED');
    expect(engine.getEvent(b.event.id)?.lifecycleState).toBe('EXPIRED');
    expect(engine.getEvent(a.event.id)?.endedAtUtc).toBe('2026-12-25T12:00:00.000Z');
  });
});
