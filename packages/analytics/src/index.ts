import type {
  AnalyticsCategoryCount,
  AnalyticsSummaryReport,
  AnalyticsTimeBucket,
  AnalyticsZoneStat,
  EventLifecycleState,
  HeatmapGrid,
} from '@uvi/contracts';

export interface AnalyticsEventRecord {
  id: string;
  sourceId: string;
  zoneId?: string | null;
  eventType: string;
  category: string;
  lifecycleState: EventLifecycleState;
  startedAtUtc: string;
  confirmedAtUtc?: string | null;
  endedAtUtc?: string | null;
}

export function isValidatedEvent(ev: AnalyticsEventRecord): boolean {
  if (ev.lifecycleState === 'CONFIRMED') return true;
  if ((ev.lifecycleState === 'RESOLVED' || ev.lifecycleState === 'DISMISSED') && Boolean(ev.confirmedAtUtc)) {
    return true;
  }
  return false;
}

function csvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function computeAnalyticsSummary(
  events: AnalyticsEventRecord[],
  opts: {
    sourceId?: string | null;
    zonesById?: ReadonlyMap<string, string>;
    bucketSizeMs?: number;
    nowUtc?: string;
  } = {}
): AnalyticsSummaryReport {
  const bucketSizeMs = Math.max(60_000, Math.min(86_400_000, Math.floor(opts.bucketSizeMs ?? 3_600_000)));
  const validated = events.filter(isValidatedEvent);
  const totalEventsInScope = events.length;
  const confirmedCount = validated.length;
  const coverageRatio =
    totalEventsInScope > 0 ? Number((confirmedCount / totalEventsInScope).toFixed(4)) : 0;

  let minMs = Infinity;
  let maxMs = -Infinity;
  for (const ev of events) {
    const t = Date.parse(ev.startedAtUtc);
    if (!Number.isNaN(t)) {
      if (t < minMs) minMs = t;
      if (t > maxMs) maxMs = t;
    }
  }

  const catMap = new Map<string, { count: number; durationSum: number; durationCount: number }>();
  const zoneMap = new Map<string, number>();
  const bucketMap = new Map<number, { total: number; byCategory: Record<string, number> }>();

  for (const ev of validated) {
    const cat = ev.category.trim().toLowerCase() || 'unknown';
    const ce = catMap.get(cat) ?? { count: 0, durationSum: 0, durationCount: 0 };
    ce.count += 1;
    if (ev.endedAtUtc) {
      const start = Date.parse(ev.startedAtUtc);
      const end = Date.parse(ev.endedAtUtc);
      if (!Number.isNaN(start) && !Number.isNaN(end) && end >= start) {
        ce.durationSum += end - start;
        ce.durationCount += 1;
      }
    }
    catMap.set(cat, ce);

    if (ev.zoneId && ev.zoneId.trim()) {
      const zid = ev.zoneId.trim();
      zoneMap.set(zid, (zoneMap.get(zid) ?? 0) + 1);
    }

    const t = Date.parse(ev.startedAtUtc);
    if (!Number.isNaN(t)) {
      const bStart = Math.floor(t / bucketSizeMs) * bucketSizeMs;
      const b = bucketMap.get(bStart) ?? { total: 0, byCategory: {} };
      b.total += 1;
      b.byCategory[cat] = (b.byCategory[cat] ?? 0) + 1;
      bucketMap.set(bStart, b);
    }
  }

  const byCategory: AnalyticsCategoryCount[] = [...catMap.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([category, v]) => ({
      category,
      confirmedCount: v.count,
      avgDurationMs: v.durationCount > 0 ? Math.round(v.durationSum / v.durationCount) : null,
    }));

  const byZone: AnalyticsZoneStat[] = [...zoneMap.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([zoneId, count]) => ({
      zoneId,
      zoneName: opts.zonesById?.get(zoneId) ?? zoneId,
      confirmedCount: count,
    }));

  const timeline: AnalyticsTimeBucket[] = [...bucketMap.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([startMs, v]) => ({
      bucketStartUtc: new Date(startMs).toISOString(),
      bucketEndUtc: new Date(startMs + bucketSizeMs).toISOString(),
      total: v.total,
      byCategory: v.byCategory,
    }));

  return {
    generatedAtUtc: opts.nowUtc ?? new Date().toISOString(),
    sourceId: opts.sourceId ?? null,
    windowStartUtc: Number.isFinite(minMs) ? new Date(minMs).toISOString() : null,
    windowEndUtc: Number.isFinite(maxMs) ? new Date(maxMs).toISOString() : null,
    sampleSize: confirmedCount,
    totalEventsInScope,
    confirmedCount,
    coverageRatio,
    rawVideoIncluded: false,
    byCategory,
    byZone,
    timeline,
    note: 'Aggregated strictly from validated local events; no fabricated accuracy/uptime metrics and no raw video included.',
  };
}

export function computeSpatialHeatmap(
  points: Array<{ x: number; y: number }>,
  opts: { cols?: number; rows?: number } = {}
): HeatmapGrid {
  const cols = Math.max(4, Math.min(32, Math.floor(opts.cols ?? 12)));
  const rows = Math.max(4, Math.min(32, Math.floor(opts.rows ?? 8)));
  const cells: number[][] = Array.from({ length: rows }, () => Array.from({ length: cols }, () => 0));

  let sampleSize = 0;
  let maxCellCount = 0;
  for (const pt of points) {
    if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) continue;
    const x = Math.max(0, Math.min(1, pt.x));
    const y = Math.max(0, Math.min(1, pt.y));
    const c = Math.min(cols - 1, Math.floor(x * cols));
    const r = Math.min(rows - 1, Math.floor(y * rows));
    const next = (cells[r]![c] ?? 0) + 1;
    cells[r]![c] = next;
    if (next > maxCellCount) maxCellCount = next;
    sampleSize += 1;
  }

  const normalized: number[][] = cells.map((row) =>
    row.map((cnt) => (maxCellCount > 0 ? Number((cnt / maxCellCount).toFixed(4)) : 0))
  );

  return {
    cols,
    rows,
    sampleSize,
    maxCellCount,
    cells,
    normalized,
    coverageNote:
      sampleSize > 0
        ? `Normalized 2D occupancy grid over ${sampleSize} sample point(s); no uncalibrated physical distance or speed implied.`
        : 'No trajectory sample points provided yet; grid is empty.',
  };
}

export function formatAnalyticsReportCsv(report: AnalyticsSummaryReport): string {
  const header = 'section,key,confirmed_count,avg_duration_ms,sample_size,coverage_ratio,raw_video_included';
  const rows: string[] = [
    ['summary', report.sourceId ?? 'all-sources', report.confirmedCount, '', report.sampleSize, report.coverageRatio, 'false']
      .map(csvCell)
      .join(','),
  ];
  for (const c of report.byCategory) {
    rows.push(
      ['category', c.category, c.confirmedCount, c.avgDurationMs ?? '', report.sampleSize, report.coverageRatio, 'false']
        .map(csvCell)
        .join(',')
    );
  }
  for (const z of report.byZone) {
    rows.push(
      ['zone', `${z.zoneId}:${z.zoneName}`, z.confirmedCount, '', report.sampleSize, report.coverageRatio, 'false']
        .map(csvCell)
        .join(',')
    );
  }
  for (const b of report.timeline) {
    rows.push(
      ['bucket', b.bucketStartUtc, b.total, '', report.sampleSize, report.coverageRatio, 'false']
        .map(csvCell)
        .join(',')
    );
  }
  return [header, ...rows].join('\n');
}
