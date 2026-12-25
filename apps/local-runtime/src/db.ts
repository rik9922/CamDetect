import { Database } from 'bun:sqlite';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { redactValue } from '@uvi/utilities';
import {
  CONTRACT_VERSION,
  isValidEventTransition,
  type AutomationExecutionStatus,
  type CameraSessionState,
  type EventLifecycleState,
  type LocalAutomationActionType,
  type PrivacyDeleteScope,
  type ZonePolygon,
} from '@uvi/contracts';

const DEFAULT_MIGRATION_PATH = resolve(
  import.meta.dir,
  '../../../infrastructure/database/migrations/0001_initial.sql'
);

export interface CameraSourceRow {
  id: string;
  name: string;
  adapter_type: 'browser' | 'usb' | 'rtsp' | 'replay';
  is_enabled: number;
  redacted_endpoint: string | null;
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

export interface VisualObservationRow {
  id: string;
  session_id: string;
  module_id: string;
  track_id: string | null;
  frame_id: number;
  observation_type: string;
  value_json: string;
  confidence: number | null;
  observed_at_utc: string;
}

export interface EventRow {
  id: string;
  session_id: string;
  source_id: string;
  zone_id: string | null;
  event_type: string;
  category: string;
  lifecycle_state: EventLifecycleState;
  summary: string;
  started_at_utc: string;
  confirmed_at_utc: string | null;
  ended_at_utc: string | null;
  contract_version: string;
}

export interface EventEvidenceRow {
  id: string;
  event_id: string;
  frame_id_start: number;
  frame_id_end: number;
  module_id: string;
  model_version: string;
  evidence_json: string;
  optional_snapshot_path: string | null;
  created_at_utc: string;
}

export interface EventRelationshipRow {
  id: string;
  parent_event_id: string;
  child_event_id: string;
  relation_type: string;
}

export interface EventWithEvidence extends EventRow {
  evidence: EventEvidenceRow[];
  relationships: EventRelationshipRow[];
}

export interface AutomationRuleRow {
  id: string;
  name: string;
  trigger_event_type: string;
  conditions_json: string;
  action_type: LocalAutomationActionType;
  action_config_json: string;
  cooldown_ms: number;
  is_enabled: number;
  updated_at_utc: string;
}

export interface AutomationExecutionRow {
  id: string;
  rule_id: string;
  event_id: string | null;
  status: AutomationExecutionStatus;
  detail: string | null;
  executed_at_utc: string;
}

export interface AnalyticsSnapshotRow {
  id: string;
  source_id: string | null;
  bucket_start_utc: string;
  bucket_end_utc: string;
  sample_size: number;
  coverage_ratio: number;
  metrics_json: string;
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
      .query('SELECT id, name, adapter_type, is_enabled, redacted_endpoint, created_at_utc, updated_at_utc FROM camera_sources ORDER BY id')
      .all() as CameraSourceRow[];
  }

  getCamera(id: string): CameraSourceRow | null {
    return (
      (this.db
        .query('SELECT id, name, adapter_type, is_enabled, redacted_endpoint, created_at_utc, updated_at_utc FROM camera_sources WHERE id = ?')
        .get(id) as CameraSourceRow | null) ?? null
    );
  }

  upsertCamera(input: {
    id: string;
    name: string;
    adapterType: 'browser' | 'usb' | 'rtsp' | 'replay';
    deviceKey?: string | null;
    redactedEndpoint?: string | null;
    isEnabled?: boolean;
  }): CameraSourceRow {
    const now = new Date().toISOString();
    const isEnabled = input.isEnabled === false ? 0 : 1;
    this.db
      .query(
        `INSERT INTO camera_sources
         (id, name, adapter_type, device_key, is_enabled, redacted_endpoint, created_at_utc, updated_at_utc)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           name = excluded.name,
           adapter_type = excluded.adapter_type,
           device_key = excluded.device_key,
           is_enabled = excluded.is_enabled,
           redacted_endpoint = excluded.redacted_endpoint,
           updated_at_utc = excluded.updated_at_utc`
      )
      .run(
        input.id,
        input.name,
        input.adapterType,
        input.deviceKey ?? null,
        isEnabled,
        input.redactedEndpoint ?? null,
        now,
        now
      );
    return this.getCamera(input.id)!;
  }

  deleteCamera(id: string): boolean {
    return this.db.query('DELETE FROM camera_sources WHERE id = ?').run(id).changes > 0;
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

  getTrackedEntity(id: string): TrackedEntityRow | null {
    return (this.db.query('SELECT * FROM tracked_entities WHERE id = ?').get(id) as TrackedEntityRow | null) ?? null;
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

  recordObservation(input: {
    sessionId: string;
    moduleId: string;
    trackId?: string | null;
    frameId: number;
    observationType: string;
    value: Record<string, unknown>;
    confidence?: number | null;
    observedAtUtc?: string;
  }): VisualObservationRow {
    const id = `obs_${crypto.randomUUID()}`;
    const observedAt = input.observedAtUtc ?? new Date().toISOString();
    this.db
      .query(
        `INSERT INTO visual_observations
         (id, session_id, module_id, track_id, frame_id, observation_type, value_json, confidence, observed_at_utc)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        input.sessionId,
        input.moduleId,
        input.trackId ?? null,
        input.frameId,
        input.observationType,
        JSON.stringify(redactValue(input.value)),
        input.confidence ?? null,
        observedAt
      );
    return this.db.query('SELECT * FROM visual_observations WHERE id = ?').get(id) as VisualObservationRow;
  }

  listObservations(sessionId: string, limit = 100): VisualObservationRow[] {
    return this.db
      .query('SELECT * FROM visual_observations WHERE session_id = ? ORDER BY observed_at_utc DESC, id DESC LIMIT ?')
      .all(sessionId, Math.max(1, Math.min(limit, 500))) as VisualObservationRow[];
  }

  createEvent(input: {
    id?: string;
    sessionId: string;
    sourceId: string;
    zoneId?: string | null;
    eventType: string;
    category: string;
    lifecycleState?: EventLifecycleState;
    summary: string;
    startedAtUtc?: string;
  }): EventRow {
    const id = input.id ?? `evt_${crypto.randomUUID()}`;
    const startedAt = input.startedAtUtc ?? new Date().toISOString();
    const state = input.lifecycleState ?? 'DETECTED';
    this.db
      .query(
        `INSERT INTO events
         (id, session_id, source_id, zone_id, event_type, category, lifecycle_state, summary, started_at_utc, confirmed_at_utc, ended_at_utc, contract_version)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?)`
      )
      .run(
        id,
        input.sessionId,
        input.sourceId,
        input.zoneId ?? null,
        input.eventType,
        input.category,
        state,
        input.summary,
        startedAt,
        CONTRACT_VERSION
      );
    return this.db.query('SELECT * FROM events WHERE id = ?').get(id) as EventRow;
  }

  // Append-only immutable evidence store (EVT-002): intentionally no update/overwrite method.
  addEventEvidence(input: {
    eventId: string;
    frameIdStart: number;
    frameIdEnd: number;
    moduleId: string;
    modelVersion: string;
    evidence: Record<string, unknown>;
    optionalSnapshotPath?: string | null;
    createdAtUtc?: string;
  }): EventEvidenceRow {
    const id = `evd_${crypto.randomUUID()}`;
    const createdAt = input.createdAtUtc ?? new Date().toISOString();
    this.db
      .query(
        `INSERT INTO event_evidence
         (id, event_id, frame_id_start, frame_id_end, module_id, model_version, evidence_json, optional_snapshot_path, created_at_utc)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        input.eventId,
        input.frameIdStart,
        input.frameIdEnd,
        input.moduleId,
        input.modelVersion,
        JSON.stringify(redactValue(input.evidence)),
        input.optionalSnapshotPath ?? null,
        createdAt
      );
    return this.db.query('SELECT * FROM event_evidence WHERE id = ?').get(id) as EventEvidenceRow;
  }

  listEventEvidence(eventId: string): EventEvidenceRow[] {
    return this.db
      .query(
        'SELECT * FROM event_evidence WHERE event_id = ? ORDER BY frame_id_end ASC, frame_id_start ASC, created_at_utc ASC, id ASC'
      )
      .all(eventId) as EventEvidenceRow[];
  }

  linkEvents(parentEventId: string, childEventId: string, relationType: string): EventRelationshipRow {
    const id = `rel_${crypto.randomUUID()}`;
    this.db
      .query(
        `INSERT INTO event_relationships (id, parent_event_id, child_event_id, relation_type)
         VALUES (?, ?, ?, ?)`
      )
      .run(id, parentEventId, childEventId, relationType);
    return this.db.query('SELECT * FROM event_relationships WHERE id = ?').get(id) as EventRelationshipRow;
  }

  listEventRelationships(eventId: string): EventRelationshipRow[] {
    return this.db
      .query(
        'SELECT * FROM event_relationships WHERE parent_event_id = ? OR child_event_id = ? ORDER BY id ASC'
      )
      .all(eventId, eventId) as EventRelationshipRow[];
  }

  getEvent(id: string): EventWithEvidence | null {
    const row = this.db.query('SELECT * FROM events WHERE id = ?').get(id) as EventRow | null;
    if (!row) return null;
    return {
      ...row,
      evidence: this.listEventEvidence(id),
      relationships: this.listEventRelationships(id),
    };
  }

  updateEventLifecycle(
    id: string,
    nextState: EventLifecycleState,
    nowUtc = new Date().toISOString()
  ):
    | { ok: true; event: EventWithEvidence }
    | { ok: false; code: 'NOT_FOUND' | 'INVALID_TRANSITION'; message: string } {
    const existing = this.db.query('SELECT * FROM events WHERE id = ?').get(id) as EventRow | null;
    if (!existing) {
      return { ok: false, code: 'NOT_FOUND', message: `Event "${id}" not found.` };
    }
    if (!isValidEventTransition(existing.lifecycle_state, nextState)) {
      return {
        ok: false,
        code: 'INVALID_TRANSITION',
        message: `Invalid event transition from ${existing.lifecycle_state} to ${nextState}.`,
      };
    }
    const confirmedAt = nextState === 'CONFIRMED' ? (existing.confirmed_at_utc ?? nowUtc) : existing.confirmed_at_utc;
    const endedAt =
      nextState === 'RESOLVED' || nextState === 'EXPIRED' || nextState === 'DISMISSED'
        ? (existing.ended_at_utc ?? nowUtc)
        : existing.ended_at_utc;
    this.db
      .query(
        `UPDATE events
         SET lifecycle_state = ?,
             confirmed_at_utc = ?,
             ended_at_utc = ?
         WHERE id = ?`
      )
      .run(nextState, confirmedAt, endedAt, id);
    return { ok: true, event: this.getEvent(id)! };
  }

  expireOpenEvents(nowUtc = new Date().toISOString()): number {
    const res = this.db
      .query(
        `UPDATE events
         SET lifecycle_state = 'EXPIRED', ended_at_utc = ?
         WHERE lifecycle_state IN ('DETECTED', 'OBSERVING')`
      )
      .run(nowUtc);
    return res.changes;
  }

  listEventsFiltered(
    filter: {
      sessionId?: string;
      sourceId?: string;
      category?: string;
      state?: string;
      search?: string;
      limit?: number;
    } = {}
  ): Array<EventRow & { evidence_count: number }> {
    const clauses: string[] = [];
    const params: Array<string | number> = [];
    if (filter.sessionId) {
      clauses.push('e.session_id = ?');
      params.push(filter.sessionId);
    }
    if (filter.sourceId) {
      clauses.push('e.source_id = ?');
      params.push(filter.sourceId);
    }
    if (filter.category) {
      clauses.push('e.category = ?');
      params.push(filter.category);
    }
    if (filter.state) {
      clauses.push('e.lifecycle_state = ?');
      params.push(filter.state);
    }
    if (filter.search && filter.search.trim().length > 0) {
      const pattern = `%${filter.search.trim().toLowerCase()}%`;
      clauses.push('(LOWER(e.id) LIKE ? OR LOWER(e.event_type) LIKE ? OR LOWER(e.summary) LIKE ?)');
      params.push(pattern, pattern, pattern);
    }
    const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const limit = Math.max(1, Math.min(filter.limit ?? 50, 500));
    params.push(limit);
    return this.db
      .query(
        `SELECT e.*,
                (SELECT COUNT(*) FROM event_evidence ee WHERE ee.event_id = e.id) AS evidence_count
         FROM events e
         ${whereSql}
         ORDER BY e.started_at_utc DESC, e.id DESC
         LIMIT ?`
      )
      .all(...params) as Array<EventRow & { evidence_count: number }>;
  }

  listEvents(limit = 50): Array<EventRow & { evidence_count: number }> {
    return this.listEventsFiltered({ limit });
  }

  listAutomationRules(): AutomationRuleRow[] {
    return this.db
      .query('SELECT * FROM automation_rules ORDER BY updated_at_utc DESC, id ASC')
      .all() as AutomationRuleRow[];
  }

  getAutomationRule(id: string): AutomationRuleRow | null {
    return (this.db.query('SELECT * FROM automation_rules WHERE id = ?').get(id) as AutomationRuleRow | null) ?? null;
  }

  upsertAutomationRule(input: {
    id?: string;
    name: string;
    triggerEventType: string;
    conditions: unknown[];
    actionType: LocalAutomationActionType;
    actionConfig?: Record<string, unknown>;
    cooldownMs: number;
    enabled?: boolean;
  }): AutomationRuleRow {
    const id = input.id ?? `rule_${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    const isEnabled = input.enabled === true ? 1 : 0;
    this.db
      .query(
        `INSERT INTO automation_rules
         (id, name, trigger_event_type, conditions_json, action_type, action_config_json, cooldown_ms, is_enabled, updated_at_utc)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           name = excluded.name,
           trigger_event_type = excluded.trigger_event_type,
           conditions_json = excluded.conditions_json,
           action_type = excluded.action_type,
           action_config_json = excluded.action_config_json,
           cooldown_ms = excluded.cooldown_ms,
           is_enabled = excluded.is_enabled,
           updated_at_utc = excluded.updated_at_utc`
      )
      .run(
        id,
        input.name,
        input.triggerEventType,
        JSON.stringify(input.conditions),
        input.actionType,
        JSON.stringify(redactValue(input.actionConfig ?? {})),
        input.cooldownMs,
        isEnabled,
        now
      );
    return this.getAutomationRule(id)!;
  }

  setAutomationRuleEnabled(id: string, enabled: boolean): AutomationRuleRow | null {
    const existing = this.getAutomationRule(id);
    if (!existing) return null;
    const now = new Date().toISOString();
    this.db
      .query('UPDATE automation_rules SET is_enabled = ?, updated_at_utc = ? WHERE id = ?')
      .run(enabled ? 1 : 0, now, id);
    return this.getAutomationRule(id);
  }

  deleteAutomationRule(id: string): boolean {
    return this.db.query('DELETE FROM automation_rules WHERE id = ?').run(id).changes > 0;
  }

  // Append-only execution audit history (AUT-002)
  recordAutomationExecution(input: {
    id?: string;
    ruleId: string;
    eventId?: string | null;
    status: AutomationExecutionStatus;
    detail?: string | null;
    executedAtUtc?: string;
  }): AutomationExecutionRow {
    const id = input.id ?? `aex_${crypto.randomUUID()}`;
    const executedAt = input.executedAtUtc ?? new Date().toISOString();
    this.db
      .query(
        `INSERT INTO automation_executions (id, rule_id, event_id, status, detail, executed_at_utc)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(id, input.ruleId, input.eventId ?? null, input.status, input.detail ?? null, executedAt);
    return this.db.query('SELECT * FROM automation_executions WHERE id = ?').get(id) as AutomationExecutionRow;
  }

  listAutomationExecutions(filter: { ruleId?: string; limit?: number } = {}): AutomationExecutionRow[] {
    const limit = Math.max(1, Math.min(filter.limit ?? 50, 500));
    if (filter.ruleId) {
      return this.db
        .query('SELECT * FROM automation_executions WHERE rule_id = ? ORDER BY executed_at_utc DESC, id DESC LIMIT ?')
        .all(filter.ruleId, limit) as AutomationExecutionRow[];
    }
    return this.db
      .query('SELECT * FROM automation_executions ORDER BY executed_at_utc DESC, id DESC LIMIT ?')
      .all(limit) as AutomationExecutionRow[];
  }

  saveAnalyticsSnapshot(input: {
    sourceId?: string | null;
    bucketStartUtc: string;
    bucketEndUtc: string;
    sampleSize: number;
    coverageRatio: number;
    metrics: Record<string, unknown>;
  }): AnalyticsSnapshotRow {
    const id = `asn_${crypto.randomUUID()}`;
    this.db
      .query(
        `INSERT INTO analytics_snapshots
         (id, source_id, bucket_start_utc, bucket_end_utc, sample_size, coverage_ratio, metrics_json)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        input.sourceId ?? null,
        input.bucketStartUtc,
        input.bucketEndUtc,
        input.sampleSize,
        input.coverageRatio,
        JSON.stringify(redactValue(input.metrics))
      );
    return this.db.query('SELECT * FROM analytics_snapshots WHERE id = ?').get(id) as AnalyticsSnapshotRow;
  }

  listAnalyticsSnapshots(filter: { sourceId?: string; limit?: number } = {}): AnalyticsSnapshotRow[] {
    const limit = Math.max(1, Math.min(filter.limit ?? 50, 500));
    if (filter.sourceId) {
      return this.db
        .query('SELECT * FROM analytics_snapshots WHERE source_id = ? ORDER BY bucket_end_utc DESC, id DESC LIMIT ?')
        .all(filter.sourceId, limit) as AnalyticsSnapshotRow[];
    }
    return this.db
      .query('SELECT * FROM analytics_snapshots ORDER BY bucket_end_utc DESC, id DESC LIMIT ?')
      .all(limit) as AnalyticsSnapshotRow[];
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

  applyRetentionPolicy(nowUtc = new Date().toISOString()): {
    deletedEvents: number;
    deletedSnapshots: number;
    deletedAuditLogs: number;
    cutoffs: { events: string; snapshots: string; audit: string };
  } {
    const policy = this.getPrivacyPolicy();
    const nowMs = Date.parse(nowUtc);
    const eventsCutoff = new Date(nowMs - policy.event_retention_days * 86_400_000).toISOString();
    const snapshotsCutoff = new Date(nowMs - policy.snapshot_retention_days * 86_400_000).toISOString();
    const auditCutoff = new Date(nowMs - policy.log_retention_days * 86_400_000).toISOString();

    let deletedEvents = 0;
    let deletedSnapshots = 0;
    let deletedAuditLogs = 0;

    this.db.transaction(() => {
      deletedEvents = this.db.query('DELETE FROM events WHERE started_at_utc < ?').run(eventsCutoff).changes;
      deletedSnapshots = this.db
        .query('DELETE FROM analytics_snapshots WHERE bucket_end_utc < ?')
        .run(snapshotsCutoff).changes;
      deletedAuditLogs = this.db.query('DELETE FROM audit_logs WHERE created_at_utc < ?').run(auditCutoff).changes;
    })();

    return {
      deletedEvents,
      deletedSnapshots,
      deletedAuditLogs,
      cutoffs: { events: eventsCutoff, snapshots: snapshotsCutoff, audit: auditCutoff },
    };
  }

  deleteSelectedData(input: {
    scopes: PrivacyDeleteScope[];
    olderThanDays?: number;
    sessionId?: string;
    category?: string;
    correlationId: string;
    nowUtc?: string;
  }): { deletedByScope: Record<string, number>; totalDeleted: number } {
    const scopes = [...new Set(input.scopes)];
    const nowMs = Date.parse(input.nowUtc ?? new Date().toISOString());
    const cutoff =
      input.olderThanDays !== undefined ? new Date(nowMs - input.olderThanDays * 86_400_000).toISOString() : null;
    const deletedByScope: Record<string, number> = {};
    let totalDeleted = 0;

    this.db.transaction(() => {
      for (const scope of scopes) {
        let count = 0;
        switch (scope) {
          case 'events': {
            const clauses: string[] = [];
            const params: string[] = [];
            if (cutoff) {
              clauses.push('started_at_utc < ?');
              params.push(cutoff);
            }
            if (input.sessionId) {
              clauses.push('session_id = ?');
              params.push(input.sessionId);
            }
            if (input.category) {
              clauses.push('category = ?');
              params.push(input.category);
            }
            const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
            count = this.db.query(`DELETE FROM events ${where}`).run(...params).changes;
            break;
          }
          case 'observations': {
            const clauses: string[] = [];
            const params: string[] = [];
            if (cutoff) {
              clauses.push('observed_at_utc < ?');
              params.push(cutoff);
            }
            if (input.sessionId) {
              clauses.push('session_id = ?');
              params.push(input.sessionId);
            }
            const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
            count = this.db.query(`DELETE FROM visual_observations ${where}`).run(...params).changes;
            break;
          }
          case 'tracks': {
            const clauses: string[] = [];
            const params: string[] = [];
            if (cutoff) {
              clauses.push('started_at_utc < ?');
              params.push(cutoff);
            }
            if (input.sessionId) {
              clauses.push('session_id = ?');
              params.push(input.sessionId);
            }
            const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
            count = this.db.query(`DELETE FROM tracked_entities ${where}`).run(...params).changes;
            break;
          }
          case 'snapshots': {
            count = cutoff
              ? this.db.query('DELETE FROM analytics_snapshots WHERE bucket_end_utc < ?').run(cutoff).changes
              : this.db.query('DELETE FROM analytics_snapshots').run().changes;
            break;
          }
          case 'automations': {
            const exDel = cutoff
              ? this.db.query('DELETE FROM automation_executions WHERE executed_at_utc < ?').run(cutoff).changes
              : this.db.query('DELETE FROM automation_executions').run().changes;
            const rDel = cutoff
              ? this.db.query('DELETE FROM automation_rules WHERE updated_at_utc < ?').run(cutoff).changes
              : this.db.query('DELETE FROM automation_rules').run().changes;
            count = exDel + rDel;
            break;
          }
          case 'sessions': {
            const clauses: string[] = [];
            const params: string[] = [];
            if (cutoff) {
              clauses.push('started_at_utc < ?');
              params.push(cutoff);
            }
            if (input.sessionId) {
              clauses.push('id = ?');
              params.push(input.sessionId);
            }
            const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
            count = this.db.query(`DELETE FROM camera_sessions ${where}`).run(...params).changes;
            break;
          }
          case 'audit': {
            count = cutoff
              ? this.db.query('DELETE FROM audit_logs WHERE created_at_utc < ?').run(cutoff).changes
              : this.db.query('DELETE FROM audit_logs').run().changes;
            break;
          }
          case 'settings': {
            count = this.db.query('DELETE FROM user_settings').run().changes;
            break;
          }
        }
        deletedByScope[scope] = count;
        totalDeleted += count;
      }
      this.recordAudit(input.correlationId, 'privacy.selective_delete', {
        scopes,
        olderThanDays: input.olderThanDays ?? null,
        sessionId: input.sessionId ?? null,
        category: input.category ?? null,
        totalDeleted,
      });
    })();

    if (totalDeleted > 0) {
      this.db.run('VACUUM;');
    }
    return { deletedByScope, totalDeleted };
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
