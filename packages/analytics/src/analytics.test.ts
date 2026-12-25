import { describe, expect, test } from 'bun:test';
import {
  computeAnalyticsSummary,
  computeSpatialHeatmap,
  formatAnalyticsReportCsv,
  type AnalyticsEventRecord,
} from './index';

describe('@uvi/analytics (ANA-001 / ANA-002)', () => {
  test('returns honest zero-sample summary when no events exist', () => {
    const report = computeAnalyticsSummary([]);
    expect(report.sampleSize).toBe(0);
    expect(report.totalEventsInScope).toBe(0);
    expect(report.coverageRatio).toBe(0);
    expect(report.windowStartUtc).toBeNull();
    expect(report.rawVideoIncluded).toBe(false);
    expect(report.byCategory).toEqual([]);
  });

  test('aggregates only validated events with honest coverageRatio, durations, zones, and CSV safety', () => {
    const events: AnalyticsEventRecord[] = [
      {
        id: 'e1',
        sourceId: 'cam-1',
        zoneId: 'zone-entry',
        eventType: 'zone.entered',
        category: 'motion',
        lifecycleState: 'RESOLVED',
        startedAtUtc: '2026-12-25T10:00:00.000Z',
        confirmedAtUtc: '2026-12-25T10:00:02.000Z',
        endedAtUtc: '2026-12-25T10:00:10.000Z', // 10,000 ms
      },
      {
        id: 'e2',
        sourceId: 'cam-1',
        zoneId: null,
        eventType: 'gesture.open_palm',
        category: 'gesture',
        lifecycleState: 'CONFIRMED',
        startedAtUtc: '2026-12-25T10:05:00.000Z',
        confirmedAtUtc: '2026-12-25T10:05:01.000Z',
        endedAtUtc: null,
      },
      {
        id: 'e3',
        sourceId: 'cam-1',
        zoneId: 'zone-entry',
        eventType: 'motion.burst',
        category: 'motion',
        lifecycleState: 'DETECTED', // unconfirmed — must be excluded from sampleSize
        startedAtUtc: '2026-12-25T10:06:00.000Z',
      },
      {
        id: 'e4',
        sourceId: 'cam-1',
        zoneId: 'zone-entry',
        eventType: 'motion.noise',
        category: 'motion',
        lifecycleState: 'EXPIRED', // expired without confirm — excluded
        startedAtUtc: '2026-12-25T10:07:00.000Z',
      },
    ];
    const zones = new Map([['zone-entry', 'Entry Zone']]);
    const report = computeAnalyticsSummary(events, { sourceId: 'cam-1', zonesById: zones });
    expect(report.totalEventsInScope).toBe(4);
    expect(report.confirmedCount).toBe(2);
    expect(report.sampleSize).toBe(2);
    expect(report.coverageRatio).toBe(0.5);
    expect(report.byCategory).toEqual([
      { category: 'gesture', confirmedCount: 1, avgDurationMs: null },
      { category: 'motion', confirmedCount: 1, avgDurationMs: 10000 },
    ]);
    expect(report.byZone).toEqual([{ zoneId: 'zone-entry', zoneName: 'Entry Zone', confirmedCount: 1 }]);
    expect(report.timeline.length).toBe(1);
    expect(report.timeline[0]?.total).toBe(2);

    const csv = formatAnalyticsReportCsv(report);
    expect(csv).toContain('section,key,confirmed_count');
    expect(csv).toContain('"zone-entry:Entry Zone"');
    expect(csv).toContain('"false"');
  });

  test('computes normalized spatial heatmap grid cleanly', () => {
    const empty = computeSpatialHeatmap([], { cols: 4, rows: 4 });
    expect(empty.sampleSize).toBe(0);
    expect(empty.maxCellCount).toBe(0);

    const hm = computeSpatialHeatmap(
      [
        { x: 0.1, y: 0.1 },
        { x: 0.12, y: 0.12 },
        { x: 1.0, y: 1.0 },
      ],
      { cols: 4, rows: 4 }
    );
    expect(hm.sampleSize).toBe(3);
    expect(hm.maxCellCount).toBe(2);
    expect(hm.cells[0]?.[0]).toBe(2);
    expect(hm.normalized[0]?.[0]).toBe(1);
    expect(hm.cells[3]?.[3]).toBe(1);
    expect(hm.normalized[3]?.[3]).toBe(0.5);
  });
});
