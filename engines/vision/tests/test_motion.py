from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from uvi_vision.motion import ZoneActivityMonitor, analyze_track_motion, is_point_in_polygon


class TestMotionAndZones(unittest.TestCase):
    def test_point_in_polygon_and_motion_calibration(self) -> None:
        sq = [{"x": 0.2, "y": 0.2}, {"x": 0.6, "y": 0.2}, {"x": 0.6, "y": 0.6}, {"x": 0.2, "y": 0.6}]
        self.assertTrue(is_point_in_polygon({"x": 0.4, "y": 0.4}, sq))
        self.assertFalse(is_point_in_polygon({"x": 0.1, "y": 0.4}, sq))
        self.assertTrue(is_point_in_polygon({"x": 0.2, "y": 0.4}, sq))

        trk = {
            "trackId": "t1",
            "tempLabel": "Person 01",
            "trajectory": [
                {"frameId": 1, "x": 0.2, "y": 0.3, "monotonicMs": 0},
                {"frameId": 2, "x": 0.4, "y": 0.3, "monotonicMs": 1000},
            ],
        }
        uncal = analyze_track_motion(trk)
        self.assertEqual(uncal["direction"], "right")
        self.assertFalse(uncal["calibrated"])
        self.assertIsNone(uncal["physicalSpeedMetersPerSec"])

        cal = analyze_track_motion(trk, calibration={"frameWidthMeters": 5.0, "frameHeightMeters": 3.0})
        self.assertTrue(cal["calibrated"])
        self.assertAlmostEqual(cal["physicalDistanceMeters"], 1.0, places=4)
        self.assertAlmostEqual(cal["physicalSpeedMetersPerSec"], 1.0, places=4)

    def test_zone_activity_monitor_transitions(self) -> None:
        zone = {
            "id": "z1",
            "sourceId": "cam-1",
            "name": "Entry",
            "polygon": [{"x": 0.2, "y": 0.2}, {"x": 0.6, "y": 0.2}, {"x": 0.6, "y": 0.6}, {"x": 0.2, "y": 0.6}],
        }
        mon = ZoneActivityMonitor([zone])
        r1 = mon.evaluate([{"trackId": "t1", "tempLabel": "Person 01", "trajectory": [{"frameId": 1, "x": 0.3, "y": 0.3, "monotonicMs": 0}]}], 1, 0)
        self.assertEqual(r1["transitions"][0]["transition"], "entered")
        r2 = mon.evaluate([{"trackId": "t1", "tempLabel": "Person 01", "trajectory": [{"frameId": 2, "x": 0.35, "y": 0.35, "monotonicMs": 500}]}], 2, 500)
        self.assertEqual(r2["transitions"][0]["transition"], "dwelling")
        self.assertEqual(r2["transitions"][0]["dwellMs"], 500)
        r3 = mon.evaluate([], 3, 1000)
        self.assertEqual(r3["transitions"][0]["transition"], "exited")
        self.assertEqual(r3["occupancyByZone"]["z1"], [])


if __name__ == "__main__":
    unittest.main()
