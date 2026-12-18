from netlab import calibrate as cal_mod
from netlab import synth
from netlab.cli import main
from netlab.detect import BlobDetector
from netlab.pipeline import analyse_clip


def test_synthetic_clip_end_to_end(cam, cal, tmp_path):
    d = synth.Delivery(bounce_xy=(0.12, 6.4), horizontal_speed_ms=122 / 3.6)
    fl = synth.simulate(d, 240)
    clip = tmp_path / "c.avi"
    synth.render_clip(clip, cam, fl, 240)
    res = analyse_clip(clip, cal, 240, BlobDetector())
    dl = res.story.delivery
    assert dl.pitch_point_m is not None
    assert abs(dl.pitch_point_m.x - 0.12) < 0.35 and abs(dl.pitch_point_m.y - 6.4) < 0.5
    assert dl.length_band == "good"
    assert dl.pace_kmh.low - 3 <= fl.release_speed_kmh <= dl.pace_kmh.high + 3
    assert "swing" in res.story.not_measured


def test_cli_synth_then_analyse(tmp_path, capsys):
    clip = tmp_path / "s.avi"
    assert main(["synth", str(clip)]) == 0
    code = main(["analyse", str(clip), "--calib", str(tmp_path / "s.calib.json"), "--fps", "240", "--detector", "blob",
                 "--out", str(tmp_path / "out")])
    assert code == 0
    assert (tmp_path / "out" / "story.json").exists() and (tmp_path / "out" / "track.csv").exists()


def test_cli_warns_on_low_fps_and_hidden_points(tmp_path, capsys, cam):
    clip = tmp_path / "s.avi"
    main(["synth", str(clip), "--fps", "60"])
    capsys.readouterr()
    main(["analyse", str(clip), "--calib", str(tmp_path / "s.calib.json"), "--fps", "60", "--detector", "blob",
          "--out", str(tmp_path / "o")])
    err = capsys.readouterr().err
    assert "Frame rate 60" in err


def test_hidden_calibration_points_warn(cam, cal):
    from netlab.pipeline import check_setup

    msgs = check_setup(cal, 240, 400, 300)
    assert any("outside the frame" in m for m in msgs)
    assert cal_mod is not None
