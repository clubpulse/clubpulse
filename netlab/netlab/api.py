"""Local API: POST /analyse (a clip and a calibration) returns the ball story. Local only, no auth, do not expose it."""

from __future__ import annotations

import json
import os
import tempfile
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, UploadFile

from . import calibrate as cal_mod
from . import gvhmr as gvhmr_mod
from . import keypoints as keypoints_mod
from . import pose as pose_mod
from .pipeline import analyse_clip, make_detector
from .tuning import load_tuning

app = FastAPI(title="SHIFTUP Net Lab (local prototype)")


@app.get("/health")
def health() -> dict:
    return {"ok": True}


@app.post("/analyse")
async def analyse(
    clip: UploadFile = File(...),
    calib: UploadFile = File(..., description="calibration JSON from `netlab calibrate`"),
    fps: float | None = Form(None, description="filmed fps; read from the file if left out"),
    detector: str = Form("yolo"),
    weights: str | None = Form(None),
    left_handed: bool = Form(False),
    handedness: str | None = Form(None, description="RHB or LHB"),
    camera_end: str | None = Form(None, description="behind_bowler or behind_batter"),
    tune: str | None = Form(None, description="tuning JSON text from `netlab tune --init`"),
    bowler: str = Form("pace"),
    index: int = Form(0),
    session_id: str | None = Form(None),
    details: bool = Form(False),
    body: bool = Form(False, description="also run GVHMR for the batter's body motion (needs NETLAB_GVHMR_DIR; the website asks only for allowed people)"),
    want_pose: bool = Form(False, alias="pose", description="also return the batter's 2D pose for the whole clip (RTMDet + RTMPose), which the website stores for the replay overlays"),
) -> dict:
    if bowler not in ("pace", "spin"):
        raise HTTPException(422, "bowler must be 'pace' or 'spin'")
    if handedness is not None and handedness not in ("RHB", "LHB"):
        raise HTTPException(422, "handedness must be 'RHB' or 'LHB'")
    if camera_end is not None and camera_end not in ("behind_bowler", "behind_batter"):
        raise HTTPException(422, "camera_end must be 'behind_bowler' or 'behind_batter'")
    suffix = Path(clip.filename or "clip.mp4").suffix or ".mp4"
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / f"clip{suffix}"
        path.write_bytes(await clip.read())
        try:
            tmp_cal = Path(tmp) / "calib.json"
            tmp_cal.write_bytes(await calib.read())
            cal = cal_mod.load(tmp_cal)
            tuning = None
            if tune:
                tune_path = Path(tmp) / "tune.json"
                tune_path.write_text(tune)
                tuning = load_tuning(tune_path)
            result = analyse_clip(
                path, cal, fps, make_detector(detector, weights), left_handed=left_handed, bowler_kind=bowler,
                session_id=session_id, index=index, handedness=handedness or ("LHB" if left_handed else None),
                camera_end=camera_end, tuning=tuning, detector_name=detector,
            )
        except (cal_mod.CalibrationError, json.JSONDecodeError, KeyError) as e:
            raise HTTPException(422, f"Bad calibration: {e}") from e
        except (RuntimeError, ValueError) as e:
            raise HTTPException(422, str(e)) from e
        motion, keys, clip_pose = None, None, None
        fps_v = float(result.video.capture_fps)
        # this ball's own release (the ball's first detection) and impact (the detected contact), as frames of this clip
        seen = result.track.measured if result.track is not None else []
        release = int(seen[0].frame) if seen else None
        impact = int(round(result.contact.frame)) if result.contact is not None else None
        if want_pose or body:
            clip_pose = _read_pose(path, (seen[0].x, seen[0].y) if seen else None)
        if body:
            motion = gvhmr_mod.run_gvhmr(path, fps_v, impact, release)
            if motion is None and clip_pose is not None:
                # GVHMR gave nothing for THIS ball: use this ball's own 2D keypoints, else nothing (the replay says so; it never plays a stock swing)
                keys = keypoints_mod.keys_from_clip_pose(clip_pose, fps_v, release, impact)
    out = result.to_dict() if details else result.story.model_dump()
    # `body` is this ball's SMPL motion, or null when GVHMR is not set up here or failed; then `keys` is this ball's own 2D key poses, or null; with neither the replay holds the stance and says no motion was read
    extra: dict = {}
    if body:
        extra.update({"body": motion, "keys": keys})
    if want_pose:
        extra["pose"] = clip_pose
    return {**out, **extra} if extra else out


def _read_pose(path: Path, hint: tuple[float, float] | None) -> dict | None:
    """The batter's pose for the whole clip, or None when the models are not set up here or the clip has nobody in it. Never raises into the request."""
    try:
        return pose_mod.read_clip_pose(path, pose_mod.default_backend(os.environ.get("NETLAB_POSE_SIZE", "m")), hint)
    except Exception:  # noqa: BLE001 - not pinned, not installed, a bad clip: the replay then says the body overlay is not available
        return None
