"""Synthetic deliveries: a ball with known pitch point and pace, filmed by a known camera.

Used by the tests and by `netlab synth` to make a test clip, so nothing here needs a real video. The physics is
simple on purpose (gravity, a bounce that loses some speed, no swing, no drag), so the answers are exactly known.
"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

import cv2
import numpy as np

from .config import BALL_DIAMETER_M, CREASE_CORNERS_M, EXTRA_POINTS_M, PITCH_LENGTH_M

G = 9.81


@dataclass(frozen=True)
class Camera:
    position: np.ndarray
    right: np.ndarray
    up: np.ndarray
    forward: np.ndarray
    focal_px: float
    size: tuple[int, int]

    @staticmethod
    def look_at(position, target, focal_px: float, size: tuple[int, int]) -> Camera:
        p, t = np.asarray(position, float), np.asarray(target, float)
        f = (t - p) / np.linalg.norm(t - p)
        r = np.cross(f, [0.0, 0.0, 1.0])
        r /= np.linalg.norm(r)
        u = np.cross(r, f)
        return Camera(p, r, u, f, focal_px, size)

    def project(self, pts) -> np.ndarray:
        d = np.asarray(pts, float).reshape(-1, 3) - self.position
        z = d @ self.forward
        w, h = self.size
        return np.stack([w / 2 + self.focal_px * (d @ self.right) / z, h / 2 - self.focal_px * (d @ self.up) / z], axis=1)

    def depth(self, pt) -> float:
        return float((np.asarray(pt, float) - self.position) @ self.forward)


def behind_bowler_camera(height: float = 1.8, back: float = 6.4, offset: float = 0.7,
                         focal_px: float = 1200.0, size: tuple[int, int] = (1280, 720)) -> Camera:
    """On a stand behind the bowler's arm, at head height, looking down the pitch."""
    return Camera.look_at([offset, PITCH_LENGTH_M + back, height], [0.0, 9.0, 0.5], focal_px, size)


@dataclass(frozen=True)
class Delivery:
    bounce_xy: tuple[float, float]  # where it pitches, pitch metres
    horizontal_speed_ms: float  # until the bounce
    release_y: float = 18.6
    release_x: float = 0.1
    release_height: float = 2.1
    restitution: float = 0.62
    ground_speed_kept: float = 0.82


@dataclass(frozen=True)
class Flight:
    t: np.ndarray  # seconds since release
    xyz: np.ndarray
    bounce_time: float
    release_speed_kmh: float  # 3D speed at release
    mean_speed_kmh: float  # path length over time, release to bounce


def simulate(d: Delivery, fps: float, offset_frames: float = 0.0, after_bounce_s: float = 0.12) -> Flight:
    """Positions at each frame time from the first frame after release (`offset_frames` of a frame into it)."""
    bx, by = d.bounce_xy
    dist = float(np.hypot(bx - d.release_x, by - d.release_y))
    tb = dist / d.horizontal_speed_ms
    ux, uy = (bx - d.release_x) / dist, (by - d.release_y) / dist
    vz0 = (0.5 * G * tb**2 - d.release_height) / tb
    vzb = vz0 - G * tb  # downwards (negative) at the bounce
    times = (np.arange(0, int((tb + after_bounce_s) * fps) + 1) + offset_frames) / fps
    out = []
    for t in times:
        if t <= tb:
            out.append([d.release_x + ux * d.horizontal_speed_ms * t, d.release_y + uy * d.horizontal_speed_ms * t,
                        d.release_height + vz0 * t - 0.5 * G * t * t])
        else:
            s, vh = t - tb, d.horizontal_speed_ms * d.ground_speed_kept
            vz = -vzb * d.restitution
            out.append([bx + ux * vh * s, by + uy * vh * s, max(0.0, vz * s - 0.5 * G * s * s)])
    ts = np.linspace(0, tb, 400)
    path = np.stack([d.release_x + ux * d.horizontal_speed_ms * ts, d.release_y + uy * d.horizontal_speed_ms * ts,
                     d.release_height + vz0 * ts - 0.5 * G * ts**2], axis=1)
    length = float(np.sum(np.linalg.norm(np.diff(path, axis=0), axis=1)))
    return Flight(times, np.asarray(out), float(tb), float(np.hypot(d.horizontal_speed_ms, vz0) * 3.6), length / tb * 3.6)


def calibration_points(cam: Camera, names: list[str], noise_px: float = 0.0, rng: np.random.Generator | None = None):
    """The pixels where a camera would see named pitch points, for building a calibration."""
    table = {**CREASE_CORNERS_M, **EXTRA_POINTS_M}
    world = [table[n] for n in names]
    px = cam.project([[x, y, 0.0] for x, y in world])
    if noise_px and rng is not None:
        px = px + rng.normal(0, noise_px, px.shape)
    return [tuple(map(float, p)) for p in px], world


def ball_pixels(cam: Camera, flight: Flight, noise_px: float = 0.0, rng: np.random.Generator | None = None) -> np.ndarray:
    px = cam.project(flight.xyz)
    if noise_px and rng is not None:
        px = px + rng.normal(0, noise_px, px.shape)
    return px


def render_clip(path: str | Path, cam: Camera, flight: Flight, fps: float, lead_frames: int = 12, tail_frames: int = 6,
                noise: float = 3.0, seed: int = 0, hide: set[int] | None = None,
                resting_px: list[tuple[float, float]] | None = None) -> int:
    """Write a clip of the flight on a plain scene. Returns the frame index of the first ball frame. Use .avi (MJPG).

    hide: flight sample numbers where the ball is not drawn (hidden behind the bowler, lost at the bounce).
    resting_px: pixel positions of balls lying still in the scene.
    """
    rng = np.random.default_rng(seed)
    w, h = cam.size
    scene = np.full((h, w, 3), 90, np.uint8)
    corners = cam.project([[x, y, 0.0] for x, y in CREASE_CORNERS_M.values()]).astype(np.int32)
    cv2.fillConvexPoly(scene, corners[[0, 1, 2, 3]], (120, 135, 120))
    for name in ("striker_stumps", "bowler_stumps"):
        x, y = EXTRA_POINTS_M[name]
        cv2.circle(scene, tuple(int(v) for v in cam.project([[x, y, 0.0]])[0]), 3, (200, 200, 200), -1)
    for rx, ry in resting_px or []:
        cv2.circle(scene, (int(round(rx)), int(round(ry))), 4, (255, 255, 255), -1, cv2.LINE_AA)
    px = cam.project(flight.xyz)
    path = str(path)
    codec = cv2.VideoWriter_fourcc(*("MJPG" if path.endswith(".avi") else "mp4v"))
    out = cv2.VideoWriter(path, codec, fps, (w, h))
    if not out.isOpened():
        raise RuntimeError("Could not open a video writer here.")
    for i in range(lead_frames + len(px) + tail_frames):
        frame = scene.copy()
        j = i - lead_frames
        if 0 <= j < len(px) and j not in (hide or set()):
            r = max(2.5, cam.focal_px * BALL_DIAMETER_M / 2 / max(cam.depth(flight.xyz[j]), 1.0))
            cv2.circle(frame, (int(round(px[j, 0] * 16)), int(round(px[j, 1] * 16))), int(round(r * 16)), (255, 255, 255), -1,
                       cv2.LINE_AA, shift=4)
        if noise:
            frame = np.clip(frame.astype(np.float32) + rng.normal(0, noise, frame.shape), 0, 255).astype(np.uint8)
        out.write(frame)
    out.release()
    return lead_frames
