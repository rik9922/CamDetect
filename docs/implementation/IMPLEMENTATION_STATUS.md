Current phase: P04
Phase status: PASS
Previous phases: Stage 1 figma-plugin reverification (PASS — mock-verified), P00 (BLOCKED on live webcam/mediapipe/Ollama VLM; .venv decode + ORT CoreML measured), P01 (PASS), P02 (PASS — CI green), P03 (PASS — CI green)
Implemented:
- P03 runtime hardening: `getCamera`/`upsertCamera`/`updateSessionState`, `POST /api/v1/cameras` (RTSP gated 403 for P16), `PATCH /api/v1/sessions/:id/state` (WS `camera.state` broadcast), `POST /api/v1/sessions` `sourceId` 404 check, plain-object `PUT /api/v1/settings` 400 validation.
- `@uvi/camera-interfaces` package: `BrowserCameraAdapter` (injectable env, full error/fallback/switch/reconnect/devicechange/visibility teardown) and `TestVideoAdapter` (strictly `REPLAY_ACTIVE` / `isSimulatedReplay: true`, never `LIVE`).
- Interactive light-first Camera Studio (`apps/web`): Reference Board 2 layout (`#15231F` sidebar, `#F4F6F2` canvas, `#147D73` teal, responsive `<=960px`), explicit permission preflight, device selector, resolution/FPS selectors, live camera & synthetic MP4 replay (`/fixtures/synthetic_test_clip.mp4` badged `REPLAY · Not LIVE`), bounded `10 Hz` offscreen sampling metrics, `Stop All`, aspect/fullscreen toggles, and `visibilitychange`/`beforeunload` cleanup.
Evidence:
- /opt/homebrew/bin/gh run list -R rik9922/CamDetect --limit 5 — P02 & P03 CI runs both `success`
- /opt/homebrew/bin/bun install && /opt/homebrew/bin/bun run verify — exit 0
  - lint: PASS (45 markdown files, 14 app/package source files)
  - typecheck: PASS (strict tsc --noEmit across 5 packages/apps)
  - test:ts: 32 pass, 0 fail (212 expect() calls, 296ms)
  - test:py: 3 pass, 0 fail (0.051s, Python 3.12.14 `.venv`)
  - test:figma: 13 pass, 0 fail (35,284 expect() calls, 422ms)
Files changed:
- apps/local-runtime/src/{db.ts,server.ts,server.test.ts}
- packages/camera-interfaces/{package.json,tsconfig.json,src/{types,browser-adapter,replay-adapter,index,camera-adapters.test}.ts}
- apps/web/src/{styles.css,index.html,studio.js,server.ts,app.test.ts}
- package.json
- docs/phases/P04_REPORT.md, docs/implementation/IMPLEMENTATION_STATUS.md, docs/product/REQUIREMENTS_TRACEABILITY.md, README.md, CHANGELOG.md
Performance measurements:
- Full `bun run verify` (lint + strict tsc + 48 tests across TS/Python/Figma) green in ~1s wall time.
- Offscreen canvas sampling loop capped at `10 Hz` (`100 ms`).
Known issues:
- Medium — Interactive physical webcam permission/unplug check on Chrome/Safari remains a manual browser step
- High (for model shipping) — POC B `mediapipe` & licensed model weights not yet installed/evaluated
- High (for optional AI) — POC C Ollama daemon stopped & no VLM pulled (`127.0.0.1:11434`)
- Medium — Homebrew `/opt/homebrew/bin/node` broken (`libllhttp.9.4.dylib`); scripts/CI use `bun --bun x tsc`
- Low — Live Figma Desktop visual import & `figma-plugin` `tsc --noEmit` not yet executed
Licence/privacy/security blockers:
- No pretrained model checkpoint is approved yet; sample manifest is explicitly `UNDER_EVALUATION`.
Next phase prerequisites:
- P04 automated exit gate satisfied; ready for **P05 — Frame Pipeline, Processing Profiles & Backpressure Control**.
Next exact action:
- Proceed to **P05 — Frame Pipeline, Processing Profiles & Backpressure Control**.
