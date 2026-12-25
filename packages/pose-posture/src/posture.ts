import {
  validatePoseKeypoints,
  type ObservablePostureState,
  type PoseKeypoint,
  type PoseKeypoints,
  type PosePostureConfig,
  type PosePostureObservation,
} from '@uvi/contracts';

export const CORE_POSE_JOINTS = [
  'nose',
  'left_shoulder',
  'right_shoulder',
  'left_elbow',
  'right_elbow',
  'left_wrist',
  'right_wrist',
  'left_hip',
  'right_hip',
  'left_knee',
  'right_knee',
  'left_ankle',
  'right_ankle',
] as const;

export const POSE_SKELETON_EDGES: ReadonlyArray<readonly [string, string]> = [
  ['left_shoulder', 'right_shoulder'],
  ['left_shoulder', 'left_elbow'],
  ['left_elbow', 'left_wrist'],
  ['right_shoulder', 'right_elbow'],
  ['right_elbow', 'right_wrist'],
  ['left_shoulder', 'left_hip'],
  ['right_shoulder', 'right_hip'],
  ['left_hip', 'right_hip'],
  ['left_hip', 'left_knee'],
  ['left_knee', 'left_ankle'],
  ['right_hip', 'right_knee'],
  ['right_knee', 'right_ankle'],
];

export const NON_MEDICAL_POSTURE_DISCLAIMER =
  'Observable body-keypoint geometry only. Not a medical diagnosis, clinical assessment, or fall-safety guarantee.';

export const DEFAULT_POSTURE_CONFIG: PosePostureConfig = {
  minJointVisibility: 0.5,
  sittingKneeAngleDegMax: 135,
  standingKneeAngleDegMin: 150,
  torsoHorizontalAngleDegMax: 35,
  debounceFrames: 3,
};

export function clampPostureConfig(
  patch: Partial<PosePostureConfig> = {},
  base: PosePostureConfig = DEFAULT_POSTURE_CONFIG
): PosePostureConfig {
  const num = (v: unknown, lo: number, hi: number, fallback: number): number =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : fallback;

  return {
    minJointVisibility: num(patch.minJointVisibility, 0.1, 0.95, base.minJointVisibility),
    sittingKneeAngleDegMax: num(patch.sittingKneeAngleDegMax, 60, 150, base.sittingKneeAngleDegMax),
    standingKneeAngleDegMin: num(patch.standingKneeAngleDegMin, 140, 179, base.standingKneeAngleDegMin),
    torsoHorizontalAngleDegMax: num(patch.torsoHorizontalAngleDegMax, 10, 50, base.torsoHorizontalAngleDegMax),
    debounceFrames: Math.round(num(patch.debounceFrames, 1, 15, base.debounceFrames)),
  };
}

function interiorAngleDeg(a: PoseKeypoint, b: PoseKeypoint, c: PoseKeypoint): number {
  const ux = a.x - b.x;
  const uy = a.y - b.y;
  const vx = c.x - b.x;
  const vy = c.y - b.y;
  const magU = Math.hypot(ux, uy);
  const magV = Math.hypot(vx, vy);
  if (magU < 1e-6 || magV < 1e-6) return 180;
  const cosTheta = Math.max(-1, Math.min(1, (ux * vx + uy * vy) / (magU * magV)));
  return (Math.acos(cosTheta) * 180) / Math.PI;
}

function midpoint(points: PoseKeypoint[]): { x: number; y: number } | null {
  if (points.length === 0) return null;
  const sx = points.reduce((acc, p) => acc + p.x, 0);
  const sy = points.reduce((acc, p) => acc + p.y, 0);
  return { x: sx / points.length, y: sy / points.length };
}

/**
 * Pure geometric posture analysis from body pose keypoints (DET-003 / POS-001).
 * Surfaces occluded joint uncertainty explicitly and never makes medical or fall-safety claims.
 */
export function analyzePosePosture(
  pose: PoseKeypoints,
  configPatch: Partial<PosePostureConfig> = {}
): PosePostureObservation {
  const valid = validatePoseKeypoints(pose);
  if (!valid.ok) {
    throw new Error(`Invalid PoseKeypoints: ${valid.errors.join('; ')}`);
  }

  const cfg = clampPostureConfig(configPatch);
  const byName = new Map<string, PoseKeypoint>();
  const occludedJoints: string[] = [];
  let visibleJointCount = 0;

  for (const kp of pose.keypoints) {
    const key = kp.name.trim().toLowerCase();
    byName.set(key, kp);
    if (kp.visibility >= cfg.minJointVisibility) {
      visibleJointCount += 1;
    } else {
      occludedJoints.push(key);
    }
  }

  const getVisible = (name: string): PoseKeypoint | null => {
    const kp = byName.get(name);
    return kp && kp.visibility >= cfg.minJointVisibility ? kp : null;
  };

  const shoulders = [getVisible('left_shoulder'), getVisible('right_shoulder')].filter(
    (p): p is PoseKeypoint => p !== null
  );
  const hips = [getVisible('left_hip'), getVisible('right_hip')].filter(
    (p): p is PoseKeypoint => p !== null
  );

  const shMid = midpoint(shoulders);
  const hipMid = midpoint(hips);

  const base = {
    visibleJointCount,
    totalJointCount: pose.keypoints.length,
    occludedJoints,
    nonMedicalDisclaimer: NON_MEDICAL_POSTURE_DISCLAIMER,
    stabilized: false,
    holdFrames: 1,
  };

  if (!shMid || !hipMid) {
    const missing = !shMid && !hipMid ? 'shoulder and hip' : !shMid ? 'shoulder' : 'hip';
    return {
      ...base,
      posture: 'unknown',
      confidence: 0.2,
      observableSummary: `Pose uncertain: missing visible ${missing} landmarks.`,
      uncertainty: `Required torso landmarks (${missing}) are occluded or below visibility threshold (${cfg.minJointVisibility.toFixed(2)}).`,
    };
  }

  const torsoAngleDeg =
    (Math.atan2(Math.abs(hipMid.y - shMid.y), Math.abs(hipMid.x - shMid.x)) * 180) / Math.PI;

  if (torsoAngleDeg <= cfg.torsoHorizontalAngleDegMax) {
    return {
      ...base,
      posture: 'lying-or-floor-level',
      confidence: 0.72,
      observableSummary: 'Horizontal body alignment observed.',
      uncertainty:
        'Horizontal alignment alone cannot confirm a fall, injury, or medical emergency.',
    };
  }

  // Evaluate best visible leg geometry (hip + knee + ankle)
  const sides: Array<['left' | 'right', PoseKeypoint | null, PoseKeypoint | null, PoseKeypoint | null]> = [
    ['left', getVisible('left_hip'), getVisible('left_knee'), getVisible('left_ankle')],
    ['right', getVisible('right_hip'), getVisible('right_knee'), getVisible('right_ankle')],
  ];

  let posture: ObservablePostureState = 'unknown';
  let confidence = 0.35;
  let observableSummary = 'Body torso visible; posture uncertain due to occluded lower-body joints.';
  let uncertainty = 'Lower-body occlusion prevents distinguishing sitting-like vs standing-like posture.';

  const fullLegs = sides.filter((s) => s[1] && s[2] && s[3]) as Array<
    ['left' | 'right', PoseKeypoint, PoseKeypoint, PoseKeypoint]
  >;

  if (fullLegs.length > 0) {
    const best = fullLegs.sort(
      (a, b) =>
        (b[1].visibility + b[2].visibility + b[3].visibility) -
        (a[1].visibility + a[2].visibility + a[3].visibility)
    )[0]!;
    const kneeAngle = interiorAngleDeg(best[1], best[2], best[3]);
    const thighHoriz = Math.abs(best[2].y - best[1].y) < 0.08;

    if (kneeAngle <= cfg.sittingKneeAngleDegMax || thighHoriz) {
      posture = 'sitting-like';
      confidence = 0.78;
      observableSummary = `Sitting-like posture observed (${best[0]} knee angle ~${Math.round(kneeAngle)}°).`;
      uncertainty =
        occludedJoints.length > 0
          ? `Some joints are occluded (${occludedJoints.join(', ')}); camera angle can affect apparent posture.`
          : '2D keypoint geometry depends on camera perspective and does not confirm activity or comfort.';
    } else if (kneeAngle >= cfg.standingKneeAngleDegMin && torsoAngleDeg >= 60) {
      posture = 'standing-like';
      confidence = 0.82;
      observableSummary = `Standing-like posture observed (${best[0]} knee angle ~${Math.round(kneeAngle)}°).`;
      uncertainty =
        occludedJoints.length > 0
          ? `Some joints are occluded (${occludedJoints.join(', ')}); camera angle can affect apparent posture.`
          : '2D keypoint geometry cannot confirm balance, intent, or physical safety.';
    } else if (torsoAngleDeg < 60) {
      posture = 'leaning-or-bent';
      confidence = 0.7;
      observableSummary = `Leaning or bent torso alignment observed (torso angle ~${Math.round(torsoAngleDeg)}°).`;
      uncertainty = 'Camera elevation and foreshortening can make upright posture appear leaning.';
    }
  } else {
    // Check thigh-only fallback for sitting-like observation
    const hipKneeOnly = sides.find((s) => s[1] && s[2] && Math.abs(s[2].y - s[1].y) < 0.08);
    if (hipKneeOnly) {
      posture = 'sitting-like';
      confidence = 0.62;
      observableSummary = `Sitting-like upper-leg alignment observed (${hipKneeOnly[0]} thigh near horizontal).`;
      uncertainty = 'Ankle landmarks are occluded; lower-leg angle cannot be verified.';
    } else if (torsoAngleDeg < 60) {
      posture = 'leaning-or-bent';
      confidence = 0.65;
      observableSummary = `Leaning or bent torso alignment observed (torso angle ~${Math.round(torsoAngleDeg)}°).`;
      uncertainty = 'Lower-body landmarks are occluded; leg orientation is unknown.';
    }
  }

  return {
    ...base,
    posture,
    confidence,
    observableSummary,
    uncertainty,
  };
}
