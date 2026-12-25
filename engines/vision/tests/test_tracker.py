from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from uvi_vision.tracker import AnonymousSessionTracker


def _frame(session_id: str, frame_id: int) -> dict:
    return {
        "sessionId": session_id,
        "sourceId": "replay-synthetic",
        "frameId": frame_id,
        "width": 1280,
        "height": 720,
        "capturedAtUtc": "2026-12-25T11:00:00.000Z",
        "monotonicMs": float(frame_id * 100),
    }


class TestAnonymousSessionTracker(unittest.TestCase):
    def test_tracks_person_and_object_rejects_prohibited_and_no_biometrics(self) -> None:
        trk = AnonymousSessionTracker("sess-1", "replay-synthetic")
        r1 = trk.update(
            _frame("sess-1", 1),
            [
                {"classLabel": "person", "confidence": 0.9, "box": {"x": 0.1, "y": 0.2, "w": 0.2, "h": 0.4}},
                {"classLabel": "cup", "confidence": 0.8, "box": {"x": 0.6, "y": 0.5, "w": 0.1, "h": 0.15}},
                {"classLabel": "smiling", "confidence": 0.99, "box": {"x": 0.1, "y": 0.2, "w": 0.1, "h": 0.1}},
            ],
        )
        self.assertEqual(r1["droppedProhibitedCount"], 1)
        labels = [t["tempLabel"] for t in r1["activeTracks"]]
        self.assertEqual(labels, ["Person 01", "Object 01"])
        for t in r1["activeTracks"]:
            self.assertTrue(t["expiresOnSessionEnd"])
            self.assertNotIn("faceEmbedding", t)
            self.assertNotIn("identityName", t)

        r2 = trk.update(
            _frame("sess-1", 2),
            [
                {"classLabel": "person", "confidence": 0.91, "box": {"x": 0.12, "y": 0.2, "w": 0.2, "h": 0.4}},
                {"classLabel": "cup", "confidence": 0.82, "box": {"x": 0.6, "y": 0.5, "w": 0.1, "h": 0.15}},
            ],
        )
        self.assertEqual([t["tempLabel"] for t in r2["activeTracks"]], ["Person 01", "Object 01"])
        self.assertEqual(len(r2["activeTracks"][0]["trajectory"]), 2)

    def test_occlusion_recovery_expiry_and_bounded_trajectory(self) -> None:
        trk = AnonymousSessionTracker("sess-occ", "cam-1", max_missed_frames=2, max_trajectory_points=5)
        for f in range(1, 10):
            trk.update(
                _frame("sess-occ", f),
                [{"classLabel": "person", "confidence": 0.9, "box": {"x": 0.2, "y": 0.2, "w": 0.2, "h": 0.4}}],
            )
        self.assertEqual(len(trk.get_active_tracks()[0]["trajectory"]), 5)

        self.assertEqual(len(trk.update(_frame("sess-occ", 10), [])["activeTracks"]), 1)
        self.assertEqual(len(trk.update(_frame("sess-occ", 11), [])["activeTracks"]), 1)
        exp = trk.update(_frame("sess-occ", 12), [])
        self.assertEqual(len(exp["expiredTracks"]), 1)
        self.assertEqual(len(exp["activeTracks"]), 0)

    def test_session_isolation_and_end_session(self) -> None:
        t1 = AnonymousSessionTracker("s-1", "cam-1")
        t2 = AnonymousSessionTracker("s-2", "cam-2")
        t1.update(_frame("s-1", 1), [{"classLabel": "person", "confidence": 0.9, "box": {"x": 0.1, "y": 0.1, "w": 0.2, "h": 0.3}}])
        with self.assertRaises(ValueError):
            t1.update(_frame("s-2", 1), [])
        r2 = t2.update(_frame("s-2", 1), [{"classLabel": "person", "confidence": 0.9, "box": {"x": 0.2, "y": 0.2, "w": 0.2, "h": 0.3}}])
        self.assertEqual(r2["activeTracks"][0]["tempLabel"], "Person 01")

        ended = t1.end_session()
        self.assertEqual(len(ended), 1)
        self.assertEqual(len(t1.get_active_tracks()), 0)
        with self.assertRaises(RuntimeError):
            t1.update(_frame("s-1", 2), [])


if __name__ == "__main__":
    unittest.main()
