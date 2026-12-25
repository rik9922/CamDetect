#!/usr/bin/env python3
"""POC B — Vision environment probe & deterministic clip benchmark (zero fabricated metrics)."""
import hashlib
import importlib
import json
import os
import platform
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
CLIP = HERE / "synthetic_test_clip.mp4"
OUT = HERE / "results.json"

PACKAGES = ["numpy", "cv2", "mediapipe", "onnxruntime"]


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def main() -> None:
    env_status = {}
    missing = []
    for pkg in PACKAGES:
        try:
            mod = importlib.import_module(pkg)
            env_status[pkg] = {"installed": True, "version": getattr(mod, "__version__", "unknown")}
        except Exception as exc:
            env_status[pkg] = {"installed": False, "error": f"{type(exc).__name__}: {exc}"}
            missing.append(pkg)

    result = {
        "poc": "POC-B-Vision",
        "timestamp_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "python_version": platform.python_version(),
        "platform": platform.platform(),
        "clip_exists": CLIP.exists(),
        "clip_path": str(CLIP),
        "clip_sha256": sha256_file(CLIP) if CLIP.exists() else None,
        "clip_bytes": CLIP.stat().st_size if CLIP.exists() else 0,
        "packages": env_status,
        "missing_packages": missing,
        "benchmarks": None,
        "status": "BLOCKED_MISSING_PACKAGES" if missing else "READY_FOR_MODEL_BENCHMARK",
        "repro_install_hint": (
            "python3.12 -m venv .venv && .venv/bin/pip install numpy opencv-python-headless mediapipe onnxruntime"
            if missing
            else None
        ),
    }

    can_decode = env_status.get("cv2", {}).get("installed") and env_status.get("numpy", {}).get("installed")
    if can_decode and CLIP.exists():
        import cv2
        import numpy as np

        cap = cv2.VideoCapture(str(CLIP))
        latencies_ms = []
        t_start = time.perf_counter()
        while True:
            t0 = time.perf_counter()
            ok, frame = cap.read()
            if not ok:
                break
            _ = float(np.mean(frame))
            latencies_ms.append((time.perf_counter() - t0) * 1000.0)
        cap.release()
        total_ms = (time.perf_counter() - t_start) * 1000.0
        arr = sorted(latencies_ms)
        ort_providers = None
        if env_status.get("onnxruntime", {}).get("installed"):
            try:
                import onnxruntime as ort
                ort_providers = ort.get_available_providers()
            except Exception as exc:
                ort_providers = [f"error: {exc}"]
        if arr:
            result["benchmarks"] = {
                "decode_frames": len(arr),
                "total_ms": round(total_ms, 2),
                "p50_ms": round(arr[len(arr) // 2], 3),
                "p95_ms": round(arr[int(len(arr) * 0.95)], 3),
                "onnxruntime_providers": ort_providers,
                "note": "Decode + mean baseline + ORT providers only; model weights not yet approved/downloaded.",
            }
            result["status"] = (
                "PARTIAL_DECODE_ONLY_NO_WEIGHTS" if not missing else "PARTIAL_DECODE_WITH_MISSING_PACKAGES"
            )

    OUT.write_text(json.dumps(result, indent=2) + "\n")
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
