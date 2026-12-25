# P05 Phase Report — Frame Pipeline, Processing Profiles & Backpressure Control

- **Phase**: P05 (including P03/P04 reverification hardening)
- **Status**: `PASS` *(automated tests, 10,000-frame bounded-memory stress test, strict typecheck, lint & frozen-lockfile verified; physical webcam + 30-min live browser endurance soak remain manual)*
- **Date**: 2026-12-25
- **Previous phases**: Stage 1 (`figma-plugin` mock-verified), P00 (`BLOCKED` on live webcam/`mediapipe`/Ollama VLM; `.venv` decode + ORT CoreML measured), P01 (`PASS`), P02 (`PASS` — CI `51773810864`), P03 (`PASS` — CI `51774163223`), P04 (`PASS`)

## 1. Goals

1. Fix reverification audit findings from P03/P04:
   - Guard malformed `%`-encoded URL parameters (`400`, never uncaught `500`).
   - Enforce recursive `FRM-004` raw-media rejection inside the Python vision worker and add validated `analyze_meta` metadata-only IPC command.
2. Build `@uvi/frame-pipeline` with decoupled preview/analysis pacing, bounded drop-oldest queue, monotonic `frameId`, rolling `p50`/`p95` latency, overload hysteresis, and `< 35 ms p95` High Detail gating.
3. Integrate persisted processing profiles and live telemetry endpoints (with WS `runtime.overloaded` broadcasts) into `@uvi/local-runtime` and interactive controls into `apps/web`.

## 2. Requirements Covered

| Requirement ID | Status | Evidence |
|---|---|---|
| `FRM-001` (Decoupled preview vs analysis loop) | `VERIFIED` | `FramePipeline.submitPreviewFrame()` + `pipeline.test.ts` (30 Hz preview vs 6 Hz analysis) |
| `FRM-002` (Bounded drop-oldest backpressure) | `VERIFIED` | `BoundedDropOldestQueue` (`1..16`), `10,000`-frame stress test (`20.78 ms`) |
| `FRM-003` (Monotonic `frameId`, UTC & monotonic clock) | `VERIFIED` | `validateFrameMetadata()` in `@uvi/contracts` + `contracts.test.ts` + `pipeline.test.ts` |
| `FRM-004` (No raw video in JSON/WS/IPC) | `VERIFIED` | Recursive `_find_forbidden_media()` in `worker.py` + `validateWsEnvelope` on `/api/v1/pipeline/telemetry` |
| `OPS-002` (Live queue/drop/FPS/latency/profile telemetry) | `VERIFIED` | `GET /api/v1/profiles`, `POST /api/v1/profiles/active`, `POST /api/v1/pipeline/telemetry`, WS `runtime.overloaded` |
| `PERF-001` / `PERF-002` (Bounded memory & overload shedding) | `VERIFIED` *(automated stress)* | `10,000`-frame stress test conserves counts (`enqueued === processed + dropped + queueDepth`); live 30-min soak pending |
| `UX-002` (Never green `LIVE` on `OVERLOADED`) | `VERIFIED` *(automated)* | `studio.js` transitions stage badge to `OVERLOADED · Reduced Processing` (`pill-warning`) with `Switch to Low Resource` button |

## 3. Decisions

- Kept `BoundedDropOldestQueue` and `FramePipeline` DOM-free so they run identically in Bun tests, local runtime, and future worker hosts.
- Rejected High Detail (`24 FPS`) profile activation with HTTP `409 Conflict` (and disabled `<option>` in Studio UI) unless measured `p95 < 35 ms`.
- Added safe `safeDecodeParam()` in `apps/local-runtime/src/server.ts` so malformed percent-encoded route IDs cleanly return HTTP `400`.
- Extended `worker.py` with recursive `_find_forbidden_media()` and `analyze_meta` metadata-only smoke handler returning honest `detections: []`, `modelsLoaded: false`.

## 4. Files & Modules Changed

| Path | Purpose |
|---|---|
| `apps/local-runtime/src/server.ts` | `safeDecodeParam()`, `phase: 'P05'`, live telemetry state, `/api/v1/profiles`, `/api/v1/profiles/active` (`409` gate), `/api/v1/pipeline/telemetry` (WS `runtime.overloaded`), telemetry reset on `stop-all` |
| `apps/local-runtime/src/db.ts` | Seed `'high-detail'`, add `ProcessingProfileRow`, `listProfiles()`, `getProfile()`, `getActiveProfile()`, `setActiveProfile()` |
| `apps/local-runtime/src/worker-supervisor.ts` & `worker-supervisor.test.ts` | Add `analyze_meta` IPC command with optional `payload` & tests |
| `apps/local-runtime/src/server.test.ts` | Update `phase` assertion to `P05`, test malformed `%` URI (`400`), profiles/gate/unlock, telemetry + WS overload + raw-media rejection, `stop-all` reset |
| `engines/vision/uvi_vision/worker.py` & `tests/test_worker.py` | Recursive `FRM-004` check (nested dicts/lists/data URLs) + `analyze_meta` handler & tests |
| `packages/contracts/src/{index,contracts.test}.ts` | `ProcessingProfileId`, `ProcessingProfileConfig`, `PipelineTelemetrySnapshot`, `validateFrameMetadata()` & tests |
| `packages/frame-pipeline/{package.json,tsconfig.json,src/{profiles,bounded-queue,pipeline,index,pipeline.test}.ts}` | New workspace package implementing bounded drop-oldest queue, profile gating, decoupled scheduler, latency percentiles & overload hysteresis |
| `apps/web/src/{index.html,styles.css,studio.js,app.test.ts}` | Processing Profile selector, gated High Detail option, bounded drop-oldest queue, `p50`/`p95` latency, `OVERLOADED` banner + `Switch to Low Resource` button |
| `package.json` & `bun.lock` | Wired `packages/frame-pipeline` into workspace and `typecheck` |
| `docs/phases/P05_REPORT.md`, `docs/implementation/IMPLEMENTATION_STATUS.md`, `docs/product/REQUIREMENTS_TRACEABILITY.md`, `docs/testing/PERFORMANCE_BASELINE.md`, `README.md`, `CHANGELOG.md` | Phase report, baseline, traceability, and status updates |

## 5. Commands Run & Test Results

```text
/opt/homebrew/bin/bun install && /opt/homebrew/bin/bun install --frozen-lockfile --dry-run && /opt/homebrew/bin/bun run verify — exit 0
  frozen-lockfile: PASS
  lint:            PASS (46 markdown files, 18 app/package source files checked)
  typecheck:       PASS (strict tsc --noEmit across 6 packages/apps)
  test:ts:         39 pass, 0 fail (10,290 expect() calls across 10 files, 352ms)
  test:py:         4 pass, 0 fail (0.051s, Python 3.12.14 .venv)
  test:figma:      13 pass, 0 fail (35,284 expect() calls, 419ms)
```

Total automated tests passing: **56 / 56** (`39` TS + `4` Python + `13` Figma plugin).

## 6. Performance Measurements

| Metric | Value | Hardware / Conditions |
|---|---|---|
| `10,000`-frame `FramePipeline` stress test | **`20.78 ms`** total, queue strictly `<= 4`, exact conservation `enqueued === processed + dropped + queueDepth` | Apple M5, 16 GB RAM, Bun `1.4.5` |
| Vision worker `ping` + `capabilities` + `analyze_meta` IPC round-trip | **`80.70 ms`** incl. subprocess spawn | Apple M5, Python `3.12.14` `.venv` |
| Full `bun run verify` (lint + strict tsc + 56 tests) | ~1s wall time | Apple M5, 16 GB RAM |

## 7. Failures & Fixes

- Reverification caught two latent edge cases before advancing to P05:
  1. Uncaught `decodeURIComponent()` on malformed `%` URI params in `apps/local-runtime/src/server.ts` → fixed with `safeDecodeParam()` returning `400`.
  2. Top-level-only `FORBIDDEN_KEYS` check in `engines/vision/uvi_vision/worker.py` → fixed with recursive `_find_forbidden_media()` scanning nested dicts, lists, and `data:image/`/`data:video/` URLs.

## 8. Unresolved Risks & Blockers

- **Manual browser verification pending**: Physical webcam permission prompt, unplug/reconnect, and live overload/profile switching in Chrome/Safari at `http://127.0.0.1:4174` remain manual steps.
- **Open P00 prerequisites (unchanged)**: `mediapipe` & licensed pretrained model weights (POC B) and running Ollama daemon + VLM (POC C) are required before P06 real model inference and P13 AI Companion.
- **Host Node caveat**: `/opt/homebrew/bin/node` remains broken (`libllhttp.9.4.dylib`); continue using `/opt/homebrew/bin/bun` (`bun --bun x tsc`).
- **Figma Desktop visual check**: Manual import & `Present (▶)` verification of `figma-plugin/manifest.json` remains pending.

## 9. Acceptance Checklist

- [x] Malformed URI `%` encoding returns `400` instead of `500`.
- [x] Vision worker recursively enforces `FRM-004` and validates `analyze_meta` payloads.
- [x] `@uvi/frame-pipeline` enforces bounded drop-oldest backpressure, monotonic `frameId`, `p50`/`p95` latency, overload hysteresis, and `< 35 ms` High Detail gate.
- [x] Local runtime exposes persisted profiles, gated switching (`409`), live telemetry ingestion (`FRM-004` validated), WS `runtime.overloaded` broadcast, and `stop-all` reset.
- [x] Camera Studio UI displays profile selector, queue depth, dropped frames, `p50`/`p95` latency, and `OVERLOADED` recovery banner (never green `LIVE`).
- [x] `bun install --frozen-lockfile --dry-run && bun run verify` exits `0` with `56/56` tests green.
- [ ] Physical webcam check & 30-min live browser endurance soak (manual).

## 10. Next-Phase Readiness & Exact Next Action

- P05 automated exit gate is **PASS**.
- Next exact action: Proceed to **P06 — Person & Object Detection Engine** (resolve/verify approved pretrained model weights & licences in `models/manifests/` first — never ship unapproved weights — and implement the pluggable detection adapter with honest unavailable-model fallback).
