import importlib.util
from pathlib import Path

from netlab.detect import Detection

spec = importlib.util.spec_from_file_location("bench", Path(__file__).parents[1] / "tools" / "bench_detectors.py")
bench = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bench)


def test_scores_found_error_and_missed_bounce():
    labels = {0: (10.0, 10.0), 1: (20.0, 20.0), 2: (30.0, 30.0), 3: (40.0, 40.0)}
    dets = {0: [Detection(11, 10, 0.9)], 1: [Detection(90, 90, 0.9)], 2: [], 3: [Detection(40, 43, 0.8)]}
    s = bench.score(dets, labels, 2, 6.0)
    assert (s["labelled"], s["found"]) == (4, 2) and s["errors"] == [1.0, 3.0]
    # frames 0..4 around the bounce at 2: frame 3 is found, so the bounce is not missed
    assert s["missed_bounces"] == 0
    assert bench.score({0: []}, {0: (1.0, 1.0)}, 0, 6.0)["missed_bounces"] == 1


def test_verdict_needs_equal_or_better_on_all_three():
    y = {"found_pct": 90.0, "mean_err_px": 2.0, "missed_bounces": 1}
    assert bench.equal_or_better({"found_pct": 91.0, "mean_err_px": 1.9, "missed_bounces": 1}, y)
    assert not bench.equal_or_better({"found_pct": 80.0, "mean_err_px": 1.0, "missed_bounces": 0}, y)
    assert not bench.equal_or_better({"found_pct": 95.0, "mean_err_px": 3.0, "missed_bounces": 0}, y)
    assert not bench.equal_or_better({"found_pct": 95.0, "mean_err_px": 1.0, "missed_bounces": 2}, y)


def test_rtmdet_detector_maps_boxes_back_and_orders_them():
    import numpy as np

    from netlab.detect import RtmDetDetector

    class Tool:
        def preprocess(self, img):
            return img, 0.5                                   # the picture was shrunk to half size

        def inference(self, x):
            return [np.array([[[10, 10, 14, 18, 0.4], [30, 30, 34, 38, 0.9], [50, 50, 54, 58, 0.05]]])]

    d = object.__new__(RtmDetDetector)
    d._tool, d.imgsz, d.conf, d.crop = Tool(), 1280, 0.15, 320
    got = d.detect(np.zeros((100, 100, 3), np.uint8))
    assert [round(g.conf, 2) for g in got] == [0.9, 0.4]                     # below the confidence floor is dropped, best first
    assert (got[0].x, got[0].y) == (64.0, 68.0) and (got[0].w, got[0].h) == (8.0, 16.0)   # divided by the 0.5 ratio


def test_pose_size_pick_is_the_largest_within_budget():
    spec = importlib.util.spec_from_file_location("bench_pose", Path(__file__).parents[1] / "tools" / "bench_pose.py")
    bp = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(bp)
    assert bp.pick({"s": 4.0, "m": 9.0, "x": 25.0}, 20.0) == "m"
    assert bp.pick({"s": 4.0, "m": 9.0, "x": 15.0}, 20.0) == "x"
    assert bp.pick({"s": 30.0, "m": 40.0, "x": 50.0}, 20.0) is None
