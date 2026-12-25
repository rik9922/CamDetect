# Model Evaluation — UVI (P00 Shortlist)

- **Status**: **NO model is approved yet.** All candidates below are `UNDER_EVALUATION` pending POC B / POC C benchmarks on Apple M5 / 16 GB RAM and weight-licence verification.
- **Date**: 2026-12-25

| Capability | Candidate | Runtime Direction | Key Evaluation Criteria | Status |
|---|---|---|---|---|
| **Hand Landmarks (21-pt)** | MediaPipe Hand Landmarker | Web (`@mediapipe/tasks-vision`) / Python | Multi-hand p50/p95 latency, occlusion stability, asset licence | `UNDER_EVALUATION` |
| **Gesture Labels** | MediaPipe Gesture Recognizer + geometric rules | Web / Python | Built-in label false triggers, temporal smoothing window | `UNDER_EVALUATION` |
| **Body Pose** | MediaPipe Pose Landmarker | Web / Python | Single vs multi-person behavior, occluded keypoint confidence | `UNDER_EVALUATION` |
| **Person / Common Objects** | PaddleDetection (PP-PicoDet / RT-DETR) or ONNX YOLOX (Apache-2.0) | ONNX Runtime / Python | Exact checkpoint licence (avoid AGPL weights unless accepted), M5 latency | `UNDER_EVALUATION` |
| **Temporary Tracking** | IoU + Kalman baseline → ByteTrack option | Python / TS | ID switches on occlusion, zero biometric features | `PROPOSED` |
| **Temporal Activity** | Pose/motion geometry rules first | TS / Python | Explainability, low false positive rate, non-medical phrasing | `PROPOSED` |
| **Local VLM Explainer** | Qwen2.5-VL (3B/7B quantized) or MiniCPM-V via Ollama | Ollama loopback (`127.0.0.1:11434`) | RAM footprint on 16 GB host, latency, grounding & abstention accuracy | `UNDER_EVALUATION` |
