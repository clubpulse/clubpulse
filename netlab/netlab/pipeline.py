"""One clip in, one analysed delivery out. Shared by the command line and the local API."""

from __future__ import annotations

import csv
import json
from dataclasses import dataclass, field
from pathlib import Path

import cv2

from . import calibrate as cal_mod
from .bounce import Bounce, find_bounce
from .calibrate import Calibration
from .config import BounceConfig, CalibrationConfig, PaceAssumptions, TrackerConfig
from .detect import BlobDetector, Detector, YoloDetector
from .metrics import estimate_pace, ground_y_of_pixel, length_band, line_band
from .story import BallStory, build_story
from .track import Track, Tracker


@dataclass
class Analysis:
    story: BallStory
    track: Track | None
    bounce: Bounce | None
    pitch_point: tuple[float, float] | None
    pace_mid_kmh: float | None
    warnings: list[str] = field(default_factory=list)
    pace_notes: list[str] = field(default_factory=list)

    def to_dict(self) -> dict:
        return {
            "story": self.story.model_dump(),
            "warnings": self.warnings,
            "pace_notes": self.pace_notes,
            "pace_mid_kmh": None if self.pace_mid_kmh is None else round(self.pace_mid_kmh, 1),
            "bounce": None if self.bounce is None else {
                "frame": round(self.bounce.frame, 2), "pixel": [round(self.bounce.x, 1), round(self.bounce.y, 1)],
                "kink_px_per_frame": round(self.bounce.kink_px_per_frame, 2), "vy_sign_change": self.bounce.vy_sign_change,
                "improvement": round(self.bounce.improvement, 1),
            },
            "track_points": 0 if self.track is None else len(self.track),
        }


def make_detector(kind: str, weights: str | None = None, class_ids: tuple[int, ...] | None = None) -> Detector:
    if kind == "blob":
        return BlobDetector()
    if kind == "yolo":
        kwargs = {} if class_ids is None else {"class_ids": class_ids}
        return YoloDetector(weights or "yolov8n.pt", **kwargs)
    raise ValueError(f"Unknown detector '{kind}'. Use 'yolo' or 'blob'.")


def check_setup(cal: Calibration, fps: float, width: int, height: int, cfg: CalibrationConfig = CalibrationConfig()) -> list[str]:  # noqa: B008
    """Warnings about the camera and calibration, before any analysis. Camera position matters a lot with one camera."""
    out = []
    if fps < cfg.min_fps_warn:
        out.append(f"Frame rate {fps:g} fps is low. Film at 240 fps (or at least 120): at {fps:g} the ball moves too far between frames.")
    hidden = cal.not_visible(width, height)
    if hidden:
        out.append(f"{len(hidden)} calibration point(s) are outside the frame. Move the phone back so the whole pitch is in view.")
    out.extend(cal.warnings)
    return out


def analyse_clip(
    clip: str | Path,
    cal: Calibration,
    fps: float,
    detector: Detector,
    *,
    left_handed: bool = False,
    bowler_kind: str = "pace",
    session_id: str | None = None,
    index: int = 0,
    tracker_cfg: TrackerConfig = TrackerConfig(),  # noqa: B008
    bounce_cfg: BounceConfig = BounceConfig(),  # noqa: B008
    pace_cfg: PaceAssumptions = PaceAssumptions(),  # noqa: B008
) -> Analysis:
    cap = cv2.VideoCapture(str(clip))
    if not cap.isOpened():
        raise RuntimeError(f"Could not open {clip}.")
    width, height = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)), int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    cap.release()
    cal = cal.scaled_to(width, height)
    warnings = check_setup(cal, fps, width, height)

    if hasattr(detector, "prepare"):
        detector.prepare(clip)
    tracker = Tracker(tracker_cfg)
    cap = cv2.VideoCapture(str(clip))
    i = 0
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        tracker.update(i, detector.detect(frame, tracker.predicted_position()))
        i += 1
    cap.release()

    track = tracker.finish()
    return interpret(track, cal, fps, warnings, left_handed=left_handed, bowler_kind=bowler_kind, session_id=session_id,
                     index=index, bounce_cfg=bounce_cfg, pace_cfg=pace_cfg)


def interpret(track: Track | None, cal: Calibration, fps: float, warnings: list[str] | None = None, *, left_handed: bool = False,
              bowler_kind: str = "pace", session_id: str | None = None, index: int = 0,
              bounce_cfg: BounceConfig = BounceConfig(), pace_cfg: PaceAssumptions = PaceAssumptions()) -> Analysis:  # noqa: B008
    """From a tracked ball to the story. Separate from video reading so it can be tested on a track alone."""
    warnings = list(warnings or [])
    if track is None:
        warnings.append("No ball track was found. Check the lighting, the framing and that the ball is in the clip.")
        return Analysis(build_story(None, None, None, None, session_id, index), None, None, None, None, warnings)

    bounce = find_bounce(track, bounce_cfg)
    if bounce is None:
        warnings.append("No bounce was found (a full toss, or too few points). Only a bounce can be placed on the pitch.")
        return Analysis(build_story(None, None, None, None, session_id, index), track, None, None, None, warnings)

    (px, py), = cal.to_pitch([(bounce.x, bounce.y)])
    pitch_point = (float(px), float(py))
    if not (-3.0 <= px <= 3.0 and -1.0 <= py <= 21.0):
        warnings.append("The bounce falls outside the pitch area. Check the calibration points were marked in order.")
    first = track.measured[0]
    pre = [p for p in track.measured if p.frame <= bounce.frame]
    pace = estimate_pace(first.frame, bounce.frame, fps, pitch_point, len(pre), ground_y_of_pixel(cal, (first.x, first.y)), pace_cfg)
    pace_tuple = (pace.low_kmh, pace.high_kmh, pace.confidence) if pace.mid_kmh > 0 else None
    story = build_story(pitch_point, length_band(pitch_point[1], bowler_kind), line_band(pitch_point[0], left_handed), pace_tuple,
                        session_id, index)
    return Analysis(story, track, bounce, pitch_point, pace.mid_kmh, warnings, pace.notes)


def write_outputs(result: Analysis, out_dir: str | Path, first_frame_path: str | Path | None = None) -> list[Path]:
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    files = []
    (out / "story.json").write_text(result.story.model_dump_json(indent=2))
    files.append(out / "story.json")
    (out / "analysis.json").write_text(json.dumps(result.to_dict(), indent=2))
    files.append(out / "analysis.json")
    if result.track is not None:
        with open(out / "track.csv", "w", newline="") as f:
            w = csv.writer(f)
            w.writerow(["frame", "x_px", "y_px", "detected", "conf"])
            for p in result.track.points:
                w.writerow([p.frame, f"{p.x:.2f}", f"{p.y:.2f}", int(p.detected), f"{p.conf:.2f}"])
        files.append(out / "track.csv")
        if first_frame_path is not None and Path(first_frame_path).exists():
            img = cv2.imread(str(first_frame_path))
            if img is not None:
                for a, b in zip(result.track.points, result.track.points[1:], strict=False):
                    cv2.line(img, (int(a.x), int(a.y)), (int(b.x), int(b.y)), (0, 255, 255), 1)
                if result.bounce is not None:
                    cv2.circle(img, (int(result.bounce.x), int(result.bounce.y)), 8, (0, 0, 255), 2)
                cv2.imwrite(str(out / "overlay.png"), img)
                files.append(out / "overlay.png")
    return files


def first_frame(clip: str | Path, dest: str | Path) -> Path | None:
    cap = cv2.VideoCapture(str(clip))
    ok, frame = cap.read()
    cap.release()
    if not ok:
        return None
    cv2.imwrite(str(dest), frame)
    return Path(dest)


__all__ = ["Analysis", "analyse_clip", "interpret", "make_detector", "write_outputs", "first_frame", "check_setup", "cal_mod"]
