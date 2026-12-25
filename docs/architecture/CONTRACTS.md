# Versioned Contracts Specification — UVI (`@uvi/contracts`)

- **Contract Version**: `1.0.0` (SemVer)
- **Implementation**: [packages/contracts/src/index.ts](../../packages/contracts/src/index.ts)
- **Tests**: [packages/contracts/src/contracts.test.ts](../../packages/contracts/src/contracts.test.ts)

## 1. Compatibility Policy

- Every REST, WebSocket, and worker IPC message carries `contractVersion` (`MAJOR.MINOR.PATCH`).
- **PATCH**: Docs/comment clarifications, stricter internal validation bugs.
- **MINOR**: Backward-compatible optional fields or new enum values tolerated by consumers.
- **MAJOR**: Breaking renames, removed fields, or stricter required semantics — requires version negotiation.

## 2. Hard Contract Invariants

1. **No raw video in JSON/WS (`FRM-004`)**: `validateWsEnvelope()` recursively rejects any payload containing image/frame payload keys (`frameBytes`, `imageBase64`, `rawFrame`, `videoBlob`, `dataUrl`) or `data:image/` strings.
2. **No biometric / identity / emotion fields (`TRK-001`, `PRIVACY`)**: `validateTemporaryTrack()` forbids keys like `faceEmbedding`, `identityName`, `personEmail`, `emotion`, `age`, `gender`.
3. **Strict Event Lifecycle (`EVT-001`)**: Transitions validated via `isValidEventTransition()`: `DETECTED → OBSERVING → CONFIRMED → EXPIRED | RESOLVED | DISMISSED` (and `DETECTED → EXPIRED` / `OBSERVING → EXPIRED` for transient timeouts). Transient detections can never jump directly to `CONFIRMED` without `OBSERVING`.
4. **Grounded AI Commentary (`AI-002`, `AI-003`)**: Requires `isAiInterpretation: true`, non-empty `uncertainty`, and explicit `observedFacts` + `evidenceRefs` (or `abstained: true`).
5. **Model Manifest Licence & SHA-256 Gate (`SEC-004`)**: Requires 64-hex SHA-256 hash and separate non-empty `codeLicense` and `weightLicense` fields before any load transition.
6. **Safe Local Automation Allowlist (`AUT-001`)**: Allows only `VISUAL_HIGHLIGHT`, `LOCAL_CHIME`, `DESKTOP_NOTIFICATION`, `LOG_ENTRY`, `FLAG_FOR_REVIEW`. Rejects arbitrary shell commands, filesystem writes, and external HTTP webhooks.
