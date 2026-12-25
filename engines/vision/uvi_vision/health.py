"""Honest runtime capability discovery for the UVI Python vision worker."""
import importlib
import platform
from typing import Any, Dict, List

PROBE_PACKAGES = ("numpy", "cv2", "onnxruntime", "mediapipe")


def get_vision_capabilities() -> Dict[str, Any]:
    packages: Dict[str, Dict[str, Any]] = {}
    for pkg in PROBE_PACKAGES:
        try:
            mod = importlib.import_module(pkg)
            packages[pkg] = {"installed": True, "version": str(getattr(mod, "__version__", "unknown"))}
        except Exception as exc:
            packages[pkg] = {"installed": False, "error": f"{type(exc).__name__}: {exc}"}

    ort_providers: List[str] = []
    if packages["onnxruntime"]["installed"]:
        try:
            import onnxruntime as ort  # type: ignore
            ort_providers = list(ort.get_available_providers())
        except Exception:
            ort_providers = []

    return {
        "engine": "uvi-vision",
        "phase": "P02",
        "python_version": platform.python_version(),
        "platform": platform.platform(),
        "raw_video_saved_by_default": False,
        "approved_models_count": 0,
        "packages": packages,
        "onnxruntime_providers": ort_providers,
    }
