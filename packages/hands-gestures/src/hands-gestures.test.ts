import { describe, expect, test } from 'bun:test';
import type { HandLandmarkPoint, HandLandmarks } from '@uvi/contracts';
import { analyzeHandGeometry, GestureTemporalSmoother, HAND_CONNECTIONS } from './index';

function makeSyntheticHand(
  opts: {
    handedness?: HandLandmarks['handedness'];
    thumb?: boolean;
    index?: boolean;
    middle?: boolean;
    ring?: boolean;
    pinky?: boolean;
    pinch?: boolean;
    scale?: number;
  } = {}
): HandLandmarks {
  const s = opts.scale ?? 1.0;
  const cx = 0.5;
  const cy = 0.65;
  const pt = (dx: number, dy: number): HandLandmarkPoint => ({
    x: Number((cx + dx * s).toFixed(4)),
    y: Number((cy + dy * s).toFixed(4)),
    z: 0,
  });

  const finger = (mcpX: number, ext: boolean): [HandLandmarkPoint, HandLandmarkPoint, HandLandmarkPoint, HandLandmarkPoint] => {
    const mcpY = -0.14;
    if (ext) {
      return [
        pt(mcpX, mcpY),
        pt(mcpX, mcpY - 0.08),
        pt(mcpX, mcpY - 0.14),
        pt(mcpX, mcpY - 0.20),
      ];
    }
    return [
      pt(mcpX, mcpY),
      pt(mcpX, mcpY + 0.04),
      pt(mcpX, mcpY + 0.07),
      pt(mcpX, mcpY + 0.08),
    ];
  };

  const lm: HandLandmarkPoint[] = new Array(21);
  lm[0] = pt(0, 0); // wrist

  // Thumb (1..4)
  if (opts.pinch) {
    lm[1] = pt(-0.05, -0.04);
    lm[2] = pt(-0.08, -0.10);
    lm[3] = pt(-0.08, -0.16);
    lm[4] = pt(-0.07, -0.20);
  } else if (opts.thumb) {
    lm[1] = pt(-0.06, -0.04);
    lm[2] = pt(-0.11, -0.10);
    lm[3] = pt(-0.15, -0.16);
    lm[4] = pt(-0.19, -0.22);
  } else {
    lm[1] = pt(-0.04, -0.04);
    lm[2] = pt(-0.05, -0.08);
    lm[3] = pt(-0.03, -0.10);
    lm[4] = pt(-0.01, -0.10);
  }

  const idxPts = finger(-0.07, Boolean(opts.index));
  const midPts = finger(-0.02, Boolean(opts.middle));
  const ringPts = finger(0.03, Boolean(opts.ring));
  const pinkyPts = finger(0.08, Boolean(opts.pinky));

  [5, 6, 7, 8].forEach((id, i) => { lm[id] = idxPts[i]!; });
  [9, 10, 11, 12].forEach((id, i) => { lm[id] = midPts[i]!; });
  [13, 14, 15, 16].forEach((id, i) => { lm[id] = ringPts[i]!; });
  [17, 18, 19, 20].forEach((id, i) => { lm[id] = pinkyPts[i]!; });

  if (opts.pinch) {
    // Bring index tip next to thumb tip
    lm[6] = pt(-0.07, -0.16);
    lm[7] = pt(-0.07, -0.19);
    lm[8] = pt(-0.07, -0.21);
  }

  return { handedness: opts.handedness ?? 'Right', landmarks: lm };
}

describe('@uvi/hands-gestures (P08 geometric finger counting & temporal smoothing)', () => {
  test('classifies canonical gestures, exact finger counts (0..5), and observable summaries', () => {
    expect(HAND_CONNECTIONS.length).toBe(21);

    const open = analyzeHandGeometry(makeSyntheticHand({ thumb: true, index: true, middle: true, ring: true, pinky: true }));
    expect(open.fingerCount).toBe(5);
    expect(open.gesture).toBe('open_palm');
    expect(open.observableSummary).toContain('open palm gesture observed');

    const fist = analyzeHandGeometry(makeSyntheticHand({}));
    expect(fist.fingerCount).toBe(0);
    expect(fist.gesture).toBe('closed_fist');

    const thumbsUp = analyzeHandGeometry(makeSyntheticHand({ thumb: true }));
    expect(thumbsUp.fingerCount).toBe(1);
    expect(thumbsUp.gesture).toBe('thumbs_up');

    const point = analyzeHandGeometry(makeSyntheticHand({ index: true }));
    expect(point.fingerCount).toBe(1);
    expect(point.gesture).toBe('pointing_up');

    const peace = analyzeHandGeometry(makeSyntheticHand({ index: true, middle: true }));
    expect(peace.fingerCount).toBe(2);
    expect(peace.gesture).toBe('victory_peace');

    const three = analyzeHandGeometry(makeSyntheticHand({ index: true, middle: true, ring: true }));
    expect(three.fingerCount).toBe(3);
    expect(three.gesture).toBe('three_fingers');

    const four = analyzeHandGeometry(makeSyntheticHand({ index: true, middle: true, ring: true, pinky: true }));
    expect(four.fingerCount).toBe(4);
    expect(four.gesture).toBe('four_fingers');

    const okPinch = analyzeHandGeometry(makeSyntheticHand({ middle: true, ring: true, pinky: true, pinch: true }));
    expect(okPinch.gesture).toBe('ok_pinch');

    const unknown = analyzeHandGeometry(makeSyntheticHand({ pinky: true }));
    expect(unknown.fingerCount).toBe(1);
    expect(unknown.gesture).toBe('unknown');
    expect(unknown.observableSummary).toContain('uncertain');
  });

  test('is scale-invariant between 0.5x and 1.0x hands', () => {
    const big = analyzeHandGeometry(makeSyntheticHand({ thumb: true, index: true, middle: true, ring: true, pinky: true, scale: 1.0 }));
    const small = analyzeHandGeometry(makeSyntheticHand({ thumb: true, index: true, middle: true, ring: true, pinky: true, scale: 0.5 }));
    expect(small.gesture).toBe(big.gesture);
    expect(small.fingerCount).toBe(big.fingerCount);
  });

  test('GestureTemporalSmoother debounces jitter, enforces cooldown, supports live config & reset', () => {
    const smoother = new GestureTemporalSmoother({ debounceFrames: 3, cooldownMs: 500 });
    const open = makeSyntheticHand({ thumb: true, index: true, middle: true, ring: true, pinky: true });
    const fist = makeSyntheticHand({});

    // Frames 1-2 not stabilized yet
    expect(smoother.update(open, 0).triggered).toBe(false);
    expect(smoother.update(open, 100).stabilized).toBe(false);
    // Jitter breaks hold streak
    expect(smoother.update(fist, 200).holdFrames).toBe(1);
    expect(smoother.update(open, 300).holdFrames).toBe(1);
    expect(smoother.update(open, 400).holdFrames).toBe(2);
    // 3rd consecutive open_palm stabilizes and triggers
    const trig1 = smoother.update(open, 500);
    expect(trig1.stabilized).toBe(true);
    expect(trig1.triggered).toBe(true);

    // Within cooldownMs=500 -> stabilized true, triggered false
    const cooled = smoother.update(open, 700);
    expect(cooled.stabilized).toBe(true);
    expect(cooled.triggered).toBe(false);

    // After cooldownMs=500 -> triggers again
    expect(smoother.update(open, 1050).triggered).toBe(true);

    // Live config update clamps bounds
    const cfg = smoother.updateConfig({ debounceFrames: 1, cooldownMs: 50 });
    expect(cfg.debounceFrames).toBe(1);
    expect(cfg.cooldownMs).toBe(250);

    smoother.reset();
    expect(smoother.update(open, 2000).holdFrames).toBe(1);
  });
});
