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
from .config import (
    BounceConfig,
    CalibrationConfig,
    PaceAssumptions,
    ShotConfig,
    SimulationConfig,
    StaticFilterConfig,
    TrackerConfig,
)
from .detect import BlobDetector, BrightBlobDetector, Detector, RtmDetDetector, YoloDetector
from .metrics import estimate_pace, ground_y_of_pixel, length_band, line_band, line_name
from .shot import Contact, ExitEstimate, estimate_exit, find_contact, project_runs
from .static import drop_static
from .story import BallStory, PaceCalibration, PixelSample, build_story, speed_range, to_net_lab_ball, with_shot
from .synth import Camera, camera_from_mapping
from .track import Track, Tracker
from .tuning import Tuning
from .video import HDR_NOTE, VideoInfo, probe_video

LOW_FPS = 120.0


@dataclass
class Analysis:
    story: BallStory
    track: Track | None
    bounce: Bounce | None
    pitch_point: tuple[float, float] | None
    pace_mid_kmh: float | None
    warnings: list[str] = field(default_factory=list)
    pace_notes: list[str] = field(default_factory=list)
    video: VideoInfo | None = None
    static_dropped: int = 0
    contact: Contact | None = None
    exit: ExitEstimate | None = None

    def to_dict(self) -> dict:
        return {
            "story": self.story.model_dump(),
            "warnings": self.warnings,
            "pace_notes": self.pace_notes,
            "pace_mid_kmh": None if self.pace_mid_kmh is None else round(self.pace_mid_kmh, 1),
            "bounce": None if self.bounce is None else {
                "frame": round(self.bounce.frame, 2), "pixel": [round(self.bounce.x, 1), round(self.bounce.y, 1)],
                "kink_px_per_frame": round(self.bounce.kink_px_per_frame, 2), "vy_sign_change": self.bounce.vy_sign_change,
                "improvement": round(self.bounce.improvement, 1), "confidence": self.bounce.confidence, "method": self.bounce.method,
            },
            "track_points": 0 if self.track is None else len(self.track),
            "static_detections_dropped": self.static_dropped,
            "video": None if self.video is None else {
                "capture_fps": self.video.capture_fps, "container_fps": self.video.container_fps, "fps_source": self.video.fps_source,
                "hdr": self.video.hdr, "hdr_kind": self.video.hdr_kind,
            },
        }


def make_detector(kind: str, weights: str | None = None, class_ids: tuple[int, ...] | None = None) -> Detector:
    if kind == "blob":
        return BlobDetector()
    if kind == "bright":
        return BrightBlobDetector()
    if kind == "yolo":
        kwargs = {} if class_ids is None else {"class_ids": class_ids}
        return YoloDetector(weights or "yolov8n.pt", **kwargs)
    if kind == "rtmdet":
        import os  # noqa: PLC0415

        onnx = weights or os.environ.get("NETLAB_BALL_ONNX")
        if not onnx:
            raise ValueError("The rtmdet detector needs a ball model: pass weights or set NETLAB_BALL_ONNX.")
        return RtmDetDetector(onnx)
    raise ValueError(f"Unknown detector '{kind}'. Use 'yolo', 'rtmdet' or 'blob'.")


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


def detect_clip(clip: str | Path, detector: Detector) -> tuple[list[list]]:
    """Run the detector over every frame. Returns the detections per frame."""
    if hasattr(detector, "prepare"):
        detector.prepare(clip)
    cap = cv2.VideoCapture(str(clip))
    per_frame = []
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        per_frame.append(detector.detect(frame, None))
    cap.release()
    return per_frame  # type: ignore[return-value]


def track_detections(per_frame: list[list], fps: float, width: int, static_cfg: StaticFilterConfig = StaticFilterConfig(),  # noqa: B008
                     tracker_cfg: TrackerConfig = TrackerConfig()) -> tuple[Track | None, int]:  # noqa: B008
    """Static filter, then track. Split from video reading so it can be tested on detections alone."""
    cleaned, dropped = drop_static(per_frame, width, static_cfg)
    tracker = Tracker(tracker_cfg, fps)
    for i, dets in enumerate(cleaned):
        tracker.update(i, dets)
    return tracker.finish(), dropped


def analyse_clip(
    clip: str | Path,
    cal: Calibration,
    fps: float | None,
    detector: Detector,
    *,
    left_handed: bool = False,
    bowler_kind: str = "pace",
    session_id: str | None = None,
    index: int = 0,
    tracker_cfg: TrackerConfig = TrackerConfig(),  # noqa: B008
    bounce_cfg: BounceConfig = BounceConfig(),  # noqa: B008
    pace_cfg: PaceAssumptions = PaceAssumptions(),  # noqa: B008
    static_cfg: StaticFilterConfig = StaticFilterConfig(),  # noqa: B008
    video_info: VideoInfo | None = None,
    handedness: str | None = None,
    camera_end: str | None = None,
    camera: Camera | None = None,
    tuning: Tuning | None = None,
    detector_name: str | None = None,
    shot_cfg: ShotConfig = ShotConfig(),  # noqa: B008
    sim_cfg: SimulationConfig = SimulationConfig(),  # noqa: B008
) -> Analysis:
    """`fps` None means read it from the file (see video.py); a number is an override."""
    info = video_info or probe_video(clip, fps_override=fps)
    if fps:
        info.capture_fps, info.fps_source = float(fps), "override"
    use_fps = info.capture_fps
    if not use_fps:
        raise RuntimeError("Could not work out the frame rate. Pass --fps.")
    cap = cv2.VideoCapture(str(clip))
    if not cap.isOpened():
        raise RuntimeError(f"Could not open {clip}.")
    width, height = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)), int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    cap.release()
    cal = cal.scaled_to(width, height)
    warnings = check_setup(cal, use_fps, width, height)
    if info.hdr:
        warnings.append(HDR_NOTE)
    if tuning is not None:
        pace_cfg, bounce_cfg = tuning.pace, tuning.bounce
        shot_cfg, sim_cfg = tuning.shot, tuning.simulation
    track, dropped = track_detections(detect_clip(clip, detector), use_fps, width, static_cfg, tracker_cfg)
    res = interpret(track, cal, use_fps, warnings, left_handed=left_handed, bowler_kind=bowler_kind, session_id=session_id,
                    index=index, bounce_cfg=bounce_cfg, pace_cfg=pace_cfg, video=info, fps_source=info.fps_source,
                    handedness=handedness, camera_end=camera_end, camera=camera, tuning=tuning, detector_name=detector_name,
                    shot_cfg=shot_cfg, sim_cfg=sim_cfg)
    res.static_dropped = dropped
    if dropped:
        res.story.notes.append(f"{dropped} detections that never moved (a resting ball) were ignored.")
    return res


def _missing_frames(track: Track) -> tuple[int, int]:
    pts = track.measured
    span = pts[-1].frame - pts[0].frame + 1
    return span - len(pts), span


def _view(left_handed: bool, handedness: str | None, camera_end: str | None, cal: Calibration, camera: Camera | None) -> tuple[bool, str, str, Camera | None]:
    if handedness is None:
        handedness = "LHB" if left_handed else "RHB"
    else:
        left_handed = handedness == "LHB"
    if camera is None and cal.camera:
        camera = camera_from_mapping(cal.camera)
    end = camera_end or cal.camera_end or "behind_bowler"
    return left_handed, handedness, end, camera


def _samples(track: Track, after: float | None = None) -> list[PixelSample]:
    out = []
    for p in track.points:
        if after is not None and p.frame + 1e-6 < after:
            continue
        out.append(PixelSample(frame=int(p.frame), x_px=round(p.x, 2), y_px=round(p.y, 2), detected=bool(p.detected)))
    return out


def _pre_contact(track: Track, contact: Contact | None) -> Track:
    """Bowling fit stops at the strike, so the shot's change of direction is not mistaken for the bounce."""
    if contact is None:
        return track
    kept = [p for p in track.points if p.frame < contact.frame - 0.5]
    return Track(kept) if sum(p.detected for p in kept) >= 6 else track


def interpret(track: Track | None, cal: Calibration, fps: float, warnings: list[str] | None = None, *, left_handed: bool = False,
              bowler_kind: str = "pace", session_id: str | None = None, index: int = 0,
              bounce_cfg: BounceConfig = BounceConfig(), pace_cfg: PaceAssumptions = PaceAssumptions(),  # noqa: B008
              video: VideoInfo | None = None, fps_source: str = "override",
              handedness: str | None = None, camera_end: str | None = None, camera: Camera | None = None,
              tuning: Tuning | None = None, detector_name: str | None = None,
              shot_cfg: ShotConfig = ShotConfig(), sim_cfg: SimulationConfig = SimulationConfig()) -> Analysis:  # noqa: B008
    """From a tracked ball to the story. Separate from video reading so it can be tested on a track alone."""
    warnings = list(warnings or [])
    notes: list[str] = []
    if tuning is not None:
        pace_cfg, bounce_cfg = tuning.pace, tuning.bounce
        shot_cfg, sim_cfg = tuning.shot, tuning.simulation
    length_bands = None if tuning is None else tuning.length_bands
    left_handed, handedness, camera_end, camera = _view(left_handed, handedness, camera_end, cal, camera)
    if video is not None and video.hdr:
        notes.append(HDR_NOTE)
    if fps < LOW_FPS:
        notes.append(f"Frame rate {fps:g} fps is under {LOW_FPS:g}, so pace confidence is capped at low.")
    if fps_source == "container":
        notes.append("Frame rate was read from the container, not confirmed. Slow-mo files can report the wrong rate.")
    if track is None:
        warnings.append("No ball track was found. Check the lighting, the framing and that the ball is in the clip.")
        return Analysis(build_story(None, None, None, None, session_id, index, notes=notes), None, None, None, None, warnings, video=video)

    contact = find_contact(track, cal, fps, shot_cfg)
    bounce = find_bounce(_pre_contact(track, contact), bounce_cfg)
    pitch_point = None
    pace_tuple = None
    pace_mid = None
    pace_notes: list[str] = []
    reasons: dict[str, list[str]] = {}
    if bounce is None:
        warnings.append("No bounce was found (a full toss, or too few points). Only a bounce can be placed on the pitch.")
    else:
        (px, py), = cal.to_pitch([(bounce.x, bounce.y)])
        pitch_point = (float(px), float(py))
        if not (-3.0 <= px <= 3.0 and -1.0 <= py <= 21.0):
            warnings.append("The bounce falls outside the pitch area. Check the calibration points were marked in order.")
        first = track.measured[0]
        pre = [p for p in track.measured if p.frame <= bounce.frame]
        pace = estimate_pace(first.frame, bounce.frame, fps, pitch_point, len(pre), ground_y_of_pixel(cal, (first.x, first.y)), pace_cfg)
        pace_notes = list(pace.notes)
        pace_tuple = (pace.low_kmh, pace.high_kmh, pace.confidence) if pace.mid_kmh > 0 else None
        pace_mid = pace.mid_kmh
        missing, span = _missing_frames(track)
        occl = f"{missing} of {span} frames in the track were not seen (hidden or lost)" if missing >= max(3, span // 10) else None
        if pace_tuple and pace.confidence == "low":
            reasons["pace_range"] = list(pace.notes) + ([occl] if occl else [])
            if fps_source == "container":
                reasons["pace_range"].append("frame rate is from the container, not confirmed")
        pp = []
        if bounce.confidence == "low":
            pp.append("the bounce is a weak fit (few points or no clear kink)")
        if cal.rms_m is None:
            pp.append("the calibration has only four points, so its error cannot be checked")
        if occl:
            pp.append(occl)
        if pp:
            reasons["pitch_point"] = pp
    story = build_story(
        pitch_point, None if pitch_point is None else length_band(pitch_point[1], bowler_kind, length_bands),
        None if pitch_point is None else line_band(pitch_point[0], left_handed), pace_tuple,
        session_id, index, bounce_confidence=None if bounce is None else bounce.confidence, confidence_reasons=reasons, notes=notes,
    )
    if story.delivery.pace_kmh is not None and pace_mid is not None:
        # Describe the range that was already computed. Nothing here feeds back into it.
        detail = story.delivery.pace_kmh.model_copy(update={
            "mid": round(pace_mid, 1),
            "calibration": PaceCalibration(points=len(cal.image_points), rms_m=None if cal.rms_m is None else round(cal.rms_m, 4), camera_end=cal.camera_end),
            "validation": "radar_validated" if pace_cfg.allow_high_confidence else "not_validated",
        })
        story = story.model_copy(update={"delivery": story.delivery.model_copy(update={"pace_kmh": detail})})
    story = story.model_copy(update={
        "track": _samples(track),
        "detector": detector_name,
        "shot": story.shot.model_copy(update={"handedness": handedness, "camera_end": camera_end}),
    })
    exit_est = estimate_exit(track, contact, cal, fps, camera, handedness, shot_cfg) if contact is not None else None
    if contact is not None and exit_est is not None:
        launch = exit_est.launch_deg
        run_notes = list(exit_est.notes)
        origin = exit_est.contact_xyz or (contact.ground_xy[0], contact.ground_xy[1], 0.6)
        vel = exit_est.velocity_mps
        if launch is None:
            run_notes.append("launch angle was not seen, so the simulated runs use a flat hit")
            origin = (origin[0], origin[1], max(origin[2], 0.4))
            vel = (vel[0], vel[1], 0.0)
        projected = project_runs(origin, vel, sim_cfg)
        story = with_shot(
            story, contact_frame=contact.frame,
            exit_speed=speed_range(exit_est.low_kmh, exit_est.high_kmh, exit_est.mid_kmh, exit_est.confidence),
            launch_deg=launch, wagon_deg=exit_est.wagon_deg, wagon_direction=exit_est.wagon_direction,
            handedness=handedness, camera_end=camera_end, runs=projected.runs, why=projected.why,
            track=_samples(track), exit_track=_samples(track, after=contact.frame),
            notes=run_notes + ["simulated runs are a projection onto a standard ground, not the score in the net"],
            reasons={"shot_speed": exit_est.notes} if exit_est.confidence == "low" else {},
            detector=detector_name,
        )
    elif contact is not None:
        # The exit pixels are kept. Speed and the wagon wheel need a camera pose; the ground-plane
        # reading of an airborne ball points the wrong way, so it is not reported.
        note = "a strike was seen but there is no usable camera pose, so shot speed and the wagon wheel were not measured. Add one with netlab calibrate --camera-position."
        if camera is not None:
            note = "a strike was seen but the exit track is too short, or the camera fit was too loose, to measure shot speed"
        story = story.model_copy(update={
            "notes": list(story.notes) + [note],
            "exit_track": _samples(track, after=contact.frame),
            "shot": story.shot.model_copy(update={"source": "tracker", "contact_frame": round(contact.frame, 2)}),
        })
    return Analysis(story, track, bounce, pitch_point, pace_mid, warnings, pace_notes, video=video, contact=contact, exit=exit_est)


def summary_text(res: Analysis) -> str:
    """A short plain summary for the person at the net."""
    d = res.story.delivery
    lines = []
    if d.pitch_point_m is None:
        lines.append("No bounce found, so no pitch point, length or line.")
    else:
        lines.append(f"Length: {(d.length_band or '').replace('_', ' ')} ({d.pitch_point_m.y:.1f} m from the striker's stumps)")
        lines.append(f"Line: {line_name(d.line_band)} ({d.pitch_point_m.x:+.2f} m from middle stump)")
        lines.append(f"Bounce confidence: {d.bounce_confidence}")
    if d.pace_kmh is not None:
        lines.append(
            f"Pace: {d.pace_kmh.low} to {d.pace_kmh.high} km/h "
            f"({d.pace_kmh.low_mph} to {d.pace_kmh.high_mph} mph), {d.pace_kmh.confidence} confidence"
        )
    else:
        lines.append("Pace: not measured")
    shot = res.story.shot
    if shot.source == "tracker" and shot.exit_speed is not None:
        es = shot.exit_speed
        lines.append(
            f"Shot speed: {es.low} to {es.high} km/h ({es.low_mph} to {es.high_mph} mph), {es.confidence} confidence"
        )
        lines.append(
            f"Wagon: {shot.wagon_direction} ({shot.wagon_angle_deg:+.0f} deg), {shot.handedness}, "
            f"camera {shot.camera_end.replace('_', ' ')}"
        )
    if res.story.outcome.simulated and res.story.outcome.runs is not None:
        lines.append(f"Projected runs: {res.story.outcome.runs} (simulated)")
    for key, why in res.story.confidence_reasons.items():
        lines.append(f"  Why {key.replace('_', ' ')} is low confidence: " + "; ".join(why))
    lines.append("Not measured: " + ", ".join(x.replace("_", " ") for x in res.story.not_measured))
    for n in res.story.notes:
        lines.append(f"Note: {n}")
    return "\n".join(lines)


def write_outputs(result: Analysis, out_dir: str | Path, first_frame_path: str | Path | None = None) -> list[Path]:
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    files = []
    (out / "story.json").write_text(result.story.model_dump_json(indent=2))
    files.append(out / "story.json")
    (out / "analysis.json").write_text(json.dumps(result.to_dict(), indent=2))
    files.append(out / "analysis.json")
    (out / "net_lab_ball.json").write_text(json.dumps(to_net_lab_ball(result.story), indent=2))
    files.append(out / "net_lab_ball.json")
    if result.track is not None:
        contact_frame = None if result.contact is None else result.contact.frame
        with open(out / "track.csv", "w", newline="") as f:
            w = csv.writer(f)
            w.writerow(["frame", "x_px", "y_px", "detected", "conf", "phase"])
            for p in result.track.points:
                phase = "exit" if contact_frame is not None and p.frame > contact_frame else "delivery"
                w.writerow([p.frame, f"{p.x:.2f}", f"{p.y:.2f}", int(p.detected), f"{p.conf:.2f}", phase])
        files.append(out / "track.csv")
        if first_frame_path is not None and Path(first_frame_path).exists():
            img = cv2.imread(str(first_frame_path))
            if img is not None:
                for a, b in zip(result.track.points, result.track.points[1:], strict=False):
                    cv2.line(img, (int(a.x), int(a.y)), (int(b.x), int(b.y)), (0, 255, 255), 1)
                if result.bounce is not None:
                    cv2.circle(img, (int(result.bounce.x), int(result.bounce.y)), 8, (0, 0, 255), 2)
                if result.contact is not None:
                    cv2.circle(img, (int(result.contact.x_px), int(result.contact.y_px)), 8, (0, 200, 0), 2)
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


__all__ = ["Analysis", "analyse_clip", "interpret", "make_detector", "write_outputs", "first_frame", "check_setup", "summary_text",
           "track_detections", "detect_clip", "cal_mod"]
