# P14 Phase Report — P13 Hardening, P12 Ordering Fix, Opt-In Experiences & Safe Local Automations

- **Phase**: P14 (including P13 hardening + P12 evidence-ordering fix)
- **Status**: `PASS` *(opt-in experiences, safe local automation rule engine with cooldown/circuit-breaker/recursion guards, append-only execution audit, runtime APIs, and Studio panels verified)*
- **Date**: 2026-12-25
- **Previous phases**: Stage 1 (`figma-plugin` mock-verified), P00 (`BLOCKED` on live webcam/`mediapipe`/Ollama VLM; `.venv` decode + ORT CoreML measured), P01 (`PASS`), P02–P13 (`PASS` — all 12 GitHub Actions CI runs green)

## 1. Goals

1. **P13 hardening**: deduplicate `eventIds` and scope them to `sessionId` inside `POST /api/v1/ai/ask`.
2. **P12 bug fix (caught during P14 verification)**: order `UviDatabase.listEventEvidence()` deterministically by `frame_id_end ASC, frame_id_start ASC, created_at_utc ASC, id ASC` so multiple evidence rows inserted in the same millisecond never swap order by random UUID.
3. **P14 Opt-In Experiences & Safe Local Automations (`FUN-001`, `AUT-001`, `AUT-002`)**:
   - Extend `@uvi/contracts` with `AutomationExecutionStatus`, `AutomationCondition`, `AutomationExecutionRecord`, `ExperienceDefinition`, `ExperienceRuntimeState`, and `validateAutomationRuleCreate()`.
   - Create `@uvi/automations-experiences` (`SafeAutomationEngine` + `ExperienceManager`).
   - Add `UviDatabase` CRUD for `automation_rules` and append-only `automation_executions` (against existing `0001_initial.sql`).
   - Expose `/api/v1/experiences/*` and `/api/v1/automations/*` (including dry-run preview), dispatch only on `CONFIRMED` events, and stop active experiences on `POST /api/v1/stop-all`.
   - Add live clickable **Experiences** & **Automations** panels inside `apps/web` Camera Studio.

## 2. Requirements Covered

| Requirement ID | Status | Evidence |
|---|---|---|
| `FUN-001` (Opt-in experiences, confirmed-event only, cooldown, instant Stop) | `VERIFIED` | `ExperienceManager` (`optInDefault: false`), `automations-experiences.test.ts`, `/api/v1/experiences/*`, `stop-all` integration test |
| `AUT-001` (Safe local actions allowlist only, Preview dry-run, Trigger→Conditions→Action) | `VERIFIED` | `validateAutomationRuleCreate()` rejects `SHELL_EXEC`/`HTTP_WEBHOOK` (`400`), `POST /api/v1/automations/preview` |
| `AUT-002` (Cooldown, rate limit, burst/recursion circuit breaker, append-only execution audit) | `VERIFIED` | `SafeAutomationEngine` (`SKIPPED_COOLDOWN`, `BLOCKED_CIRCUIT_BREAKER`), `recordAutomationExecution()` |
| `EVT-002` / `AI-001` (P12 ordering fix & P13 cross-session filter) | `VERIFIED` | `listEventEvidence()` frame-ordered SQL; `server.test.ts` cross-session `eventIds` test |

## 3. Decisions

- Kept `automation_rules.is_enabled = 0` by default on create; experiences always start `active: false` (`optInDefault: false`).
- Matched existing `0001_initial.sql` CHECK constraints (`VISUAL_HIGHLIGHT`, `LOCAL_CHIME`, `DESKTOP_NOTIFICATION`, `LOG_ENTRY`, `FLAG_FOR_REVIEW`; `EXECUTED`, `SKIPPED_COOLDOWN`, `BLOCKED_CIRCUIT_BREAKER`, `FAILED`) without altering migrations.
- Made `POST /api/v1/automations/preview` completely side-effect-free (does not touch cooldown or circuit-breaker maps).
- Rendered all Studio experience, rule, and execution rows strictly via `document.createElement` + `textContent`.

## 4. Files & Modules Changed

| Path | Purpose |
|---|---|
| `packages/contracts/src/{index,contracts.test}.ts` | P14 DTOs & `validateAutomationRuleCreate()` |
| `packages/automations-experiences/{package.json,tsconfig.json,src/{automations,experiences,index,automations-experiences.test}.ts}` | `SafeAutomationEngine`, `ExperienceManager`, `EXPERIENCE_CATALOG` & tests |
| `apps/local-runtime/{package.json,src/{db,db.test,server,server.test}.ts}` | P12 deterministic evidence ordering, P13 `eventIds` scoping, `automation_rules` / `automation_executions` CRUD, `/api/v1/experiences/*` & `/api/v1/automations/*`, `dispatchConfirmedEvent()`, `phase: 'P14'` |
| `engines/vision/{uvi_vision/health.py,tests/test_health.py}` | Phase bump to `P14` |
| `apps/web/src/{index.html,studio.js,app.test.ts}` | Live **Experiences** & **Automations** sidebar links and panels (`#experiencesPanel`, `#automationsPanel`, `#executionsList`) |
| `package.json`, `bun.lock` | Wired `packages/automations-experiences` into workspace and `typecheck` |
| `docs/phases/P14_REPORT.md`, `docs/implementation/IMPLEMENTATION_STATUS.md`, `docs/product/REQUIREMENTS_TRACEABILITY.md`, `README.md`, `CHANGELOG.md` | Phase report, traceability & status |

## 5. Commands Run & Test Results

```text
/opt/homebrew/bin/bun install && /opt/homebrew/bin/bun install --frozen-lockfile --dry-run && /opt/homebrew/bin/bun run verify && /opt/homebrew/bin/python3.12 -m unittest discover -s engines/vision/tests -p "test_*.py" -v — exit 0
  frozen-lockfile: PASS
  lint:            PASS (55 markdown files, 43 app/package source files checked)
  typecheck:       PASS (strict tsc --noEmit across 15 packages/apps)
  test:ts:         89 pass, 0 fail (across 19 files, 472ms)
  test:py (.venv): 23 pass, 0 fail (0.020s)
  test:py (stock): 22 ok, 1 skipped (numpy/cv2 absent), 0 fail (0.013s)
  test:figma:      13 pass, 0 fail (35,284 expect() calls, 411ms)
```

Total automated tests passing: **125 / 125** (`89` TS + `23` Python `.venv` + `13` Figma plugin).

## 6. Performance Measurements

| Metric | Value | Hardware / Conditions |
|---|---|---|
| Full `bun run verify` (lint + 15 strict `tsc` + 125 tests) | ~1.3s wall time | Apple M5, 16 GB RAM, Bun `1.4.5` |
| Python `.venv` test suite (23 tests) | `0.020s` | Python `3.12.14` `.venv` |
| Stock Python `3.12` stdlib suite | `0.013s` (`22 ok, 1 skipped`) | `/opt/homebrew/bin/python3.12` |

## 7. Failures & Fixes

- Caught nondeterministic `listEventEvidence()` ordering (`ORDER BY created_at_utc ASC, id ASC`) in `apps/local-runtime/src/db.ts` when 3 frames arrived in the same millisecond; fixed to `ORDER BY frame_id_end ASC, frame_id_start ASC, created_at_utc ASC, id ASC`. All `125/125` tests now pass deterministically.

## 8. Unresolved Risks & Blockers

- **Persistent daemons preserved untouched**: Per explicit user instruction, the running local runtime daemon (`127.0.0.1:4310`, started at `P11`) was **not** restarted. `apps/web` (`http://127.0.0.1:4174`) serves the updated **P14** UI live from disk immediately on browser refresh.
- **Open P00 prerequisites (unchanged)**: Ollama daemon (`127.0.0.1:11434`), approved pretrained model weights (`UNDER_EVALUATION`), physical webcam check, and manual Figma Desktop import remain pending.

## 9. Acceptance Checklist

- [x] P12 `listEventEvidence()` same-ms ordering bug fixed.
- [x] P13 `eventIds` deduplication and `sessionId` scoping added.
- [x] `@uvi/automations-experiences` enforces confirmed-event-only execution, cooldown, burst/recursion circuit breakers, safe local actions, dry-run preview, and opt-in experiences.
- [x] SQLite `automation_rules` & append-only `automation_executions` integrated with `/api/v1/automations/*`, `/api/v1/experiences/*`, and `POST /api/v1/stop-all`.
- [x] Studio **Experiences** and **Automations** panels render safely via `textContent`.
- [x] `bun install --frozen-lockfile --dry-run && bun run verify` exits `0` with `125/125` tests green.

## 10. Next-Phase Readiness & Exact Next Action

- P14 automated engineering scope is **PASS**.
- Next exact action: Proceed to **P15 — Analytics, Heatmaps & Export Reports (`ANA-001`, `ANA-002`)**.
