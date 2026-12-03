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


def find_bounce(track: Track, cfg: BounceConfig = BounceConfig()) -> Bounce | None:  # noqa: B008
    pts = track.measured
    n = len(pts)
    m = cfg.min_side_points
    if n < 2 * m:
        return None
    t = np.array([p.frame for p in pts], float)
    x = np.array([p.x for p in pts], float)
    y = np.array([p.y for p in pts], float)
    t0 = t[0]
    t = t - t0
    deg = 3 if n >= 16 else 2  # cubic absorbs perspective curvature; needs enough points

    _, sse_single = _fit(t, y, float(t[-1]) + 1.0, deg)  # knot past the end = a single smooth curve
    # knot must leave at least m points on each side
    lo, hi = t[m - 1], t[n - m]
    if hi <= lo:
        return None
    best_tk, best_sse = None, np.inf
    for tk in np.arange(lo, hi + 1e-9, 0.25):
        _, e = _fit(t, y, float(tk), deg)
        if e < best_sse:
            best_tk, best_sse = float(tk), e
    assert best_tk is not None
    cy, _ = _fit(t, y, best_tk, deg)
    cx, _ = _fit(t, x, best_tk, 1)

    vy_before = _slope(cy, best_tk, best_tk, deg, "before")
    vy_after = (_eval(cy, best_tk + 1e-3, best_tk, deg) - _eval(cy, best_tk, best_tk, deg)) / 1e-3
    kink = abs(vy_after - vy_before)
    improvement = sse_single / max(best_sse, 1e-9)
    if kink < cfg.min_kink_px_per_frame or improvement < cfg.min_sse_improvement:
        return None  # no bounce found, for example a full toss
    bx = _eval(cx, best_tk, best_tk, 1)
    by = _eval(cy, best_tk, best_tk, deg)
    return Bounce(float(best_tk + t0), bx, by, float(kink), vy_before >= 0 > vy_after, float(improvement))
