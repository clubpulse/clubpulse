"""Local API: POST /analyse (a clip and a calibration) returns the ball story. Local only, no auth, do not expose it."""

from __future__ import annotations

import json
import tempfile
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, UploadFile

from . import calibrate as cal_mod
from . import gvhmr as gvhmr_mod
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
        motion = gvhmr_mod.run_gvhmr(path, float(result.video.capture_fps)) if body else None
    out = result.to_dict() if details else result.story.model_dump()
    # `body` is the SMPL motion, or null when GVHMR is not set up here or failed; the replay then uses the pose-based placement
    return {**out, "body": motion} if body else out
