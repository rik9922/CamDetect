import type { Detection } from '@uvi/contracts';
import type { DetectionConfig } from './types';

export const COMMON_OBJECT_CLASSES = [
  'person',
  'chair',
  'laptop',
  'cup',
  'bottle',
  'book',
  'cell phone',
  'backpack',
  'keyboard',
  'mouse',
  'dining table',
  'tv',
  'potted plant',
  'sofa',
  'dog',
  'cat',
  'handbag',
  'suitcase',
  'clock',
  'vase',
  'scissors',
  'remote',
  'bowl',
  'spoon',
  'fork',
  'knife',
] as const;

export const COMMON_OBJECT_CLASS_SET: ReadonlySet<string> = new Set(COMMON_OBJECT_CLASSES);

export const PROHIBITED_LABELS = [
  'identity',
  'face_id',
  'person_name',
  'emotion',
  'mood',
  'smiling',
  'happy',
  'angry',
  'sad',
  'fearful',
  'disgusted',
  'surprised',
  'suspicious',
  'criminal',
  'dishonest',
  'intent',
  'age',
  'gender',
  'ethnicity',
  'race',
  'demographic',
  'medical_diagnosis',
  'fall_guaranteed',
] as const;

const PROHIBITED_LABEL_SET = new Set<string>(PROHIBITED_LABELS);

function normalizeLabel(label: string): string {
  return label.trim().toLowerCase().replace(/[\s-]+/g, '_');
}

export function isProhibitedLabel(label: string): boolean {
  const norm = normalizeLabel(label);
  if (!norm) return true;
  if (PROHIBITED_LABEL_SET.has(norm)) return true;
  for (const blocked of PROHIBITED_LABELS) {
    if (norm === blocked || norm.startsWith(`${blocked}_`) || norm.endsWith(`_${blocked}`)) {
      return true;
    }
  }
  return false;
}

export interface FilteredDetectionsResult {
  detections: Detection[];
  droppedProhibitedCount: number;
  droppedInvalidCount: number;
}

export function filterObservableDetections(
  raw: Detection[],
  config: Partial<DetectionConfig> = {}
): FilteredDetectionsResult {
  const confidenceThreshold = config.confidenceThreshold ?? 0.5;
  const allowed = config.allowedClasses
    ? new Set(config.allowedClasses.map((c) => c.trim().toLowerCase()))
    : null;

  const detections: Detection[] = [];
  let droppedProhibitedCount = 0;
  let droppedInvalidCount = 0;

  for (const d of raw) {
    if (!d || typeof d.classLabel !== 'string') {
      droppedInvalidCount += 1;
      continue;
    }
    if (isProhibitedLabel(d.classLabel)) {
      droppedProhibitedCount += 1;
      continue;
    }

    const cls = d.classLabel.trim().toLowerCase();
    if (allowed && !allowed.has(cls)) {
      continue;
    }

    if (typeof d.confidence !== 'number' || !Number.isFinite(d.confidence) || d.confidence < 0 || d.confidence > 1) {
      droppedInvalidCount += 1;
      continue;
    }
    if (d.confidence < confidenceThreshold) {
      continue;
    }

    const b = d.box;
    if (
      !b ||
      !Number.isFinite(b.x) ||
      !Number.isFinite(b.y) ||
      !Number.isFinite(b.w) ||
      !Number.isFinite(b.h) ||
      b.x < 0 ||
      b.y < 0 ||
      b.x >= 1 ||
      b.y >= 1 ||
      b.w <= 0 ||
      b.h <= 0 ||
      b.x + b.w > 1.001 ||
      b.y + b.h > 1.001
    ) {
      droppedInvalidCount += 1;
      continue;
    }

    detections.push({
      classLabel: cls,
      confidence: d.confidence,
      task: d.task || 'person-object-detection',
      box: {
        x: b.x,
        y: b.y,
        w: Math.min(b.w, 1 - b.x),
        h: Math.min(b.h, 1 - b.y),
      },
    });
  }

  return { detections, droppedProhibitedCount, droppedInvalidCount };
}
