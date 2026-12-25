# Changelog

All notable changes to Universal Visual Intelligence (UVI) are documented here.

## [Unreleased]

### Added — Stage 1 (`figma-plugin` reverification & fixes)
- Real Figma variable bindings (`setBoundVariableForPaint` / `setBoundVariable`) across `6,204` nodes in `figma-plugin`.
- Real `textStyleId` (`3,743` text nodes) and `effectStyleId` (`291` frames) applied asynchronously via chunked `flushStyleBindings()`.
- Real `ComponentNode.createInstance()` reuse (`282` instances across Page 01 & Page 02) for `Button`, `Status Badge`, and `Toggle`.
- Real Figma `SectionNode` grouping (`17` named sections across all 3 pages) with recursive same-page prototype & `flowStartingPoints` validation.
- 4 added screens (`cam-multi-focus`, `ai-workspace`, `resp-overview-1024`, `resp-events-768`) bringing total to **73 screens** and **667 prototype links**.

### Added — P00 (Product Foundation, Requirements Baseline & Feasibility Spikes)
- Initialized Git repository (`main`) and root control documents (`README.md`, `.gitignore`, `CHANGELOG.md`, `PHASE_REPORT_TEMPLATE.md`).
- Authored Product Vision, PRD, SRS (17 requirement families), Requirements Traceability Matrix, Privacy Model, Threat Model, Compatibility Matrix, Technology Evaluation, Model Evaluation, and Model Asset Register.
- Added runnable feasibility spikes for POC A (Camera), POC B (Vision), and POC C (Local AI / Ollama) with deterministic FFmpeg test fixtures.
- Recorded honest P00 gate report (`docs/phases/P00_REPORT.md`) and `docs/implementation/IMPLEMENTATION_STATUS.md`.

### Added — P01 (Architecture, Contracts, ADRs 001–013, UX Blueprint & Ops Docs)
- Configured dedicated GitHub remote `https://github.com/rik9922/CamDetect.git` on `main`.
- Added real Apple M5 Python 3.12 `.venv` POC B baseline (`numpy 2.5.5`, `cv2 5.1.0`, `onnxruntime 1.32.0` with `CoreMLExecutionProvider`, H.264 1280×720@30fps decode `1.069 ms` p50 / `1.12 ms` p95).
- Created `docs/architecture/{SYSTEM_ARCHITECTURE,DATA_FLOWS,DATABASE_SCHEMA,CONTRACTS}.md`, `docs/adr/README.md` + `ADR-001`..`ADR-013`.
- Built and tested versioned `@uvi/contracts` (`packages/contracts/src/index.ts`, `contracts.test.ts`) enforcing `FRM-004`, `EVT-001`, `TRK-001`, `SEC-004`, `AUT-001`, and `AI-002`.
- Created `docs/product/UX_BLUEPRINT.md`, `docs/licensing/THIRD_PARTY_NOTICES.md`, `docs/testing/{TEST_STRATEGY,PERFORMANCE_BASELINE}.md`, `docs/operations/{INSTALLATION,TROUBLESHOOTING,UPDATING,BACKUP_AND_DELETE}.md`, and `docs/phases/P01_REPORT.md`.
