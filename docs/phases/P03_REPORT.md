# P03 Phase Report — Local Runtime, Gateway, Model Registry & Security Foundation

- **Phase**: P03
- **Status**: `PASS`
- **Date**: 2026-12-25
- **Previous phases**: Stage 1 `figma-plugin` (`PASS` mock-verified) · P00 (`BLOCKED` on live webcam/`mediapipe`/Ollama VLM; `.venv` decode + ORT CoreML measured) · P01 (`PASS`) · P02 (`PASS`, GitHub Actions CI run `51773810864` **green**)

## 1. Goals

Build the secure local control plane for UVI (`@uvi/local-runtime`), including SQLite 3 WAL persistence, loopback DNS-rebinding/Origin/token/rate-limit/body-limit security, validated WebSocket messaging, bounded Python 3.12 worker IPC supervisor, and manifest-driven SHA-256 model registry.

## 2. Requirements Covered

| Requirement ID | Status | Evidence |
|---|---|---|
| `SEC-001` | `VERIFIED` | `server.test.ts` confirms loopback-only bind, `Host` DNS-rebinding `403`, `Origin` `403`, constant-time `x-uvi-token` `401`, body limit `413`, rate limit `429` |
| `SEC-002` | `VERIFIED` | `db.test.ts` confirms `raw_media_storage_enabled === 0` default and zero raw video columns in `0001_initial.sql` |
| `SEC-003` | `VERIFIED` | `db.test.ts` + `server.test.ts` verify transactional `wipeAllLocalData()` + `VACUUM` + redacted audit record |
| `SEC-004` | `VERIFIED` | `model-registry.test.ts` enforces 64-hex SHA-256 match, separate code/weight licences, explicit consent & `APPROVED` gate |
| `FRM-004` | `VERIFIED` | Live WebSocket test + Python `test_worker.py` reject embedded image/frame payloads |
| `OPS-001`..`OPS-002` | `VERIFIED` | Redacted JSON logs, redacted `/api/v1/diagnostics` (never leaks pairing token), `VisionWorkerSupervisor` ping/capabilities/restart cap |

## 3. Files & Modules Changed

| Path | Purpose |
|---|---|
| `infrastructure/database/migrations/0001_initial.sql` | 19-table portable schema + `schema_migrations` (zero raw video BLOBs) |
| `apps/local-runtime/src/{db.ts,db.test.ts}` | `bun:sqlite` WAL wrapper, idempotent migrations, safe seeds, sessions, settings, audit & wipe |
| `apps/local-runtime/src/security.ts` | Loopback `Host` check, constant-time pairing token, sliding-window `RateLimiter`, bounded JSON body reader |
| `apps/local-runtime/src/{model-registry.ts,model-registry.test.ts}` | 9-state manifest registry, explicit consent check, SHA-256 verifier & approval gate |
| `models/manifests/sample-hand-landmarker.manifest.json` | Candidate manifest (`UNDER_EVALUATION`, zeroed SHA-256 placeholder) |
| `engines/vision/uvi_vision/worker.py`, `engines/vision/tests/test_worker.py` | Bounded JSON-line stdio worker rejecting raw media keys |
| `apps/local-runtime/src/{worker-supervisor.ts,worker-supervisor.test.ts}` | `Bun.spawn` supervisor with startup ping/capabilities, timeout & crash-loop restart cap |
| `apps/local-runtime/src/{server.ts,server.test.ts}` | Full P03 control-plane routes & authenticated schema-validated WebSocket |
| `apps/web/src/index.html` | Updated phase label to P03 (honest `Runtime Offline` preserved) |

## 4. Commands Run & Test Results

```text
/opt/homebrew/bin/bun run verify — exit 0
  - lint: PASS (44 markdown files, 9 app/package source files)
  - typecheck: PASS (strict tsc --noEmit across 4 packages/apps)
  - test:ts: 25 pass, 0 fail, 122 expect() calls (241ms)
  - test:py: 3 pass, 0 fail (0.053s, .venv Python 3.12.14)
  - test:figma: build dist/code.js (307.9 KB) + dist/ui.html (12.7 KB); 13 pass, 0 fail, 35,284 expect() calls (420ms)
GitHub Actions CI (eb8c736): conclusion = success (run 51773810864)
```

## 5. Failures & Fixes

- Initial `server.test.ts` rate-limit assertion expected `429` on request #5 with `rateLimitMax: 4`, but `badOrigin` and `badHost` were correctly rejected **before** incrementing the rate limiter (only 2 valid requests counted). Adjusted test to `rateLimitMax: 2` so request #3 cleanly verifies `429`.

## 6. Unresolved Risks & Blockers

- Open P00 items remain for model-shipping phases: physical webcam browser test (POC A), `mediapipe` / licensed weights (POC B), `ollama serve` + licensed quantized VLM (POC C), and manual Figma Desktop import.
- All model manifests remain `UNDER_EVALUATION` / unapproved.

## 7. Next-Phase Readiness & Exact Next Action

Ready to proceed to **P04 — Camera Studio & Reliable Live Capture** (implementing `BrowserCameraAdapter`, `TestVideoAdapter` replay source, permission preflight UX, decoupled live `<video>` preview, device switching/recovery, and immediate `Stop All` teardown wired to the P03 local runtime).
