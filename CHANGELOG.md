# Changelog

All notable changes to Universal Visual Intelligence (UVI) are documented here.

## [Unreleased]

### Added — Stage 1 (`figma-plugin` reverification & fixes)
- Real Figma variable bindings (`setBoundVariableForPaint` / `setBoundVariable`) across `6,204` nodes in `figma-plugin`.
- Real `textStyleId` (`3,743` text nodes) and `effectStyleId` (`291` frames) applied asynchronously via chunked `flushStyleBindings()`.
- Real `ComponentNode.createInstance()` reuse (`282` instances across Page 01 & Page 02) for `Button`, `Status Badge`, and `Toggle`.
- Real Figma `SectionNode` grouping (`17` named sections across all 3 pages) with recursive same-page prototype & `flowStartingPoints` validation.
- 4 added screens (`cam-multi-focus`, `ai-workspace`, `resp-overview-1024`, `resp-events-768`) bringing total to **73 screens** and **667 prototype links**.

### Added — P00 (Product Foundation, Requirements Baseline & Feasibility Spikes)
- Initialized Git repository (`main`) and root control documents (`README.md`, `.gitignore`, `CHANGELOG.md`, `PHASE_REPORT_TEMPLATE.md`).
- Authored Product Vision, PRD, SRS (17 requirement families), Requirements Traceability Matrix, Privacy Model, Threat Model, Compatibility Matrix, Technology Evaluation, Model Evaluation, and Model Asset Register.
- Added runnable feasibility spikes for POC A (Camera), POC B (Vision), and POC C (Local AI / Ollama) with deterministic FFmpeg test fixtures.
- Recorded honest P00 gate report (`docs/phases/P00_REPORT.md`) and `docs/implementation/IMPLEMENTATION_STATUS.md`.

### Added — P01 (Architecture, Contracts, ADRs 001–013, UX Blueprint & Ops Docs)
- Configured dedicated GitHub remote `https://github.com/rik9922/CamDetect.git` on `main`.
- Added real Apple M5 Python 3.12 `.venv` POC B baseline (`numpy 2.5.5`, `cv2 5.1.0`, `onnxruntime 1.32.0` with `CoreMLExecutionProvider`, H.264 1280×720@30fps decode `1.069 ms` p50 / `1.12 ms` p95).
- Created `docs/architecture/{SYSTEM_ARCHITECTURE,DATA_FLOWS,DATABASE_SCHEMA,CONTRACTS}.md`, `docs/adr/README.md` + `ADR-001`..`ADR-013`.
- Built and tested versioned `@uvi/contracts` (`packages/contracts/src/index.ts`, `contracts.test.ts`) enforcing `FRM-004`, `EVT-001`, `TRK-001`, `SEC-004`, `AUT-001`, and `AI-002`.
- Created `docs/product/UX_BLUEPRINT.md`, `docs/licensing/THIRD_PARTY_NOTICES.md`, `docs/testing/{TEST_STRATEGY,PERFORMANCE_BASELINE}.md`, `docs/operations/{INSTALLATION,TROUBLESHOOTING,UPDATING,BACKUP_AND_DELETE}.md`, and `docs/phases/P01_REPORT.md`.

### Added — P02 (Repository & Engineering Foundation)
- Fixed P01 documentation evidence & traceability gaps (`REQUIREMENTS_TRACEABILITY.md`, `P01_REPORT.md`, `IMPLEMENTATION_STATUS.md`).
- Set up Bun monorepo workspace (`package.json`, `bun.lock`, `tsconfig.base.json`, `LICENSE`, `CONTRIBUTING.md`, `models/manifests/README.md`, `scripts/lint.ts`).
- Added `@uvi/utilities` (redacted JSON logger, fail-fast loopback config loader, origin allowlist), `@uvi/local-runtime` (minimal `127.0.0.1` health & capabilities gateway), `@uvi/web` (honest light-first status shell), `engines/vision` (Python 3.12 capability module), and `.github/workflows/ci.yml`.
- Verified end-to-end via `/opt/homebrew/bin/bun run verify` (`31/31` tests passing, strict `tsc --noEmit` passing across 4 packages/apps, lint PASS).

### Added — P03 (Local Runtime, Gateway, Model Registry & Security Foundation)
- Added SQLite 3 WAL schema (`infrastructure/database/migrations/0001_initial.sql`) and `UviDatabase` (`bun:sqlite`) with idempotent migrations, safe defaults, redacted audit logs, and transactional `wipeAllLocalData()`.
- Added loopback `Host` DNS-rebinding check, constant-time pairing token auth, sliding-window `RateLimiter`, bounded JSON body reader, full P03 control-plane routes, and authenticated schema-validated WebSocket (`/api/v1/ws`).
- Added manifest-driven `ModelRegistry` with all 9 states, explicit consent gate, SHA-256 verifier, and `UNDER_EVALUATION` sample manifest.
- Added bounded JSON-line stdio Python 3.12 worker (`uvi_vision.worker`) and `VisionWorkerSupervisor` with startup ping/capabilities and restart cap.
- Verified end-to-end via `/opt/homebrew/bin/bun run verify` (`41/41` tests green across TS/Python/Figma).

### Added — P04 (P03 Hardening, `@uvi/camera-interfaces` & Interactive Camera Studio)
- Hardened P03 local runtime: `POST /api/v1/cameras` (auth required; RTSP gated 403 for P16), `PATCH /api/v1/sessions/:id/state` (WS `camera.state` broadcast), `sourceId` validation (`404`), and plain-object `PUT /api/v1/settings` check (`400`).
- Added `@uvi/camera-interfaces` (`BrowserCameraAdapter` with injectable env, error mapping, single `OverconstrainedError` fallback, `devicechange`, `visibilitychange`, `switchDevice`, `reconnect`, and `TestVideoAdapter` strictly marked `REPLAY_ACTIVE`).
- Upgraded `apps/web` to an interactive light-first Camera Studio with explicit permission preflight, device/resolution/FPS controls, synthetic MP4 replay (`/fixtures/synthetic_test_clip.mp4` badged `REPLAY · Not LIVE`), bounded `10 Hz` offscreen sampling metrics, `Stop All`, aspect/fullscreen toggles, and traversal-safe allowlist serving.
- Verified end-to-end via `/opt/homebrew/bin/bun run verify` (`48/48` tests green across TS/Python/Figma).

### Added — P05 (Reverification Fixes, `@uvi/frame-pipeline`, Processing Profiles & Backpressure Telemetry)
- Fixed malformed `%` URI handling (`safeDecodeParam()` → `400`) in `apps/local-runtime/src/server.ts`.
- Replaced top-level-only key check with recursive `_find_forbidden_media()` in `engines/vision/uvi_vision/worker.py` and added metadata-only `analyze_meta` IPC handler.
- Added `ProcessingProfileId`, `ProcessingProfileConfig`, `PipelineTelemetrySnapshot`, and `validateFrameMetadata()` to `@uvi/contracts`.
- Created `@uvi/frame-pipeline` with `BoundedDropOldestQueue` (`1..16`), `PROCESSING_PROFILES` (`balanced` / `low-resource` / gated `high-detail` `< 35 ms p95`), and `FramePipeline` (decoupled preview/analysis pacing, monotonic `frameId`, `p50`/`p95` latency, overload hysteresis).
- Added persisted profile switching (`GET /api/v1/profiles`, `POST /api/v1/profiles/active` with `409` gate) and live telemetry (`POST /api/v1/pipeline/telemetry`, WS `runtime.overloaded`, `stop-all` reset) in `@uvi/local-runtime`.
- Upgraded `apps/web` Camera Studio with profile selector, gated High Detail option, queue depth, dropped frames, `p50`/`p95` latency, and `OVERLOADED` banner with `Switch to Low Resource` recovery button.
- Verified end-to-end via `/opt/homebrew/bin/bun install --frozen-lockfile --dry-run && /opt/homebrew/bin/bun run verify` (`56/56` tests green across TS/Python/Figma).

### Added — P06 (P02–P05 Polish, `@uvi/model-interfaces`, Python ONNX Detector Engine & Studio SVG Overlay)
- Added `workflow_dispatch:` trigger to `.github/workflows/ci.yml`, updated `health.py` phase metadata to `P06`, and added `models/manifests/yolox-nano-coco-candidate.manifest.json` (`UNDER_EVALUATION`, zeroed SHA-256).
- Created `@uvi/model-interfaces` with prohibited-label filter, box validation, IoU, class-aware NMS, and honest `UnavailableModelDetector` (`MODEL_UNAVAILABLE`, zero fabricated detections).
- Added `engines/vision/uvi_vision/detector.py` (`OnnxObjectDetector`, optional `numpy`/`cv2`/`onnxruntime` imports, letterbox/unmap round-trip verified on `synthetic_test_clip.mp4` frame 0, strict `SEC-004` `APPROVED` + SHA-256 gate) and worker `detect_status` command.
- Seeded `human-detection` & `object-detection` modules in SQLite, added `PATCH /api/v1/modules/:id` (auth, bounds `400`, URI `400`, WS `module.updated`) and `GET /api/v1/detections/status`.
- Upgraded `apps/web` Camera Studio with editable SVG `#detectionOverlay`, **Detection Overlays** card, `Model Unavailable` badge, Person/Object toggles, Confidence slider, Overlay Legend, and `/api/v1/detections/status` polling.
- Verified end-to-end via `/opt/homebrew/bin/bun install --frozen-lockfile --dry-run && /opt/homebrew/bin/bun run verify` (`65/65` tests green) plus stock Python `3.12` stdlib check (`7 ok, 1 skipped`).

### Added — P07 (Anonymous Temporary Tracking & Trajectory Engine)
- Added `TrajectoryPoint`, `ActiveTrackSnapshot`, and `validateTrajectoryPoint()` to `@uvi/contracts`.
- Created `@uvi/tracker` (`AnonymousSessionTracker` — single-session IoU + constant-velocity prediction, anonymous `Person 01` / `Object 01` labels, bounded trajectory ring, prohibited-label drop, hard `endSession()` expiry).
- Added pure-stdlib Python parity (`engines/vision/uvi_vision/tracker.py`), updated `health.py` to `P07`, and added worker `track_step` & `track_end_session` IPC commands.
- Added SQLite `tracked_entities` CRUD with automatic expiry on terminal `updateSessionState()` and `stopAllSessions()`, validated `GET`/`POST /api/v1/sessions/:id/tracks` (rejecting biometrics/real names with `400`), and `workerStatus` on `/api/v1/detections/status`.
- Upgraded `apps/web` Camera Studio with `#toggleTrajectoryOverlay`, Trajectory swatch (`#9CCB48`), and safe SVG `renderTracks()`.
- Verified end-to-end via `/opt/homebrew/bin/bun install --frozen-lockfile --dry-run && /opt/homebrew/bin/bun run verify` (`74/74` tests green) plus stock Python `3.12` stdlib check (`11 ok, 1 skipped`).

### Added — P08 (P07 SVG Layer Fix, `@uvi/hands-gestures`, Python Parity & Studio Hand Skeleton Overlay)
- Fixed P07 Studio bug where `renderDetections()` wiped `[data-layer="track"]` elements; all SVG layers now isolate via `data-layer`.
- Added `GestureLabel`, `GestureConfig`, `ExtendedFingers`, `HandGestureObservation`, and `validateHandLandmarks()` to `@uvi/contracts`.
- Created `@uvi/hands-gestures` with scale-invariant 21-point `analyzeHandGeometry()`, `HAND_CONNECTIONS`, and `GestureTemporalSmoother` (debounce + cooldown + clamped live config).
- Added pure-stdlib Python parity (`engines/vision/uvi_vision/hands.py`), updated `health.py` to `P08`, and added worker `hand_analyze` & `hand_reset` IPC commands.
- Seeded `hands-gestures` module in SQLite, added `POST /api/v1/gestures/evaluate` (`400` on invalid landmarks/raw media), and added `#toggleHandOverlay` + safe SVG `renderHands()` in `apps/web`.
- Verified end-to-end via `/opt/homebrew/bin/bun run verify` (`82/82` tests green) plus stock Python `3.12` stdlib check (`14 ok, 1 skipped`).

### Added — P09 (P07/P08 Hardening, `@uvi/pose-posture`, Python Parity & Studio Pose Overlay)
- Hardened `POST /api/v1/sessions/:id/tracks` (`firstFrameId > 0 && lastFrameId >= firstFrameId`) and top-level `FRM-004` validation on `POST /api/v1/gestures/evaluate`.
- Added `models/manifests/mediapipe-pose-landmarker-candidate.manifest.json` (`UNDER_EVALUATION`, zeroed SHA-256).
- Added `ObservablePostureState`, `PosePostureConfig`, `PosePostureObservation`, and `validatePoseKeypoints()` to `@uvi/contracts`.
- Created `@uvi/pose-posture` and pure-stdlib Python parity (`engines/vision/uvi_vision/pose.py`) with `occludedJoints` uncertainty, mandatory `NON_MEDICAL_POSTURE_DISCLAIMER`, and temporal debounce smoother.
- Seeded `pose-posture` module in SQLite, added `pose_analyze`/`pose_reset` worker IPC, `POST /api/v1/pose/evaluate`, and Studio `#togglePoseOverlay` + safe SVG `renderPose()` (dashed/hollow occluded joints).
- Verified end-to-end via `/opt/homebrew/bin/bun run verify` (`90/90` tests green) plus stock Python `3.12` stdlib check (`17 ok, 1 skipped`).

### Added — P10 (Motion, Activity & Zone Intelligence)
- Added `NormalizedPoint`, `ZonePolygon`, `SpatialCalibration`, `MotionDirection`, `MotionObservation`, `ZoneTransition`, and `validateZonePolygon()` to `@uvi/contracts`.
- Created `@uvi/motion-zones` and pure-stdlib Python parity (`engines/vision/uvi_vision/motion.py`) with ray-casting polygon checks, calibration-honest motion (`null` physical speed/distance when uncalibrated), and `ZoneActivityMonitor` (`entered`/`dwelling`/`exited`).
- Seeded `motion-zones` module in SQLite, added `zones` CRUD (`GET`/`POST`/`DELETE /api/v1/zones` with `DELETE` CORS & WS broadcasts), `motion_evaluate` worker IPC, and `POST /api/v1/motion/evaluate`.
- Added `#toggleZoneOverlay`, safe SVG dashed `renderZones()`, and `/api/v1/zones` polling in `apps/web`.
- Verified end-to-end via `/opt/homebrew/bin/bun run verify` (`98/98` tests green) plus stock Python `3.12` stdlib check (`20 ok, 1 skipped`).

### Added — P11 (P10 Hardening, `@uvi/object-interactions`, Python Parity & Studio Proximity Overlay)
- Hardened `POST /api/v1/motion/evaluate` to validate every inline zone entry via `validateZonePolygon()` (`400`).
- Added `ObjectZoneOccupancy` and `HandObjectProximity` to `@uvi/contracts`.
- Created `@uvi/object-interactions` and pure-stdlib Python parity (`engines/vision/uvi_vision/interactions.py`) with temporal hold gating, object-only zone occupancy, and mandatory `PROXIMITY_UNCERTAINTY_NOTE`.
- Seeded `object-interactions` module in SQLite, added `interactions_evaluate` worker IPC, `POST /api/v1/interactions/evaluate`, and Studio `#toggleProximityOverlay` + safe SVG `renderProximities()`.
- Verified end-to-end via `/opt/homebrew/bin/bun run verify` (`103/103` tests green) plus stock Python `3.12` stdlib check (`22 ok, 1 skipped`).

### Added — P12 (Event Lifecycle Engine, Immutable Evidence Store & Timeline)
- Extended `@uvi/contracts` with `EventRuleConfig`, `EventCandidateInput`, `EventTimelineFilter`, and `validateEvidenceReference()` (`FRM-004` + frame bounds).
- Created `@uvi/event-engine` (`EventLifecycleEngine`) enforcing `minConfirmFrames >= 3`, `DETECTED → OBSERVING → CONFIRMED → RESOLVED | EXPIRED | DISMISSED`, cooldown deduplication, gap/stale expiry, deep-clone evidence immutability, and prohibited-claim rejection.
- Added `UviDatabase` persistence for `visual_observations`, `events`, append-only `event_evidence`, and `event_relationships`, plus `GET /api/v1/events`, `GET /api/v1/events/:id`, `POST /api/v1/events/ingest`, `PATCH /api/v1/events/:id/state` (`409` on invalid transition), and auth-protected `GET /api/v1/events/export` (JSON & formula-safe CSV).
- Updated `engines/vision/uvi_vision/health.py` to `P12` and added live Studio **Events & Timeline** panel (`#eventsPanel`) with filters, honest empty state, and safe DOM provenance details.
- Verified end-to-end via `/opt/homebrew/bin/bun install --frozen-lockfile --dry-run && /opt/homebrew/bin/bun run verify` (`111/111` tests green) plus stock Python `3.12` stdlib check (`22 ok, 1 skipped`).

### Added — P13 (P12 Hardening & Local AI Companion)
- Hardened P12: added `EventLifecycleEngine.expireAllActive()`, `UviDatabase.getTrackedEntity()` / `expireOpenEvents()`, `trackId` existence/session validation on `POST /api/v1/events/ingest` (`404`/`400`), and open-event expiry on `POST /api/v1/stop-all`.
- Extended `@uvi/contracts` with `AiVlmStatus`, `AiCompanionStatus`, `AiQuestionRequest`, `AiEvidenceContext`, `AiCompanionResponse`, and `validateAiQuestionRequest()`.
- Created `@uvi/ai-companion` with strict loopback `OllamaLoopbackClient`, `isProhibitedQuestion()`, anti-hallucination `enforceGroundingGuard()`, deterministic `answerFromEvidenceOnly()`, and `LocalAiCompanion`.
- Added `GET /api/v1/ai/status` and auth-protected `POST /api/v1/ai/ask` (grounded strictly in `CONFIRMED` events + active non-expired tracks, audited & WS-broadcast), updated `health.py` to `P13`, and added live Studio **AI Companion** panel (`#aiCompanionPanel`).
- Verified end-to-end via `/opt/homebrew/bin/bun install --frozen-lockfile --dry-run && /opt/homebrew/bin/bun run verify` (`119/119` tests green) plus stock Python `3.12` stdlib check (`22 ok, 1 skipped`).

### Added — P14 (P12 Ordering Fix, P13 Hardening, Opt-In Experiences & Safe Local Automations)
- Fixed deterministic frame ordering in `UviDatabase.listEventEvidence()` (`frame_id_end ASC, frame_id_start ASC, created_at_utc ASC, id ASC`).
- Hardened `POST /api/v1/ai/ask` to deduplicate `eventIds` and scope them to `sessionId` when supplied.
- Extended `@uvi/contracts` with P14 DTOs and `validateAutomationRuleCreate()`.
- Created `@uvi/automations-experiences` (`SafeAutomationEngine` with safe local actions allowlist, dry-run preview, cooldown, burst/recursion circuit breakers; `ExperienceManager` with opt-in catalog and instant `stop`/`stopAll`).
- Added `automation_rules` & append-only `automation_executions` SQLite methods, `/api/v1/experiences/*`, `/api/v1/automations/*`, `stop-all` integration, `phase: 'P14'`, and live Studio **Experiences** & **Automations** panels.
- Verified end-to-end via `/opt/homebrew/bin/bun install --frozen-lockfile --dry-run && /opt/homebrew/bin/bun run verify` (`125/125` tests green) plus stock Python `3.12` stdlib check (`22 ok, 1 skipped`).

### Added — P15 (P14 Preview Hardening, Analytics Engine, Heatmaps & Reports)
- Hardened `POST /api/v1/automations/preview` with top-level `FRM-004` raw-media validation and `wouldExecute && rCheck.ok`.
- Extended `@uvi/contracts` with analytics DTOs and `validateHeatmapRequest()`.
- Created `@uvi/analytics` (`isValidatedEvent()`, `computeAnalyticsSummary()`, `computeSpatialHeatmap()`, formula-safe `formatAnalyticsReportCsv()`).
- Added `analytics_snapshots` SQLite CRUD, `/api/v1/analytics/{summary,snapshots,heatmap,export}`, `phase: 'P15'`, and live Studio **Analytics & Reports** panel (`#analyticsPanel`).
- Verified end-to-end via `/opt/homebrew/bin/bun install --frozen-lockfile --dry-run && /opt/homebrew/bin/bun run verify` (`131/131` tests green) plus stock Python `3.12` stdlib check (`22 ok, 1 skipped`).

### Added — P16 (RTSP Redaction Fix, Phase-Gated RTSP Adapter & Multi-Camera Isolation)
- Fixed `redactValue()` in `@uvi/utilities` to redact both `rtsp://` and `rtsps://` credentials including passwords containing `@`.
- Hardened `POST /api/v1/analytics/snapshots` to return `404` on unknown `sessionId`.
- Extended `@uvi/contracts` with `MultiCameraSlotStatus`, `MultiCameraStatusSnapshot`, and `validateRtspRegistration()`.
- Added `sanitizeRtspEndpoint()`, `RtspCameraAdapter`, and `MultiCameraCoordinator` in `@uvi/camera-interfaces` (both phase-gated off by default; `crossCameraReIdEnabled: false`).
- Exposed `redacted_endpoint` and `deleteCamera()` on `UviDatabase`, added `/api/v1/multi-camera/status`, `GET`/`DELETE /api/v1/cameras/:id`, gated session activation (`409`), bumped `phase: 'P16'`, and added live Studio **Multi-Camera & RTSP** panel (`#multiCameraPanel`).
- Verified end-to-end via `/opt/homebrew/bin/bun install --frozen-lockfile --dry-run && /opt/homebrew/bin/bun run verify` (`136/136` tests green) plus stock Python `3.12` stdlib check (`22 ok, 1 skipped`).

### Added — P17 (P16 Hardening, Privacy Retention/Selective Deletion, Endurance Soak & Release Candidate)
- Hardened P16: added `MultiCameraCoordinator.stopSource()` & `syncSessionState()`, `FRM-004` check on `POST /api/v1/cameras`, and ghost-slot cleanup on `DELETE /api/v1/cameras/:id`.
- Extended `@uvi/contracts` with `PRIVACY_DELETE_SCOPES`, `validatePrivacyPolicyUpdate()`, and `validateSelectiveDeleteRequest()`.
- Added `UviDatabase.applyRetentionPolicy()` & `deleteSelectedData()`, `PUT /api/v1/privacy` (`403` on `rawMediaStorageEnabled: true`), `POST /api/v1/privacy/retention/apply`, `POST /api/v1/privacy/delete` (`confirm: "DELETE_SELECTED"`), optional wipe confirmation guard, and `phase: 'P17'`.
- Added 20,000-frame multi-module endurance soak (`apps/local-runtime/src/endurance.test.ts` — `58.78 ms`, bounded queue/trajectories/heap, `0` transient confirmations).
- Added live Studio **Privacy Centre** panel (`#privacyPanel`) with explicit confirmation & in-memory token reuse.
- Verified end-to-end via `/opt/homebrew/bin/bun install --frozen-lockfile --dry-run && /opt/homebrew/bin/bun run verify` (`140/140` tests green) plus stock Python `3.12` stdlib check (`22 ok, 1 skipped`).
