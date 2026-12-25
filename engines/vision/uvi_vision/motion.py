"""Pure-stdlib motion direction, calibration-gated speed, and polygon zone monitor (P10).

Enforces MOT-001 with zero third-party deps so tests pass identically in `.venv`
and stock Python 3.12 CI runners.
"""
import math
from typing import Any, Dict, List, Optional

UNCALIBRATED_NOTE = (
    "Uncalibrated view: normalized image-space motion only; "
    "physical speed/distance unavailable without calibration."
)


def _is_on_segment(p: Dict[str, float], a: Dict[str, float], b: Dict[str, float], eps: float = 1e-9) -> bool:
    cross = (p["y"] - a["y"]) * (b["x"] - a["x"]) - (p["x"] - a["x"]) * (b["y"] - a["y"])
    if abs(cross) > eps:
        return False
    dot = (p["x"] - a["x"]) * (b["x"] - a["x"]) + (p["y"] - a["y"]) * (b["y"] - a["y"])
    if dot < -eps:
        return False
    len_sq = (b["x"] - a["x"]) ** 2 + (b["y"] - a["y"]) ** 2
    return dot <= len_sq + eps


def is_point_in_polygon(point: Dict[str, float], polygon: List[Dict[str, float]]) -> bool:
    if len(polygon) < 3:
        return False
    inside = False
    j = len(polygon) - 1
    for i in range(len(polygon)):
        a, b = polygon[j], polygon[i]
        if _is_on_segment(point, a, b):
            return True
        if (a["y"] > point["y"]) != (b["y"] > point["y"]):
            x_int = ((b["x"] - a["x"]) * (point["y"] - a["y"])) / (b["y"] - a["y"] + 1e-12) + a["x"]
            if point["x"] < x_int:
                inside = not inside
        j = i
    return inside


def _classify_direction(dx: float, dy: float, disp: float, threshold: float) -> str:
    if disp < threshold:
        return "stationary"
    angle = math.degrees(math.atan2(dy, dx))
    if -22.5 <= angle < 22.5:
        return "right"
    if 22.5 <= angle < 67.5:
        return "down-right"
    if 67.5 <= angle < 112.5:
        return "down"
    if 112.5 <= angle < 157.5:
        return "down-left"
    if -67.5 <= angle < -22.5:
        return "up-right"
    if -112.5 <= angle < -67.5:
        return "up"
    if -157.5 <= angle < -112.5:
        return "up-left"
    return "left"


def _valid_calibration(cal: Optional[Dict[str, Any]]) -> bool:
    if not isinstance(cal, dict):
        return False
    w = cal.get("frameWidthMeters")
    h = cal.get("frameHeightMeters")
    return (
        not isinstance(w, bool)
        and not isinstance(h, bool)
        and isinstance(w, (int, float))
        and isinstance(h, (int, float))
        and math.isfinite(w)
        and math.isfinite(h)
        and w > 0
        and h > 0
    )


def analyze_track_motion(
    track: Dict[str, Any],
    move_threshold_norm: float = 0.02,
    calibration: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    calibrated = _valid_calibration(calibration)
    pts = list(track.get("trajectory", []))[-5:]
    cal_note = (
        f"Calibrated view ({calibration['frameWidthMeters']}m x {calibration['frameHeightMeters']}m)."
        if calibrated and calibration
        else UNCALIBRATED_NOTE
    )

    if len(pts) < 2:
        return {
            "trackId": str(track.get("trackId", "")),
            "tempLabel": str(track.get("tempLabel", "")),
            "displacementNorm": 0.0,
            "normalizedSpeedPerSec": 0.0,
            "direction": "stationary",
            "isMoving": False,
            "calibrated": calibrated,
            "physicalDistanceMeters": 0.0 if calibrated else None,
            "physicalSpeedMetersPerSec": 0.0 if calibrated else None,
            "calibrationNote": cal_note,
        }

    first, last = pts[0], pts[-1]
    dx = float(last["x"]) - float(first["x"])
    dy = float(last["y"]) - float(first["y"])
    disp = math.hypot(dx, dy)
    dt_sec = max(0.0, (float(last["monotonicMs"]) - float(first["monotonicMs"])) / 1000.0)
    norm_speed = disp / dt_sec if dt_sec > 0 else 0.0
    direction = _classify_direction(dx, dy, disp, move_threshold_norm)

    phys_dist: Optional[float] = None
    phys_speed: Optional[float] = None
    if calibrated and calibration:
        phys_dist = round(math.hypot(dx * float(calibration["frameWidthMeters"]), dy * float(calibration["frameHeightMeters"])), 4)
        phys_speed = round(phys_dist / dt_sec, 4) if dt_sec > 0 else 0.0

    return {
        "trackId": str(track.get("trackId", "")),
        "tempLabel": str(track.get("tempLabel", "")),
        "displacementNorm": round(disp, 4),
        "normalizedSpeedPerSec": round(norm_speed, 4),
        "direction": direction,
        "isMoving": direction != "stationary",
        "calibrated": calibrated,
        "physicalDistanceMeters": phys_dist,
        "physicalSpeedMetersPerSec": phys_speed,
        "calibrationNote": cal_note,
    }


class ZoneActivityMonitor:
    def __init__(self, zones: Optional[List[Dict[str, Any]]] = None) -> None:
        self._zones: List[Dict[str, Any]] = list(zones or [])
        self._occupants: Dict[str, Dict[str, Dict[str, Any]]] = {}

    def evaluate(
        self,
        tracks: List[Dict[str, Any]],
        frame_id: int,
        now_ms: float,
        observed_at_utc: str = "",
    ) -> Dict[str, Any]:
        transitions: List[Dict[str, Any]] = []
        occupancy: Dict[str, List[str]] = {}

        for zone in self._zones:
            zid = str(zone["id"])
            zname = str(zone["name"])
            poly = list(zone["polygon"])
            occ = self._occupants.setdefault(zid, {})
            seen = set()

            for trk in tracks:
                traj = trk.get("trajectory") or []
                if traj:
                    pt = {"x": float(traj[-1]["x"]), "y": float(traj[-1]["y"])}
                elif isinstance(trk.get("box"), dict):
                    b = trk["box"]
                    pt = {"x": float(b["x"]) + float(b["w"]) / 2.0, "y": float(b["y"]) + float(b["h"]) / 2.0}
                else:
                    continue

                if not is_point_in_polygon(pt, poly):
                    continue

                tid = str(trk["trackId"])
                tlabel = str(trk["tempLabel"])
                seen.add(tid)
                if tid not in occ:
                    occ[tid] = {"enteredAtMs": now_ms, "tempLabel": tlabel}
                    transitions.append({
                        "zoneId": zid, "zoneName": zname, "trackId": tid, "tempLabel": tlabel,
                        "transition": "entered", "dwellMs": 0, "frameId": frame_id, "observedAtUtc": observed_at_utc,
                    })
                else:
                    transitions.append({
                        "zoneId": zid, "zoneName": zname, "trackId": tid, "tempLabel": tlabel,
                        "transition": "dwelling", "dwellMs": max(0, int(round(now_ms - occ[tid]["enteredAtMs"]))),
                        "frameId": frame_id, "observedAtUtc": observed_at_utc,
                    })

            for tid in list(occ.keys()):
                if tid not in seen:
                    prev = occ.pop(tid)
                    transitions.append({
                        "zoneId": zid, "zoneName": zname, "trackId": tid, "tempLabel": prev["tempLabel"],
                        "transition": "exited", "dwellMs": max(0, int(round(now_ms - prev["enteredAtMs"]))),
                        "frameId": frame_id, "observedAtUtc": observed_at_utc,
                    })

            occupancy[zid] = [o["tempLabel"] for o in occ.values()]

        return {"transitions": transitions, "occupancyByZone": occupancy}

    def reset(self) -> None:
        self._occupants.clear()
