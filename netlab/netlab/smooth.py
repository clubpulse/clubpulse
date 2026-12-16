"""Temporal smoothing for the batter's joints: a One Euro filter (Casiez et al. 2012), so a still joint does not jitter and a fast one does not lag.

Pure and deterministic: the same keypoints in, the same keypoints out. It runs after the whole clip is read, over the sampled frames in time order.
Coordinates are first turned into body heights (pixels divided by the batter's height in the picture), so the same settings suit a batter 25 yards
away and one next to the camera. A joint the model is unsure of is neither smoothed nor used to smooth its neighbours in time; a gap of more
than `MAX_GAP_S` starts that joint's filter again, so a lost batter is never bridged.
"""

from __future__ import annotations

import math

MIN_CUTOFF = 1.2     # Hz: how hard a still joint is held
BETA = 2.5           # how quickly the cutoff opens as a joint speeds up (body heights per second)
D_CUTOFF = 1.0       # Hz: smoothing of the speed estimate itself
MIN_SCORE = 0.2      # below this a joint is passed through untouched and restarts its filter
MAX_GAP_S = 0.25


def _alpha(cutoff: float, dt: float) -> float:
    tau = 1.0 / (2.0 * math.pi * cutoff)
    return 1.0 / (1.0 + tau / dt)


class OneEuro:
    def __init__(self) -> None:
        self.t: float | None = None
        self.x = 0.0
        self.dx = 0.0

    def reset(self) -> None:
        self.t = None

    def __call__(self, t: float, x: float) -> float:
        if self.t is None or t <= self.t:
            self.t, self.x, self.dx = t, x, 0.0
            return x
        dt = t - self.t
        raw_dx = (x - self.x) / dt
        a_d = _alpha(D_CUTOFF, dt)
        self.dx = a_d * raw_dx + (1.0 - a_d) * self.dx
        cutoff = MIN_CUTOFF + BETA * abs(self.dx)
        a = _alpha(cutoff, dt)
        self.x = a * x + (1.0 - a) * self.x
        self.t = t
        return self.x


def smooth_track(ts: list[float], frames: list[list[list[float]] | None], width: int, height: int, body_height_px: float) -> list[list[list[float]] | None]:
    """`frames[i]` is 17 [x, y, score] with x and y as fractions of the picture, or None. Returns the same shape, smoothed. `ts` are seconds."""
    if not frames or body_height_px <= 0:
        return [None if f is None else [list(p) for p in f] for f in frames]
    kx, ky = width / body_height_px, height / body_height_px     # fraction of picture -> body heights
    n = max((len(f) for f in frames if f), default=0)
    fx = [OneEuro() for _ in range(n)]
    fy = [OneEuro() for _ in range(n)]
    last = [-1e9] * n
    out: list[list[list[float]] | None] = []
    for t, f in zip(ts, frames, strict=True):
        if f is None:
            out.append(None)
            continue
        row = []
        for j, (x, y, s) in enumerate(f):
            if s < MIN_SCORE:
                fx[j].reset()
                fy[j].reset()
                row.append([x, y, s])
                continue
            if t - last[j] > MAX_GAP_S:
                fx[j].reset()
                fy[j].reset()
            last[j] = t
            row.append([round(fx[j](t, x * kx) / kx, 4), round(fy[j](t, y * ky) / ky, 4), s])
        out.append(row)
    return out
