Current phase: P17 (Final Phase — Release Candidate)
Phase status: PASS (automated engineering scope P00–P17 complete; manual/hardware/model prerequisites tracked honestly)
Previous phases: Stage 1 figma-plugin reverification (PASS — mock-verified), P00 (BLOCKED on live webcam/mediapipe/Ollama VLM; .venv decode + ORT CoreML measured), P01 (PASS), P02–P16 (PASS — CI green)
Implemented:
- P16 hardening: `MultiCameraCoordinator.stopSource()` & `syncSessionState()`, `FRM-004` check on `POST /api/v1/cameras`, ghost-slot cleanup on `DELETE /api/v1/cameras/:id`.
- `@uvi/contracts`: `PRIVACY_DELETE_SCOPES`, `PrivacyDeleteScope`, `PrivacyPolicyUpdateRequest`, `SelectiveDeleteRequest`, `validatePrivacyPolicyUpdate()`, `validateSelectiveDeleteRequest()`.
- Local runtime (`apps/local-runtime`): `applyRetentionPolicy()`, `deleteSelectedData()`, `PUT /api/v1/privacy` (`403` on `rawMediaStorageEnabled: true`), `POST /api/v1/privacy/retention/apply`, `POST /api/v1/privacy/delete` (`confirm: "DELETE_SELECTED"`), optional confirm guard on `POST /api/v1/privacy/wipe`, `phase: 'P17'`.
- Automated endurance soak (`apps/local-runtime/src/endurance.test.ts`): 20,000 frames across `FramePipeline`, `AnonymousSessionTracker`, `EventLifecycleEngine`, `SafeAutomationEngine`, and `computeAnalyticsSummary` (`58.78 ms`, bounded queue/trajectories/heap, `0` transient confirms).
- Python vision health parity: `engines/vision/uvi_vision/health.py` updated to `phase: "P17"`.
- Camera Studio UI (`apps/web`): live clickable **Privacy Centre** sidebar link & `#privacyPanel` with retention/delete/wipe actions requiring explicit confirmation + in-memory token.
Evidence:
- /opt/homebrew/bin/bun install && /opt/homebrew/bin/bun install --frozen-lockfile --dry-run && /opt/homebrew/bin/bun run verify && /opt/homebrew/bin/python3.12 -m unittest discover -s engines/vision/tests -p "test_*.py" -v — exit 0
  - frozen-lockfile: PASS
  - lint: PASS (58 markdown files, 46 app/package source files)
  - typecheck: PASS (strict tsc --noEmit across 16 packages/apps)
  - test:ts: 104 pass, 0 fail (across 22 files, 641ms)
  - test:py (.venv): 23 pass, 0 fail (0.032s)
  - test:py (stock Python 3.12): 22 ok, 1 skipped, 0 fail (0.012s)
  - test:figma: 13 pass, 0 fail (35,284 expect() calls, 438ms)
Files changed:
- packages/camera-interfaces/src/{multi-camera,rtsp-multi-camera.test}.ts
- packages/contracts/src/{index,contracts.test}.ts
- apps/local-runtime/{package.json,src/{db,db.test,server,server.test,endurance.test}.ts}
- engines/vision/{uvi_vision/health.py,tests/test_health.py}
- apps/web/src/{index.html,studio.js,app.test.ts}
- bun.lock, docs/phases/P17_REPORT.md, docs/implementation/IMPLEMENTATION_STATUS.md, docs/product/REQUIREMENTS_TRACEABILITY.md, README.md, CHANGELOG.md
Performance measurements:
- 20,000-frame multi-module soak: `58.78 ms`, queue `<= 4`, trajectories `<= 60`, `0` transient confirms, heap delta `< 64 MB`.
- Full `bun run verify` (lint + 16 strict `tsc` + 140 tests) green in ~1.5s wall time.
Known issues / external prerequisites before production release:
- High — No pretrained model checkpoint is approved yet (`UNDER_EVALUATION`).
- High — Ollama daemon stopped & no VLM pulled (`127.0.0.1:11434`).
- High — Live FFmpeg RTSP decoder worker intentionally unattached pending codec/licence review.
- Medium — Physical webcam browser check & 30-min live browser endurance soak remain manual.
- Medium — Homebrew `/opt/homebrew/bin/node` broken (`libllhttp.9.4.dylib`); scripts/CI use `bun --bun x tsc`.
- Low — Live Figma Desktop visual import & `figma-plugin` `tsc --noEmit` not yet executed.
Licence/privacy/security blockers:
- No pretrained model checkpoint is approved yet; runtime refuses unapproved or hash-mismatched weights.
Next phase prerequisites:
- All automated phases P00–P17 complete (`140/140` tests green).
Next exact action:
- Complete manual/hardware/model-licence sign-offs listed in `docs/phases/P17_REPORT.md` Section 8.
