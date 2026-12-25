import type {
  MotionDirection,
  MotionObservation,
  NormalizedPoint,
  SpatialCalibration,
  TrajectoryPoint,
} from '@uvi/contracts';

const UNCALIBRATED_NOTE =
  'Uncalibrated view: normalized image-space motion only; physical speed/distance unavailable without calibration.';

function isPointOnSegment(p: NormalizedPoint, a: NormalizedPoint, b: NormalizedPoint, eps = 1e-9): boolean {
  const cross = (p.y - a.y) * (b.x - a.x) - (p.x - a.x) * (b.y - a.y);
  if (Math.abs(cross) > eps) return false;
  const dot = (p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y);
  if (dot < -eps) return false;
  const lenSq = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
  return dot <= lenSq + eps;
}

/** Ray-casting point-in-polygon with inclusive boundary check (MOT-001). */
export function isPointInPolygon(point: NormalizedPoint, polygon: NormalizedPoint[]): boolean {
  if (polygon.length < 3) return false;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[j]!;
    const b = polygon[i]!;
    if (isPointOnSegment(point, a, b)) return true;
    const intersects =
      a.y > point.y !== b.y > point.y &&
      point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y + 1e-12) + a.x;
    if (intersects) inside = !inside;
  }
  return inside;
}

function classifyDirection(dx: number, dy: number, disp: number, threshold: number): MotionDirection {
  if (disp < threshold) return 'stationary';
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI; // +x right, +y down
  if (angleDeg >= -22.5 && angleDeg < 22.5) return 'right';
  if (angleDeg >= 22.5 && angleDeg < 67.5) return 'down-right';
  if (angleDeg >= 67.5 && angleDeg < 112.5) return 'down';
  if (angleDeg >= 112.5 && angleDeg < 157.5) return 'down-left';
  if (angleDeg >= -67.5 && angleDeg < -22.5) return 'up-right';
  if (angleDeg >= -112.5 && angleDeg < -67.5) return 'up';
  if (angleDeg >= -157.5 && angleDeg < -112.5) return 'up-left';
  return 'left';
}

function isValidCalibration(cal?: SpatialCalibration | null): cal is SpatialCalibration {
  return (
    cal !== null &&
    cal !== undefined &&
    typeof cal.frameWidthMeters === 'number' &&
    typeof cal.frameHeightMeters === 'number' &&
    Number.isFinite(cal.frameWidthMeters) &&
    Number.isFinite(cal.frameHeightMeters) &&
    cal.frameWidthMeters > 0 &&
    cal.frameHeightMeters > 0
  );
}

/**
 * Computes normalized motion metrics for a session-scoped track.
 * Physical distance/speed are strictly null unless explicit positive SpatialCalibration is supplied.
 */
export function analyzeTrackMotion(
  track: { trackId: string; tempLabel: string; trajectory: TrajectoryPoint[] },
  opts: { moveThresholdNorm?: number; calibration?: SpatialCalibration | null } = {}
): MotionObservation {
  const moveThresholdNorm = opts.moveThresholdNorm ?? 0.02;
  const calibrated = isValidCalibration(opts.calibration);
  const pts = track.trajectory.slice(-5);

  if (pts.length < 2) {
    return {
      trackId: track.trackId,
      tempLabel: track.tempLabel,
      displacementNorm: 0,
      normalizedSpeedPerSec: 0,
      direction: 'stationary',
      isMoving: false,
      calibrated,
      physicalDistanceMeters: calibrated ? 0 : null,
      physicalSpeedMetersPerSec: calibrated ? 0 : null,
      calibrationNote: calibrated
        ? `Calibrated view (${opts.calibration!.frameWidthMeters}m × ${opts.calibration!.frameHeightMeters}m).`
        : UNCALIBRATED_NOTE,
    };
  }

  const first = pts[0]!;
  const last = pts[pts.length - 1]!;
  const dx = last.x - first.x;
  const dy = last.y - first.y;
  const displacementNorm = Math.hypot(dx, dy);
  const dtSec = Math.max(0, (last.monotonicMs - first.monotonicMs) / 1000);
  const normalizedSpeedPerSec = dtSec > 0 ? displacementNorm / dtSec : 0;
  const direction = classifyDirection(dx, dy, displacementNorm, moveThresholdNorm);
  const isMoving = direction !== 'stationary';

  let physicalDistanceMeters: number | null = null;
  let physicalSpeedMetersPerSec: number | null = null;
  if (calibrated) {
    physicalDistanceMeters = Number(
      Math.hypot(dx * opts.calibration!.frameWidthMeters, dy * opts.calibration!.frameHeightMeters).toFixed(4)
    );
    physicalSpeedMetersPerSec = dtSec > 0 ? Number((physicalDistanceMeters / dtSec).toFixed(4)) : 0;
  }

  return {
    trackId: track.trackId,
    tempLabel: track.tempLabel,
    displacementNorm: Number(displacementNorm.toFixed(4)),
    normalizedSpeedPerSec: Number(normalizedSpeedPerSec.toFixed(4)),
    direction,
    isMoving,
    calibrated,
    physicalDistanceMeters,
    physicalSpeedMetersPerSec,
    calibrationNote: calibrated
      ? `Calibrated view (${opts.calibration!.frameWidthMeters}m × ${opts.calibration!.frameHeightMeters}m).`
      : UNCALIBRATED_NOTE,
  };
}
