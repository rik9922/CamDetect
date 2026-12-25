import type { PoseKeypoints, PosePostureConfig, PosePostureObservation } from '@uvi/contracts';
import { analyzePosePosture, clampPostureConfig, DEFAULT_POSTURE_CONFIG } from './posture';

/**
 * Temporal debouncer preventing single-frame keypoint flicker from toggling posture states (POS-001).
 */
export class PostureTemporalSmoother {
  private config: PosePostureConfig;
  private lastPosture: PosePostureObservation['posture'] | null = null;
  private holdFrames = 0;

  constructor(configPatch: Partial<PosePostureConfig> = {}) {
    this.config = clampPostureConfig(configPatch, DEFAULT_POSTURE_CONFIG);
  }

  getConfig(): PosePostureConfig {
    return { ...this.config };
  }

  updateConfig(patch: Partial<PosePostureConfig>): PosePostureConfig {
    this.config = clampPostureConfig(patch, this.config);
    return this.getConfig();
  }

  update(pose: PoseKeypoints): PosePostureObservation {
    const obs = analyzePosePosture(pose, this.config);
    if (this.lastPosture === obs.posture) {
      this.holdFrames += 1;
    } else {
      this.lastPosture = obs.posture;
      this.holdFrames = 1;
    }
    return {
      ...obs,
      holdFrames: this.holdFrames,
      stabilized: obs.posture !== 'unknown' && this.holdFrames >= this.config.debounceFrames,
    };
  }

  reset(): void {
    this.lastPosture = null;
    this.holdFrames = 0;
  }
}
