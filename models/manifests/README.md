# Model Manifests

Store **JSON manifest metadata only** in this directory (never commit large binary model weights, `.onnx`, `.task`, `.pt`, `.gguf`, or `.safetensors` files).

Every manifest must satisfy `@uvi/contracts` (`validateModelManifest()`):
- 64-character hex `expectedSha256`
- Separate `codeLicense` and `weightLicense` fields
- Honest `approvalStatus` (`PROPOSED`, `UNDER_EVALUATION`, `APPROVED`, `REJECTED`)

No model manifests are approved for shipping yet (see `docs/licensing/MODEL_ASSET_REGISTER.md`).
