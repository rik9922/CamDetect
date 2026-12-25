"""Pure-stdlib object-zone occupancy & hand-object proximity monitor (P11).

Enforces OBJ-001 with explicit 2D uncertainty — never infers grasping, contact,
or user intent. Runs identically in `.venv` and stock Python 3.12 CI.
"""
import math
from typing import Any, Dict, List, Optional

from uvi_vision.motion import is_point_in_polygon

PROXIMITY_UNCERTAINTY_NOTE = (
    "2D image-space proximity only; cannot confirm physical contact, grasping, or user intent."
)
_KEY_HAND_INDICES = (4, 8, 12, 9)


def point_to_box_distance_norm(point: Dict[str, float], box: Dict[str, float]) -> float:
    bx, by, bw, bh = float(box["x"]), float(box["y"]), float(box["w"]), float(box["h"])
    px, py = float(point["x"]), float(point["y"])
    dx = max(bx - px, 0.0, px - (bx + bw))
    dy = max(by - py, 0.0, py - (by + bh))
    return math.hypot(dx, dy)


class ObjectInteractionMonitor:
    def __init__(
        self,
        zones: Optional[List[Dict[str, Any]]] = None,
        proximity_threshold_norm: float = 0.08,
        min_hold_ms: float = 300.0,
    ) -> None:
        self._zones: List[Dict[str, Any]] = list(zones or [])
        self._threshold = float(proximity_threshold_norm)
        self._min_hold_ms = float(min_hold_ms)
        self._zone_occ: Dict[str, Dict[str, Dict[str, Any]]] = {}
        self._near_since: Dict[str, float] = {}

    def evaluate(
        self,
        object_tracks: List[Dict[str, Any]],
        hands: Optional[List[Dict[str, Any]]] = None,
        frame_id: int = 1,
        now_ms: float = 0.0,
    ) -> Dict[str, Any]:
        objects = [
            t for t in object_tracks
            if isinstance(t, dict) and str(t.get("entityClass", "")).strip().lower() != "person" and isinstance(t.get("box"), dict)
        ]
        occupancy: List[Dict[str, Any]] = []

        for zone in self._zones:
            zid, zname = str(zone["id"]), str(zone["name"])
            poly = list(zone["polygon"])
            occ = self._zone_occ.setdefault(zid, {})
            seen = set()

            for obj in objects:
                b = obj["box"]
                center = {"x": float(b["x"]) + float(b["w"]) / 2.0, "y": float(b["y"]) + float(b["h"]) / 2.0}
                if not is_point_in_polygon(center, poly):
                    continue
                tid = str(obj["trackId"])
                tlabel = str(obj["tempLabel"])
                cls = str(obj["entityClass"])
                seen.add(tid)
                if tid not in occ:
                    occ[tid] = {"enteredAtMs": now_ms, "tempLabel": tlabel, "entityClass": cls}
                    occupancy.append({
                        "zoneId": zid, "zoneName": zname, "objectTrackId": tid, "tempLabel": tlabel,
                        "entityClass": cls, "status": "entered", "dwellMs": 0, "frameId": frame_id,
                    })
                else:
                    occupancy.append({
                        "zoneId": zid, "zoneName": zname, "objectTrackId": tid, "tempLabel": tlabel,
                        "entityClass": cls, "status": "dwelling",
                        "dwellMs": max(0, int(round(now_ms - occ[tid]["enteredAtMs"]))), "frameId": frame_id,
                    })

            for tid in list(occ.keys()):
                if tid not in seen:
                    prev = occ.pop(tid)
                    occupancy.append({
                        "zoneId": zid, "zoneName": zname, "objectTrackId": tid,
                        "tempLabel": prev["tempLabel"], "entityClass": prev["entityClass"],
                        "status": "exited", "dwellMs": max(0, int(round(now_ms - prev["enteredAtMs"]))), "frameId": frame_id,
                    })

        proximities: List[Dict[str, Any]] = []
        active_keys = set()
        for hand in hands or []:
            if not isinstance(hand, dict):
                continue
            lms = hand.get("landmarks")
            if not isinstance(lms, list) or len(lms) != 21:
                continue
            handedness = str(hand.get("handedness", "Unknown"))
            for obj in objects:
                min_dist = min(point_to_box_distance_norm(lms[i], obj["box"]) for i in _KEY_HAND_INDICES)
                tid = str(obj["trackId"])
                tlabel = str(obj["tempLabel"])
                cls = str(obj["entityClass"])
                key = f"{handedness}:{tid}"
                within = min_dist <= self._threshold
                hold_ms = 0
                if within:
                    active_keys.add(key)
                    if key not in self._near_since:
                        self._near_since[key] = now_ms
                    else:
                        hold_ms = max(0, int(round(now_ms - self._near_since[key])))
                else:
                    self._near_since.pop(key, None)

                near = within and hold_ms >= self._min_hold_ms
                summary = (
                    f"{handedness} hand observed near {tlabel} ({cls}) (distance {min_dist:.3f}, held {hold_ms} ms)."
                    if near
                    else f"{handedness} hand not sustained near {tlabel} ({cls})."
                )
                proximities.append({
                    "handedness": handedness, "objectTrackId": tid, "tempLabel": tlabel,
                    "entityClass": cls, "distanceNorm": round(min_dist, 4), "near": near,
                    "holdMs": hold_ms, "observableSummary": summary, "uncertainty": PROXIMITY_UNCERTAINTY_NOTE,
                })

        for key in list(self._near_since.keys()):
            if key not in active_keys:
                self._near_since.pop(key, None)

        return {"objectZoneOccupancy": occupancy, "proximities": proximities}

    def reset(self) -> None:
        self._zone_occ.clear()
        self._near_since.clear()
