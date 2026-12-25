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

        resp_det, stop_det = handle_message({"id": "2b", "cmd": "detect_status"})
        self.assertTrue(resp_det["ok"])
        self.assertEqual(resp_det["result"]["status"], "model_unavailable")
        self.assertFalse(resp_det["result"]["modelLoaded"])
        self.assertFalse(stop_det)

        resp3, stop3 = handle_message({"id": "3", "cmd": "shutdown"})
        self.assertTrue(resp3["ok"])
        self.assertTrue(stop3)

    def test_rejects_unknown_command_and_nested_raw_media(self) -> None:
        bad_cmd, _ = handle_message({"id": "4", "cmd": "shell_exec"})
        self.assertFalse(bad_cmd["ok"])

        bad_frame, _ = handle_message({"id": "5", "cmd": "ping", "imageBase64": "AAAA"})
        self.assertFalse(bad_frame["ok"])
        self.assertIn("FRM-004", bad_frame["error"])

        nested_key, _ = handle_message(
            {"id": "6", "cmd": "analyze_meta", "payload": {"meta": [{"pixelBuffer": "123"}]}}
        )
        self.assertFalse(nested_key["ok"])
        self.assertIn("FRM-004", nested_key["error"])

        nested_data_url, _ = handle_message(
            {"id": "7", "cmd": "analyze_meta", "payload": {"preview": "data:image/png;base64,AAA"}}
        )
        self.assertFalse(nested_data_url["ok"])
        self.assertIn("FRM-004", nested_data_url["error"])

    def test_analyze_meta_valid_and_malformed(self) -> None:
        ok_resp, should_exit = handle_message(
            {
                "id": "8",
                "cmd": "analyze_meta",
                "payload": {
                    "sessionId": "sess-1",
                    "sourceId": "replay-synthetic",
                    "frameId": 1,
                    "width": 1280,
                    "height": 720,
                    "capturedAtUtc": "2026-12-25T11:00:00.000Z",
                    "monotonicMs": 100.5,
                },
            }
        )
        self.assertTrue(ok_resp["ok"])
        self.assertFalse(should_exit)
        self.assertEqual(ok_resp["result"]["frameId"], 1)
        self.assertEqual(ok_resp["result"]["sessionId"], "sess-1")
        self.assertEqual(ok_resp["result"]["detections"], [])
        self.assertFalse(ok_resp["result"]["modelsLoaded"])
        self.assertGreaterEqual(ok_resp["result"]["elapsedMs"], 0.0)

        for bad_payload in (
            None,
            [],
            {
                "sessionId": "sess-1",
                "sourceId": "replay-synthetic",
                "frameId": 0,
                "width": 1280,
                "height": 720,
                "capturedAtUtc": "2026-12-25T11:00:00.000Z",
                "monotonicMs": 10.0,
            },
            {
                "sessionId": "sess-1",
                "sourceId": "replay-synthetic",
                "frameId": 2,
                "width": 1280,
                "height": 720,
                "capturedAtUtc": "not-a-timestamp",
                "monotonicMs": 10.0,
            },
            {
                "sessionId": "sess-1",
                "sourceId": "replay-synthetic",
                "frameId": 2,
                "width": 1280,
                "height": 720,
                "capturedAtUtc": "2026-12-25T11:00:00.000Z",
                "monotonicMs": -5,
            },
        ):
            bad_resp, _ = handle_message({"id": "9", "cmd": "analyze_meta", "payload": bad_payload})
            self.assertFalse(bad_resp["ok"])

    def test_track_step_and_end_session(self) -> None:
        r1, _ = handle_message(
            {
                "id": "10",
                "cmd": "track_step",
                "payload": {
                    "frame": {
                        "sessionId": "ws-trk-1",
                        "sourceId": "replay-synthetic",
                        "frameId": 1,
                        "width": 1280,
                        "height": 720,
                        "capturedAtUtc": "2026-12-25T11:00:00.000Z",
                        "monotonicMs": 100.0,
                    },
                    "detections": [
                        {"classLabel": "person", "confidence": 0.9, "box": {"x": 0.1, "y": 0.2, "w": 0.2, "h": 0.4}}
                    ],
                },
            }
        )
        self.assertTrue(r1["ok"])
        self.assertEqual(r1["result"]["activeTracks"][0]["tempLabel"], "Person 01")

        end_r, _ = handle_message({"id": "11", "cmd": "track_end_session", "payload": {"sessionId": "ws-trk-1"}})
        self.assertTrue(end_r["ok"])
        self.assertEqual(end_r["result"]["expiredCount"], 1)

    def test_hand_analyze_and_reset(self) -> None:
        pts = [{"x": 0.5, "y": 0.5, "z": 0.0} for _ in range(21)]
        bad, _ = handle_message({"id": "12", "cmd": "hand_analyze", "payload": {"hand": {"handedness": "Right", "landmarks": pts[:5]}}})
        self.assertFalse(bad["ok"])

        ok, _ = handle_message(
            {"id": "13", "cmd": "hand_analyze", "payload": {"hand": {"handedness": "Right", "landmarks": pts}, "nowMs": 100.0}}
        )
        self.assertTrue(ok["ok"])
        self.assertEqual(ok["result"]["handedness"], "Right")

        rst, _ = handle_message({"id": "14", "cmd": "hand_reset"})
        self.assertTrue(rst["ok"])
        self.assertEqual(rst["result"]["status"], "reset")

    def test_pose_analyze_and_reset(self) -> None:
        bad, _ = handle_message({"id": "15", "cmd": "pose_analyze", "payload": {"pose": {"keypoints": []}}})
        self.assertFalse(bad["ok"])

        pose = {
            "keypoints": [
                {"name": "left_shoulder", "x": 0.45, "y": 0.25, "visibility": 0.9},
                {"name": "left_hip", "x": 0.45, "y": 0.50, "visibility": 0.9},
                {"name": "left_knee", "x": 0.45, "y": 0.72, "visibility": 0.9},
                {"name": "left_ankle", "x": 0.45, "y": 0.92, "visibility": 0.9},
            ]
        }
        ok, _ = handle_message({"id": "16", "cmd": "pose_analyze", "payload": {"pose": pose}})
        self.assertTrue(ok["ok"])
        self.assertEqual(ok["result"]["posture"], "standing-like")

        rst, _ = handle_message({"id": "17", "cmd": "pose_reset"})
        self.assertTrue(rst["ok"])
        self.assertEqual(rst["result"]["status"], "reset")

    def test_motion_evaluate(self) -> None:
        res, _ = handle_message(
            {
                "id": "18",
                "cmd": "motion_evaluate",
                "payload": {
                    "tracks": [
                        {
                            "trackId": "t1",
                            "tempLabel": "Person 01",
                            "trajectory": [
                                {"frameId": 1, "x": 0.2, "y": 0.3, "monotonicMs": 0},
                                {"frameId": 2, "x": 0.4, "y": 0.3, "monotonicMs": 1000},
                            ],
                        }
                    ],
                    "zones": [
                        {
                            "id": "z1",
                            "name": "Entry",
                            "polygon": [{"x": 0.1, "y": 0.1}, {"x": 0.6, "y": 0.1}, {"x": 0.6, "y": 0.6}, {"x": 0.1, "y": 0.6}],
                        }
                    ],
                    "frameId": 2,
                    "nowMs": 1000,
                },
            }
        )
        self.assertTrue(res["ok"])
        self.assertEqual(res["result"]["motions"][0]["direction"], "right")
        self.assertIsNone(res["result"]["motions"][0]["physicalSpeedMetersPerSec"])
        self.assertEqual(res["result"]["occupancyByZone"]["z1"], ["Person 01"])

    def test_interactions_evaluate(self) -> None:
        res, _ = handle_message(
            {
                "id": "19",
                "cmd": "interactions_evaluate",
                "payload": {
                    "objectTracks": [
                        {"trackId": "o1", "tempLabel": "Object 01", "entityClass": "cup", "box": {"x": 0.4, "y": 0.4, "w": 0.1, "h": 0.1}}
                    ],
                    "hands": [{"handedness": "Right", "landmarks": [{"x": 0.51, "y": 0.45, "z": 0.0} for _ in range(21)]}],
                    "minHoldMs": 0,
                },
            }
        )
        self.assertTrue(res["ok"])
        self.assertTrue(res["result"]["proximities"][0]["near"])


if __name__ == "__main__":
    unittest.main()
