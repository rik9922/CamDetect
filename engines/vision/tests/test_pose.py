from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from uvi_vision.pose import (
    NON_MEDICAL_POSTURE_DISCLAIMER,
    PostureTemporalSmoother,
    analyze_pose_posture,
)


def kp(name: str, x: float, y: float, visibility: float = 0.95) -> dict:
    return {"name": name, "x": x, "y": y, "visibility": visibility}


class TestPosePosture(unittest.TestCase):
    def test_classifies_postures_with_disclaimers_and_occlusion(self) -> None:
        standing = {
            "keypoints": [
                kp("left_shoulder", 0.44, 0.25),
                kp("right_shoulder", 0.56, 0.25),
                kp("left_hip", 0.45, 0.50),
                kp("right_hip", 0.55, 0.50),
                kp("left_knee", 0.45, 0.72),
                kp("left_ankle", 0.45, 0.92),
            ]
        }
        s_obs = analyze_pose_posture(standing)
        self.assertEqual(s_obs["posture"], "standing-like")
        self.assertEqual(s_obs["nonMedicalDisclaimer"], NON_MEDICAL_POSTURE_DISCLAIMER)

        sitting = {
            "keypoints": [
                kp("left_shoulder", 0.44, 0.28),
                kp("left_hip", 0.44, 0.55),
                kp("left_knee", 0.64, 0.56),
                kp("left_ankle", 0.64, 0.80),
            ]
        }
        self.assertEqual(analyze_pose_posture(sitting)["posture"], "sitting-like")

        leaning = {
            "keypoints": [
                kp("left_shoulder", 0.64, 0.34),
                kp("left_hip", 0.45, 0.55),
                kp("left_knee", 0.45, 0.75),
                kp("left_ankle", 0.45, 0.93),
            ]
        }
        self.assertEqual(analyze_pose_posture(leaning)["posture"], "leaning-or-bent")

        lying = {
            "keypoints": [
                kp("left_shoulder", 0.25, 0.78),
                kp("left_hip", 0.56, 0.80),
            ]
        }
        l_obs = analyze_pose_posture(lying)
        self.assertEqual(l_obs["posture"], "lying-or-floor-level")
        self.assertIn("cannot confirm a fall", l_obs["uncertainty"])

        occluded = {
            "keypoints": [
                kp("left_shoulder", 0.45, 0.25, 0.9),
                kp("left_hip", 0.46, 0.52, 0.9),
                kp("left_knee", 0.46, 0.72, 0.2),
            ]
        }
        o_obs = analyze_pose_posture(occluded)
        self.assertEqual(o_obs["posture"], "unknown")
        self.assertEqual(o_obs["occludedJoints"], ["left_knee"])

        with self.assertRaises(ValueError):
            analyze_pose_posture({"keypoints": []})

    def test_temporal_smoother(self) -> None:
        standing = {
            "keypoints": [
                kp("left_shoulder", 0.44, 0.25),
                kp("left_hip", 0.45, 0.50),
                kp("left_knee", 0.45, 0.72),
                kp("left_ankle", 0.45, 0.92),
            ]
        }
        sm = PostureTemporalSmoother({"debounceFrames": 3})
        self.assertFalse(sm.update(standing)["stabilized"])
        self.assertFalse(sm.update(standing)["stabilized"])
        s3 = sm.update(standing)
        self.assertTrue(s3["stabilized"])
        self.assertEqual(s3["posture"], "standing-like")
        sm.reset()
        self.assertEqual(sm.update(standing)["holdFrames"], 1)


if __name__ == "__main__":
    unittest.main()
