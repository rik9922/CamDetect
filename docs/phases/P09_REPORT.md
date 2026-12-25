# P09 Phase Report — Body Pose & Observable Posture Engine

- **Phase**: P09 (including P07/P08 reverification hardening)
- **Status**: `PASS` *(observable posture geometry, occlusion uncertainty, non-medical disclaimers, pure-stdlib Python parity, runtime API/module, and Studio pose skeleton overlay verified; live camera keypoints await approved MediaPipe Pose `.task` weights)*
- **Date**: 2026-12-25
- **Previous phases**: Stage 1 (`figma-plugin` mock-verified), P00 (`BLOCKED` on live webcam/`mediapipe`/Ollama VLM; `.venv` decode + ORT CoreML measured), P01 (`PASS`), P02–P06 (`PASS` — all 5 GitHub Actions CI runs green), P07 (`PASS`), P08 (`PASS`)

## 1. Goals

1. Apply P07/P08 reverification hardening:
   - Enforce `firstFrameId > 0 && lastFrameId >= firstFrameId` on `POST /api/v1/sessions/:id/tracks`.
   - Enforce top-level raw-media (`FRM-004`) check on `POST /api/v1/gestures/evaluate` (not only inside `body.hand`).
2. Add candidate manifest `models/manifests/mediapipe-pose-landmarker-candidate.manifest.json` (`UNDER_EVALUATION`, zeroed SHA-256).
3. Add `ObservablePostureState`, `PosePostureConfig`, `PosePostureObservation`, and `validatePoseKeypoints()` to `@uvi/contracts`.
4. Build `@uvi/pose-posture` and pure-stdlib Python parity (`engines/vision/uvi_vision/pose.py`) with explicit `occludedJoints` visibility uncertainty and mandatory `nonMedicalDisclaimer`.
5. Seed `pose-posture` in SQLite, add `POST /api/v1/pose/evaluate`, add worker `pose_analyze`/`pose_reset`, and add safe SVG `renderPose()` with dashed occluded edges & hollow circles to `apps/web`.

## 2. Requirements Covered

| Requirement ID | Status | Evidence |
|---|---|---|
| `DET-003` (Body pose keypoints & occluded-joint uncertainty) | `VERIFIED` *(engine & contract; live `.task` weights pending approval)* | `validatePoseKeypoints()`, `occludedJoints`, dashed/hollow SVG rendering in `renderPose()` |
| `POS-001` (Observable posture states & non-medical disclaimer) | `VERIFIED` | `@uvi/pose-posture` (`pose-posture.test.ts`), `pose.py` (`test_pose.py`), `NON_MEDICAL_POSTURE_DISCLAIMER` on every output, `POST /api/v1/pose/evaluate` |
| `FRM-004` / `TRK-001` (P07/P08 hardening) | `VERIFIED` | `server.test.ts` rejects inverted track frame IDs (`400`) & top-level raw media on `/api/v1/gestures/evaluate` & `/api/v1/pose/evaluate` (`400`) |

## 3. Decisions

- Never output medical diagnoses, clinical assessments, or fall-safety guarantees; `lying-or-floor-level` explicitly states horizontal alignment alone cannot confirm a fall, injury, or medical emergency.
- Kept `engines/vision/uvi_vision/pose.py` pure stdlib (`math`) so all 18 Python tests run on stock Python `3.12` CI (only the optional `cv2`/`numpy` letterbox test skips without `.venv`).
- Rendered low-visibility (`< 0.5`) joints as hollow circles and connecting edges as dashed translucent strokes inside `apps/web/src/studio.js` `renderPose()`.

## 4. Files & Modules Changed

| Path | Purpose |
|---|---|
| `models/manifests/mediapipe-pose-landmarker-candidate.manifest.json` | Candidate pose model manifest (`UNDER_EVALUATION`, zeroed SHA-256) |
| `packages/contracts/src/{index,contracts.test}.ts` | `ObservablePostureState`, `PosePostureConfig`, `PosePostureObservation`, `validatePoseKeypoints()` & tests |
| `packages/pose-posture/{package.json,tsconfig.json,src/{posture,smoother,index,pose-posture.test}.ts}` | Observable posture engine, `PostureTemporalSmoother`, `CORE_POSE_JOINTS`, `POSE_SKELETON_EDGES` & tests |
| `engines/vision/uvi_vision/{pose,health,worker}.py` | Pure-stdlib Python pose parity, `phase: "P09"`, worker `pose_analyze` & `pose_reset` |
| `engines/vision/tests/{test_pose,test_health,test_worker}.py` | Posture, occlusion, disclaimer, smoother, and IPC tests |
| `apps/local-runtime/{package.json,src/{db,db.test,worker-supervisor,worker-supervisor.test,server,server.test}.ts}` | P07/P08 hardening, seeded `pose-posture`, `pose_analyze`/`pose_reset` IPC, `POST /api/v1/pose/evaluate`, `phase: 'P09'` |
| `apps/web/src/{index.html,styles.css,studio.js,app.test.ts}` | `#togglePoseOverlay`, Pose swatch (`#C58A35`), safe SVG `renderPose()` with occluded-joint styling |
| `package.json` & `bun.lock` | Wired `packages/pose-posture` into workspace and `typecheck` |
| `docs/phases/P09_REPORT.md`, `docs/implementation/IMPLEMENTATION_STATUS.md`, `docs/product/REQUIREMENTS_TRACEABILITY.md`, `docs/licensing/MODEL_ASSET_REGISTER.md`, `README.md`, `CHANGELOG.md` | Phase report, model register, traceability & status |

## 5. Commands Run & Test Results

```text
/opt/homebrew/bin/bun install && /opt/homebrew/bin/bun install --frozen-lockfile --dry-run && /opt/homebrew/bin/bun run verify && /opt/homebrew/bin/python3.12 -m unittest discover -s engines/vision/tests -p "test_*.py" -v — exit 0
  frozen-lockfile: PASS
  lint:            PASS (50 markdown files, 31 app/package source files checked)
  typecheck:       PASS (strict tsc --noEmit across 10 packages/apps)
  test:ts:         59 pass, 0 fail (10,500 expect() calls across 14 files, 447ms)
  test:py (.venv): 18 pass, 0 fail (0.019s)
  test:py (stock): 17 ok, 1 skipped (numpy/cv2 absent), 0 fail (0.013s)
  test:figma:      13 pass, 0 fail (35,284 expect() calls, 422ms)
```

Total automated tests passing: **90 / 90** (`59` TS + `18` Python `.venv` + `13` Figma plugin).

## 6. Performance Measurements

| Metric | Value | Hardware / Conditions |
|---|---|---|
| Full `bun run verify` (lint + 10 strict `tsc` + 90 tests) | ~1.2s wall time | Apple M5, 16 GB RAM, Bun `1.4.5` |
| Python `.venv` test suite (18 tests) | `0.019s` | Python `3.12.14` `.venv` |
| Stock Python `3.12` stdlib suite | `0.013s` (`17 ok, 1 skipped`) | `/opt/homebrew/bin/python3.12` |

## 7. Failures & Fixes

- P07/P08 reverification hardening caught and fixed two boundary checks: inverted/non-positive track frame IDs (`POST /api/v1/sessions/:id/tracks`) and top-level raw-media keys outside `body.hand` (`POST /api/v1/gestures/evaluate`).
- Zero failures during P09 build and verification.

## 8. Unresolved Risks & Blockers

- **Pretrained weight approval blocker (unchanged)**: Live pose keypoint extraction awaits `mediapipe` installation + approved `.task` weights (`mediapipe-pose-landmarker-candidate` remains `UNDER_EVALUATION`).
- **Open P00 prerequisites (unchanged)**: Physical webcam browser check, Ollama daemon + licensed VLM (POC C), and live Figma Desktop visual import remain pending.
- **Host Node caveat**: `/opt/homebrew/bin/node` remains broken (`libllhttp.9.4.dylib`); continue using `/opt/homebrew/bin/bun` (`bun --bun x tsc`).

## 9. Acceptance Checklist

- [x] P07/P08 hardening (`400` on inverted track frame IDs & top-level raw media on `/api/v1/gestures/evaluate`).
- [x] `@uvi/pose-posture` & pure-stdlib Python `pose.py` classify `standing-like`, `sitting-like`, `leaning-or-bent`, `lying-or-floor-level`, and `unknown` with `occludedJoints` and `nonMedicalDisclaimer`.
- [x] `pose-posture` seeded in SQLite and `POST /api/v1/pose/evaluate` enforces `FRM-004` and keypoint bounds.
- [x] Studio renders safe SVG pose skeleton (`renderPose()`) with dashed/hollow occluded joints.
- [x] `bun install --frozen-lockfile --dry-run && bun run verify` exits `0` with `90/90` tests green.

## 10. Next-Phase Readiness & Exact Next Action

- P09 automated engineering scope is **PASS**.
- Next exact action: Proceed to **P10 — Motion, Activity & Zone Intelligence (`MOT-001`)** (configured polygon zones persisted in SQLite, point-in-polygon zone entry/exit/dwell detection, uncalibrated normalized motion/direction vectors with explicit no-physical-speed disclaimer, TS + Python parity, and Studio dashed zone overlay).
