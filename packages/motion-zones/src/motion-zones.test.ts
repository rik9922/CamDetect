import { describe, expect, test } from 'bun:test';
import type { ZonePolygon } from '@uvi/contracts';
import { analyzeTrackMotion, isPointInPolygon, ZoneActivityMonitor } from './index';

describe('@uvi/motion-zones (P10 geometry, calibration honesty & zone transitions)', () => {
  test('isPointInPolygon handles interior, exterior, boundary, and concave polygons', () => {
    const square = [
      { x: 0.2, y: 0.2 },
      { x: 0.6, y: 0.2 },
      { x: 0.6, y: 0.6 },
      { x: 0.2, y: 0.6 },
    ];
    expect(isPointInPolygon({ x: 0.4, y: 0.4 }, square)).toBe(true);
    expect(isPointInPolygon({ x: 0.1, y: 0.4 }, square)).toBe(false);
    expect(isPointInPolygon({ x: 0.2, y: 0.4 }, square)).toBe(true); // boundary

    // Concave L-shape
    const lShape = [
      { x: 0.1, y: 0.1 },
      { x: 0.5, y: 0.1 },
      { x: 0.5, y: 0.3 },
      { x: 0.3, y: 0.3 },
      { x: 0.3, y: 0.7 },
      { x: 0.1, y: 0.7 },
    ];
    expect(isPointInPolygon({ x: 0.2, y: 0.5 }, lShape)).toBe(true);
    expect(isPointInPolygon({ x: 0.4, y: 0.5 }, lShape)).toBe(false);
  });

  test('analyzeTrackMotion keeps physical units null unless calibrated (MOT-001)', () => {
    const uncal = analyzeTrackMotion({
      trackId: 't1',
      tempLabel: 'Person 01',
      trajectory: [
        { frameId: 1, x: 0.2, y: 0.3, monotonicMs: 0 },
        { frameId: 2, x: 0.4, y: 0.3, monotonicMs: 1000 },
      ],
    });
    expect(uncal.direction).toBe('right');
    expect(uncal.isMoving).toBe(true);
    expect(uncal.calibrated).toBe(false);
    expect(uncal.physicalDistanceMeters).toBeNull();
    expect(uncal.physicalSpeedMetersPerSec).toBeNull();
    expect(uncal.displacementNorm).toBeCloseTo(0.2, 4);

    const cal = analyzeTrackMotion(
      {
        trackId: 't1',
        tempLabel: 'Person 01',
        trajectory: [
          { frameId: 1, x: 0.2, y: 0.3, monotonicMs: 0 },
          { frameId: 2, x: 0.4, y: 0.3, monotonicMs: 1000 },
        ],
      },
      { calibration: { frameWidthMeters: 5, frameHeightMeters: 3 } }
    );
    expect(cal.calibrated).toBe(true);
    expect(cal.physicalDistanceMeters).toBeCloseTo(1.0, 4);
    expect(cal.physicalSpeedMetersPerSec).toBeCloseTo(1.0, 4);

    const still = analyzeTrackMotion({
      trackId: 't2',
      tempLabel: 'Object 01',
      trajectory: [
        { frameId: 1, x: 0.5, y: 0.5, monotonicMs: 0 },
        { frameId: 2, x: 0.505, y: 0.5, monotonicMs: 500 },
      ],
    });
    expect(still.direction).toBe('stationary');
    expect(still.isMoving).toBe(false);
  });

  test('ZoneActivityMonitor emits entered -> dwelling -> exited including track disappearance', () => {
    const zone: ZonePolygon = {
      id: 'zone-entry',
      sourceId: 'replay-synthetic',
      name: 'Entry Zone',
      polygon: [
        { x: 0.2, y: 0.2 },
        { x: 0.6, y: 0.2 },
        { x: 0.6, y: 0.6 },
        { x: 0.2, y: 0.6 },
      ],
    };
    const mon = new ZoneActivityMonitor([zone]);

    const r1 = mon.evaluate([{ trackId: 't1', tempLabel: 'Person 01', trajectory: [{ frameId: 1, x: 0.3, y: 0.3, monotonicMs: 0 }] }], 1, 0);
    expect(r1.transitions[0]?.transition).toBe('entered');
    expect(r1.occupancyByZone['zone-entry']).toEqual(['Person 01']);

    const r2 = mon.evaluate([{ trackId: 't1', tempLabel: 'Person 01', trajectory: [{ frameId: 2, x: 0.35, y: 0.35, monotonicMs: 500 }] }], 2, 500);
    expect(r2.transitions[0]?.transition).toBe('dwelling');
    expect(r2.transitions[0]?.dwellMs).toBe(500);

    // Track disappears -> exited
    const r3 = mon.evaluate([], 3, 1200);
    expect(r3.transitions[0]?.transition).toBe('exited');
    expect(r3.transitions[0]?.dwellMs).toBe(1200);
    expect(r3.occupancyByZone['zone-entry']).toEqual([]);

    mon.reset();
    expect(mon.evaluate([], 4, 1500).transitions).toEqual([]);
  });
});
