import type { ProcessingProfileConfig, ProcessingProfileId } from '@uvi/contracts';

export const HIGH_DETAIL_MAX_P95_MS = 35;

export const PROCESSING_PROFILES: Record<ProcessingProfileId, ProcessingProfileConfig> = {
  balanced: {
    id: 'balanced',
    name: 'Balanced',
    targetAnalysisFps: 12,
    maxQueueDepth: 4,
    enabledModules: [],
    highDetailGated: false,
    description: 'Default v1 profile (12 FPS analysis target, bounded queue depth 4).',
  },
  'low-resource': {
    id: 'low-resource',
    name: 'Low Resource',
    targetAnalysisFps: 6,
    maxQueueDepth: 2,
    enabledModules: [],
    highDetailGated: false,
    description: 'Reduced load profile (6 FPS analysis target, bounded queue depth 2).',
  },
  'high-detail': {
    id: 'high-detail',
    name: 'High Detail (Gated)',
    targetAnalysisFps: 24,
    maxQueueDepth: 4,
    enabledModules: [],
    highDetailGated: true,
    description: 'Phase-gated profile (24 FPS target); requires measured p95 latency < 35 ms.',
  },
};

export function getProcessingProfile(id: ProcessingProfileId): ProcessingProfileConfig {
  return PROCESSING_PROFILES[id];
}

export function canEnableHighDetail(p95LatencyMs: number | null): { allowed: boolean; reason: string } {
  if (p95LatencyMs === null || !Number.isFinite(p95LatencyMs)) {
    return {
      allowed: false,
      reason: `High Detail requires measured p95 latency < ${HIGH_DETAIL_MAX_P95_MS} ms (no latency baseline measured yet).`,
    };
  }
  if (p95LatencyMs >= HIGH_DETAIL_MAX_P95_MS) {
    return {
      allowed: false,
      reason: `High Detail requires measured p95 latency < ${HIGH_DETAIL_MAX_P95_MS} ms (current p95: ${p95LatencyMs.toFixed(2)} ms).`,
    };
  }
  return {
    allowed: true,
    reason: `Measured p95 latency ${p95LatencyMs.toFixed(2)} ms is below ${HIGH_DETAIL_MAX_P95_MS} ms gate.`,
  };
}
