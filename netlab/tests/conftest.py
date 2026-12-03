import numpy as np
import pytest

from netlab import calibrate as cal_mod
from netlab import synth
from netlab.config import DEFAULT_POINT_ORDER
from netlab.track import Track, TrackPoint

EXTRA = ["striker_stumps", "bowler_stumps"]


@pytest.fixture(scope="session")
def cam():
    return synth.behind_bowler_camera()


@pytest.fixture(scope="session")
def cal(cam):
    names = DEFAULT_POINT_ORDER + EXTRA
    px, world = synth.calibration_points(cam, names)
    return cal_mod.calibrate(px, world, cam.size)


def track_from(px: np.ndarray) -> Track:
    return Track([TrackPoint(i, float(p[0]), float(p[1]), True) for i, p in enumerate(px)])
