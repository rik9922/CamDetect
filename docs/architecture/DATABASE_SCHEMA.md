# Database Schema & Data Lifecycle — UVI

- **Phase**: P01 Baseline
- **Date**: 2026-12-25
- **Engine**: SQLite 3 (WAL mode, embedded v1 default) with PostgreSQL-portable DDL (relational columns for queryable fields; JSON/JSONB text only for versioned model-specific metadata).
- **Timestamp Policy**: All persisted timestamps in **UTC ISO-8601** alongside original monotonic `frame_id` / clock source.
- **Privacy Default**: **Zero raw video or frame BLOB columns exist in the default schema.**

## 1. Entity-Relationship Overview

```mermaid
erDiagram
    camera_sources ||--o{ camera_capabilities : has
    camera_sources ||--o{ camera_sessions : runs
    processing_profiles ||--o{ camera_sessions : configures
    camera_sessions ||--o{ tracked_entities : scopes
    camera_sessions ||--o{ visual_observations : records
    camera_sessions ||--o{ events : emits
    events ||--o{ event_evidence : references
    events ||--o{ event_relationships : links
    zones ||--o{ events : encloses
    model_registry ||--o{ model_versions : tracks
    model_versions ||--o{ intelligence_modules : backs
    automation_rules ||--o{ automation_executions : logs
```

## 2. Core DDL (19 Tables — SQLite Default / PG-Portable)

```sql
CREATE TABLE camera_sources (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  adapter_type TEXT NOT NULL CHECK (adapter_type IN ('browser','usb','rtsp','replay')),
  device_key TEXT,
  is_enabled INTEGER NOT NULL DEFAULT 1,
  redacted_endpoint TEXT,
  created_at_utc TEXT NOT NULL,
  updated_at_utc TEXT NOT NULL
);

CREATE TABLE camera_capabilities (
  id TEXT PRIMARY KEY,
  source_id TEXT NOT NULL REFERENCES camera_sources(id) ON DELETE CASCADE,
  width INTEGER NOT NULL,
  height INTEGER NOT NULL,
  max_fps REAL,
  facing_mode TEXT,
  observed_at_utc TEXT NOT NULL
);

CREATE TABLE processing_profiles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  target_analysis_fps REAL NOT NULL,
  max_queue_depth INTEGER NOT NULL CHECK (max_queue_depth BETWEEN 1 AND 16),
  enabled_modules_json TEXT NOT NULL,
  is_default INTEGER NOT NULL DEFAULT 0,
  updated_at_utc TEXT NOT NULL
);

CREATE TABLE camera_sessions (
  id TEXT PRIMARY KEY,
  source_id TEXT NOT NULL REFERENCES camera_sources(id) ON DELETE CASCADE,
  profile_id TEXT REFERENCES processing_profiles(id),
  state TEXT NOT NULL CHECK (state IN ('IDLE','REQUESTING_PERMISSION','LIVE','STOPPED','PERMISSION_DENIED','DEVICE_LOST','OVERLOADED','ERROR')),
  negotiated_width INTEGER,
  negotiated_height INTEGER,
  negotiated_fps REAL,
  started_at_utc TEXT NOT NULL,
  ended_at_utc TEXT,
  end_reason TEXT
);

CREATE TABLE model_registry (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  task TEXT NOT NULL,
  publisher TEXT NOT NULL,
  code_license TEXT NOT NULL,
  weight_license TEXT NOT NULL,
  approval_status TEXT NOT NULL CHECK (approval_status IN ('PROPOSED','UNDER_EVALUATION','APPROVED','REJECTED'))
);

CREATE TABLE model_versions (
  id TEXT PRIMARY KEY,
  model_id TEXT NOT NULL REFERENCES model_registry(id) ON DELETE CASCADE,
  version TEXT NOT NULL,
  source_url TEXT NOT NULL,
  expected_sha256 TEXT NOT NULL CHECK (length(expected_sha256) = 64),
  size_bytes INTEGER NOT NULL,
  runtime TEXT NOT NULL,
  lifecycle_state TEXT NOT NULL CHECK (lifecycle_state IN ('AVAILABLE','DOWNLOADING','VERIFYING','INSTALLED','LOADING','READY','FAILED','DISABLED','REMOVED')),
  local_path TEXT,
  verified_at_utc TEXT,
  UNIQUE (model_id, version)
);

CREATE TABLE intelligence_modules (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  model_version_id TEXT REFERENCES model_versions(id),
  is_enabled INTEGER NOT NULL DEFAULT 0,
  sampling_fps REAL NOT NULL DEFAULT 10,
  threshold REAL,
  limitations TEXT NOT NULL
);

CREATE TABLE tracked_entities (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES camera_sessions(id) ON DELETE CASCADE,
  temp_label TEXT NOT NULL, -- e.g. 'Person 01' (session-scoped, expires on session end)
  entity_class TEXT NOT NULL,
  first_frame_id INTEGER NOT NULL,
  last_frame_id INTEGER NOT NULL,
  started_at_utc TEXT NOT NULL,
  ended_at_utc TEXT
);

CREATE TABLE zones (
  id TEXT PRIMARY KEY,
  source_id TEXT NOT NULL REFERENCES camera_sources(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  polygon_norm_json TEXT NOT NULL, -- normalized [0..1] vertices
  created_at_utc TEXT NOT NULL
);

CREATE TABLE visual_observations (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES camera_sessions(id) ON DELETE CASCADE,
  module_id TEXT NOT NULL,
  track_id TEXT REFERENCES tracked_entities(id) ON DELETE SET NULL,
  frame_id INTEGER NOT NULL,
  observation_type TEXT NOT NULL,
  value_json TEXT NOT NULL,
  confidence REAL,
  observed_at_utc TEXT NOT NULL
);

CREATE TABLE events (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES camera_sessions(id) ON DELETE CASCADE,
  source_id TEXT NOT NULL REFERENCES camera_sources(id) ON DELETE CASCADE,
  zone_id TEXT REFERENCES zones(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  category TEXT NOT NULL,
  lifecycle_state TEXT NOT NULL CHECK (lifecycle_state IN ('DETECTED','OBSERVING','CONFIRMED','EXPIRED','RESOLVED','DISMISSED')),
  summary TEXT NOT NULL,
  started_at_utc TEXT NOT NULL,
  confirmed_at_utc TEXT,
  ended_at_utc TEXT,
  contract_version TEXT NOT NULL
);

CREATE TABLE event_evidence (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  frame_id_start INTEGER NOT NULL,
  frame_id_end INTEGER NOT NULL,
  module_id TEXT NOT NULL,
  model_version TEXT NOT NULL,
  evidence_json TEXT NOT NULL, -- structured facts, NO raw video bytes
  optional_snapshot_path TEXT, -- NULL unless user explicitly opts in
  created_at_utc TEXT NOT NULL
);

CREATE TABLE event_relationships (
  id TEXT PRIMARY KEY,
  parent_event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  child_event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  relation_type TEXT NOT NULL
);

CREATE TABLE automation_rules (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  trigger_event_type TEXT NOT NULL,
  conditions_json TEXT NOT NULL,
  action_type TEXT NOT NULL CHECK (action_type IN ('VISUAL_HIGHLIGHT','LOCAL_CHIME','DESKTOP_NOTIFICATION','LOG_ENTRY','FLAG_FOR_REVIEW')),
  action_config_json TEXT NOT NULL,
  cooldown_ms INTEGER NOT NULL DEFAULT 2000,
  is_enabled INTEGER NOT NULL DEFAULT 0,
  updated_at_utc TEXT NOT NULL
);

CREATE TABLE automation_executions (
  id TEXT PRIMARY KEY,
  rule_id TEXT NOT NULL REFERENCES automation_rules(id) ON DELETE CASCADE,
  event_id TEXT REFERENCES events(id) ON DELETE SET NULL,
  status TEXT NOT NULL CHECK (status IN ('EXECUTED','SKIPPED_COOLDOWN','BLOCKED_CIRCUIT_BREAKER','FAILED')),
  detail TEXT,
  executed_at_utc TEXT NOT NULL
);

CREATE TABLE analytics_snapshots (
  id TEXT PRIMARY KEY,
  source_id TEXT REFERENCES camera_sources(id) ON DELETE CASCADE,
  bucket_start_utc TEXT NOT NULL,
  bucket_end_utc TEXT NOT NULL,
  sample_size INTEGER NOT NULL,
  coverage_ratio REAL NOT NULL,
  metrics_json TEXT NOT NULL
);

CREATE TABLE user_settings (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL,
  updated_at_utc TEXT NOT NULL
);

CREATE TABLE privacy_policies (
  id TEXT PRIMARY KEY,
  raw_media_storage_enabled INTEGER NOT NULL DEFAULT 0,
  event_retention_days INTEGER NOT NULL DEFAULT 30,
  snapshot_retention_days INTEGER NOT NULL DEFAULT 7,
  log_retention_days INTEGER NOT NULL DEFAULT 14,
  updated_at_utc TEXT NOT NULL
);

CREATE TABLE audit_logs (
  id TEXT PRIMARY KEY,
  correlation_id TEXT NOT NULL,
  action TEXT NOT NULL,
  detail_redacted_json TEXT NOT NULL,
  created_at_utc TEXT NOT NULL
);

CREATE INDEX idx_sessions_source_state ON camera_sessions(source_id, state);
CREATE INDEX idx_events_session_time ON events(session_id, started_at_utc DESC);
CREATE INDEX idx_events_state_category ON events(lifecycle_state, category);
CREATE INDEX idx_obs_session_frame ON visual_observations(session_id, frame_id);
CREATE INDEX idx_audit_time ON audit_logs(created_at_utc DESC);
```

## 3. Retention, Backup/Export & Verified Deletion

- **Retention job**: Runs on startup and daily; purges expired rows from `events`, `visual_observations`, `analytics_snapshots`, and `audit_logs` per `privacy_policies`.
- **Export**: JSON/CSV metadata export excludes `optional_snapshot_path` files unless explicitly checked.
- **Full local wipe**: `DELETE` inside a transaction across operational tables + `VACUUM` + remove any opt-in snapshot directory, emitting one redacted `privacy.full_wipe` entry.
- **Migrations**: Versioned forward-only SQL scripts (`0001_initial.sql`, ...) tracked in a `schema_migrations` table, with pre-migration SQLite backup file.
