# Model Asset & Licence Register — UVI

- **Updated**: 2026-12-25 (P09)
- **Policy**: A permissive source repository licence does **NOT** automatically clear pretrained weights, tokenizers, datasets, or bundled assets. Every candidate remains `UNDER_EVALUATION` or `PROPOSED` until hash, provenance, and exact weight licence are verified directly from primary sources.

| Asset / Candidate | Source / Publisher | Code Licence | Weight / Asset Licence | Anonymous Download | SHA-256 Verified | Status |
|---|---|---|---|---|---|---|
| MediaPipe Hand Landmarker | Google AI Edge | Apache-2.0 (verify rev.) | Verify exact `.task` model card | Likely (re-check) | No | `UNDER_EVALUATION` |
| MediaPipe Gesture Recognizer | Google AI Edge | Apache-2.0 (verify rev.) | Verify exact `.task` model card | Likely (re-check) | No | `UNDER_EVALUATION` |
| MediaPipe Pose Landmarker | Google AI Edge | Apache-2.0 (verify rev.) | Verify exact `.task` model card | Likely (re-check) | No (`models/manifests/mediapipe-pose-landmarker-candidate.manifest.json` zeroed placeholder) | `UNDER_EVALUATION` |
| PP-PicoDet / RT-DETR (PaddleDetection) | PaddlePaddle | Apache-2.0 (verify rev.) | Verify exact checkpoint licence | Likely (re-check) | No | `UNDER_EVALUATION` |
| YOLOX (ONNX export candidate) | Megvii | Apache-2.0 (verify rev.) | Verify exact checkpoint licence | Likely (re-check) | No (`models/manifests/yolox-nano-coco-candidate.manifest.json` zeroed placeholder) | `UNDER_EVALUATION` |
| Ultralytics YOLOv8 / YOLO11 | Ultralytics | AGPL-3.0 (enterprise req. for closed) | Verify exact checkpoint terms | Yes | No | `UNDER_EVALUATION` (Licence caution) |
| Qwen2.5-VL (3B / 7B quantized) | Alibaba / Qwen via Ollama | Verify runtime/tokenizer | Verify exact model card & Apache/Qwen licence | Yes (via Ollama) | No | `UNDER_EVALUATION` |
| MiniCPM-V (quantized) | OpenBMB via Ollama | Verify runtime | Verify exact model card terms | Yes (via Ollama) | No | `UNDER_EVALUATION` |
| Synthetic Test Clip (`synthetic_test_clip.mp4`) | Generated locally via FFmpeg | N/A (generated) | Self-generated / CC0-equivalent | Local only | Generated in POC B | `VERIFIED` (Test fixture only) |
| Sample Frame (`sample_frame.png`) | Generated locally via FFmpeg | N/A (generated) | Self-generated / CC0-equivalent | Local only | Generated in POC C | `VERIFIED` (Test fixture only) |
