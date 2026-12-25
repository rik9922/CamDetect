# Third-Party Notices & Dependency Licences — UVI

- **Updated**: 2026-12-25 (P01)

| Package / Tool | Version / Range Observed | Licence | Notes / Status |
|---|---|---|---|
| Bun | `1.4.5` (local build/test runner) | MIT | Verified locally |
| Node.js 24 | `v24.20.0` (fallback runtime) | MIT | Verified locally (`/opt/homebrew/opt/node@24/bin/node`) |
| TypeScript | `^5.7.0` (`figma-plugin/package.json`) | Apache-2.0 | Dev dependency |
| `@figma/plugin-typings` | `^1.109.0` (`figma-plugin/package.json`) | MIT | Dev dependency (not installed offline yet) |
| `numpy` | `2.5.5` (`.venv`) | BSD-3-Clause | Installed & verified locally |
| `opencv-python-headless` | `5.1.0` (`.venv`) | Apache-2.0 (verify bundled libs before distribution) | Installed & verified locally |
| `onnxruntime` | `1.32.0` (`.venv`) | MIT | Installed & verified locally (`CoreMLExecutionProvider` available) |
| `mediapipe` | Not yet installed | Apache-2.0 (verify `.task` asset terms separately) | Pending POC B follow-up |
| Ollama | Client `0.32.15` | MIT (server/client; **model weights licensed separately**) | Installed; daemon stopped |
| FFmpeg | Homebrew local install | LGPL / GPL depending on build flags | Dev/test fixture generator only; audit before bundling (`ADR-010`) |

*Pretrained model weights remain tracked separately in [MODEL_ASSET_REGISTER.md](MODEL_ASSET_REGISTER.md). No weights are approved for redistribution yet.*
