"""Pure-stdlib geometric hand landmark analysis & temporal gesture smoother (P08).

Enforces DET-002 / GST-001 / GST-002 without third-party dependencies so tests
run identically in `.venv` and stock Python 3.12 CI runners.
"""
import math
from typing import Any, Dict, List, Optional, Tuple

HAND_CONNECTIONS: Tuple[Tuple[int, int], ...] = (
    (0, 1), (1, 2), (2, 3), (3, 4),
    (0, 5), (5, 6), (6, 7), (7, 8),
    (5, 9), (9, 10), (10, 11), (11, 12),
    (9, 13), (13, 14), (14, 15), (15, 16),
    (13, 17), (17, 18), (18, 19), (19, 20),
    (0, 17),
)

DEFAULT_GESTURE_CONFIG: Dict[str, float] = {
    "extensionRatio": 1.12,
    "pinchDistanceNorm": 0.35,
    "debounceFrames": 3,
    "cooldownMs": 800,
}


def _dist2d(a: Dict[str, Any], b: Dict[str, Any]) -> float:
    return math.hypot(float(a["x"]) - float(b["x"]), float(a["y"]) - float(b["y"]))


def _clamp_config(patch: Optional[Dict[str, Any]] = None, base: Optional[Dict[str, float]] = None) -> Dict[str, float]:
    cur = dict(base or DEFAULT_GESTURE_CONFIG)
    if not isinstance(patch, dict):
        return cur
    ext = patch.get("extensionRatio")
    if isinstance(ext, (int, float)) and not isinstance(ext, bool) and math.isfinite(ext):
        cur["extensionRatio"] = max(1.02, min(1.5, float(ext)))
    pinch = patch.get("pinchDistanceNorm")
    if isinstance(pinch, (int, float)) and not isinstance(pinch, bool) and math.isfinite(pinch):
        cur["pinchDistanceNorm"] = max(0.15, min(0.7, float(pinch)))
    deb = patch.get("debounceFrames")
    if isinstance(deb, (int, float)) and not isinstance(deb, bool) and math.isfinite(deb):
        cur["debounceFrames"] = int(max(1, min(15, round(float(deb)))))
    cool = patch.get("cooldownMs")
    if isinstance(cool, (int, float)) and not isinstance(cool, bool) and math.isfinite(cool):
        cur["cooldownMs"] = int(max(250, min(10_000, round(float(cool)))))
    return cur


def validate_hand_landmarks(hand: Any) -> Optional[str]:
    if not isinstance(hand, dict):
        return "hand must be a JSON object."
    handedness = hand.get("handedness")
    if handedness not in ("Left", "Right", "Unknown"):
        return "handedness must be 'Left', 'Right', or 'Unknown'."
    lms = hand.get("landmarks")
    if not isinstance(lms, list) or len(lms) != 21:
        return "landmarks must be a list of exactly 21 points."
    for idx, pt in enumerate(lms):
        if not isinstance(pt, dict):
            return f"landmarks[{idx}] must be an object."
        for coord in ("x", "y"):
            val = pt.get(coord)
            if isinstance(val, bool) or not isinstance(val, (int, float)) or not math.isfinite(val) or val < 0 or val > 1:
                return f"landmarks[{idx}].{coord} must be finite in [0, 1]."
        z_val = pt.get("z")
        if isinstance(z_val, bool) or not isinstance(z_val, (int, float)) or not math.isfinite(z_val):
            return f"landmarks[{idx}].z must be finite."
    return None


def _format_summary(handedness: str, gesture: str, finger_count: int) -> str:
    hand_word = "Unknown hand" if handedness == "Unknown" else f"{handedness} hand"
    finger_word = "1 finger visible" if finger_count == 1 else f"{finger_count} fingers visible"
    if gesture == "unknown":
        return f"{hand_word}: hand detected, gesture uncertain ({finger_word})."
    readable = gesture.replace("_", " ")
    return f"{hand_word}: {readable} gesture observed ({finger_word})."


def analyze_hand_geometry(hand: Dict[str, Any], config_patch: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    err = validate_hand_landmarks(hand)
    if err:
        raise ValueError(f"Invalid HandLandmarks: {err}")

    cfg = _clamp_config(config_patch)
    lm: List[Dict[str, Any]] = hand["landmarks"]
    wrist = lm[0]
    palm_scale = max(1e-4, _dist2d(wrist, lm[9]))

    def is_ext(tip_idx: int, pip_idx: int, mcp_idx: int) -> bool:
        tip_d = _dist2d(wrist, lm[tip_idx])
        pip_d = _dist2d(wrist, lm[pip_idx])
        mcp_d = _dist2d(wrist, lm[mcp_idx])
        return tip_d > pip_d * cfg["extensionRatio"] and tip_d > mcp_d * 1.15

    index = is_ext(8, 6, 5)
    middle = is_ext(12, 10, 9)
    ring = is_ext(16, 14, 13)
    pinky = is_ext(20, 18, 17)
    thumb = (
        _dist2d(lm[4], lm[17]) > _dist2d(lm[3], lm[17]) * 1.08
        and _dist2d(lm[4], lm[5]) > palm_scale * 0.42
    )

    finger_count = int(thumb) + int(index) + int(middle) + int(ring) + int(pinky)
    is_ok_pinch = _dist2d(lm[4], lm[8]) <= palm_scale * cfg["pinchDistanceNorm"] and middle and ring and pinky

    gesture = "unknown"
    confidence = 0.4
    if is_ok_pinch:
        gesture = "ok_pinch"
        confidence = 0.85
    elif finger_count == 0:
        gesture = "closed_fist"
        confidence = 0.88
    elif thumb and not index and not middle and not ring and not pinky and float(lm[4]["y"]) < float(lm[2]["y"]):
        gesture = "thumbs_up"
        confidence = 0.84
    elif index and not thumb and not middle and not ring and not pinky:
        gesture = "pointing_up"
        confidence = 0.86
    elif index and middle and not ring and not pinky:
        gesture = "victory_peace"
        confidence = 0.86
    elif finger_count == 3:
        gesture = "three_fingers"
        confidence = 0.8
    elif finger_count == 4 and not thumb:
        gesture = "four_fingers"
        confidence = 0.82
    elif finger_count == 5:
        gesture = "open_palm"
        confidence = 0.9

    handedness = str(hand["handedness"])
    return {
        "handedness": handedness,
        "fingerCount": finger_count,
        "extendedFingers": {
            "thumb": thumb,
            "index": index,
            "middle": middle,
            "ring": ring,
            "pinky": pinky,
        },
        "gesture": gesture,
        "observableSummary": _format_summary(handedness, gesture, finger_count),
        "confidence": confidence,
        "stabilized": False,
        "holdFrames": 1,
    }


class GestureTemporalSmoother:
    def __init__(self, config_patch: Optional[Dict[str, Any]] = None) -> None:
        self._config = _clamp_config(config_patch, DEFAULT_GESTURE_CONFIG)
        self._per_hand: Dict[str, Dict[str, Any]] = {}
        self._last_trigger: Dict[str, float] = {}

    def get_config(self) -> Dict[str, float]:
        return dict(self._config)

    def update_config(self, patch: Dict[str, Any]) -> Dict[str, float]:
        self._config = _clamp_config(patch, self._config)
        return self.get_config()

    def update(self, hand: Dict[str, Any], now_ms: float) -> Dict[str, Any]:
        obs = analyze_hand_geometry(hand, self._config)
        hand_key = obs["handedness"]
        prev = self._per_hand.get(hand_key)
        hold_frames = (int(prev["holdFrames"]) + 1) if (prev and prev["lastCandidate"] == obs["gesture"]) else 1
        self._per_hand[hand_key] = {"lastCandidate": obs["gesture"], "holdFrames": hold_frames}

        stabilized = obs["gesture"] != "unknown" and hold_frames >= int(self._config["debounceFrames"])
        trig_key = f"{hand_key}:{obs['gesture']}"
        last_at = self._last_trigger.get(trig_key)
        triggered = stabilized and (last_at is None or (now_ms - last_at) >= float(self._config["cooldownMs"]))
        if triggered:
            self._last_trigger[trig_key] = float(now_ms)

        obs["stabilized"] = stabilized
        obs["holdFrames"] = hold_frames
        obs["triggered"] = triggered
        return obs

    def reset(self) -> None:
        self._per_hand.clear()
        self._last_trigger.clear()
