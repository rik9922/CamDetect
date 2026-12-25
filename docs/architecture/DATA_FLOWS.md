# Data Flows & Sequence Diagrams — UVI

- **Phase**: P01 Baseline
- **Date**: 2026-12-25

## 1. Camera Startup & Explicit Consent

```mermaid
sequenceDiagram
    participant U as User
    participant S as Web Studio
    participant B as Browser MediaDevices
    participant G as Local Gateway
    U->>S: Click "Start Camera"
    S->>U: Display local-only consent explanation
    U->>S: Confirm & grant browser permission
    S->>B: getUserMedia({ video: true, audio: false })
    B-->>S: MediaStream (track live)
    S->>G: WS session.start { sourceId, width, height, fps }
    G-->>S: WS camera.state { state: "LIVE", sessionId }
```

## 2. Decoupled Frame Flow & Bounded Backpressure

```mermaid
sequenceDiagram
    participant Cam as Video Element (30 FPS preview)
    participant Q as Bounded Queue (drop-oldest, cap=4)
    participant W as Vision Worker (10-15 FPS)
    participant E as Event Engine
    participant WS as Loopback WebSocket
    Cam->>Q: Enqueue sampled ImageBitmap / binary frame (frame_id, ts_utc)
    Note over Q: If full, drop oldest frame & increment dropped_frames
    Q->>W: Pop latest frame for inference
    W-->>E: Structured detections + landmarks (no image bytes)
    E->>E: Temporal validation (DETECTED -> OBSERVING -> CONFIRMED)
    E->>WS: event.updated (metadata + evidence frame_ids ONLY)
    WS-->>Cam: Render editable SVG/Canvas overlays
```

## 3. Model Installation, Verification & Load (9 States)

```mermaid
sequenceDiagram
    participant U as User
    participant M as Model Manager
    participant FS as Local Disk
    participant W as Vision Worker
    U->>M: Review licence/size -> Click Install
    M->>FS: Download (DOWNLOADING) with progress & cancel
    M->>FS: Compute SHA-256 (VERIFYING)
    alt Hash matches manifest
        M->>M: State = INSTALLED
        U->>M: Load model (LOADING)
        M->>W: Warm session on runtime backend
        W-->>M: Ready (READY)
    else Hash mismatch or error
        M->>M: State = FAILED (refuse load, delete partial)
    end
```

## 4. Evidence-Grounded Local VLM Request

```mermaid
sequenceDiagram
    participant U as User
    participant G as Local Gateway
    participant DB as SQLite Store
    participant O as Ollama (127.0.0.1:11434)
    U->>G: Ask question about event_id
    G->>DB: Load confirmed event + structured evidence facts
    G->>O: POST /api/chat (facts JSON + optional user-selected still PNG)
    O-->>G: Grounded answer text
    G->>G: Enforce Observed facts / Evidence / Uncertainty schema
    G-->>U: Render reply marked "AI Interpretation" (or abstain)
```

## 5. Stop All & Offline Operation

- **Stop All**: Immediately flips UI out of `LIVE`, cancels in-flight inference requests, clears bounded queues, calls `track.stop()` on every `MediaStreamTrack`, and logs `session.stopped` in audit history.
- **Offline Operation**: Once runtime dependencies and any user-selected model assets are cached locally, zero outbound network requests occur. Model download failures offline cleanly transition to `FAILED` without crashing live observation of already-installed models.
