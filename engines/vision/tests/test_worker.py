import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from uvi_vision.worker import handle_message


class TestVisionWorker(unittest.TestCase):
    def test_ping_capabilities_and_shutdown(self) -> None:
        resp, stop = handle_message({"id": "1", "cmd": "ping"})
        self.assertTrue(resp["ok"])
        self.assertEqual(resp["result"]["status"], "pong")
        self.assertFalse(stop)

        resp2, stop2 = handle_message({"id": "2", "cmd": "capabilities"})
        self.assertTrue(resp2["ok"])
        self.assertEqual(resp2["result"]["engine"], "uvi-vision")
        self.assertFalse(stop2)

        resp3, stop3 = handle_message({"id": "3", "cmd": "shutdown"})
        self.assertTrue(resp3["ok"])
        self.assertTrue(stop3)

    def test_rejects_unknown_command_and_raw_media_keys(self) -> None:
        bad_cmd, _ = handle_message({"id": "4", "cmd": "shell_exec"})
        self.assertFalse(bad_cmd["ok"])

        bad_frame, _ = handle_message({"id": "5", "cmd": "ping", "imageBase64": "AAAA"})
        self.assertFalse(bad_frame["ok"])
        self.assertIn("FRM-004", bad_frame["error"])


if __name__ == "__main__":
    unittest.main()
