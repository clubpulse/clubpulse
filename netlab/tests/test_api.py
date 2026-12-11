from fastapi.testclient import TestClient

from netlab import synth
from netlab.api import app

client = TestClient(app)


def test_health():
    assert client.get("/health").json() == {"ok": True}


def test_analyse_returns_a_ball_story(cam, cal, tmp_path):
    from netlab import calibrate as cal_mod

    fl = synth.simulate(synth.Delivery(bounce_xy=(0.1, 6.0), horizontal_speed_ms=120 / 3.6), 240)
    clip, cp = tmp_path / "c.avi", tmp_path / "c.json"
    synth.render_clip(clip, cam, fl, 240)
    cal_mod.save(cal, cp)
    r = client.post("/analyse", files={"clip": ("c.avi", clip.read_bytes()), "calib": ("c.json", cp.read_bytes())},
                    data={"fps": "240", "detector": "blob"})
    assert r.status_code == 200
    body = r.json()
    assert body["delivery"]["length_band"] == "good"
    assert body["not_measured"][:5] == ["swing", "seam", "shot_speed", "launch_angle", "lbw"]


def test_bad_calibration_is_a_422(tmp_path):
    r = client.post("/analyse", files={"clip": ("c.avi", b"x"), "calib": ("c.json", b"not json")}, data={"fps": "240", "detector": "blob"})
    assert r.status_code == 422
