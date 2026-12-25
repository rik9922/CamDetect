"""Pure-stdlib body pose keypoint analysis & observable posture smoother (P09).

Enforces DET-003 / POS-001 with explicit occluded-joint uncertainty and non-medical
disclaimers. Runs identically in `.venv` and stock Python 3.12 CI runners.
"""
import math
from typing import Any, Dict, List, Optional, Tuple

NON_MEDICAL_POSTURE_DISCLAIMER = (
    "Observable body-keypoint geometry only. Not a medical diagnosis, clinical assessment, "
    "or fall-safety guarantee."
)

DEFAULT_POSTURE_CONFIG: Dict[str, float] = {
    "minJointVisibility": 0.5,
    "sittingKneeAngleDegMax": 135.0,
    "standingKneeAngleDegMin": 150.0,
    "torsoHorizontalAngleDegMax": 35.0,
    "debounceFrames": 3,
}


def _clamp_config(patch: Optional[Dict[str, Any]] = None, base: Optional[Dict[str, float]] = None) -> Dict[str, float]:
    cur = dict(base or DEFAULT_POSTURE_CONFIG)
    if not isinstance(patch, dict):
        return cur

    def _num(key: str, lo: float, hi: float) -> None:
        v = patch.get(key)
        if isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v):
            cur[key] = max(lo, min(hi, float(v)))

    _num("minJointVisibility", 0.1, 0.95)
    _num("sittingKneeAngleDegMax", 60.0, 150.0)
    _num("standingKneeAngleDegMin", 140.0, 179.0)
    _num("torsoHorizontalAngleDegMax", 10.0, 50.0)
    _num("debounceFrames", 1.0, 15.0)
    cur["debounceFrames"] = int(round(cur["debounceFrames"]))
    return cur


def validate_pose_keypoints(pose: Any) -> Optional[str]:
    if not isinstance(pose, dict):
        return "pose must be a JSON object."
    kps = pose.get("keypoints")
    if not isinstance(kps, list) or len(kps) < 1 or len(kps) > 33:
        return "keypoints must be a list of length 1 to 33."
    for idx, kp in enumerate(kps):
        if not isinstance(kp, dict):
            return f"keypoints[{idx}] must be an object."
        name = kp.get("name")
        if not isinstance(name, str) or not name.strip():
            return f"keypoints[{idx}].name must be a non-empty string."
        for coord in ("x", "y", "visibility"):
            val = kp.get(coord)
            if isinstance(val, bool) or not isinstance(val, (int, float)) or not math.isfinite(val) or val < 0 or val > 1:
                return f"keypoints[{idx}].{coord} must be finite in [0, 1]."
    return None


def _interior_angle_deg(a: Dict[str, Any], b: Dict[str, Any], c: Dict[str, Any]) -> float:
    ux, uy = float(a["x"]) - float(b["x"]), float(a["y"]) - float(b["y"])
    vx, vy = float(c["x"]) - float(b["x"]), float(c["y"]) - float(b["y"])
    mu, mv = math.hypot(ux, uy), math.hypot(vx, vy)
    if mu < 1e-6 or mv < 1e-6:
        return 180.0
    cos_t = max(-1.0, min(1.0, (ux * vx + uy * vy) / (mu * mv)))
    return math.degrees(math.acos(cos_t))


def _midpoint(points: List[Dict[str, Any]]) -> Optional[Tuple[float, float]]:
    if not points:
        return None
    return (
        sum(float(p["x"]) for p in points) / len(points),
        sum(float(p["y"]) for p in points) / len(points),
    )


def analyze_pose_posture(pose: Dict[str, Any], config_patch: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    err = validate_pose_keypoints(pose)
    if err:
        raise ValueError(f"Invalid PoseKeypoints: {err}")

    cfg = _clamp_config(config_patch)
    min_vis = cfg["minJointVisibility"]
    by_name: Dict[str, Dict[str, Any]] = {}
    occluded: List[str] = []
    visible_count = 0

    for kp in pose["keypoints"]:
        key = str(kp["name"]).strip().lower()
        by_name[key] = kp
        if float(kp["visibility"]) >= min_vis:
            visible_count += 1
        else:
            occluded.append(key)

    def get_vis(name: str) -> Optional[Dict[str, Any]]:
        kp = by_name.get(name)
        return kp if (kp is not None and float(kp["visibility"]) >= min_vis) else None

    sh_mid = _midpoint([p for p in (get_vis("left_shoulder"), get_vis("right_shoulder")) if p is not None])
    hip_mid = _midpoint([p for p in (get_vis("left_hip"), get_vis("right_hip")) if p is not None])

    base = {
        "visibleJointCount": visible_count,
        "totalJointCount": len(pose["keypoints"]),
        "occludedJoints": occluded,
        "nonMedicalDisclaimer": NON_MEDICAL_POSTURE_DISCLAIMER,
        "stabilized": False,
        "holdFrames": 1,
    }

    if sh_mid is None or hip_mid is None:
        missing = "shoulder and hip" if (sh_mid is None and hip_mid is None) else ("shoulder" if sh_mid is None else "hip")
        return {
            **base,
            "posture": "unknown",
            "confidence": 0.2,
            "observableSummary": f"Pose uncertain: missing visible {missing} landmarks.",
            "uncertainty": f"Required torso landmarks ({missing}) are occluded or below visibility threshold ({min_vis:.2f}).",
        }

    torso_angle = math.degrees(math.atan2(abs(hip_mid[1] - sh_mid[1]), abs(hip_mid[0] - sh_mid[0])))
    if torso_angle <= cfg["torsoHorizontalAngleDegMax"]:
        return {
            **base,
            "posture": "lying-or-floor-level",
            "confidence": 0.72,
            "observableSummary": "Horizontal body alignment observed.",
            "uncertainty": "Horizontal alignment alone cannot confirm a fall, injury, or medical emergency.",
        }

    sides = [
        ("left", get_vis("left_hip"), get_vis("left_knee"), get_vis("left_ankle")),
        ("right", get_vis("right_hip"), get_vis("right_knee"), get_vis("right_ankle")),
    ]
    full_legs = [s for s in sides if s[1] is not None and s[2] is not None and s[3] is not None]

    posture = "unknown"
    confidence = 0.35
    summary = "Body torso visible; posture uncertain due to occluded lower-body joints."
    uncertainty = "Lower-body occlusion prevents distinguishing sitting-like vs standing-like posture."

    if full_legs:
        full_legs.sort(
            key=lambda s: float(s[1]["visibility"]) + float(s[2]["visibility"]) + float(s[3]["visibility"]),  # type: ignore[index]
            reverse=True,
        )
        side_name, hip, knee, ankle = full_legs[0]
        knee_angle = _interior_angle_deg(hip, knee, ankle)  # type: ignore[arg-type]
        thigh_horiz = abs(float(knee["y"]) - float(hip["y"])) < 0.08  # type: ignore[index]
        if knee_angle <= cfg["sittingKneeAngleDegMax"] or thigh_horiz:
            posture = "sitting-like"
            confidence = 0.78
            summary = f"Sitting-like posture observed ({side_name} knee angle ~{round(knee_angle)}°)."
            uncertainty = (
                f"Some joints are occluded ({', '.join(occluded)}); camera angle can affect apparent posture."
                if occluded
                else "2D keypoint geometry depends on camera perspective and does not confirm activity or comfort."
            )
        elif knee_angle >= cfg["standingKneeAngleDegMin"] and torso_angle >= 60.0:
            posture = "standing-like"
            confidence = 0.82
            summary = f"Standing-like posture observed ({side_name} knee angle ~{round(knee_angle)}°)."
            uncertainty = (
                f"Some joints are occluded ({', '.join(occluded)}); camera angle can affect apparent posture."
                if occluded
                else "2D keypoint geometry cannot confirm balance, intent, or physical safety."
            )
        elif torso_angle < 60.0:
            posture = "leaning-or-bent"
            confidence = 0.7
            summary = f"Leaning or bent torso alignment observed (torso angle ~{round(torso_angle)}°)."
            uncertainty = "Camera elevation and foreshortening can make upright posture appear leaning."
    else:
        hip_knee = next((s for s in sides if s[1] is not None and s[2] is not None and abs(float(s[2]["y"]) - float(s[1]["y"])) < 0.08), None)  # type: ignore[index]
        if hip_knee is not None:
            posture = "sitting-like"
            confidence = 0.62
            summary = f"Sitting-like upper-leg alignment observed ({hip_knee[0]} thigh near horizontal)."
            uncertainty = "Ankle landmarks are occluded; lower-leg angle cannot be verified."
        elif torso_angle < 60.0:
            posture = "leaning-or-bent"
            confidence = 0.65
            summary = f"Leaning or bent torso alignment observed (torso angle ~{round(torso_angle)}°)."
            uncertainty = "Lower-body landmarks are occluded; leg orientation is unknown."

    return {
        **base,
        "posture": posture,
        "confidence": confidence,
        "observableSummary": summary,
        "uncertainty": uncertainty,
    }


class PostureTemporalSmoother:
    def __init__(self, config_patch: Optional[Dict[str, Any]] = None) -> None:
        self._config = _clamp_config(config_patch, DEFAULT_POSTURE_CONFIG)
        self._last_posture: Optional[str] = None
        self._hold_frames = 0

    def update_config(self, patch: Dict[str, Any]) -> Dict[str, float]:
        self._config = _clamp_config(patch, self._config)
        return dict(self._config)

    def update(self, pose: Dict[str, Any]) -> Dict[str, Any]:
        obs = analyze_pose_posture(pose, self._config)
        if self._last_posture == obs["posture"]:
            self._hold_frames += 1
        else:
            self._last_posture = obs["posture"]
            self._hold_frames = 1
        obs["holdFrames"] = self._hold_frames
        obs["stabilized"] = obs["posture"] != "unknown" and self._hold_frames >= int(self._config["debounceFrames"])
        return obs

    def reset(self) -> None:
        self._last_posture = None
        self._hold_frames = 0
