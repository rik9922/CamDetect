Current phase: P05
Phase status: PASS
Previous phases: Stage 1 figma-plugin reverification (PASS — mock-verified), P00 (BLOCKED on live webcam/mediapipe/Ollama VLM; .venv decode + ORT CoreML measured), P01 (PASS), P02 (PASS — CI 51773810864), P03 (PASS — CI 51774163223), P04 (PASS)
Implemented:
- P03/P04 reverification fixes: `safeDecodeParam()` (returns `400` on malformed `%` URIs) and recursive `_find_forbidden_media()` + `analyze_meta` metadata-only IPC handler in `engines/vision/uvi_vision/worker.py`.
- `@uvi/contracts` additions: `ProcessingProfileId`, `ProcessingProfileConfig`, `PipelineTelemetrySnapshot`, and `validateFrameMetadata()`.
- `@uvi/frame-pipeline`: `BoundedDropOldestQueue` (`1..16`), `PROCESSING_PROFILES` (`balanced` / `low-resource` / gated `high-detail` `< 35 ms p95`), and `FramePipeline` (decoupled preview/analysis pacing, monotonic `frameId`, rolling `p50`/`p95` latency, overload hysteresis).
- Local runtime profiles & live telemetry: seeded `high-detail`, `GET /api/v1/profiles`, `POST /api/v1/profiles/active` (`409` gate), `POST /api/v1/pipeline/telemetry` (`FRM-004` validated, WS `runtime.overloaded` broadcast), telemetry reset on `stop-all`.
- Camera Studio UI (`apps/web`): Processing Profile selector, gated High Detail option, bounded drop-oldest queue, `p50`/`p95` latency, `OVERLOADED` banner (never green `LIVE`) with `Switch to Low Resource` button.
Evidence:
- /opt/homebrew/bin/bun install && /opt/homebrew/bin/bun install --frozen-lockfile --dry-run && /opt/homebrew/bin/bun run verify — exit 0
  - lint: PASS (46 markdown files, 18 app/package source files)
  - typecheck: PASS (strict tsc --noEmit across 6 packages/apps)
  - test:ts: 39 pass, 0 fail (10,290 expect() calls across 10 files, 352ms)
  - test:py: 4 pass, 0 fail (0.051s, Python 3.12.14 `.venv`)
  - test:figma: 13 pass, 0 fail (35,284 expect() calls, 419ms)
Files changed:
- apps/local-runtime/src/{db.ts,server.ts,server.test.ts,worker-supervisor.ts,worker-supervisor.test.ts}
- engines/vision/{uvi_vision/worker.py,tests/test_worker.py}
- packages/contracts/src/{index.ts,contracts.test.ts}
- packages/frame-pipeline/{package.json,tsconfig.json,src/{profiles,bounded-queue,pipeline,index,pipeline.test}.ts}
- apps/web/src/{index.html,styles.css,studio.js,app.test.ts}
- package.json, bun.lock
- docs/phases/P05_REPORT.md, docs/implementation/IMPLEMENTATION_STATUS.md, docs/product/REQUIREMENTS_TRACEABILITY.md, docs/testing/PERFORMANCE_BASELINE.md, README.md, CHANGELOG.md
Performance measurements:
- `10,000`-frame `FramePipeline` stress test: `20.78 ms` total, queue strictly `<= 4`, exact conservation (`enqueued === processed + dropped + queueDepth`).
- Vision worker spawn + `ping` + `capabilities` + `analyze_meta`: `80.70 ms` on Apple M5.
Known issues:
- Medium — Physical webcam check & 30-min live browser endurance soak remain manual
- High (for model shipping) — POC B `mediapipe` & licensed model weights not yet installed/evaluated (required for P06)
- High (for optional AI) — POC C Ollama daemon stopped & no VLM pulled (`127.0.0.1:11434`)
- Medium — Homebrew `/opt/homebrew/bin/node` broken (`libllhttp.9.4.dylib`); scripts/CI use `bun --bun x tsc`
- Low — Live Figma Desktop visual import & `figma-plugin` `tsc --noEmit` not yet executed
Licence/privacy/security blockers:
- No pretrained model checkpoint is approved yet; sample manifest is explicitly `UNDER_EVALUATION`.
Next phase prerequisites:
- P05 automated exit gate satisfied; P06 requires approved pretrained model licences/weights before enabling live detections.
Next exact action:
- Proceed to **P06 — Person & Object Detection Engine** (model licence approval + pluggable detector adapter).
