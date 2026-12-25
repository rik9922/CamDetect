#!/usr/bin/env python3
"""Isolated UVI Python vision worker speaking bounded JSON-lines over stdio (P03)."""
import json
import sys
from typing import Any, Dict, Tuple

from uvi_vision.health import get_vision_capabilities

MAX_LINE_BYTES = 65_536
FORBIDDEN_KEYS = {"framebytes", "imagebase64", "rawframe", "videoblob", "pixelbuffer"}


def handle_message(msg: Dict[str, Any]) -> Tuple[Dict[str, Any], bool]:
    """Handle one IPC request. Returns (response_dict, should_exit)."""
    req_id = msg.get("id")
    cmd = msg.get("cmd")

    for k in msg.keys():
        if str(k).lower() in FORBIDDEN_KEYS:
            return (
                {
                    "id": req_id,
                    "ok": False,
                    "error": f"Forbidden raw media key '{k}' in stdio IPC message (FRM-004).",
                },
                False,
            )

    if cmd == "ping":
        return ({"id": req_id, "ok": True, "result": {"status": "pong"}}, False)
    if cmd == "capabilities":
        return ({"id": req_id, "ok": True, "result": get_vision_capabilities()}, False)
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
