# P06 Phase Report — Person & Object Detection Engine

- **Phase**: P06 (including P02–P05 reverification polish)
- **Status**: `PASS` *(pluggable adapter, preprocessing/NMS, SEC-004 manifest/SHA-256 gate, module APIs, and Studio SVG overlay verified; real live bounding-box inference remains honestly gated on approved pretrained weights)*
- **Date**: 2026-12-25
- **Previous phases**: Stage 1 (`figma-plugin` mock-verified), P00 (`BLOCKED` on live webcam/`mediapipe`/Ollama VLM; `.venv` decode + ORT CoreML measured), P01 (`PASS`), P02 (`PASS` — CI `51773810864`), P03 (`PASS` — CI `51774163223`), P04 (`PASS`), P05 (`PASS`)

## 1. Goals

1. Apply P02–P05 reverification polish:
   - Add `workflow_dispatch:` trigger to `.github/workflows/ci.yml`.
   - Update `engines/vision/uvi_vision/health.py` phase metadata to `P06`.
   - Add candidate manifest `models/manifests/yolox-nano-coco-candidate.manifest.json` (`UNDER_EVALUATION`, zeroed SHA-256).
2. Build `@uvi/model-interfaces` with prohibited-label filtering, class-aware NMS, IoU, and honest `UnavailableModelDetector` fallback.
3. Build Python `OnnxObjectDetector` with letterbox/unmap geometry, class-aware NMS, strict `SEC-004` manifest/SHA-256 gate, and graceful stdlib fallback for minimal CI runners.
4. Seed `human-detection` and `object-detection` modules in SQLite, add validated `PATCH /api/v1/modules/:id` + `GET /api/v1/detections/status`, and add editable SVG detection overlay controls to `apps/web`.

## 2. Requirements Covered

| Requirement ID | Status | Evidence |
|---|---|---|
| `DET-001` (Pluggable person/object detection, no unapproved weights) | `VERIFIED` *(engine & gate; live weights pending approval)* | `@uvi/model-interfaces`, `engines/vision/uvi_vision/detector.py`, `GET /api/v1/detections/status` returns `MODEL_UNAVAILABLE`, `modelLoaded: false`, `[]` |
| `SEC-004` (Manifest `APPROVED` + SHA-256 gate before load) | `VERIFIED` | `verify_model_manifest_and_weights()` + `test_detector.py` (blocks `UNDER_EVALUATION` & SHA-256 mismatch) |
| `UX-001` / `UX-002` (Editable SVG overlay & honest status) | `VERIFIED` *(automated)* | `#detectionOverlay`, `renderDetections()` (prohibited-label filter, safe SVG DOM), `Model Unavailable · No Approved Weights` pill |
| `OPS-002` (Module config & worker status IPC) | `VERIFIED` | `PATCH /api/v1/modules/:id` (auth, bounds `400`, URI `400`, WS `module.updated`), worker `detect_status` command |

## 3. Decisions

- Kept **all** model candidates (`mediapipe-hand-landmarker-candidate`, `yolox-nano-coco-candidate`) strictly `UNDER_EVALUATION` with zeroed SHA-256 placeholders until exact primary-source weight licences and artifact hashes are verified.
- Guarded `numpy`, `cv2`, and `onnxruntime` imports in `detector.py` so `test_detector.py` passes cleanly both inside `.venv` (full frame-0 letterbox/unmap test) and on stock Python `3.12` CI runners (`skipTest`).
- Filtered prohibited labels (`identity`, `face_id`, `emotion`, `smiling`, `suspicious`, `age`, `gender`, `ethnicity`, `medical_diagnosis`, etc.) in **three** independent layers: `@uvi/model-interfaces`, Python `detector.py`, and browser `studio.js`.
- Used `document.createElementNS('http://www.w3.org/2000/svg', ...)` and `textContent` for detection overlays (no `innerHTML`).

## 4. Files & Modules Changed

| Path | Purpose |
|---|---|
| `.github/workflows/ci.yml` | Added `workflow_dispatch:` manual CI trigger |
| `engines/vision/uvi_vision/{health,detector,worker}.py` | Updated phase to `P06`; added `OnnxObjectDetector`, letterbox/unmap, class-aware NMS, prohibited-label filter, `SEC-004` manifest/SHA-256 gate, worker `detect_status` |
| `engines/vision/tests/{test_health,test_detector,test_worker}.py` | Full `.venv` + stock stdlib tests for detector, round-trip on frame 0 of `synthetic_test_clip.mp4`, SHA-256 gate, and `detect_status` |
| `models/manifests/yolox-nano-coco-candidate.manifest.json` | Candidate ONNX detection manifest (`UNDER_EVALUATION`, zeroed SHA-256) |
| `packages/model-interfaces/{package.json,tsconfig.json,src/{types,filters,nms,unavailable-detector,index,model-interfaces.test}.ts}` | New TS package with prohibited-label filter, box validation, IoU, class-aware NMS, honest fallback adapter & tests |
| `apps/local-runtime/src/{db,db.test,worker-supervisor,worker-supervisor.test,server,server.test}.ts` | Seeded `human-detection` & `object-detection`, `updateModule()`, `detect_status` IPC, `PATCH /api/v1/modules/:id`, `GET /api/v1/detections/status`, WS `module.updated` |
| `apps/web/src/{index.html,styles.css,studio.js,app.test.ts}` | Editable SVG `#detectionOverlay`, **Detection Overlays** card, `Model Unavailable` badge, Person/Object toggles, Confidence slider, legend & `/api/v1/detections/status` polling |
| `package.json` & `bun.lock` | Wired `packages/model-interfaces` into workspace and `typecheck` |
| `docs/phases/P06_REPORT.md`, `docs/implementation/IMPLEMENTATION_STATUS.md`, `docs/product/REQUIREMENTS_TRACEABILITY.md`, `docs/licensing/MODEL_ASSET_REGISTER.md`, `README.md`, `CHANGELOG.md` | Phase report, model register update, traceability & status |

## 5. Commands Run & Test Results

```text
/opt/homebrew/bin/bun install && /opt/homebrew/bin/bun install --frozen-lockfile --dry-run && /opt/homebrew/bin/bun run verify — exit 0
  frozen-lockfile: PASS
  lint:            PASS (47 markdown files, 23 app/package source files checked)
  typecheck:       PASS (strict tsc --noEmit across 7 packages/apps)
  test:ts:         44 pass, 0 fail (10,362 expect() calls across 11 files, 392ms)
  test:py (.venv): 8 pass, 0 fail (0.032s, Python 3.12.14 + cv2/numpy/onnxruntime)
  test:figma:      13 pass, 0 fail (35,284 expect() calls, 421ms)

/opt/homebrew/bin/python3.12 -m unittest discover -s engines/vision/tests -p "test_*.py" -v — exit 0
  7 ok, 1 skipped (numpy/cv2 absent in stock Python), 0 fail (0.011s)
```

Total automated tests passing: **65 / 65** (`44` TS + `8` Python `.venv` + `13` Figma plugin).

## 6. Performance Measurements

| Metric | Value | Hardware / Conditions |
|---|---|---|
| Full `bun run verify` (lint + 7 strict `tsc` + 65 tests) | ~1s wall time | Apple M5, 16 GB RAM, Bun `1.4.5` |
| Python `test_detector` + `test_worker` + `test_health` (incl. MP4 frame-0 letterbox) | `0.032s` | `.venv` Python `3.12.14`, `cv2 5.1.0`, `numpy 2.5.5`, `onnxruntime 1.32.0` |
| Stock Python `3.12` stdlib test run (CI parity) | `0.011s` (`7 ok, 1 skipped`) | `/opt/homebrew/bin/python3.12` |

## 7. Failures & Fixes

- None encountered during P06 implementation or verification; both `.venv` and stock Python `3.12` test runs passed on the first run.

## 8. Unresolved Risks & Blockers

- **Pretrained weight approval blocker (for live detections)**: Neither `yolox-nano-coco-candidate` nor `mediapipe-hand-landmarker-candidate` has an approved primary-source weight licence + verified SHA-256 hash yet. Real tensor output decoding is deferred until an approved checkpoint is finalized.
- **Open P00 prerequisites (unchanged)**: Physical webcam browser check, `mediapipe` installation, Ollama daemon + licensed VLM (POC C), and live Figma Desktop visual import remain pending.
- **Host Node caveat**: `/opt/homebrew/bin/node` remains broken (`libllhttp.9.4.dylib`); continue using `/opt/homebrew/bin/bun` (`bun --bun x tsc`).

## 9. Acceptance Checklist

- [x] `workflow_dispatch:` added to `.github/workflows/ci.yml` and `health.py` updated to `P06`.
- [x] `@uvi/model-interfaces` enforces prohibited-label filtering, box validation, class-aware NMS, and honest `UnavailableModelDetector`.
- [x] Python `OnnxObjectDetector` enforces `SEC-004` (`APPROVED` + SHA-256) and passes in both `.venv` and stock stdlib Python `3.12`.
- [x] `human-detection` and `object-detection` seeded in SQLite with validated `PATCH /api/v1/modules/:id` and `GET /api/v1/detections/status`.
- [x] Studio UI displays editable `#detectionOverlay` SVG, honest `Model Unavailable` badge, Person/Object toggles, Confidence slider, and Overlay Legend.
- [x] `bun install --frozen-lockfile --dry-run && bun run verify` exits `0` with `65/65` tests green.
- [ ] Approved pretrained detection checkpoint + real-weight latency benchmark (licence-gated).

## 10. Next-Phase Readiness & Exact Next Action

- P06 automated engineering scope is **PASS** (zero fabricated detections; model-loading gate verified).
- Next exact action: Proceed to **P07 — Anonymous Temporary Tracking & Trajectory Engine (`TRK-001` / `TRK-002`)** (IoU/Kalman session-scoped `Person 01` tracker with automatic session-end expiry, zero biometric features, and per-session trajectory buffer).
