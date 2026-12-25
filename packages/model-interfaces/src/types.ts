import type { Detection, FrameMetadata } from '@uvi/contracts';

export type DetectorAvailabilityStatus =
  | 'READY'
  | 'MODEL_UNAVAILABLE'
  | 'MODEL_UNAPPROVED'
  | 'WORKER_OFFLINE'
  | 'ERROR';

export interface DetectionConfig {
  confidenceThreshold: number;
  iouThreshold: number;
  allowedClasses?: string[];
  maxDetections: number;
}

export interface DetectionResult {
  status: DetectorAvailabilityStatus;
  modelId: string | null;
  modelVersion: string | null;
  modelLoaded: boolean;
  detections: Detection[];
  inferenceMs: number;
  droppedProhibitedCount: number;
  reason?: string;
}

export interface VisionDetectorAdapter {
  readonly id: string;
  getStatus(): DetectorAvailabilityStatus;
  detect(frame: FrameMetadata, config?: Partial<DetectionConfig>): Promise<DetectionResult>;
}
