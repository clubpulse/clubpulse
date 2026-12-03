"""Local API: POST /analyse (a clip and a calibration) returns the ball story. Local only, no auth, do not expose it."""

from __future__ import annotations

import json
import tempfile
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, UploadFile

from . import calibrate as cal_mod
from .pipeline import analyse_clip, make_detector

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
    bowler: str = Form("pace"),
    index: int = Form(0),
    session_id: str | None = Form(None),
    details: bool = Form(False),
) -> dict:
    if bowler not in ("pace", "spin"):
        raise HTTPException(422, "bowler must be 'pace' or 'spin'")
    suffix = Path(clip.filename or "clip.mp4").suffix or ".mp4"
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / f"clip{suffix}"
        path.write_bytes(await clip.read())
        try:
            tmp_cal = Path(tmp) / "calib.json"
            tmp_cal.write_bytes(await calib.read())
            cal = cal_mod.load(tmp_cal)
            result = analyse_clip(path, cal, fps, make_detector(detector, weights), left_handed=left_handed, bowler_kind=bowler,
                                  session_id=session_id, index=index)
        except (cal_mod.CalibrationError, json.JSONDecodeError, KeyError) as e:
            raise HTTPException(422, f"Bad calibration: {e}") from e
        except (RuntimeError, ValueError) as e:
            raise HTTPException(422, str(e)) from e
    return result.to_dict() if details else result.story.model_dump()
