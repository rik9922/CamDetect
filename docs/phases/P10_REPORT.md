# P10 Phase Report — Motion, Activity & Zone Intelligence

- **Phase**: P10
- **Status**: `PASS` *(normalized motion, calibration-honest distance/speed gating, polygon zone transitions, pure-stdlib Python parity, SQLite zones CRUD, runtime API, and Studio dashed zone overlay verified)*
- **Date**: 2026-12-25
- **Previous phases**: Stage 1 (`figma-plugin` mock-verified), P00 (`BLOCKED` on live webcam/`mediapipe`/Ollama VLM; `.venv` decode + ORT CoreML measured), P01 (`PASS`), P02–P07 (`PASS` — CI green), P08 (`PASS`), P09 (`PASS`)

## 1. Goals

1. Extend `@uvi/contracts` with `NormalizedPoint`, `ZonePolygon`, `SpatialCalibration`, `MotionDirection`, `MotionObservation`, `ZoneTransition`, and `validateZonePolygon()`.
2. Create `@uvi/motion-zones` with `isPointInPolygon()`, calibration-honest `analyzeTrackMotion()`, and `ZoneActivityMonitor` (`entered` / `dwelling` / `exited`).
3. Add pure-stdlib Python parity (`engines/vision/uvi_vision/motion.py`) and worker `motion_evaluate` IPC command.
4. Seed `motion-zones` module in SQLite, add `zones` CRUD (`GET`/`POST`/`DELETE /api/v1/zones`, `DELETE` added to CORS), and add `POST /api/v1/motion/evaluate`.
5. Add `#toggleZoneOverlay` and safe SVG dashed amber polygon rendering (`renderZones()`) in `apps/web`.

## 2. Requirements Covered

| Requirement ID | Status | Evidence |
|---|---|---|
| `MOT-001` (Motion direction, zone crossings, no uncalibrated physical speed/distance) | `VERIFIED` | `@uvi/motion-zones` (`motion-zones.test.ts`), `motion.py` (`test_motion.py`), `server.test.ts` (uncalibrated returns `null` `m`/`m/s`; calibrated computes exact `m`/`m/s`) |
| `OPS-002` / `FRM-004` (Zone persistence, IPC & raw-media rejection) | `VERIFIED` | `POST`/`GET`/`DELETE /api/v1/zones` (unknown camera `404`, bad polygon `400`, malformed URI `400`, WS `zone.updated`), `motion_evaluate` IPC |
| `UX-001` (Independent dashed zone SVG overlay) | `VERIFIED` *(automated)* | `#toggleZoneOverlay`, `renderZones()` (`data-layer="zone"`, dashed `#C58A35`), legend updated `Zone (planned)` → `Zone` |

## 3. Decisions

- Enforced strict calibration honesty: `physicalDistanceMeters` and `physicalSpeedMetersPerSec` are strictly `null` unless an explicit positive finite `SpatialCalibration` is supplied.
- Kept `engines/vision/uvi_vision/motion.py` pure stdlib (`math`) so all 21 Python tests run on stock Python `3.12` CI (only the optional `cv2`/`numpy` letterbox test skips without `.venv`).
- Added `DELETE` to CORS `access-control-allow-methods` in `apps/local-runtime/src/server.ts`.

## 4. Files & Modules Changed

| Path | Purpose |
|---|---|
| `packages/contracts/src/{index,contracts.test}.ts` | `NormalizedPoint`, `ZonePolygon`, `SpatialCalibration`, `MotionDirection`, `MotionObservation`, `ZoneTransition`, `validateZonePolygon()` & tests |
| `packages/motion-zones/{package.json,tsconfig.json,src/{geometry,zone-monitor,index,motion-zones.test}.ts}` | Ray-casting polygon check, calibration-honest motion analyzer, `ZoneActivityMonitor` & tests |
| `engines/vision/uvi_vision/{motion,health,worker}.py` | Pure-stdlib Python motion/zone parity, `phase: "P10"`, worker `motion_evaluate` |
| `engines/vision/tests/{test_motion,test_health,test_worker}.py` | Polygon, calibration, zone transition, health, and IPC tests |
| `apps/local-runtime/{package.json,src/{db,db.test,worker-supervisor,worker-supervisor.test,server,server.test}.ts}` | Seeded `motion-zones`, `zones` CRUD, `DELETE` CORS, `motion_evaluate` IPC, `/api/v1/zones`, `/api/v1/motion/evaluate`, `phase: 'P10'` |
| `apps/web/src/{index.html,studio.js,app.test.ts}` | `#toggleZoneOverlay`, safe SVG `renderZones()`, `/api/v1/zones` polling, legend update |
| `package.json` & `bun.lock` | Wired `packages/motion-zones` into workspace and `typecheck` |
| `docs/phases/P10_REPORT.md`, `docs/implementation/IMPLEMENTATION_STATUS.md`, `docs/product/REQUIREMENTS_TRACEABILITY.md`, `README.md`, `CHANGELOG.md` | Phase report, traceability & status |

## 5. Commands Run & Test Results

```text
/opt/homebrew/bin/bun install && /opt/homebrew/bin/bun install --frozen-lockfile --dry-run && /opt/homebrew/bin/bun run verify && /opt/homebrew/bin/python3.12 -m unittest discover -s engines/vision/tests -p "test_*.py" -v — exit 0
  frozen-lockfile: PASS
  lint:            PASS (51 markdown files, 34 app/package source files checked)
  typecheck:       PASS (strict tsc --noEmit across 11 packages/apps)
  test:ts:         64 pass, 0 fail (10,550 expect() calls across 15 files, 482ms)
  test:py (.venv): 21 pass, 0 fail (0.019s)
  test:py (stock): 20 ok, 1 skipped (numpy/cv2 absent), 0 fail (0.013s)
  test:figma:      13 pass, 0 fail (35,284 expect() calls, 420ms)
```

Total automated tests passing: **98 / 98** (`64` TS + `21` Python `.venv` + `13` Figma plugin).

## 6. Performance Measurements

| Metric | Value | Hardware / Conditions |
|---|---|---|
| Full `bun run verify` (lint + 11 strict `tsc` + 98 tests) | ~1.2s wall time | Apple M5, 16 GB RAM, Bun `1.4.5` |
| Python `.venv` test suite (21 tests) | `0.019s` | Python `3.12.14` `.venv` |
| Stock Python `3.12` stdlib suite | `0.013s` (`20 ok, 1 skipped`) | `/opt/homebrew/bin/python3.12` |

## 7. Failures & Fixes

- None encountered during P10 build or verification.

## 8. Unresolved Risks & Blockers

- **Pretrained weight approval blocker (unchanged)**: Live camera tracks feeding motion/zone rules still await approved pretrained detector checkpoints (`UNDER_EVALUATION`).
- **Open P00 prerequisites (unchanged)**: Physical webcam browser check, Ollama daemon + licensed VLM (POC C), and live Figma Desktop visual import remain pending.
- **Host Node caveat**: `/opt/homebrew/bin/node` remains broken (`libllhttp.9.4.dylib`); continue using `/opt/homebrew/bin/bun` (`bun --bun x tsc`).

## 9. Acceptance Checklist

- [x] `@uvi/motion-zones` & pure-stdlib Python `motion.py` match on polygon containment, direction, calibration gating, and `entered`/`dwelling`/`exited`.
- [x] Uncalibrated motion strictly returns `null` physical distance/speed.
- [x] `zones` CRUD persisted in SQLite (`GET`/`POST`/`DELETE /api/v1/zones`) with `DELETE` CORS & WS broadcasts.
- [x] Studio renders safe dashed SVG zone polygons (`renderZones()`) with `#toggleZoneOverlay`.
- [x] `bun install --frozen-lockfile --dry-run && bun run verify` exits `0` with `98/98` tests green.

## 10. Next-Phase Readiness & Exact Next Action

- P10 automated engineering scope is **PASS**.
- Next exact action: Proceed to **P11 — Object-Zone & Hand-Object Proximity Intelligence (`OBJ-001`)** (spatial/temporal object-zone occupancy and hand-to-object proximity without intent inference, TS + Python parity, runtime module & API).
