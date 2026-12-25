# Test Strategy — UVI (`rik9922/CamDetect`)

- **Phase**: P01 Baseline
- **Date**: 2026-12-25

## 1. Test Pyramid

| Layer | Location | Tool | Focus |
|---|---|---|---|
| **Contract & Boundary Tests** | `packages/contracts/src/*.test.ts` | `bun test` | Versioned schemas, WS no-frame guarantee, event lifecycle transitions, biometric field blocklist, SHA-256 & safe-action allowlists |
| **Unit / State-Machine Tests** | `poc/poc-a-camera/*.test.ts`, future `tests/unit/` | `bun test` / `pytest` | Camera lifecycle, bounded drop-oldest queues, temporal smoothing, redaction |
| **Design Plugin Verification** | `figma-plugin/tests/plugin.test.ts` | `bun test` | Starter 3-page & 1-mode limits, bindings, styles, instances, sections, prototype link integrity, prohibited-copy scan |
| **Integration / Security Tests** | Future `tests/integration/`, `tests/security/` | `bun test` | Loopback `Host`/`Origin` enforcement, CSRF rejection, SQLite migrations/wipe, worker crash recovery |
| **Model / Replay Benchmarks** | `poc/poc-b-vision/`, future `tests/model/` | Python 3.12 `.venv` | Reproducible p50/p95 latency, RAM usage, false trigger rates on licensed/self-generated clips |
| **End-to-End & Endurance** | Future `tests/e2e/`, `tests/endurance/` | Browser + replay clip | Interactive camera consent, Stop All teardown, 30-min bounded-memory soak test |

## 2. Hard CI Policy (No Paid Services)

- All tests must run locally and on free CI without cloud API keys, GPUs, or physical webcams.
- Hardware-dependent tests (live webcam, Ollama VLM) must be clearly tagged and never falsely reported as passing when skipped.
