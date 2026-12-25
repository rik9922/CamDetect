# Compatibility Matrix — UVI

- **Measured Host Date**: 2026-12-25 (P00)

## 1. Verified Primary Host Baseline

| Component | Measured Value | Status |
|---|---|---|
| Hardware | Apple M5, 16 GB unified memory | Verified (`sysctl`) |
| OS | macOS 27.3 (Build `26C62`) | Verified (`sw_vers`) |
| Bun | `1.4.5` (`/opt/homebrew/bin/bun`) | Working (default build/test runner) |
| Node.js (Homebrew default) | `/opt/homebrew/bin/node` | **Broken** (`libllhttp.9.4.dylib` missing) |
| Node.js 24 | `v24.20.0` (`/opt/homebrew/opt/node@24/bin/node`) | Working |
| Python 3.9 (system) | `3.9.6` (`/usr/bin/python3`) | Available (too old for modern ML stacks) |
| Python 3.12 (Homebrew) | `/opt/homebrew/bin/python3.12` | Available (recommended venv target) |
| Python 3.14 (Homebrew) | `/opt/homebrew/bin/python3.14` | Available (wheel compatibility unverified) |
| Ollama | Client `0.32.15` (`/opt/homebrew/bin/ollama`) | Installed; daemon **not running** during P00 |
| FFmpeg | `/opt/homebrew/bin/ffmpeg` | Working |
| Browsers | Google Chrome.app, Safari.app | Installed (interactive webcam check pending) |
| Git / GitHub CLI | `/usr/bin/git`, `/opt/homebrew/bin/gh` | Working (`origin` → `https://github.com/rik9922/CamDetect.git`, authenticated as `rik9922`) |

## 2. Planned Cross-Platform Profiles (Unverified Future Targets)

| Profile | Target Hardware | Acceleration Direction | Evaluation Phase |
|---|---|---|---|
| **Baseline (Primary)** | Apple Silicon M5, 16 GB RAM, macOS | WebGPU / WASM + Metal/MPS/CoreML | P00–P17 |
| **Low** | 4-core CPU, 8 GB RAM, integrated graphics | Browser WASM / CPU-only low-res profile | Post-v1 |
| **Medium** | 8-core CPU, 16 GB RAM, Windows/Linux | ONNX Runtime CPU / DirectML / OpenVINO | Post-v1 |
| **High** | Dedicated GPU (8+ GB VRAM), 32 GB RAM | CUDA / Metal / larger optional local VLM | Post-v1 |
