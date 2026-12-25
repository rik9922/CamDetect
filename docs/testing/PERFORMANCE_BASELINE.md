# Performance Baseline & Budgets — UVI

- **Primary Host**: Apple M5, 16 GB unified memory, macOS 27.3 (Build `26C62`)
- **Updated**: 2026-12-25 (P05)

## 1. Real Measured Baseline (Recorded)

| Measurement | Actual Value | Test Conditions |
|---|---|---|
| H.264 1280×720@30fps decode + mean (`90` frames) | `99.36 ms` total · **`1.069 ms` p50** · **`1.12 ms` p95** | `.venv` Python `3.12.14`, `cv2 5.1.0`, `numpy 2.5.5`, `synthetic_test_clip.mp4` (`48,562` bytes) |
| ONNX Runtime providers detected | `CoreMLExecutionProvider`, `AzureExecutionProvider`, `CPUExecutionProvider` | `.venv` `onnxruntime 1.32.0` (no model weights loaded yet) |
| Figma plugin mock generation (`11,806` nodes, `73` screens) | `~413–431 ms` full test suite (`13/13` pass) | Bun `1.4.5`, mock-Figma runtime |
| `10,000`-frame `FramePipeline` stress test (`balanced`, cap `4`) | **`20.78 ms`** total, queue `<= 4`, exact frame conservation | Apple M5, 16 GB RAM, Bun `1.4.5` (`packages/frame-pipeline/src/pipeline.test.ts`) |
| Vision worker spawn + `ping` + `capabilities` + `analyze_meta` | **`80.70 ms`** | Apple M5, Python `3.12.14` `.venv` (`worker-supervisor.test.ts`) |

## 2. Target Budgets (Unverified Until P05–P17)

| Metric | Balanced Profile Target | Notes |
|---|---|---|
| Browser preview FPS | `>= 24 FPS` (at 30 FPS camera) | Decoupled from inference (`FRM-001`) |
| Analysis FPS (1 cam, 2 modules) | `10–15 FPS` | Sheds gracefully to Low-Resource on overload |
| Frame queue depth | `<= 4` frames (drop-oldest) | Zero unbounded memory growth (`FRM-002`) |
| Core runtime RAM (no VLM) | `< 1.5 GB` | Leaves headroom for browser + optional VLM |
| Optional local VLM RAM | `< 5 GB` (3B–4B quantized) | Loaded on demand, unloaded when idle |
| Capture → confirmed event latency | `< 200 ms` after temporal window closes | Measured end-to-end in P12 |
