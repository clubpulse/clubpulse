from netlab import keypoints as kp


def _pose(wrist_y=0.5, x=0.5, sure=True):
    c = 0.9 if sure else 0.1
    base = {n: (x, 0.5, c) for n in kp.NAMES}
    base["leftWrist"] = (x, wrist_y, c)
    base["rightWrist"] = (x, wrist_y, c)
    return base


def _clip(n=60, release=10, impact=30, high_at=20):
    poses = []
    for i in range(n):
        poses.append(_pose(wrist_y=0.1 if i == high_at else 0.5))
    return poses


def test_four_stages_come_from_the_clip_itself():
    k = kp.select_keys(_clip(), 60.0, 0.5625, 10, 30)
    assert k and [s["stage"] for s in k["stages"]] == ["stance", "backlift", "impact", "finish"]
    frames = [s["frame"] for s in k["stages"]]
    assert frames == sorted(frames) and len(set(frames)) == 4
    assert k["stages"][1]["frame"] == 20            # the backlift is where this ball's hands were highest
    assert k["stages"][2]["frame"] == 30            # and the impact is its detected contact frame
    assert k["releaseFrame"] == 10


def test_two_balls_give_two_different_key_sets():
    a = kp.select_keys(_clip(high_at=18), 60.0, 0.5625, 10, 30)
    b = kp.select_keys(_clip(high_at=24), 60.0, 0.5625, 10, 30)
    assert a["stages"][1]["frame"] != b["stages"][1]["frame"]


def test_no_keys_rather_than_a_made_up_swing():
    assert kp.select_keys(_clip(), 60.0, 0.5625, None, 30) is None          # no release found
    assert kp.select_keys(_clip(), 60.0, 0.5625, 10, None) is None          # no impact found (a leave)
    unsure = [_pose(sure=False) for _ in range(60)]
    assert kp.select_keys(unsure, 60.0, 0.5625, 10, 30) is None             # nobody seen
    short = _clip(n=31)
    assert kp.select_keys(short, 60.0, 0.5625, 10, 30) is None             # a clip that ends at the impact has no finish


def test_without_weights_there_is_nothing(monkeypatch, tmp_path):
    monkeypatch.delenv("NETLAB_POSE_WEIGHTS", raising=False)
    assert not kp.configured() and kp.extract_pose(tmp_path / "x.mp4") is None
