Current phase: P14
Phase status: PASS
Previous phases: Stage 1 figma-plugin reverification (PASS — mock-verified), P00 (BLOCKED on live webcam/mediapipe/Ollama VLM; .venv decode + ORT CoreML measured), P01 (PASS), P02–P13 (PASS — CI green)
Implemented:
- P12 bug fix: deterministic frame ordering in `UviDatabase.listEventEvidence()`.
- P13 hardening: deduplicated and `sessionId`-scoped `eventIds` in `POST /api/v1/ai/ask`.
- `@uvi/contracts`: `AutomationExecutionStatus`, `AutomationCondition`, `AutomationExecutionRecord`, `ExperienceDefinition`, `ExperienceRuntimeState`, `validateAutomationRuleCreate()`.
- `@uvi/automations-experiences`: `SafeAutomationEngine` (safe local actions only, dry-run preview, cooldown, burst/recursion circuit breakers) & `ExperienceManager` (opt-in catalog, confirmed-event only, cooldown, instant `stop`/`stopAll`).
- Local runtime (`apps/local-runtime`): `automation_rules` CRUD & append-only `automation_executions`, `dispatchConfirmedEvent()`, `/api/v1/experiences/*`, `/api/v1/automations/*`, `stop-all` experience stop & engine reset, `phase: 'P14'`.
- Python vision health parity: `engines/vision/uvi_vision/health.py` updated to `phase: "P14"`.
- Camera Studio UI (`apps/web`): live clickable **Experiences** & **Automations** links and panels (`#experiencesPanel`, `#automationsPanel`, `#executionsList`), safe `textContent` rendering.
Evidence:
- /opt/homebrew/bin/bun install && /opt/homebrew/bin/bun install --frozen-lockfile --dry-run && /opt/homebrew/bin/bun run verify && /opt/homebrew/bin/python3.12 -m unittest discover -s engines/vision/tests -p "test_*.py" -v — exit 0
  - frozen-lockfile: PASS
  - lint: PASS (55 markdown files, 43 app/package source files)
  - typecheck: PASS (strict tsc --noEmit across 15 packages/apps)
  - test:ts: 89 pass, 0 fail (across 19 files, 472ms)
  - test:py (.venv): 23 pass, 0 fail (0.020s)
  - test:py (stock Python 3.12): 22 ok, 1 skipped, 0 fail (0.013s)
  - test:figma: 13 pass, 0 fail (35,284 expect() calls, 411ms)
Files changed:
- packages/contracts/src/{index,contracts.test}.ts
- packages/automations-experiences/{package.json,tsconfig.json,src/{automations,experiences,index,automations-experiences.test}.ts}
- apps/local-runtime/{package.json,src/{db,db.test,server,server.test}.ts}
- engines/vision/{uvi_vision/health.py,tests/test_health.py}
- apps/web/src/{index.html,studio.js,app.test.ts}
- package.json, bun.lock
- docs/phases/P14_REPORT.md, docs/implementation/IMPLEMENTATION_STATUS.md, docs/product/REQUIREMENTS_TRACEABILITY.md, README.md, CHANGELOG.md
Performance measurements:
- Full `bun run verify` (lint + 15 strict `tsc` + 125 tests) green in ~1.3s wall time.
- Python `.venv` vision test suite (23 tests): `0.020s`; stock Python `3.12`: `0.013s`.
Known issues:
- Info — Persistent local runtime daemon on `127.0.0.1:4310` remains on `P11` until the user chooses to restart it (kept alive per explicit instruction). `apps/web` serves P14 UI live from disk on `http://127.0.0.1:4174`.
- High (for live VLM) — Ollama daemon stopped & no VLM pulled (`127.0.0.1:11434`).
- High (for live detections/landmarks) — No pretrained model checkpoint is approved yet (`UNDER_EVALUATION`).
- Medium — Physical webcam check & 30-min live browser endurance soak remain manual.
- Medium — Homebrew `/opt/homebrew/bin/node` broken (`libllhttp.9.4.dylib`); scripts/CI use `bun --bun x tsc`.
- Low — Live Figma Desktop visual import & `figma-plugin` `tsc --noEmit` not yet executed.
Licence/privacy/security blockers:
- No pretrained model checkpoint is approved yet; runtime refuses unapproved or hash-mismatched weights.
Next phase prerequisites:
- P14 automated engineering gate satisfied; ready for **P15 — Analytics, Heatmaps & Export Reports**.
Next exact action:
- Proceed to **P15 — Analytics, Heatmaps & Export Reports (`ANA-001`, `ANA-002`)**.
