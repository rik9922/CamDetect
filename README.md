# Universal Visual Intelligence (UVI) — `rik9922/CamDetect`

**Observe. Understand. Interact.**

Repository: `https://github.com/rik9922/CamDetect` (dedicated repository for this project)

Universal Visual Intelligence is a local-first, privacy-preserving web visual-intelligence studio that observes connected camera streams, extracts measurable visual evidence using pretrained local models, tracks temporary session-scoped anonymous entities, validates temporal events, and optionally provides evidence-grounded commentary via a local vision-language model (VLM).

> **Project principle:** Observe continuously. Measure first. Understand temporal context. Explain only what the evidence supports. Keep processing local and user-controlled.

## Current Status

- **Design System & Figma Plugin (`figma-plugin/`)**: Complete local Figma Development Plugin generating 3 Starter-safe pages, 69 bound variables, 51 styles, 44 SVG icons, 17 named Figma `SectionNode`s, 7 `ComponentSet`s + 13 standalone components (`282` real `InstanceNode`s), **73 editable screens**, and **667 same-page prototype links** across 7 flows (`Journeys A–G`). Verified via `bun test` (`13 pass, 0 fail`). Live Figma Desktop visual import remains a manual user step.
- **Software Implementation Phase**: **P01 (`PASS` — architecture, ADRs `001–013`, versioned `@uvi/contracts` with passing tests, DB schema, UX blueprint, ops docs)**. P00 live webcam / `mediapipe` / Ollama VLM benchmarks remain transparently tracked as open runtime prerequisites (see [IMPLEMENTATION_STATUS.md](docs/implementation/IMPLEMENTATION_STATUS.md), [P00_REPORT.md](docs/phases/P00_REPORT.md), and [P01_REPORT.md](docs/phases/P01_REPORT.md)). Production app (`P02+`) starts next.

## Repository Layout

```text
CamDetect/
├── figma-plugin/                 # Local Figma Development Plugin (73 screens, Starter-safe)
├── poc/
│   ├── poc-a-camera/             # POC A: Loopback browser camera state machine & spike
│   ├── poc-b-vision/             # POC B: Synthetic clip + Python vision benchmark harness
│   └── poc-c-local-ai/           # POC C: Local Ollama VLM grounded-Q&A probe
├── docs/
│   ├── product/                  # Vision, PRD, SRS, Requirements Traceability
│   ├── architecture/             # Privacy Model, Threat Model, Compatibility Matrix
│   ├── research/                 # Technology & Model evaluations
│   ├── licensing/                # Model asset & licence register
│   ├── phases/                   # P00_REPORT.md .. P17_REPORT.md
│   ├── implementation/           # IMPLEMENTATION_STATUS.md
│   └── templates/                # PHASE_REPORT_TEMPLATE.md
├── CHANGELOG.md
└── README.md
```

## Non-Negotiable Product Boundaries

- Web application only (no native iOS/Android app).
- Local-first/local-only by default — no paid AI APIs, no cloud inference, no mandatory cloud account.
- Pretrained models only (no training or fine-tuning).
- No facial identity recognition, face matching, cross-camera re-ID, emotion/intent/demographic inference, or medical/safety guarantees.
- No silent camera activation; raw footage is not stored by default.

## Development Environment (Verified Host Baseline)

- Hardware: Apple M5, 16 GB RAM, macOS 27.3
- Tools available: Bun `1.4.5`, Node `v24.20.0` (`/opt/homebrew/opt/node@24/bin/node`), Python `3.12` (`/opt/homebrew/bin/python3.12`), FFmpeg, Ollama `0.32.15` (installed; daemon stopped during P00 check)
- Note: `/opt/homebrew/bin/node` has a broken `libllhttp.9.4.dylib` on this host — use `/opt/homebrew/bin/bun` or `/opt/homebrew/opt/node@24/bin/node`.

## Verification Commands

```bash
# Figma plugin build + mock-Figma test suite
cd figma-plugin && /opt/homebrew/bin/bun run build && /opt/homebrew/bin/bun test

# P00 POC A automated state-machine & loopback server test
/opt/homebrew/bin/bun test poc/poc-a-camera/camera_poc.test.ts

# P01 versioned contracts test suite
/opt/homebrew/bin/bun test packages/contracts/src/contracts.test.ts

# P00 POC B vision environment & decode/ORT benchmark (.venv)
.venv/bin/python poc/poc-b-vision/benchmark_vision.py

# P00 POC C local Ollama VLM probe
/opt/homebrew/bin/bun run poc/poc-c-local-ai/benchmark_vlm.ts
```

## Limitations

- Production application runtime, gateway, database, and UI screens (`P02–P17`) are not implemented yet.
- Model candidates in `docs/licensing/MODEL_ASSET_REGISTER.md` are `UNDER_EVALUATION` / `PROPOSED` — none are approved for shipping yet.
- Live hardware webcam capture requires interactive browser permission via `http://127.0.0.1:4173`.
