# Threat Model, Abuse Cases & Risk Register — UVI

- **Status**: P00 Baseline
- **Date**: 2026-12-25

## 1. Trust Boundaries

1. **Browser Origin ↔ Local Gateway (`127.0.0.1`)**: Unauthorised websites visited in the user's browser could attempt CSRF or DNS-rebinding requests against a local server. Mitigation: loopback-only bind, strict `Origin`/`Host` header allowlist, ephemeral pairing/session token (`SEC-001`).
2. **Camera Hardware / RTSP Source ↔ Capture Adapter**: Malicious or flaky streams could trigger decoder crashes or leak credentials. Mitigation: isolated adapter teardown, credential masking, phase-gated RTSP (`CAM-005`).
3. **Model Registry / Downloads ↔ Vision Worker**: Compromised or mislicensed weights pose supply-chain and legal risks. Mitigation: SHA-256 verification before load + recorded code & weight licence (`SEC-004`).
4. **Visible Scene Text ↔ Local VLM**: Prompt injection written on a sign in camera view could try to override VLM instructions. Mitigation: treat scene content as untrusted data, ground responses strictly against structured detector facts (`AI-003`).

## 2. Abuse-Case Catalogue

| Abuse Case | Impact | Mitigation |
|---|---|---|
| Covert / silent camera monitoring | Severe privacy violation | Explicit browser consent, persistent live indicator, no auto-start |
| Repurposing tracker into identity/surveillance tool | Legal & ethical harm | No biometric embeddings, no cross-camera re-ID, session-expiry IDs |
| False emotion / intent / diagnostic claims | Misleading or harmful decisions | Policy blocklist, uncertainty labels, automated prohibited-copy test |
| Unbounded frame queue DoS | Browser/OS freeze or OOM crash | Fixed-size drop-oldest ring buffer, per-camera budgets (`FRM-002`) |
| Automation rule recursion / unsafe actions | System disruption | Safe local actions only, cooldowns, recursion circuit breaker (`AUT-002`) |

## 3. Initial Risk Register

| ID | Risk | Severity | Likelihood | Mitigation / Next Gate |
|---|---|---|---|---|
| `R-01` | Python ML packages (`mediapipe`/`onnxruntime`) unavailable or incompatible on Python 3.14/M5 | High | High | Use dedicated Python 3.12 venv; benchmark in POC B before P01 lock |
| `R-02` | Homebrew `/opt/homebrew/bin/node` broken (`libllhttp.9.4.dylib`) | Medium | Confirmed | Use Bun `1.4.5` or `/opt/homebrew/opt/node@24/bin/node` (`v24.20.0`) |
| `R-03` | Local VLM RAM footprint exceeds comfortable headroom alongside browser + vision worker on 16 GB RAM | High | Medium | Benchmark 3B–4B quantized VLMs in POC C; keep VLM strictly optional & on-demand |
| `R-04` | Checkpoint licence differs from source repo licence (e.g., AGPL/NC weights) | High | High | Record code vs weight licence separately; block `UNVERIFIED` weights |
| `R-05` | Browser camera permission requires interactive user action & secure context (`127.0.0.1` / HTTPS) | Low | Confirmed | Serve locally on `http://127.0.0.1` with clear permission pre-explanation |
| `R-06` | Live Figma Desktop rendering differs from mock-Figma test assertions | Medium | Medium | Manual Figma Desktop import & Present-mode visual spot check |
