# P11 Phase Report — Object-Zone & Hand-Object Proximity Intelligence

- **Phase**: P11 (including P10 inline zone validation hardening)
- **Status**: `PASS` *(object-zone occupancy, temporal hand-object 2D proximity with non-intent uncertainty, pure-stdlib Python parity, runtime API/module, and Studio proximity overlay verified)*
- **Date**: 2026-12-25
- **Previous phases**: Stage 1 (`figma-plugin` mock-verified), P00 (`BLOCKED` on live webcam/`mediapipe`/Ollama VLM; `.venv` decode + ORT CoreML measured), P01 (`PASS`), P02–P09 (`PASS` — all 8 GitHub Actions CI runs green), P10 (`PASS`)

## 1. Goals

1. Harden `POST /api/v1/motion/evaluate` to validate every inline zone entry via `validateZonePolygon()` (`400` on invalid polygons).
2. Add `ObjectZoneOccupancy` and `HandObjectProximity` to `@uvi/contracts`.
3. Create `@uvi/object-interactions` and pure-stdlib Python parity (`engines/vision/uvi_vision/interactions.py`) tracking object-zone `entered`/`dwelling`/`exited` (excluding `person` tracks) and hand-to-object 2D proximity with temporal hold & explicit `PROXIMITY_UNCERTAINTY_NOTE`.
4. Seed `object-interactions` in SQLite, add worker `interactions_evaluate` IPC, add `POST /api/v1/interactions/evaluate`, and add `#toggleProximityOverlay` + safe SVG `renderProximities()` in `apps/web`.

## 2. Requirements Covered

| Requirement ID | Status | Evidence |
|---|---|---|
| `OBJ-001` (Object-zone occupancy & hand-object proximity without intent inference) | `VERIFIED` | `@uvi/object-interactions` (`object-interactions.test.ts`), `interactions.py` (`test_interactions.py`), `POST /api/v1/interactions/evaluate` |
| `MOT-001` / `FRM-004` (P10 inline zone hardening & raw-media guard) | `VERIFIED` | `server.test.ts` rejects invalid inline zones (`400`) & raw media on `/api/v1/interactions/evaluate` (`400`) |
| `UX-001` (Independent proximity overlay with `2D only` honesty tag) | `VERIFIED` *(automated)* | `#toggleProximityOverlay`, safe SVG `renderProximities()` (`data-layer="proximity"`) |

## 3. Decisions

- Kept `engines/vision/uvi_vision/interactions.py` pure stdlib (`math`) so all 23 Python tests run on stock Python `3.12` CI (only optional `cv2`/`numpy` letterbox skips without `.venv`).
- Attached mandatory `PROXIMITY_UNCERTAINTY_NOTE` (`"2D image-space proximity only; cannot confirm physical contact, grasping, or user intent."`) on every `HandObjectProximity` output.
- Used temporal hold gating (`minHoldMs = 300` default) in `ObjectInteractionMonitor` so single-frame pass-bys do not falsely trigger `near: true`.

## 4. Files & Modules Changed

| Path | Purpose |
|---|---|
| `packages/contracts/src/index.ts` | `ObjectZoneOccupancy`, `HandObjectProximity` |
| `packages/object-interactions/{package.json,tsconfig.json,src/{proximity,index,object-interactions.test}.ts}` | `pointToBoxDistanceNorm()`, `ObjectInteractionMonitor`, `PROXIMITY_UNCERTAINTY_NOTE` & tests |
| `engines/vision/uvi_vision/{interactions,health,worker}.py` | Pure-stdlib Python parity, `phase: "P11"`, worker `interactions_evaluate` |
| `engines/vision/tests/{test_interactions,test_health,test_worker}.py` | Distance, occupancy, hold, uncertainty, health, and IPC tests |
| `apps/local-runtime/{package.json,src/{db,db.test,worker-supervisor,worker-supervisor.test,server,server.test}.ts}` | P10 inline-zone check, seeded `object-interactions`, `interactions_evaluate` IPC, `POST /api/v1/interactions/evaluate`, `phase: 'P11'` |
| `apps/web/src/{index.html,studio.js,app.test.ts}` | `#toggleProximityOverlay`, safe SVG `renderProximities()` (`near · 2D only`) |
| `package.json` & `bun.lock` | Wired `packages/object-interactions` into workspace and `typecheck` |
| `docs/phases/P11_REPORT.md`, `docs/implementation/IMPLEMENTATION_STATUS.md`, `docs/product/REQUIREMENTS_TRACEABILITY.md`, `README.md`, `CHANGELOG.md` | Phase report, traceability & status |

## 5. Commands Run & Test Results

```text
/opt/homebrew/bin/bun install && /opt/homebrew/bin/bun install --frozen-lockfile --dry-run && /opt/homebrew/bin/bun run verify && /opt/homebrew/bin/python3.12 -m unittest discover -s engines/vision/tests -p "test_*.py" -v — exit 0
  frozen-lockfile: PASS
  lint:            PASS (52 markdown files, 36 app/package source files checked)
  typecheck:       PASS (strict tsc --noEmit across 12 packages/apps)
  test:ts:         67 pass, 0 fail (10,577 expect() calls across 16 files, 470ms)
  test:py (.venv): 23 pass, 0 fail (0.020s)
  test:py (stock): 22 ok, 1 skipped (numpy/cv2 absent), 0 fail (0.012s)
  test:figma:      13 pass, 0 fail (35,284 expect() calls, 414ms)
```

Total automated tests passing: **103 / 103** (`67` TS + `23` Python `.venv` + `13` Figma plugin).

## 6. Performance Measurements

| Metric | Value | Hardware / Conditions |
|---|---|---|
| Full `bun run verify` (lint + 12 strict `tsc` + 103 tests) | ~1.2s wall time | Apple M5, 16 GB RAM, Bun `1.4.5` |
| Python `.venv` test suite (23 tests) | `0.020s` | Python `3.12.14` `.venv` |
| Stock Python `3.12` stdlib suite | `0.012s` (`22 ok, 1 skipped`) | `/opt/homebrew/bin/python3.12` |

## 7. Failures & Fixes

- P10 reverification hardened inline `zones` validation on `POST /api/v1/motion/evaluate` (`400` on invalid polygon).
- Zero failures during P11 build and verification.

## 8. Unresolved Risks & Blockers

- **Pretrained weight approval blocker (unchanged)**: Live camera detections/landmarks feeding object interactions still await approved model checkpoints (`UNDER_EVALUATION`).
- **Open P00 prerequisites (unchanged)**: Physical webcam browser check, Ollama daemon + licensed VLM (POC C), and live Figma Desktop visual import remain pending.
- **Host Node caveat**: `/opt/homebrew/bin/node` remains broken (`libllhttp.9.4.dylib`); continue using `/opt/homebrew/bin/bun` (`bun --bun x tsc`).

## 9. Acceptance Checklist

- [x] P10 inline zone validation hardened (`400` on invalid inline zones).
- [x] `@uvi/object-interactions` & pure-stdlib Python `interactions.py` enforce temporal hold, ignore `person` tracks for object-zone occupancy, and emit `PROXIMITY_UNCERTAINTY_NOTE`.
- [x] `object-interactions` seeded in SQLite; `POST /api/v1/interactions/evaluate` enforces `FRM-004`, hand validation, and inline zone validation.
- [x] Studio renders safe SVG proximity connectors (`renderProximities()`) tagged `near · 2D only`.
- [x] `bun install --frozen-lockfile --dry-run && bun run verify` exits `0` with `103/103` tests green.

## 10. Next-Phase Readiness & Exact Next Action

- P11 automated engineering scope is **PASS**.
- Next exact action: Proceed to **P12 — Event Engine, Evidence Store & Timeline (`EVT-001` / `EVT-002` / `EVT-003`)** (persisted event lifecycle `DETECTED → OBSERVING → CONFIRMED → EXPIRED | RESOLVED | DISMISSED`, immutable `event_evidence` frame references, timeline query/filter API, and Studio Events view).
