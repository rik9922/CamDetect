import { Database } from 'bun:sqlite';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { redactValue } from '@uvi/utilities';
import { CONTRACT_VERSION, type CameraSessionState, type ZonePolygon } from '@uvi/contracts';

const DEFAULT_MIGRATION_PATH = resolve(
  import.meta.dir,
  '../../../infrastructure/database/migrations/0001_initial.sql'
);

export interface CameraSourceRow {
  id: string;
  name: string;
  adapter_type: 'browser' | 'usb' | 'rtsp' | 'replay';
  is_enabled: number;
  created_at_utc: string;
  updated_at_utc: string;
}

export interface CameraSessionRow {
  id: string;
  source_id: string;
  profile_id: string | null;
  state: string;
  negotiated_width: number | null;
  negotiated_height: number | null;
  negotiated_fps: number | null;
  started_at_utc: string;
  ended_at_utc: string | null;
  end_reason: string | null;
}

export interface PrivacyPolicyRow {
  id: string;
  raw_media_storage_enabled: number;
  event_retention_days: number;
  snapshot_retention_days: number;
  log_retention_days: number;
  updated_at_utc: string;
}

export interface AuditLogRow {
  id: string;
  correlation_id: string;
  action: string;
  detail_redacted_json: string;
  created_at_utc: string;
}

export interface ProcessingProfileRow {
  id: string;
  name: string;
  target_analysis_fps: number;
  max_queue_depth: number;
  enabled_modules_json: string;
  is_default: number;
  updated_at_utc: string;
}

export interface IntelligenceModuleRow {
  id: string;
  name: string;
  category: string;
  model_version_id: string | null;
  is_enabled: number;
  sampling_fps: number;
  threshold: number | null;
  limitations: string;
}

export interface TrackedEntityRow {
  id: string;
  session_id: string;
  temp_label: string;
  entity_class: string;
  first_frame_id: number;
  last_frame_id: number;
  started_at_utc: string;
  ended_at_utc: string | null;
}

export interface ZoneRow {
  id: string;
  source_id: string;
  name: string;
  polygon_norm_json: string;
  created_at_utc: string;
}

export class UviDatabase {
  public readonly db: Database;

  constructor(dbPath = ':memory:', migrationPath = DEFAULT_MIGRATION_PATH) {
    this.db = new Database(dbPath, { create: true });
    this.db.run('PRAGMA journal_mode = WAL;');
    this.db.run('PRAGMA foreign_keys = ON;');
    this.migrate(migrationPath);
    this.seedDefaults();
  }

  private migrate(migrationPath: string): void {
    this.db.run(
      'CREATE TABLE IF NOT EXISTS schema_migrations (version TEXT PRIMARY KEY, applied_at_utc TEXT NOT NULL)'
    );
    const exists = this.db
      .query('SELECT version FROM schema_migrations WHERE version = ?')
      .get('0001_initial');
    if (exists) return;

    const sql = readFileSync(migrationPath, 'utf8');
    this.db.transaction(() => {
      this.db.run(sql);
      this.db
        .query('INSERT INTO schema_migrations (version, applied_at_utc) VALUES (?, ?)')
        .run('0001_initial', new Date().toISOString());
    })();
  }

  private seedDefaults(): void {
    const now = new Date().toISOString();

    this.db
      .query(
        `INSERT OR IGNORE INTO privacy_policies
         (id, raw_media_storage_enabled, event_retention_days, snapshot_retention_days, log_retention_days, updated_at_utc)
         VALUES ('default', 0, 30, 7, 14, ?)`
      )
      .run(now);

    this.db
      .query(
        `INSERT OR IGNORE INTO processing_profiles
         (id, name, target_analysis_fps, max_queue_depth, enabled_modules_json, is_default, updated_at_utc)
         VALUES ('balanced', 'Balanced', 12, 4, '[]', 1, ?)`
      )
      .run(now);

    this.db
      .query(
        `INSERT OR IGNORE INTO processing_profiles
         (id, name, target_analysis_fps, max_queue_depth, enabled_modules_json, is_default, updated_at_utc)
         VALUES ('low-resource', 'Low Resource', 6, 2, '[]', 0, ?)`
      )
      .run(now);

    this.db
      .query(
        `INSERT OR IGNORE INTO processing_profiles
         (id, name, target_analysis_fps, max_queue_depth, enabled_modules_json, is_default, updated_at_utc)
         VALUES ('high-detail', 'High Detail (Gated)', 24, 4, '[]', 0, ?)`
      )
      .run(now);

    this.db
      .query(
        `INSERT OR IGNORE INTO camera_sources
         (id, name, adapter_type, device_key, is_enabled, redacted_endpoint, created_at_utc, updated_at_utc)
         VALUES ('replay-synthetic', 'Synthetic Test Clip (Replay — not LIVE)', 'replay', 'synthetic_test_clip.mp4', 1, NULL, ?, ?)`
      )
      .run(now, now);

    this.db
      .query(
        `INSERT OR IGNORE INTO intelligence_modules
         (id, name, category, model_version_id, is_enabled, sampling_fps, threshold, limitations)
         VALUES ('human-detection', 'Human Detection', 'human', NULL, 0, 10, 0.5,
                 'Detects person bounding boxes only; no identity, age, gender, or emotion inference. Requires an approved local detection model.')`
      )
      .run();

    this.db
      .query(
        `INSERT OR IGNORE INTO intelligence_modules
         (id, name, category, model_version_id, is_enabled, sampling_fps, threshold, limitations)
         VALUES ('object-detection', 'Common Object Detection', 'objects', NULL, 0, 10, 0.5,
                 'Detects selected common indoor/workspace objects; performance degrades under low light or heavy occlusion. Requires an approved local detection model.')`
      )
      .run();

    this.db
      .query(
        `INSERT OR IGNORE INTO intelligence_modules
         (id, name, category, model_version_id, is_enabled, sampling_fps, threshold, limitations)
         VALUES ('hands-gestures', 'Hands & Gestures', 'hands', NULL, 0, 12, 0.5,
                 'Extracts 21-point hand landmarks, finger count, and observable gestures; accuracy drops under fast motion blur or self-occlusion. Requires an approved local hand-landmarker model.')`
      )
      .run();

    this.db
      .query(
        `INSERT OR IGNORE INTO intelligence_modules
         (id, name, category, model_version_id, is_enabled, sampling_fps, threshold, limitations)
         VALUES ('pose-posture', 'Pose & Posture', 'pose', NULL, 0, 10, 0.5,
                 'Extracts body pose keypoints and observable posture states (e.g. sitting-like, standing-like). Not a medical diagnosis or fall-safety guarantee; accuracy drops under occlusion. Requires an approved local pose model.')`
      )
      .run();

    this.db
      .query(
        `INSERT OR IGNORE INTO intelligence_modules
         (id, name, category, model_version_id, is_enabled, sampling_fps, threshold, limitations)
         VALUES ('motion-zones', 'Motion & Zone Analysis', 'motion', NULL, 0, 10, 0.02,
                 'Computes normalized movement direction and polygon zone crossings. Physical speed and distance are never reported without explicit spatial calibration.')`
      )
      .run();

    this.db
      .query(
        `INSERT OR IGNORE INTO intelligence_modules
         (id, name, category, model_version_id, is_enabled, sampling_fps, threshold, limitations)
         VALUES ('object-interactions', 'Object & Hand Interactions', 'interactions', NULL, 0, 10, 0.08,
                 'Tracks object-zone occupancy and 2D hand-to-object proximity with temporal hold. Cannot confirm physical contact, grasping, or user intent.')`
      )
      .run();
  }

  listCameras(): CameraSourceRow[] {
    return this.db
      .query('SELECT id, name, adapter_type, is_enabled, created_at_utc, updated_at_utc FROM camera_sources ORDER BY id')
      .all() as CameraSourceRow[];
  }

  getCamera(id: string): CameraSourceRow | null {
    return (
      (this.db
        .query('SELECT id, name, adapter_type, is_enabled, created_at_utc, updated_at_utc FROM camera_sources WHERE id = ?')
        .get(id) as CameraSourceRow | null) ?? null
    );
  }

  upsertCamera(input: {
    id: string;
    name: string;
    adapterType: 'browser' | 'usb' | 'rtsp' | 'replay';
    deviceKey?: string | null;
    isEnabled?: boolean;
  }): CameraSourceRow {
    const now = new Date().toISOString();
    const isEnabled = input.isEnabled === false ? 0 : 1;
    this.db
      .query(
        `INSERT INTO camera_sources
         (id, name, adapter_type, device_key, is_enabled, redacted_endpoint, created_at_utc, updated_at_utc)
         VALUES (?, ?, ?, ?, ?, NULL, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           name = excluded.name,
           adapter_type = excluded.adapter_type,
           device_key = excluded.device_key,
           is_enabled = excluded.is_enabled,
           updated_at_utc = excluded.updated_at_utc`
      )
      .run(input.id, input.name, input.adapterType, input.deviceKey ?? null, isEnabled, now, now);
    return this.getCamera(input.id)!;
  }

  getSession(id: string): CameraSessionRow | null {
    return (this.db.query('SELECT * FROM camera_sessions WHERE id = ?').get(id) as CameraSessionRow | null) ?? null;
  }

  updateSessionState(
    sessionId: string,
    patch: {
      state: CameraSessionState;
      width?: number | null;
      height?: number | null;
      fps?: number | null;
      endReason?: string | null;
    }
  ): CameraSessionRow | null {
    const existing = this.getSession(sessionId);
    if (!existing) return null;
    const isTerminal =
      patch.state === 'STOPPED' || patch.state === 'PERMISSION_DENIED' || patch.state === 'ERROR';
    const endedAt = isTerminal ? (existing.ended_at_utc ?? new Date().toISOString()) : null;
    const endReason = patch.endReason !== undefined ? patch.endReason : isTerminal ? existing.end_reason : null;
    this.db.transaction(() => {
      this.db
        .query(
          `UPDATE camera_sessions
           SET state = ?,
               negotiated_width = ?,
               negotiated_height = ?,
               negotiated_fps = ?,
               ended_at_utc = ?,
               end_reason = ?
           WHERE id = ?`
        )
        .run(
          patch.state,
          patch.width !== undefined ? patch.width : existing.negotiated_width,
          patch.height !== undefined ? patch.height : existing.negotiated_height,
          patch.fps !== undefined ? patch.fps : existing.negotiated_fps,
          endedAt,
          endReason,
          sessionId
        );
      if (isTerminal) {
        this.expireSessionTracks(sessionId, endedAt ?? new Date().toISOString());
      }
    })();
    return this.getSession(sessionId);
  }

  listSessions(): CameraSessionRow[] {
    return this.db
      .query('SELECT * FROM camera_sessions ORDER BY started_at_utc DESC LIMIT 100')
      .all() as CameraSessionRow[];
  }

  createSession(input: { sourceId: string; profileId?: string; width?: number; height?: number; fps?: number }): CameraSessionRow {
    const id = `sess_${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    const state = 'IDLE';
    this.db
      .query(
        `INSERT INTO camera_sessions
         (id, source_id, profile_id, state, negotiated_width, negotiated_height, negotiated_fps, started_at_utc)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        input.sourceId,
        input.profileId ?? 'balanced',
        state,
        input.width ?? null,
        input.height ?? null,
        input.fps ?? null,
        now
      );
    return this.db.query('SELECT * FROM camera_sessions WHERE id = ?').get(id) as CameraSessionRow;
  }

  stopAllSessions(reason = 'USER_STOP_ALL'): number {
    const now = new Date().toISOString();
    let changes = 0;
    this.db.transaction(() => {
      const res = this.db
        .query(
          `UPDATE camera_sessions
           SET state = 'STOPPED', ended_at_utc = ?, end_reason = ?
           WHERE state NOT IN ('STOPPED', 'ERROR', 'PERMISSION_DENIED')`
        )
        .run(now, reason);
      changes = res.changes;
      this.db
        .query('UPDATE tracked_entities SET ended_at_utc = ? WHERE ended_at_utc IS NULL')
        .run(now);
    })();
    return changes;
  }

  upsertTrackedEntity(input: {
    id: string;
    sessionId: string;
    tempLabel: string;
    entityClass: string;
    firstFrameId: number;
    lastFrameId: number;
  }): TrackedEntityRow {
    const now = new Date().toISOString();
    this.db
      .query(
        `INSERT INTO tracked_entities
         (id, session_id, temp_label, entity_class, first_frame_id, last_frame_id, started_at_utc, ended_at_utc)
         VALUES (?, ?, ?, ?, ?, ?, ?, NULL)
         ON CONFLICT(id) DO UPDATE SET
           last_frame_id = excluded.last_frame_id`
      )
      .run(input.id, input.sessionId, input.tempLabel, input.entityClass, input.firstFrameId, input.lastFrameId, now);
    return this.db.query('SELECT * FROM tracked_entities WHERE id = ?').get(input.id) as TrackedEntityRow;
  }

  listSessionTracks(sessionId: string): TrackedEntityRow[] {
    return this.db
      .query('SELECT * FROM tracked_entities WHERE session_id = ? ORDER BY started_at_utc ASC, id ASC')
      .all(sessionId) as TrackedEntityRow[];
  }

  expireSessionTracks(sessionId: string, nowUtc = new Date().toISOString()): number {
    const res = this.db
      .query('UPDATE tracked_entities SET ended_at_utc = ? WHERE session_id = ? AND ended_at_utc IS NULL')
      .run(nowUtc, sessionId);
    return res.changes;
  }

  listZones(sourceId?: string): ZoneRow[] {
    if (sourceId) {
      return this.db
        .query('SELECT * FROM zones WHERE source_id = ? ORDER BY id ASC')
        .all(sourceId) as ZoneRow[];
    }
    return this.db.query('SELECT * FROM zones ORDER BY id ASC').all() as ZoneRow[];
  }

  getZone(id: string): ZoneRow | null {
    return (this.db.query('SELECT * FROM zones WHERE id = ?').get(id) as ZoneRow | null) ?? null;
  }

  upsertZone(input: ZonePolygon): ZoneRow {
    const now = new Date().toISOString();
    this.db
      .query(
        `INSERT INTO zones (id, source_id, name, polygon_norm_json, created_at_utc)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           source_id = excluded.source_id,
           name = excluded.name,
           polygon_norm_json = excluded.polygon_norm_json`
      )
      .run(input.id, input.sourceId, input.name, JSON.stringify(input.polygon), now);
    return this.getZone(input.id)!;
  }

  deleteZone(id: string): boolean {
    return this.db.query('DELETE FROM zones WHERE id = ?').run(id).changes > 0;
  }

  listEvents(limit = 50): Array<Record<string, unknown>> {
    return this.db
      .query('SELECT * FROM events ORDER BY started_at_utc DESC LIMIT ?')
      .all(Math.max(1, Math.min(limit, 500))) as Array<Record<string, unknown>>;
  }

  listModules(): IntelligenceModuleRow[] {
    return this.db
      .query('SELECT * FROM intelligence_modules ORDER BY id')
      .all() as IntelligenceModuleRow[];
  }

  getModule(id: string): IntelligenceModuleRow | null {
    return (
      (this.db
        .query('SELECT * FROM intelligence_modules WHERE id = ?')
        .get(id) as IntelligenceModuleRow | null) ?? null
    );
  }

  updateModule(
    id: string,
    patch: { isEnabled?: boolean; samplingFps?: number; threshold?: number }
  ): IntelligenceModuleRow | null {
    const existing = this.getModule(id);
    if (!existing) return null;
    this.db
      .query(
        `UPDATE intelligence_modules
         SET is_enabled = ?,
             sampling_fps = ?,
             threshold = ?
         WHERE id = ?`
      )
      .run(
        patch.isEnabled === undefined ? existing.is_enabled : patch.isEnabled ? 1 : 0,
        patch.samplingFps ?? existing.sampling_fps,
        patch.threshold ?? existing.threshold,
        id
      );
    return this.getModule(id);
  }

  listProfiles(): ProcessingProfileRow[] {
    return this.db
      .query('SELECT * FROM processing_profiles ORDER BY target_analysis_fps ASC')
      .all() as ProcessingProfileRow[];
  }

  getProfile(id: string): ProcessingProfileRow | null {
    return (
      (this.db.query('SELECT * FROM processing_profiles WHERE id = ?').get(id) as ProcessingProfileRow | null) ?? null
    );
  }

  getActiveProfile(): ProcessingProfileRow | null {
    return (
      (this.db
        .query('SELECT * FROM processing_profiles WHERE is_default = 1 ORDER BY id LIMIT 1')
        .get() as ProcessingProfileRow | null) ?? this.getProfile('balanced')
    );
  }

  setActiveProfile(id: string): ProcessingProfileRow | null {
    const existing = this.getProfile(id);
    if (!existing) return null;
    const now = new Date().toISOString();
    this.db.transaction(() => {
      this.db
        .query(
          `UPDATE processing_profiles
           SET is_default = CASE WHEN id = ? THEN 1 ELSE 0 END,
               updated_at_utc = ?`
        )
        .run(id, now);
    })();
    return this.getProfile(id);
  }

  getPrivacyPolicy(): PrivacyPolicyRow {
    return this.db.query("SELECT * FROM privacy_policies WHERE id = 'default'").get() as PrivacyPolicyRow;
  }

  updatePrivacyPolicy(patch: {
    eventRetentionDays?: number;
    snapshotRetentionDays?: number;
    logRetentionDays?: number;
    rawMediaStorageEnabled?: boolean;
  }): PrivacyPolicyRow {
    const cur = this.getPrivacyPolicy();
    const now = new Date().toISOString();
    this.db
      .query(
        `UPDATE privacy_policies
         SET raw_media_storage_enabled = ?,
             event_retention_days = ?,
             snapshot_retention_days = ?,
             log_retention_days = ?,
             updated_at_utc = ?
         WHERE id = 'default'`
      )
      .run(
        patch.rawMediaStorageEnabled === undefined ? cur.raw_media_storage_enabled : patch.rawMediaStorageEnabled ? 1 : 0,
        patch.eventRetentionDays ?? cur.event_retention_days,
        patch.snapshotRetentionDays ?? cur.snapshot_retention_days,
        patch.logRetentionDays ?? cur.log_retention_days,
        now
      );
    return this.getPrivacyPolicy();
  }

  getSettings(): Record<string, unknown> {
    const rows = this.db
      .query('SELECT key, value_json FROM user_settings ORDER BY key')
      .all() as Array<{ key: string; value_json: string }>;
    const out: Record<string, unknown> = {};
    for (const r of rows) {
      out[r.key] = JSON.parse(r.value_json);
    }
    return out;
  }

  setSetting(key: string, value: unknown): void {
    const now = new Date().toISOString();
    this.db
      .query(
        `INSERT INTO user_settings (key, value_json, updated_at_utc)
         VALUES (?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at_utc = excluded.updated_at_utc`
      )
      .run(key, JSON.stringify(redactValue(value)), now);
  }

  resetSettings(): void {
    this.db.run('DELETE FROM user_settings');
  }

  recordAudit(correlationId: string, action: string, detail: Record<string, unknown> = {}): AuditLogRow {
    const id = `aud_${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    const redacted = JSON.stringify(redactValue({ ...detail, contractVersion: CONTRACT_VERSION }));
    this.db
      .query(
        'INSERT INTO audit_logs (id, correlation_id, action, detail_redacted_json, created_at_utc) VALUES (?, ?, ?, ?, ?)'
      )
      .run(id, correlationId, action, redacted, now);
    return this.db.query('SELECT * FROM audit_logs WHERE id = ?').get(id) as AuditLogRow;
  }

  listAuditLogs(limit = 50): AuditLogRow[] {
    return this.db
      .query('SELECT * FROM audit_logs ORDER BY created_at_utc DESC LIMIT ?')
      .all(Math.max(1, Math.min(limit, 500))) as AuditLogRow[];
  }

  wipeAllLocalData(correlationId: string): { tablesCleared: number } {
    const operationalTables = [
      'automation_executions',
      'automation_rules',
      'event_relationships',
      'event_evidence',
      'events',
      'visual_observations',
      'tracked_entities',
      'analytics_snapshots',
      'camera_sessions',
      'user_settings',
      'audit_logs',
    ];
    this.db.transaction(() => {
      for (const tbl of operationalTables) {
        this.db.run(`DELETE FROM ${tbl}`);
      }
      this.recordAudit(correlationId, 'privacy.full_wipe', { tablesCleared: operationalTables.length });
    })();
    this.db.run('VACUUM;');
    return { tablesCleared: operationalTables.length };
  }

  getTableCount(): number {
    const row = this.db
      .query("SELECT COUNT(*) as cnt FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
      .get() as { cnt: number };
    return row.cnt;
  }

  close(): void {
    this.db.close();
  }
}

export function getDefaultDbPath(dataDir: string): string {
  return join(dataDir, 'uvi.sqlite');
}
