Current phase: P13
Phase status: PASS
Previous phases: Stage 1 figma-plugin reverification (PASS — mock-verified), P00 (BLOCKED on live webcam/mediapipe/Ollama VLM; .venv decode + ORT CoreML measured), P01 (PASS), P02–P12 (PASS — CI green)
Implemented:
- P12 hardening: `EventLifecycleEngine.expireAllActive()`, `UviDatabase.getTrackedEntity()` / `expireOpenEvents()`, `trackId` existence/session validation on `POST /api/v1/events/ingest` (`404`/`400`), and open-event expiry on `POST /api/v1/stop-all`.
- `@uvi/contracts`: `AiVlmStatus`, `AiCompanionStatus`, `AiQuestionRequest`, `AiEvidenceEventItem`, `AiEvidenceTrackItem`, `AiEvidenceContext`, `AiCompanionResponse`, `validateAiQuestionRequest()`.
- `@uvi/ai-companion`: `assertLoopbackUrl()` (`127.0.0.1`/`localhost`/`::1` only), `OllamaLoopbackClient` (`FetchLike`), `isProhibitedQuestion()`, `enforceGroundingGuard()`, `answerFromEvidenceOnly()`, `LocalAiCompanion`.
- Local runtime (`apps/local-runtime`): `GET /api/v1/ai/status`, auth-protected `POST /api/v1/ai/ask` (grounded strictly in `CONFIRMED` events + active non-expired tracks, audited & WS-broadcast), `phase: 'P13'`.
- Python vision health parity: `engines/vision/uvi_vision/health.py` updated to `phase: "P13"`.
- Camera Studio UI (`apps/web`): live clickable **AI Companion** sidebar link, `#aiCompanionPanel`, suggested prompts, in-memory token input, honest VLM status pill, clickable evidence refs, safe `textContent` rendering.
Evidence:
- /opt/homebrew/bin/bun install && /opt/homebrew/bin/bun install --frozen-lockfile --dry-run && /opt/homebrew/bin/bun run verify && /opt/homebrew/bin/python3.12 -m unittest discover -s engines/vision/tests -p "test_*.py" -v — exit 0
  - frozen-lockfile: PASS
  - lint: PASS (54 markdown files, 40 app/package source files)
  - typecheck: PASS (strict tsc --noEmit across 14 packages/apps)
  - test:ts: 83 pass, 0 fail (across 18 files, 503ms)
  - test:py (.venv): 23 pass, 0 fail (0.020s)
  - test:py (stock Python 3.12): 22 ok, 1 skipped, 0 fail (0.013s)
  - test:figma: 13 pass, 0 fail (35,284 expect() calls, 423ms)
Files changed:
- packages/event-engine/src/{index,event-engine.test}.ts
- packages/contracts/src/{index,contracts.test}.ts
- packages/ai-companion/{package.json,tsconfig.json,src/{ollama,grounding,index,ai-companion.test}.ts}
- apps/local-runtime/{package.json,src/{db,db.test,server,server.test}.ts}
- engines/vision/{uvi_vision/health.py,tests/test_health.py}
- apps/web/src/{index.html,styles.css,studio.js,app.test.ts}
- package.json, bun.lock
- docs/phases/P13_REPORT.md, docs/implementation/IMPLEMENTATION_STATUS.md, docs/product/REQUIREMENTS_TRACEABILITY.md, README.md, CHANGELOG.md
Performance measurements:
- Full `bun run verify` (lint + 14 strict `tsc` + 119 tests) green in ~1.3s wall time.
- Python `.venv` vision test suite (23 tests): `0.020s`; stock Python `3.12`: `0.013s`.
Known issues:
- Info — Persistent local runtime daemon on `127.0.0.1:4310` remains on `P11` until the user chooses to restart it (kept alive per explicit instruction). `apps/web` serves P13 UI live from disk on `http://127.0.0.1:4174`.
- High (for live VLM) — Ollama daemon stopped & no VLM pulled (`127.0.0.1:11434`); runtime honestly falls back to evidence-only grounding.
- High (for live detections/landmarks) — No pretrained model checkpoint is approved yet (`UNDER_EVALUATION`)
- Medium — Physical webcam check & 30-min live browser endurance soak remain manual
- Medium — Homebrew `/opt/homebrew/bin/node` broken (`libllhttp.9.4.dylib`); scripts/CI use `bun --bun x tsc`
- Low — Live Figma Desktop visual import & `figma-plugin` `tsc --noEmit` not yet executed
Licence/privacy/security blockers:
- No pretrained model checkpoint is approved yet; runtime refuses unapproved or hash-mismatched weights.
Next phase prerequisites:
- P13 automated engineering gate satisfied; ready for **P14 — Opt-In Experiences & Safe Local Automation Engine**.
Next exact action:
- Proceed to **P14 — Experiences & Safe Local Automations (`FUN-001`, `AUT-001`, `AUT-002`)**.
