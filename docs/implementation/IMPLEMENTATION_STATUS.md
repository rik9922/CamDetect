Current phase: P15
Phase status: PASS
Previous phases: Stage 1 figma-plugin reverification (PASS — mock-verified), P00 (BLOCKED on live webcam/mediapipe/Ollama VLM; .venv decode + ORT CoreML measured), P01 (PASS), P02–P14 (PASS — CI green)
Implemented:
- P14 hardening: top-level `FRM-004` validation & `wouldExecute && rCheck.ok` on `POST /api/v1/automations/preview`.
- `@uvi/contracts`: `AnalyticsCategoryCount`, `AnalyticsZoneStat`, `AnalyticsTimeBucket`, `HeatmapGrid`, `AnalyticsSummaryReport`, `validateHeatmapRequest()`.
- `@uvi/analytics`: `isValidatedEvent()`, `computeAnalyticsSummary()`, `computeSpatialHeatmap()`, `formatAnalyticsReportCsv()`.
- Local runtime (`apps/local-runtime`): `analytics_snapshots` CRUD, `/api/v1/analytics/summary`, `/api/v1/analytics/snapshots`, `/api/v1/analytics/heatmap`, auth-protected `/api/v1/analytics/export` (JSON & CSV), `phase: 'P15'`.
- Python vision health parity: `engines/vision/uvi_vision/health.py` updated to `phase: "P15"`.
- Camera Studio UI (`apps/web`): live clickable **Analytics** sidebar link & `#analyticsPanel` (`#analyticsSamplePill`, KPI grid, honest empty state) rendered safely via `textContent`.
Evidence:
- /opt/homebrew/bin/bun install && /opt/homebrew/bin/bun install --frozen-lockfile --dry-run && /opt/homebrew/bin/bun run verify && /opt/homebrew/bin/python3.12 -m unittest discover -s engines/vision/tests -p "test_*.py" -v — exit 0
  - frozen-lockfile: PASS
  - lint: PASS (56 markdown files, 44 app/package source files)
  - typecheck: PASS (strict tsc --noEmit across 16 packages/apps)
  - test:ts: 95 pass, 0 fail (across 20 files, 485ms)
  - test:py (.venv): 23 pass, 0 fail (0.020s)
  - test:py (stock Python 3.12): 22 ok, 1 skipped, 0 fail (0.013s)
  - test:figma: 13 pass, 0 fail (35,284 expect() calls, 418ms)
Files changed:
- packages/contracts/src/{index,contracts.test}.ts
- packages/analytics/{package.json,tsconfig.json,src/{index,analytics.test}.ts}
- apps/local-runtime/{package.json,src/{db,db.test,server,server.test}.ts}
- engines/vision/{uvi_vision/health.py,tests/test_health.py}
- apps/web/src/{index.html,studio.js,app.test.ts}
- package.json, bun.lock
- docs/phases/P15_REPORT.md, docs/implementation/IMPLEMENTATION_STATUS.md, docs/product/REQUIREMENTS_TRACEABILITY.md, README.md, CHANGELOG.md
Performance measurements:
- Full `bun run verify` (lint + 16 strict `tsc` + 131 tests) green in ~1.3s wall time.
- Python `.venv` vision test suite (23 tests): `0.020s`; stock Python `3.12`: `0.013s`.
Known issues:
- Info — Persistent local runtime daemon on `127.0.0.1:4310` remains on `P11` until the user chooses to restart it (kept alive per explicit instruction). `apps/web` serves P15 UI live from disk on `http://127.0.0.1:4174`.
- High (for live VLM) — Ollama daemon stopped & no VLM pulled (`127.0.0.1:11434`).
- High (for live detections/landmarks) — No pretrained model checkpoint is approved yet (`UNDER_EVALUATION`).
- Medium — Physical webcam check & 30-min live browser endurance soak remain manual.
- Medium — Homebrew `/opt/homebrew/bin/node` broken (`libllhttp.9.4.dylib`); scripts/CI use `bun --bun x tsc`.
- Low — Live Figma Desktop visual import & `figma-plugin` `tsc --noEmit` not yet executed.
Licence/privacy/security blockers:
- No pretrained model checkpoint is approved yet; runtime refuses unapproved or hash-mismatched weights.
Next phase prerequisites:
- P15 automated engineering gate satisfied; ready for **P16 — Phase-Gated Multi-Camera & RTSP Adapter**.
Next exact action:
- Proceed to **P16 — Multi-Camera & RTSP Adapter (`CAM-005`, `CAM-006`)**.
