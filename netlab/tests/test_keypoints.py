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


def _doc(stride, n=60, high_at=20, sure=True):
    """A stored clip pose sampled every `stride` frames: 17 points per frame, wrists highest at sample `high_at`."""
    frames = []
    for i in range(n):
        wy = 0.1 if i == high_at else 0.5
        kp17 = [[0.5, 0.5, 0.9 if sure else 0.1] for _ in range(17)]
        kp17[9][1] = kp17[10][1] = wy
        frames.append({"i": i * stride, "t": i * stride / 240.0, "kp": kp17})
    return {"version": 1, "stride": stride, "width": 1080, "height": 1920, "frames": frames}


def test_stored_pose_is_read_back_in_frames_of_the_original_clip():
    # 240 fps clip, a pose every 8th frame: release at frame 80, impact at frame 240, hands highest at sample 20 = frame 160
    k = kp.keys_from_clip_pose(_doc(8), 240.0, 80, 240)
    assert k and [s["stage"] for s in k["stages"]] == ["stance", "backlift", "impact", "finish"]
    assert k["fps"] == 240.0 and k["releaseFrame"] == 80
    assert [s["frame"] for s in k["stages"]][1:3] == [160, 240]
    assert all(s["frame"] % 8 == 0 for s in k["stages"])


def test_stored_pose_without_a_sure_batter_gives_no_keys():
    assert kp.keys_from_clip_pose(_doc(8, sure=False), 240.0, 80, 240) is None
    assert kp.keys_from_clip_pose(_doc(8), 240.0, None, 240) is None


def test_visibility_matches_the_website_calibration():
    assert kp.visibility(0.54) == 0.5 and kp.visibility(0) == 0.0 and kp.visibility(0.75) > 0.95 and kp.visibility(0.3) < 0.02
