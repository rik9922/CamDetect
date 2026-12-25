# Installation Guide — UVI (`rik9922/CamDetect`)

## Prerequisites (Current Host Verified)
- Apple Silicon Mac (M5 / 16 GB verified; other platforms planned later)
- Bun `1.4.5` (`/opt/homebrew/bin/bun`) or Node `24.x` (`/opt/homebrew/opt/node@24/bin/node`)
- Python `3.12` (`/opt/homebrew/bin/python3.12`)
- FFmpeg (optional, for regenerating deterministic synthetic test clips)
- Figma Desktop (optional, for importing `figma-plugin/manifest.json`)

## Setup Steps

```bash
git clone https://github.com/rik9922/CamDetect.git
cd CamDetect

# 1. Build & test the local Figma Development Plugin
cd figma-plugin && /opt/homebrew/bin/bun run build && /opt/homebrew/bin/bun test && cd ..

# 2. Run versioned contract tests
/opt/homebrew/bin/bun test packages/contracts/src/contracts.test.ts

# 3. Run POC A camera spike tests (or start loopback server for webcam check)
/opt/homebrew/bin/bun test poc/poc-a-camera/camera_poc.test.ts
# /opt/homebrew/bin/bun run poc/poc-a-camera/server.ts  -> http://127.0.0.1:4173

# 4. Python 3.12 vision benchmark venv (optional until P06)
/opt/homebrew/bin/python3.12 -m venv .venv
.venv/bin/pip install numpy opencv-python-headless onnxruntime
.venv/bin/python poc/poc-b-vision/benchmark_vision.py
```

*Note: On this host `/opt/homebrew/bin/node` has a broken `libllhttp.9.4.dylib`; always use `bun` or `/opt/homebrew/opt/node@24/bin/node`.*
