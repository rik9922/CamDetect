import type { GestureConfig, GestureLabel, HandGestureObservation, HandLandmarks } from '@uvi/contracts';
import { analyzeHandGeometry, clampGestureConfig, DEFAULT_GESTURE_CONFIG } from './geometry';

export interface SmoothedGestureResult extends HandGestureObservation {
  triggered: boolean;
}

interface HandTrackState {
  lastCandidate: GestureLabel;
  holdFrames: number;
}

/**
 * Temporal debouncer and cooldown gate for gesture observations (GST-001 / GST-002).
 * Prevents 1–2 frame transient jitter from triggering downstream events.
 */
export class GestureTemporalSmoother {
  private config: GestureConfig;
  private readonly perHand = new Map<string, HandTrackState>();
  private readonly lastTriggerAt = new Map<string, number>();

  constructor(configPatch: Partial<GestureConfig> = {}) {
    this.config = clampGestureConfig(configPatch, DEFAULT_GESTURE_CONFIG);
  }

  getConfig(): GestureConfig {
    return { ...this.config };
  }

  updateConfig(patch: Partial<GestureConfig>): GestureConfig {
    this.config = clampGestureConfig(patch, this.config);
    return this.getConfig();
  }

  update(hand: HandLandmarks, nowMs = performance.now()): SmoothedGestureResult {
    const obs = analyzeHandGeometry(hand, this.config);
    const handKey = hand.handedness;
    const prev = this.perHand.get(handKey);

    let holdFrames = 1;
    if (prev && prev.lastCandidate === obs.gesture) {
      holdFrames = prev.holdFrames + 1;
    }
    this.perHand.set(handKey, { lastCandidate: obs.gesture, holdFrames });

    const stabilized = obs.gesture !== 'unknown' && holdFrames >= this.config.debounceFrames;
    const triggerKey = `${handKey}:${obs.gesture}`;
    const lastAt = this.lastTriggerAt.get(triggerKey);
    const triggered =
      stabilized && (lastAt === undefined || nowMs - lastAt >= this.config.cooldownMs);

    if (triggered) {
      this.lastTriggerAt.set(triggerKey, nowMs);
    }

    return {
      ...obs,
      stabilized,
      holdFrames,
      triggered,
    };
  }

  reset(): void {
    this.perHand.clear();
    this.lastTriggerAt.clear();
  }
}
