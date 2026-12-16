"""The sanity guard before smoothing: a fast zoom collapses the skeleton for a moment, or one joint jumps across the picture."""

from __future__ import annotations

from netlab import smooth

W, H, BODY = 1000, 1000, 400.0   # a body 400 px tall in a 1000 px picture


def _body(cx=0.5, top=0.3):
    """17 joints, standing: x, y as fractions of the picture, all sure."""
    u = BODY / H / 8                                   # a body height is 8 units
    rows = [(0, 0), (-0.2, -0.1), (0.2, -0.1), (-0.5, 0), (0.5, 0), (-1.2, 1), (1.2, 1), (-1.6, 2.4), (1.6, 2.4), (-1.8, 3.6), (1.8, 3.6),
            (-0.9, 3.6), (0.9, 3.6), (-1, 5.4), (1, 5.4), (-1, 7.4), (1, 7.4)]
    return [[cx + dx * u, top + dy * u, 0.9] for dx, dy in rows]


def _run(frames):
    ts = [i / 30 for i in range(len(frames))]
    return smooth.guard_track(ts, frames, W, H, BODY)


def test_a_collapsed_frame_is_held_not_passed_on():
    frames = [_body() for _ in range(30)]
    frames[10] = [[0.5 + 0.0005 * (k % 2), 0.3 + 0.02 * k, 0.9] for k in range(17)]       # a vertical squiggle
    out = _run(frames)
    assert out[10] is not None
    assert [p[:2] for p in out[10]] == [p[:2] for p in out[9]]                         # the last good frame, held
    assert all(p[2] <= smooth.HOLD_SCORE for p in out[10])                             # and no longer drawn as sure


def test_a_collapse_lasting_longer_than_the_hold_is_dropped_not_bridged():
    frames = [_body() for _ in range(30)]
    for i in range(10, 16):
        frames[i] = [[0.5, 0.3 + 0.02 * k, 0.9] for k in range(17)]
    out = _run(frames)
    assert out[10] is not None and out[12] is not None
    assert out[13] is None and out[15] is None
    assert out[16] is not None


def test_a_single_frame_jump_of_one_joint_is_held():
    frames = [_body() for _ in range(30)]
    frames[15][10] = [0.95, 0.95, 0.9]                                                  # a wrist leaps to the corner for one sample
    out = _run(frames)
    assert out[15][10][:2] == frames[14][10][:2]
    assert out[15][10][2] <= smooth.HOLD_SCORE
    assert out[16][10] == frames[16][10]                                                # and it is back


def test_a_move_that_stays_is_real_and_followed():
    frames = [_body() for _ in range(30)]
    for i in range(15, 30):
        frames[i][10] = [0.3, 0.6, 0.9]                                                 # the wrist is now somewhere else, and stays
    out = _run(frames)
    assert out[15][10][2] <= smooth.HOLD_SCORE                                          # held once
    assert out[16][10][:2] == [0.3, 0.6]                                                # then accepted
    assert out[29][10][:2] == [0.3, 0.6]


def test_an_ordinary_fast_swing_is_untouched():
    frames = [_body() for _ in range(30)]
    for i in range(30):
        frames[i][10] = [0.5 + 0.02 * i, 0.5, 0.9]                                      # 0.02 of the picture a sample is about 0.05 body heights
    assert _run(frames) == frames


def test_smooth_track_runs_the_guard_first():
    frames = [_body() for _ in range(30)]
    frames[10] = [[0.5, 0.3 + 0.02 * k, 0.9] for k in range(17)]
    ts = [i / 30 for i in range(30)]
    out = smooth.smooth_track(ts, frames, W, H, BODY)
    ys = [p[1] for p in out[10]]
    assert max(ys) - min(ys) > 0.2                                                     # not the squiggle's 0.32 tall sliver with no width... a held body
    xs = [p[0] for p in out[10]]
    assert max(xs) - min(xs) > 0.05


def test_a_blurred_frame_with_faint_shoulders_and_arms_is_held_even_when_its_shape_looks_fine():
    # IMG_1010 at about 0.6 s: a fast zoom drops the shoulder, elbow and hip scores to 0.21 to 0.29, under the 0.3 line the old guard waited for
    frames = [_body() for _ in range(30)]
    for k in smooth.CORE_ARM:
        frames[18][k][2] = 0.25
    out = _run(frames)
    assert out[18] is not None
    assert [p[:2] for p in out[18]] == [p[:2] for p in out[17]]
    assert all(p[2] <= smooth.HOLD_SCORE for p in out[18])


def test_the_drawing_line_and_the_guard_line_are_the_same():
    assert smooth.MIN_SCORE == smooth.SURE == 0.3


def test_a_clip_that_is_faint_throughout_is_not_thrown_away():
    frames = [_body() for _ in range(30)]
    for f in frames:
        for k in smooth.CORE_ARM:
            f[k][2] = 0.25
    assert all(o is not None for o in _run(frames))
