"""Skeleton quality: the detector is not run on every frame, one batter keeps his ID, a far batter gets the big model, and joints do not jitter."""

from __future__ import annotations

import cv2
import numpy as np

from netlab import pose, smooth

from .test_pose import FPS, H, Stub, W, _centre, _clip


class Counting(Stub):
    """Like the real model, its joints come from what is in the picture under the box, not from the box itself: an empty box gives no joints."""

    name = "counting"
    pose_name = "rtmpose-m"

    def keypoints(self, frame, box):
        x1, y1, x2, y2 = (int(max(0, v)) for v in box)
        region = frame[y1:y2, x1:x2].astype(int)
        mask = (np.abs(region[..., 2] - region[..., 0]) > 100) if region.size else np.zeros((0, 0), bool)
        ys, xs = np.nonzero(mask)
        if not len(xs):
            return np.zeros((17, 2)), np.zeros(17)
        ax1, ax2, ay1, ay2 = x1 + xs.min(), x1 + xs.max() + 1, y1 + ys.min(), y1 + ys.max() + 1
        pts = np.array([[ax1 + (ax2 - ax1) * (k % 3) / 2, ay1 + (ay2 - ay1) * (k / 16)] for k in range(17)], dtype=float)
        return pts, np.full(17, 0.8)


def test_detector_runs_on_a_fraction_of_the_frames(tmp_path):
    p = tmp_path / "a.mp4"
    _clip(p, frames=120)
    b, stats = Counting(), {}
    doc = pose.read_clip_pose(p, b, stats=stats)
    assert doc is not None
    assert stats["pose_runs"] >= 55                       # 120 frames at 60 fps, every second one
    assert stats["detector_runs"] <= stats["pose_runs"] // 4
    # still the batter the whole way
    for i in range(len(doc["frames"])):
        c = _centre(doc, i)
        assert c is None or 100 < c < 300


def test_after_a_gap_the_same_batter_is_taken_again_and_nobody_else(tmp_path):
    p = tmp_path / "g.mp4"
    out = cv2.VideoWriter(str(p), cv2.VideoWriter_fourcc(*"mp4v"), FPS, (W, H))
    for f in range(80):
        img = np.full((H, W, 3), 90, np.uint8)
        if not 30 <= f < 50:                               # the batter leaves the picture for a while
            cv2.rectangle(img, (120, 150), (180, 290), (0, 0, 255), -1)
        cv2.rectangle(img, (420, 150), (470, 260), (255, 0, 0), -1)   # a smaller bystander, a little way off, all along
        out.write(img)
    out.release()
    doc = pose.read_clip_pose(p, Counting())
    cs = [_centre(doc, i) for i in range(len(doc["frames"]))]
    assert any(c is None for c in cs)                      # the gap is a gap, not filled in
    assert all(c is None or c < 300 for c in cs)           # the bystander is never taken, before, during or after
    assert cs[-1] is not None                              # and he is picked up again


def test_a_far_batter_is_read_with_the_big_model_and_a_near_one_is_not(tmp_path):
    p1, p2 = tmp_path / "far.mp4", tmp_path / "near.mp4"
    _clip(p1, far=True)
    _clip(p2)
    asked = []

    class Big(Counting):
        pose_name = "rtmpose-x"
        name = "big"

    def far():
        asked.append(1)
        return Big()

    class Needs100(Counting):
        def people(self, frame):
            return super().people(frame) if max(frame.shape[:2]) >= 100 else []

    d_far = pose.read_clip_pose(p1, Needs100(), far=far)
    assert asked and d_far["models"]["pose"] == "rtmpose-x"
    asked.clear()
    d_near = pose.read_clip_pose(p2, Counting(), far=far)
    assert not asked and d_near["models"]["pose"] == "rtmpose-m"


def test_box_from_joints_needs_enough_sure_joints_and_a_sane_size():
    pts = np.array([[100 + 10 * (k % 3), 100 + 8 * k] for k in range(17)], dtype=float)
    assert pose.box_from_keypoints(pts, np.full(17, 0.9), None) is not None
    assert pose.box_from_keypoints(pts, np.full(17, 0.1), None) is None
    assert pose.box_from_keypoints(pts, np.full(17, 0.9), (0, 0, 40, 400)) is None   # 3x taller than the last box: ask the detector


def test_a_still_joint_stops_jittering_and_a_fast_one_keeps_up():
    rng = np.random.default_rng(1)
    n, w, h = 120, 1920, 1080
    ts = [i / 30 for i in range(n)]
    still = [[[0.5 + rng.normal(0, 0.002), 0.5 + rng.normal(0, 0.002), 0.9]] for _ in range(n)]
    out = smooth.smooth_track(ts, still, w, h, 300.0)
    raw_sd = float(np.std([f[0][0] for f in still]))
    assert float(np.std([f[0][0] for f in out[10:]])) < raw_sd * 0.6
    # a joint swinging fast: the smoothed path stays within a body-height fraction of the raw one
    swing = [[[0.2 + 0.6 * (i / n) ** 2, 0.5, 0.9]] for i in range(n)]
    sm = smooth.smooth_track(ts, swing, w, h, 300.0)
    assert max(abs(a[0][0] - b[0][0]) for a, b in zip(swing, sm, strict=True)) * w / 300.0 < 0.15


def test_smoothing_is_repeatable_and_does_not_bridge_a_gap_or_touch_unsure_joints():
    ts = [i / 30 for i in range(40)]
    fr = [[[0.5 + 0.001 * (i % 3), 0.5, 0.9], [0.4, 0.4, 0.05]] for i in range(40)]
    fr[20] = None
    a = smooth.smooth_track(ts, fr, 1920, 1080, 300.0)
    assert a == smooth.smooth_track(ts, fr, 1920, 1080, 300.0)
    assert a[20] is None
    assert all(f[1] == [0.4, 0.4, 0.05] for f in a if f)      # an unsure joint passes through unchanged
    assert smooth.smooth_track(ts, fr, 1920, 1080, 0.0)[0] == fr[0]


def test_whole_pipeline_is_still_identical_three_times_with_smoothing(tmp_path):
    p = tmp_path / "r.mp4"
    _clip(p, frames=60)
    runs = [pose.dumps(pose.read_clip_pose(p, Counting())) for _ in range(3)]
    assert runs[0] == runs[1] == runs[2]
