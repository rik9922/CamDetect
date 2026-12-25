# Product Vision — Universal Visual Intelligence (UVI)

- **Status**: P00 Baseline (Draft)
- **Date**: 2026-12-25
- **Tagline**: **Observe. Understand. Interact.**
- **Guiding Principle**: *Observe continuously. Measure first. Understand temporal context. Explain only what the evidence supports. Keep processing local and user-controlled.*

## 1. Mission

Universal Visual Intelligence (UVI) is a local-first, privacy-preserving **web visual-intelligence studio** that turns live camera streams into measurable, temporally validated visual observations, temporary session-scoped anonymous tracks, evidence-backed events, optional local AI explanations, and user-controlled interactive experiences or local automations.

"Universal" describes an extensible modular capability platform — **not** that every visual task is solved in v1.

## 2. First-Release Minimum vs Later Capability Packs

| Release Tier | Scope |
|---|---|
| **First-Release Minimum (v1 Core)** | Single local camera (browser `getUserMedia`), smooth decoupled live preview, deterministic test replay source, small reliable set of local on-device perception tasks (person/object detection, hands/gestures, temporary session tracking), temporally validated event cards with evidence references, runtime diagnostics, privacy & retention controls, offline-capable local operation. |
| **Later Capability Packs (Gated)** | Pose & temporal action patterns (`P09–P10`), object-zone interaction reasoning (`P11`), optional local VLM companion (`P13`), opt-in interactive experiences & local rule automations (`P14`), deeper analytics/reports/exports (`P15`), RTSP / network cameras & multi-camera grids (`P16`, gated by hardware benchmark + codec licence review). |

## 3. Fixed Architectural & Product Decisions

- **Web application only** — no native iOS or Android app.
- **Local-first / local-only by default** — zero mandatory cloud accounts, cloud databases, remote inference, or paid AI APIs.
- **Pretrained models only** — zero model training or fine-tuning.
- **Zero-cost toolchain** — free/open-source runtimes and anonymous public downloads where available.
- **Primary hardware baseline**: Apple Silicon **Apple M5, 16 GB RAM, macOS 27.3**.

## 4. Non-Goals & Hard Product Boundaries

1. **No identity / biometrics**: No facial identity recognition, face matching, cross-camera person re-identification, or identity databases.
2. **No hidden-state inference**: No emotion, mood, personality, intent, honesty, criminality, intelligence, health diagnosis, or demographic classification.
3. **No safety/medical guarantees**: Posture, fall-like movement, or object events are never marketed as medical or life-safety alarms.
4. **No covert capture**: No silent camera activation, no automatic raw video recording by default, no external video transmission.
5. **No unverified claims**: No "real-time", "accurate", "offline", "private", or "multi-camera" claims without reproducible test evidence.
