"""Pluggable ONNX person/object detector with strict SEC-004 manifest/SHA-256 gating (P06).

Third-party libraries (numpy, cv2, onnxruntime) are imported lazily/optionally so
this module stays safe in minimal stdlib environments (e.g., CI unit checks).
Never fabricates detections when no approved pretrained model is loaded.
"""
import hashlib
import json
import os
import re
from typing import Any, Dict, List, Optional, Tuple

try:
    import numpy as np  # type: ignore
except Exception:
    np = None  # type: ignore

try:
    import cv2  # type: ignore
except Exception:
    cv2 = None  # type: ignore

try:
    import onnxruntime as ort  # type: ignore
except Exception:
    ort = None  # type: ignore

COMMON_OBJECT_CLASSES = (
    "person",
    "chair",
    "laptop",
    "cup",
    "bottle",
    "book",
    "cell phone",
    "backpack",
    "keyboard",
    "mouse",
    "dining table",
    "tv",
    "potted plant",
    "sofa",
    "dog",
    "cat",
    "handbag",
    "suitcase",
    "clock",
    "vase",
    "scissors",
    "remote",
    "bowl",
    "spoon",
    "fork",
    "knife",
)

PROHIBITED_LABELS = (
    "identity",
    "face_id",
    "person_name",
    "emotion",
    "mood",
    "smiling",
    "happy",
    "angry",
    "sad",
    "fearful",
    "disgusted",
    "surprised",
    "suspicious",
    "criminal",
    "dishonest",
    "intent",
    "age",
    "gender",
    "ethnicity",
    "race",
    "demographic",
    "medical_diagnosis",
    "fall_guaranteed",
)

_SHA256_RE = re.compile(r"^[a-fA-F0-9]{64}$")


def is_prohibited_label(label: str) -> bool:
    norm = re.sub(r"[\s-]+", "_", label.strip().lower())
    if not norm:
        return True
    for blocked in PROHIBITED_LABELS:
        if norm == blocked or norm.startswith(f"{blocked}_") or norm.endswith(f"_{blocked}"):
            return True
    return False


def compute_iou(a: Dict[str, float], b: Dict[str, float]) -> float:
    ax1, ay1 = float(a["x"]), float(a["y"])
    ax2, ay2 = ax1 + float(a["w"]), ay1 + float(a["h"])
    bx1, by1 = float(b["x"]), float(b["y"])
    bx2, by2 = bx1 + float(b["w"]), by1 + float(b["h"])

    ix1, iy1 = max(ax1, bx1), max(ay1, by1)
    ix2, iy2 = min(ax2, bx2), min(ay2, by2)
    iw, ih = max(0.0, ix2 - ix1), max(0.0, iy2 - iy1)
    inter = iw * ih
    if inter <= 0.0:
        return 0.0
    area_a = max(0.0, float(a["w"])) * max(0.0, float(a["h"]))
    area_b = max(0.0, float(b["w"])) * max(0.0, float(b["h"]))
    union = area_a + area_b - inter
    return 0.0 if union <= 0.0 else inter / union


def class_aware_nms(
    detections: List[Dict[str, Any]],
    iou_threshold: float = 0.45,
    max_detections: int = 50,
) -> List[Dict[str, Any]]:
    by_class: Dict[str, List[Dict[str, Any]]] = {}
    for det in detections:
        cls = str(det.get("classLabel", "")).strip().lower()
        if is_prohibited_label(cls):
            continue
        by_class.setdefault(cls, []).append(det)

    kept: List[Dict[str, Any]] = []
    for items in by_class.values():
        ordered = sorted(items, key=lambda d: float(d.get("confidence", 0.0)), reverse=True)
        class_kept: List[Dict[str, Any]] = []
        for cand in ordered:
            if not any(compute_iou(existing["box"], cand["box"]) > iou_threshold for existing in class_kept):
                class_kept.append(cand)
        kept.extend(class_kept)

    kept.sort(key=lambda d: float(d.get("confidence", 0.0)), reverse=True)
    return kept[: max(0, max_detections)]


def letterbox_image(image: Any, target_size: Tuple[int, int] = (416, 416)) -> Tuple[Any, float, int, int]:
    """Resize preserving aspect ratio onto a (114,114,114) padded canvas."""
    if np is None or cv2 is None:
        raise RuntimeError("numpy and cv2 are required for letterbox_image().")
    orig_h, orig_w = image.shape[:2]
    target_w, target_h = target_size
    scale = min(target_w / float(orig_w), target_h / float(orig_h))
    new_w = max(1, int(round(orig_w * scale)))
    new_h = max(1, int(round(orig_h * scale)))
    resized = cv2.resize(image, (new_w, new_h), interpolation=cv2.INTER_LINEAR)

    pad_x = (target_w - new_w) // 2
    pad_y = (target_h - new_h) // 2
    canvas = np.full((target_h, target_w, 3), 114, dtype=image.dtype)
    canvas[pad_y : pad_y + new_h, pad_x : pad_x + new_w] = resized
    return canvas, scale, pad_x, pad_y


def unmap_box_norm(
    x1: float,
    y1: float,
    x2: float,
    y2: float,
    orig_w: int,
    orig_h: int,
    scale: float,
    pad_x: int,
    pad_y: int,
) -> Dict[str, float]:
    """Convert letterboxed pixel box coords back to clamped normalized {x, y, w, h}."""
    ux1 = max(0.0, min(float(orig_w), (x1 - pad_x) / scale))
    uy1 = max(0.0, min(float(orig_h), (y1 - pad_y) / scale))
    ux2 = max(0.0, min(float(orig_w), (x2 - pad_x) / scale))
    uy2 = max(0.0, min(float(orig_h), (y2 - pad_y) / scale))
    nx = ux1 / float(orig_w)
    ny = uy1 / float(orig_h)
    nw = max(0.0, (ux2 - ux1) / float(orig_w))
    nh = max(0.0, (uy2 - uy1) / float(orig_h))
    return {"x": nx, "y": ny, "w": min(nw, 1.0 - nx), "h": min(nh, 1.0 - ny)}


def verify_model_manifest_and_weights(manifest_path: str, weights_path: str) -> Tuple[bool, str]:
    """Enforce SEC-004: manifest must be APPROVED and weights SHA-256 must match exactly."""
    if not os.path.isfile(manifest_path):
        return False, f"Manifest file not found: {manifest_path}"
    try:
        with open(manifest_path, "r", encoding="utf-8") as fh:
            manifest = json.load(fh)
    except Exception as exc:
        return False, f"Failed to parse manifest JSON: {exc}"

    if not isinstance(manifest, dict):
        return False, "Manifest must be a JSON object."

    approval = manifest.get("approvalStatus")
    if approval != "APPROVED":
        return False, f"Model approvalStatus is {approval!r}; only 'APPROVED' models may be loaded (SEC-004)."

    expected_sha = str(manifest.get("expectedSha256", "")).strip()
    if not _SHA256_RE.match(expected_sha):
        return False, "Manifest expectedSha256 must be a valid 64-character hex SHA-256 digest."

    if not os.path.isfile(weights_path):
        return False, f"Model weights file not found: {weights_path}"

    h = hashlib.sha256()
    with open(weights_path, "rb") as fh:
        for chunk in iter(lambda: fh.read(65_536), b""):
            h.update(chunk)
    actual_sha = h.hexdigest()
    if actual_sha.lower() != expected_sha.lower():
        return False, f"SHA-256 mismatch: expected {expected_sha}, got {actual_sha} (SEC-004)."

    return True, "Verified APPROVED manifest and matching SHA-256 weights."


class OnnxObjectDetector:
    """Honest ONNX detection adapter: stays model_unavailable until approved weights pass SHA-256."""

    def __init__(self) -> None:
        self.model_loaded: bool = False
        self.model_id: Optional[str] = None
        self._session: Any = None
        self.providers: List[str] = []
        self.last_reason: str = (
            "No approved, SHA-256-verified detection weights loaded. Candidate manifests remain UNDER_EVALUATION."
        )
        if ort is not None:
            try:
                self.providers = list(ort.get_available_providers())
            except Exception:
                self.providers = []

    def load(self, manifest_path: str, weights_path: str) -> Tuple[bool, str]:
        ok, reason = verify_model_manifest_and_weights(manifest_path, weights_path)
        if not ok:
            self.model_loaded = False
            self.model_id = None
            self._session = None
            self.last_reason = reason
            return False, reason

        if ort is None:
            self.last_reason = "onnxruntime is not installed in this Python environment."
            return False, self.last_reason

        try:
            with open(manifest_path, "r", encoding="utf-8") as fh:
                manifest = json.load(fh)
            self._session = ort.InferenceSession(weights_path, providers=self.providers or ["CPUExecutionProvider"])
            self.model_loaded = True
            self.model_id = str(manifest.get("id", "approved-onnx-detector"))
            self.last_reason = "Model loaded and verified."
            return True, self.last_reason
        except Exception as exc:
            self.model_loaded = False
            self.model_id = None
            self._session = None
            self.last_reason = f"Failed to initialize ONNX Runtime session: {exc}"
            return False, self.last_reason

    def get_status(self) -> Dict[str, Any]:
        return {
            "status": "ready" if self.model_loaded else "model_unavailable",
            "modelLoaded": self.model_loaded,
            "modelId": self.model_id,
            "approvedModelsCount": 1 if self.model_loaded else 0,
            "onnxruntimeProviders": self.providers,
            "reason": self.last_reason,
        }

    def detect_frame(self, image: Any = None, confidence_threshold: float = 0.5) -> Dict[str, Any]:
        if not self.model_loaded or self._session is None:
            return {
                "status": "model_unavailable",
                "modelLoaded": False,
                "detections": [],
                "confidenceThreshold": confidence_threshold,
                "reason": self.last_reason,
            }
        # Real ONNX post-processing is wired once an approved checkpoint architecture is finalized.
        return {
            "status": "ready",
            "modelLoaded": True,
            "detections": [],
            "confidenceThreshold": confidence_threshold,
            "reason": "Session active; model-specific tensor decoder pending approved checkpoint evaluation.",
        }
