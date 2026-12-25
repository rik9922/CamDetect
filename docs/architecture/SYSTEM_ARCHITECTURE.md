# System Architecture — Universal Visual Intelligence (`rik9922/CamDetect`)

- **Phase**: P01 Baseline
- **Date**: 2026-12-25
- **Repository**: `https://github.com/rik9922/CamDetect`
- **Status**: `PROPOSED` (architecture locked for P02 foundation; model weights pending live P00/P06–P13 benchmarks & licence verification)

## 1. Architectural Style

UVI uses a **local-first modular monolith with isolated worker processes** — avoiding microservice sprawl (no Kubernetes, Kafka, Redis, or cloud dependencies) while keeping crash-prone native vision libraries and optional heavy VLMs cleanly isolated from the control plane and browser UI.

## 2. System Context Diagram

```mermaid
flowchart LR
    User["User (Local Browser)"] --> Studio["UVI Web Studio (React + TS + Vite)"]
    Cam["Local Camera (Built-in / USB / Test Clip)"] --> Studio
    Studio -->|"Loopback HTTP / WS (127.0.0.1)"| Gateway["UVI Local Runtime / Gateway"]
    Gateway -->|"Bounded IPC"| Vision["Python Vision Worker(s)"]
    Gateway -->|"SQLite (v1)"| DB["Local Database"]
    Gateway -.->|"Optional Loopback HTTP"| Ollama["Ollama Local VLM (127.0.0.1:11434)"]
```

*Zero cloud inference, zero remote databases, zero telemetry, zero raw video uploaded or stored by default.*

## 3. Container & Process Boundaries

| Process / Container | Technology Direction | Responsibility | Why Separate Process? |
|---|---|---|---|
| **Web Studio** | React + TypeScript + Vite (served locally) | Light-first UI, `getUserMedia` consent & preview, overlay rendering, browser-local Web Worker option | Browser owns camera permissions & GPU-composited `<video>` rendering |
| **Local Runtime / Gateway** | Fastify + TypeScript on Node 24 / Bun (`127.0.0.1`) | Session orchestration, Origin/Host/token security, WS event fanout, model registry, policy enforcement, persistence | Single loopback control plane & security boundary |
| **Vision Worker** | Python 3.12 isolated subprocess (`opencv-python-headless`, `onnxruntime`, `mediapipe`) | Heavier person/object/pose detection, tracking, temporal feature extraction | Native library crashes or GIL CPU stalls cannot take down the Gateway or browser UI |
| **Local VLM Runtime** | Ollama (`127.0.0.1:11434`, optional, on-demand) | Grounded natural-language commentary over selected still frame + structured event facts | Heavy RAM footprint (multiple GB) must be unloadable and optional on 16 GB hosts |
| **Embedded Store** | SQLite (WAL mode, v1 default) — PostgreSQL-portable DDL | Event history, evidence metadata, zones, rules, model manifests, privacy policy, audit logs | Zero daemon setup on local Mac/PC install; simple wipe/backup/export |

## 4. Module Boundaries (12 Core Modules)

1. **Web Studio (`apps/web`)**: 73-screen design blueprint (`figma-plugin/`), light-first shell, decoupled `<video>` preview.
2. **Local Gateway (`apps/local-runtime/gateway`)**: Thin REST + WebSocket handlers validated against `@uvi/contracts`.
3. **Camera & Session Manager**: Per-camera state machine (`IDLE → REQUESTING → LIVE → STOPPED | PERMISSION_DENIED | DEVICE_LOST | ERROR`), independent cancellation & teardown.
4. **Frame Scheduler**: Bounded drop-oldest ring buffer (`maxQueue = 2..4`), monotonic `frame_id`, UTC + source clock metadata, explicit sampling FPS budget.
5. **Inference Adapters (`packages/model-interfaces`)**: Uniform interface over browser-WASM/WebGPU, ONNX Runtime, and Python worker engines.
6. **Vision Engines (`engines/vision`)**: Stateless per-frame detectors (person, objects, hands, pose) + session-scoped temporary tracker (`Person 01`).
7. **Event Engine (`engines/intelligence`)**: Temporal smoothing, hysteresis, zone crossing, and lifecycle validation (`DETECTED → OBSERVING → CONFIRMED → EXPIRED | RESOLVED | DISMISSED`).
8. **AI Companion (`engines/ai`)**: Prompt builder enforcing **Observed facts / Evidence references / Uncertainty & limits** + abstention checks.
9. **Persistence (`infrastructure/database`)**: Parameterised repositories, schema migrations, retention cleaner, selective/full wipe.
10. **Model Manager (`infrastructure/model-storage`)**: Manifest reader, SHA-256 verifier, 9-state lifecycle, explicit licence gate.
11. **Privacy & Policy Manager**: Loopback enforcement, default no-raw-media guard, prohibited-output filter, global `Stop All`.
12. **Diagnostics & Telemetry**: Structured JSON logs with redaction, correlation IDs, p50/p95 latency, queue depth, frame drops, worker restarts.

## 5. Concurrency & Resource Budget (Baseline: Apple M5, 16 GB RAM)

| Resource | Balanced Profile (v1 Default) | Low-Resource Profile | High-Detail Profile (Gated) |
|---|---|---|---|
| Active cameras | 1 | 1 | 1 (multi-cam gated to P16) |
| Preview FPS target | 30 FPS (decoupled) | 30 FPS | 30 FPS |
| Analysis sampling FPS | 10–15 FPS | 5–8 FPS | 20–30 FPS (if measured <35 ms p95) |
| Frame queue depth | 4 frames (drop-oldest) | 2 frames (drop-oldest) | 4 frames (drop-oldest) |
| Vision worker processes | 1 | 1 | 1 |
| Optional VLM | Unloaded until requested | Disabled | Loaded on demand |

Overload policy: when queue depth stays saturated for >2s or p95 latency exceeds 1.5× frame interval, emit `OVERLOADED` status (never green `LIVE`), shed non-critical modules, and prompt switch to Low-Resource profile.

## 6. Cross-Platform Strategy

- **macOS (Apple Silicon — Primary Baseline)**: Browser WebGPU/WASM + Python 3.12 (`CPUExecutionProvider`, optional `CoreMLExecutionProvider` after P05 benchmark).
- **Linux (Future)**: V4L2/PipeWire browser capture + ONNX Runtime CPU/CUDA (`x86_64`/`arm64`).
- **Windows (Future)**: Media Foundation browser capture + ONNX Runtime CPU/DirectML.
- Never hardcode hardware acceleration providers as guaranteed; always discover capabilities at runtime (`OPS-002`).
