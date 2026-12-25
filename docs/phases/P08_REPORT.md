# P08 Phase Report — Hands, Finger Counting & Gesture Intelligence

- **Phase**: P08 (including P07 Studio SVG layer bugfix)
- **Status**: `PASS` *(scale-invariant 21-point hand geometry, finger counting, temporal debounce/cooldown, pure-stdlib Python parity, runtime API/module, and Studio SVG skeleton overlay verified; live camera landmark extraction awaits approved MediaPipe `.task` weights)*
- **Date**: 2026-12-25
- **Previous phases**: Stage 1 (`figma-plugin` mock-verified), P00 (`BLOCKED` on live webcam/`mediapipe`/Ollama VLM; `.venv` decode + ORT CoreML measured), P01 (`PASS`), P02 (`PASS` — CI `51773810864`), P03 (`PASS` — CI `51774163223`), P04 (`PASS` — CI `51774722436`), P05 (`PASS` — CI `51775338705`), P06 (`PASS`), P07 (`PASS`)

## 1. Goals

1. Fix P07 Studio SVG bug where `renderDetections()` cleared all children of `#detectionOverlay`, wiping `[data-layer="track"]` elements when detection filters updated.
2. Add `GestureLabel`, `GestureConfig`, `ExtendedFingers`, `HandGestureObservation`, and `validateHandLandmarks()` to `@uvi/contracts`.
3. Create `@uvi/hands-gestures` with pure scale-invariant 21-point geometry (`analyzeHandGeometry()`) and `GestureTemporalSmoother` (debounce + cooldown + live config clamping).
4. Add pure-stdlib Python parity (`engines/vision/uvi_vision/hands.py`) and worker IPC commands (`hand_analyze`, `hand_reset`).
5. Seed `hands-gestures` module in SQLite, add auth-protected `POST /api/v1/gestures/evaluate`, and add safe SVG 21-point hand skeleton rendering (`renderHands()`) + `#toggleHandOverlay` in `apps/web`.

## 2. Requirements Covered

| Requirement ID | Status | Evidence |
|---|---|---|
| `DET-002` (21-point hand landmark contract & validation) | `VERIFIED` *(engine & contract; live `.task` weights pending approval)* | `validateHandLandmarks()`, `HAND_CONNECTIONS`, `renderHands()`, `POST /api/v1/gestures/evaluate` (`400` on wrong length/range/raw media) |
| `GST-001` (Finger counting & temporal debounce/cooldown) | `VERIFIED` | `@uvi/hands-gestures` (`hands-gestures.test.ts`), `hands.py` (`test_hands.py`), 9 labels (`open_palm`, `closed_fist`, `thumbs_up`, `pointing_up`, `victory_peace`, `three_fingers`, `four_fingers`, `ok_pinch`, `unknown`) |
| `GST-002` (User-configurable thresholds with safe clamping) | `VERIFIED` | `clampGestureConfig()` / `GestureTemporalSmoother.updateConfig()`, `PATCH /api/v1/modules/hands-gestures`, optional `config` on `/api/v1/gestures/evaluate` |
| `UX-001` / `UX-002` (Layer-isolated SVG overlays & observable phrasing) | `VERIFIED` *(automated)* | `[data-layer="detection"]` / `track` / `hand` isolation in `studio.js`, strictly observable summaries (no emotion/intent/identity) |

## 3. Decisions

- Kept `engines/vision/uvi_vision/hands.py` pure stdlib (`math`) so all 15 Python tests run cleanly on stock Python `3.12` CI (only the optional `cv2`/`numpy` letterbox roundtrip skips without `.venv`).
- Used strictly scale-invariant ratios relative to palm length `dist(wrist, middle_mcp)` so 0.5× and 1.0× hands classify identically.
- Separated SVG overlays by `data-layer` attribute (`detection`, `track`, `hand`) so toggling any single overlay never wipes the other two; `clearDetectionOverlay()` clears all layers on Stop / Stop All / `visibilitychange`.

## 4. Files & Modules Changed

| Path | Purpose |
|---|---|
| `packages/contracts/src/{index,contracts.test}.ts` | `GestureLabel`, `GestureConfig`, `ExtendedFingers`, `HandGestureObservation`, `validateHandLandmarks()` & tests |
| `packages/hands-gestures/{package.json,tsconfig.json,src/{geometry,smoother,index,hands-gestures.test}.ts}` | Scale-invariant 21-point hand analyzer, `GestureTemporalSmoother`, canonical `HAND_CONNECTIONS` & tests |
| `engines/vision/uvi_vision/{hands,health,worker}.py` | Pure-stdlib Python hands parity, `phase: "P08"`, worker `hand_analyze` & `hand_reset` |
| `engines/vision/tests/{test_hands,test_health,test_worker}.py` | Parity tests for all 9 gestures, debounce/cooldown, invalid landmark rejection & IPC |
| `apps/local-runtime/{package.json,src/{db,db.test,worker-supervisor,worker-supervisor.test,server,server.test}.ts}` | Seeded `hands-gestures` module, `hand_analyze`/`hand_reset` IPC, `POST /api/v1/gestures/evaluate`, `phase: 'P08'` |
| `apps/web/src/{index.html,styles.css,studio.js,app.test.ts}` | P07 `[data-layer="detection"]` fix, `#toggleHandOverlay`, Hand swatch, safe SVG `renderHands()` |
| `package.json` & `bun.lock` | Wired `packages/hands-gestures` into workspace and `typecheck` |
| `docs/phases/P08_REPORT.md`, `docs/implementation/IMPLEMENTATION_STATUS.md`, `docs/product/REQUIREMENTS_TRACEABILITY.md`, `README.md`, `CHANGELOG.md` | Phase report, traceability & status |

## 5. Commands Run & Test Results

```text
/opt/homebrew/bin/bun run verify && /opt/homebrew/bin/python3.12 -m unittest discover -s engines/vision/tests -p "test_*.py" -v — exit 0
  frozen-lockfile: PASS
  lint:            PASS (49 markdown files, 28 app/package source files checked)
  typecheck:       PASS (strict tsc --noEmit across 9 packages/apps)
  test:ts:         54 pass, 0 fail (10,458 expect() calls across 13 files)
  test:py (.venv): 15 pass, 0 fail (0.019s)
  test:py (stock): 14 ok, 1 skipped (numpy/cv2 absent), 0 fail (0.013s)
  test:figma:      13 pass, 0 fail (35,284 expect() calls, 422ms)
```

Total automated tests passing: **82 / 82** (`54` TS + `15` Python `.venv` + `13` Figma plugin).

## 6. Performance Measurements

| Metric | Value | Hardware / Conditions |
|---|---|---|
| Full `bun run verify` (lint + 9 strict `tsc` + 82 tests) | ~1.2s wall time | Apple M5, 16 GB RAM, Bun `1.4.5` |
| Python `.venv` vision test suite (15 tests) | `0.019s` | Python `3.12.14` `.venv` |
| Stock Python `3.12` stdlib suite | `0.013s` (`14 ok, 1 skipped`) | `/opt/homebrew/bin/python3.12` |

## 7. Failures & Fixes

- **P07 reverification catch**: `renderDetections()` in `apps/web/src/studio.js` removed all children of `#detectionOverlay` instead of only `[data-layer="detection"]` → fixed with scoped `data-layer` selectors.
- **Synthetic test assertion**: `test_hands.py` initially expected `fingerCount == 3` for the synthetic `ok_pinch` pose where `index` tip remained extended alongside `middle`/`ring`/`pinky` (`fingerCount == 4`, `gesture == "ok_pinch"`) → updated assertion to `4` and re-verified clean exit `0`.

## 8. Unresolved Risks & Blockers

- **Pretrained weight approval blocker (unchanged)**: Live camera hand landmark extraction awaits `mediapipe` installation + approved `.task` weights (`mediapipe-hand-landmarker-candidate` remains `UNDER_EVALUATION`).
- **Open P00 prerequisites (unchanged)**: Physical webcam browser check, Ollama daemon + licensed VLM (POC C), and live Figma Desktop visual import remain pending.
- **Host Node caveat**: `/opt/homebrew/bin/node` remains broken (`libllhttp.9.4.dylib`); continue using `/opt/homebrew/bin/bun` (`bun --bun x tsc`).

## 9. Acceptance Checklist

- [x] P07 `[data-layer="detection"]` SVG wipe bug fixed.
- [x] `@uvi/hands-gestures` & pure-stdlib Python `hands.py` classify all 9 gestures, finger counts `0..5`, and pass debounce/cooldown tests.
- [x] `hands-gestures` module seeded in SQLite and `POST /api/v1/gestures/evaluate` rejects invalid landmark counts & raw media (`400`).
- [x] Studio renders safe SVG 21-point hand skeleton (`renderHands()`) with independent layer toggles.
- [x] `bun install --frozen-lockfile --dry-run && bun run verify` exits `0` with `82/82` tests green.

## 10. Next-Phase Readiness & Exact Next Action

- P08 automated engineering scope is **PASS**.
- Next exact action: Proceed to **P09 — Body Pose & Observable Posture Engine (`DET-003` / `POS-001`)** (keypoint validation, joint visibility uncertainty, strictly observable posture states like `sitting-like` / `standing-like` with non-medical disclaimers, TS + pure-stdlib Python parity, and Studio pose skeleton overlay).
