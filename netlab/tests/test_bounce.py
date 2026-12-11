import numpy as np

from netlab import synth
from netlab.bounce import find_bounce
from netlab.track import Track, TrackPoint

from .conftest import track_from


def test_finds_bounce_point_within_tolerance(cam, cal):
    rng = np.random.default_rng(1)
    errs = []
    for _ in range(25):
        xy = (rng.uniform(-0.4, 0.5), rng.uniform(2.5, 9.5))
        d = synth.Delivery(bounce_xy=xy, horizontal_speed_ms=rng.uniform(80, 140) / 3.6)
        px = synth.ball_pixels(cam, synth.simulate(d, 240, offset_frames=rng.uniform(0, 1)), noise_px=0.5, rng=rng)
        b = find_bounce(track_from(px))
        assert b is not None and b.vy_sign_change
        (x, y), = cal.to_pitch([(b.x, b.y)])
        errs.append(np.hypot(x - xy[0], y - xy[1]))
    assert np.median(errs) < 0.25
    assert np.percentile(errs, 90) < 0.5


def test_full_toss_has_no_bounce(cam):
    # a straight smooth path, no bounce
    t = np.arange(60)
    px = np.stack([600 + 0.2 * t, 200 + 2.0 * t + 0.01 * t**2], axis=1)
    assert find_bounce(track_from(px)) is None


def test_too_few_points_returns_none():
    tr = Track([TrackPoint(i, 100.0 + i, 100.0 + i, True) for i in range(5)])
    assert find_bounce(tr) is None
