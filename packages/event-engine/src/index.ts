import {
  CONTRACT_VERSION,
  isValidEventTransition,
  validateEvidenceReference,
  validateWsEnvelope,
  type ConfirmedEvent,
  type EventCandidateInput,
  type EventLifecycleState,
  type EventRuleConfig,
  type EventTimelineFilter,
  type EvidenceReference,
} from '@uvi/contracts';

export const DEFAULT_EVENT_RULE_CONFIG: EventRuleConfig = {
  minConfirmFrames: 3,
  maxGapFrames: 2,
  cooldownMs: 2000,
};

const PROHIBITED_CLAIM_PATTERNS: readonly RegExp[] = [
  /\bface\s+recognition\b/i,
  /\bfacial\s+identity\b/i,
  /\bidentity\s+match\b/i,
  /\bsmiling\b/i,
  /\bhappy\b/i,
  /\bangry\b/i,
  /\bsad\b/i,
  /\bsuspicious\b/i,
  /\bcriminal\b/i,
  /\bdishonest\b/i,
  /\bemotion\b/i,
  /\bmood\b/i,
  /\bmedical\s+diagnosis\b/i,
  /\bfall\s+guaranteed\b/i,
  /\bage\s+\d+/i,
  /\bgender\b/i,
  /\bethnicity\b/i,
];

export function containsProhibitedClaim(text: string): boolean {
  const s = String(text ?? '');
  return PROHIBITED_CLAIM_PATTERNS.some((re) => re.test(s));
}

export interface EventIngestResult {
  event: ConfirmedEvent;
  evidenceAdded: EvidenceReference;
  transitioned: boolean;
  fromState: EventLifecycleState | null;
  suppressedByCooldown: boolean;
  expiredEventIds: string[];
}

interface InternalEventRecord {
  key: string;
  event: ConfirmedEvent;
  hitCount: number;
  firstFrameId: number;
  lastFrameId: number;
  lastMonotonicMs: number;
}

function cloneEvidence(ref: EvidenceReference): EvidenceReference {
  return { ...ref };
}

function cloneEvent(ev: ConfirmedEvent): ConfirmedEvent {
  return {
    ...ev,
    evidence: ev.evidence.map(cloneEvidence),
  };
}

function assertRuleConfig(rule: EventRuleConfig): void {
  if (!Number.isInteger(rule.minConfirmFrames) || rule.minConfirmFrames < 3) {
    throw new Error('minConfirmFrames must be an integer >= 3 to enforce DETECTED -> OBSERVING -> CONFIRMED (EVT-001)');
  }
  if (!Number.isInteger(rule.maxGapFrames) || rule.maxGapFrames < 0) {
    throw new Error('maxGapFrames must be an integer >= 0');
  }
  if (!Number.isFinite(rule.cooldownMs) || rule.cooldownMs < 0) {
    throw new Error('cooldownMs must be a finite number >= 0');
  }
}

export class EventLifecycleEngine {
  private readonly defaultRule: EventRuleConfig;
  private readonly eventsById = new Map<string, InternalEventRecord>();
  private readonly activeKeyToEventId = new Map<string, string>();
  private readonly lastConfirmedAtByKey = new Map<string, { eventId: string; monotonicMs: number }>();

  constructor(defaultRule?: Partial<EventRuleConfig>) {
    this.defaultRule = { ...DEFAULT_EVENT_RULE_CONFIG, ...defaultRule };
    assertRuleConfig(this.defaultRule);
  }

  ingest(candidate: EventCandidateInput, ruleOverride?: Partial<EventRuleConfig>): EventIngestResult {
    const rule: EventRuleConfig = { ...this.defaultRule, ...ruleOverride };
    assertRuleConfig(rule);

    for (const [label, val] of [
      ['sessionId', candidate.sessionId],
      ['sourceId', candidate.sourceId],
      ['eventType', candidate.eventType],
      ['category', candidate.category],
      ['summary', candidate.summary],
      ['moduleId', candidate.moduleId],
      ['modelVersion', candidate.modelVersion],
    ] as const) {
      if (typeof val !== 'string' || val.trim().length === 0) {
        throw new Error(`${label} must be a non-empty string`);
      }
    }
    if (!Number.isInteger(candidate.frameId) || candidate.frameId <= 0) {
      throw new Error('frameId must be a positive integer');
    }
    if (!Number.isFinite(candidate.monotonicMs) || candidate.monotonicMs < 0) {
      throw new Error('monotonicMs must be a finite non-negative number');
    }
    if (containsProhibitedClaim(candidate.summary)) {
      throw new Error('Event summary contains a prohibited identity, emotion, demographic, or medical claim');
    }

    const nowUtc =
      candidate.observedAtUtc && !Number.isNaN(Date.parse(candidate.observedAtUtc))
        ? candidate.observedAtUtc
        : new Date().toISOString();

    if (candidate.evidencePayload !== undefined) {
      const check = validateWsEnvelope({
        contractVersion: CONTRACT_VERSION,
        type: 'event.evidence',
        correlationId: 'ingest-check',
        sentAtUtc: nowUtc,
        payload: candidate.evidencePayload,
      });
      if (!check.ok) {
        throw new Error(`Evidence payload rejected (FRM-004): ${check.errors.join('; ')}`);
      }
    }

    const key = [
      candidate.sessionId.trim(),
      candidate.sourceId.trim(),
      candidate.eventType.trim(),
      candidate.zoneId?.trim() ?? '',
      candidate.trackId?.trim() ?? '',
    ].join('::');

    const expiredEventIds: string[] = [];

    // Check cooldown suppression against the most recently confirmed event for this key
    const lastConf = this.lastConfirmedAtByKey.get(key);
    if (lastConf) {
      const delta = candidate.monotonicMs - lastConf.monotonicMs;
      const confRec = this.eventsById.get(lastConf.eventId);
      if (confRec && confRec.event.lifecycleState === 'CONFIRMED' && delta >= 0 && delta < rule.cooldownMs) {
        const lastEvidence = confRec.event.evidence[confRec.event.evidence.length - 1]!;
        return {
          event: cloneEvent(confRec.event),
          evidenceAdded: cloneEvidence(lastEvidence),
          transitioned: false,
          fromState: 'CONFIRMED',
          suppressedByCooldown: true,
          expiredEventIds,
        };
      }
    }

    const activeId = this.activeKeyToEventId.get(key);
    let rec = activeId ? this.eventsById.get(activeId) : undefined;

    if (rec && (rec.event.lifecycleState === 'DETECTED' || rec.event.lifecycleState === 'OBSERVING')) {
      const gap = candidate.frameId - rec.lastFrameId;
      if (gap > rule.maxGapFrames + 1) {
        if (!isValidEventTransition(rec.event.lifecycleState, 'EXPIRED')) {
          throw new Error(`INVALID_TRANSITION: cannot expire event from ${rec.event.lifecycleState}`);
        }
        rec.event.lifecycleState = 'EXPIRED';
        rec.event.endedAtUtc = nowUtc;
        this.activeKeyToEventId.delete(key);
        expiredEventIds.push(rec.event.id);
        rec = undefined;
      }
    } else {
      rec = undefined;
    }

    if (!rec) {
      const eventId = `evt_${crypto.randomUUID()}`;
      const evidence: EvidenceReference = {
        eventId,
        sessionId: candidate.sessionId.trim(),
        frameIdStart: candidate.frameId,
        frameIdEnd: candidate.frameId,
        moduleId: candidate.moduleId.trim(),
        modelVersion: candidate.modelVersion.trim(),
        capturedAtUtc: nowUtc,
      };
      const evCheck = validateEvidenceReference(evidence);
      if (!evCheck.ok) {
        throw new Error(`Invalid evidence reference: ${evCheck.errors.join('; ')}`);
      }
      const ev: ConfirmedEvent = {
        id: eventId,
        sessionId: candidate.sessionId.trim(),
        sourceId: candidate.sourceId.trim(),
        eventType: candidate.eventType.trim(),
        category: candidate.category.trim(),
        lifecycleState: 'DETECTED',
        summary: candidate.summary.trim(),
        startedAtUtc: nowUtc,
        evidence: [evidence],
        contractVersion: CONTRACT_VERSION,
      };
      rec = {
        key,
        event: ev,
        hitCount: 1,
        firstFrameId: candidate.frameId,
        lastFrameId: candidate.frameId,
        lastMonotonicMs: candidate.monotonicMs,
      };
      this.eventsById.set(eventId, rec);
      this.activeKeyToEventId.set(key, eventId);
      return {
        event: cloneEvent(ev),
        evidenceAdded: cloneEvidence(evidence),
        transitioned: true,
        fromState: null,
        suppressedByCooldown: false,
        expiredEventIds,
      };
    }

    // Advance existing active candidate (DETECTED or OBSERVING)
    const fromState = rec.event.lifecycleState;
    rec.hitCount += 1;
    rec.lastFrameId = Math.max(rec.lastFrameId, candidate.frameId);
    rec.lastMonotonicMs = Math.max(rec.lastMonotonicMs, candidate.monotonicMs);

    const evidence: EvidenceReference = {
      eventId: rec.event.id,
      sessionId: rec.event.sessionId,
      frameIdStart: rec.firstFrameId,
      frameIdEnd: rec.lastFrameId,
      moduleId: candidate.moduleId.trim(),
      modelVersion: candidate.modelVersion.trim(),
      capturedAtUtc: nowUtc,
    };
    const evCheck = validateEvidenceReference(evidence);
    if (!evCheck.ok) {
      throw new Error(`Invalid evidence reference: ${evCheck.errors.join('; ')}`);
    }
    rec.event.evidence.push(evidence);

    let transitioned = false;
    if (fromState === 'DETECTED' && rec.hitCount >= 2) {
      if (!isValidEventTransition('DETECTED', 'OBSERVING')) {
        throw new Error('INVALID_TRANSITION: DETECTED -> OBSERVING denied');
      }
      rec.event.lifecycleState = 'OBSERVING';
      transitioned = true;
    } else if (fromState === 'OBSERVING' && rec.hitCount >= rule.minConfirmFrames) {
      if (!isValidEventTransition('OBSERVING', 'CONFIRMED')) {
        throw new Error('INVALID_TRANSITION: OBSERVING -> CONFIRMED denied');
      }
      rec.event.lifecycleState = 'CONFIRMED';
      rec.event.confirmedAtUtc = nowUtc;
      this.activeKeyToEventId.delete(key);
      this.lastConfirmedAtByKey.set(key, { eventId: rec.event.id, monotonicMs: candidate.monotonicMs });
      transitioned = true;
    }

    return {
      event: cloneEvent(rec.event),
      evidenceAdded: cloneEvidence(evidence),
      transitioned,
      fromState,
      suppressedByCooldown: false,
      expiredEventIds,
    };
  }

  transition(eventId: string, nextState: EventLifecycleState, nowUtc = new Date().toISOString()): ConfirmedEvent {
    const rec = this.eventsById.get(eventId);
    if (!rec) {
      throw new Error(`EVENT_NOT_FOUND: event "${eventId}" not found`);
    }
    const fromState = rec.event.lifecycleState;
    if (!isValidEventTransition(fromState, nextState)) {
      throw new Error(`INVALID_TRANSITION: cannot transition event "${eventId}" from ${fromState} to ${nextState}`);
    }
    rec.event.lifecycleState = nextState;
    if (nextState === 'CONFIRMED') {
      rec.event.confirmedAtUtc = nowUtc;
      this.activeKeyToEventId.delete(rec.key);
      this.lastConfirmedAtByKey.set(rec.key, { eventId: rec.event.id, monotonicMs: rec.lastMonotonicMs });
    } else if (nextState === 'EXPIRED' || nextState === 'RESOLVED' || nextState === 'DISMISSED') {
      rec.event.endedAtUtc = nowUtc;
      if (this.activeKeyToEventId.get(rec.key) === eventId) {
        this.activeKeyToEventId.delete(rec.key);
      }
    }
    return cloneEvent(rec.event);
  }

  expireStale(sessionId: string, currentFrameId: number, nowUtc = new Date().toISOString()): ConfirmedEvent[] {
    const expired: ConfirmedEvent[] = [];
    for (const [key, eventId] of [...this.activeKeyToEventId.entries()]) {
      const rec = this.eventsById.get(eventId);
      if (!rec || rec.event.sessionId !== sessionId) continue;
      if (
        (rec.event.lifecycleState === 'DETECTED' || rec.event.lifecycleState === 'OBSERVING') &&
        currentFrameId - rec.lastFrameId > this.defaultRule.maxGapFrames + 1
      ) {
        rec.event.lifecycleState = 'EXPIRED';
        rec.event.endedAtUtc = nowUtc;
        this.activeKeyToEventId.delete(key);
        expired.push(cloneEvent(rec.event));
      }
    }
    return expired;
  }

  expireAllActive(nowUtc = new Date().toISOString()): ConfirmedEvent[] {
    const expired: ConfirmedEvent[] = [];
    for (const [key, eventId] of [...this.activeKeyToEventId.entries()]) {
      const rec = this.eventsById.get(eventId);
      if (!rec) {
        this.activeKeyToEventId.delete(key);
        continue;
      }
      if (rec.event.lifecycleState === 'DETECTED' || rec.event.lifecycleState === 'OBSERVING') {
        rec.event.lifecycleState = 'EXPIRED';
        rec.event.endedAtUtc = nowUtc;
        this.activeKeyToEventId.delete(key);
        expired.push(cloneEvent(rec.event));
      }
    }
    return expired;
  }

  getEvent(eventId: string): ConfirmedEvent | null {
    const rec = this.eventsById.get(eventId);
    return rec ? cloneEvent(rec.event) : null;
  }

  listEvents(filter: EventTimelineFilter = {}): ConfirmedEvent[] {
    const needle = filter.search?.trim().toLowerCase() ?? '';
    const limit = Math.max(1, Math.min(filter.limit ?? 100, 500));
    const items: ConfirmedEvent[] = [];
    for (const rec of this.eventsById.values()) {
      const ev = rec.event;
      if (filter.sessionId && ev.sessionId !== filter.sessionId) continue;
      if (filter.sourceId && ev.sourceId !== filter.sourceId) continue;
      if (filter.category && ev.category !== filter.category) continue;
      if (filter.state && ev.lifecycleState !== filter.state) continue;
      if (needle) {
        const hay = `${ev.id} ${ev.eventType} ${ev.summary}`.toLowerCase();
        if (!hay.includes(needle)) continue;
      }
      items.push(cloneEvent(ev));
    }
    items.sort((a, b) => b.startedAtUtc.localeCompare(a.startedAtUtc) || b.id.localeCompare(a.id));
    return items.slice(0, limit);
  }

  reset(): void {
    this.eventsById.clear();
    this.activeKeyToEventId.clear();
    this.lastConfirmedAtByKey.clear();
  }
}
