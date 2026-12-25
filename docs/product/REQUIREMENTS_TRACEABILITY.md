# Requirements Traceability Matrix — UVI

- **Updated**: 2026-12-25 (P00)
- **Status values**: `SPECIFIED`, `DESIGNED_IN_FIGMA_PLUGIN`, `POC_TESTED`, `IMPLEMENTED`, `VERIFIED`, `BLOCKED`

| Req ID | Priority | Phase | Design Reference (`figma-plugin`) | Code / POC | Verification / Evidence | Status |
|---|---|---|---|---|---|---|
| `CAM-001`..`CAM-004` | P0 | P04 | P01 `Camera Setup`, `Camera Test`, `Permission Dialog/Denied`, `Live Studio` | `poc/poc-a-camera/` | `bun test poc/poc-a-camera/camera_poc.test.ts` (physical webcam pending browser check) | `POC_TESTED` |
| `CAM-005`..`CAM-006` | P1/P2 | P16 | P01 `Multi-Camera Grid & Focus (Phase-gated P16)` | Not started | Scheduled P16 | `DESIGNED_IN_FIGMA_PLUGIN` |
| `FRM-001`..`FRM-004` | P0 | P05 | P01 `Live Studio` (preview vs analysis FPS), P02 `Runtime Overview` | `poc/poc-a-camera/` (loop decoupling) | Scheduled P05 | `DESIGNED_IN_FIGMA_PLUGIN` |
| `DET-001`..`DET-002` | P0 | P06/P08 | P01 `Intelligence Modules`, `Human Detail`, `Hands Detail` | `poc/poc-b-vision/benchmark_vision.py` | Blocked pending Python ML packages (`cv2`/`mediapipe`/`onnxruntime`) | `DESIGNED_IN_FIGMA_PLUGIN` |
| `DET-003` | P1 | P09 | P01 `Pose & Posture Detail` | Not started | Scheduled P09 | `DESIGNED_IN_FIGMA_PLUGIN` |
| `TRK-001`..`TRK-002` | P0/P1 | P07 | P00 `Editable CV Overlays`, P01 `Live Studio` (`Person 01` temp track) | Not started | Scheduled P07 | `DESIGNED_IN_FIGMA_PLUGIN` |
| `GST-001`..`GST-002` | P0/P1 | P08 | P01 `Hands & Gestures Detail` | Not started | Scheduled P08 | `DESIGNED_IN_FIGMA_PLUGIN` |
| `POS-001` | P1 | P09 | P01 `Pose & Posture Detail` | Not started | Scheduled P09 | `DESIGNED_IN_FIGMA_PLUGIN` |
| `MOT-001` | P1 | P10 | P01 `Motion Analysis Detail`, P02 `Trajectory Visualisation` | Not started | Scheduled P10 | `DESIGNED_IN_FIGMA_PLUGIN` |
| `OBJ-001` | P1 | P11 | P01 `Object Intelligence Detail`, `Environment Detail` | Not started | Scheduled P11 | `DESIGNED_IN_FIGMA_PLUGIN` |
| `EVT-001`..`EVT-003` | P0 | P12 | P00 `Event Lifecycle Matrix`, P01 `Events & Timeline`, `Drawer`, `Evidence` | Not started | Scheduled P12 | `DESIGNED_IN_FIGMA_PLUGIN` |
| `AI-001`..`AI-003` | P1 | P13 | P01 `AI Companion Workspace` & `Evidence References` | `poc/poc-c-local-ai/benchmark_vlm.ts` | Blocked pending `ollama serve` + pulled VLM model | `DESIGNED_IN_FIGMA_PLUGIN` |
| `FUN-001` | P2 | P14 | P02 `Experiences` (4 screens) | Not started | Scheduled P14 | `DESIGNED_IN_FIGMA_PLUGIN` |
| `AUT-001`..`AUT-002` | P2 | P14 | P02 `Automations` (7 screens) | Not started | Scheduled P14 | `DESIGNED_IN_FIGMA_PLUGIN` |
| `ANA-001`..`ANA-002` | P1 | P15 | P02 `Analytics & Reports` (7 screens) | Not started | Scheduled P15 | `DESIGNED_IN_FIGMA_PLUGIN` |
| `SEC-001`..`SEC-004` | P0 | P03/P17 | P02 `Privacy Centre`, `Data Retention`, `Deletion Confirm`, `Security` | `docs/architecture/PRIVACY_MODEL.md` | Scheduled P03/P17 | `DESIGNED_IN_FIGMA_PLUGIN` |
| `OPS-001`..`OPS-002` | P0 | P03 | P02 `Models` (5 screens), `Runtime` (3 screens), `Troubleshooting` | Not started | Scheduled P03 | `DESIGNED_IN_FIGMA_PLUGIN` |
| `UX-001`..`UX-002` | P0 | P01/P04 | `figma-plugin/` (73 screens, 17 sections, 6,204 bound vars, 282 instances) | `figma-plugin/tests/plugin.test.ts` | `bun test` (`13 pass, 0 fail`, 35,284 assertions) | `POC_TESTED` |
| `PERF-001`..`PERF-002` | P0 | P05/P17 | P02 `Performance Monitoring`, `Processing Profiles` | Not started | Scheduled P05/P17 | `DESIGNED_IN_FIGMA_PLUGIN` |
