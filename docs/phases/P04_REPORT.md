# P04 Phase Report — Camera Studio & Reliable Live Capture

- **Phase**: P04 (including P03 control-plane hardening)
- **Status**: `PASS` *(automated test suite green; interactive physical webcam permission check remains a manual browser step)*
- **Date**: 2026-12-25
- **Previous phases**: Stage 1 (`figma-plugin` mock-verified), P00 (`BLOCKED` on live webcam/`mediapipe`/Ollama VLM; `.venv` decode + ORT CoreML measured), P01 (`PASS`), P02 (`PASS` — CI green), P03 (`PASS` — CI green)

## 1. Goals

1. Harden P03 local runtime validation (`sourceId` existence check, camera registration with P16 RTSP gate, session state `PATCH` with WebSocket broadcast, strict plain-object settings validation).
2. Extract reusable, testable camera adapters into `@uvi/camera-interfaces` (`BrowserCameraAdapter`, `TestVideoAdapter`).
3. Upgrade `apps/web` from a static health shell into an interactive, light-first **Live Camera Studio** with explicit permission preflight, device selection, resolution/FPS controls, deterministic synthetic replay mode clearly badged `REPLAY · Not LIVE`, bounded `10 Hz` offscreen canvas sampling, aspect/fullscreen controls, and safe track teardown.

## 2. Requirements Covered

| Requirement ID | Status | Evidence |
|---|---|---|
| `CAM-001` (Explicit permission & device enumeration) | `VERIFIED` *(automated; physical webcam manual)* | `BrowserCameraAdapter` + `apps/web/src/index.html` preflight + `camera-adapters.test.ts` |
| `CAM-002` (Negotiated settings, fallback, reconnect, switch) | `VERIFIED` *(automated)* | `OverconstrainedError` single fallback, `switchDevice()` stops prior tracks first, `reconnect()` |
| `CAM-003` (Honest lifecycle states & Stop All teardown) | `VERIFIED` | `IDLE`/`REQUESTING_PERMISSION`/`LIVE`/`REPLAY_ACTIVE`/`STOPPED`/`PERMISSION_DENIED`/`DEVICE_LOST`/`BUSY`/`UNSUPPORTED`/`INSECURE_CONTEXT`/`ERROR`; `visibilitychange` + `beforeunload` |
| `CAM-004` (Deterministic replay never faked as LIVE) | `VERIFIED` | `TestVideoAdapter` (`isSimulatedReplay: true`, `REPLAY_ACTIVE`), UI badge `REPLAY · Not LIVE`, `/fixtures/synthetic_test_clip.mp4` |
| `SEC-001`..`SEC-003` (P03 hardening) | `VERIFIED` | Unknown `sourceId` → `404`, non-object settings → `400`, RTSP gate → `403`, auth on `POST /api/v1/cameras` & `PATCH /api/v1/sessions/:id/state` |
| `UX-001`..`UX-002` (Light-first Reference Board 2 layout) | `VERIFIED` *(automated)* | `apps/web/src/styles.css` (`#15231F` sidebar, `#F4F6F2` canvas, `#147D73` teal, responsive `<=960px`) + `app.test.ts` |

## 3. Decisions

- Kept `BrowserCameraAdapter` decoupled from DOM globals via injectable `BrowserCameraEnv` so every browser error path (`NotAllowedError`, `NotFoundError`, `NotReadableError`, `OverconstrainedError`, `devicechange`, `ended`, insecure context, missing `getUserMedia`) is deterministically unit-tested under Bun.
- Mapped `REPLAY_ACTIVE` to `'IDLE'` in `toContractSessionState()` so a simulated replay clip can never be persisted in SQLite `camera_sessions` as `'LIVE'`.
- Rejected `adapterType: 'rtsp'` at `POST /api/v1/cameras` with HTTP `403` because network/RTSP cameras remain phase-gated for P16.
- Decoupled `<video>` preview from a bounded `10 Hz` offscreen `<canvas>` sampling loop (`apps/web/src/studio.js`) showing real measured FPS/latency and `—` when idle.

## 4. Files & Modules Changed

| Path | Purpose |
|---|---|
| `apps/local-runtime/src/{db.ts,server.ts,server.test.ts}` | P03 hardening: `getCamera`/`upsertCamera`/`updateSessionState`, `POST /api/v1/cameras`, `PATCH /api/v1/sessions/:id/state`, `sourceId` `404`, plain-object `PUT /api/v1/settings` `400`, WS broadcast tests |
| `packages/camera-interfaces/{package.json,tsconfig.json,src/{types,browser-adapter,replay-adapter,index,camera-adapters.test}.ts}` | Reusable browser & replay camera adapters with full lifecycle & teardown unit tests |
| `apps/web/src/{styles.css,index.html,studio.js,server.ts,app.test.ts}` | Light-first interactive Camera Studio UI, strict 4-route allowlist server including `/fixtures/synthetic_test_clip.mp4`, honest replay vs live badges, traversal protection |
| `package.json` | Added `packages/camera-interfaces/tsconfig.json` to `typecheck` |
| `docs/phases/P04_REPORT.md`, `docs/implementation/IMPLEMENTATION_STATUS.md`, `docs/product/REQUIREMENTS_TRACEABILITY.md`, `README.md`, `CHANGELOG.md` | Phase report, traceability, and status updates |

## 5. Commands Run & Test Results

```text
/opt/homebrew/bin/bun install && /opt/homebrew/bin/bun run verify — exit 0
  lint:      PASS (45 markdown files, 14 app/package source files checked)
  typecheck: PASS (strict tsc --noEmit across 5 packages/apps)
  test:ts:   32 pass, 0 fail (212 expect() calls across 9 files, 296ms)
  test:py:   3 pass, 0 fail (0.051s, Python 3.12.14 .venv)
  test:figma: 13 pass, 0 fail (35,284 expect() calls, 422ms)

/opt/homebrew/bin/gh run list -R rik9922/CamDetect --limit 5 — exit 0
  CI (main) P03 feat(p03): ... — success (12s)
  CI (main) P02 feat(p02): ... — success (18s)
```

Total automated tests passing: **48 / 48** (`32` TS + `3` Python + `13` Figma plugin).

## 6. Performance Measurements

| Metric | Value | Hardware / Conditions |
|---|---|---|
| Full `bun run verify` | ~1s total (TS tests `296 ms`, Python `51 ms`, Figma `422 ms`) | Apple M5, 16 GB RAM, macOS 27.3, Bun `1.4.5` |
| Studio offscreen sampling cap | `10 Hz` (`100 ms` interval) | Configured bound in `apps/web/src/studio.js` |
| Synthetic MP4 fixture | `1280×720@30fps`, 3s, served from `poc/poc-b-vision/synthetic_test_clip.mp4` | Verified > 10 KB & `video/mp4` |

## 7. Failures & Fixes

- None encountered during P04 implementation or verification; `bun run verify` passed on the first run.
- Confirmed P02 and P03 GitHub Actions CI runs are both green.

## 8. Unresolved Risks & Blockers

- **Manual browser verification pending**: Physical webcam permission prompt, unplug/reconnect, and Safari/Chrome rendering of `http://127.0.0.1:4174` require interactive user testing on a real browser + camera.
- **Open P00 prerequisites (unchanged)**: `mediapipe` & licensed pretrained model weights (POC B) and running Ollama daemon + VLM (POC C) remain pending for P06/P13.
- **Host Node caveat**: `/opt/homebrew/bin/node` remains broken (`libllhttp.9.4.dylib`); use `/opt/homebrew/bin/bun` (`bun --bun x tsc`).
- **Figma Desktop visual check**: Manual import & `Present (▶)` verification of `figma-plugin/manifest.json` remains pending.

## 9. Acceptance Checklist

- [x] P03 hardening endpoints & validation implemented and tested (`404`/`400`/`403`/`401` + WS broadcast).
- [x] `@uvi/camera-interfaces` created, typechecked, and unit-tested across all lifecycle states & error paths.
- [x] Interactive light-first Camera Studio served via strict allowlist including synthetic MP4 replay fixture.
- [x] Zero silent camera activation, zero raw video saved by default, zero fake `LIVE` badges on idle or replay.
- [x] `bun run verify` exits `0` with `48/48` tests passing.
- [ ] Physical webcam interactive browser check (manual user step).

## 10. Next-Phase Readiness & Exact Next Action

- P04 exit gate (automated engineering scope) is **PASS**.
- Next exact action: Proceed to **P05 — Frame Pipeline, Processing Profiles & Backpressure Control** (bounded queues, drop-oldest frame policy, preview vs analysis FPS decoupling, runtime profile switching, and live telemetry wiring between web studio, local runtime, and Python worker).
