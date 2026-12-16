from netlab import gvhmr


def _params(t=10):
    return {"global_orient": [[0, 0, 0]] * t, "body_pose": [[0.0] * 63] * t, "transl": [[0, 0, 0]] * t}


def test_payload_shape_and_impact_frame():
    m = gvhmr.motion_from_params(_params(10), 30.0, 4)
    assert m and m["fps"] == 30.0 and m["impactFrame"] == 4 and len(m["transl"]) == 10 and len(m["bodyPose"][0]) == 63


def test_rejects_bad_shapes_and_long_clips():
    p = _params(10)
    p["body_pose"] = [[0.0] * 60] * 10
    assert gvhmr.motion_from_params(p, 30.0) is None
    assert gvhmr.motion_from_params(_params(5), 30.0) is None          # too short to be a delivery
    assert gvhmr.motion_from_params(_params(601), 240.0) is None        # too many frames
    assert gvhmr.motion_from_params({}, 30.0) is None


def test_no_gvhmr_means_none_not_an_error(monkeypatch, tmp_path):
    monkeypatch.delenv("NETLAB_GVHMR_DIR", raising=False)
    assert not gvhmr.configured()
    assert gvhmr.run_gvhmr(tmp_path / "x.mp4", 30.0) is None
    monkeypatch.setenv("NETLAB_GVHMR_DIR", str(tmp_path))               # set but not a GVHMR checkout
    assert gvhmr.run_gvhmr(tmp_path / "x.mp4", 30.0) is None


def test_release_and_impact_frames_ride_with_the_motion():
    m = gvhmr.motion_from_params(_params(20), 30.0, 12, 4)
    assert m and m["impactFrame"] == 12 and m["releaseFrame"] == 4 and m["source"] == "gvhmr"
    # a release at or after the impact is not a release
    assert gvhmr.motion_from_params(_params(20), 30.0, 5, 9)["releaseFrame"] is None
