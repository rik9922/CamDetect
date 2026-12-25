import type { ExperienceDefinition, ExperienceRuntimeState } from '@uvi/contracts';
import { matchesTrigger, type AutomationEventInput } from './automations';

export const EXPERIENCE_CATALOG: readonly ExperienceDefinition[] = [
  {
    id: 'gesture-reaction',
    name: 'Gesture Reaction Studio',
    category: 'gesture',
    description: 'Opt-in visual confirmation chime/badge whenever a confirmed gesture event occurs.',
    requiredModule: 'hands-gestures',
    triggerEventTypes: ['gesture.*'],
    cooldownMs: 1000,
    optInDefault: false,
  },
  {
    id: 'finger-count-challenge',
    name: 'Finger Count Challenge',
    category: 'challenge',
    description: 'Opt-in interactive counting challenge triggered only by confirmed hand gesture events.',
    requiredModule: 'hands-gestures',
    triggerEventTypes: ['gesture.*'],
    cooldownMs: 1000,
    optInDefault: false,
  },
  {
    id: 'movement-zone-challenge',
    name: 'Movement & Zone Challenge',
    category: 'motion',
    description: 'Opt-in activity counter reacting to confirmed zone-entry and motion events.',
    requiredModule: 'motion-zones',
    triggerEventTypes: ['zone.entered', 'motion.*'],
    cooldownMs: 1500,
    optInDefault: false,
  },
];

export class ExperienceManager {
  private readonly defsById = new Map<string, ExperienceDefinition>();
  private readonly statesById = new Map<string, ExperienceRuntimeState>();
  private readonly lastTriggerMs = new Map<string, number>();

  constructor(catalog: readonly ExperienceDefinition[] = EXPERIENCE_CATALOG) {
    for (const def of catalog) {
      this.defsById.set(def.id, { ...def, triggerEventTypes: [...def.triggerEventTypes] });
      this.statesById.set(def.id, {
        id: def.id,
        active: false,
        score: 0,
        triggerCount: 0,
        ...(def.id === 'finger-count-challenge' ? { targetCount: 3 } : {}),
        lastFeedback: null,
        lastTriggeredAtUtc: null,
        startedAtUtc: null,
      });
    }
  }

  listCatalog(): ExperienceDefinition[] {
    return [...this.defsById.values()].map((d) => ({ ...d, triggerEventTypes: [...d.triggerEventTypes] }));
  }

  getStates(): ExperienceRuntimeState[] {
    return [...this.statesById.values()].map((s) => ({ ...s }));
  }

  getState(id: string): ExperienceRuntimeState | null {
    const s = this.statesById.get(id);
    return s ? { ...s } : null;
  }

  start(id: string, nowUtc = new Date().toISOString()): ExperienceRuntimeState {
    const def = this.defsById.get(id);
    if (!def) throw new Error(`Unknown experience "${id}"`);
    const state: ExperienceRuntimeState = {
      id: def.id,
      active: true,
      score: 0,
      triggerCount: 0,
      ...(def.id === 'finger-count-challenge' ? { targetCount: 3 } : {}),
      lastFeedback: `Started ${def.name} (awaiting confirmed events).`,
      lastTriggeredAtUtc: null,
      startedAtUtc: nowUtc,
    };
    this.statesById.set(id, state);
    this.lastTriggerMs.delete(id);
    return { ...state };
  }

  stop(id: string): ExperienceRuntimeState {
    const cur = this.statesById.get(id);
    if (!cur) throw new Error(`Unknown experience "${id}"`);
    cur.active = false;
    cur.lastFeedback = 'Stopped immediately by user.';
    return { ...cur };
  }

  stopAll(): number {
    let stopped = 0;
    for (const st of this.statesById.values()) {
      if (st.active) {
        st.active = false;
        st.lastFeedback = 'Stopped by Stop All.';
        stopped += 1;
      }
    }
    return stopped;
  }

  handleConfirmedEvent(
    event: AutomationEventInput,
    nowMs = Date.now(),
    nowUtc = new Date().toISOString()
  ): ExperienceRuntimeState[] {
    if (event.lifecycleState !== 'CONFIRMED') return [];
    const updated: ExperienceRuntimeState[] = [];

    for (const def of this.defsById.values()) {
      const st = this.statesById.get(def.id)!;
      if (!st.active) continue;
      if (!def.triggerEventTypes.some((pat) => matchesTrigger(pat, event.eventType))) continue;

      const prevMs = this.lastTriggerMs.get(def.id);
      if (prevMs !== undefined && nowMs - prevMs >= 0 && nowMs - prevMs < def.cooldownMs) {
        continue;
      }

      this.lastTriggerMs.set(def.id, nowMs);
      st.triggerCount += 1;
      st.lastTriggeredAtUtc = nowUtc;

      if (def.id === 'finger-count-challenge') {
        const matchedTarget =
          typeof event.fingerCount === 'number' &&
          typeof st.targetCount === 'number' &&
          event.fingerCount === st.targetCount;
        if (matchedTarget) {
          st.score += 1;
          st.targetCount = ((st.targetCount ?? 3) % 5) + 1;
          st.lastFeedback = `Matched ${event.fingerCount} fingers! Next target: ${st.targetCount}.`;
        } else {
          st.lastFeedback = `Observed confirmed gesture (${event.summary}). Target: ${st.targetCount ?? 3} fingers.`;
        }
      } else {
        st.score += 1;
        st.lastFeedback = `Reacted to confirmed event: ${event.summary}`;
      }

      updated.push({ ...st });
    }
    return updated;
  }
}
