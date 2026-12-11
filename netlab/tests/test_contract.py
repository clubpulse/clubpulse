"""The net_lab_balls JSON contract, pace in mph, the pitch map, and the real-net tuning hook.

Fixtures are synthetic. There are no clips in the tree.
"""

from pathlib import Path

from netlab import synth
from netlab.config import KMH_TO_MPH, PITCH_LENGTH_M
from netlab.metrics import kmh_to_mph, line_name, pitch_map_norm
from netlab.pipeline import interpret
from netlab.story import NOT_MEASURED, SCHEMA_VERSION, build_story, to_net_lab_ball
from netlab.tuning import load_tuning, write_template

from .conftest import track_from


def test_pitch_map_and_line_words():
    x_norm, y_norm = pitch_map_norm(0.0, PITCH_LENGTH_M / 2)
    assert abs(x_norm - 0.5) < 1e-9
    assert abs(y_norm - 0.5) < 1e-9
    assert line_name("outside_off") == "wide off"
    assert line_name("off_stump") == "off"
    assert line_name("down_leg") == "down leg"
    story = build_story((0.3, 6.4), "good", "outside_off", (118, 124, "medium"))
    point = story.delivery.pitch_point_m
    assert point.x_norm > 0.5 and abs(point.y_norm - 6.4 / PITCH_LENGTH_M) < 1e-3
    assert story.delivery.line == "wide off"
    assert story.delivery.pace_kmh.low_mph == kmh_to_mph(118)
    assert story.delivery.pace_kmh.high_mph == round(124 * KMH_TO_MPH)


def test_bowling_story_keeps_the_original_not_measured_prefix(cam, cal):
    fl = synth.simulate(synth.Delivery(bounce_xy=(0.12, 6.4), horizontal_speed_ms=122 / 3.6), 240)
    res = interpret(track_from(synth.ball_pixels(cam, fl)), cal, 240)
    assert res.story.not_measured[:5] == NOT_MEASURED
    assert res.story.schema_version == SCHEMA_VERSION
    assert res.story.delivery.pace_kmh.low_mph < res.story.delivery.pace_kmh.high_mph
    row = to_net_lab_ball(res.story)
    for key in (
        "schema_version", "ball_id", "session_id", "ball_index",
        "pitch_x_m", "pitch_y_m", "pitch_x_norm", "pitch_y_norm",
        "line_band", "line", "length_band",
        "pace_kmh_low", "pace_kmh_high", "pace_mph_low", "pace_mph_high", "pace_confidence",
        "contact_frame", "shot_speed_kmh_low", "shot_speed_mph_low",
        "launch_angle_deg", "wagon_angle_deg", "wagon_direction",
        "handedness", "camera_end", "simulated_runs", "projected", "simulated",
        "measured", "not_measured", "track", "exit_track",
    ):
        assert key in row
    assert row["line"] == "wide off" or row["line_band"] in ("outside_off", "off_stump", "middle", "leg", "down_leg")
    assert row["projected"] is False and row["simulated"] is False
    assert row["simulated_runs"] is None
    assert row["track"]


def test_tuning_file_moves_a_length_band(cam, cal, tmp_path):
    path = tmp_path / "tuning.json"
    write_template(path)
    text = path.read_text().replace('"yorker_max": 2.0', '"yorker_max": 1.0', 1)
    path.write_text(text)
    tuning = load_tuning(path)
    fl = synth.simulate(synth.Delivery(bounce_xy=(0.0, 1.4), horizontal_speed_ms=90 / 3.6), 240)
    plain = interpret(track_from(synth.ball_pixels(cam, fl)), cal, 240)
    tuned = interpret(track_from(synth.ball_pixels(cam, fl)), cal, 240, tuning=tuning)
    assert plain.story.delivery.length_band == "yorker"
    assert tuned.story.delivery.length_band == "full"


def test_camera_pose_round_trip(cam, cal, tmp_path):
    from netlab import calibrate as cal_mod
    from netlab.synth import camera_from_mapping

    path = tmp_path / "calib.json"
    cal_mod.save(cal, path)
    back = cal_mod.load(path)
    assert back.camera_end == "behind_bowler"
    restored = camera_from_mapping(back.camera)
    assert abs(restored.focal_px - cam.focal_px) < 1e-6
    assert abs(float(restored.position[1] - cam.position[1])) < 1e-6


def test_no_real_clips_or_weights_in_the_tree():
    root = Path(__file__).resolve().parents[1]
    banned = {".mp4", ".mov", ".mkv", ".webm", ".avi", ".pt"}
    skip = {".venv", "__pycache__", ".pytest_cache", ".ruff_cache"}
    found = [p for p in root.rglob("*") if p.is_file() and p.suffix.lower() in banned and not (set(p.parts) & skip)]
    assert found == []
