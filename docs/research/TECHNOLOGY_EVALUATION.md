# Technology Evaluation — UVI (P00 Shortlist)

- **Status**: `PROPOSED` / `UNDER_EVALUATION` (final ADR lock happens in P01 after POC B & C measurements)
- **Date**: 2026-12-25

| Layer | Candidate A | Candidate B | Preliminary Direction | Status |
|---|---|---|---|---|
| **Web Studio UI** | React + TypeScript + Vite | SvelteKit / Solid | React + TS + Vite (mature ecosystem, easy worker bundling) | `UNDER_EVALUATION` |
| **Local Runtime / Gateway** | Fastify + TypeScript (Node 24 or Bun) | Python FastAPI monolith | Fastify + TS for loopback API/WS + isolated Python worker for heavy CV | `UNDER_EVALUATION` |
| **Browser Vision Inference** | MediaPipe Tasks Vision (Web/WASM) + ONNX Runtime Web | Python-only OpenCV worker | Hybrid: lightweight hand/gesture in browser worker if latency wins; heavier models in Python worker | `UNDER_EVALUATION` |
| **Frame Transport** | Browser Worker `OffscreenCanvas` transferable `ImageBitmap` | HTTP binary ingress / local IPC | Keep browser-local frames in browser; bounded binary ingress only when crossing to Python | `PROPOSED` |
| **Event Transport** | Loopback WebSocket (compact JSON, zero images) | Server-Sent Events | WebSocket (bidirectional control + typed events) | `PROPOSED` |
| **Persistence** | SQLite (embedded local, zero daemon) | PostgreSQL | Evaluate embedded SQLite vs PostgreSQL packaging complexity in P01 (ADR-004) | `UNDER_EVALUATION` |
| **Local VLM Runtime** | Ollama (`127.0.0.1:11434`) | llama.cpp / MLX-VLM | Ollama already installed locally (`0.32.15`); benchmark in POC C | `UNDER_EVALUATION` |
| **Test Fixture / RTSP** | FFmpeg (LGPL build check) | GStreamer (LGPL plugin audit) | FFmpeg for local test clips; RTSP deferred to P16 pending codec licence audit | `PROPOSED` |
