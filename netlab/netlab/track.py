"""Ball tracker: a constant-acceleration Kalman filter on pixel position.

Detections are gated by Mahalanobis distance, short gaps are filled from the filter's prediction, stray points are
dropped, and tracks with too few points are discarded. Only real detections feed the bounce fit; filled points are
marked so nothing downstream mistakes a guess for a measurement.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field

import numpy as np
from filterpy.kalman import KalmanFilter

from .config import TrackerConfig
from .detect import Detection


@dataclass
class TrackPoint:
    frame: int
    x: float
    y: float
    detected: bool  # False means filled from the prediction
    conf: float = 0.0
    vx: float = 0.0
    vy: float = 0.0


@dataclass
class Track:
    points: list[TrackPoint] = field(default_factory=list)

    @property
    def measured(self) -> list[TrackPoint]:
        return [p for p in self.points if p.detected]

    def __len__(self) -> int:
        return len(self.measured)


def _make_filter(x: float, y: float, cfg: TrackerConfig) -> KalmanFilter:
    # State [x, vx, ax, y, vy, ay], one frame per step
    kf = KalmanFilter(dim_x=6, dim_z=2)
    f1 = np.array([[1, 1, 0.5], [0, 1, 1], [0, 0, 1]], float)
    kf.F = np.block([[f1, np.zeros((3, 3))], [np.zeros((3, 3)), f1]])
    kf.H = np.zeros((2, 6))
    kf.H[0, 0] = kf.H[1, 3] = 1.0
    base = np.array([[1 / 20, 1 / 8, 1 / 6], [1 / 8, 1 / 3, 1 / 2], [1 / 6, 1 / 2, 1]], float)
    kf.Q = np.block([[cfg.process_noise * base, np.zeros((3, 3))], [np.zeros((3, 3)), cfg.process_noise_y * base]])
    kf.R = np.eye(2) * cfg.measurement_sigma_px**2
    kf.x = np.array([x, 0, 0, y, 0, 0], float).reshape(6, 1)
    p1 = np.diag([25.0, 20.0**2, 5.0**2])
    kf.P = np.block([[p1, np.zeros((3, 3))], [np.zeros((3, 3)), p1]])
    return kf


class _Active:
    __slots__ = ("kf", "track", "misses")

    def __init__(self, kf: KalmanFilter, track: Track):
        self.kf, self.track, self.misses = kf, track, 0


class Tracker:
    """Feed it one frame at a time with update(); call finish() for the best track.

    Several candidate tracks run in parallel, so a false detection that looks like a ball cannot hijack the tracker
    while the real ball goes unfollowed. The longest candidate wins at the end.
    """

    MAX_ACTIVE = 12

    def __init__(self, cfg: TrackerConfig = TrackerConfig(), fps: float = 240.0):  # noqa: B008
        self.cfg = cfg
        self.fps = fps
        # The gap allowance is a time, so it means the same thing at 60 and 240 fps
        self.max_gap_frames = max(1, round(cfg.max_gap_s * fps))
        self._active: list[_Active] = []
        self._done: list[Track] = []

    def predicted_position(self) -> tuple[float, float] | None:
        """Where the best candidate expects the ball next frame, to help the detector look closer there."""
        if not self._active:
            return None
        best = max(self._active, key=lambda a: len(a.track))
        f = best.kf.F @ best.kf.x
        return float(f[0, 0]), float(f[3, 0])

    def _close(self, a: _Active) -> None:
        pts = a.track.points
        while pts and not pts[-1].detected:
            pts.pop()  # trailing guesses are not part of the track
        if len(a.track) >= self.cfg.min_fragment_points:
            self._done.append(a.track)

    def update(self, frame: int, detections: list[Detection]) -> None:
        cfg = self.cfg
        used: set[int] = set()
        survivors: list[_Active] = []
        for a in self._active:
            kf = a.kf
            kf.predict()
            s_inv = np.linalg.inv(kf.H @ kf.P @ kf.H.T + kf.R)
            best_i, best_key = None, None
            for i, d in enumerate(detections):
                r = np.array([[d.x], [d.y]]) - kf.H @ kf.x
                d2 = float((r.T @ s_inv @ r)[0, 0])
                if d2 < cfg.gate_chi2 and (best_key is None or (d2, -d.conf) < best_key):
                    best_i, best_key = i, (d2, -d.conf)
            if best_i is not None:
                d = detections[best_i]
                used.add(best_i)
                kf.update(np.array([d.x, d.y]))
                a.misses = 0
                a.track.points.append(TrackPoint(frame, d.x, d.y, True, d.conf, float(kf.x[1, 0]), float(kf.x[4, 0])))
            else:
                a.misses += 1
                if a.misses > self.max_gap_frames:
                    self._close(a)
                    continue
                a.track.points.append(TrackPoint(frame, float(kf.x[0, 0]), float(kf.x[3, 0]), False, 0.0,
                                                 float(kf.x[1, 0]), float(kf.x[4, 0])))
            survivors.append(a)
        # detections nobody claimed start new candidates
        for i, d in enumerate(detections):
            if i not in used and d.conf >= cfg.seed_confidence:
                survivors.append(_Active(_make_filter(d.x, d.y, cfg), Track([TrackPoint(frame, d.x, d.y, True, d.conf)])))
        if len(survivors) > self.MAX_ACTIVE:
            survivors.sort(key=lambda a: (len(a.track), -a.misses), reverse=True)
            for a in survivors[self.MAX_ACTIVE :]:
                self._close(a)
            survivors = survivors[: self.MAX_ACTIVE]
        self._active = survivors

    def finish(self) -> Track | None:
        for a in self._active:
            self._close(a)
        self._active = []
        if not self._done:
            return None
        best = stitch(self._done, self.fps, self.cfg)
        if best is None or len(best) < self.cfg.min_track_points:
            return None
        return reject_outliers(best, self.cfg.outlier_px)


def _edge_state(track: Track, end: bool, k: int = 4) -> tuple[float, float, float, float, int]:
    """Position, velocity (px per frame) and frame at one end of a track, from its last or first k real points."""
    pts = track.measured
    pts = pts[-k:] if end else pts[:k]
    t = np.array([p.frame for p in pts], float)
    x = np.array([p.x for p in pts], float)
    y = np.array([p.y for p in pts], float)
    if len(pts) >= 2 and t[-1] > t[0]:
        vx, vy = float(np.polyfit(t, x, 1)[0]), float(np.polyfit(t, y, 1)[0])
    else:
        vx = vy = 0.0
    p = pts[-1] if end else pts[0]
    return p.x, p.y, vx, vy, p.frame


def can_follow(a: Track, b: Track, fps: float, cfg: TrackerConfig = TrackerConfig()) -> bool:  # noqa: B008
    """Is b the continuation of a? They must agree on time, position and direction of motion.

    The vertical velocity is allowed to change, because the ball bounces in the gap. Sideways velocity is not,
    except across a very short gap where the ball stays in one place: that is a bat strike, and the exit
    direction is allowed to flip."""
    ax, ay, avx, avy, af = _edge_state(a, end=True)
    bx, by, bvx, bvy, bf = _edge_state(b, end=False)
    gap = bf - af
    if gap < 1 or gap > max(1, round(cfg.max_stitch_s * fps)):
        return False
    hop = math.hypot(bx - ax, by - ay)
    incoming, outgoing = math.hypot(avx, avy), math.hypot(bvx, bvy)
    if gap <= cfg.impact_gap_frames and hop <= (max(incoming, outgoing) * gap + cfg.stitch_pos_tol_px) * 1.5:
        return True
    # sideways: where a was heading must meet where b starts (a little room for perspective curvature)
    tol_x = cfg.stitch_pos_tol_px + 0.3 * abs(avx) * gap + 0.5 * abs(bvx - avx) * gap
    if abs(bx - (ax + avx * gap)) > tol_x:
        return False
    if avx * bvx < 0 and min(abs(avx), abs(bvx)) > 1.0:
        return False  # opposite sideways direction
    # overall distance: no further than the ball could have travelled in the gap
    reach = 0.5 * (math.hypot(avx, avy) + math.hypot(bvx, bvy)) * gap * 1.3 + cfg.stitch_pos_tol_px
    return math.hypot(bx - ax, by - ay) <= reach


def stitch(tracks: list[Track], fps: float, cfg: TrackerConfig = TrackerConfig()) -> Track | None:  # noqa: B008
    """Join pieces of one delivery into the longest consistent chain (by real detections)."""
    ts = sorted(tracks, key=lambda t: t.measured[0].frame)
    best_score = [len(t) for t in ts]
    prev = [-1] * len(ts)
    for j in range(len(ts)):
        for i in range(j):
            if ts[i].measured[-1].frame < ts[j].measured[0].frame and can_follow(ts[i], ts[j], fps, cfg):
                if best_score[i] + len(ts[j]) > best_score[j]:
                    best_score[j], prev[j] = best_score[i] + len(ts[j]), i
    j = max(range(len(ts)), key=lambda k: best_score[k])
    chain = []
    while j != -1:
        chain.append(ts[j])
        j = prev[j]
    chain.reverse()
    return Track([p for t in chain for p in t.points])


def reject_outliers(track: Track, max_px: float) -> Track:
    """Drop a detected point that sits far off the straight line between its two detected neighbours."""
    pts = track.measured
    keep = {id(p) for p in pts}
    for i in range(1, len(pts) - 1):
        a, p, b = pts[i - 1], pts[i], pts[i + 1]
        t = (p.frame - a.frame) / max(b.frame - a.frame, 1)
        ex, ey = a.x + t * (b.x - a.x), a.y + t * (b.y - a.y)
        # The bounce bends the path vertically, so be strict sideways and lenient up and down
        if abs(p.x - ex) > max_px or abs(p.y - ey) > 3 * max_px:
            keep.discard(id(p))
    return Track([p for p in track.points if (not p.detected) or id(p) in keep])
