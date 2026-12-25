# Product Requirements Document (PRD) — UVI

- **Status**: P00 Baseline
- **Date**: 2026-12-25
- **Companion UI Design**: `figma-plugin/` (73 editable screens across 3 Starter-safe Figma pages)

## 1. First-Release Scope Statement

### In Scope (v1 Core Foundation)
- Local web Studio bound to loopback (`127.0.0.1`) with explicit camera consent flow.
- Single active local camera via `BrowserCameraAdapter` plus deterministic `TestVideoAdapter` (clearly marked `Replay`, never `LIVE`).
- Bounded frame sampling pipeline decoupled from `<video>` preview rendering.
- Modular pretrained local perception (starting with hands/gestures and person/common-object detection once licensed & benchmarked in `P00–P01`).
- Temporary, random, session-scoped anonymous tracks (`Person 01`, expires on session end).
- Event lifecycle engine (`DETECTED → OBSERVING → CONFIRMED → EXPIRED | RESOLVED | DISMISSED`).
- Runtime health, privacy status (`Raw Video Not Saved by Default`), immediate `Stop All`, and event deletion/retention controls.

### Explicitly Out of Scope (v1 / Prohibited)
- Native iOS or Android applications.
- Cloud inference, paid APIs, remote databases, advertising trackers, or mandatory telemetry.
- Facial recognition, face matching, cross-camera re-ID, emotion/intent/demographic analysis.
- Arbitrary shell command execution or unrestricted external HTTP calls in Automations.
- Model training or fine-tuning workflows.

## 2. Core User Journeys (P00 Baseline)

1. **Open local web Studio** → see clear brand shell, light-first layout, and loopback privacy state.
2. **Check runtime status** → confirm local runtime readiness, model states, and resource budget before starting capture.
3. **Grant permission & choose camera** → read permission explanation before browser prompt; select built-in/USB camera or test replay clip.
4. **Start live preview** → see genuine `LIVE` state only when stream tracks are live; stop or `Stop All` immediately.
5. **Enable/disable intelligence modules** → toggle individual capability packs with visible model dependency, latency cost, and limitations.
6. **Inspect live detections & confirmed events** → separate transient frame detections from temporally validated events with frame/timestamp evidence.
7. **Ask about current evidence (Optional Local AI)** → receive structured **Observed facts / Evidence references / Uncertainty & limits** response with explicit abstention when evidence is missing.
8. **Configure optional experience / local rule** → opt-in, rate-limited, safe local actions only (`Trigger → Conditions → Action → Preview → Enable`).
9. **Inspect history & stop all processing** → review/filter/export/delete events and cleanly release camera hardware tracks.

## 3. Target User Profiles (Requirement-Shaping Only)

- **Local Researcher / Builder**: Needs reproducible replay clips, frame-ID provenance, p50/p95 latency telemetry, and honest licence metadata.
- **Interactive Studio Creator**: Needs responsive hand/gesture/pose events, opt-in experiences, cooldowns, and instant `Stop All`.
- **Privacy-Conscious Operator**: Needs loopback-only guarantees, zero default footage storage, transparent camera indicators, and one-click local data deletion.

## 4. Capability Packs Taxonomy

1. Human Intelligence (`DET`, `TRK`, `POS`)
2. Gesture Intelligence (`GST`)
3. Motion Intelligence (`MOT`)
4. Object Intelligence (`OBJ`)
5. Environment Intelligence (scene quality/lighting changes only)
6. Interaction Intelligence (spatial/temporal hand-object proximity only)
7. AI Companion (`AI` — local VLM explainer over selected evidence)
8. Entertainment (`FUN` — opt-in reactions & mini-games)
9. Research Tools (`ANA` — zones, counters, calibration-aware metrics, exports)
10. Automation (`AUT` — local validated-event rules with cooldowns & audit logs)
