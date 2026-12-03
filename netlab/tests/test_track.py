import numpy as np

from netlab import synth
from netlab.detect import Detection
from netlab.track import Tracker


def run(px, noise_extra=None, drop=()):
    t = Tracker()
    rng = np.random.default_rng(3)
    for i, p in enumerate(px):
        dets = [] if i in drop else [Detection(float(p[0]), float(p[1]), 0.8)]
        if noise_extra:
            dets.append(Detection(float(rng.uniform(0, 1280)), float(rng.uniform(0, 720)), 0.9))
        t.update(i, dets)
    return t.finish()


def flight_px(cam):
    d = synth.Delivery(bounce_xy=(0.1, 6.4), horizontal_speed_ms=122 / 3.6)
    return synth.ball_pixels(cam, synth.simulate(d, 240))


def test_follows_a_clean_ball(cam):
    px = flight_px(cam)
    tr = run(px)
    assert tr is not None and len(tr) == len(px)


def test_ignores_far_away_false_detections(cam):
    px = flight_px(cam)
    tr = run(px, noise_extra=True)
    assert tr is not None
    err = [np.hypot(p.x - px[p.frame][0], p.y - px[p.frame][1]) for p in tr.measured]
    assert max(err) < 1.0


def test_bridges_short_gaps_and_marks_them(cam):
    px = flight_px(cam)
    tr = run(px, drop={30, 31, 32})
    assert tr is not None
    gaps = [p for p in tr.points if not p.detected]
    assert {p.frame for p in gaps} == {30, 31, 32}
    assert len(tr) == len(px) - 3


def test_short_tracks_are_dropped():
    t = Tracker()
    for i in range(4):
        t.update(i, [Detection(100.0 + i, 100.0, 0.8)])
    assert t.finish() is None
