# Troubleshooting — UVI

| Symptom | Likely Cause | Fix |
|---|---|---|
| `Library not loaded: libllhttp.9.4.dylib` | Broken Homebrew `/opt/homebrew/bin/node` | Use `/opt/homebrew/bin/bun` or `/opt/homebrew/opt/node@24/bin/node` |
| Camera permission denied (`NotAllowedError`) | Browser blocked localhost camera | Open browser site settings for `http://127.0.0.1` → Camera → Allow → Retry |
| Camera unavailable (`NotReadableError`) | Another app holds webcam | Close Zoom/Meet/FaceTime or switch to Replay clip |
| `ECONNREFUSED 127.0.0.1:11434` (POC C) | Ollama daemon stopped | Run `ollama serve` in a terminal, pull a licence-checked VLM, re-run `benchmark_vlm.ts` |
| `No module named 'mediapipe'` (POC B) | Package not installed in `.venv` | Tracked honestly; check arm64/Python 3.12 wheel availability or evaluate ONNX alternatives in P06/P08 |
| Figma plugin Starter 3-page error | File already has 3 non-empty non-UVI pages | Clear/rename an unused page or uncheck extra pages in the plugin UI |
