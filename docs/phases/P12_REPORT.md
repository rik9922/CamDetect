# P12 Phase Report — Event Lifecycle Engine, Immutable Evidence Store & Timeline

- **Phase**: P12
- **Status**: `PASS` *(multi-frame event lifecycle engine, append-only SQLite evidence store, filterable timeline/detail/export API, and live Studio Events & Timeline panel verified)*
- **Date**: 2026-12-25
- **Previous phases**: Stage 1 (`figma-plugin` mock-verified), P00 (`BLOCKED` on live webcam/`mediapipe`/Ollama VLM; `.venv` decode + ORT CoreML measured), P01 (`PASS`), P02–P11 (`PASS` — all GitHub Actions CI runs green)

## 1. Goals

1. Extend `@uvi/contracts` with `EventRuleConfig`, `EventCandidateInput`, `EventTimelineFilter`, and `validateEvidenceReference()` (enforcing `FRM-004` zero raw media).
2. Create `@uvi/event-engine` (`EventLifecycleEngine`) enforcing strict multi-frame `EVT-001` transitions (`DETECTED → OBSERVING → CONFIRMED → RESOLVED | EXPIRED | DISMISSED`), cooldown deduplication, gap/stale expiry, deep-clone evidence immutability, and prohibited-claim rejection.
3. Persist `visual_observations`, `events`, append-only `event_evidence`, and `event_relationships` in `UviDatabase`, and expose authenticated/validated REST + WS endpoints in `@uvi/local-runtime` (`GET /api/v1/events`, `GET /api/v1/events/:id`, `POST /api/v1/events/ingest`, `PATCH /api/v1/events/:id/state`, `GET /api/v1/events/export` JSON/CSV).
4. Add a light-first **Events & Timeline** panel with state/category/search filters and inline immutable evidence provenance inside `apps/web` Camera Studio (live-reloaded without stopping either running daemon).

## 2. Requirements Covered

| Requirement ID | Status | Evidence |
|---|---|---|
| `EVT-001` (Multi-frame confirmation lifecycle; transient detections never confirmed) | `VERIFIED` | `@uvi/event-engine` (`event-engine.test.ts`), `UviDatabase.updateEventLifecycle()` (`db.test.ts`), `POST /api/v1/events/ingest` & `PATCH /api/v1/events/:id/state` (`409` on invalid transition) |
| `EVT-002` (Immutable append-only evidence references) | `VERIFIED` | `validateEvidenceReference()` (`contracts.test.ts`), append-only `addEventEvidence()` (no update/overwrite API), deep-clone immutability test |
| `EVT-003` (Filterable timeline, detail provenance & safe metadata export) | `VERIFIED` | `GET /api/v1/events`, `GET /api/v1/events/:id`, `GET /api/v1/events/export` (JSON & formula-safe CSV), Studio `#eventsPanel` |
| `FRM-004` (Zero raw frames/images in JSON/WS/exports) | `VERIFIED` | `validateEvidenceReference()` + `validateWsEnvelope()` checks on ingest & `rawVideoIncluded: false` on export |

## 3. Decisions

- Enforced `minConfirmFrames >= 3` inside `EventLifecycleEngine` so every confirmed event must visibly pass `DETECTED` (hit 1) → `OBSERVING` (hit 2) → `CONFIRMED` (hit ≥ `minConfirmFrames`).
- Kept `event_evidence` strictly append-only in `UviDatabase` (zero update or delete-single-row helper).
- Escaped CSV export cells in RFC-4180 format and prefixed spreadsheet formula characters (`=`, `+`, `-`, `@`, `\t`, `\r`) with `'` to prevent formula injection.
- Placed `/api/v1/events/export` and `/api/v1/events/ingest` strictly ahead of `/api/v1/events/:id` in `server.ts` so route matching never shadows them.
- Rendered all Studio event rows and detail provenance using `document.createElement` + `textContent` (no `innerHTML` interpolation of runtime data).

## 4. Files & Modules Changed

| Path | Purpose |
|---|---|
| `packages/contracts/src/{index,contracts.test}.ts` | `EventRuleConfig`, `EventCandidateInput`, `EventTimelineFilter`, `validateEvidenceReference()` & tests |
| `packages/event-engine/{package.json,tsconfig.json,src/{index,event-engine.test}.ts}` | `EventLifecycleEngine`, `containsProhibitedClaim()`, cooldown/gap expiry, immutability & tests |
| `apps/local-runtime/{package.json,src/{db,db.test,server,server.test}.ts}` | `visual_observations`, `events`, append-only `event_evidence`, `event_relationships`, timeline/ingest/state/export routes, WS `event.updated`, `phase: 'P12'` |
| `engines/vision/{uvi_vision/health.py,tests/test_health.py}` | Phase bump to `P12` |
| `apps/web/src/{index.html,styles.css,studio.js,app.test.ts}` | Live clickable **Events & Timeline** sidebar link, `#eventsPanel`, filters, `#eventDetailPanel`, safe DOM rendering & tests |
| `package.json`, `bun.lock` | Wired `packages/event-engine` into workspace and `typecheck` |
| `docs/phases/P12_REPORT.md`, `docs/implementation/IMPLEMENTATION_STATUS.md`, `docs/product/REQUIREMENTS_TRACEABILITY.md`, `README.md`, `CHANGELOG.md` | Phase report, traceability & status |

## 5. Commands Run & Test Results

```text
/opt/homebrew/bin/bun install && /opt/homebrew/bin/bun install --frozen-lockfile --dry-run && /opt/homebrew/bin/bun run verify && /opt/homebrew/bin/python3.12 -m unittest discover -s engines/vision/tests -p "test_*.py" -v — exit 0
  frozen-lockfile: PASS
  lint:            PASS (53 markdown files, 37 app/package source files checked)
  typecheck:       PASS (strict tsc --noEmit across 13 packages/apps)
  test:ts:         75 pass, 0 fail (across 17 files, 552ms)
  test:py (.venv): 23 pass, 0 fail (0.031s)
  test:py (stock): 22 ok, 1 skipped (numpy/cv2 absent), 0 fail (0.012s)
  test:figma:      13 pass, 0 fail (35,284 expect() calls, 420ms)
```

Total automated tests passing: **111 / 111** (`75` TS + `23` Python `.venv` + `13` Figma plugin).

## 6. Performance Measurements

| Metric | Value | Hardware / Conditions |
|---|---|---|
| Full `bun run verify` (lint + 13 strict `tsc` + 111 tests) | ~1.3s wall time | Apple M5, 16 GB RAM, Bun `1.4.5` |
| Python `.venv` test suite (23 tests) | `0.031s` | Python `3.12.14` `.venv` |
| Stock Python `3.12` stdlib suite | `0.012s` (`22 ok, 1 skipped`) | `/opt/homebrew/bin/python3.12` |

## 7. Failures & Fixes

- Zero failures during P12 implementation and verification.

## 8. Unresolved Risks & Blockers

- **Running daemon note**: Per explicit user instruction, the already-running local runtime daemon (`127.0.0.1:4310`, started at `P11`) was **not** stopped or restarted. The web Studio UI (`http://127.0.0.1:4174`) serves `apps/web/src/*` dynamically from disk, so the new P12 **Events & Timeline** panel is immediately live on browser refresh; restarting the runtime daemon later (when the user chooses) activates the new P12 `/api/v1/events/*` routes on port `4310`.
- **Pretrained weight approval blocker (unchanged)**: Candidate manifests remain `UNDER_EVALUATION`.
- **Open P00 prerequisites (unchanged)**: Physical webcam browser check, Ollama daemon + licensed VLM (`127.0.0.1:11434`, needed for live P13 AI Companion), and manual Figma Desktop import remain pending.

## 9. Acceptance Checklist

- [x] `validateEvidenceReference()` enforces frame bounds, provenance fields, and `FRM-004`.
- [x] `@uvi/event-engine` enforces `minConfirmFrames >= 3`, `DETECTED → OBSERVING → CONFIRMED`, cooldown deduplication, gap/stale expiry, deep-clone immutability, and prohibited-claim rejection.
- [x] SQLite `visual_observations`, `events`, append-only `event_evidence`, and `event_relationships` implemented without altering `0001_initial.sql`.
- [x] `GET /api/v1/events`, `GET /api/v1/events/:id`, `POST /api/v1/events/ingest`, `PATCH /api/v1/events/:id/state` (`409` on invalid transition), and `GET /api/v1/events/export` (JSON/CSV) implemented and tested.
- [x] Studio **Events & Timeline** panel renders honest empty state and immutable provenance safely via `textContent`.
- [x] `bun install --frozen-lockfile --dry-run && bun run verify` exits `0` with `111/111` tests green.

## 10. Next-Phase Readiness & Exact Next Action

- P12 automated engineering scope is **PASS**.
- Next exact action: Proceed to **P13 — Local AI Companion (Grounded Q&A & Evidence Citations, `AI-001`..`AI-003`)**.
