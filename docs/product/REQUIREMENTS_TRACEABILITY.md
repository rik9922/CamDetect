# Requirements Traceability Matrix — UVI

- **Updated**: 2026-12-25 (P08)
- **Status values**: `SPECIFIED`, `DESIGNED_IN_FIGMA_PLUGIN`, `POC_TESTED`, `IMPLEMENTED`, `VERIFIED`, `BLOCKED`

| Req ID | Priority | Phase | Design Reference (`figma-plugin`) | Code / POC | Verification / Evidence | Status |
|---|---|---|---|---|---|---|
| `CAM-001`..`CAM-004` | P0 | P04 | P01 `Camera Setup`, `Camera Test`, `Permission Dialog/Denied`, `Live Studio` | `packages/camera-interfaces/`, `apps/web/src/{index.html,studio.js,server.ts}` | `camera-adapters.test.ts` + `app.test.ts` (automated green; physical webcam browser check pending) | `VERIFIED` |
| `CAM-005`..`CAM-006` | P1/P2 | P16 | P01 `Multi-Camera Grid & Focus (Phase-gated P16)` | Not started | Scheduled P16 | `DESIGNED_IN_FIGMA_PLUGIN` |
| `FRM-001`..`FRM-003` | P0 | P05 | P01 `Live Studio` (preview vs analysis FPS), P02 `Runtime Overview` | `packages/frame-pipeline/`, `packages/contracts/src/index.ts`, `apps/web/src/studio.js` | `pipeline.test.ts` + `contracts.test.ts` (`10,000`-frame stress green, monotonic `frameId`) | `VERIFIED` |
| `DET-001` | P0 | P06 | P01 `Intelligence Modules`, `Human Detail`, `Object Detail` | `packages/model-interfaces/`, `engines/vision/uvi_vision/detector.py`, `apps/local-runtime/src/server.ts` | `model-interfaces.test.ts` + `test_detector.py` (8 `.venv` / 7+1 stdlib) + `/api/v1/detections/status` (`MODEL_UNAVAILABLE` until approved weights) | `VERIFIED` |
| `DET-002` | P0 | P08 | P01 `Hands Detail` | `packages/hands-gestures/`, `engines/vision/uvi_vision/hands.py`, `apps/local-runtime/src/server.ts` | `hands-gestures.test.ts` + `test_hands.py` + `POST /api/v1/gestures/evaluate` (live `.task` weights pending approval) | `VERIFIED` |
| `DET-003` | P1 | P09 | P01 `Pose & Posture Detail` | Not started | Scheduled P09 | `DESIGNED_IN_FIGMA_PLUGIN` |
| `FRM-004` | P0 | P01/P03/P05 | P01 `Live Studio`, P02 `Runtime Overview` | `packages/contracts/src/index.ts`, `apps/local-runtime/src/server.ts`, `engines/vision/uvi_vision/worker.py` | `contracts.test.ts` + live WS test + `test_worker.py` reject raw frames | `VERIFIED` |
| `TRK-001`..`TRK-002` | P0/P1 | P07 | P00 `Editable CV Overlays`, P01 `Live Studio` (`Person 01` temp track) | `packages/tracker/`, `engines/vision/uvi_vision/tracker.py`, `apps/local-runtime/src/{db,server}.ts`, `apps/web/src/studio.js` | `tracker.test.ts` + `test_tracker.py` + `server.test.ts` (biometric `400`, auto-expiry on `STOPPED`/`stop-all`) | `VERIFIED` |
| `GST-001`..`GST-002` | P0/P1 | P08 | P01 `Hands & Gestures Detail` | `packages/hands-gestures/`, `engines/vision/uvi_vision/hands.py`, `apps/web/src/studio.js` | `hands-gestures.test.ts` + `test_hands.py` (9 gestures, finger counts `0..5`, debounce/cooldown, clamped config) | `VERIFIED` |
| `POS-001` | P1 | P09 | P01 `Pose & Posture Detail` | Not started | Scheduled P09 | `DESIGNED_IN_FIGMA_PLUGIN` |
| `MOT-001` | P1 | P10 | P01 `Motion Analysis Detail`, P02 `Trajectory Visualisation` | Not started | Scheduled P10 | `DESIGNED_IN_FIGMA_PLUGIN` |
| `OBJ-001` | P1 | P11 | P01 `Object Intelligence Detail`, `Environment Detail` | Not started | Scheduled P11 | `DESIGNED_IN_FIGMA_PLUGIN` |
| `EVT-001`..`EVT-003` | P0 | P12 | P00 `Event Lifecycle Matrix`, P01 `Events & Timeline`, `Drawer`, `Evidence` | `packages/contracts/src/index.ts` (`isValidEventTransition`) | `contracts.test.ts` enforces `DETECTED → OBSERVING → CONFIRMED → ...` (`6 pass, 0 fail`) | `POC_TESTED` |
| `AI-001`..`AI-003` | P1 | P13 | P01 `AI Companion Workspace` & `Evidence References` | `packages/contracts/src/index.ts`, `poc/poc-c-local-ai/` | `contracts.test.ts` validates grounded commentary; live Ollama `BLOCKED_OLLAMA_UNAVAILABLE` | `POC_TESTED` |
| `FUN-001` | P2 | P14 | P02 `Experiences` (4 screens) | Not started | Scheduled P14 | `DESIGNED_IN_FIGMA_PLUGIN` |
| `AUT-001`..`AUT-002` | P2 | P14 | P02 `Automations` (7 screens) | `packages/contracts/src/index.ts` (`validateAutomationRule`) | `contracts.test.ts` allows only safe local actions & `cooldownMs >= 250` (`6 pass, 0 fail`) | `POC_TESTED` |
| `ANA-001`..`ANA-002` | P1 | P15 | P02 `Analytics & Reports` (7 screens) | Not started | Scheduled P15 | `DESIGNED_IN_FIGMA_PLUGIN` |
| `SEC-001`..`SEC-004` | P0 | P03/P17 | P02 `Privacy Centre`, `Data Retention`, `Deletion Confirm`, `Security` | `apps/local-runtime/src/{security.ts,db.ts,model-registry.ts,server.ts}` | `server.test.ts`, `db.test.ts`, `model-registry.test.ts` (`403`/`401`/`413`/`429`, SHA-256, wipe) | `VERIFIED` |
| `OPS-001`..`OPS-002` | P0 | P03/P05 | P02 `Models` (5 screens), `Runtime` (3 screens), `Troubleshooting` | `apps/local-runtime/src/{worker-supervisor.ts,server.ts}`, `engines/vision/uvi_vision/worker.py`, `packages/frame-pipeline/` | `worker-supervisor.test.ts` + `/api/v1/profiles` + `/api/v1/pipeline/telemetry` + `test_worker.py` | `VERIFIED` |
| `UX-001`..`UX-002` | P0 | P01/P04 | `figma-plugin/` (73 screens, 17 sections, 6,204 bound vars, 282 instances) | `figma-plugin/tests/plugin.test.ts`, `apps/web/src/{styles.css,index.html}` | `bun test` (`13` Figma + `app.test.ts` green) | `VERIFIED` |
| `PERF-001`..`PERF-002` | P0 | P05/P17 | P02 `Performance Monitoring`, `Processing Profiles` | `packages/frame-pipeline/src/pipeline.ts` | `10,000`-frame bounded-queue stress test (`20.78 ms`, queue `<= 4`); 30-min live soak pending P17 | `POC_TESTED` |
