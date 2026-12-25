import {
  validateHandLandmarks,
  type ExtendedFingers,
  type GestureConfig,
  type GestureLabel,
  type HandGestureObservation,
  type HandLandmarkPoint,
  type HandLandmarks,
} from '@uvi/contracts';

/** Canonical 21-point MediaPipe hand skeleton edge connections. */
export const HAND_CONNECTIONS: ReadonlyArray<readonly [number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],       // Thumb
  [0, 5], [5, 6], [6, 7], [7, 8],       // Index
  [5, 9], [9, 10], [10, 11], [11, 12],  // Middle
  [9, 13], [13, 14], [14, 15], [15, 16], // Ring
  [13, 17], [17, 18], [18, 19], [19, 20], // Pinky
  [0, 17],                              // Palm base
];

export const DEFAULT_GESTURE_CONFIG: GestureConfig = {
  extensionRatio: 1.12,
  pinchDistanceNorm: 0.35,
  debounceFrames: 3,
  cooldownMs: 800,
};

function dist2D(a: HandLandmarkPoint, b: HandLandmarkPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function clampGestureConfig(patch: Partial<GestureConfig> = {}, base: GestureConfig = DEFAULT_GESTURE_CONFIG): GestureConfig {
  const extensionRatio =
    typeof patch.extensionRatio === 'number' && Number.isFinite(patch.extensionRatio)
      ? Math.max(1.02, Math.min(1.5, patch.extensionRatio))
      : base.extensionRatio;
  const pinchDistanceNorm =
    typeof patch.pinchDistanceNorm === 'number' && Number.isFinite(patch.pinchDistanceNorm)
      ? Math.max(0.15, Math.min(0.7, patch.pinchDistanceNorm))
      : base.pinchDistanceNorm;
  const debounceFrames =
    typeof patch.debounceFrames === 'number' && Number.isFinite(patch.debounceFrames)
      ? Math.max(1, Math.min(15, Math.round(patch.debounceFrames)))
      : base.debounceFrames;
  const cooldownMs =
    typeof patch.cooldownMs === 'number' && Number.isFinite(patch.cooldownMs)
      ? Math.max(250, Math.min(10_000, Math.round(patch.cooldownMs)))
      : base.cooldownMs;

  return { extensionRatio, pinchDistanceNorm, debounceFrames, cooldownMs };
}

function formatObservableSummary(
  handedness: HandLandmarks['handedness'],
  gesture: GestureLabel,
  fingerCount: number
): string {
  const handWord = handedness === 'Unknown' ? 'Unknown hand' : `${handedness} hand`;
  const fingerWord = fingerCount === 1 ? '1 finger visible' : `${fingerCount} fingers visible`;
  if (gesture === 'unknown') {
    return `${handWord}: hand detected, gesture uncertain (${fingerWord}).`;
  }
  const readable = gesture.replace(/_/g, ' ');
  return `${handWord}: ${readable} gesture observed (${fingerWord}).`;
}

/**
 * Pure scale-invariant geometric analysis over 21 normalized hand landmarks (GST-001).
 * Produces observable measurements only — never infers emotion, identity, or intent.
 */
export function analyzeHandGeometry(
  hand: HandLandmarks,
  configPatch: Partial<GestureConfig> = {}
): HandGestureObservation {
  const check = validateHandLandmarks(hand);
  if (!check.ok) {
    throw new Error(`Invalid HandLandmarks: ${check.errors.join('; ')}`);
  }

  const cfg = clampGestureConfig(configPatch);
  const lm = hand.landmarks;
  const wrist = lm[0]!;
  const palmScale = Math.max(1e-4, dist2D(wrist, lm[9]!));

  const isFingerExtended = (tipIdx: number, pipIdx: number, mcpIdx: number): boolean => {
    const tipDist = dist2D(wrist, lm[tipIdx]!);
    const pipDist = dist2D(wrist, lm[pipIdx]!);
    const mcpDist = dist2D(wrist, lm[mcpIdx]!);
    return tipDist > pipDist * cfg.extensionRatio && tipDist > mcpDist * 1.15;
  };

  const index = isFingerExtended(8, 6, 5);
  const middle = isFingerExtended(12, 10, 9);
  const ring = isFingerExtended(16, 14, 13);
  const pinky = isFingerExtended(20, 18, 17);
  const thumb =
    dist2D(lm[4]!, lm[17]!) > dist2D(lm[3]!, lm[17]!) * 1.08 &&
    dist2D(lm[4]!, lm[5]!) > palmScale * 0.42;

  const extendedFingers: ExtendedFingers = { thumb, index, middle, ring, pinky };
  const fingerCount =
    Number(thumb) + Number(index) + Number(middle) + Number(ring) + Number(pinky);

  const pinchDist = dist2D(lm[4]!, lm[8]!);
  const isOkPinch = pinchDist <= palmScale * cfg.pinchDistanceNorm && middle && ring && pinky;

  let gesture: GestureLabel = 'unknown';
  let confidence = 0.4;

  if (isOkPinch) {
    gesture = 'ok_pinch';
    confidence = 0.85;
  } else if (fingerCount === 0) {
    gesture = 'closed_fist';
    confidence = 0.88;
  } else if (thumb && !index && !middle && !ring && !pinky && lm[4]!.y < lm[2]!.y) {
    gesture = 'thumbs_up';
    confidence = 0.84;
  } else if (index && !thumb && !middle && !ring && !pinky) {
    gesture = 'pointing_up';
    confidence = 0.86;
  } else if (index && middle && !ring && !pinky) {
    gesture = 'victory_peace';
    confidence = 0.86;
  } else if (fingerCount === 3) {
    gesture = 'three_fingers';
    confidence = 0.8;
  } else if (fingerCount === 4 && !thumb) {
    gesture = 'four_fingers';
    confidence = 0.82;
  } else if (fingerCount === 5) {
    gesture = 'open_palm';
    confidence = 0.9;
  }

  return {
    handedness: hand.handedness,
    fingerCount,
    extendedFingers,
    gesture,
    observableSummary: formatObservableSummary(hand.handedness, gesture, fingerCount),
    confidence,
    stabilized: false,
    holdFrames: 1,
  };
}
