#!/usr/bin/env python3
"""Isolated UVI Python vision worker speaking bounded JSON-lines over stdio (P03/P05)."""
from datetime import datetime, timezone
import json
import math
import sys
import time
from typing import Any, Dict, Optional, Tuple

from uvi_vision.detector import OnnxObjectDetector
from uvi_vision.hands import GestureTemporalSmoother
from uvi_vision.health import get_vision_capabilities
from uvi_vision.interactions import ObjectInteractionMonitor
from uvi_vision.motion import ZoneActivityMonitor, analyze_track_motion
from uvi_vision.pose import PostureTemporalSmoother
from uvi_vision.tracker import AnonymousSessionTracker

_DETECTOR = OnnxObjectDetector()
_TRACKERS: Dict[str, AnonymousSessionTracker] = {}
_HAND_SMOOTHER = GestureTemporalSmoother()
_POSE_SMOOTHER = PostureTemporalSmoother()

MAX_LINE_BYTES = 65_536
FORBIDDEN_KEYS = {
    "framebytes",
    "imagebase64",
    "rawframe",
    "videoblob",
    "dataurl",
    "pixelbuffer",
}


def _find_forbidden_media(value: Any, path: str = "msg") -> Optional[str]:
    """Recursively reject embedded raw frame/image/video keys or data URLs (FRM-004)."""
    if isinstance(value, str):
        lowered = value.lower()
        if lowered.startswith("data:image/") or lowered.startswith("data:video/"):
            return f"{path}: embedded media data URL is forbidden in stdio IPC (FRM-004)."
        return None
    if isinstance(value, list):
        for idx, item in enumerate(value):
            hit = _find_forbidden_media(item, f"{path}[{idx}]")
            if hit:
                return hit
        return None
    if isinstance(value, dict):
        for k, v in value.items():
            key_str = str(k)
            if key_str.lower() in FORBIDDEN_KEYS:
                return f"{path}.{key_str}: forbidden raw media key '{key_str}' in stdio IPC message (FRM-004)."
            hit = _find_forbidden_media(v, f"{path}.{key_str}")
            if hit:
                return hit
    return None


def _validate_iso_timestamp(value: Any) -> bool:
    if not isinstance(value, str) or not value.strip():
        return False
    candidate = value.strip()
    if candidate.endswith("Z"):
        candidate = candidate[:-1] + "+00:00"
    try:
        datetime.fromisoformat(candidate)
        return True
    except ValueError:
        return False


def _is_positive_int(value: Any) -> bool:
    return isinstance(value, int) and not isinstance(value, bool) and value > 0


def _validate_analyze_meta_payload(payload: Any) -> Optional[str]:
    if not isinstance(payload, dict):
        return "analyze_meta payload must be a JSON object."
    for key in ("sessionId", "sourceId"):
        val = payload.get(key)
        if not isinstance(val, str) or not val.strip():
            return f"analyze_meta payload.{key} must be a non-empty string."
    for key in ("frameId", "width", "height"):
        if not _is_positive_int(payload.get(key)):
            return f"analyze_meta payload.{key} must be a positive integer."
    mono = payload.get("monotonicMs")
    if isinstance(mono, bool) or not isinstance(mono, (int, float)) or not math.isfinite(mono) or mono < 0:
        return "analyze_meta payload.monotonicMs must be a finite non-negative number."
    if not _validate_iso_timestamp(payload.get("capturedAtUtc")):
        return "analyze_meta payload.capturedAtUtc must be a valid ISO timestamp."
    return None


def handle_message(msg: Dict[str, Any]) -> Tuple[Dict[str, Any], bool]:
    """Handle one IPC request. Returns (response_dict, should_exit)."""
    req_id = msg.get("id")
    cmd = msg.get("cmd")

    forbidden = _find_forbidden_media(msg)
    if forbidden:
        return ({"id": req_id, "ok": False, "error": forbidden}, False)

    if cmd == "ping":
        return ({"id": req_id, "ok": True, "result": {"status": "pong"}}, False)
    if cmd == "capabilities":
        return ({"id": req_id, "ok": True, "result": get_vision_capabilities()}, False)
    if cmd == "detect_status":
        return ({"id": req_id, "ok": True, "result": _DETECTOR.get_status()}, False)
    if cmd == "track_step":
        payload = msg.get("payload")
        if not isinstance(payload, dict):
            return ({"id": req_id, "ok": False, "error": "track_step payload must be a JSON object."}, False)
        frame = payload.get("frame")
        dets = payload.get("detections")
        err = _validate_analyze_meta_payload(frame)
        if err:
            return ({"id": req_id, "ok": False, "error": err}, False)
        if not isinstance(dets, list):
            return ({"id": req_id, "ok": False, "error": "track_step payload.detections must be a list."}, False)
        sess_id = frame["sessionId"]
        src_id = frame["sourceId"]
        tracker = _TRACKERS.get(sess_id)
        if tracker is None or tracker.is_closed():
            tracker = AnonymousSessionTracker(session_id=sess_id, source_id=src_id)
            _TRACKERS[sess_id] = tracker
        res = tracker.update(frame, dets)
        return ({"id": req_id, "ok": True, "result": res}, False)
    if cmd == "track_end_session":
        payload = msg.get("payload")
        sess_id = payload.get("sessionId") if isinstance(payload, dict) else None
        if not isinstance(sess_id, str) or not sess_id.strip():
            return ({"id": req_id, "ok": False, "error": "track_end_session payload.sessionId is required."}, False)
        tracker = _TRACKERS.pop(sess_id, None)
        expired_count = len(tracker.end_session()) if tracker is not None else 0
        return ({"id": req_id, "ok": True, "result": {"sessionId": sess_id, "expiredCount": expired_count}}, False)
    if cmd == "hand_analyze":
        payload = msg.get("payload")
        if not isinstance(payload, dict) or "hand" not in payload:
            return ({"id": req_id, "ok": False, "error": "hand_analyze payload.hand is required."}, False)
        now_ms = float(payload.get("nowMs", time.monotonic() * 1000.0))
        cfg = payload.get("config")
        if isinstance(cfg, dict):
            _HAND_SMOOTHER.update_config(cfg)
        try:
            res = _HAND_SMOOTHER.update(payload["hand"], now_ms)
            return ({"id": req_id, "ok": True, "result": res}, False)
        except Exception as exc:
            return ({"id": req_id, "ok": False, "error": str(exc)}, False)
    if cmd == "hand_reset":
        _HAND_SMOOTHER.reset()
        return ({"id": req_id, "ok": True, "result": {"status": "reset"}}, False)
    if cmd == "pose_analyze":
        payload = msg.get("payload")
        if not isinstance(payload, dict) or "pose" not in payload:
            return ({"id": req_id, "ok": False, "error": "pose_analyze payload.pose is required."}, False)
        cfg = payload.get("config")
        if isinstance(cfg, dict):
            _POSE_SMOOTHER.update_config(cfg)
        try:
            res = _POSE_SMOOTHER.update(payload["pose"])
            return ({"id": req_id, "ok": True, "result": res}, False)
        except Exception as exc:
            return ({"id": req_id, "ok": False, "error": str(exc)}, False)
    if cmd == "pose_reset":
        _POSE_SMOOTHER.reset()
        return ({"id": req_id, "ok": True, "result": {"status": "reset"}}, False)
    if cmd == "motion_evaluate":
        payload = msg.get("payload")
        if not isinstance(payload, dict) or not isinstance(payload.get("tracks"), list):
            return ({"id": req_id, "ok": False, "error": "motion_evaluate payload.tracks list is required."}, False)
        tracks = payload["tracks"]
        zones = payload.get("zones") if isinstance(payload.get("zones"), list) else []
        cal = payload.get("calibration") if isinstance(payload.get("calibration"), dict) else None
        frame_id = int(payload.get("frameId", 1))
        now_ms = float(payload.get("nowMs", 0.0))
        motions = [analyze_track_motion(t, calibration=cal) for t in tracks if isinstance(t, dict)]
        mon = ZoneActivityMonitor(zones)
        zres = mon.evaluate(tracks, frame_id=frame_id, now_ms=now_ms)
        return ({"id": req_id, "ok": True, "result": {"motions": motions, **zres}}, False)
    if cmd == "interactions_evaluate":
        payload = msg.get("payload")
        if not isinstance(payload, dict) or not isinstance(payload.get("objectTracks"), list):
            return ({"id": req_id, "ok": False, "error": "interactions_evaluate payload.objectTracks list is required."}, False)
        mon = ObjectInteractionMonitor(
            zones=payload.get("zones") if isinstance(payload.get("zones"), list) else [],
            proximity_threshold_norm=float(payload.get("proximityThresholdNorm", 0.08)),
            min_hold_ms=float(payload.get("minHoldMs", 0.0)),
        )
        res = mon.evaluate(
            object_tracks=payload["objectTracks"],
            hands=payload.get("hands") if isinstance(payload.get("hands"), list) else [],
            frame_id=int(payload.get("frameId", 1)),
            now_ms=float(payload.get("nowMs", 0.0)),
        )
        return ({"id": req_id, "ok": True, "result": res}, False)
    if cmd == "analyze_meta":
        started = time.perf_counter()
        payload = msg.get("payload")
        err = _validate_analyze_meta_payload(payload)
        if err:
            return ({"id": req_id, "ok": False, "error": err}, False)
        elapsed_ms = round((time.perf_counter() - started) * 1000.0, 4)
        return (
            {
                "id": req_id,
                "ok": True,
                "result": {
                    "frameId": payload["frameId"],
                    "sessionId": payload["sessionId"],
                    "processedAtUtc": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
                    "elapsedMs": elapsed_ms,
                    "detections": [],
                    "modelsLoaded": False,
                },
            },
            False,
        )
    if cmd == "shutdown":
        return ({"id": req_id, "ok": True, "result": {"status": "stopping"}}, True)

    return ({"id": req_id, "ok": False, "error": f"Unknown command: {cmd!r}"}, False)


def main() -> None:
    for raw_line in sys.stdin.buffer:
        if len(raw_line) > MAX_LINE_BYTES:
            resp = {"id": None, "ok": False, "error": "IPC line exceeds max 65536 bytes."}
            sys.stdout.write(json.dumps(resp) + "\n")
            sys.stdout.flush()
            continue

        line = raw_line.decode("utf-8", errors="replace").strip()
        if not line:
            continue

        try:
            msg = json.loads(line)
            if not isinstance(msg, dict):
                raise ValueError("Expected JSON object")
        except Exception as exc:
            resp = {"id": None, "ok": False, "error": f"Malformed JSON IPC: {exc}"}
            sys.stdout.write(json.dumps(resp) + "\n")
            sys.stdout.flush()
            continue

        resp, should_exit = handle_message(msg)
        sys.stdout.write(json.dumps(resp) + "\n")
        sys.stdout.flush()
        if should_exit:
            break


if __name__ == "__main__":
    main()
