import numpy as np
import pytest

from netlab import calibrate as cal_mod
from netlab import synth
from netlab.config import DEFAULT_POINT_ORDER


def test_known_points_map_to_metres(cal, cam):
    for world in [(0.0, 0.0), (0.12, 6.4), (-0.5, 10.0), (0.0, 20.12)]:
        px = cam.project([[world[0], world[1], 0.0]])
        (x, y), = cal.to_pitch([tuple(px[0])])
        assert abs(x - world[0]) < 0.01 and abs(y - world[1]) < 0.01
    assert cal.rms_m is not None and cal.rms_m < 1e-3


def test_four_points_warn_that_error_cannot_be_checked(cam):
    px, world = synth.calibration_points(cam, DEFAULT_POINT_ORDER)
    c = cal_mod.calibrate(px, world, cam.size)
    assert c.rms_m is None
    assert any("4 points" in w or "four" in w.lower() for w in c.warnings)


def test_swapped_points_are_rejected(cam):
    names = DEFAULT_POINT_ORDER + ["striker_stumps", "bowler_stumps"]
    px, world = synth.calibration_points(cam, names)
    px[0], px[1] = px[1], px[0]
    with pytest.raises(cal_mod.CalibrationError):
        cal_mod.calibrate(px, world, cam.size)


def test_collinear_points_are_rejected(cam):
    px = [(100.0, 100.0), (200.0, 100.0), (300.0, 100.0), (400.0, 100.0)]
    _, world = synth.calibration_points(cam, DEFAULT_POINT_ORDER)
    with pytest.raises(cal_mod.CalibrationError):
        cal_mod.calibrate(px, world, cam.size)


def test_noisy_clicks_are_caught_by_rms(cam):
    rng = np.random.default_rng(0)
    names = DEFAULT_POINT_ORDER + ["striker_stumps", "bowler_stumps"]
    px, world = synth.calibration_points(cam, names)
    px = [(x + (60 if i == 2 else 0), y) for i, (x, y) in enumerate(px)]
    with pytest.raises(cal_mod.CalibrationError):
        cal_mod.calibrate(px, world, cam.size)
    _ = rng


def test_points_outside_frame_are_reported(cal):
    hidden = cal.not_visible(300, 200)
    assert len(hidden) > 0


def test_save_and_load_round_trip(cal, tmp_path):
    p = tmp_path / "c.json"
    cal_mod.save(cal, p)
    back = cal_mod.load(p)
    assert np.allclose(back.homography, cal.homography)
