# Privacy Model — UVI

- **Status**: P00 Baseline
- **Date**: 2026-12-25

## 1. Core Guarantees

1. **Local-only by default**: Capture, tracking, event validation, persistence, and optional VLM commentary run locally on the user's machine (`127.0.0.1` loopback). No frames, video, metadata, or telemetry leave the device.
2. **Explicit camera consent**: Camera activation always follows a plain-language explanation and explicit browser permission prompt (`getUserMedia`). Starting the Studio never activates a camera silently.
3. **Ephemeral raw media**: Live frames are processed in memory and discarded. Raw video is **never** saved by default. Event evidence stores timestamps, frame IDs, and structured geometry; optional snapshots require explicit user opt-in.
4. **Anonymous, temporary tracking**: Track IDs (`Person 01`) are random, session-scoped, non-biometric, and expire when the session ends. Zero face embeddings, gait signatures, or cross-camera identities are generated or stored.
5. **No hidden-state inference**: Emotion, personality, intent, honesty, demographics, criminality, and medical diagnosis are strictly out of scope by policy and automated copy checks.
6. **Transparent state & instant Stop All**: Camera, model, and runtime states remain persistently visible. `Stop All` immediately halts inference, clears queues, and calls `track.stop()` on active camera tracks.

## 2. Data Lifecycle & Retention Defaults

| Data Category | Default Storage | Default Retention | Deletion Control |
|---|---|---|---|
| Raw video / camera stream | In-memory only (ephemeral) | 0 seconds (not stored) | N/A — discarded immediately |
| Temporary track vectors | In-memory per session | Ends with camera session | Cleared on Stop / Stop All |
| Validated event metadata | Local DB (planned P03/P12) | Configurable (default 30 days) | Delete selected or wipe all |
| Optional evidence snapshots | Off by default (opt-in) | Configurable (default 7 days) | Delete individually or wipe all |
| Logs & diagnostics | Structured local logs (redacted) | 14 days rolling | Wipe / export redacted bundle |

## 3. Prohibited Data & Flows

- Never embed image payloads or base64 frames into WebSocket event messages or structured logs.
- Never transmit camera streams, snapshots, or prompts to cloud endpoints.
- Never retain RTSP credentials in plaintext logs or UI exports.
