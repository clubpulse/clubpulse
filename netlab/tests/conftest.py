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
    calib = cal_mod.calibrate(px, world, cam.size)
    calib.camera = synth.camera_to_mapping(cam, "behind_bowler")
    calib.camera_end = "behind_bowler"
    return calib


@pytest.fixture(scope="session")
def batter_cam():
    return synth.behind_batter_camera()


@pytest.fixture(scope="session")
def batter_cal(batter_cam):
    names = DEFAULT_POINT_ORDER + EXTRA
    px, world = synth.calibration_points(batter_cam, names)
    calib = cal_mod.calibrate(px, world, batter_cam.size)
    calib.camera = synth.camera_to_mapping(batter_cam, "behind_batter")
    calib.camera_end = "behind_batter"
    return calib


def track_from(px: np.ndarray) -> Track:
    return Track([TrackPoint(i, float(p[0]), float(p[1]), True) for i, p in enumerate(px)])


def detections_for(cam, flight, hide=frozenset(), extra=None, lead=3):
    """Per-frame detections from a flight with exact pixels. `hide` are flight sample numbers the ball is not seen in;
    `extra` maps frame number to extra detections (for example a resting ball)."""
    from netlab.detect import Detection

    px = cam.project(flight.xyz)
    frames = [[] for _ in range(lead + len(px) + 3)]
    for j, p in enumerate(px):
        if j not in hide:
            frames[lead + j].append(Detection(float(p[0]), float(p[1]), 0.8))
    for f in range(len(frames)):
        frames[f].extend((extra or (lambda _f: []))(f))
    return frames
