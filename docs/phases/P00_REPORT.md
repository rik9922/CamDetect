# P00 Phase Report — Product Foundation, Requirements Baseline & Feasibility Experiments

- **Phase**: P00
- **Status**: `BLOCKED` *(docs, repo setup, and POC A automated tests PASS; live hardware POC B vision weights, POC C local Ollama VLM daemon, and interactive POC A browser webcam capture remain blocked on local setup/consent)*
- **Date**: 2026-12-25
- **Previous phases**: None (Stage 1 `figma-plugin` reverification completed prior to P00)

## 1. Goals

1. Verify repository identity and host hardware baseline (`Apple M5, 16 GB RAM, macOS 27.3`).
2. Produce Product Vision, PRD, SRS (all 17 requirement prefixes), Requirements Traceability Matrix, Privacy Model, Threat Model, Compatibility Matrix, Technology Evaluation, Model Evaluation, and Model Asset Register.
3. Build and run three minimal feasibility spikes (POC A Camera, POC B Vision, POC C Local AI) with zero fabricated measurements.

## 2. Requirements Covered

| Requirement ID | Status | Evidence |
|---|---|---|
| `CAM-001`..`CAM-004` | `POC_TESTED` (automated state machine) | `poc/poc-a-camera/camera_poc.test.ts` — 3 pass, 0 fail |
| `DET-001`, `DET-002` | `BLOCKED` (missing Python ML packages) | `poc/poc-b-vision/results.json` — `BLOCKED_MISSING_PACKAGES` |
| `AI-001`..`AI-003` | `BLOCKED` (Ollama daemon stopped) | `poc/poc-c-local-ai/results.json` — `BLOCKED_OLLAMA_UNAVAILABLE` |
| `UX-001`, `UX-002` | `POC_TESTED` (plugin mock audit) | `figma-plugin/tests/plugin.test.ts` — 13 pass, 0 fail (73 screens, 17 sections, 6,204 bound vars, 3,743 styled text, 291 styled effects, 282 instances, 667 links) |
| All 17 prefixes (`CAM`..`PERF`) | `SPECIFIED` | `docs/product/SRS.md` & `docs/product/REQUIREMENTS_TRACEABILITY.md` |

## 3. Decisions

- Initialized local Git repository on `main`; configured remote `origin` → `https://github.com/rik9922/CamDetect.git` (empty public repo confirmed via `gh repo view rik9922/CamDetect`).
- Use `/opt/homebrew/bin/bun` (`1.4.5`) or `/opt/homebrew/opt/node@24/bin/node` (`v24.20.0`) because `/opt/homebrew/bin/node` has a broken `libllhttp.9.4.dylib`.
- Recommend Python `3.12` (`.venv`) for local ML benchmarking rather than system Python `3.9.6` or Homebrew Python `3.14`.
- All model candidates remain `UNDER_EVALUATION` / `PROPOSED` until checkpoint licences and M5 benchmarks are verified.

## 4. Files & Modules Changed

| Path | Purpose |
|---|---|
| `figma-plugin/src/plugin/figma-kit.ts` | Bound variables (`setBoundVariableForPaint`, `setBoundVariable`), async text/effect styles (`flushStyleBindings`), `createInstance()` reuse, `wrapInSection()`, `collectAliveFrameIds()` |
| `figma-plugin/src/plugin/page00.ts`, `page01.ts`, `page02.ts`, `chrome.ts`, `prototype.ts`, `main.ts`, `types.ts` | 17 real Figma `SectionNode`s, component registration/guard, 4 new screens (`cam-multi-focus`, `ai-workspace`, `resp-overview-1024`, `resp-events-768`), recursive same-page prototype validation |
| `figma-plugin/tests/mock-figma.ts`, `tests/plugin.test.ts`, `src/ui/ui.html`, `README.md` | Strict mock checks for bindings/styles/instances/sections & updated 73-screen counts |
| `.gitignore`, `README.md`, `CHANGELOG.md`, `docs/templates/PHASE_REPORT_TEMPLATE.md` | Repository foundation & phase report template |
| `docs/product/{PRODUCT_VISION,PRD,SRS,REQUIREMENTS_TRACEABILITY}.md` | Product baseline & requirements traceability |
| `docs/architecture/{PRIVACY_MODEL,THREAT_MODEL,COMPATIBILITY_MATRIX}.md` | Privacy, threats, abuse cases & host compatibility |
| `docs/research/{TECHNOLOGY_EVALUATION,MODEL_EVALUATION}.md`, `docs/licensing/MODEL_ASSET_REGISTER.md` | Unapproved shortlists & licence tracking |
| `poc/poc-a-camera/{camera_controller.ts,server.ts,index.html,camera_poc.test.ts}` | Loopback camera spike & automated state-machine test |
| `poc/poc-b-vision/{benchmark_vision.py,synthetic_test_clip.mp4,results.json}` | Synthetic 1280×720@30fps clip & Python vision probe |
| `poc/poc-c-local-ai/{benchmark_vlm.ts,sample_frame.png,results.json}` | Deterministic PNG fixture & local Ollama loopback probe |

## 5. Commands Run & Test Results

```text
cd /Users/ritik/Documents/CamDetect/figma-plugin && /opt/homebrew/bin/bun run build — exit 0 (dist/code.js 307.9 KB, dist/ui.html 12.7 KB)
cd /Users/ritik/Documents/CamDetect/figma-plugin && /opt/homebrew/bin/bun test — exit 0 (13 pass, 0 fail, 35,284 expect() calls, 431ms)
git -C /Users/ritik/Documents/CamDetect init -b main — exit 0
gh repo view rik9922/CamDetect — exit 0 (isEmpty: true, public, origin configured)
.venv/bin/python poc/poc-b-vision/benchmark_vision.py — exit 0 (status: PARTIAL_DECODE_WITH_MISSING_PACKAGES; numpy 2.5.5, cv2 5.1.0, onnxruntime 1.32.0 with CoreMLExecutionProvider; mediapipe missing)
/opt/homebrew/bin/bun test poc/poc-a-camera/camera_poc.test.ts — exit 0 (3 pass, 0 fail, 18 expect() calls, 11ms)
/opt/homebrew/bin/python3.12 poc/poc-b-vision/benchmark_vision.py — exit 0 (status: BLOCKED_MISSING_PACKAGES)
/opt/homebrew/bin/bun run poc/poc-c-local-ai/benchmark_vlm.ts — exit 0 (status: BLOCKED_OLLAMA_UNAVAILABLE)
```

## 6. Performance Measurements

| Metric | Value | Hardware / Conditions |
|---|---|---|
| Figma plugin generation (mock-Figma) | 11,806 nodes in ~0.43s suite run; 0 warnings | Apple M5 / 16 GB / Bun 1.4.5 |
| POC B synthetic fixture | `synthetic_test_clip.mp4` — 48,562 bytes, SHA-256 `9319bccba7f00e3d99cebc2264781f2d3ab6c1dd29742eefc8766854b5e10337` | FFmpeg `testsrc` 1280×720@30fps, 3s |
| POC C synthetic fixture | `sample_frame.png` — SHA-256 `10d123e87a510b7d8e25773aba9e616bec6d3d457a79efdfb36e591e1fc41697` | FFmpeg `testsrc` 640×360 PNG |
| POC B decode + mean (`90` frames, 1280×720@30fps) | `99.36 ms` total · **`1.069 ms` p50** · **`1.12 ms` p95** | `.venv` Python `3.12.14`, `cv2 5.1.0`, `numpy 2.5.5`, `onnxruntime 1.32.0` (`CoreMLExecutionProvider` available) |
| Live webcam / vision model weights / VLM latency | Not yet measured (`BLOCKED` / `PARTIAL`) | Requires interactive browser permission, `mediapipe` / licensed model weights, and running Ollama + approved VLM |

## 7. Failures & Fixes

- Stage 1 reverification found 4 real gaps in `figma-plugin`: (1) 0 bound variables/styles applied, (2) 0 `ComponentNode.createInstance()` calls across Pages 01–02, (3) flat frames instead of real Figma `SectionNode`s, (4) 4 missing screens (`cam-multi-focus`, `ai-workspace`, `resp-overview-1024`, `resp-events-768`). All 4 fixed and verified (`13/13` tests, `35,284` assertions, `0` warnings).
- No unexpected failures in P00 scripts.

## 8. Unresolved Risks & Blockers

- **POC B partial**: `.venv` (Python `3.12.14`) now has `numpy 2.5.5`, `cv2 5.1.0`, and `onnxruntime 1.32.0` (`CoreMLExecutionProvider`), with real H.264 decode measured (`1.069 ms` p50 / `1.12 ms` p95). `mediapipe` and licensed model weights are not installed yet.
- **POC C blocked**: Ollama `0.32.15` daemon is not running (`ECONNREFUSED` on `127.0.0.1:11434`), and no VLM weights are approved/pulled.
- **POC A partial**: Automated state-machine & loopback server tests pass; physical MacBook webcam capture requires interactive browser launch (`http://127.0.0.1:4173`).
- **Figma Desktop manual check**: Live Figma Desktop import & `Present (▶)` inspection and `tsc --noEmit` (no `node_modules/@figma/plugin-typings`) remain unverified locally.

## 9. Acceptance Checklist

- [x] Core user journeys and first-release scope are unambiguous
- [x] Zero paid API or model-training dependencies
- [x] Every P0 requirement has a verification method (`SRS.md`)
- [x] Privacy/safety boundaries reflected in requirements, docs, and Figma plugin tests
- [ ] Three POCs have live hardware measurements (POC A automated only; POC B & C explicitly `BLOCKED` with evidence)

## 10. Next-Phase Readiness & Exact Next Action

P00 Exit Gate is **honestly `BLOCKED`** pending live hardware/model measurements for POC A/B/C:
1. Interactive POC A webcam check: `/opt/homebrew/bin/bun run poc/poc-a-camera/server.ts` → open `http://127.0.0.1:4173` in Chrome/Safari.
2. Unblock POC B: `python3.12 -m venv .venv && .venv/bin/pip install numpy opencv-python-headless mediapipe onnxruntime && .venv/bin/python poc/poc-b-vision/benchmark_vision.py`.
3. Unblock POC C: `ollama serve` (separate terminal), verify weight licence & pull a small quantized VLM, then re-run `/opt/homebrew/bin/bun run poc/poc-c-local-ai/benchmark_vlm.ts`.
4. After live evidence is recorded, mark P00 `PASS` and advance to **P01 — Architecture, Contracts, Model/Licence Research & UX Blueprint** (ADRs 001–013, OpenAPI/JSON schemas, DB ERD).
