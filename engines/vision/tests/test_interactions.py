from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from uvi_vision.interactions import (
    PROXIMITY_UNCERTAINTY_NOTE,
    ObjectInteractionMonitor,
    point_to_box_distance_norm,
)


def hand_at(x: float, y: float, handedness: str = "Right") -> dict:
    return {"handedness": handedness, "landmarks": [{"x": x, "y": y, "z": 0.0} for _ in range(21)]}


class TestObjectInteractions(unittest.TestCase):
    def test_distance_and_temporal_proximity(self) -> None:
        box = {"x": 0.4, "y": 0.4, "w": 0.2, "h": 0.2}
        self.assertEqual(point_to_box_distance_norm({"x": 0.5, "y": 0.5}, box), 0.0)
        self.assertAlmostEqual(point_to_box_distance_norm({"x": 0.7, "y": 0.5}, box), 0.1, places=5)

        zone = {
            "id": "desk",
            "name": "Desk",
            "polygon": [{"x": 0.3, "y": 0.3}, {"x": 0.7, "y": 0.3}, {"x": 0.7, "y": 0.7}, {"x": 0.3, "y": 0.7}],
        }
        mon = ObjectInteractionMonitor([zone], proximity_threshold_norm=0.08, min_hold_ms=300)
        cup = {"trackId": "o1", "tempLabel": "Object 01", "entityClass": "cup", "box": {"x": 0.4, "y": 0.4, "w": 0.1, "h": 0.1}}
        person = {"trackId": "p1", "tempLabel": "Person 01", "entityClass": "person", "box": {"x": 0.4, "y": 0.4, "w": 0.2, "h": 0.4}}

        r1 = mon.evaluate([cup, person], [hand_at(0.52, 0.45)], frame_id=1, now_ms=0)
        self.assertEqual(len(r1["objectZoneOccupancy"]), 1)
        self.assertEqual(r1["objectZoneOccupancy"][0]["status"], "entered")
        self.assertFalse(r1["proximities"][0]["near"])
        self.assertEqual(r1["proximities"][0]["uncertainty"], PROXIMITY_UNCERTAINTY_NOTE)

        r2 = mon.evaluate([cup, person], [hand_at(0.52, 0.45)], frame_id=2, now_ms=350)
        self.assertEqual(r2["objectZoneOccupancy"][0]["status"], "dwelling")
        self.assertTrue(r2["proximities"][0]["near"])

        r3 = mon.evaluate([], [], frame_id=3, now_ms=600)
        self.assertEqual(r3["objectZoneOccupancy"][0]["status"], "exited")
        mon.reset()


if __name__ == "__main__":
    unittest.main()
