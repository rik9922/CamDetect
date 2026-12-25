import {
  validateFrameMetadata,
  type FrameMetadata,
  type PipelineTelemetrySnapshot,
  type ProcessingProfileConfig,
  type ProcessingProfileId,
} from '@uvi/contracts';
import { BoundedDropOldestQueue } from './bounded-queue';
import { canEnableHighDetail, getProcessingProfile } from './profiles';

export interface PipelineItem<TFrame = FrameMetadata> {
  metadata: FrameMetadata;
  payload?: TFrame;
}

export interface FramePipelineOptions<TFrame = FrameMetadata> {
  sessionId: string;
  sourceId: string;
  profileId?: ProcessingProfileId;
  saturationWindowMs?: number;
  overloadFactor?: number;
  recoveryFactor?: number;
  latencyWindowSize?: number;
  onDrop?: (item: PipelineItem<TFrame>) => void;
  onStateChange?: (snapshot: PipelineTelemetrySnapshot) => void;
}

export interface SubmitPreviewInput<TFrame = FrameMetadata> {
  width: number;
  height: number;
  nowMs?: number;
  capturedAtUtc?: string;
  payload?: TFrame;
}

export interface SubmitPreviewResult<TFrame = FrameMetadata> {
  enqueued: boolean;
  metadata: FrameMetadata | null;
  dropped: PipelineItem<TFrame> | null;
}

function percentile(sorted: number[], p: number): number | null {
  if (sorted.length === 0) return null;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  const val = sorted[idx];
  return val === undefined ? null : Number(val.toFixed(3));
}

function computeFps(timestamps: number[]): number | null {
  if (timestamps.length < 2) return null;
  const spanMs = timestamps[timestamps.length - 1]! - timestamps[0]!;
  if (spanMs <= 0) return null;
  return Number((((timestamps.length - 1) * 1000) / spanMs).toFixed(2));
}

/**
 * Decoupled frame scheduler with bounded drop-oldest backpressure, monotonic frame IDs,
 * rolling p50/p95 latency tracking, overload hysteresis, and profile gating (P05).
 */
export class FramePipeline<TFrame = FrameMetadata> {
  public readonly sessionId: string;
  public readonly sourceId: string;

  private profile: ProcessingProfileConfig;
  private readonly queue: BoundedDropOldestQueue<PipelineItem<TFrame>>;
  private readonly saturationWindowMs: number;
  private readonly overloadFactor: number;
  private readonly recoveryFactor: number;
  private readonly latencyWindowSize: number;
  private readonly onDrop?: (item: PipelineItem<TFrame>) => void;
  private readonly onStateChange?: (snapshot: PipelineTelemetrySnapshot) => void;

  private frameSeq = 0;
  private lastSampledAtMs: number | null = null;
  private previewTimestamps: number[] = [];
  private analysisTimestamps: number[] = [];
  private latencySamples: number[] = [];
  private processedFrames = 0;
  private saturatedSinceMs: number | null = null;
  private overloaded = false;
  private overloadReason: string | null = null;

  constructor(opts: FramePipelineOptions<TFrame>) {
    this.sessionId = opts.sessionId;
    this.sourceId = opts.sourceId;
    this.profile = getProcessingProfile(opts.profileId ?? 'balanced');
    this.queue = new BoundedDropOldestQueue<PipelineItem<TFrame>>(this.profile.maxQueueDepth);
    this.saturationWindowMs = opts.saturationWindowMs ?? 2000;
    this.overloadFactor = opts.overloadFactor ?? 1.5;
    this.recoveryFactor = opts.recoveryFactor ?? 1.15;
    this.latencyWindowSize = Math.max(5, opts.latencyWindowSize ?? 120);
    this.onDrop = opts.onDrop;
    this.onStateChange = opts.onStateChange;
  }

  getProfile(): ProcessingProfileConfig {
    return this.profile;
  }

  getQueueDepth(): number {
    return this.queue.size;
  }

  private getTargetIntervalMs(): number {
    return 1000 / this.profile.targetAnalysisFps;
  }

  private recordTimestamp(arr: number[], nowMs: number): void {
    arr.push(nowMs);
    while (arr.length > 60) {
      arr.shift();
    }
  }

  private getLatencyPercentiles(): { p50: number | null; p95: number | null } {
    if (this.latencySamples.length === 0) return { p50: null, p95: null };
    const sorted = [...this.latencySamples].sort((a, b) => a - b);
    return {
      p50: percentile(sorted, 50),
      p95: percentile(sorted, 95),
    };
  }

  submitPreviewFrame(input: SubmitPreviewInput<TFrame>): SubmitPreviewResult<TFrame> {
    const nowMs = input.nowMs ?? performance.now();
    this.recordTimestamp(this.previewTimestamps, nowMs);

    const intervalMs = this.getTargetIntervalMs();
    if (this.lastSampledAtMs !== null && nowMs - this.lastSampledAtMs < intervalMs - 1e-6) {
      // Decoupled preview frame skipped intentionally — NOT counted as dropped.
      this.evaluateOverload(nowMs);
      return { enqueued: false, metadata: null, dropped: null };
    }

    this.lastSampledAtMs = nowMs;
    this.frameSeq += 1;

    const metadata: FrameMetadata = {
      sessionId: this.sessionId,
      sourceId: this.sourceId,
      frameId: this.frameSeq,
      width: input.width,
      height: input.height,
      capturedAtUtc: input.capturedAtUtc ?? new Date().toISOString(),
      monotonicMs: Number(Math.max(0, nowMs).toFixed(3)),
    };

    const valid = validateFrameMetadata(metadata);
    if (!valid.ok) {
      throw new Error(`Invalid FrameMetadata: ${valid.errors.join('; ')}`);
    }

    const item: PipelineItem<TFrame> = {
      metadata,
      ...(input.payload !== undefined ? { payload: input.payload } : {}),
    };
    const dropped = this.queue.enqueue(item, this.onDrop);
    this.evaluateOverload(nowMs);
    return { enqueued: true, metadata, dropped };
  }

  async consumeNext(
    processor: (item: PipelineItem<TFrame>) => Promise<void> | void,
    options: { nowMs?: number; elapsedMsOverride?: number } = {}
  ): Promise<boolean> {
    const item = this.queue.dequeue();
    if (!item) return false;

    const t0 = performance.now();
    await processor(item);
    const elapsedMs = options.elapsedMsOverride ?? Math.max(0, performance.now() - t0);
    const doneMs = options.nowMs ?? performance.now();

    this.processedFrames += 1;
    this.recordTimestamp(this.analysisTimestamps, doneMs);
    this.latencySamples.push(elapsedMs);
    while (this.latencySamples.length > this.latencyWindowSize) {
      this.latencySamples.shift();
    }

    this.evaluateOverload(doneMs);
    return true;
  }

  evaluateOverload(nowMs = performance.now()): boolean {
    const prevOverloaded = this.overloaded;
    const targetInterval = this.getTargetIntervalMs();
    const { p95 } = this.getLatencyPercentiles();

    if (this.queue.isFull) {
      if (this.saturatedSinceMs === null) {
        this.saturatedSinceMs = nowMs;
      }
    } else {
      this.saturatedSinceMs = null;
    }

    const saturatedTooLong =
      this.saturatedSinceMs !== null && nowMs - this.saturatedSinceMs >= this.saturationWindowMs;
    const latencyTooHigh =
      this.latencySamples.length >= 5 && p95 !== null && p95 > this.overloadFactor * targetInterval;

    if (saturatedTooLong) {
      this.overloaded = true;
      this.overloadReason = `Queue stayed full (${this.queue.size}/${this.queue.capacity}) for >= ${this.saturationWindowMs} ms.`;
    } else if (latencyTooHigh) {
      this.overloaded = true;
      this.overloadReason = `p95 latency (${p95?.toFixed(2)} ms) exceeded ${this.overloadFactor}× target interval (${targetInterval.toFixed(1)} ms).`;
    } else if (
      this.overloaded &&
      !this.queue.isFull &&
      (p95 === null || p95 <= this.recoveryFactor * targetInterval)
    ) {
      this.overloaded = false;
      this.overloadReason = null;
    }

    if (prevOverloaded !== this.overloaded) {
      this.onStateChange?.(this.getMetrics(nowMs));
    }
    return this.overloaded;
  }

  setProfile(profileId: ProcessingProfileId, opts: { force?: boolean } = {}): ProcessingProfileConfig {
    const next = getProcessingProfile(profileId);
    if (next.highDetailGated && !opts.force) {
      const { p95 } = this.getLatencyPercentiles();
      const gate = canEnableHighDetail(p95);
      if (!gate.allowed) {
        throw new Error(gate.reason);
      }
    }
    this.profile = next;
    this.queue.setCapacity(next.maxQueueDepth, this.onDrop);
    this.saturatedSinceMs = null;
    this.evaluateOverload();
    this.onStateChange?.(this.getMetrics());
    return next;
  }

  getMetrics(_nowMs?: number): PipelineTelemetrySnapshot {
    const { p50, p95 } = this.getLatencyPercentiles();
    return {
      profileId: this.profile.id,
      queueDepth: this.queue.size,
      maxQueueDepth: this.queue.capacity,
      enqueuedFrames: this.queue.enqueuedCount,
      processedFrames: this.processedFrames,
      droppedFrames: this.queue.droppedCount,
      overloaded: this.overloaded,
      overloadReason: this.overloadReason,
      previewFps: computeFps(this.previewTimestamps),
      analysisFps: computeFps(this.analysisTimestamps),
      p50LatencyMs: p50,
      p95LatencyMs: p95,
      recommendedProfileId: this.overloaded ? 'low-resource' : null,
      updatedAtUtc: new Date().toISOString(),
    };
  }

  stop(): number {
    const drained = this.queue.clear(this.onDrop);
    this.saturatedSinceMs = null;
    this.overloaded = false;
    this.overloadReason = null;
    this.previewTimestamps = [];
    this.analysisTimestamps = [];
    this.lastSampledAtMs = null;
    return drained;
  }
}
