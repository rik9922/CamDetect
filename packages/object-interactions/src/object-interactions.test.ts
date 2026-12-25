import { describe, expect, test } from 'bun:test';
import type { HandLandmarks, ZonePolygon } from '@uvi/contracts';
import {
  ObjectInteractionMonitor,
  pointToBoxDistanceNorm,
  PROXIMITY_UNCERTAINTY_NOTE,
} from './index';

function makeHandAt(x: number, y: number, handedness: HandLandmarks['handedness'] = 'Right'): HandLandmarks {
  return {
    handedness,
    landmarks: Array.from({ length: 21 }, () => ({ x, y, z: 0 })),
  };
}

describe('@uvi/object-interactions (P11 object-zone & hand-object proximity)', () => {
  test('pointToBoxDistanceNorm returns 0 inside and exact Euclidean outside', () => {
    const box = { x: 0.4, y: 0.4, w: 0.2, h: 0.2 };
    expect(pointToBoxDistanceNorm({ x: 0.5, y: 0.5 }, box)).toBe(0);
    expect(pointToBoxDistanceNorm({ x: 0.7, y: 0.5 }, box)).toBeCloseTo(0.1, 5);
    expect(pointToBoxDistanceNorm({ x: 0.1, y: 0.0 }, box)).toBeCloseTo(0.5, 5);
  });

  test('enforces temporal hold for hand-object proximity, tracks object-zone occupancy & ignores person tracks', () => {
    const zone: ZonePolygon = {
      id: 'desk',
      sourceId: 'replay-synthetic',
      name: 'Desk Zone',
      polygon: [
        { x: 0.3, y: 0.3 },
        { x: 0.7, y: 0.3 },
        { x: 0.7, y: 0.7 },
        { x: 0.3, y: 0.7 },
      ],
    };
    const mon = new ObjectInteractionMonitor({ zones: [zone], proximityThresholdNorm: 0.08, minHoldMs: 300 });
    const cup = { trackId: 'obj-1', tempLabel: 'Object 01', entityClass: 'cup', box: { x: 0.4, y: 0.4, w: 0.1, h: 0.1 } };
    const person = { trackId: 'p-1', tempLabel: 'Person 01', entityClass: 'person', box: { x: 0.4, y: 0.4, w: 0.2, h: 0.4 } };

    // Frame 1 (t=0): entered zone, hand close but holdMs=0 < 300ms -> near: false
    const r1 = mon.evaluate({ objectTracks: [cup, person], hands: [makeHandAt(0.52, 0.45)], frameId: 1, nowMs: 0 });
    expect(r1.objectZoneOccupancy.length).toBe(1); // person ignored
    expect(r1.objectZoneOccupancy[0]?.status).toBe('entered');
    expect(r1.proximities.length).toBe(1);
    expect(r1.proximities[0]?.near).toBe(false);
    expect(r1.proximities[0]?.uncertainty).toBe(PROXIMITY_UNCERTAINTY_NOTE);

    // Frame 2 (t=400): held 400ms >= 300ms -> near: true, zone dwelling
    const r2 = mon.evaluate({ objectTracks: [cup, person], hands: [makeHandAt(0.52, 0.45)], frameId: 2, nowMs: 400 });
    expect(r2.objectZoneOccupancy[0]?.status).toBe('dwelling');
    expect(r2.objectZoneOccupancy[0]?.dwellMs).toBe(400);
    expect(r2.proximities[0]?.near).toBe(true);
    expect(r2.proximities[0]?.holdMs).toBe(400);
    expect(r2.proximities[0]?.observableSummary).toContain('observed near Object 01');

    // Frame 3 (t=700): hand moves away, cup removed -> exited + hold reset
    const r3 = mon.evaluate({ objectTracks: [], hands: [makeHandAt(0.9, 0.9)], frameId: 3, nowMs: 700 });
    expect(r3.objectZoneOccupancy[0]?.status).toBe('exited');
    expect(r3.objectZoneOccupancy[0]?.dwellMs).toBe(700);

    mon.reset();
    expect(mon.evaluate({ objectTracks: [], hands: [], frameId: 4, nowMs: 900 }).objectZoneOccupancy).toEqual([]);
  });
});
