import type { FrameMetadata } from '@uvi/contracts';
import type { DetectionConfig, DetectionResult, VisionDetectorAdapter } from './types';

/**
 * Honest fallback detector used whenever no approved, SHA-256-verified pretrained
 * model weights are installed locally. Never fabricates detections.
 */
export class UnavailableModelDetector implements VisionDetectorAdapter {
  public readonly id = 'unavailable-model-detector';
  private readonly reason: string;

  constructor(
    reason = 'No approved, SHA-256-verified local detection model is installed. Candidate manifests remain UNDER_EVALUATION.'
  ) {
    this.reason = reason;
  }

  getStatus() {
    return 'MODEL_UNAVAILABLE' as const;
  }

  async detect(_frame: FrameMetadata, _config?: Partial<DetectionConfig>): Promise<DetectionResult> {
    return {
      status: 'MODEL_UNAVAILABLE',
      modelId: null,
      modelVersion: null,
      modelLoaded: false,
      detections: [],
      inferenceMs: 0,
      droppedProhibitedCount: 0,
      reason: this.reason,
    };
  }
}
