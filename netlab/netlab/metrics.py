"""Pitch point, line and length bands, and a pace range, from one tracked delivery.

What one camera measures well: where the ball pitched (it is on the ground, so the homography is exact).
What it estimates: pace at the release point (drag-compensated), from the time between release and bounce and an ASSUMED release point. That is why pace is
a range with a confidence flag and not a single number.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field

from .calibrate import Calibration
from .config import (
    KMH_TO_MPH,
    LENGTH_BANDS,
    PITCH_LENGTH_M,
    PITCH_WIDTH_M,
    STUMP_HALF_WIDTH_M,
    STUMP_LINE_HALF_GAP_M,
    PaceAssumptions,
)

G = 9.81  # m/s^2

LENGTH_LABELS = ("yorker", "full", "good", "short", "bouncer")
LINE_LABELS = ("outside_off", "off_stump", "middle", "leg", "down_leg")
# Coach-facing words for the same bands. The stored id stays the name above.
LINE_NAME = {
    "outside_off": "wide off",
    "off_stump": "off",
    "middle": "middle",
    "leg": "leg",
    "down_leg": "down leg",
}


def length_band(y_m: float, kind: str = "pace", bands: dict | None = None) -> str:
    """Length from the striker's stumps. Thresholds are in config.LENGTH_BANDS."""
    b = (bands if bands is not None else LENGTH_BANDS)[kind]
    if y_m <= b.yorker_max:
        return "yorker"
    if y_m <= b.full_max:
        return "full"
    if y_m <= b.good_max:
        return "good"
    if y_m <= b.short_max:
        return "short"
    return "bouncer"


def line_band(x_m: float, left_handed: bool = False) -> str:
    """Line against the stumps. x is positive to the off side of a right-hander; flipped for a left-hander."""
    x = -x_m if left_handed else x_m
    if x > STUMP_HALF_WIDTH_M:
        return "outside_off"
    if x > STUMP_LINE_HALF_GAP_M:
        return "off_stump"
    if x >= -STUMP_LINE_HALF_GAP_M:
        return "middle"
    if x >= -STUMP_HALF_WIDTH_M:
        return "leg"
    return "down_leg"


def line_name(band: str | None) -> str | None:
    """Coach words for a line band: wide off, off, middle, leg, down leg."""
    if band is None:
        return None
    return LINE_NAME.get(band, band.replace("_", " "))


def pitch_map_norm(x_m: float, y_m: float) -> tuple[float, float]:
    """Pitch-map coordinates. x_norm is 0.5 on middle stump (0 and 1 are the edges of the 10 ft pitch).

    y_norm is 0 at the striker's stumps and 1 at the bowler's stumps. A ball off the pitch is allowed
    to fall outside 0 to 1; the value is not clipped.
    """
    return (x_m + PITCH_WIDTH_M / 2) / PITCH_WIDTH_M, y_m / PITCH_LENGTH_M


def kmh_to_mph(kmh: float) -> int:
    return int(round(float(kmh) * KMH_TO_MPH))


@dataclass
class PaceEstimate:
    low_kmh: int
    high_kmh: int
    mid_kmh: float
    confidence: str  # "low" | "medium" | "high"
    notes: list[str] = field(default_factory=list)


def _speed_kmh(path_m: float, seconds: float) -> float:
    return path_m / seconds * 3.6


def _release_speed_kmh(horizontal_m: float, release_height_m: float, seconds: float, drag_k: float) -> float:
    """3D speed at the moment of release, from the flat distance to the bounce and the flight time.

    Horizontal: quadratic drag, v' = -k v^2, so distance = ln(1 + k v0 t) / k and v0 = (exp(k d) - 1) / (k t).
    Vertical: gravity only, so vz0 = (-h + g t^2 / 2) / t (h is the release height, the ball ends at the ground).
    """
    if seconds <= 0:
        return 0.0
    v_h = horizontal_m / seconds if drag_k <= 0 else math.expm1(drag_k * horizontal_m) / (drag_k * seconds)
    v_z = (-release_height_m + 0.5 * G * seconds**2) / seconds
    return math.hypot(v_h, v_z) * 3.6


def estimate_pace(
    release_frame: float,
    bounce_frame: float,
    fps: float,
    bounce_xy_m: tuple[float, float],
    n_pre_bounce_points: int,
    first_detection_y_m: float | None = None,
    a: PaceAssumptions = PaceAssumptions(),  # noqa: B008
) -> PaceEstimate:
    """Speed at the release point (what a broadcast speed gun shows), as a range.

    The flat distance from the assumed release point (on the centre line, at the assumed release y) to the bounce,
    over the frames between the first confident detection and the bounce, gives the average. The ball slows in the
    air, so that average is below the speed it left the hand at. The drag-compensated release speed is solved
    exactly, then combined with the vertical part at release. The range comes from the release point
    (+/- release_y_uncertainty_m), the frame timing and the drag constant.
    """
    notes: list[str] = []
    seconds = (bounce_frame - release_frame) / fps
    if seconds <= 0:
        return PaceEstimate(0, 0, 0.0, "low", ["bounce is not after release"])
    bx, by = bounce_xy_m

    def flat(release_y: float) -> float:
        return math.hypot(bx, release_y - by)

    t_unc = (a.release_frame_uncertainty + a.bounce_frame_uncertainty) / fps
    k = a.drag_k_per_m
    k_lo, k_hi = max(k - a.drag_k_uncertainty, 0.0), k + a.drag_k_uncertainty
    h = a.release_height_m
    lo = _release_speed_kmh(flat(a.release_y_m - a.release_y_uncertainty_m), h, seconds + t_unc, k_lo)
    hi = _release_speed_kmh(flat(a.release_y_m + a.release_y_uncertainty_m), h, max(seconds - t_unc, 1e-6), k_hi)
    mid = _release_speed_kmh(flat(a.release_y_m), h, seconds, k)

    if fps < a.min_fps_ok:
        notes.append(f"frame rate {fps:g} is under {a.min_fps_ok:g}")
    if n_pre_bounce_points < a.min_pre_bounce_points:
        notes.append("the track before the bounce is short")
    if not (a.plausible_kmh[0] <= mid <= a.plausible_kmh[1]):
        notes.append("the estimate is outside a plausible range")
    if first_detection_y_m is not None and first_detection_y_m < a.release_y_m - a.late_start_tolerance_m:
        notes.append("the ball was first seen well down the pitch, so pace is probably overestimated")
    confidence = "low" if notes else "medium"
    if (a.allow_high_confidence and confidence == "medium" and fps >= a.high_confidence_fps and n_pre_bounce_points >= a.high_confidence_points
            and (hi - lo) / max(mid, 1e-6) <= 0.14):
        confidence = "high"
    return PaceEstimate(int(math.floor(lo)), int(math.ceil(hi)), mid, confidence, notes)


def ground_y_of_pixel(cal: Calibration, px: tuple[float, float]) -> float | None:
    """Where the camera ray through a pixel meets the ground. A ball in the air is above that point, so this is
    only a rough check; it returns None if the ray never meets the ground in front of the camera."""
    try:
        (_, y), = cal.to_pitch([px])
    except (ValueError, FloatingPointError):
        return None
    return float(y) if math.isfinite(y) and -10 < y < 40 else None
