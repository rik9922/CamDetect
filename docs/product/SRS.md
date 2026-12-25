# Software Requirements Specification (SRS) — UVI

- **Status**: P00 Baseline (all 17 requirement prefixes covered)
- **Date**: 2026-12-25

Every requirement defines: **ID**, **Priority** (`P0` first-release critical, `P1` high-value pack, `P2` later/gated), **Owner Phase**, **Acceptance Criterion**, and **Verification Method**.

| ID | Priority | Phase | Requirement & Acceptance Criterion | Verification Method |
|---|---|---|---|---|
| `CAM-001` | P0 | P04 | Enumerate available local video input devices via `MediaDevices.enumerateDevices()` and update on `devicechange`. | Browser POC / integration test |
| `CAM-002` | P0 | P04 | Explain camera access before invoking `getUserMedia`; never activate a camera silently on page load. | UI E2E + manual browser check |
| `CAM-003` | P0 | P04 | Cleanly stop all `MediaStreamTrack`s on Stop / Stop All / unload; UI reflects `STOPPED` immediately. | Unit + browser teardown test |
| `CAM-004` | P0 | P04 | Handle `NotAllowedError`, `NotFoundError`, `NotReadableError`, and track `ended` without crash; show recovery actions. | Automated state-machine test |
| `CAM-005` | P1 | P16 | Support RTSP/network camera adapter behind phase gate with credential redaction and explicit licence review. | Adapter mock + security test |
| `CAM-006` | P2 | P16 | Multi-camera concurrent sessions isolated per camera; no cross-camera ID linkage. | Endurance + isolation benchmark |
| `FRM-001` | P0 | P05 | Preview `<video>` rendering path must be decoupled from inference loop. | Frame timing test |
| `FRM-002` | P0 | P05 | Bounded frame queue with explicit drop-oldest backpressure so RAM cannot grow unbounded. | Stress / queue unit test |
| `FRM-003` | P0 | P05 | Every sampled frame carries monotonic `frame_id`, UTC timestamp, and source clock metadata. | Contract schema test |
| `FRM-004` | P0 | P05 | Raw video frames must never be embedded in JSON/WebSocket event messages. | Transport assertion test |
| `DET-001` | P0 | P06 | Detect people and selected common objects using licensed pretrained local model(s) only. | Clip benchmark (`POC B` / P06) |
| `DET-002` | P0 | P08 | Extract 21-point hand landmarks and handedness (when supported) locally. | Hand clip accuracy/latency test |
| `DET-003` | P1 | P09 | Extract body pose keypoints locally with visible uncertainty for occluded joints. | Pose clip benchmark |
| `TRK-001` | P0 | P07 | Assign random, temporary, camera-session-scoped IDs (`Person 01`) that expire on session end; zero biometric features stored. | Unit + privacy audit |
| `TRK-002` | P1 | P07 | Record per-session trajectories without cross-session or cross-camera re-identification. | Integration test |
| `GST-001` | P0 | P08 | Compute finger count and predefined gesture labels using landmarks + temporal smoothing/debouncing. | Gesture sequence test |
| `GST-002` | P1 | P08 | Support user-configurable geometric/temporal gesture thresholds with live preview. | UI + unit test |
| `POS-001` | P1 | P09 | Derive observable posture states (e.g., sitting-like posture observed) with explicit non-medical disclaimer. | Unit + copy audit |
| `MOT-001` | P1 | P10 | Compute position change, direction, and zone crossings; report physical speed/distance only if calibrated. | Geometry unit test |
| `OBJ-001` | P1 | P11 | Track object-zone occupancy and spatial/temporal hand-object proximity without inferring intent. | Integration test |
| `EVT-001` | P0 | P12 | Enforce event lifecycle `DETECTED → OBSERVING → CONFIRMED → EXPIRED | RESOLVED | DISMISSED`. | State-machine unit test |
| `EVT-002` | P0 | P12 | Every confirmed event carries immutable evidence references (`event_id`, `session_id`, `frame_ids`, UTC timestamps, module version). | Schema + DB integration test |
| `EVT-003` | P0 | P12 | Keep detections, observations, tracks, events, interpretations, and actions strictly typed and distinct. | Contract validation test |
| `AI-001` | P1 | P13 | Local VLM answers via loopback runtime (`127.0.0.1`) only, receiving selected frame + structured evidence JSON. | Offline VLM test (`POC C` / P13) |
| `AI-002` | P1 | P13 | Responses separate **Observed facts**, **Evidence references**, and **Uncertainty & limits**; abstain when evidence is absent. | Prompt-eval test suite |
| `AI-003` | P1 | P13 | AI commentary cannot override or invent detector facts; clearly labelled as AI interpretation. | Grounding regression test |
| `FUN-001` | P2 | P14 | Opt-in interactive experiences subscribe only to confirmed events, enforce cooldowns, and support instant Stop. | E2E interaction test |
| `AUT-001` | P2 | P14 | Local rule builder (`Trigger → Conditions → Action → Preview → Enable`) with safe local actions only (no shell/external HTTP). | Security + execution test |
| `AUT-002` | P2 | P14 | Rate limits, cooldowns, recursion circuit breaker, and immutable execution audit history. | Unit + loop-guard test |
| `ANA-001` | P1 | P15 | Compute validated event counts, durations, zone heatmaps, and trends with visible sample sizes and data coverage. | Aggregation unit test |
| `ANA-002` | P1 | P15 | Export selected event metadata (JSON/CSV) without exporting raw video unless explicitly opted in. | Export integration test |
| `SEC-001` | P0 | P03 | Local API binds to `127.0.0.1` loopback by default with Origin checks and session/pairing token auth. | Security negative test |
| `SEC-002` | P0 | P03 | Raw footage is NOT stored by default; zero external telemetry or cloud requests. | Network capture + FS audit |
| `SEC-003` | P0 | P17 | One-click selective deletion and full local data wipe with confirmation dialog and verification. | Integration delete test |
| `SEC-004` | P0 | P03 | Model assets require SHA-256 hash verification and recorded code + weight licence before runtime loading. | Registry negative test |
| `OPS-001` | P0 | P03 | Structured JSON logging with correlation IDs and strict redaction (never log frames, creds, or personal data). | Log-redaction unit test |
| `OPS-002` | P0 | P03 | Expose health endpoints, worker restart counts, queue depth, drops, preview FPS, and inference FPS. | Runtime API test |
| `UX-001` | P0 | P01/P04 | Light-first UI (`#F4F6F2` canvas, `#147D73` teal, `#9CCB48` lime, `#15231F` sidebar, Manrope/Inter), WCAG AA contrast, keyboard focus, reduced motion. | Figma plugin audit + a11y test |
| `UX-002` | P0 | P04 | Persistent visible camera/privacy status; never display green `LIVE` indicator on paused/disconnected/overloaded/error/replay states. | Automated UI state test |
| `PERF-001` | P0 | P05/P17 | Maintain smooth local preview (`>= 24 FPS` target when camera negotiates 30 FPS) under Balanced profile on M5/16 GB. | Measured benchmark |
| `PERF-002` | P0 | P05/P17 | Bounded memory growth during 30-min endurance run on replay clip (zero monotonic queue leaks). | Endurance soak test |
