"""Find the bounce in a tracked ball path.

The ball path in the image is two smooth curves that meet at the bounce. Try every split point, fit a quadratic to the
vertical image position either side, keep the split with the smallest error, then put the bounce where the two curves
meet (sub-frame). The bounce point is on the ground, so the pitch homography turns it into true metres.
"""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np

from .config import BounceConfig
from .track import Track


@dataclass(frozen=True)
class Bounce:
    frame: float  # sub-frame bounce time
    x: float  # pixel position at the bounce
    y: float
    kink_px_per_frame: float  # how sharply the vertical image velocity changes
    vy_sign_change: bool  # image-vertical velocity went from downwards (or flat) to upwards
    improvement: float  # single-curve error divided by two-curve error
    confidence: str = "medium"  # "low" | "medium" | "high"
    method: str = "kink_fit"  # or "peak_backup"


def _design(t: np.ndarray, tk: float, deg: int) -> np.ndarray:
    """Continuous piecewise polynomial: one polynomial plus a term that switches on at the knot.
    The curve cannot jump at the knot, only change direction, which is what a bounce does."""
    cols = [t**d for d in range(deg + 1)]
    after = np.clip(t - tk, 0, None)
    cols += [after**d for d in range(1, deg + 1)]
    return np.stack(cols, axis=1)


def _fit(t: np.ndarray, v: np.ndarray, tk: float, deg: int) -> tuple[np.ndarray, float]:
    a = _design(t, tk, deg)
    coef, *_ = np.linalg.lstsq(a, v, rcond=None)
    r = v - a @ coef
    return coef, float(r @ r)


def _eval(coef: np.ndarray, t: float, tk: float, deg: int) -> float:
    return float(_design(np.array([t]), tk, deg)[0] @ coef)


def _slope(coef: np.ndarray, t: float, tk: float, deg: int, side: str) -> float:
    h = 1e-3
    tt = t - h if side == "before" else t + h
    # one-sided slope from the matching side of the knot
    return (_eval(coef, tt, tk, deg) - _eval(coef, t, tk, deg)) / (tt - t)


def _confidence(n: int, sign_change: bool, improvement: float, backup: bool) -> str:
    if backup or n < 8 or not sign_change:
        return "low"
    return "high" if n >= 14 and improvement >= 10 else "medium"


def _peak_backup(t: np.ndarray, x: np.ndarray, y: np.ndarray, t0: float, cfg: BounceConfig) -> Bounce | None:
    """Backup for short flights: the ball is lowest in the image at the bounce, so image y peaks there and then
    comes back up. Needs a clear rise and fall with at least two points either side."""
    n = len(t)
    i = int(np.argmax(y))
    if i < 2 or i > n - 3:
        return None
    if y[i] - y[-1] < cfg.backup_min_rise_px or y[i] - y[0] < cfg.backup_min_rise_px:
        return None
    lo, hi = max(0, i - 2), min(n, i + 3)
    c = np.polyfit(t[lo:hi], y[lo:hi], 2)
    tb = float(-c[1] / (2 * c[0])) if c[0] < 0 else float(t[i])
    tb = float(np.clip(tb, t[i - 1], t[i + 1]))
    cx = np.polyfit(t, x, min(2, n - 1))
    return Bounce(tb + t0, float(np.polyval(cx, tb)), float(np.polyval(c, tb)), 0.0, True, 1.0, "low", "peak_backup")


def find_bounce(track: Track, cfg: BounceConfig = BounceConfig()) -> Bounce | None:  # noqa: B008
    pts = track.measured
    n = len(pts)
    m = min(cfg.min_side_points, n // 2)
    if n < cfg.min_total_points or m < 2:
        return None
    t = np.array([p.frame for p in pts], float)
    x = np.array([p.x for p in pts], float)
    y = np.array([p.y for p in pts], float)
    t0 = t[0]
    t = t - t0
    deg = 3 if n >= cfg.cubic_min_points else 2  # the cubic absorbs perspective curvature but needs enough points

    lo, hi = t[m - 1], t[n - m]
    if hi < lo:
        return None
    _, sse_single = _fit(t, y, float(t[-1]) + 1.0, deg)  # knot past the end = one smooth curve
    best_tk, best_sse = None, np.inf
    for tk in np.arange(lo, hi + 1e-9, 0.25):
        _, e = _fit(t, y, float(tk), deg)
        if e < best_sse:
            best_tk, best_sse = float(tk), e
    assert best_tk is not None
    cy, _ = _fit(t, y, best_tk, deg)
    cx, _ = _fit(t, x, best_tk, deg)  # x curves too: perspective makes pixel x non-linear in time

    vy_before = _slope(cy, best_tk, best_tk, deg, "before")
    vy_after = (_eval(cy, best_tk + 1e-3, best_tk, deg) - _eval(cy, best_tk, best_tk, deg)) / 1e-3
    kink = abs(vy_after - vy_before)
    improvement = sse_single / max(best_sse, 1e-9)
    sign_change = vy_before >= 0 > vy_after
    if kink < cfg.min_kink_px_per_frame or improvement < cfg.min_sse_improvement or not sign_change:
        return _peak_backup(t, x, y, t0, cfg)  # no clear kink: a full toss, or too few points for the fit
    return Bounce(float(best_tk + t0), _eval(cx, best_tk, best_tk, deg), _eval(cy, best_tk, best_tk, deg), float(kink), True,
                  float(improvement), _confidence(n, sign_change, improvement, False))
