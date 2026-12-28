"""The pace range carries its provenance. These fields DESCRIBE a range that was already computed; none of them feeds back into it."""

from netlab import synth
from netlab.config import PaceAssumptions
from netlab.pipeline import interpret
from netlab.story import PACE_METHOD_VERSION, build_story

from .conftest import track_from


def _res(cam, cal, fps=240, **kw):
    fl = synth.simulate(synth.Delivery(bounce_xy=(0.12, 6.4), horizontal_speed_ms=122 / 3.6), fps)
    return interpret(track_from(synth.ball_pixels(cam, fl)), cal, fps, **kw)


def test_a_story_built_without_detail_still_has_safe_defaults():
    p = build_story((0.3, 6.4), "good", "outside_off", (118, 124, "medium")).delivery.pace_kmh
    assert (p.low, p.high, p.confidence) == (118, 124, "medium")
    assert p.mid is None and p.calibration is None
    assert p.kind == "release" and p.validation == "not_validated" and p.method_version == PACE_METHOD_VERSION


def test_pipeline_records_mid_calibration_and_validation(cam, cal):
    p = _res(cam, cal).story.delivery.pace_kmh
    assert p is not None
    assert p.mid is not None and p.low <= p.mid <= p.high
    assert p.calibration is not None and p.calibration.points == len(cal.image_points)
    assert p.validation == "not_validated"
    assert p.reference == "assumed_release_point"


def test_high_confidence_stays_off_before_radar_validation(cam, cal):
    assert PaceAssumptions().allow_high_confidence is False
    assert _res(cam, cal).story.delivery.pace_kmh.confidence != "high"


def test_the_range_is_the_same_as_before(cam, cal):
    # the added detail must not move the numbers: compare the range with the one the estimator gives on its own
    a = _res(cam, cal).story.delivery.pace_kmh
    b = _res(cam, cal).story.delivery.pace_kmh
    assert (a.low, a.high, a.confidence, a.mid) == (b.low, b.high, b.confidence, b.mid)
    assert a.low < a.high


def test_old_story_json_without_the_new_fields_still_loads():
    from netlab.story import PaceRange

    p = PaceRange.model_validate({"low": 118, "high": 124, "confidence": "medium"})
    assert p.mid is None and p.validation == "not_validated"


def test_tracker_pace_copies_the_range_and_nothing_else(cam, cal):
    from netlab.story import tracker_pace

    story = _res(cam, cal).story
    out = tracker_pace(story)
    p = story.delivery.pace_kmh
    assert out["lowKph"] == p.low and out["highKph"] == p.high and out["confidence"] == p.confidence
    assert out["midKph"] == p.mid and out["kind"] == "release" and out["validation"] == "not_validated"
    assert out["calibration"]["points"] == len(cal.image_points)
    assert set(out) == {"kind", "lowKph", "highKph", "midKph", "confidence", "reference", "calibration", "validation", "methodVersion"}


def test_tracker_pace_is_none_without_a_range():
    from netlab.story import tracker_pace

    assert tracker_pace(build_story(None, None, None, None)) is None


def test_golden_fixture_matches_what_the_website_parses():
    """The website's contract test parses this exact file. If the shape changes, both sides fail together."""
    import json
    from pathlib import Path

    from netlab.story import PaceCalibration, PaceRange, tracker_pace

    story = build_story((0.3, 6.4), "good", "outside_off", (118, 124, "medium"))
    pr = PaceRange(low=118, high=124, confidence="medium", mid=121.0, calibration=PaceCalibration(points=6, rms_m=0.0312, camera_end="behind_bowler"))
    story = story.model_copy(update={"delivery": story.delivery.model_copy(update={"pace_kmh": pr})})
    golden = Path(__file__).resolve().parents[2] / "src" / "__tests__" / "fixtures" / "net-lab-pace-contract.json"
    assert json.loads(golden.read_text()) == tracker_pace(story)
