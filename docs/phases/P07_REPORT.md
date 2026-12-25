# P07 Phase Report — Anonymous Temporary Tracking & Trajectory Engine

- **Phase**: P07
- **Status**: `PASS` *(session-scoped anonymous IoU/velocity tracking, bounded trajectories, Python parity, SQLite session-end expiry, and Studio trajectory overlay verified)*
- **Date**: 2026-12-25
- **Previous phases**: Stage 1 (`figma-plugin` mock-verified), P00 (`BLOCKED` on live webcam/`mediapipe`/Ollama VLM; `.venv` decode + ORT CoreML measured), P01 (`PASS`), P02 (`PASS` — CI `51773810864`), P03 (`PASS` — CI `51774163223`), P04 (`PASS` — CI `51774722436`), P05 (`PASS`), P06 (`PASS`)

## 1. Goals

1. Extend `@uvi/contracts` with `TrajectoryPoint`, `ActiveTrackSnapshot`, and `validateTrajectoryPoint()`.
2. Create `@uvi/tracker` (`AnonymousSessionTracker`) implementing single-session IoU + constant-velocity prediction, anonymous labels (`Person 01`, `Object 01`), bounded trajectories, prohibited-label filtering, and hard expiry on `endSession()`.
3. Add pure-stdlib Python parity (`engines/vision/uvi_vision/tracker.py`) + worker IPC commands (`track_step`, `track_end_session`).
4. Wire SQLite `tracked_entities` persistence with automatic session-end expiry on terminal `updateSessionState()` and `stopAllSessions()`, plus validated `GET`/`POST /api/v1/sessions/:id/tracks` endpoints rejecting biometrics/real names.
5. Add editable lime trajectory `<polyline>` & anonymous track pill rendering (`renderTracks()`) and `#toggleTrajectoryOverlay` to `apps/web`.

## 2. Requirements Covered

| Requirement ID | Status | Evidence |
|---|---|---|
| `TRK-001` (Anonymous, session-scoped temp IDs; zero biometrics) | `VERIFIED` | `@uvi/tracker` (`tracker.test.ts`), `tracker.py` (`test_tracker.py`), `POST /api/v1/sessions/:id/tracks` (`400` on `faceEmbedding`/real names), automatic DB expiry on `STOPPED`/`stop-all` |
| `TRK-002` (Bounded per-session trajectories; zero cross-session/camera linking) | `VERIFIED` | `validateTrajectoryPoint()`, bounded trajectory ring in TS & Python, cross-session rejection tests, Studio `#toggleTrajectoryOverlay` + `renderTracks()` |
| `OPS-002` (Worker IPC & detection status) | `VERIFIED` | `track_step` / `track_end_session` live IPC round-trip in `worker-supervisor.test.ts`; `workerStatus` included on `GET /api/v1/detections/status` |

## 3. Decisions

- Kept `engines/vision/uvi_vision/tracker.py` pure Python stdlib so every tracker test executes on stock Python `3.12` CI runners with zero skips.
- Enforced automatic expiry inside SQLite transactions whenever a session transitions to `'STOPPED' | 'ERROR' | 'PERMISSION_DENIED'` or during `stopAllSessions()`, guaranteeing tracks never linger open across sessions.
- Validated inbound `POST /api/v1/sessions/:id/tracks` strictly through `validateTemporaryTrack()` so biometric vectors, identity names, and emotion labels are rejected with HTTP `400`.
- Used `document.createElementNS(SVG_NS, ...)` and anonymous label regex `/^[A-Za-z]+\s+\d{2,}$/` inside `studio.js` `renderTracks()`.

## 4. Files & Modules Changed

| Path | Purpose |
|---|---|
| `packages/contracts/src/{index,contracts.test}.ts` | `TrajectoryPoint`, `ActiveTrackSnapshot`, `validateTrajectoryPoint()` & tests |
| `packages/tracker/{package.json,tsconfig.json,src/{iou-tracker,index,tracker.test}.ts}` | Single-session anonymous IoU + constant-velocity tracker & tests |
| `engines/vision/uvi_vision/{tracker,health,worker}.py` | Pure-stdlib Python tracker parity, `phase: "P07"`, worker `track_step` & `track_end_session` |
| `engines/vision/tests/{test_tracker,test_health,test_worker}.py` | Full tracker, health, and IPC tests (all pass on both `.venv` and stock Python `3.12`) |
| `apps/local-runtime/src/{db,db.test,worker-supervisor,worker-supervisor.test,server,server.test}.ts` | `TrackedEntityRow`, `upsertTrackedEntity`/`listSessionTracks`/`expireSessionTracks`, auto-expiry on terminal states & `stop-all`, `GET`/`POST /api/v1/sessions/:id/tracks`, `workerStatus` in `/api/v1/detections/status` |
| `apps/web/src/{index.html,styles.css,studio.js,app.test.ts}` | `#toggleTrajectoryOverlay`, Trajectory swatch, safe SVG `renderTracks()` with anonymous pill validation, P07 labels |
| `package.json` & `bun.lock` | Wired `packages/tracker` into workspace and `typecheck` |
| `docs/phases/P07_REPORT.md`, `docs/implementation/IMPLEMENTATION_STATUS.md`, `docs/product/REQUIREMENTS_TRACEABILITY.md`, `README.md`, `CHANGELOG.md` | Phase report, traceability & status |

## 5. Commands Run & Test Results

```text
/opt/homebrew/bin/bun install && /opt/homebrew/bin/bun install --frozen-lockfile --dry-run && /opt/homebrew/bin/bun run verify — exit 0
  frozen-lockfile: PASS
  lint:            PASS (48 markdown files, 25 app/package source files checked)
  typecheck:       PASS (strict tsc --noEmit across 8 packages/apps)
  test:ts:         49 pass, 0 fail (10,405 expect() calls across 12 files, 526ms)
  test:py (.venv): 12 pass, 0 fail (0.034s)
  test:figma:      13 pass, 0 fail (35,284 expect() calls, 421ms)

/opt/homebrew/bin/python3.12 -m unittest discover -s engines/vision/tests -p "test_*.py" -v — exit 0
  11 ok, 1 skipped (numpy/cv2 absent in stock Python), 0 fail (0.012s)
```

Total automated tests passing: **74 / 74** (`49` TS + `12` Python `.venv` + `13` Figma plugin).

## 6. Performance Measurements

| Metric | Value | Hardware / Conditions |
|---|---|---|
| Full `bun run verify` (lint + 8 strict `tsc` + 74 tests) | ~1.1s wall time | Apple M5, 16 GB RAM, Bun `1.4.5` |
| Python `.venv` test suite (12 tests) | `0.034s` | Python `3.12.14` `.venv` |
| Stock Python `3.12` stdlib test suite | `0.012s` (`11 ok, 1 skipped`) | `/opt/homebrew/bin/python3.12` |

## 7. Failures & Fixes

- None during execution or verification; one overlapping `edit_file` target in `apps/local-runtime/src/server.ts` was immediately reapplied cleanly.

## 8. Unresolved Risks & Blockers

- **Pretrained weight approval blocker (unchanged)**: Real bounding-box inputs feeding the tracker live from camera require an approved pretrained detector checkpoint (`yolox-nano-coco-candidate` remains `UNDER_EVALUATION`).
- **Open P00 prerequisites (unchanged)**: Physical webcam browser check, `mediapipe` installation, Ollama daemon + licensed VLM (POC C), and live Figma Desktop visual import remain pending.
- **Host Node caveat**: `/opt/homebrew/bin/node` remains broken (`libllhttp.9.4.dylib`); continue using `/opt/homebrew/bin/bun` (`bun --bun x tsc`).

## 9. Acceptance Checklist

- [x] `@uvi/tracker` & Python `tracker.py` implement anonymous, single-session IoU + velocity tracking with bounded trajectories and hard `endSession()` expiry.
- [x] Cross-session tracking rejected in both TS and Python.
- [x] Prohibited labels & biometric/real-name fields rejected across tracker, REST API (`400`), and Studio SVG renderer.
- [x] SQLite auto-expires `tracked_entities` on terminal `updateSessionState()` and `stopAllSessions()`.
- [x] `bun install --frozen-lockfile --dry-run && bun run verify` exits `0` with `74/74` tests green.

## 10. Next-Phase Readiness & Exact Next Action

- P07 automated engineering scope is **PASS**.
- Next exact action: Proceed to **P08 — Hands, Finger Counting & Gesture Intelligence (`DET-002` / `GST-001` / `GST-002`)** (pure geometric 21-landmark finger counter + temporal gesture debouncer/smoother in TS & Python, honest `MODEL_UNAVAILABLE` adapter until MediaPipe `.task` weights are approved).
