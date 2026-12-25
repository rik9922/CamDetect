Current phase: P16
Phase status: PASS
Previous phases: Stage 1 figma-plugin reverification (PASS — mock-verified), P00 (BLOCKED on live webcam/mediapipe/Ollama VLM; .venv decode + ORT CoreML measured), P01 (PASS), P02–P15 (PASS — CI green)
Implemented:
- `@uvi/utilities` fix: `redactValue()` now redacts both `rtsp://` and `rtsps://` credentials including passwords containing `@`.
- P15 hardening: `POST /api/v1/analytics/snapshots` returns `404` for unknown `sessionId`.
- `@uvi/contracts`: `MultiCameraSlotStatus`, `MultiCameraStatusSnapshot`, `validateRtspRegistration()`.
- `@uvi/camera-interfaces`: `sanitizeRtspEndpoint()`, `RtspCameraAdapter` (phase-gated, licence-acknowledged, zero credential storage, never fakes `LIVE`), `MultiCameraCoordinator` (default single-camera gate, bounded concurrency, `crossCameraReIdEnabled: false`).
- Local runtime (`apps/local-runtime`): `redacted_endpoint` & `deleteCamera()` on `UviDatabase`, `/api/v1/multi-camera/status`, `GET`/`DELETE /api/v1/cameras/:id`, gated RTSP & multi-camera enforcement (`403`/`409`), `phase: 'P16'`.
- Python vision health parity: `engines/vision/uvi_vision/health.py` updated to `phase: "P16"`.
- Camera Studio UI (`apps/web`): live clickable **Multi-Camera** sidebar link & `#multiCameraPanel` rendered safely via `textContent`.
Evidence:
- /opt/homebrew/bin/bun install && /opt/homebrew/bin/bun install --frozen-lockfile --dry-run && /opt/homebrew/bin/bun run verify && /opt/homebrew/bin/python3.12 -m unittest discover -s engines/vision/tests -p "test_*.py" -v — exit 0
  - frozen-lockfile: PASS
  - lint: PASS (57 markdown files, 46 app/package source files)
  - typecheck: PASS (strict tsc --noEmit across 16 packages/apps)
  - test:ts: 100 pass, 0 fail (across 21 files, 607ms)
  - test:py (.venv): 23 pass, 0 fail (0.035s)
  - test:py (stock Python 3.12): 22 ok, 1 skipped, 0 fail (0.013s)
  - test:figma: 13 pass, 0 fail (35,284 expect() calls, 423ms)
Files changed:
- packages/utilities/src/{index,utilities.test}.ts
- packages/contracts/src/{index,contracts.test}.ts
- packages/camera-interfaces/src/{rtsp-adapter,multi-camera,index,rtsp-multi-camera.test}.ts
- apps/local-runtime/{package.json,src/{db,db.test,server,server.test}.ts}
- engines/vision/{uvi_vision/health.py,tests/test_health.py}
- apps/web/src/{index.html,studio.js,app.test.ts}
- bun.lock, docs/phases/P16_REPORT.md, docs/implementation/IMPLEMENTATION_STATUS.md, docs/product/REQUIREMENTS_TRACEABILITY.md, README.md, CHANGELOG.md
Performance measurements:
- Full `bun run verify` (lint + 16 strict `tsc` + 136 tests) green in ~1.4s wall time.
- Python `.venv` vision test suite (23 tests): `0.035s`; stock Python `3.12`: `0.013s`.
Known issues:
- High (for live RTSP ingest) — Live FFmpeg RTSP decoder worker intentionally unattached pending codec/licence review & hardware testing.
- High (for live VLM) — Ollama daemon stopped & no VLM pulled (`127.0.0.1:11434`).
- High (for live detections/landmarks) — No pretrained model checkpoint is approved yet (`UNDER_EVALUATION`).
- Medium — Physical webcam check & 30-min live browser endurance soak remain manual.
- Medium — Homebrew `/opt/homebrew/bin/node` broken (`libllhttp.9.4.dylib`); scripts/CI use `bun --bun x tsc`.
- Low — Live Figma Desktop visual import & `figma-plugin` `tsc --noEmit` not yet executed.
Licence/privacy/security blockers:
- No pretrained model checkpoint is approved yet; runtime refuses unapproved or hash-mismatched weights.
Next phase prerequisites:
- P16 automated engineering gate satisfied; ready for **P17 — Hardening, Privacy Deletion/Retention Polish & Release Readiness**.
Next exact action:
- Proceed to **P17 — Hardening, Retention/Selective Deletion & Release Readiness (`SEC-003`, `PERF-001`, `PERF-002`)**.
