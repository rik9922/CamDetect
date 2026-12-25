# P13 Phase Report — P12 Hardening & Local AI Companion

- **Phase**: P13 (including P12 hardening fixes)
- **Status**: `PASS` *(loopback-only Ollama client, deterministic evidence-only fallback, anti-hallucination grounding guard, runtime `/api/v1/ai/*` endpoints, and live Studio AI Companion panel verified)*
- **Date**: 2026-12-25
- **Previous phases**: Stage 1 (`figma-plugin` mock-verified), P00 (`BLOCKED` on live webcam/`mediapipe`/Ollama VLM; `.venv` decode + ORT CoreML measured), P01 (`PASS`), P02–P12 (`PASS` — all 11 GitHub Actions CI runs green)

## 1. Goals

1. **P12 hardening** (caught during reverification):
   - Validate optional `trackId` inside `POST /api/v1/events/ingest` (`404` missing, `400` wrong session) instead of hitting an uncaught SQLite FK error.
   - Add `EventLifecycleEngine.expireAllActive()` and `UviDatabase.expireOpenEvents()` and invoke both from `POST /api/v1/stop-all` so pre-stop transient candidates never leak across a Stop All boundary.
2. **P13 Local AI Companion (`AI-001`, `AI-002`, `AI-003`)**:
   - Extend `@uvi/contracts` with `AiVlmStatus`, `AiCompanionStatus`, `AiQuestionRequest`, `AiEvidenceEventItem`, `AiEvidenceTrackItem`, `AiEvidenceContext`, `AiCompanionResponse`, and `validateAiQuestionRequest()`.
   - Create `@uvi/ai-companion` enforcing loopback-only `http://` endpoints (`127.0.0.1`/`localhost`/`::1`), prohibited-question abstention, deterministic evidence-only Q&A, and `enforceGroundingGuard()` (stripping unreferenced/hallucinated `evidenceRefs` and prohibited claims).
   - Expose `GET /api/v1/ai/status` and auth-protected `POST /api/v1/ai/ask` (strictly grounded in persisted `CONFIRMED` events + active non-expired tracks, audited & WS-broadcast).
   - Add a light-first **AI Companion** panel in `apps/web` Camera Studio with suggested prompts, in-memory token input, honest VLM status pill, clickable event references, and **Observed facts** / **Uncertainty & limits** sections.

## 2. Requirements Covered

| Requirement ID | Status | Evidence |
|---|---|---|
| `AI-001` (Loopback-only local VLM & structured evidence) | `VERIFIED` *(automated; live Ollama stopped)* | `assertLoopbackUrl()` rejects cloud/LAN URLs; `GET /api/v1/ai/status` honestly reports `OLLAMA_UNAVAILABLE` |
| `AI-002` (Separate Observed facts, Evidence refs & Uncertainty; abstain on empty evidence) | `VERIFIED` | `answerFromEvidenceOnly()` + `enforceGroundingGuard()` (`ai-companion.test.ts`, `server.test.ts`) |
| `AI-003` (Cannot override/invent detector facts; labelled AI interpretation) | `VERIFIED` | Mocked hallucinating VLM (`evt_hallucinated_999`, `"smiling happily"`) neutralized to `abstained: true` |
| `EVT-001` / `FRM-004` (P12 hardening & raw-media guard) | `VERIFIED` | `server.test.ts` checks missing `trackId` (`404`), `stop-all` expiry, and `imageBase64` on `/api/v1/ai/ask` (`400`) |

## 3. Decisions

- Kept `OllamaLoopbackClient` strictly loopback `http://` (`127.0.0.1`, `localhost`, `::1`, `[::1]`) — throws synchronously on any cloud/HTTPS/LAN host.
- Defined `FetchLike` type instead of `typeof fetch` so strict `@types/bun` checks (which require `fetch.preconnect`) compile cleanly across injected test mocks.
- Built `POST /api/v1/ai/ask` evidence strictly from `CONFIRMED` events and non-expired session tracks (never transient `DETECTED`/`OBSERVING` candidates).
- Kept the Studio `#aiTokenInput` strictly in DOM memory (never written to `localStorage`/`sessionStorage`).

## 4. Files & Modules Changed

| Path | Purpose |
|---|---|
| `packages/event-engine/src/{index,event-engine.test}.ts` | P12 hardening: `expireAllActive()` & unit test |
| `packages/contracts/src/{index,contracts.test}.ts` | AI companion DTOs & `validateAiQuestionRequest()` |
| `packages/ai-companion/{package.json,tsconfig.json,src/{ollama,grounding,index,ai-companion.test}.ts}` | Loopback Ollama client, `FetchLike`, prohibited-question detector, anti-hallucination guard, deterministic evidence-only Q&A |
| `apps/local-runtime/{package.json,src/{db,db.test,server,server.test}.ts}` | `getTrackedEntity()`, `expireOpenEvents()`, `trackId` check, `stop-all` expiry, `GET /api/v1/ai/status`, `POST /api/v1/ai/ask`, `phase: 'P13'` |
| `engines/vision/{uvi_vision/health.py,tests/test_health.py}` | Phase bump to `P13` |
| `apps/web/src/{index.html,styles.css,studio.js,app.test.ts}` | Live clickable **AI Companion** link, `#aiCompanionPanel`, suggested prompts, safe DOM renderer & tests |
| `package.json`, `bun.lock` | Wired `packages/ai-companion` into workspace and `typecheck` |
| `docs/phases/P13_REPORT.md`, `docs/implementation/IMPLEMENTATION_STATUS.md`, `docs/product/REQUIREMENTS_TRACEABILITY.md`, `README.md`, `CHANGELOG.md` | Phase report, traceability & status |

## 5. Commands Run & Test Results

```text
/opt/homebrew/bin/bun install && /opt/homebrew/bin/bun install --frozen-lockfile --dry-run && /opt/homebrew/bin/bun run verify && /opt/homebrew/bin/python3.12 -m unittest discover -s engines/vision/tests -p "test_*.py" -v — exit 0
  frozen-lockfile: PASS
  lint:            PASS (54 markdown files, 40 app/package source files checked)
  typecheck:       PASS (strict tsc --noEmit across 14 packages/apps)
  test:ts:         83 pass, 0 fail (across 18 files, 503ms)
  test:py (.venv): 23 pass, 0 fail (0.020s)
  test:py (stock): 22 ok, 1 skipped (numpy/cv2 absent), 0 fail (0.013s)
  test:figma:      13 pass, 0 fail (35,284 expect() calls, 423ms)
```

Total automated tests passing: **119 / 119** (`83` TS + `23` Python `.venv` + `13` Figma plugin).

## 6. Performance Measurements

| Metric | Value | Hardware / Conditions |
|---|---|---|
| Full `bun run verify` (lint + 14 strict `tsc` + 119 tests) | ~1.3s wall time | Apple M5, 16 GB RAM, Bun `1.4.5` |
| Python `.venv` test suite (23 tests) | `0.020s` | Python `3.12.14` `.venv` |
| Stock Python `3.12` stdlib suite | `0.013s` (`22 ok, 1 skipped`) | `/opt/homebrew/bin/python3.12` |

## 7. Failures & Fixes

- Initial `tsc --noEmit` on `packages/ai-companion/src/ai-companion.test.ts` reported `TS2741: Property 'preconnect' is missing` against `@types/bun`'s `typeof fetch`. Fixed by introducing `FetchLike` in `packages/ai-companion/src/ollama.ts`; re-verification exited `0`.

## 8. Unresolved Risks & Blockers

- **Live Ollama VLM not running**: `127.0.0.1:11434` is unreachable; `/api/v1/ai/status` honestly reports `OLLAMA_UNAVAILABLE` and falls back cleanly to deterministic evidence-only local grounding. Live VLM inference benchmark remains pending until the user starts `ollama serve` with an approved licensed model.
- **Persistent daemons preserved untouched**: Per explicit user instruction, the running local runtime daemon (`127.0.0.1:4310`, started at `P11`) was **not** restarted. `apps/web` (`http://127.0.0.1:4174`) serves the updated **P13** UI live from disk immediately on browser refresh.
- **Pretrained weight approval blocker (unchanged)**: Candidate manifests remain `UNDER_EVALUATION`.
- **Open P00 prerequisites (unchanged)**: Physical webcam check and manual Figma Desktop import remain pending.

## 9. Acceptance Checklist

- [x] P12 hardening applied (`trackId` validation returning `404`/`400`, `stop-all` expires open `DETECTED`/`OBSERVING` events).
- [x] `@uvi/ai-companion` enforces loopback-only `http://`, prohibited-question abstention, empty-evidence abstention, and anti-hallucination guard.
- [x] `GET /api/v1/ai/status` and auth-protected `POST /api/v1/ai/ask` enforce `FRM-004` and strict `CONFIRMED` event grounding.
- [x] Studio **AI Companion** panel renders suggested prompts, **Observed facts**, clickable **Evidence references**, and **Uncertainty & limits** safely via `textContent`.
- [x] `bun install --frozen-lockfile --dry-run && bun run verify` exits `0` with `119/119` tests green.

## 10. Next-Phase Readiness & Exact Next Action

- P13 automated engineering scope is **PASS**.
- Next exact action: Proceed to **P14 — Opt-In Interactive Experiences & Safe Local Automation Engine (`FUN-001`, `AUT-001`, `AUT-002`)**.
