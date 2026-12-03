"""Ball tracker: a constant-acceleration Kalman filter on pixel position.

Detections are gated by Mahalanobis distance, short gaps are filled from the filter's prediction, stray points are
dropped, and tracks with too few points are discarded. Only real detections feed the bounce fit; filled points are
marked so nothing downstream mistakes a guess for a measurement.
"""

from __future__ import annotations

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
    q1 = cfg.process_noise * np.array([[1 / 20, 1 / 8, 1 / 6], [1 / 8, 1 / 3, 1 / 2], [1 / 6, 1 / 2, 1]], float)
    kf.Q = np.block([[q1, np.zeros((3, 3))], [np.zeros((3, 3)), q1]])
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

    def __init__(self, cfg: TrackerConfig = TrackerConfig()):  # noqa: B008
        self.cfg = cfg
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
        if len(a.track) >= self.cfg.min_track_points:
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
                if a.misses > cfg.max_gap_frames:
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
        best = max(self._done, key=len)
        return reject_outliers(best, self.cfg.outlier_px)


def reject_outliers(track: Track, max_px: float) -> Track:
    """Drop a detected point that sits far from the straight line between its two detected neighbours."""
    pts = track.measured
    keep = {id(p) for p in pts}
    for i in range(1, len(pts) - 1):
        a, p, b = pts[i - 1], pts[i], pts[i + 1]
        t = (p.frame - a.frame) / max(b.frame - a.frame, 1)
        ex, ey = a.x + t * (b.x - a.x), a.y + t * (b.y - a.y)
        if np.hypot(p.x - ex, p.y - ey) > max_px:
            keep.discard(id(p))
    return Track([p for p in track.points if (not p.detected) or id(p) in keep])
