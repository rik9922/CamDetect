import type {
  BoundingBoxNorm,
  HandLandmarks,
  HandObjectProximity,
  NormalizedPoint,
  ObjectZoneOccupancy,
  ZonePolygon,
} from '@uvi/contracts';
import { isPointInPolygon } from '@uvi/motion-zones';

export const PROXIMITY_UNCERTAINTY_NOTE =
  '2D image-space proximity only; cannot confirm physical contact, grasping, or user intent.';

const KEY_HAND_INDICES = [4, 8, 12, 9] as const; // thumb tip, index tip, middle tip, palm center

export interface ObjectTrackInput {
  trackId: string;
  tempLabel: string;
  entityClass: string;
  box: BoundingBoxNorm;
}

export interface InteractionEvaluateInput {
  objectTracks: ObjectTrackInput[];
  hands?: HandLandmarks[];
  frameId: number;
  nowMs: number;
}

export interface InteractionEvaluateResult {
  objectZoneOccupancy: ObjectZoneOccupancy[];
  proximities: HandObjectProximity[];
}

export function pointToBoxDistanceNorm(point: NormalizedPoint, box: BoundingBoxNorm): number {
  const minX = box.x;
  const maxX = box.x + box.w;
  const minY = box.y;
  const maxY = box.y + box.h;
  const dx = Math.max(minX - point.x, 0, point.x - maxX);
  const dy = Math.max(minY - point.y, 0, point.y - maxY);
  return Math.hypot(dx, dy);
}

interface Occupant {
  enteredAtMs: number;
  tempLabel: string;
  entityClass: string;
}

/**
 * Spatial/temporal object-zone occupancy and hand-to-object proximity monitor (OBJ-001).
 * Strictly reports observable 2D proximity with explicit uncertainty — never infers intent.
 */
export class ObjectInteractionMonitor {
  private zones: ZonePolygon[];
  private readonly proximityThresholdNorm: number;
  private readonly minHoldMs: number;

  private readonly zoneOccupants = new Map<string, Map<string, Occupant>>();
  private readonly nearSince = new Map<string, number>();

  constructor(opts: { zones?: ZonePolygon[]; proximityThresholdNorm?: number; minHoldMs?: number } = {}) {
    this.zones = [...(opts.zones ?? [])];
    this.proximityThresholdNorm = opts.proximityThresholdNorm ?? 0.08;
    this.minHoldMs = opts.minHoldMs ?? 300;
  }

  setZones(zones: ZonePolygon[]): void {
    this.zones = [...zones];
    const activeIds = new Set(zones.map((z) => z.id));
    for (const id of this.zoneOccupants.keys()) {
      if (!activeIds.has(id)) this.zoneOccupants.delete(id);
    }
  }

  evaluate(input: InteractionEvaluateInput): InteractionEvaluateResult {
    const objects = input.objectTracks.filter((t) => t.entityClass.trim().toLowerCase() !== 'person');
    const objectZoneOccupancy: ObjectZoneOccupancy[] = [];

    for (const zone of this.zones) {
      let occ = this.zoneOccupants.get(zone.id);
      if (!occ) {
        occ = new Map();
        this.zoneOccupants.set(zone.id, occ);
      }

      const seen = new Set<string>();
      for (const obj of objects) {
        const center: NormalizedPoint = {
          x: obj.box.x + obj.box.w / 2,
          y: obj.box.y + obj.box.h / 2,
        };
        if (!isPointInPolygon(center, zone.polygon)) continue;

        seen.add(obj.trackId);
        const existing = occ.get(obj.trackId);
        if (!existing) {
          occ.set(obj.trackId, { enteredAtMs: input.nowMs, tempLabel: obj.tempLabel, entityClass: obj.entityClass });
          objectZoneOccupancy.push({
            zoneId: zone.id,
            zoneName: zone.name,
            objectTrackId: obj.trackId,
            tempLabel: obj.tempLabel,
            entityClass: obj.entityClass,
            status: 'entered',
            dwellMs: 0,
            frameId: input.frameId,
          });
        } else {
          objectZoneOccupancy.push({
            zoneId: zone.id,
            zoneName: zone.name,
            objectTrackId: obj.trackId,
            tempLabel: obj.tempLabel,
            entityClass: obj.entityClass,
            status: 'dwelling',
            dwellMs: Math.max(0, Math.round(input.nowMs - existing.enteredAtMs)),
            frameId: input.frameId,
          });
        }
      }

      for (const [trackId, prev] of Array.from(occ.entries())) {
        if (seen.has(trackId)) continue;
        objectZoneOccupancy.push({
          zoneId: zone.id,
          zoneName: zone.name,
          objectTrackId: trackId,
          tempLabel: prev.tempLabel,
          entityClass: prev.entityClass,
          status: 'exited',
          dwellMs: Math.max(0, Math.round(input.nowMs - prev.enteredAtMs)),
          frameId: input.frameId,
        });
        occ.delete(trackId);
      }
    }

    const proximities: HandObjectProximity[] = [];
    const activeNearKeys = new Set<string>();
    const hands = input.hands ?? [];

    for (const hand of hands) {
      if (!hand || !Array.isArray(hand.landmarks) || hand.landmarks.length !== 21) continue;
      for (const obj of objects) {
        let minDist = Infinity;
        for (const idx of KEY_HAND_INDICES) {
          const lm = hand.landmarks[idx];
          if (!lm) continue;
          const d = pointToBoxDistanceNorm({ x: lm.x, y: lm.y }, obj.box);
          if (d < minDist) minDist = d;
        }
        if (!Number.isFinite(minDist)) continue;

        const key = `${hand.handedness}:${obj.trackId}`;
        const within = minDist <= this.proximityThresholdNorm;
        let holdMs = 0;
        if (within) {
          activeNearKeys.add(key);
          const startedAt = this.nearSince.get(key);
          if (startedAt === undefined) {
            this.nearSince.set(key, input.nowMs);
            holdMs = 0;
          } else {
            holdMs = Math.max(0, Math.round(input.nowMs - startedAt));
          }
        } else {
          this.nearSince.delete(key);
        }

        const near = within && holdMs >= this.minHoldMs;
        const summary = near
          ? `${hand.handedness} hand observed near ${obj.tempLabel} (${obj.entityClass}) (distance ${minDist.toFixed(3)}, held ${holdMs} ms).`
          : `${hand.handedness} hand not sustained near ${obj.tempLabel} (${obj.entityClass}).`;

        proximities.push({
          handedness: hand.handedness,
          objectTrackId: obj.trackId,
          tempLabel: obj.tempLabel,
          entityClass: obj.entityClass,
          distanceNorm: Number(minDist.toFixed(4)),
          near,
          holdMs,
          observableSummary: summary,
          uncertainty: PROXIMITY_UNCERTAINTY_NOTE,
        });
      }
    }

    // Clear stale hold keys for disappeared hands/objects
    for (const key of Array.from(this.nearSince.keys())) {
      if (!activeNearKeys.has(key)) this.nearSince.delete(key);
    }

    return { objectZoneOccupancy, proximities };
  }

  reset(): void {
    this.zoneOccupants.clear();
    this.nearSince.clear();
  }
}
