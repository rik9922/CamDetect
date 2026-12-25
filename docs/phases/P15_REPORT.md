# P15 Phase Report — P14 Hardening, Analytics Engine, Heatmaps & Export Reports

- **Phase**: P15 (including P14 preview hardening)
- **Status**: `PASS` *(validated analytics summary with honest coverageRatio/sampleSize, SQLite snapshots, normalized spatial heatmap grid, JSON/CSV metadata export, and live Studio Analytics panel verified)*
- **Date**: 2026-12-25
- **Previous phases**: Stage 1 (`figma-plugin` mock-verified), P00 (`BLOCKED` on live webcam/`mediapipe`/Ollama VLM; `.venv` decode + ORT CoreML measured), P01 (`PASS`), P02–P14 (`PASS` — all 13 GitHub Actions CI runs green)

## 1. Goals

1. **P14 hardening**: enforce top-level `FRM-004` raw-media rejection (`400`) inside `POST /api/v1/automations/preview` and ensure `wouldExecute: preview.wouldExecute && rCheck.ok`.
2. **P15 Analytics, Heatmaps & Reports (`ANA-001`, `ANA-002`)**:
   - Extend `@uvi/contracts` with `AnalyticsCategoryCount`, `AnalyticsZoneStat`, `AnalyticsTimeBucket`, `HeatmapGrid`, `AnalyticsSummaryReport`, and `validateHeatmapRequest()`.
   - Create `@uvi/analytics` (`isValidatedEvent()`, `computeAnalyticsSummary()`, `computeSpatialHeatmap()`, `formatAnalyticsReportCsv()`).
   - Add `UviDatabase` methods for `analytics_snapshots` (`saveAnalyticsSnapshot()`, `listAnalyticsSnapshots()` matching existing `0001_initial.sql`).
   - Add `/api/v1/analytics/summary`, `/api/v1/analytics/snapshots`, `/api/v1/analytics/heatmap`, and auth-protected `/api/v1/analytics/export` (JSON & formula-safe CSV, `rawVideoIncluded: false`).
   - Add live clickable **Analytics** panel (`#analyticsPanel`) inside `apps/web` Camera Studio.

## 2. Requirements Covered

| Requirement ID | Status | Evidence |
|---|---|---|
| `ANA-001` (Validated counts, durations, zone heatmaps, trends, visible `sampleSize` & `coverageRatio`) | `VERIFIED` | `@uvi/analytics` (`analytics.test.ts`), `db.test.ts`, `server.test.ts` (excludes transient `DETECTED`/`EXPIRED` from `sampleSize`) |
| `ANA-002` (Export metadata JSON/CSV without raw video) | `VERIFIED` | `GET /api/v1/analytics/export` (`rawVideoIncluded: false`, formula-safe RFC-4180 CSV) |
| `FRM-004` (P14 preview & heatmap raw-media guards) | `VERIFIED` | `server.test.ts` rejects `imageBase64` on `/api/v1/automations/preview` and `/api/v1/analytics/heatmap` (`400`) |

## 3. Decisions

- Excluded unconfirmed `DETECTED`, `OBSERVING`, and never-confirmed `EXPIRED` rows from `confirmedCount`/`sampleSize` while retaining them in `totalEventsInScope` so `coverageRatio` truthfully reflects validated coverage.
- Reported `avgDurationMs: null` whenever no validated events in a category have valid `endedAtUtc >= startedAtUtc`.
- Kept heatmap grids purely normalized (`[0, 1]` occupancy) with explicit non-calibrated note (never physical speed/distance).
- Escaped CSV export cells with formula-injection protection (`=`, `+`, `-`, `@`, `\t`, `\r`).

## 4. Files & Modules Changed

| Path | Purpose |
|---|---|
| `packages/contracts/src/{index,contracts.test}.ts` | P15 analytics DTOs & `validateHeatmapRequest()` |
| `packages/analytics/{package.json,tsconfig.json,src/{index,analytics.test}.ts}` | `computeAnalyticsSummary()`, `computeSpatialHeatmap()`, `formatAnalyticsReportCsv()` & tests |
| `apps/local-runtime/{package.json,src/{db,db.test,server,server.test}.ts}` | P14 preview hardening, `analytics_snapshots` CRUD, `/api/v1/analytics/*`, `phase: 'P15'` |
| `engines/vision/{uvi_vision/health.py,tests/test_health.py}` | Phase bump to `P15` |
| `apps/web/src/{index.html,studio.js,app.test.ts}` | Live clickable **Analytics** sidebar link & `#analyticsPanel` rendered safely via `textContent` |
| `package.json`, `bun.lock` | Wired `packages/analytics` into workspace and `typecheck` |
| `docs/phases/P15_REPORT.md`, `docs/implementation/IMPLEMENTATION_STATUS.md`, `docs/product/REQUIREMENTS_TRACEABILITY.md`, `README.md`, `CHANGELOG.md` | Phase report, traceability & status |

## 5. Commands Run & Test Results

```text
/opt/homebrew/bin/bun install && /opt/homebrew/bin/bun install --frozen-lockfile --dry-run && /opt/homebrew/bin/bun run verify && /opt/homebrew/bin/python3.12 -m unittest discover -s engines/vision/tests -p "test_*.py" -v — exit 0
  frozen-lockfile: PASS
  lint:            PASS (56 markdown files, 44 app/package source files checked)
  typecheck:       PASS (strict tsc --noEmit across 16 packages/apps)
  test:ts:         95 pass, 0 fail (across 20 files, 485ms)
  test:py (.venv): 23 pass, 0 fail (0.020s)
  test:py (stock): 22 ok, 1 skipped (numpy/cv2 absent), 0 fail (0.013s)
  test:figma:      13 pass, 0 fail (35,284 expect() calls, 418ms)
```

Total automated tests passing: **131 / 131** (`95` TS + `23` Python `.venv` + `13` Figma plugin).

## 6. Performance Measurements

| Metric | Value | Hardware / Conditions |
|---|---|---|
| Full `bun run verify` (lint + 16 strict `tsc` + 131 tests) | ~1.3s wall time | Apple M5, 16 GB RAM, Bun `1.4.5` |
| Python `.venv` test suite (23 tests) | `0.020s` | Python `3.12.14` `.venv` |
| Stock Python `3.12` stdlib suite | `0.013s` (`22 ok, 1 skipped`) | `/opt/homebrew/bin/python3.12` |

## 7. Failures & Fixes

- Zero failures during P15 build and verification.

## 8. Unresolved Risks & Blockers

- **Persistent daemons preserved untouched**: Per explicit user instruction, the running local runtime daemon (`127.0.0.1:4310`, started at `P11`) was **not** restarted. `apps/web` (`http://127.0.0.1:4174`) serves the updated **P15** UI live from disk immediately on browser refresh.
- **Open P00 prerequisites (unchanged)**: Ollama daemon (`127.0.0.1:11434`), candidate model manifests (`UNDER_EVALUATION`), physical webcam check, and manual Figma Desktop import remain pending.

## 9. Acceptance Checklist

- [x] P14 preview enforces top-level `FRM-004` raw-media check and `wouldExecute && rCheck.ok`.
- [x] `@uvi/analytics` computes validated counts, honest `coverageRatio`/`sampleSize`, `null` durations when unavailable, normalized heatmaps, and formula-safe CSV.
- [x] SQLite `analytics_snapshots` persisted without altering `0001_initial.sql`.
- [x] `/api/v1/analytics/{summary,snapshots,heatmap,export}` implemented and verified.
- [x] Studio **Analytics & Reports** panel renders safely via `textContent`.
- [x] `bun install --frozen-lockfile --dry-run && bun run verify` exits `0` with `131/131` tests green.

## 10. Next-Phase Readiness & Exact Next Action

- P15 automated engineering scope is **PASS**.
- Next exact action: Proceed to **P16 — Phase-Gated Multi-Camera & RTSP Adapter (`CAM-005`, `CAM-006`)**.
