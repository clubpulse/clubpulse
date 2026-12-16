"""Bat-ball contact, the exit into the net, and a simulated wagon wheel.

The bowling track is the ball up to the bounce. A strike is a sharp change in the ground-plane heading
near the batter, after which the ball leaves toward the net. Exit speed and launch angle come from a short
fit of that post-impact track against the camera pose. The wagon angle is in the batter's own frame:
0 degrees is straight back at the bowler, positive is the off side, negative is the leg side.

Simulated runs are a projection onto a standard club ground. They are not what the net stopped the ball
from doing, and every one of them is flagged projected and simulated.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

import numpy as np

from .bounce import find_bounce
from .calibrate import Calibration
from .config import ShotConfig, SimulationConfig
from .synth import Camera
from .track import Track

G = np.array([0.0, 0.0, -9.81])


@dataclass(frozen=True)
class Contact:
    frame: float
    x_px: float
    y_px: float
    turn_deg: float
    ground_xy: tuple[float, float]
    # "ball": the ball was seen touching a measured bat line. "estimated": taken from the turn of the ball's path alone.
    kind: str = "estimated"


@dataclass(frozen=True)
class BatSegment:
    """A bat line measured from the picture at one frame: the end at the hands and the toe, in pixels."""

    frame: int
    handle: tuple[float, float]
    toe: tuple[float, float]


# The bat's half width as a share of its length, and how far past the hands the ball must be to be on the blade
BAT_HALF_WIDTH = 0.06
BLADE_FROM = 0.3
TOUCH_WINDOW_S = 0.15


@dataclass(frozen=True)
class ExitEstimate:
    contact_frame: float
    contact_xyz: tuple[float, float, float] | None
    speed_ms: float
    low_kmh: int
    high_kmh: int
    mid_kmh: float
    launch_deg: float | None
    wagon_deg: float
    wagon_direction: str
    confidence: str
    notes: list[str]
    method: str  # "camera_ray" or "ground_plane"
    rms_px: float | None
    velocity_mps: tuple[float, float, float]


@dataclass(frozen=True)
class ProjectedRuns:
    runs: int
    why: str
    landing_m: float | None
    projected: bool = True
    simulated: bool = True


def wagon_direction(angle_deg: float) -> str:
    """A named sector of the wagon wheel. Positive angles are the off side."""
    a = abs(angle_deg)
    if a <= 12.0:
        return "straight"
    if a >= 168.0:
        return "behind"
    off_side = angle_deg > 0
    if off_side:
        if a < 40:
            return "long_off"
        if a < 70:
            return "cover"
        if a < 110:
            return "point"
        return "third_man"
    if a < 40:
        return "long_on"
    if a < 70:
        return "midwicket"
    if a < 110:
        return "square_leg"
    return "fine_leg"


def wagon_angle_deg(vx: float, vy: float, handedness: str) -> float:
    """Degrees from straight back at the bowler. Positive is the batter's off side."""
    off = vx if handedness == "RHB" else -vx
    return math.degrees(math.atan2(off, vy))


def launch_angle_deg(vx: float, vy: float, vz: float) -> float:
    return math.degrees(math.atan2(vz, math.hypot(vx, vy)))


def _turn_deg(v1: np.ndarray, v2: np.ndarray) -> float | None:
    n1, n2 = float(np.linalg.norm(v1)), float(np.linalg.norm(v2))
    if n1 < 1e-6 or n2 < 1e-6:
        return None
    c = float(np.clip(np.dot(v1, v2) / (n1 * n2), -1.0, 1.0))
    return float(np.degrees(np.arccos(c)))


def find_contact(track: Track, cal: Calibration, fps: float, cfg: ShotConfig = ShotConfig(), bat: list[BatSegment] | None = None) -> Contact | None:  # noqa: B008
    """The frame where the ball's image heading turns, after the bounce.

    The bounce is a kink of its own (the ball goes down, then up). A strike is the next change of
    direction, the one that sends the ball toward the net. A delivery with no strike returns None.
    The turn only narrows the search. With measured bat lines (`bat`), every frame in a short window around the turn is
    scanned and contact is the first frame the ball is on the bat line (kind "ball"). With none, or when the ball never
    reaches the bat, the turn's frame is kept and the contact is labelled "estimated": no ball-on-bat claim is made.
    """
    pts = track.measured
    w = cfg.window
    if len(pts) < 2 * w + 3:
        return None
    frames = np.array([p.frame for p in pts], float)
    xs = np.array([p.x for p in pts], float)
    ys = np.array([p.y for p in pts], float)
    bounce = find_bounce(track)
    found: list[tuple[int, float, float]] = []
    for i in range(w, len(pts) - w):
        if bounce is not None and frames[i] < bounce.frame + cfg.bounce_skip_frames:
            continue
        if bounce is None and i < 0.35 * len(pts):
            continue
        before = np.array([xs[i] - xs[i - w], ys[i] - ys[i - w]])
        after = np.array([xs[i + w] - xs[i], ys[i + w] - ys[i]])
        strike = _turn_deg(before, after)
        delta = float(np.linalg.norm(after - before)) / w
        if strike is None or strike < cfg.min_turn_deg or delta < cfg.min_delta_px:
            continue
        ground = cal.to_pitch([(float(xs[i]), float(ys[i]))])[0]
        if np.isfinite(ground).all() and float(ground[1]) > cfg.max_contact_y_m:
            continue
        found.append((i, strike, delta))
    if not found:
        return None
    cluster = [found[0]]
    for item in found[1:]:
        if item[0] - cluster[-1][0] <= 3:
            cluster.append(item)
        else:
            break
    i, strike, _delta = max(cluster, key=lambda item: item[2])
    frame, px, py = _refine_pixel(frames, xs, ys, i, w)
    ground = cal.to_pitch([(px, py)])[0]
    gx, gy = (float(ground[0]), float(ground[1])) if np.all(np.isfinite(ground)) else (0.0, 0.0)
    touch = first_touch(track, bat, frame, fps) if bat else None
    if touch is not None:
        t_frame, tx, ty = touch
        tg = cal.to_pitch([(tx, ty)])[0]
        tgx, tgy = (float(tg[0]), float(tg[1])) if np.all(np.isfinite(tg)) else (gx, gy)
        return Contact(float(t_frame), tx, ty, strike, (tgx, tgy), "ball")
    return Contact(frame, px, py, strike, (gx, gy))


def _on_bat(x: float, y: float, seg: BatSegment) -> bool:
    ax, ay = seg.handle
    bx, by = seg.toe
    dx, dy = bx - ax, by - ay
    length2 = dx * dx + dy * dy
    if length2 <= 0:
        return False
    u = max(0.0, min(1.0, ((x - ax) * dx + (y - ay) * dy) / length2))
    if u < BLADE_FROM:
        return False
    return math.hypot(x - (ax + u * dx), y - (ay + u * dy)) <= BAT_HALF_WIDTH * math.sqrt(length2)


def first_touch(track: Track, bat: list[BatSegment], around: float, fps: float) -> tuple[int, float, float] | None:
    """The first measured frame near `around` where the ball sits on the bat line, as (frame, x, y). Every frame of the track is
    looked at, not only the frames the turn was measured on. None when the ball is never on the bat in that window."""
    if not bat:
        return None
    half = max(2.0, TOUCH_WINDOW_S * fps)
    by_frame = {seg.frame: seg for seg in bat}
    frames = sorted(by_frame)
    for p in sorted(track.points, key=lambda q: q.frame):
        if abs(p.frame - around) > half or not p.detected:
            continue
        # The bat measured at the nearest frame, if that is within two frames of this one
        near = min(frames, key=lambda f: abs(f - p.frame))
        if abs(near - p.frame) > 2:
            continue
        if _on_bat(p.x, p.y, by_frame[near]):
            return p.frame, float(p.x), float(p.y)
    return None


def _refine_pixel(frames: np.ndarray, xs: np.ndarray, ys: np.ndarray, i: int, w: int) -> tuple[float, float, float]:
    """Sub-frame meeting point of the incoming and outgoing pixel lines."""
    tb = frames[i - w : i + 1]
    ta = frames[i : i + w + 1]
    if tb[-1] <= tb[0] or ta[-1] <= ta[0]:
        return float(frames[i]), float(xs[i]), float(ys[i])
    cb = np.polyfit(tb, np.stack([xs[i - w : i + 1], ys[i - w : i + 1]], axis=1), 1)
    ca = np.polyfit(ta, np.stack([xs[i : i + w + 1], ys[i : i + w + 1]], axis=1), 1)
    # Use whichever image axis bends more.
    axis = 0 if abs(float(ca[0, 0] - cb[0, 0])) >= abs(float(ca[0, 1] - cb[0, 1])) else 1
    denom = float(ca[0, axis] - cb[0, axis])
    frame = float(frames[i]) if abs(denom) < 1e-6 else float((cb[1, axis] - ca[1, axis]) / denom)
    frame = float(np.clip(frame, frames[max(0, i - 1)], frames[min(len(frames) - 1, i + 1)]))
    return frame, float(np.polyval(cb[:, 0], frame)), float(np.polyval(cb[:, 1], frame))


def ray_direction(cam: Camera, u: float, v: float) -> np.ndarray:
    """Unit ray from the camera through a pixel. Matches Camera.project."""
    w, h = cam.size
    rx = (u - w / 2) / cam.focal_px
    ry = (h / 2 - v) / cam.focal_px
    d = cam.forward + cam.right * rx + cam.up * ry
    n = float(np.linalg.norm(d))
    return d / n if n else cam.forward.copy()


def _fit_exit_ray(cam: Camera, obs: list[tuple[float, float, float]]) -> tuple[np.ndarray, np.ndarray, float] | None:
    """Fit contact point (on the first ray) and velocity. Returns (p0, velocity, rms pixels) or None.

    A slow ball a long way from the camera can mimic a fast ball near the batter for a few frames, so the
    fit is started from several points on the batter's half and penalised for leaving that half.
    """
    from scipy.optimize import least_squares

    t0, u0, v0 = obs[0]
    del t0
    ray0 = ray_direction(cam, u0, v0)

    def residual(params: np.ndarray) -> np.ndarray:
        dist, vx, vy, vz = (float(v) for v in params)
        p0 = cam.position + dist * ray0
        vel = np.array([vx, vy, vz])
        err = []
        for t, u, v in obs:
            pred = p0 + vel * t + 0.5 * G * t * t
            if not np.all(np.isfinite(pred)):
                return np.ones(len(obs) * 2 + 4) * 1e3
            proj = cam.project([pred])[0]
            err.append(float(proj[0] - u))
            err.append(float(proj[1] - v))
        # Stay on the batter's half, and off the ground by a plausible contact height.
        err.append(max(0.0, float(p0[1]) - 8.5) * 8.0)
        err.append(max(0.0, -1.5 - float(p0[1])) * 8.0)
        err.append(max(0.0, float(p0[2]) - 2.4) * 6.0)
        err.append(max(0.0, 0.02 - float(p0[2])) * 6.0)
        return np.asarray(err, float)

    seeds: list[float] = []
    if abs(float(ray0[2])) > 1e-3:
        for z_seed in (0.3, 0.6, 1.0, 1.5):
            seeds.append((z_seed - float(cam.position[2])) / float(ray0[2]))
    if abs(float(ray0[1])) > 1e-3:
        for y_seed in (1.5, 3.5, 5.5):
            seeds.append((y_seed - float(cam.position[1])) / float(ray0[1]))
    low = np.array([1.5, -80.0, -80.0, -40.0])
    high = np.array([40.0, 80.0, 80.0, 40.0])
    best: tuple[float, np.ndarray] | None = None
    t1, u1, v1 = obs[min(6, len(obs) - 1)]
    ray1 = ray_direction(cam, u1, v1)
    for dist0 in seeds:
        if not (1.5 <= dist0 <= 40.0) or t1 <= 1e-4:
            continue
        p0 = cam.position + dist0 * ray0
        dist1 = dist0
        if abs(float(ray1[2])) > 1e-3 and abs(float(p0[2] - cam.position[2])) > 0.05:
            dist1 = (float(p0[2]) - float(cam.position[2])) / float(ray1[2])
        p1 = cam.position + dist1 * ray1
        v_guess = (p1 - p0) / t1
        guess = np.array([dist0, float(v_guess[0]), float(v_guess[1]), float(v_guess[2])])
        guess = np.minimum(np.maximum(guess, low + 1e-3), high - 1e-3)
        sol = least_squares(residual, guess, bounds=(low, high), method="trf", xtol=1e-8)
        score = float(np.dot(sol.fun, sol.fun))
        pix = float(np.sqrt(np.mean(sol.fun[:-4] ** 2)))
        if best is None or score < best[0]:
            best = (score, pix, sol.x.copy())
    if best is None:
        return None
    _score, rms, params = best
    dist, vx, vy, vz = (float(v) for v in params)
    p0 = cam.position + dist * ray0
    return p0, np.array([vx, vy, vz]), rms


def _range_from_speeds(speeds_ms: list[float], fps: float, window_s: float) -> tuple[int, int, float]:
    mid = float(np.median(speeds_ms))
    frac = max(1.0 / max(fps * window_s, 1.0), 0.30)  # one camera's scale is loose, so the range is wide enough to hold the truth
    low = min(speeds_ms) * (1.0 - frac)
    high = max(speeds_ms) * (1.0 + frac)
    mid_kmh = mid * 3.6
    low_i, high_i = int(math.floor(low * 3.6)), int(math.ceil(high * 3.6))
    if low_i > int(math.floor(mid_kmh)):
        low_i = int(math.floor(mid_kmh))
    if high_i < int(math.ceil(mid_kmh)):
        high_i = int(math.ceil(mid_kmh))
    return low_i, high_i, mid_kmh


def estimate_exit(
    track: Track,
    contact: Contact,
    cal: Calibration,
    fps: float,
    camera: Camera | None,
    handedness: str,
    cfg: ShotConfig = ShotConfig(),  # noqa: B008
) -> ExitEstimate | None:
    """Exit velocity from the post-impact track. Uses the camera pose when the calibration has one."""
    window = contact.frame + cfg.fit_window_s * fps
    obs: list[tuple[float, float, float]] = [(0.0, contact.x_px, contact.y_px)]
    for p in track.measured:
        if contact.frame < p.frame <= window:
            obs.append(((p.frame - contact.frame) / fps, p.x, p.y))
    if len(obs) < cfg.min_exit_points:
        return None
    notes: list[str] = []
    method = "ground_plane"
    rms: float | None = None
    contact_xyz: tuple[float, float, float] | None = None
    launch: float | None = None
    speeds = []
    velocity = np.zeros(3)

    if camera is not None and camera.size == cal.image_size:
        fit = _fit_exit_ray(camera, obs)
        if fit is not None and fit[2] <= 6.0:
            p0, vel, rms = fit
            speeds = [float(np.linalg.norm(vel))]
            velocity = vel
            contact_xyz = (float(p0[0]), float(p0[1]), float(p0[2]))
            launch = launch_angle_deg(float(vel[0]), float(vel[1]), float(vel[2]))
            method = "camera_ray"
            notes.append("exit speed uses the camera pose stored with the calibration")
            if rms > 1.5:
                notes.append(f"the exit fit is loose ({rms:.1f} px)")
        else:
            return None
    else:
        return None

    vx, vy, vz = (float(v) for v in velocity)
    angle = wagon_angle_deg(vx, vy, handedness)
    low, high, mid = _range_from_speeds(speeds, fps, cfg.fit_window_s)
    if fps < cfg.min_fps_ok:
        notes.append(f"frame rate {fps:g} is under {cfg.min_fps_ok:g}")
    confidence = "low" if (fps < cfg.min_fps_ok or (rms is not None and rms > 2.0)) else "medium"
    if cfg.allow_high_confidence and confidence == "medium" and rms is not None and rms <= 0.6 and fps >= 200:
        confidence = "high"
    notes.append("the shot-speed range allows for single-camera scale error")
    return ExitEstimate(
        contact.frame, contact_xyz, float(np.linalg.norm(velocity)), low, high, mid, launch, angle,
        wagon_direction(angle), confidence, notes, method, rms, (vx, vy, vz),
    )


def _over_boundary(x: float, y: float, origin: tuple[float, float], cfg: SimulationConfig) -> bool:
    dx, dy = x - origin[0], y - origin[1]
    along = cfg.straight_m if dy >= 0 else cfg.behind_m
    if along <= 0 or cfg.square_m <= 0:
        return False
    return (dx / cfg.square_m) ** 2 + (dy / along) ** 2 >= 1.0


def project_runs(
    contact_xyz: tuple[float, float, float],
    velocity_mps: tuple[float, float, float],
    cfg: SimulationConfig = SimulationConfig(),  # noqa: B008
) -> ProjectedRuns:
    """Where this exit would have gone on a standard ground. Always simulated.

    A carry over the rope is 6. Reaching the rope on the bounce or along the ground is 4.
    Inside the rope, the landing distance from the impact maps to 0, 1, 2 or 3.
    """
    pos = np.array(contact_xyz, float)
    vel = np.array(velocity_mps, float)
    origin = (float(pos[0]), float(pos[1]))
    if pos[2] < 0.05:
        pos[2] = 0.05
    dt = 0.004
    landed = False
    landing: np.ndarray | None = None
    for _ in range(int(8.0 / dt)):
        vel = vel + G * dt
        pos = pos + vel * dt
        if _over_boundary(float(pos[0]), float(pos[1]), origin, cfg):
            on_full = (not landed) and float(pos[2]) > cfg.carry_height_m
            why = "simulated: carried over the boundary on the full" if on_full else "simulated: reached the boundary along the ground"
            return ProjectedRuns(6 if on_full else 4, why, None if landing is None else float(np.hypot(landing[0] - origin[0], landing[1] - origin[1])))
        if pos[2] <= 0.0 and not landed:
            pos[2] = 0.0
            vel[2] = abs(float(vel[2])) * cfg.restitution
            vel[0] *= cfg.roll_keep
            vel[1] *= cfg.roll_keep
            if vel[2] < cfg.bounce_vz_roll_mps:
                vel[2] = 0.0
                landed = True
                landing = pos.copy()
        if landed:
            speed = float(np.hypot(vel[0], vel[1]))
            if speed < 0.4:
                break
            drop = min(cfg.roll_decel_mps2 * dt, speed)
            vel[0] -= vel[0] / speed * drop
            vel[1] -= vel[1] / speed * drop
            vel[2] = 0.0
            pos[2] = 0.0
    end = landing if landing is not None else pos
    dist = float(np.hypot(end[0] - origin[0], end[1] - origin[1]))
    if dist <= cfg.run_0_max_m:
        runs = 0
    elif dist <= cfg.run_1_max_m:
        runs = 1
    elif dist <= cfg.run_2_max_m:
        runs = 2
    else:
        runs = 3
    return ProjectedRuns(runs, f"simulated: stopped inside the ground, {dist:.0f} m from the impact", dist)
