import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from uvi_vision.health import get_vision_capabilities


class TestVisionHealth(unittest.TestCase):
    def test_reports_honest_capabilities_without_approved_models(self) -> None:
        caps = get_vision_capabilities()
        self.assertEqual(caps["engine"], "uvi-vision")
        self.assertEqual(caps["phase"], "P13")
        self.assertFalse(caps["raw_video_saved_by_default"])
        self.assertEqual(caps["approved_models_count"], 0)
        self.assertIn("packages", caps)
        self.assertIn("onnxruntime_providers", caps)
        for pkg in ("numpy", "cv2", "onnxruntime", "mediapipe"):
            self.assertIn(pkg, caps["packages"])
            self.assertIsInstance(caps["packages"][pkg]["installed"], bool)


if __name__ == "__main__":
    unittest.main()
