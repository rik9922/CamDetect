import { describe, expect, test } from 'bun:test';
import type { PoseKeypoint, PoseKeypoints } from '@uvi/contracts';
import {
  analyzePosePosture,
  NON_MEDICAL_POSTURE_DISCLAIMER,
  POSE_SKELETON_EDGES,
  PostureTemporalSmoother,
} from './index';

function kp(name: string, x: number, y: number, visibility = 0.95): PoseKeypoint {
  return { name, x, y, visibility };
}

function makeStanding(): PoseKeypoints {
  return {
    keypoints: [
      kp('nose', 0.5, 0.14),
      kp('left_shoulder', 0.44, 0.25),
      kp('right_shoulder', 0.56, 0.25),
      kp('left_hip', 0.45, 0.5),
      kp('right_hip', 0.55, 0.5),
      kp('left_knee', 0.45, 0.72),
      kp('right_knee', 0.55, 0.72),
      kp('left_ankle', 0.45, 0.92),
      kp('right_ankle', 0.55, 0.92),
    ],
  };
}

function makeSitting(): PoseKeypoints {
  return {
    keypoints: [
      kp('left_shoulder', 0.42, 0.28),
      kp('right_shoulder', 0.46, 0.28),
      kp('left_hip', 0.44, 0.55),
      kp('right_hip', 0.46, 0.55),
      kp('left_knee', 0.64, 0.56),
      kp('right_knee', 0.66, 0.56),
      kp('left_ankle', 0.64, 0.8),
      kp('right_ankle', 0.66, 0.8),
    ],
  };
}

function makeLeaning(): PoseKeypoints {
  return {
    keypoints: [
      kp('left_shoulder', 0.62, 0.34),
      kp('right_shoulder', 0.66, 0.34),
      kp('left_hip', 0.45, 0.55),
      kp('right_hip', 0.47, 0.55),
      kp('left_knee', 0.45, 0.75),
      kp('right_knee', 0.47, 0.75),
      kp('left_ankle', 0.45, 0.93),
      kp('right_ankle', 0.47, 0.93),
    ],
  };
}

function makeLying(): PoseKeypoints {
  return {
    keypoints: [
      kp('left_shoulder', 0.25, 0.78),
      kp('right_shoulder', 0.28, 0.80),
      kp('left_hip', 0.56, 0.80),
      kp('right_hip', 0.58, 0.82),
      kp('left_knee', 0.72, 0.82),
      kp('left_ankle', 0.88, 0.82),
    ],
  };
}

describe('@uvi/pose-posture (P09 observable posture & occlusion uncertainty)', () => {
  test('classifies standing-like, sitting-like, leaning-or-bent, and lying-or-floor-level with non-medical disclaimers', () => {
    expect(POSE_SKELETON_EDGES.length).toBeGreaterThanOrEqual(10);

    const standing = analyzePosePosture(makeStanding());
    expect(standing.posture).toBe('standing-like');
    expect(standing.nonMedicalDisclaimer).toBe(NON_MEDICAL_POSTURE_DISCLAIMER);
    expect(standing.occludedJoints).toEqual([]);

    const sitting = analyzePosePosture(makeSitting());
    expect(sitting.posture).toBe('sitting-like');
    expect(sitting.observableSummary).toContain('Sitting-like');

    const leaning = analyzePosePosture(makeLeaning());
    expect(leaning.posture).toBe('leaning-or-bent');

    const lying = analyzePosePosture(makeLying());
    expect(lying.posture).toBe('lying-or-floor-level');
    expect(lying.uncertainty).toContain('cannot confirm a fall');
  });

  test('surfaces occlusion uncertainty when torso or lower-body joints are low visibility', () => {
    const lowerOccluded: PoseKeypoints = {
      keypoints: [
        kp('left_shoulder', 0.45, 0.25, 0.9),
        kp('right_shoulder', 0.55, 0.25, 0.9),
        kp('left_hip', 0.46, 0.52, 0.9),
        kp('right_hip', 0.54, 0.52, 0.9),
        kp('left_knee', 0.46, 0.72, 0.2),
        kp('left_ankle', 0.46, 0.9, 0.1),
      ],
    };
    const obs = analyzePosePosture(lowerOccluded);
    expect(obs.posture).toBe('unknown');
    expect(obs.occludedJoints).toEqual(['left_knee', 'left_ankle']);
    expect(obs.uncertainty.toLowerCase()).toContain('occlu');

    const torsoOccluded: PoseKeypoints = {
      keypoints: [
        kp('left_shoulder', 0.45, 0.25, 0.1),
        kp('left_hip', 0.46, 0.52, 0.9),
      ],
    };
    const obs2 = analyzePosePosture(torsoOccluded);
    expect(obs2.posture).toBe('unknown');
    expect(obs2.occludedJoints).toEqual(['left_shoulder']);
    expect(obs2.uncertainty).toContain('shoulder');
  });

  test('PostureTemporalSmoother debounces flicker and resets cleanly', () => {
    const sm = new PostureTemporalSmoother({ debounceFrames: 3 });
    expect(sm.update(makeStanding()).stabilized).toBe(false);
    expect(sm.update(makeStanding()).holdFrames).toBe(2);
    expect(sm.update(makeSitting()).holdFrames).toBe(1);
    expect(sm.update(makeSitting()).stabilized).toBe(false);
    const s3 = sm.update(makeSitting());
    expect(s3.stabilized).toBe(true);
    expect(s3.posture).toBe('sitting-like');
    sm.reset();
    expect(sm.update(makeStanding()).holdFrames).toBe(1);
  });
});
