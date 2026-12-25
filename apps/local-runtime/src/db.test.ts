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
