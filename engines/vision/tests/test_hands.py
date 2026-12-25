from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from uvi_vision.hands import GestureTemporalSmoother, HAND_CONNECTIONS, analyze_hand_geometry


def make_hand(
    handedness: str = "Right",
    thumb: bool = False,
    index: bool = False,
    middle: bool = False,
    ring: bool = False,
    pinky: bool = False,
    pinch: bool = False,
) -> dict:
    cx, cy = 0.5, 0.65

    def pt(dx: float, dy: float) -> dict:
        return {"x": round(cx + dx, 4), "y": round(cy + dy, 4), "z": 0.0}

    def finger(mcp_x: float, ext: bool) -> list:
        mcp_y = -0.14
        if ext:
            return [pt(mcp_x, mcp_y), pt(mcp_x, mcp_y - 0.08), pt(mcp_x, mcp_y - 0.14), pt(mcp_x, mcp_y - 0.20)]
        return [pt(mcp_x, mcp_y), pt(mcp_x, mcp_y + 0.04), pt(mcp_x, mcp_y + 0.07), pt(mcp_x, mcp_y + 0.08)]

    lm = [pt(0, 0)] * 21
    if pinch:
        lm[1], lm[2], lm[3], lm[4] = pt(-0.05, -0.04), pt(-0.08, -0.10), pt(-0.08, -0.16), pt(-0.07, -0.20)
    elif thumb:
        lm[1], lm[2], lm[3], lm[4] = pt(-0.06, -0.04), pt(-0.11, -0.10), pt(-0.15, -0.16), pt(-0.19, -0.22)
    else:
        lm[1], lm[2], lm[3], lm[4] = pt(-0.04, -0.04), pt(-0.05, -0.08), pt(-0.03, -0.10), pt(-0.01, -0.10)

    idx_p = finger(-0.07, index)
    mid_p = finger(-0.02, middle)
    ring_p = finger(0.03, ring)
    pinky_p = finger(0.08, pinky)
    for i, p in enumerate(idx_p):
        lm[5 + i] = p
    for i, p in enumerate(mid_p):
        lm[9 + i] = p
    for i, p in enumerate(ring_p):
        lm[13 + i] = p
    for i, p in enumerate(pinky_p):
        lm[17 + i] = p
    if pinch:
        lm[6], lm[7], lm[8] = pt(-0.07, -0.16), pt(-0.07, -0.19), pt(-0.07, -0.21)
    return {"handedness": handedness, "landmarks": lm}


class TestHandsAndGestures(unittest.TestCase):
    def test_classifies_all_gestures_and_rejects_invalid_landmarks(self) -> None:
        self.assertEqual(len(HAND_CONNECTIONS), 21)
        cases = [
            (dict(thumb=True, index=True, middle=True, ring=True, pinky=True), "open_palm", 5),
            (dict(), "closed_fist", 0),
            (dict(thumb=True), "thumbs_up", 1),
            (dict(index=True), "pointing_up", 1),
            (dict(index=True, middle=True), "victory_peace", 2),
            (dict(index=True, middle=True, ring=True), "three_fingers", 3),
            (dict(index=True, middle=True, ring=True, pinky=True), "four_fingers", 4),
            (dict(middle=True, ring=True, pinky=True, pinch=True), "ok_pinch", 4),
            (dict(pinky=True), "unknown", 1),
        ]
        for kwargs, expected_gesture, expected_count in cases:
            obs = analyze_hand_geometry(make_hand(**kwargs))
            self.assertEqual(obs["gesture"], expected_gesture)
            self.assertEqual(obs["fingerCount"], expected_count)
            self.assertNotIn("happy", obs["observableSummary"].lower())
            self.assertNotIn("smiling", obs["observableSummary"].lower())

        with self.assertRaises(ValueError):
            analyze_hand_geometry({"handedness": "Right", "landmarks": []})

    def test_temporal_smoother_debounce_and_cooldown(self) -> None:
        sm = GestureTemporalSmoother({"debounceFrames": 3, "cooldownMs": 500})
        open_hand = make_hand(thumb=True, index=True, middle=True, ring=True, pinky=True)
        self.assertFalse(sm.update(open_hand, 0)["stabilized"])
        self.assertFalse(sm.update(open_hand, 100)["triggered"])
        t1 = sm.update(open_hand, 200)
        self.assertTrue(t1["stabilized"])
        self.assertTrue(t1["triggered"])
        self.assertFalse(sm.update(open_hand, 400)["triggered"])
        self.assertTrue(sm.update(open_hand, 800)["triggered"])
        sm.reset()
        self.assertEqual(sm.update(open_hand, 900)["holdFrames"], 1)


if __name__ == "__main__":
    unittest.main()
