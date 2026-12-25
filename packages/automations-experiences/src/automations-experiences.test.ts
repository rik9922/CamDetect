import { describe, expect, test } from 'bun:test';
import {
  ExperienceManager,
  SafeAutomationEngine,
  type AutomationEventInput,
  type AutomationRuleSpec,
} from './index';

function makeEvent(patch: Partial<AutomationEventInput> = {}): AutomationEventInput {
  return {
    id: 'evt_1',
    sessionId: 'sess_1',
    sourceId: 'replay-synthetic',
    eventType: 'gesture.open_palm',
    category: 'gesture',
    lifecycleState: 'CONFIRMED',
    summary: 'Open palm gesture observed',
    fingerCount: 5,
    ...patch,
  };
}

function makeRule(patch: Partial<AutomationRuleSpec> = {}): AutomationRuleSpec {
  return {
    id: 'rule_1',
    name: 'Highlight Gesture',
    triggerEventType: 'gesture.*',
    conditions: [{ field: 'category', op: 'eq', value: 'gesture' }],
    actionType: 'VISUAL_HIGHLIGHT',
    cooldownMs: 1000,
    enabled: true,
    ...patch,
  };
}

describe('@uvi/automations-experiences (FUN-001 / AUT-001 / AUT-002)', () => {
  test('ignores non-CONFIRMED events and supports side-effect-free dry-run preview', () => {
    const engine = new SafeAutomationEngine();
    const rule = makeRule();

    const detected = makeEvent({ lifecycleState: 'DETECTED' });
    expect(engine.evaluateConfirmedEvent([rule], detected, 1000)).toEqual([]);
    const p1 = engine.evaluateRulePreview(rule, detected);
    expect(p1.confirmedEventRequiredPassed).toBe(false);
    expect(p1.wouldExecute).toBe(false);

    const p2 = engine.evaluateRulePreview(rule, makeEvent());
    expect(p2.wouldExecute).toBe(true);
    expect(p2.safeActionSummary).toContain('Local UI highlight');

    // Preview must not have consumed cooldown
    const exec = engine.evaluateConfirmedEvent([rule], makeEvent(), 1000);
    expect(exec.length).toBe(1);
    expect(exec[0]?.status).toBe('EXECUTED');
  });

  test('enforces cooldown, burst circuit breaker, recursion depth limit, and rejects unsafe actions', () => {
    const engine = new SafeAutomationEngine({
      circuitBreakerMaxBurst: 2,
      circuitBreakerWindowMs: 10_000,
      maxRecursionDepth: 1,
    });
    const rule = makeRule({ cooldownMs: 500 });

    const r1 = engine.evaluateConfirmedEvent([rule], makeEvent({ id: 'e1' }), 1000);
    expect(r1[0]?.status).toBe('EXECUTED');

    // Inside cooldown window
    const r2 = engine.evaluateConfirmedEvent([rule], makeEvent({ id: 'e2' }), 1200);
    expect(r2[0]?.status).toBe('SKIPPED_COOLDOWN');

    // Outside cooldown -> executes #2
    const r3 = engine.evaluateConfirmedEvent([rule], makeEvent({ id: 'e3' }), 1600);
    expect(r3[0]?.status).toBe('EXECUTED');

    // 3rd execution in 10s window trips burst circuit breaker
    const r4 = engine.evaluateConfirmedEvent([rule], makeEvent({ id: 'e4' }), 2200);
    expect(r4[0]?.status).toBe('BLOCKED_CIRCUIT_BREAKER');

    // Recursion guard
    const rec = engine.evaluateConfirmedEvent([rule], makeEvent({ id: 'e5' }), 80_000, undefined, 2);
    expect(rec[0]?.status).toBe('BLOCKED_CIRCUIT_BREAKER');

    // Disallowed unsafe action
    const unsafe = makeRule({ id: 'rule_bad', actionType: 'SHELL_EXEC' as any });
    const badRes = engine.evaluateConfirmedEvent([unsafe], makeEvent({ id: 'e6' }), 90_000);
    expect(badRes[0]?.status).toBe('FAILED');
  });

  test('runs opt-in experiences only on confirmed events with cooldown and instant stop/stopAll', () => {
    const mgr = new ExperienceManager();
    expect(mgr.listCatalog().every((e) => e.optInDefault === false)).toBe(true);
    expect(mgr.getStates().every((s) => s.active === false)).toBe(true);

    // Inactive experience ignores confirmed events
    expect(mgr.handleConfirmedEvent(makeEvent(), 1000)).toEqual([]);

    mgr.start('finger-count-challenge');
    // Ignores DETECTED
    expect(mgr.handleConfirmedEvent(makeEvent({ lifecycleState: 'DETECTED' }), 1000)).toEqual([]);

    // Matches initial targetCount = 3
    const hit1 = mgr.handleConfirmedEvent(makeEvent({ fingerCount: 3 }), 1000);
    expect(hit1.length).toBe(1);
    expect(hit1[0]?.score).toBe(1);
    expect(hit1[0]?.targetCount).toBe(4);

    // Suppressed during 1000ms cooldown
    expect(mgr.handleConfirmedEvent(makeEvent({ fingerCount: 4 }), 1500)).toEqual([]);

    mgr.start('movement-zone-challenge');
    expect(mgr.stopAll()).toBe(2);
    expect(mgr.getStates().every((s) => s.active === false)).toBe(true);
  });
});
