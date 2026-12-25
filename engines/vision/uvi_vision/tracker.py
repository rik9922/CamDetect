"""Pure-stdlib anonymous, single-session IoU + constant-velocity tracker (P07).

Enforces TRK-001 / TRK-002: zero biometric features, session-scoped temporary labels
("Person 01", "Object 01"), bounded centroid trajectories, and hard expiry on session end.
"""
from typing import Any, Dict, List, Tuple

from uvi_vision.detector import compute_iou, is_prohibited_label


def _clamp01(val: float) -> float:
    return max(0.0, min(1.0, float(val)))


def _predict_box(track: Dict[str, Any]) -> Dict[str, float]:
    steps = max(1, int(track["missedFrames"]) + 1)
    box = track["box"]
    px = _clamp01(box["x"] + track["velocityDx"] * steps)
    py = _clamp01(box["y"] + track["velocityDy"] * steps)
    pw = min(float(box["w"]), max(0.001, 1.0 - px))
    ph = min(float(box["h"]), max(0.001, 1.0 - py))
    return {"x": px, "y": py, "w": pw, "h": ph}


def _box_centroid(box: Dict[str, float]) -> Tuple[float, float]:
    return (
        round(_clamp01(box["x"] + box["w"] / 2.0), 4),
        round(_clamp01(box["y"] + box["h"] / 2.0), 4),
    )


def _snapshot(track: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "trackId": track["trackId"],
        "sessionId": track["sessionId"],
        "tempLabel": track["tempLabel"],
        "entityClass": track["entityClass"],
        "firstFrameId": track["firstFrameId"],
        "lastFrameId": track["lastFrameId"],
        "expiresOnSessionEnd": True,
        "box": dict(track["box"]),
        "confidence": track["confidence"],
        "velocityNormPerFrame": {
            "dx": round(track["velocityDx"], 5),
            "dy": round(track["velocityDy"], 5),
        },
        "missedFrames": track["missedFrames"],
        "trajectory": [dict(pt) for pt in track["trajectory"]],
    }


class AnonymousSessionTracker:
    def __init__(
        self,
        session_id: str,
        source_id: str,
        iou_threshold: float = 0.3,
        max_missed_frames: int = 10,
        max_trajectory_points: int = 60,
        max_active_tracks: int = 50,
    ) -> None:
        if not session_id or not str(session_id).strip():
            raise ValueError("session_id is required")
        if not source_id or not str(source_id).strip():
            raise ValueError("source_id is required")
        self.session_id = session_id
        self.source_id = source_id
        self.iou_threshold = iou_threshold
        self.max_missed_frames = max_missed_frames
        self.max_trajectory_points = max(1, max_trajectory_points)
        self.max_active_tracks = max(1, max_active_tracks)

        self._tracks: Dict[str, Dict[str, Any]] = {}
        self._person_seq = 0
        self._object_seq = 0
        self._closed = False

    def is_closed(self) -> bool:
        return self._closed

    def _push_point(self, track: Dict[str, Any], point: Dict[str, Any]) -> None:
        traj = track["trajectory"]
        traj.append(point)
        if len(traj) > self.max_trajectory_points:
            del traj[: len(traj) - self.max_trajectory_points]

    def update(self, frame: Dict[str, Any], raw_detections: List[Dict[str, Any]]) -> Dict[str, Any]:
        if self._closed:
            raise RuntimeError(f"Tracker for session '{self.session_id}' has already ended.")
        if frame.get("sessionId") != self.session_id:
            raise ValueError(
                f"Cross-session tracking rejected (expected '{self.session_id}', got '{frame.get('sessionId')}')."
            )

        frame_id = int(frame["frameId"])
        monotonic_ms = float(frame["monotonicMs"])

        detections: List[Dict[str, Any]] = []
        dropped_prohibited = 0
        for det in raw_detections:
            if not isinstance(det, dict):
                continue
            cls = str(det.get("classLabel", "")).strip().lower()
            if is_prohibited_label(cls):
                dropped_prohibited += 1
                continue
            box = det.get("box")
            if not isinstance(box, dict):
                continue
            try:
                bx, by, bw, bh = float(box["x"]), float(box["y"]), float(box["w"]), float(box["h"])
                conf = float(det.get("confidence", 0.0))
            except Exception:
                continue
            if bx < 0 or by < 0 or bx >= 1 or by >= 1 or bw <= 0 or bh <= 0:
                continue
            if conf < 0 or conf > 1:
                continue
            detections.append(
                {
                    "classLabel": cls,
                    "confidence": conf,
                    "box": {"x": bx, "y": by, "w": min(bw, 1.0 - bx), "h": min(bh, 1.0 - by)},
                }
            )

        track_list = list(self._tracks.values())
        predicted = {t["trackId"]: _predict_box(t) for t in track_list}

        candidates: List[Tuple[float, str, int]] = []
        for trk in track_list:
            pred = predicted[trk["trackId"]]
            for idx, det in enumerate(detections):
                if det["classLabel"] != trk["entityClass"]:
                    continue
                iou = compute_iou(pred, det["box"])
                if iou >= self.iou_threshold:
                    candidates.append((iou, trk["trackId"], idx))
        candidates.sort(key=lambda item: item[0], reverse=True)

        matched_tracks = set()
        matched_dets = set()
        for _, track_id, det_idx in candidates:
            if track_id in matched_tracks or det_idx in matched_dets:
                continue
            trk = self._tracks[track_id]
            det = detections[det_idx]
            delta = max(1, frame_id - int(trk["lastFrameId"]))
            obs_dx = (det["box"]["x"] - trk["box"]["x"]) / delta
            obs_dy = (det["box"]["y"] - trk["box"]["y"]) / delta
            trk["velocityDx"] = 0.6 * trk["velocityDx"] + 0.4 * obs_dx
            trk["velocityDy"] = 0.6 * trk["velocityDy"] + 0.4 * obs_dy
            trk["box"] = dict(det["box"])
            trk["confidence"] = det["confidence"]
            trk["lastFrameId"] = frame_id
            trk["missedFrames"] = 0
            cx, cy = _box_centroid(det["box"])
            self._push_point(trk, {"frameId": frame_id, "x": cx, "y": cy, "monotonicMs": monotonic_ms})
            matched_tracks.add(track_id)
            matched_dets.add(det_idx)

        expired: List[Dict[str, Any]] = []
        for trk in track_list:
            tid = trk["trackId"]
            if tid in matched_tracks:
                continue
            trk["missedFrames"] += 1
            if trk["missedFrames"] > self.max_missed_frames:
                expired.append(_snapshot(trk))
                del self._tracks[tid]

        for idx, det in enumerate(detections):
            if idx in matched_dets or len(self._tracks) >= self.max_active_tracks:
                continue
            cls = det["classLabel"]
            if cls == "person":
                self._person_seq += 1
                seq = self._person_seq
                temp_label = f"Person {seq:02d}"
                track_id = f"trk_{self.session_id}_p{seq}"
            else:
                self._object_seq += 1
                seq = self._object_seq
                temp_label = f"Object {seq:02d}"
                track_id = f"trk_{self.session_id}_o{seq}"

            cx, cy = _box_centroid(det["box"])
            self._tracks[track_id] = {
                "trackId": track_id,
                "sessionId": self.session_id,
                "tempLabel": temp_label,
                "entityClass": cls,
                "firstFrameId": frame_id,
                "lastFrameId": frame_id,
                "box": dict(det["box"]),
                "confidence": det["confidence"],
                "velocityDx": 0.0,
                "velocityDy": 0.0,
                "missedFrames": 0,
                "trajectory": [{"frameId": frame_id, "x": cx, "y": cy, "monotonicMs": monotonic_ms}],
            }

        return {
            "sessionId": self.session_id,
            "activeTracks": self.get_active_tracks(),
            "expiredTracks": expired,
            "droppedProhibitedCount": dropped_prohibited,
        }

    def get_active_tracks(self) -> List[Dict[str, Any]]:
        return [_snapshot(t) for t in self._tracks.values()]

    def end_session(self) -> List[Dict[str, Any]]:
        expired = self.get_active_tracks()
        self._tracks.clear()
        self._closed = True
        return expired
