"""Synthetic strikes. No real footage: the ball is drawn from a known flight."""

import numpy as np

from netlab import synth
from netlab.config import ShotConfig
from netlab.detect import Detection
from netlab.pipeline import interpret
from netlab.shot import Contact, estimate_exit, find_contact, project_runs, ray_direction, wagon_angle_deg, wagon_direction
from netlab.track import Tracker

from .conftest import track_from


def _delivery():
    return synth.Delivery(bounce_xy=(0.12, 6.4), horizontal_speed_ms=122 / 3.6)


def _shot_track(cam, wagon, launch, speed, handedness="RHB", noise=0.0, seed=0):
    spec = synth.ShotSpec(wagon, launch, speed, handedness=handedness, duration_s=0.22)
    sf = synth.simulate_shot(_delivery(), spec, 240)
    rng = np.random.default_rng(seed) if noise else None
    px = synth.ball_pixels(cam, sf.flight, noise_px=noise, rng=rng)
    return spec, sf, track_from(px)


def test_a_delivery_with_no_shot_has_no_contact(cam, cal):
    rng = np.random.default_rng(4)
    for seed in range(8):
        fl = synth.simulate(_delivery(), 240, offset_frames=seed * 0.11)
        px = synth.ball_pixels(cam, fl, noise_px=0.5, rng=rng)
        assert find_contact(track_from(px), cal, 240) is None


def test_ray_passes_through_a_projected_point(cam):
    p = np.array([0.2, 5.0, 0.8])
    u, v = cam.project([p])[0]
    direction = ray_direction(cam, float(u), float(v))
    closest = cam.position + direction * np.dot(p - cam.position, direction)
    assert np.linalg.norm(closest - p) < 1e-3


def test_wagon_angle_flips_with_the_hands():
    # Off side is +x for a right-hander and -x for a left-hander. Straight back at the bowler is 0.
    assert wagon_angle_deg(0.0, 10.0, "RHB") == 0.0
    assert abs(wagon_angle_deg(10.0, 0.0, "RHB") - 90.0) < 1e-6
    assert abs(wagon_angle_deg(-10.0, 0.0, "LHB") - 90.0) < 1e-6
    assert abs(wagon_angle_deg(10.0, 0.0, "LHB") - (-90.0)) < 1e-6
    assert wagon_direction(55) == "cover"
    assert wagon_direction(-80) == "square_leg"
    assert wagon_direction(5) == "straight"
    assert wagon_direction(175) == "behind"


def test_exit_from_a_known_contact_holds_a_straight_drive(cam, cal):
    spec, sf, tr = _shot_track(cam, wagon=0, launch=8, speed=26)
    i = int(round(sf.contact_time * 240))
    px = synth.ball_pixels(cam, sf.flight)
    contact = Contact(sf.contact_time * 240, float(px[i, 0]), float(px[i, 1]), 30.0, (float(sf.contact_xyz[0]), float(sf.contact_xyz[1])))
    est = estimate_exit(tr, contact, cal, 240, cam, "RHB", ShotConfig())
    assert est is not None
    assert abs(est.wagon_deg - 0.0) < 6
    assert est.low_kmh <= spec.exit_speed_ms * 3.6 <= est.high_kmh
    assert abs(est.launch_deg - spec.launch_deg) < 6


def test_cover_pull_and_point_from_either_end(cam, cal, batter_cam, batter_cal):
    cases = [
        (cam, cal, "behind_bowler", "RHB", 55, 12, 28),
        (cam, cal, "behind_bowler", "RHB", -80, 10, 24),
        (cam, cal, "behind_bowler", "LHB", 50, 12, 27),
        (batter_cam, batter_cal, "behind_batter", "RHB", 55, 12, 28),
        (batter_cam, batter_cal, "behind_batter", "LHB", -75, 11, 25),
    ]
    for camera, calib, end, hand, wagon, launch, speed in cases:
        _spec, sf, tr = _shot_track(camera, wagon, launch, speed, hand, noise=0.35, seed=abs(wagon) + len(hand) * 17)
        res = interpret(tr, calib, 240, handedness=hand, camera_end=end, camera=camera)
        shot = res.story.shot
        assert shot.source == "tracker", (end, hand, wagon)
        assert abs(shot.wagon_angle_deg - wagon) < 8, (end, hand, wagon, shot.wagon_angle_deg)
        assert shot.exit_speed.low <= speed * 3.6 <= shot.exit_speed.high
        assert shot.handedness == hand and shot.camera_end == end
        assert res.story.outcome.projected is True and res.story.outcome.simulated is True
        assert res.story.outcome.runs in (0, 1, 2, 3, 4, 6)
        assert "shot_speed" in res.story.measured and "shot_speed" not in res.story.not_measured
        assert "launch_angle" in res.story.measured
        assert res.story.exit_track and res.story.exit_track[0].frame >= int(sf.contact_time * 240) - 2
        # The bowling numbers are still there.
        assert res.story.delivery.pitch_point_m is not None
        assert abs(res.story.delivery.pitch_point_m.y - 6.4) < 0.6
        assert res.story.delivery.pace_kmh.low <= sf.flight.release_speed_kmh <= res.story.delivery.pace_kmh.high


def test_same_shot_agrees_from_both_ends(cam, cal, batter_cam, batter_cal):
    angles = []
    for camera, calib, end in ((cam, cal, "behind_bowler"), (batter_cam, batter_cal, "behind_batter")):
        _spec, _sf, tr = _shot_track(camera, 55, 12, 28, noise=0.25, seed=9)
        res = interpret(tr, calib, 240, camera_end=end, camera=camera)
        angles.append(res.story.shot.wagon_angle_deg)
    assert abs(angles[0] - angles[1]) < 8


def test_missing_camera_pose_stays_a_low_confidence_estimate(cam, cal):
    from dataclasses import replace

    bare = replace(cal, camera=None)
    _spec, _sf, tr = _shot_track(cam, 55, 12, 28, noise=0.2, seed=11)
    res = interpret(tr, bare, 240, camera_end="behind_bowler")
    shot = res.story.shot
    assert shot.source == "tracker" and shot.contact_frame is not None
    assert shot.exit_speed is None and shot.wagon_angle_deg is None
    assert "shot_speed" in res.story.not_measured
    assert res.story.outcome.projected is False and res.story.outcome.simulated is False
    assert res.story.exit_track
    assert any("camera pose" in note for note in res.story.notes)


def test_tracker_follows_the_ball_into_the_exit(cam):
    _spec, sf, _tr = _shot_track(cam, 55, 12, 28)
    px = synth.ball_pixels(cam, sf.flight)
    tracker = Tracker(fps=240)
    for i, p in enumerate(px):
        tracker.update(i, [Detection(float(p[0]), float(p[1]), 0.9)])
    done = tracker.finish()
    assert done is not None
    frames = [p.frame for p in done.measured]
    assert min(frames) < 5
    assert max(frames) > sf.contact_time * 240 + 8


def test_simulated_runs_cover_every_score():
    # Speeds are m/s. These are projections, checked against the model itself.
    cases = [
        (12.0, 0.0, 0.0, 0),
        (12.0, 22.0, 0.0, 1),
        (15.0, 38.0, 0.0, 2),
        (19.0, 36.0, 0.0, 3),
        (21.0, 28.0, 40.0, 4),
        (28.0, 34.0, 15.0, 6),
    ]
    for speed, launch, wagon, runs in cases:
        horizontal = speed * np.cos(np.radians(launch))
        vel = (
            float(horizontal * np.sin(np.radians(wagon))),
            float(horizontal * np.cos(np.radians(wagon))),
            float(speed * np.sin(np.radians(launch))),
        )
        projected = project_runs((0.0, 1.22, 0.6), vel)
        assert projected.runs == runs, (speed, launch, wagon, projected)
        assert projected.projected is True and projected.simulated is True
        assert projected.runs in (0, 1, 2, 3, 4, 6)


def _pt(frame: int, x: float, y: float, detected: bool = True):
    from netlab.track import TrackPoint

    return TrackPoint(frame, x, y, detected, 0.9)


def test_contact_is_the_first_frame_the_ball_is_on_the_measured_bat(cam, cal):
    from netlab.shot import BatSegment, first_touch
    from netlab.track import Track

    # A ball moving left to right along y=100 while a bat stands on x=130 from y=60 (hands) to y=140 (toe)
    track = Track(points=[_pt(f, 100.0 + 3 * (f - 10), 100.0) for f in range(10, 24)])
    bat = [BatSegment(f, (130.0, 60.0), (130.0, 140.0)) for f in range(10, 24)]
    got = first_touch(track, bat, 20.0, 240.0)
    assert got is not None
    frame, x, _y = got
    # The ball is 3 px a frame, so it meets the bat's half width (about 4.8 px) at x of about 125.2: frame 19, not the turn frame 20
    assert frame == 19
    assert x < 130.0


def test_no_measured_bat_or_no_touch_means_no_ball_on_bat_claim(cam, cal):
    from netlab.shot import BatSegment, first_touch
    from netlab.track import Track

    track = Track(points=[_pt(f, 100.0 + 3 * (f - 10), 100.0) for f in range(10, 24)])
    assert first_touch(track, [], 20.0, 240.0) is None
    far = [BatSegment(f, (300.0, 60.0), (300.0, 140.0)) for f in range(10, 24)]
    assert first_touch(track, far, 20.0, 240.0) is None
    # Only the handle end of the line is near the ball: that is the hands, not the blade
    handle_only = [BatSegment(f, (100.0 + 3 * (f - 10), 100.0), (100.0 + 3 * (f - 10), 300.0)) for f in range(10, 24)]
    assert first_touch(track, handle_only, 20.0, 240.0) is None


def test_find_contact_labels_itself_estimated_without_a_bat(cam, cal):
    _spec, _sf, tr = _shot_track(cam, wagon=0, launch=8, speed=26)
    contact = find_contact(tr, cal, 240)
    if contact is not None:
        assert contact.kind == "estimated"
        assert find_contact(tr, cal, 240, bat=[]).kind == "estimated"
