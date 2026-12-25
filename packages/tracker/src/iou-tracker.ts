import {
  validateTemporaryTrack,
  type ActiveTrackSnapshot,
  type BoundingBoxNorm,
  type Detection,
  type FrameMetadata,
  type TrajectoryPoint,
} from '@uvi/contracts';
import { computeIoU, filterObservableDetections } from '@uvi/model-interfaces';

export interface AnonymousTrackerOptions {
  sessionId: string;
  sourceId: string;
  iouThreshold?: number;
  maxMissedFrames?: number;
  maxTrajectoryPoints?: number;
  maxActiveTracks?: number;
}

export interface TrackerUpdateResult {
  activeTracks: ActiveTrackSnapshot[];
  expiredTracks: ActiveTrackSnapshot[];
  droppedProhibitedCount: number;
}

interface InternalTrack {
  trackId: string;
  sessionId: string;
  tempLabel: string;
  entityClass: string;
  firstFrameId: number;
  lastFrameId: number;
  box: BoundingBoxNorm;
  confidence: number;
  velocityDx: number;
  velocityDy: number;
  missedFrames: number;
  trajectory: TrajectoryPoint[];
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function predictBox(track: InternalTrack): BoundingBoxNorm {
  const steps = Math.max(1, track.missedFrames + 1);
  const px = clamp01(track.box.x + track.velocityDx * steps);
  const py = clamp01(track.box.y + track.velocityDy * steps);
  const pw = Math.min(track.box.w, Math.max(0.001, 1 - px));
  const ph = Math.min(track.box.h, Math.max(0.001, 1 - py));
  return { x: px, y: py, w: pw, h: ph };
}

function boxCentroid(box: BoundingBoxNorm): { x: number; y: number } {
  return {
    x: Number(clamp01(box.x + box.w / 2).toFixed(4)),
    y: Number(clamp01(box.y + box.h / 2).toFixed(4)),
  };
}

function formatTempLabel(entityClass: string, seq: number): string {
  const prefix = entityClass === 'person' ? 'Person' : 'Object';
  return `${prefix} ${String(seq).padStart(2, '0')}`;
}

function toSnapshot(t: InternalTrack): ActiveTrackSnapshot {
  return {
    trackId: t.trackId,
    sessionId: t.sessionId,
    tempLabel: t.tempLabel,
    entityClass: t.entityClass,
    firstFrameId: t.firstFrameId,
    lastFrameId: t.lastFrameId,
    expiresOnSessionEnd: true,
    box: { ...t.box },
    confidence: t.confidence,
    velocityNormPerFrame: {
      dx: Number(t.velocityDx.toFixed(5)),
      dy: Number(t.velocityDy.toFixed(5)),
    },
    missedFrames: t.missedFrames,
    trajectory: t.trajectory.map((pt) => ({ ...pt })),
  };
}

/**
 * Anonymous, single-session IoU + constant-velocity tracker (TRK-001 / TRK-002).
 * Zero biometric features, zero identity persistence, and zero cross-session/camera linking.
 */
export class AnonymousSessionTracker {
  public readonly sessionId: string;
  public readonly sourceId: string;

  private readonly iouThreshold: number;
  private readonly maxMissedFrames: number;
  private readonly maxTrajectoryPoints: number;
  private readonly maxActiveTracks: number;

  private readonly tracks = new Map<string, InternalTrack>();
  private personSeq = 0;
  private objectSeq = 0;
  private closed = false;

  constructor(opts: AnonymousTrackerOptions) {
    if (!opts.sessionId.trim()) throw new Error('sessionId is required for AnonymousSessionTracker.');
    if (!opts.sourceId.trim()) throw new Error('sourceId is required for AnonymousSessionTracker.');
    this.sessionId = opts.sessionId;
    this.sourceId = opts.sourceId;
    this.iouThreshold = opts.iouThreshold ?? 0.3;
    this.maxMissedFrames = opts.maxMissedFrames ?? 10;
    this.maxTrajectoryPoints = Math.max(1, opts.maxTrajectoryPoints ?? 60);
    this.maxActiveTracks = Math.max(1, opts.maxActiveTracks ?? 50);
  }

  isClosed(): boolean {
    return this.closed;
  }

  private pushPoint(track: InternalTrack, point: TrajectoryPoint): void {
    track.trajectory.push(point);
    while (track.trajectory.length > this.maxTrajectoryPoints) {
      track.trajectory.shift();
    }
  }

  update(frame: FrameMetadata, rawDetections: Detection[]): TrackerUpdateResult {
    if (this.closed) {
      throw new Error(`Tracker for session "${this.sessionId}" has already ended.`);
    }
    if (frame.sessionId !== this.sessionId) {
      throw new Error(
        `Cross-session tracking rejected (expected "${this.sessionId}", got "${frame.sessionId}") (TRK-001).`
      );
    }

    const filtered = filterObservableDetections(rawDetections, { confidenceThreshold: 0 });
    const detections = filtered.detections;

    const trackList = Array.from(this.tracks.values());
    const predicted = new Map<string, BoundingBoxNorm>();
    for (const trk of trackList) {
      predicted.set(trk.trackId, predictBox(trk));
    }

    // Build all valid same-class candidate pairs sorted descending by IoU
    const candidates: Array<{ trackId: string; detIdx: number; iou: number }> = [];
    for (const trk of trackList) {
      const predBox = predicted.get(trk.trackId)!;
      for (let i = 0; i < detections.length; i++) {
        const det = detections[i]!;
        if (det.classLabel !== trk.entityClass) continue;
        const iou = computeIoU(predBox, det.box);
        if (iou >= this.iouThreshold) {
          candidates.push({ trackId: trk.trackId, detIdx: i, iou });
        }
      }
    }
    candidates.sort((a, b) => b.iou - a.iou);

    const matchedTracks = new Set<string>();
    const matchedDets = new Set<number>();

    for (const c of candidates) {
      if (matchedTracks.has(c.trackId) || matchedDets.has(c.detIdx)) continue;
      const trk = this.tracks.get(c.trackId);
      const det = detections[c.detIdx];
      if (!trk || !det) continue;

      const frameDelta = Math.max(1, frame.frameId - trk.lastFrameId);
      const obsDx = (det.box.x - trk.box.x) / frameDelta;
      const obsDy = (det.box.y - trk.box.y) / frameDelta;
      // Exponential smoothing keeps velocity stable against box jitter
      trk.velocityDx = 0.6 * trk.velocityDx + 0.4 * obsDx;
      trk.velocityDy = 0.6 * trk.velocityDy + 0.4 * obsDy;
      trk.box = { ...det.box };
      trk.confidence = det.confidence;
      trk.lastFrameId = frame.frameId;
      trk.missedFrames = 0;

      const center = boxCentroid(det.box);
      this.pushPoint(trk, {
        frameId: frame.frameId,
        x: center.x,
        y: center.y,
        monotonicMs: frame.monotonicMs,
      });

      matchedTracks.add(c.trackId);
      matchedDets.add(c.detIdx);
    }

    // Age unmatched active tracks and expire stale ones
    const expiredTracks: ActiveTrackSnapshot[] = [];
    for (const trk of trackList) {
      if (matchedTracks.has(trk.trackId)) continue;
      trk.missedFrames += 1;
      if (trk.missedFrames > this.maxMissedFrames) {
        expiredTracks.push(toSnapshot(trk));
        this.tracks.delete(trk.trackId);
      }
    }

    // Spawn new anonymous tracks for unmatched detections
    for (let i = 0; i < detections.length; i++) {
      if (matchedDets.has(i)) continue;
      if (this.tracks.size >= this.maxActiveTracks) break;
      const det = detections[i]!;
      const seq = det.classLabel === 'person' ? ++this.personSeq : ++this.objectSeq;
      const tempLabel = formatTempLabel(det.classLabel, seq);
      const trackId = `trk_${this.sessionId}_${det.classLabel === 'person' ? 'p' : 'o'}${seq}`;

      const center = boxCentroid(det.box);
      const created: InternalTrack = {
        trackId,
        sessionId: this.sessionId,
        tempLabel,
        entityClass: det.classLabel,
        firstFrameId: frame.frameId,
        lastFrameId: frame.frameId,
        box: { ...det.box },
        confidence: det.confidence,
        velocityDx: 0,
        velocityDy: 0,
        missedFrames: 0,
        trajectory: [
          {
            frameId: frame.frameId,
            x: center.x,
            y: center.y,
            monotonicMs: frame.monotonicMs,
          },
        ],
      };

      const snap = toSnapshot(created);
      const valid = validateTemporaryTrack(snap);
      if (!valid.ok) {
        throw new Error(`Track contract violation: ${valid.errors.join('; ')}`);
      }
      this.tracks.set(trackId, created);
    }

    return {
      activeTracks: this.getActiveTracks(),
      expiredTracks,
      droppedProhibitedCount: filtered.droppedProhibitedCount,
    };
  }

  getActiveTracks(): ActiveTrackSnapshot[] {
    return Array.from(this.tracks.values()).map(toSnapshot);
  }

  endSession(): ActiveTrackSnapshot[] {
    const expired = this.getActiveTracks();
    this.tracks.clear();
    this.closed = true;
    return expired;
  }
}
