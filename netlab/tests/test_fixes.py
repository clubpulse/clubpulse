"""Tests for the tracker fixes (PR 249). Synthetic data only, no real footage."""

from __future__ import annotations

import numpy as np
import pytest

from netlab import synth
from netlab.bounce import find_bounce
from netlab.config import PaceAssumptions, StaticFilterConfig, TrackerConfig
from netlab.detect import BrightBlobDetector, Detection
from netlab.metrics import length_band, line_band
from netlab.pipeline import Analysis, analyse_clip, interpret, summary_text, track_detections
from netlab.static import drop_static, static_threshold_px
from netlab.story import NOT_MEASURED
from netlab.track import Track, Tracker, TrackPoint, can_follow, stitch
from netlab.video import HDR_NOTE, VideoInfo, parse_ffprobe, probe_video

from .conftest import detections_for, track_from

OVER = [(0.05, 6.4, 122), (0.20, 5.8, 128), (-0.10, 7.0, 115), (0.30, 4.5, 135), (0.09, 6.9, 118), (-0.25, 3.2, 140),
        (0.14, 8.0, 100), (0.00, 6.0, 125), (0.45, 7.5, 95), (0.07, 2.8, 138), (-0.05, 6.6, 110), (0.10, 9.6, 146)]


def flight(x, y, kmh, fps, off=0.3):
    return synth.simulate(synth.Delivery(bounce_xy=(x, y), horizontal_speed_ms=kmh / 3.6), fps, offset_frames=off)


# ---- 1. static-ball filter -------------------------------------------------------------------------------------------

def test_static_detection_is_dropped_and_moving_one_kept():
    frames = [[Detection(500.0, 400.0, 0.9), Detection(100.0 + 8 * f, 200.0, 0.8)] for f in range(30)]
    out, dropped = drop_static(frames, 1280)
    assert dropped == 30
    assert all(len(d) == 1 and d[0].y == 200.0 for d in out)


def test_static_threshold_scales_with_frame_width():
    assert static_threshold_px(1920) == pytest.approx(3.0)
    assert static_threshold_px(1280) == pytest.approx(2.0)
    assert static_threshold_px(3840) == pytest.approx(6.0)


def test_window_and_threshold_are_configurable():
    frames = [[Detection(500.0 + 0.2 * f, 400.0, 0.9)] for f in range(30)]  # drifts 0.2 px a frame, 1.8 px over a window
    _, dropped_default = drop_static(frames, 1920)
    _, dropped_strict = drop_static(frames, 1920, StaticFilterConfig(window_frames=10, max_motion_px=1.0))
    assert dropped_default == 30 and dropped_strict == 0


def test_resting_ball_plus_live_delivery_gives_one_track(cam, cal, tmp_path):
    fl = flight(0.12, 6.4, 122, 240)
    rest = tuple(map(float, cam.project([[0.9, 12.0, 0.04]])[0]))
    clip = tmp_path / "rest.avi"
    synth.render_clip(clip, cam, fl, 240, resting_px=[rest])
    res = analyse_clip(clip, cal, 240, BrightBlobDetector())
    assert res.static_dropped > 0
    assert res.track is not None
    assert all(np.hypot(p.x - rest[0], p.y - rest[1]) > 8 for p in res.track.measured), "track touched the resting ball"
    d = res.story.delivery
    assert abs(d.pitch_point_m.y - 6.4) < 0.5 and 100 < d.pace_kmh.low < d.pace_kmh.high < 150


def test_without_the_filter_the_resting_ball_would_be_in_the_way(cam):
    fl = flight(0.12, 6.4, 122, 240)
    rest = tuple(map(float, cam.project([[0.9, 12.0, 0.04]])[0]))
    frames = detections_for(cam, fl, extra=lambda f: [Detection(rest[0], rest[1], 0.95)])
    tr, dropped = track_detections(frames, 240, 1280)
    assert dropped == len(frames)
    assert tr is not None and len(tr) == len(fl.xyz)


# ---- 2. time-based gaps and stitching --------------------------------------------------------------------------------

def test_gap_allowance_is_a_time_not_a_frame_count():
    assert Tracker(fps=60).max_gap_frames == 9
    assert Tracker(fps=240).max_gap_frames == 36
    assert Tracker(TrackerConfig(max_gap_s=0.3), fps=60).max_gap_frames == 18


def _frag(frames, x0, y0, vx, vy):
    return Track([TrackPoint(f, x0 + vx * (f - frames[0]), y0 + vy * (f - frames[0]), True) for f in frames])


def test_stitch_joins_across_a_bounce_and_rejects_bad_pairs():
    a = _frag(range(0, 20), 600, 200, -3, 6)  # falling in the image, drifting sideways
    b = _frag(range(24, 40), 600 - 3 * 24, 200 + 6 * 19 - 4 * 5, -3, -4)  # bounced: going back up
    assert can_follow(a, b, 240)
    assert stitch([a, b], 240) is not None and len(stitch([a, b], 240)) == 36
    far_side = _frag(range(24, 40), 700, 300, -3, -4)
    assert not can_follow(a, far_side, 240)  # sideways position disagrees
    backwards = _frag(range(24, 40), 600 - 3 * 24, 280, 3, -4)
    assert not can_follow(a, backwards, 240)  # sideways direction disagrees
    late = _frag(range(150, 170), 600 - 3 * 150, 300, -3, -4)
    assert not can_follow(a, late, 240)  # too long a gap


def test_occlusion_and_bounce_dropout_gives_one_track_right_bounce_and_pace(cam, cal):
    fps = 240
    fl = flight(0.12, 6.4, 122, fps)
    bf = int(fl.bounce_time)  # not used for hiding in frames, see below
    bs = int(round(fl.bounce_time * fps - 0.3))
    hide = set(range(20, 28)) | {bs - 1, bs, bs + 1}  # 8 hidden early, 3 lost at the bounce
    frames = detections_for(cam, fl, hide=hide)
    tr, _ = track_detections(frames, fps, 1280)
    assert tr is not None
    res = interpret(tr, cal, fps)
    assert bf >= 0
    d = res.story.delivery
    assert np.hypot(d.pitch_point_m.x - 0.12, d.pitch_point_m.y - 6.4) < 0.15
    assert d.pace_kmh.low <= fl.release_speed_kmh <= d.pace_kmh.high


def test_long_occlusion_is_stitched_into_one_track(cam, cal):
    fps = 240
    fl = flight(0.12, 6.4, 122, fps)
    hide = set(range(20, 70))  # 50 frames is longer than the 36 frame coast, so the tracker splits and stitching joins
    frames = detections_for(cam, fl, hide=hide)
    tr, _ = track_detections(frames, fps, 1280)
    assert tr is not None and len(tr) == len(fl.xyz) - len(hide)
    assert find_bounce(tr) is not None


# ---- 3. line bias ----------------------------------------------------------------------------------------------------

@pytest.mark.parametrize("fps", [60, 240])
def test_no_line_bias_on_the_12_ball_over(cam, cal, fps):
    errs, bias, flips = [], [], 0
    for x, y, kmh in OVER:
        fl = flight(x, y, kmh, fps)
        res = interpret(track_from(synth.ball_pixels(cam, fl)), cal, fps)
        d = res.story.delivery
        assert d.pitch_point_m is not None
        errs.append(abs(d.pitch_point_m.x - x))
        bias.append(d.pitch_point_m.x - x)
        flips += d.line_band != line_band(x)
    assert np.median(errs) < 0.03
    assert abs(np.median(bias)) < 0.02
    assert flips == 0


# ---- 4. short flights ------------------------------------------------------------------------------------------------

def test_short_fast_bouncer_ball_12_found_within_20cm(cam, cal):
    x, y, kmh = OVER[11]
    for fps in (60, 120, 240):
        fl = flight(x, y, kmh, fps)
        res = interpret(track_from(synth.ball_pixels(cam, fl)), cal, fps)
        d = res.story.delivery
        assert d.pitch_point_m is not None, fps
        assert np.hypot(d.pitch_point_m.x - x, d.pitch_point_m.y - y) < 0.20, fps
        assert d.bounce_confidence in ("low", "medium", "high")
        assert d.length_band == length_band(y)


def test_few_points_before_the_pitch_still_finds_a_bounce(cam):
    fl = flight(0.1, 9.6, 146, 60)
    px = synth.ball_pixels(cam, fl)
    bf = int(fl.bounce_time * 60 - 0.3)
    b = find_bounce(track_from(px[max(0, bf - 4): bf + 5]))  # 4 points before the pitch and 4 after
    assert b is not None
    assert b.confidence in ("low", "medium")


def test_backup_signal_is_marked_low_confidence():
    t = np.arange(9, dtype=float)
    y = np.array([300, 310, 318, 324, 322, 314, 304, 294, 284], float)  # a clear peak with no smooth-curve kink needed
    b = find_bounce(track_from(np.stack([600 + 0.0 * t, y], axis=1)))
    assert b is not None and b.confidence in ("low", "medium")


def test_bounce_confidence_is_in_the_story_and_contract_is_backward_compatible(cam, cal):
    fl = flight(0.12, 6.4, 122, 240)
    res = interpret(track_from(synth.ball_pixels(cam, fl)), cal, 240)
    story = res.story.model_dump()
    for key in ("ball_id", "session_id", "index", "delivery", "shot", "outcome", "coaching_link", "measured", "not_measured"):
        assert key in story
    for key in ("pitch_point_m", "length_band", "line_band", "pace_kmh"):
        assert key in story["delivery"]
    assert story["delivery"]["bounce_confidence"] in ("low", "medium", "high")
    assert story["not_measured"][:5] == NOT_MEASURED


# ---- 5. frame rate ---------------------------------------------------------------------------------------------------

def _probe(r, avg, **extra):
    s = {"codec_type": "video", "width": 1920, "height": 1080, "r_frame_rate": r, "avg_frame_rate": avg, **extra}
    return {"streams": [s]}


def test_slow_mo_file_reports_the_capture_rate_not_the_container_rate():
    info = parse_ffprobe(_probe("240/1", "30000/1001"))
    assert info.capture_fps == 240 and info.fps_source == "capture_metadata"
    assert info.container_fps == pytest.approx(29.97, abs=0.01)
    assert any("slow-mo" in n for n in info.notes)


def test_normal_file_uses_its_own_rate():
    info = parse_ffprobe(_probe("60/1", "60/1"))
    assert info.capture_fps == 60 and info.fps_source == "container"


def test_fps_override_wins(tmp_path):
    info = probe_video(tmp_path / "x.mov", fps_override=240, runner=lambda _p: _probe("30/1", "30/1"))
    assert info.capture_fps == 240 and info.fps_source == "override"


def test_probe_falls_back_to_opencv_when_ffprobe_fails(cam, tmp_path):
    clip = tmp_path / "c.avi"
    synth.render_clip(clip, cam, flight(0.1, 6.0, 120, 60), 60)

    def boom(_p):
        raise OSError("no ffprobe")

    info = probe_video(clip, runner=boom)
    assert info.capture_fps == pytest.approx(60, abs=1) and info.fps_source == "container"
    assert any("Could not read the capture frame rate" in n for n in info.notes)


def test_under_120_fps_caps_pace_confidence_at_low_with_a_note(cam, cal):
    x, y, kmh = OVER[0]
    fl = flight(x, y, kmh, 60)
    res = interpret(track_from(synth.ball_pixels(cam, fl)), cal, 60)
    assert res.story.delivery.pace_kmh.confidence == "low"
    assert any("under 120" in n for n in res.story.notes)
    assert any("frame rate" in r.lower() for r in res.story.confidence_reasons["pace_range"])


def test_pace_confidence_cap_with_a_generous_config(cam, cal):
    fl = flight(0.1, 6.0, 122, 60)
    res = interpret(track_from(synth.ball_pixels(cam, fl)), cal, 60, pace_cfg=PaceAssumptions(allow_high_confidence=True))
    assert res.story.delivery.pace_kmh.confidence == "low"


def test_container_rate_is_flagged_as_unconfirmed(cam, cal):
    fl = flight(0.1, 6.0, 122, 240)
    res = interpret(track_from(synth.ball_pixels(cam, fl)), cal, 240, fps_source="container")
    assert any("container" in n for n in res.story.notes)


# ---- 6. HDR ----------------------------------------------------------------------------------------------------------

@pytest.mark.parametrize("transfer,kind", [("arib-std-b67", "HLG"), ("smpte2084", "PQ (HDR10)")])
def test_hdr_is_detected_from_metadata(transfer, kind):
    info = parse_ffprobe(_probe("60/1", "60/1", color_transfer=transfer))
    assert info.hdr and info.hdr_kind == kind and HDR_NOTE in info.notes


def test_dolby_vision_is_detected():
    info = parse_ffprobe(_probe("60/1", "60/1", side_data_list=[{"side_data_type": "DOVI configuration record"}]))
    assert info.hdr and info.hdr_kind == "Dolby Vision"


def test_sdr_has_no_hdr_note():
    info = parse_ffprobe(_probe("60/1", "60/1", color_transfer="bt709"))
    assert not info.hdr and HDR_NOTE not in info.notes


def test_hdr_warning_reaches_cli_warnings_and_the_story(cam, cal, tmp_path):
    clip = tmp_path / "h.avi"
    synth.render_clip(clip, cam, flight(0.12, 6.4, 122, 240), 240)
    hdr = VideoInfo(1280, 720, 240, 240, "capture_metadata", 0, True, "HLG", [HDR_NOTE])
    res = analyse_clip(clip, cal, 240, BrightBlobDetector(), video_info=hdr)
    assert HDR_NOTE in res.warnings
    assert HDR_NOTE in res.story.notes
    assert "HDR footage, detection may be weaker. Film with HDR off." in summary_text(res)


# ---- 7. honest output ------------------------------------------------------------------------------------------------

def test_reasons_cover_fps_calibration_and_occlusion(cam):
    from netlab import calibrate as cal_mod
    from netlab.config import DEFAULT_POINT_ORDER

    px, world = synth.calibration_points(cam, DEFAULT_POINT_ORDER)  # four points only
    cal4 = cal_mod.calibrate(px, world, cam.size)
    fl = flight(0.12, 6.4, 122, 60)
    pts = synth.ball_pixels(cam, fl)
    tr = Track([TrackPoint(i, float(p[0]), float(p[1]), True) for i, p in enumerate(pts) if not 6 <= i <= 12])
    res = interpret(tr, cal4, 60)
    r = res.story.confidence_reasons
    assert any("frame rate" in x.lower() for x in r["pace_range"])
    assert any("not seen" in x for x in r["pace_range"])
    assert any("four points" in x for x in r["pitch_point"])


def test_summary_is_plain_and_lists_what_was_not_measured(cam, cal):
    fl = flight(0.12, 6.4, 122, 60)
    res = interpret(track_from(synth.ball_pixels(cam, fl)), cal, 60)
    text = summary_text(res)
    for word in ("Length:", "Line:", "Pace:", "confidence", "Not measured:", "swing", "lbw"):
        assert word in text
    assert chr(0x2014) not in text  # no em-dashes in output text


def test_no_bounce_summary_says_so(cam, cal):
    t = np.arange(60)
    px = np.stack([600 + 0.2 * t, 200 + 2.0 * t + 0.01 * t**2], axis=1)
    res = interpret(track_from(px), cal, 240)
    assert isinstance(res, Analysis)
    assert "No bounce found" in summary_text(res)
