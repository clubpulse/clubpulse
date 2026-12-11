"""Every number a coach or engineer may want to tune lives in this one file.

Pitch coordinates (metres):
  origin  middle stump at the striker's end
  y       along the pitch, 0 at the striker's stumps, 20.12 at the bowler's stumps
  x       across the pitch, positive to the OFF side of a right-handed batter, which is the RIGHT-hand side when you
          stand behind the striker's stumps and look down the pitch towards the bowler
"""

from __future__ import annotations

from dataclasses import dataclass

PITCH_LENGTH_M = 20.12
POPPING_CREASE_M = 1.22
RETURN_CREASE_HALF_WIDTH_M = 1.32
STUMP_WIDTH_M = 0.2286
STUMP_HALF_WIDTH_M = STUMP_WIDTH_M / 2
BALL_DIAMETER_M = 0.072

# "left" and "right" are as seen standing behind the striker's stumps, looking down the pitch.
CREASE_CORNERS_M: dict[str, tuple[float, float]] = {
    "striker_left": (-RETURN_CREASE_HALF_WIDTH_M, POPPING_CREASE_M),
    "striker_right": (RETURN_CREASE_HALF_WIDTH_M, POPPING_CREASE_M),
    "bowler_right": (RETURN_CREASE_HALF_WIDTH_M, PITCH_LENGTH_M - POPPING_CREASE_M),
    "bowler_left": (-RETURN_CREASE_HALF_WIDTH_M, PITCH_LENGTH_M - POPPING_CREASE_M),
}
# Optional extras. With more than four points the calibration gets a real error check.
EXTRA_POINTS_M: dict[str, tuple[float, float]] = {
    "striker_stumps": (0.0, 0.0),
    "bowler_stumps": (0.0, PITCH_LENGTH_M),
}
DEFAULT_POINT_ORDER = ["striker_left", "striker_right", "bowler_right", "bowler_left"]


@dataclass(frozen=True)
class LengthBands:
    """Upper edges, in metres from the striker's stumps, of where the ball pitches. Above short_max is a bouncer."""

    yorker_max: float
    full_max: float
    good_max: float
    short_max: float


# Defaults a coach can tune. Pace and spin are separate because a good length is nearer the batter for spin.
LENGTH_BANDS: dict[str, LengthBands] = {
    "pace": LengthBands(yorker_max=2.0, full_max=5.0, good_max=8.0, short_max=10.0),
    "spin": LengthBands(yorker_max=1.5, full_max=3.5, good_max=6.0, short_max=8.0),
}

# Line bands come from the stump positions (right-hander; flipped for a left-hander).
STUMP_LINE_HALF_GAP_M = STUMP_WIDTH_M / 6  # the middle stump line is +/- this either side of the centre


@dataclass(frozen=True)
class PaceAssumptions:
    """What the pace range assumes. A single camera cannot see these, so they are stated here, not hidden."""

    release_y_m: float = 18.6  # where the ball leaves the hand, along the pitch
    release_y_uncertainty_m: float = 0.6
    release_height_m: float = 2.1  # only used for the (small) vertical part of the path
    release_frame_uncertainty: float = 1.0  # frames: first confident detection may be a frame late
    bounce_frame_uncertainty: float = 0.5
    min_fps_ok: float = 120.0
    high_confidence_fps: float = 240.0
    min_pre_bounce_points: int = 6
    high_confidence_points: int = 12
    plausible_kmh: tuple[float, float] = (40.0, 175.0)
    late_start_tolerance_m: float = 3.0
    # Pace leans on an assumed release point, so "high" stays off until it is checked against real clips with a radar or timing gates.
    allow_high_confidence: bool = False


@dataclass(frozen=True)
class TrackerConfig:
    gate_chi2: float = 9.21  # 99% for 2 degrees of freedom
    measurement_sigma_px: float = 1.0
    process_noise: float = 0.05  # sideways
    process_noise_y: float = 60.0  # up and down is much looser: the bounce flips the vertical velocity in one frame
    seed_confidence: float = 0.25
    max_gap_s: float = 0.15  # coast through missing frames for this long (9 frames at 60 fps, 36 at 240 fps)
    min_fragment_points: int = 3  # short pieces are kept so they can be stitched across a gap
    min_track_points: int = 8  # the stitched track must have at least this many real detections
    outlier_px: float = 8.0
    # Stitching two pieces of one delivery (hidden behind the bowler, lost at the bounce)
    max_stitch_s: float = 0.35
    stitch_pos_tol_px: float = 8.0


@dataclass(frozen=True)
class StaticFilterConfig:
    """Drop detections that sit still: a ball resting on the floor is not the delivery."""

    window_frames: int = 10
    max_motion_px: float = 3.0  # over the window, measured on a 1920 px wide frame; scaled to the real frame width
    reference_width_px: float = 1920.0


@dataclass(frozen=True)
class BounceConfig:
    min_side_points: int = 3
    min_total_points: int = 6
    min_kink_px_per_frame: float = 0.8
    min_sse_improvement: float = 2.0  # two-segment fit must beat one curve by this factor
    cubic_min_points: int = 16  # below this, use a quadratic
    backup_min_rise_px: float = 3.0  # backup signal: image y peaks then comes back up by at least this much


@dataclass(frozen=True)
class CalibrationConfig:
    max_rms_px: float = 4.0  # click error in pixels; only checkable with 5 or more points
    warn_rms_px: float = 2.0
    min_triple_area_fraction: float = 1e-4
    min_fps_warn: float = 120.0
