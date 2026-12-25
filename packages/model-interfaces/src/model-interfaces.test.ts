import { describe, expect, test } from 'bun:test';
import type { Detection } from '@uvi/contracts';
import {
  classAwareNms,
  COMMON_OBJECT_CLASS_SET,
  computeIoU,
  filterObservableDetections,
  isProhibitedLabel,
  UnavailableModelDetector,
} from './index';

describe('@uvi/model-interfaces (P06 detection filters, NMS & honest fallback)', () => {
  test('isProhibitedLabel blocks identity, emotion, intent, demographic & safety-guarantee labels', () => {
    for (const bad of [
      'identity',
      'face_id',
      'Person_Name',
      'emotion',
      'smiling',
      'angry',
      'suspicious',
      'criminal',
      'intent',
      'age',
      'gender',
      'ethnicity',
      'medical_diagnosis',
      'fall_guaranteed',
      'smiling_face',
    ]) {
      expect(isProhibitedLabel(bad)).toBe(true);
    }

    for (const good of ['person', 'laptop', 'chair', 'backpack', 'cup']) {
      expect(isProhibitedLabel(good)).toBe(false);
      expect(COMMON_OBJECT_CLASS_SET.has(good)).toBe(true);
    }
  });

  test('filterObservableDetections drops prohibited labels and invalid boxes while keeping valid detections', () => {
    const raw: Detection[] = [
      { classLabel: 'person', confidence: 0.88, task: 'detect', box: { x: 0.1, y: 0.2, w: 0.3, h: 0.5 } },
      { classLabel: 'laptop', confidence: 0.62, task: 'detect', box: { x: 0.5, y: 0.4, w: 0.2, h: 0.2 } },
      { classLabel: 'smiling', confidence: 0.99, task: 'detect', box: { x: 0.1, y: 0.1, w: 0.1, h: 0.1 } },
      { classLabel: 'face_id', confidence: 0.95, task: 'detect', box: { x: 0.1, y: 0.1, w: 0.1, h: 0.1 } },
      { classLabel: 'person', confidence: 0.31, task: 'detect', box: { x: 0.1, y: 0.1, w: 0.1, h: 0.1 } }, // below threshold
      { classLabel: 'chair', confidence: 1.2, task: 'detect', box: { x: 0.1, y: 0.1, w: 0.1, h: 0.1 } }, // invalid conf
      { classLabel: 'cup', confidence: 0.8, task: 'detect', box: { x: 0.8, y: 0.8, w: 0.5, h: 0.2 } }, // out of bounds
    ];

    const res = filterObservableDetections(raw, { confidenceThreshold: 0.5 });
    expect(res.detections.length).toBe(2);
    expect(res.detections.map((d) => d.classLabel)).toEqual(['person', 'laptop']);
    expect(res.droppedProhibitedCount).toBe(2);
    expect(res.droppedInvalidCount).toBe(2);
  });

  test('computeIoU & classAwareNms suppress overlapping duplicates only within the same class', () => {
    expect(computeIoU({ x: 0, y: 0, w: 0.5, h: 0.5 }, { x: 0, y: 0, w: 0.5, h: 0.5 })).toBeCloseTo(1, 5);
    expect(computeIoU({ x: 0, y: 0, w: 0.2, h: 0.2 }, { x: 0.5, y: 0.5, w: 0.2, h: 0.2 })).toBe(0);

    const dets: Detection[] = [
      { classLabel: 'person', confidence: 0.91, task: 'detect', box: { x: 0.1, y: 0.1, w: 0.4, h: 0.6 } },
      { classLabel: 'person', confidence: 0.72, task: 'detect', box: { x: 0.12, y: 0.12, w: 0.4, h: 0.6 } }, // dup
      { classLabel: 'backpack', confidence: 0.81, task: 'detect', box: { x: 0.1, y: 0.1, w: 0.4, h: 0.6 } }, // different class, keep!
    ];

    const kept = classAwareNms(dets, 0.45, 10);
    expect(kept.length).toBe(2);
    expect(kept.map((d) => d.classLabel)).toEqual(['person', 'backpack']);
    expect(kept[0]?.confidence).toBe(0.91);
  });

  test('UnavailableModelDetector returns honest MODEL_UNAVAILABLE with zero fabricated boxes', async () => {
    const det = new UnavailableModelDetector();
    expect(det.getStatus()).toBe('MODEL_UNAVAILABLE');
    const out = await det.detect({
      sessionId: 's-1',
      sourceId: 'replay-synthetic',
      frameId: 1,
      width: 1280,
      height: 720,
      capturedAtUtc: '2026-12-25T11:00:00.000Z',
      monotonicMs: 10,
    });
    expect(out.status).toBe('MODEL_UNAVAILABLE');
    expect(out.modelLoaded).toBe(false);
    expect(out.modelId).toBeNull();
    expect(out.detections).toEqual([]);
    expect(out.inferenceMs).toBe(0);
    expect(out.reason).toBeTruthy();
  });
});
