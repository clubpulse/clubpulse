"""A sanity guard, then temporal smoothing for the batter's joints: a One Euro filter (Casiez et al. 2012), so a still joint does not jitter and a fast one does not lag.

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
MIN_SCORE = 0.3      # below this a joint is passed through untouched and restarts its filter. The same line the drawing uses, so a joint too faint to trust is never drawn as sure
MAX_GAP_S = 0.25
MAX_SPEED = 14.0     # body heights per second: no joint of a batter moves faster (a fast wrist in a swing is about 6)
MIN_JUMP = 0.3       # body heights: the smallest step ever called a jump, so a long gap between samples is not
PERSIST = 2          # a new position seen this many samples in a row is real (the batter did move), not a one-frame error
MAX_HOLD = 3         # samples a collapsed or jumping frame is held before it is dropped
HOLD_SCORE = 0.25    # a held joint is no longer drawn as a sure one
TORSO_MIN, TORSO_MAX = 0.4, 2.2   # the torso of a frame against the clip's median; outside this the body has collapsed (a fast zoom) or blown up
SPAN_MIN = 0.25      # the width of the body against its height, against the clip's median; a vertical squiggle is far under it
SURE = 0.3           # a joint counts for these checks only when it is at least this sure
CORE_ARM = (5, 6, 7, 8, 11, 12)   # shoulders, elbows, hips: when any of these is under SURE the frame is not a body worth drawing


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


def _dist(a: tuple[float, float], b: tuple[float, float]) -> float:
    return math.hypot(a[0] - b[0], a[1] - b[1])


def _torso(row: list[list[float]], kx: float, ky: float) -> float | None:
    """Mid-shoulder to mid-hip length in body heights, or None when those four joints are not all sure."""
    if len(row) < 13 or min(row[j][2] for j in (5, 6, 11, 12)) < SURE:
        return None
    sx, sy = (row[5][0] + row[6][0]) / 2 * kx, (row[5][1] + row[6][1]) / 2 * ky
    hx, hy = (row[11][0] + row[12][0]) / 2 * kx, (row[11][1] + row[12][1]) / 2 * ky
    return math.hypot(sx - hx, sy - hy)


def _weak_core(row: list[list[float]]) -> bool:
    """True when a shoulder, elbow or hip is under SURE. A fast zoom blurs the body and these scores fall to about 0.2 to 0.3 while the joints
    pile into a vertical line; that frame must be held, not drawn."""
    return len(row) >= 13 and min(row[j][2] for j in CORE_ARM) < SURE


def _span(row: list[list[float]], kx: float, ky: float) -> float | None:
    """Width over height of the sure joints, or None with fewer than eight."""
    pts = [(p[0] * kx, p[1] * ky) for p in row if p[2] >= SURE]
    if len(pts) < 8:
        return None
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    return (max(xs) - min(xs)) / max(1e-6, max(ys) - min(ys))


def _median(v: list[float]) -> float | None:
    if len(v) < 5:
        return None
    v = sorted(v)
    return v[len(v) // 2]


def guard_track(ts: list[float], frames: list[list[list[float]] | None], width: int, height: int, body_height_px: float) -> list[list[list[float]] | None]:
    """Reject what no body can do, before it is smoothed, so a fast camera zoom does not leave a squiggle in the track.

    * A frame whose body has collapsed (its torso is a fraction of the clip's usual, or its width is a sliver of its height) is held as the last good
      frame for up to `MAX_HOLD` samples with its joints marked unsure, then dropped. It is never bridged further.
    * A joint that moves further in one sample than `MAX_SPEED` allows is held where it was; if it stays at the new place for `PERSIST` samples
      the move was real and it follows.
    Pure and deterministic. The same input gives the same output.
    """
    if not frames or body_height_px <= 0:
        return [None if f is None else [list(p) for p in f] for f in frames]
    kx, ky = width / body_height_px, height / body_height_px
    torsos = [t for f in frames if f and (t := _torso(f, kx, ky)) is not None]
    spans = [t for f in frames if f and (t := _span(f, kx, ky)) is not None]
    med_t, med_s = _median(torsos), _median(spans)
    out: list[list[list[float]] | None] = []
    last_good: list[list[float]] | None = None
    held = 0
    n = max((len(f) for f in frames if f), default=0)
    pos: list[tuple[float, float] | None] = [None] * n       # each joint's last accepted place, in body heights
    last_t = [0.0] * n
    pend: list[tuple[float, float, int] | None] = [None] * n  # a joint's candidate new place and how many samples it has held
    for t, f in zip(ts, frames, strict=True):
        if f is None:
            out.append(None)
            continue
        tor, sp = _torso(f, kx, ky), _span(f, kx, ky)
        # A body that is sure elsewhere in the clip but whose core and arms drop under SURE here is a blurred frame, even when its shape still looks fine
        weak = med_t is not None and _weak_core(f)
        collapsed = weak or (med_t is not None and tor is not None and not TORSO_MIN * med_t <= tor <= TORSO_MAX * med_t) or \
                    (med_s is not None and sp is not None and sp < SPAN_MIN * med_s)
        if collapsed:
            if last_good is not None and held < MAX_HOLD:
                held += 1
                out.append([[x, y, min(s, HOLD_SCORE)] for x, y, s in last_good])
            else:
                out.append(None)
            continue
        held = 0
        row = []
        for j, (x, y, s) in enumerate(f):
            here = (x * kx, y * ky)
            if s < MIN_SCORE:
                row.append([x, y, s])
                pend[j] = None
                continue
            prev_pos = pos[j]
            dt = t - last_t[j]
            if prev_pos is not None and 0 < dt <= MAX_GAP_S and _dist(here, prev_pos) > max(MIN_JUMP, MAX_SPEED * dt):
                cand = pend[j]
                count = cand[2] + 1 if cand is not None and _dist(here, (cand[0], cand[1])) <= max(MIN_JUMP, MAX_SPEED * dt) else 1
                pend[j] = (here[0], here[1], count)
                if count < PERSIST:
                    row.append([prev_pos[0] / kx, prev_pos[1] / ky, min(s, HOLD_SCORE)])
                    last_t[j] = t
                    continue
            pend[j] = None
            pos[j], last_t[j] = here, t
            row.append([x, y, s])
        last_good = row
        out.append(row)
    return out


def smooth_track(ts: list[float], frames: list[list[list[float]] | None], width: int, height: int, body_height_px: float) -> list[list[list[float]] | None]:
    """`frames[i]` is 17 [x, y, score] with x and y as fractions of the picture, or None. Returns the same shape, smoothed. `ts` are seconds."""
    if not frames or body_height_px <= 0:
        return [None if f is None else [list(p) for p in f] for f in frames]
    frames = guard_track(ts, frames, width, height, body_height_px)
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
