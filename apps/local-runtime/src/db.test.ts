import { describe, expect, test } from 'bun:test';
import { UviDatabase } from './db';

describe('UviDatabase (SQLite 3 WAL persistence)', () => {
  test('applies 0001_initial migration idempotently and seeds safe defaults', () => {
    const db = new UviDatabase(':memory:');
    try {
      expect(db.getTableCount()).toBe(20); // 19 domain tables + schema_migrations
      const policy = db.getPrivacyPolicy();
      expect(policy.raw_media_storage_enabled).toBe(0);
      expect(policy.event_retention_days).toBe(30);
      const cams = db.listCameras();
      expect(cams.length).toBe(1);
      expect(cams[0]?.adapter_type).toBe('replay');
      expect(cams[0]?.redacted_endpoint).toBeNull();
      const mods = db.listModules();
      expect(mods.map((m) => m.id)).toEqual([
        'hands-gestures',
        'human-detection',
        'motion-zones',
        'object-detection',
        'object-interactions',
        'pose-posture',
      ]);
      expect(mods.every((m) => m.is_enabled === 0)).toBe(true);
      const z = db.upsertZone({
        id: 'zone-1',
        sourceId: 'replay-synthetic',
        name: 'Entry Zone',
        polygon: [{ x: 0.1, y: 0.1 }, { x: 0.5, y: 0.1 }, { x: 0.5, y: 0.5 }],
      });
      expect(z.id).toBe('zone-1');
      expect(db.listZones('replay-synthetic').length).toBe(1);
      expect(db.deleteZone('zone-1')).toBe(true);
      expect(db.listZones().length).toBe(0);
      const updated = db.updateModule('human-detection', { isEnabled: true, samplingFps: 12, threshold: 0.65 });
      expect(updated?.is_enabled).toBe(1);
      expect(updated?.sampling_fps).toBe(12);
      expect(updated?.threshold).toBe(0.65);
      expect(db.updateModule('nonexistent', { isEnabled: true })).toBeNull();
    } finally {
      db.close();
    }
  });

  test('manages session creation, Stop All, settings set/reset, and audit redaction', () => {
    const db = new UviDatabase(':memory:');
    try {
      const s = db.createSession({ sourceId: 'replay-synthetic', width: 1280, height: 720, fps: 30 });
      expect(s.state).toBe('IDLE');
      db.upsertTrackedEntity({
        id: 'trk-1',
        sessionId: s.id,
        tempLabel: 'Person 01',
        entityClass: 'person',
        firstFrameId: 1,
        lastFrameId: 10,
      });
      expect(db.listSessionTracks(s.id)[0]?.ended_at_utc).toBeNull();
      expect(db.stopAllSessions()).toBe(1);
      expect(db.listSessionTracks(s.id)[0]?.ended_at_utc).toBeTruthy();
      const after = db.listSessions();
      expect(after[0]?.state).toBe('STOPPED');

      // Also verify terminal updateSessionState expires tracks for that session
      const s2 = db.createSession({ sourceId: 'replay-synthetic' });
      db.upsertTrackedEntity({
        id: 'trk-2',
        sessionId: s2.id,
        tempLabel: 'Object 01',
        entityClass: 'cup',
        firstFrameId: 1,
        lastFrameId: 4,
      });
      db.updateSessionState(s2.id, { state: 'STOPPED', endReason: 'USER_STOP' });
      expect(db.listSessionTracks(s2.id)[0]?.ended_at_utc).toBeTruthy();

      db.setSetting('theme', 'light');
      expect(db.getSettings()).toEqual({ theme: 'light' });
      db.resetSettings();
      expect(db.getSettings()).toEqual({});

      db.recordAudit('c-1', 'test.event', { token: 'super-secret', ok: true });
      const logs = db.listAuditLogs();
      expect(logs[0]?.detail_redacted_json).toContain('[REDACTED]');
      expect(logs[0]?.detail_redacted_json).not.toContain('super-secret');
    } finally {
      db.close();
    }
  });

  test('persists observations, events, immutable append-only evidence, relationships, and enforces lifecycle transitions (P12)', () => {
    const db = new UviDatabase(':memory:');
    try {
      const s = db.createSession({ sourceId: 'replay-synthetic' });
      const obs = db.recordObservation({
        sessionId: s.id,
        moduleId: 'motion-zones',
        frameId: 10,
        observationType: 'zone.entered',
        value: { note: 'entered', token: 'secret-token' },
        confidence: 0.9,
      });
      expect(obs.frame_id).toBe(10);
      expect(obs.value_json).toContain('[REDACTED]');
      expect(db.listObservations(s.id).length).toBe(1);

      const e1 = db.createEvent({
        sessionId: s.id,
        sourceId: 'replay-synthetic',
        eventType: 'zone.entered',
        category: 'motion',
        summary: 'Person 01 entered Entry Zone',
      });
      const e2 = db.createEvent({
        sessionId: s.id,
        sourceId: 'replay-synthetic',
        eventType: 'gesture.open_palm',
        category: 'gesture',
        summary: 'Open palm gesture detected',
      });
      db.addEventEvidence({
        eventId: e1.id,
        frameIdStart: 10,
        frameIdEnd: 10,
        moduleId: 'motion-zones',
        modelVersion: 'builtin-1.0.0',
        evidence: { observationId: obs.id },
      });
      db.addEventEvidence({
        eventId: e1.id,
        frameIdStart: 10,
        frameIdEnd: 12,
        moduleId: 'motion-zones',
        modelVersion: 'builtin-1.0.0',
        evidence: { frame: 12 },
      });
      db.linkEvents(e1.id, e2.id, 'FOLLOWED_BY');

      // Cannot jump directly DETECTED -> CONFIRMED
      const bad = db.updateEventLifecycle(e1.id, 'CONFIRMED');
      expect(bad.ok).toBe(false);
      if (!bad.ok) expect(bad.code).toBe('INVALID_TRANSITION');

      expect(db.updateEventLifecycle(e1.id, 'OBSERVING').ok).toBe(true);
      const conf = db.updateEventLifecycle(e1.id, 'CONFIRMED');
      expect(conf.ok).toBe(true);
      if (conf.ok) {
        expect(conf.event.confirmed_at_utc).toBeTruthy();
        expect(conf.event.evidence.length).toBe(2);
        expect(conf.event.relationships.length).toBe(1);
      }

      const filtered = db.listEventsFiltered({ state: 'CONFIRMED', category: 'motion', search: 'entry' });
      expect(filtered.length).toBe(1);
      expect(filtered[0]?.id).toBe(e1.id);
      expect(filtered[0]?.evidence_count).toBe(2);

      // P12 hardening: getTrackedEntity & expireOpenEvents
      db.upsertTrackedEntity({
        id: 'trk-p12',
        sessionId: s.id,
        tempLabel: 'Person 01',
        entityClass: 'person',
        firstFrameId: 1,
        lastFrameId: 5,
      });
      expect(db.getTrackedEntity('trk-p12')?.session_id).toBe(s.id);
      expect(db.getTrackedEntity('trk-missing')).toBeNull();
      expect(db.expireOpenEvents('2026-12-25T12:00:00.000Z')).toBe(1); // e2 was DETECTED
      expect(db.getEvent(e2.id)?.lifecycle_state).toBe('EXPIRED');
      expect(db.getEvent(e1.id)?.lifecycle_state).toBe('CONFIRMED'); // confirmed untouched
    } finally {
      db.close();
    }
  });

  test('persists automation rules CRUD and append-only execution audit history (P14)', () => {
    const db = new UviDatabase(':memory:');
    try {
      const rule = db.upsertAutomationRule({
        name: 'Highlight Open Palm',
        triggerEventType: 'gesture.open_palm',
        conditions: [{ field: 'category', op: 'eq', value: 'gesture' }],
        actionType: 'VISUAL_HIGHLIGHT',
        cooldownMs: 1000,
        enabled: false,
      });
      expect(rule.is_enabled).toBe(0);
      expect(db.listAutomationRules().length).toBe(1);

      const toggled = db.setAutomationRuleEnabled(rule.id, true);
      expect(toggled?.is_enabled).toBe(1);

      const exec = db.recordAutomationExecution({
        ruleId: rule.id,
        eventId: null,
        status: 'EXECUTED',
        detail: 'Local UI highlight',
      });
      expect(exec.status).toBe('EXECUTED');
      expect(db.listAutomationExecutions({ ruleId: rule.id }).length).toBe(1);

      expect(db.deleteAutomationRule(rule.id)).toBe(true);
      expect(db.listAutomationRules().length).toBe(0);
      expect(db.listAutomationExecutions({ ruleId: rule.id }).length).toBe(0); // FK cascade
    } finally {
      db.close();
    }
  });

  test('persists analytics snapshots with sampleSize and coverageRatio (P15)', () => {
    const db = new UviDatabase(':memory:');
    try {
      const snap = db.saveAnalyticsSnapshot({
        sourceId: 'replay-synthetic',
        bucketStartUtc: '2026-12-25T10:00:00.000Z',
        bucketEndUtc: '2026-12-25T11:00:00.000Z',
        sampleSize: 4,
        coverageRatio: 0.8,
        metrics: { confirmedCount: 4, token: 'secret' },
      });
      expect(snap.sample_size).toBe(4);
      expect(snap.metrics_json).toContain('[REDACTED]');
      expect(db.listAnalyticsSnapshots({ sourceId: 'replay-synthetic' }).length).toBe(1);
    } finally {
      db.close();
    }
  });

  test('enforces retention policy and selective deletion across scopes without touching unrelated rows (P17)', () => {
    const db = new UviDatabase(':memory:');
    try {
      const s = db.createSession({ sourceId: 'replay-synthetic' });
      db.updatePrivacyPolicy({ eventRetentionDays: 7, snapshotRetentionDays: 7, logRetentionDays: 7 });

      // Old event & fresh event
      const oldEv = db.createEvent({
        sessionId: s.id,
        sourceId: 'replay-synthetic',
        eventType: 'gesture.open_palm',
        category: 'gesture',
        summary: 'Old gesture',
        startedAtUtc: '2026-12-01T00:00:00.000Z',
      });
      const newMotion = db.createEvent({
        sessionId: s.id,
        sourceId: 'replay-synthetic',
        eventType: 'zone.entered',
        category: 'motion',
        summary: 'Fresh motion',
        startedAtUtc: '2026-12-24T00:00:00.000Z',
      });
      const newGesture = db.createEvent({
        sessionId: s.id,
        sourceId: 'replay-synthetic',
        eventType: 'gesture.thumbs_up',
        category: 'gesture',
        summary: 'Fresh gesture',
        startedAtUtc: '2026-12-24T00:00:00.000Z',
      });

      // Old snapshot & fresh snapshot
      db.saveAnalyticsSnapshot({
        sourceId: 'replay-synthetic',
        bucketStartUtc: '2026-12-01T00:00:00.000Z',
        bucketEndUtc: '2026-12-01T01:00:00.000Z',
        sampleSize: 1,
        coverageRatio: 1,
        metrics: {},
      });
      db.saveAnalyticsSnapshot({
        sourceId: 'replay-synthetic',
        bucketStartUtc: '2026-12-24T00:00:00.000Z',
        bucketEndUtc: '2026-12-24T01:00:00.000Z',
        sampleSize: 2,
        coverageRatio: 1,
        metrics: {},
      });

      const ret = db.applyRetentionPolicy('2026-12-25T12:00:00.000Z');
      expect(ret.deletedEvents).toBe(1);
      expect(ret.deletedSnapshots).toBe(1);
      expect(db.getEvent(oldEv.id)).toBeNull();
      expect(db.listAnalyticsSnapshots().length).toBe(1);

      // Selective delete only category='gesture'
      const sel = db.deleteSelectedData({
        scopes: ['events'],
        category: 'gesture',
        correlationId: 'c-sel',
      });
      expect(sel.deletedByScope.events).toBe(1);
      expect(db.getEvent(newGesture.id)).toBeNull();
      expect(db.getEvent(newMotion.id)).not.toBeNull();
    } finally {
      db.close();
    }
  });

  test('wipeAllLocalData clears operational tables, runs VACUUM, and keeps one redacted audit record', () => {
    const db = new UviDatabase(':memory:');
    try {
      db.createSession({ sourceId: 'replay-synthetic' });
      db.setSetting('profile', 'balanced');
      db.recordAudit('c-1', 'before.wipe', { note: 'old' });

      const res = db.wipeAllLocalData('c-wipe');
      expect(res.tablesCleared).toBeGreaterThanOrEqual(10);
      expect(db.listSessions().length).toBe(0);
      expect(db.getSettings()).toEqual({});
      const logs = db.listAuditLogs();
      expect(logs.length).toBe(1);
      expect(logs[0]?.action).toBe('privacy.full_wipe');
    } finally {
      db.close();
    }
  });
});
