"""Who the batter is: decided across the clip, never by a poster face on the first frame, and found again when he is lost for more than half a second."""

from __future__ import annotations

import cv2
import numpy as np

from netlab import pose

from .test_pose import FPS, H, W

GREEN = (0, 200, 0)


class Scene:
    """Finds a red figure (the batter) and a green box (a poster). A poster's joints are the face only; the batter's are the whole body."""

    name = "scene"
    pose_name = "rtmpose-m"

    def people(self, frame):
        out = []
        for rule in (lambda f: (f[..., 2] > 200) & (f[..., 1] < 60), lambda f: (f[..., 1] > 150) & (f[..., 2] < 60)):
            ys, xs = np.nonzero(rule(frame))
            if len(xs):
                out.append((float(xs.min()), float(ys.min()), float(xs.max() + 1), float(ys.max() + 1)))
        return out

    def keypoints(self, frame, box):
        x1, y1, x2, y2 = (int(max(0, v)) for v in box)
        region = frame[y1:y2, x1:x2]
        red = int(((region[..., 2] > 200) & (region[..., 1] < 60)).sum()) if region.size else 0
        pts = np.array([[x1 + (x2 - x1) * (k % 3) / 2, y1 + (y2 - y1) * (k / 16)] for k in range(17)], dtype=float)
        conf = np.full(17, 0.8) if red > 200 else np.where(np.arange(17) < 5, 0.8, 0.0)   # a poster: face joints only
        return pts, conf


def _write(path, frames, draw):
    out = cv2.VideoWriter(str(path), cv2.VideoWriter_fourcc(*"mp4v"), FPS, (W, H))
    for f in range(frames):
        img = np.full((H, W, 3), 90, np.uint8)
        draw(img, f)
        out.write(img)
    out.release()


def _batter(img, x, y=150):
    cv2.rectangle(img, (x, y), (x + 60, y + 140), (0, 0, 255), -1)


def _centres(doc):
    return [None if f["kp"] is None else float(np.mean([p[0] for p in f["kp"]])) * W for f in doc["frames"]]


def test_a_poster_face_at_the_top_edge_is_not_the_batter(tmp_path):
    p = tmp_path / "poster.mp4"

    def draw(img, f):
        cv2.rectangle(img, (400, 0), (460, 60), GREEN, -1)         # a face on a poster, against the top edge, there from the first frame
        if f >= 24:                                               # the batter walks in a little later and swings about
            _batter(img, 100 + (f - 24) * 2)

    _write(p, 120, draw)
    doc = pose.read_clip_pose(p, Scene())
    cs = [c for c in _centres(doc) if c is not None]
    assert len(cs) >= 40
    assert all(c < 330 for c in cs)                                 # never on the poster at x 430


def test_a_tall_static_poster_with_only_a_face_read_is_not_the_batter_either(tmp_path):
    p = tmp_path / "poster2.mp4"

    def draw(img, f):
        cv2.rectangle(img, (400, 120), (450, 210), GREEN, -1)       # tall enough to pass for a person by shape, not at the edge
        if f >= 10:
            _batter(img, 100 + (f - 10) * 2)

    _write(p, 120, draw)
    doc = pose.read_clip_pose(p, Scene())
    cs = [c for c in _centres(doc) if c is not None]
    assert len(cs) >= 40 and all(c < 390 for c in cs)


def test_the_batter_is_the_one_who_moves():
    """Two whole people: one stands still, the other moves through the clip."""
    size = (W, H)
    still = [(i, (420.0, 130.0, 500.0, 280.0)) for i in range(0, 100, 9)]
    moving = [(i, (60.0 + i, 150.0, 120.0 + i, 290.0)) for i in range(0, 100, 9)]
    tracks = [still, moving]
    best = pose.choose_track(tracks, [[True] * len(still), [True] * len(moving)], size, len(still))
    assert best is moving


def test_when_nobody_moves_the_biggest_whole_person_near_the_middle_is_the_batter():
    size = (W, H)
    a = [(i, (100.0, 150.0, 160.0, 290.0)) for i in (0, 10, 20)]
    b = [(i, (300.0, 100.0, 400.0, 300.0)) for i in (0, 10, 20)]
    assert pose.choose_track([a, b], [[True] * 3, [True] * 3], size, 3) is b


def test_a_track_that_is_never_a_whole_person_is_not_chosen():
    size = (W, H)
    face = [(i, (400.0, 100.0, 450.0, 190.0)) for i in (0, 10, 20)]
    assert pose.choose_track([face], [[False] * 3], size, 3) is None


def test_plausible_person_rejects_heads_and_edge_signs():
    size = (W, H)
    assert not pose.plausible_person((400, 0, 460, 60), size)       # square
    assert not pose.plausible_person((400, 0, 440, 70), size)       # tall enough by shape, small and against the top edge
    assert not pose.plausible_person((100, 100, 300, 160), size)    # wider than tall
    assert pose.plausible_person((100, 100, 160, 240), size)
    assert pose.plausible_person((100, 0, 160, 300), size)          # a tall person reaching the top edge is a person


def test_full_body_needs_torso_and_legs():
    conf = np.zeros(17)
    conf[:5] = 0.9
    assert not pose.full_body(conf)
    conf[[5, 6, 11]] = 0.9
    conf[[13, 15]] = 0.9
    assert pose.full_body(conf)


def test_lost_for_over_half_a_second_the_whole_picture_is_searched(tmp_path):
    """He leaves for longer than half a second and comes back somewhere else. He is found there, not only near where he was."""
    p = tmp_path / "lost.mp4"

    def draw(img, f):
        if f < 30:
            _batter(img, 100)
        elif f >= 90:
            _batter(img, 480)

    _write(p, 140, draw)
    doc = pose.read_clip_pose(p, Scene())
    cs = _centres(doc)
    assert any(c is None for c in cs[16:44])                        # the gap is a gap
    late = [c for c in cs[50:] if c is not None]
    assert len(late) >= 10 and all(c > 400 for c in late)          # picked up again at the new place


def test_the_pre_pass_looks_at_a_fixed_set_of_frames(tmp_path):
    p = tmp_path / "fixed.mp4"
    _write(p, 120, lambda img, f: _batter(img, 100 + f))
    seen = []

    class Spy(Scene):
        def people(self, frame):
            seen.append(1)
            return super().people(frame)

    a = pose.find_batter_track(p, Spy(), list(range(0, 120, 2)), (W, H))
    n = len(seen)
    b = pose.find_batter_track(p, Spy(), list(range(0, 120, 2)), (W, H))
    assert a == b and n == pose.PREPASS_FRAMES
