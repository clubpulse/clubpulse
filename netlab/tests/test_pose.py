"""The batter's pose pipeline, tested with a stand-in model so it runs anywhere: tracking, far search, sampling, decoding, and repeatability."""

from __future__ import annotations

import hashlib

import cv2
import numpy as np
import pytest

from netlab import pose

W, H, FPS = 640, 360, 60.0


def _clip(path, frames=48, far=False):
    """Red figure = the batter, blue figure = someone else in the nets (bigger and nearer the middle for the second half)."""
    out = cv2.VideoWriter(str(path), cv2.VideoWriter_fourcc(*"mp4v"), FPS, (W, H))
    for f in range(frames):
        img = np.full((H, W, 3), 90, np.uint8)
        bw, bh = (10, 24) if far else (60, 140)
        bx = 120 + f
        cv2.rectangle(img, (bx, 150), (bx + bw, 150 + bh), (0, 0, 255), -1)            # batter (BGR red)
        big = f >= frames // 2
        ow, oh = (90, 200) if big else (30, 70)
        ox = 300 if big else 520
        cv2.rectangle(img, (ox, 100), (ox + ow, 100 + oh), (255, 0, 0), -1)            # bystander (BGR blue)
        out.write(img)
    out.release()


class Stub:
    """Finds red and blue rectangles. With min_side set it only sees a figure when the picture it is given is big enough,
    like a detector that cannot see a tiny person in a large frame."""

    name = "stub"

    def __init__(self, min_side=0):
        self.min_side = min_side
        self.calls = 0

    def people(self, frame):
        self.calls += 1
        if max(frame.shape[:2]) < self.min_side:
            return []
        out = []
        for ch in (2, 0):
            m = ((frame[..., ch] > 200) & (frame[..., 1 - (ch == 0) * 0] < 60) & (frame[..., 1] < 60)).astype(np.uint8)
            ys, xs = np.nonzero(m)
            if len(xs):
                out.append((float(xs.min()), float(ys.min()), float(xs.max() + 1), float(ys.max() + 1)))
        return out

    def keypoints(self, frame, box):
        x1, y1, x2, y2 = box
        pts = np.array([[x1 + (x2 - x1) * (k % 3) / 2, y1 + (y2 - y1) * (k / 16)] for k in range(17)])
        return pts, np.full(17, 0.8)


def _centre(doc, f):
    kp = doc["frames"][f]["kp"]
    return None if kp is None else float(np.mean([p[0] for p in kp])) * W


def test_follows_the_batter_and_ignores_the_other_person(tmp_path):
    p = tmp_path / "a.mp4"
    _clip(p)
    doc = pose.read_clip_pose(p, Stub())
    assert doc is not None and doc["version"] == pose.VERSION
    seen = [f for f in doc["frames"] if f["kp"]]
    assert len(seen) >= len(doc["frames"]) - 2
    # the batter drifts from x about 120 to 170 the whole time; he is never swapped for the figure at x 300 or 520
    for f in range(len(doc["frames"])):
        c = _centre(doc, f)
        if c is not None:
            assert 100 < c < 220


def test_first_frame_uses_the_hint_when_given(tmp_path):
    p = tmp_path / "b.mp4"
    _clip(p, frames=4)
    near_other = pose.read_clip_pose(p, Stub(), hint_px=(540, 140))
    assert near_other is not None and _centre(near_other, 0) > 400   # asked for the person near the hint


def test_small_far_batter_is_found_in_an_enlarged_crop(tmp_path):
    p = tmp_path / "c.mp4"
    _clip(p, far=True)                  # the batter is 24 px tall in a 360 px frame
    class Needs100(Stub):
        def people(self, frame):
            return [b for b in super().people(frame) if b[3] - b[1] >= 100]
    full = pose.read_clip_pose(p, Needs100())
    assert full is None or all((_centre(full, i) or 999) > 250 for i in range(len(full["frames"])))   # in the full frame he is too small for this detector
    doc = pose.read_clip_pose(p, Needs100(), hint_px=(125, 160))
    assert doc is not None and sum(1 for f in doc["frames"] if f["kp"]) >= 20
    assert all(100 < _centre(doc, i) < 220 for i in range(len(doc["frames"])) if doc["frames"][i]["kp"])   # enlarged around the hint, then followed in an enlarged crop


def test_sampling_is_a_fixed_rule():
    assert pose.stride_for(240) == 8 and pose.stride_for(60) == 2 and pose.stride_for(30) == 1 and pose.stride_for(0) == 1
    assert pose.sample_indices(100, 60) == list(range(0, 100, 2))
    assert len(pose.sample_indices(100000, 30)) == pose.MAX_FRAMES


def test_pick_batter_is_not_order_dependent():
    a, b = (0.0, 0.0, 10.0, 20.0), (100.0, 0.0, 110.0, 20.0)
    for people in ([a, b], [b, a]):
        assert pose.pick_batter(people, a, None, (200, 100)) == a
        assert pose.pick_batter(people, None, (105, 10), (200, 100)) == b
    assert pose.pick_batter([b], a, None, (200, 100)) is None      # nobody overlaps where he was: lost, not swapped
    assert pose.pick_batter([], None, None, (200, 100)) is None


def test_decode_simcc_takes_the_weaker_axis_and_marks_empty_joints():
    sx, sy = np.zeros((17, 384)), np.zeros((17, 512))
    sx[3, 100], sy[3, 200] = 0.9, 0.6
    locs, vals = pose.decode_simcc(sx, sy)
    assert locs[3].tolist() == [50.0, 100.0] and vals[3] == pytest.approx(0.6)
    assert locs[0].tolist() == [-1.0, -1.0] and vals[0] == 0.0
    back = pose.to_frame_pixels(np.array([[96.0, 128.0]]), np.array([200.0, 150.0]), np.array([100.0, 200.0]), (192, 256))
    assert back[0].tolist() == [200.0, 150.0]                      # the middle of the model input is the centre of the box


def test_same_video_gives_identical_output_three_times(tmp_path):
    p = tmp_path / "d.mp4"
    _clip(p)
    runs = [pose.dumps(pose.read_clip_pose(p, Stub())) for _ in range(3)]
    assert runs[0] == runs[1] == runs[2]
    assert len({hashlib.sha256(r.encode()).hexdigest() for r in runs}) == 1


def test_onnx_session_is_set_up_to_repeat(monkeypatch):
    import onnxruntime as ort

    seen = {}

    class Fake:
        def __init__(self, path, sess_options=None, providers=None):
            seen.update(opts=sess_options, providers=providers)

    monkeypatch.setattr(ort, "InferenceSession", Fake)
    pose.make_session("x.onnx")
    o = seen["opts"]
    assert seen["providers"] == ["CPUExecutionProvider"]
    assert o.intra_op_num_threads == 1 and o.inter_op_num_threads == 1
    assert o.execution_mode == ort.ExecutionMode.ORT_SEQUENTIAL and o.use_deterministic_compute is True


def test_a_clip_with_nobody_in_it_gives_none(tmp_path):
    p = tmp_path / "e.mp4"
    out = cv2.VideoWriter(str(p), cv2.VideoWriter_fourcc(*"mp4v"), FPS, (W, H))
    for _ in range(6):
        out.write(np.full((H, W, 3), 90, np.uint8))
    out.release()
    assert pose.read_clip_pose(p, Stub()) is None
    assert pose.read_clip_pose(tmp_path / "missing.mp4", Stub()) is None
