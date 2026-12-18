import numpy as np
import pytest

from netlab import synth
from netlab.bounce import find_bounce
from netlab.config import PaceAssumptions
from netlab.metrics import estimate_pace, length_band, line_band
from netlab.pipeline import interpret

from .conftest import track_from


@pytest.mark.parametrize("y,band", [(0.5, "yorker"), (3.0, "full"), (6.5, "good"), (8.5, "short"), (11.0, "bouncer")])
def test_length_bands_pace(y, band):
    assert length_band(y) == band


@pytest.mark.parametrize("x,band", [(0.0, "middle"), (0.08, "off_stump"), (0.3, "outside_off"), (-0.08, "leg"), (-0.4, "down_leg")])
def test_line_bands_right_hander(x, band):
    assert line_band(x) == band


def test_left_hander_flips_the_line():
    assert line_band(0.3, left_handed=True) == "down_leg"
    assert line_band(-0.3, left_handed=True) == "outside_off"


def test_pace_range_holds_true_speed(cam, cal):
    rng = np.random.default_rng(7)
    inside, widths = 0, []
    n = 20
    for _ in range(n):
        xy = (rng.uniform(-0.3, 0.4), rng.uniform(3.0, 9.0))
        d = synth.Delivery(bounce_xy=xy, horizontal_speed_ms=rng.uniform(85, 145) / 3.6)
        fl = synth.simulate(d, 240)
        px = synth.ball_pixels(cam, fl, noise_px=0.5, rng=rng)
        res = interpret(track_from(px), cal, 240)
        p = res.story.delivery.pace_kmh
        assert p is not None
        inside += p.low <= fl.release_speed_kmh <= p.high
        widths.append(p.high - p.low)
    assert inside / n >= 0.85  # the range should usually hold the truth
    assert np.mean(widths) < 30  # and be narrow enough to be useful


def test_low_fps_is_low_confidence():
    est = estimate_pace(0, 40, 60, (0.0, 6.4), 20)
    assert est.confidence == "low"


def test_high_confidence_is_off_by_default():
    est = estimate_pace(0, 86, 240, (0.0, 6.4), 60)
    assert est.confidence == "medium"
    est2 = estimate_pace(0, 86, 240, (0.0, 6.4), 60, a=PaceAssumptions(allow_high_confidence=True))
    assert est2.confidence in ("medium", "high")


def test_late_first_detection_flags_overestimate():
    est = estimate_pace(40, 90, 240, (0.0, 6.4), 20, first_detection_y_m=12.0)
    assert est.confidence == "low" and any("overestimated" in n for n in est.notes)


def test_no_bounce_means_no_pitch_point(cam, cal):
    t = np.arange(60)
    px = np.stack([600 + 0.2 * t, 200 + 2.0 * t + 0.01 * t**2], axis=1)
    res = interpret(track_from(px), cal, 240)
    assert res.story.delivery.pitch_point_m is None
    assert "pitch_point" in res.story.not_measured
    assert find_bounce(track_from(px)) is None


def test_pace_is_release_speed_not_the_average():
    d = synth.Delivery(bounce_xy=(0.0, 6.4), horizontal_speed_ms=130 / 3.6)
    fl = synth.simulate(d, 240)
    assert fl.release_speed_kmh > fl.mean_speed_kmh + 2  # drag is on, so the ball slows before the bounce
    n = round(fl.bounce_time * 240)
    est = estimate_pace(0, n, 240, (0.0, 6.4), n)
    assert est.mid_kmh > fl.mean_speed_kmh + 2
    assert abs(est.mid_kmh - fl.release_speed_kmh) < 3
    assert est.low_kmh <= fl.release_speed_kmh <= est.high_kmh


def test_pace_without_drag_matches_the_old_average_shape():
    a = PaceAssumptions(drag_k_per_m=0.0, drag_k_uncertainty=0.0)
    d = synth.Delivery(bounce_xy=(0.0, 6.4), horizontal_speed_ms=130 / 3.6, drag_k_per_m=0.0)
    fl = synth.simulate(d, 240)
    n = round(fl.bounce_time * 240)
    est = estimate_pace(0, n, 240, (0.0, 6.4), n, a=a)
    assert abs(est.mid_kmh - fl.release_speed_kmh) < 3
