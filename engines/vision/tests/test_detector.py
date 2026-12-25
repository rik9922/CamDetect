import hashlib
import json
from pathlib import Path
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from uvi_vision.detector import (
    OnnxObjectDetector,
    class_aware_nms,
    compute_iou,
    cv2,
    is_prohibited_label,
    letterbox_image,
    np,
    unmap_box_norm,
    verify_model_manifest_and_weights,
)


class TestDetectorEngine(unittest.TestCase):
    def test_prohibited_label_and_nms(self) -> None:
        self.assertTrue(is_prohibited_label("smiling"))
        self.assertTrue(is_prohibited_label("face_id"))
        self.assertTrue(is_prohibited_label("emotion_happy"))
        self.assertFalse(is_prohibited_label("person"))
        self.assertFalse(is_prohibited_label("laptop"))

        self.assertAlmostEqual(
            compute_iou({"x": 0, "y": 0, "w": 0.5, "h": 0.5}, {"x": 0, "y": 0, "w": 0.5, "h": 0.5}),
            1.0,
        )
        self.assertEqual(
            compute_iou({"x": 0, "y": 0, "w": 0.2, "h": 0.2}, {"x": 0.6, "y": 0.6, "w": 0.2, "h": 0.2}),
            0.0,
        )

        raw = [
            {"classLabel": "person", "confidence": 0.9, "box": {"x": 0.1, "y": 0.1, "w": 0.4, "h": 0.6}},
            {"classLabel": "person", "confidence": 0.7, "box": {"x": 0.11, "y": 0.11, "w": 0.4, "h": 0.6}},
            {"classLabel": "backpack", "confidence": 0.8, "box": {"x": 0.1, "y": 0.1, "w": 0.4, "h": 0.6}},
            {"classLabel": "smiling", "confidence": 0.99, "box": {"x": 0.1, "y": 0.1, "w": 0.2, "h": 0.2}},
        ]
        kept = class_aware_nms(raw, iou_threshold=0.45)
        self.assertEqual([d["classLabel"] for d in kept], ["person", "backpack"])

    def test_manifest_and_sha256_gate(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            weights = Path(tmp) / "fake.onnx"
            weights.write_bytes(b"uvi-test-weights")
            real_sha = hashlib.sha256(b"uvi-test-weights").hexdigest()

            unapproved = Path(tmp) / "unapproved.json"
            unapproved.write_text(
                json.dumps({"approvalStatus": "UNDER_EVALUATION", "expectedSha256": real_sha}),
                encoding="utf-8",
            )
            ok, reason = verify_model_manifest_and_weights(str(unapproved), str(weights))
            self.assertFalse(ok)
            self.assertIn("APPROVED", reason)

            bad_sha = Path(tmp) / "bad_sha.json"
            bad_sha.write_text(
                json.dumps({"approvalStatus": "APPROVED", "expectedSha256": "a" * 64}),
                encoding="utf-8",
            )
            ok2, reason2 = verify_model_manifest_and_weights(str(bad_sha), str(weights))
            self.assertFalse(ok2)
            self.assertIn("SHA-256 mismatch", reason2)

            good = Path(tmp) / "good.json"
            good.write_text(
                json.dumps({"approvalStatus": "APPROVED", "expectedSha256": real_sha}),
                encoding="utf-8",
            )
            ok3, _ = verify_model_manifest_and_weights(str(good), str(weights))
            self.assertTrue(ok3)

    def test_onnx_detector_honest_unavailable_by_default(self) -> None:
        det = OnnxObjectDetector()
        st = det.get_status()
        self.assertEqual(st["status"], "model_unavailable")
        self.assertFalse(st["modelLoaded"])
        self.assertEqual(st["approvedModelsCount"], 0)

        out = det.detect_frame(None)
        self.assertEqual(out["status"], "model_unavailable")
        self.assertFalse(out["modelLoaded"])
        self.assertEqual(out["detections"], [])

    def test_letterbox_and_unmap_roundtrip(self) -> None:
        if np is None or cv2 is None:
            self.skipTest("numpy/cv2 not installed in this Python environment")

        # Use real frame 0 from synthetic_test_clip.mp4 when available
        clip_path = Path(__file__).resolve().parents[3] / "poc" / "poc-b-vision" / "synthetic_test_clip.mp4"
        if clip_path.is_file():
            cap = cv2.VideoCapture(str(clip_path))
            ok, frame = cap.read()
            cap.release()
            self.assertTrue(ok)
            img = frame
        else:
            img = np.zeros((720, 1280, 3), dtype=np.uint8)

        orig_h, orig_w = img.shape[:2]
        canvas, scale, pad_x, pad_y = letterbox_image(img, (416, 416))
        self.assertEqual(canvas.shape, (416, 416, 3))

        # Map a known normalized box forward into letterbox pixels, then unmap back
        nx, ny, nw, nh = 0.25, 0.20, 0.50, 0.60
        x1 = nx * orig_w * scale + pad_x
        y1 = ny * orig_h * scale + pad_y
        x2 = (nx + nw) * orig_w * scale + pad_x
        y2 = (ny + nh) * orig_h * scale + pad_y

        unmapped = unmap_box_norm(x1, y1, x2, y2, orig_w, orig_h, scale, pad_x, pad_y)
        self.assertAlmostEqual(unmapped["x"], nx, places=4)
        self.assertAlmostEqual(unmapped["y"], ny, places=4)
        self.assertAlmostEqual(unmapped["w"], nw, places=4)
        self.assertAlmostEqual(unmapped["h"], nh, places=4)


if __name__ == "__main__":
    unittest.main()
