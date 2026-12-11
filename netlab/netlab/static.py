"""Static-ball filter. A ball resting on the floor shows up in every frame at the same place, and the tracker
would happily join it to the live delivery. Detections that barely move over a window of frames are dropped
before tracking, so a track can never start from, or run through, a resting ball."""

from __future__ import annotations

import math

from .config import StaticFilterConfig
from .detect import Detection


def static_threshold_px(frame_width: int, cfg: StaticFilterConfig = StaticFilterConfig()) -> float:  # noqa: B008
    return cfg.max_motion_px * frame_width / cfg.reference_width_px


def drop_static(per_frame: list[list[Detection]], frame_width: int, cfg: StaticFilterConfig = StaticFilterConfig()) -> tuple[list[list[Detection]], int]:  # noqa: B008
    """Remove detections that stay within the pixel threshold for a whole window of frames.

    A detection at frame f is static when, in the window of frames around it, every frame has a detection within
    the threshold of it. Returns the cleaned detections and how many were dropped.
    """
    thr = static_threshold_px(frame_width, cfg)
    w = cfg.window_frames
    n = len(per_frame)
    out: list[list[Detection]] = []
    dropped = 0
    for f, dets in enumerate(per_frame):
        keep = []
        for d in dets:
            if _is_static(per_frame, f, d, thr, w, n):
                dropped += 1
            else:
                keep.append(d)
        out.append(keep)
    return out, dropped


def _nearest(dets: list[Detection], d: Detection, thr: float) -> Detection | None:
    best = min(dets, key=lambda o: math.hypot(o.x - d.x, o.y - d.y), default=None)
    return best if best is not None and math.hypot(best.x - d.x, best.y - d.y) <= thr else None


def _is_static(per_frame: list[list[Detection]], f: int, d: Detection, thr: float, w: int, n: int) -> bool:
    """Is there a run of w frames around f where a detection stays put? 'Stays put' means the whole spread of its
    positions over the run is under the threshold (not just each one being near d)."""
    for start in range(max(0, f - w + 1), min(f, n - w) + 1):
        found = [_nearest(per_frame[g], d, thr) for g in range(start, start + w)]
        if any(o is None for o in found):
            continue
        xs, ys = [o.x for o in found], [o.y for o in found]  # type: ignore[union-attr]
        if math.hypot(max(xs) - min(xs), max(ys) - min(ys)) <= thr:
            return True
    return False
