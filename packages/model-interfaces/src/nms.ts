import type { BoundingBoxNorm, Detection } from '@uvi/contracts';

export function computeIoU(a: BoundingBoxNorm, b: BoundingBoxNorm): number {
  const ax1 = a.x;
  const ay1 = a.y;
  const ax2 = a.x + a.w;
  const ay2 = a.y + a.h;

  const bx1 = b.x;
  const by1 = b.y;
  const bx2 = b.x + b.w;
  const by2 = b.y + b.h;

  const ix1 = Math.max(ax1, bx1);
  const iy1 = Math.max(ay1, by1);
  const ix2 = Math.min(ax2, bx2);
  const iy2 = Math.min(ay2, by2);

  const iw = Math.max(0, ix2 - ix1);
  const ih = Math.max(0, iy2 - iy1);
  const inter = iw * ih;
  if (inter <= 0) return 0;

  const areaA = Math.max(0, a.w) * Math.max(0, a.h);
  const areaB = Math.max(0, b.w) * Math.max(0, b.h);
  const union = areaA + areaB - inter;
  return union <= 0 ? 0 : inter / union;
}

export function classAwareNms(
  detections: Detection[],
  iouThreshold = 0.45,
  maxDetections = 50
): Detection[] {
  const byClass = new Map<string, Detection[]>();
  for (const det of detections) {
    const key = det.classLabel.trim().toLowerCase();
    const list = byClass.get(key) ?? [];
    list.push(det);
    byClass.set(key, list);
  }

  const kept: Detection[] = [];
  for (const list of byClass.values()) {
    const sorted = [...list].sort((a, b) => b.confidence - a.confidence);
    const classKept: Detection[] = [];
    for (const candidate of sorted) {
      const overlaps = classKept.some((existing) => computeIoU(existing.box, candidate.box) > iouThreshold);
      if (!overlaps) {
        classKept.push(candidate);
      }
    }
    kept.push(...classKept);
  }

  return kept
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, Math.max(0, maxDetections));
}
