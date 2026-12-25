import type {
  BoundingBoxNorm,
  NormalizedPoint,
  TrajectoryPoint,
  ZonePolygon,
  ZoneTransition,
} from '@uvi/contracts';
import { isPointInPolygon } from './geometry';

export interface ZoneTrackInput {
  trackId: string;
  tempLabel: string;
  box?: BoundingBoxNorm;
  trajectory?: TrajectoryPoint[];
}

export interface ZoneEvaluationResult {
  transitions: ZoneTransition[];
  occupancyByZone: Record<string, string[]>;
}

interface Occupant {
  enteredAtMs: number;
  tempLabel: string;
}

function trackPoint(track: ZoneTrackInput): NormalizedPoint | null {
  if (track.trajectory && track.trajectory.length > 0) {
    const last = track.trajectory[track.trajectory.length - 1]!;
    return { x: last.x, y: last.y };
  }
  if (track.box) {
    return { x: track.box.x + track.box.w / 2, y: track.box.y + track.box.h / 2 };
  }
  return null;
}

/**
 * Tracks anonymous track entries, dwelling durations, and exits across configured polygon zones (MOT-001).
 */
export class ZoneActivityMonitor {
  private zones: ZonePolygon[];
  private readonly occupants = new Map<string, Map<string, Occupant>>();

  constructor(zones: ZonePolygon[] = []) {
    this.zones = [...zones];
  }

  setZones(zones: ZonePolygon[]): void {
    this.zones = [...zones];
    const activeIds = new Set(zones.map((z) => z.id));
    for (const id of this.occupants.keys()) {
      if (!activeIds.has(id)) this.occupants.delete(id);
    }
  }

  evaluate(
    tracks: ZoneTrackInput[],
    frameId: number,
    nowMs: number,
    observedAtUtc = new Date().toISOString()
  ): ZoneEvaluationResult {
    const transitions: ZoneTransition[] = [];
    const occupancyByZone: Record<string, string[]> = {};

    for (const zone of this.zones) {
      let zoneOcc = this.occupants.get(zone.id);
      if (!zoneOcc) {
        zoneOcc = new Map();
        this.occupants.set(zone.id, zoneOcc);
      }

      const seenInside = new Set<string>();
      for (const trk of tracks) {
        const pt = trackPoint(trk);
        if (!pt) continue;
        if (!isPointInPolygon(pt, zone.polygon)) continue;

        seenInside.add(trk.trackId);
        const existing = zoneOcc.get(trk.trackId);
        if (!existing) {
          zoneOcc.set(trk.trackId, { enteredAtMs: nowMs, tempLabel: trk.tempLabel });
          transitions.push({
            zoneId: zone.id,
            zoneName: zone.name,
            trackId: trk.trackId,
            tempLabel: trk.tempLabel,
            transition: 'entered',
            dwellMs: 0,
            frameId,
            observedAtUtc,
          });
        } else {
          transitions.push({
            zoneId: zone.id,
            zoneName: zone.name,
            trackId: trk.trackId,
            tempLabel: trk.tempLabel,
            transition: 'dwelling',
            dwellMs: Math.max(0, Math.round(nowMs - existing.enteredAtMs)),
            frameId,
            observedAtUtc,
          });
        }
      }

      // Emit exited for tracks that moved outside or disappeared
      for (const [trackId, occ] of Array.from(zoneOcc.entries())) {
        if (seenInside.has(trackId)) continue;
        transitions.push({
          zoneId: zone.id,
          zoneName: zone.name,
          trackId,
          tempLabel: occ.tempLabel,
          transition: 'exited',
          dwellMs: Math.max(0, Math.round(nowMs - occ.enteredAtMs)),
          frameId,
          observedAtUtc,
        });
        zoneOcc.delete(trackId);
      }

      occupancyByZone[zone.id] = Array.from(zoneOcc.values()).map((o) => o.tempLabel);
    }

    return { transitions, occupancyByZone };
  }

  reset(): void {
    this.occupants.clear();
  }
}
