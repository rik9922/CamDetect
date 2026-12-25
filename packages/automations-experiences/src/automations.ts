import {
  validateAutomationRule,
  type AutomationCondition,
  type AutomationExecutionRecord,
  type AutomationRule,
  type EventLifecycleState,
} from '@uvi/contracts';

export interface AutomationEventInput {
  id: string;
  sessionId: string;
  sourceId: string;
  zoneId?: string | null;
  eventType: string;
  category: string;
  lifecycleState: EventLifecycleState;
  summary: string;
  confidence?: number | null;
  fingerCount?: number | null;
  evidenceCount?: number;
}

export interface AutomationRuleSpec extends AutomationRule {
  actionConfig?: Record<string, unknown>;
}

export interface AutomationPreviewResult {
  valid: boolean;
  errors: string[];
  matchedTrigger: boolean;
  matchedConditions: boolean;
  confirmedEventRequiredPassed: boolean;
  wouldExecute: boolean;
  safeActionSummary: string;
}

export interface SafeAutomationEngineOptions {
  maxExecutionsPerMinute?: number;
  circuitBreakerMaxBurst?: number;
  circuitBreakerWindowMs?: number;
  maxRecursionDepth?: number;
}

export function matchesTrigger(triggerPattern: string, eventType: string): boolean {
  const pat = triggerPattern.trim().toLowerCase();
  const ev = eventType.trim().toLowerCase();
  if (!pat || !ev) return false;
  if (pat === '*') return true;
  if (pat.endsWith('*')) {
    return ev.startsWith(pat.slice(0, -1));
  }
  return pat === ev;
}

function readConditionField(field: string, event: AutomationEventInput): string | number | null | undefined {
  switch (field) {
    case 'category':
      return event.category;
    case 'eventType':
      return event.eventType;
    case 'sourceId':
      return event.sourceId;
    case 'zoneId':
      return event.zoneId ?? null;
    case 'confidence':
      return event.confidence ?? null;
    case 'fingerCount':
      return event.fingerCount ?? null;
    case 'evidenceCount':
      return event.evidenceCount ?? null;
    default:
      return undefined;
  }
}

export function evaluateConditions(conditions: AutomationCondition[], event: AutomationEventInput): boolean {
  for (const cond of conditions) {
    const actual = readConditionField(cond.field, event);
    if (actual === undefined || actual === null) return false;
    switch (cond.op) {
      case 'eq':
        if (actual !== cond.value) return false;
        break;
      case 'gte':
        if (typeof actual !== 'number' || typeof cond.value !== 'number' || actual < cond.value) return false;
        break;
      case 'lte':
        if (typeof actual !== 'number' || typeof cond.value !== 'number' || actual > cond.value) return false;
        break;
      case 'in':
        if (!Array.isArray(cond.value) || !cond.value.includes(String(actual))) return false;
        break;
      default:
        return false;
    }
  }
  return true;
}

function describeSafeAction(rule: AutomationRuleSpec, event: AutomationEventInput): string {
  switch (rule.actionType) {
    case 'VISUAL_HIGHLIGHT':
      return `Local UI highlight for "${event.summary}"`;
    case 'LOCAL_CHIME':
      return `Local audio chime for "${event.summary}"`;
    case 'DESKTOP_NOTIFICATION':
      return `Local browser notification for "${event.summary}"`;
    case 'LOG_ENTRY':
      return `Local audit log entry for "${event.summary}"`;
    case 'FLAG_FOR_REVIEW':
      return `Flagged event ${event.id} for local review`;
  }
}

export class SafeAutomationEngine {
  private readonly maxExecutionsPerMinute: number;
  private readonly circuitBreakerMaxBurst: number;
  private readonly circuitBreakerWindowMs: number;
  private readonly maxRecursionDepth: number;
  private readonly lastExecByRule = new Map<string, number>();
  private readonly recentExecByRule = new Map<string, number[]>();

  constructor(opts: SafeAutomationEngineOptions = {}) {
    this.maxExecutionsPerMinute = opts.maxExecutionsPerMinute ?? 20;
    this.circuitBreakerMaxBurst = opts.circuitBreakerMaxBurst ?? 5;
    this.circuitBreakerWindowMs = opts.circuitBreakerWindowMs ?? 5000;
    this.maxRecursionDepth = opts.maxRecursionDepth ?? 1;
  }

  evaluateRulePreview(rule: AutomationRuleSpec, event: AutomationEventInput): AutomationPreviewResult {
    const check = validateAutomationRule(rule);
    const matchedTrigger = matchesTrigger(rule.triggerEventType, event.eventType);
    const matchedConditions = evaluateConditions(rule.conditions, event);
    const confirmedEventRequiredPassed = event.lifecycleState === 'CONFIRMED';
    const wouldExecute =
      check.ok && matchedTrigger && matchedConditions && confirmedEventRequiredPassed;
    return {
      valid: check.ok,
      errors: check.errors,
      matchedTrigger,
      matchedConditions,
      confirmedEventRequiredPassed,
      wouldExecute,
      safeActionSummary: check.ok ? describeSafeAction(rule, event) : 'Blocked: invalid or unsafe action',
    };
  }

  evaluateConfirmedEvent(
    rules: AutomationRuleSpec[],
    event: AutomationEventInput,
    nowMs = Date.now(),
    nowUtc = new Date().toISOString(),
    recursionDepth = 0
  ): AutomationExecutionRecord[] {
    if (event.lifecycleState !== 'CONFIRMED') return [];

    const records: AutomationExecutionRecord[] = [];
    for (const rule of rules) {
      if (!rule.enabled) continue;
      if (!matchesTrigger(rule.triggerEventType, event.eventType)) continue;
      if (!evaluateConditions(rule.conditions, event)) continue;

      const check = validateAutomationRule(rule);
      if (!check.ok) {
        records.push({
          id: `aex_${crypto.randomUUID()}`,
          ruleId: rule.id,
          eventId: event.id,
          status: 'FAILED',
          detail: `Rule validation failed: ${check.errors.join('; ')}`,
          executedAtUtc: nowUtc,
        });
        continue;
      }

      if (recursionDepth > this.maxRecursionDepth) {
        records.push({
          id: `aex_${crypto.randomUUID()}`,
          ruleId: rule.id,
          eventId: event.id,
          status: 'BLOCKED_CIRCUIT_BREAKER',
          detail: `Blocked: recursion depth ${recursionDepth} exceeded limit ${this.maxRecursionDepth}.`,
          executedAtUtc: nowUtc,
        });
        continue;
      }

      const lastMs = this.lastExecByRule.get(rule.id);
      if (lastMs !== undefined && nowMs - lastMs >= 0 && nowMs - lastMs < rule.cooldownMs) {
        records.push({
          id: `aex_${crypto.randomUUID()}`,
          ruleId: rule.id,
          eventId: event.id,
          status: 'SKIPPED_COOLDOWN',
          detail: `Skipped: cooldown ${rule.cooldownMs}ms active (${Math.round(rule.cooldownMs - (nowMs - lastMs))}ms left).`,
          executedAtUtc: nowUtc,
        });
        continue;
      }

      const history = (this.recentExecByRule.get(rule.id) ?? []).filter((ts) => nowMs - ts < 60_000);
      const burstCount = history.filter((ts) => nowMs - ts < this.circuitBreakerWindowMs).length;

      if (burstCount >= this.circuitBreakerMaxBurst || history.length >= this.maxExecutionsPerMinute) {
        this.recentExecByRule.set(rule.id, history);
        records.push({
          id: `aex_${crypto.randomUUID()}`,
          ruleId: rule.id,
          eventId: event.id,
          status: 'BLOCKED_CIRCUIT_BREAKER',
          detail:
            burstCount >= this.circuitBreakerMaxBurst
              ? `Circuit breaker tripped: >= ${this.circuitBreakerMaxBurst} triggers within ${this.circuitBreakerWindowMs}ms.`
              : `Rate limit reached: >= ${this.maxExecutionsPerMinute} executions within 60s.`,
          executedAtUtc: nowUtc,
        });
        continue;
      }

      history.push(nowMs);
      this.recentExecByRule.set(rule.id, history);
      this.lastExecByRule.set(rule.id, nowMs);

      records.push({
        id: `aex_${crypto.randomUUID()}`,
        ruleId: rule.id,
        eventId: event.id,
        status: 'EXECUTED',
        detail: describeSafeAction(rule, event),
        executedAtUtc: nowUtc,
      });
    }
    return records;
  }

  reset(): void {
    this.lastExecByRule.clear();
    this.recentExecByRule.clear();
  }
}
