"""Read what we can from the video file: size, the real capture frame rate, and whether it is HDR.

iPhone slow-mo files can report 30 fps in the container while the ball was filmed at 120 or 240. ffprobe usually
shows the real rate as r_frame_rate. A `--fps` override always wins, because only the person who filmed knows for sure.
"""

from __future__ import annotations

import json
import shutil
import subprocess
from collections.abc import Callable
from dataclasses import dataclass, field
from pathlib import Path

import cv2

HDR_TRANSFERS = {"arib-std-b67": "HLG", "smpte2084": "PQ (HDR10)"}
HDR_NOTE = "HDR footage, detection may be weaker. Film with HDR off."


@dataclass
class VideoInfo:
    width: int = 0
    height: int = 0
    container_fps: float = 0.0
    capture_fps: float = 0.0
    fps_source: str = "unknown"  # "override" | "capture_metadata" | "container"
    frames: int = 0
    hdr: bool = False
    hdr_kind: str | None = None
    notes: list[str] = field(default_factory=list)


def _rate(text: str | None) -> float:
    if not text or text in ("0/0", "N/A"):
        return 0.0
    try:
        if "/" in text:
            a, b = text.split("/")
            return float(a) / float(b) if float(b) else 0.0
        return float(text)
    except ValueError:
        return 0.0


def parse_ffprobe(data: dict) -> VideoInfo:
    """Turn ffprobe's JSON into VideoInfo. Pure, so it can be tested with made-up values."""
    streams = [s for s in data.get("streams", []) if s.get("codec_type") == "video"]
    if not streams:
        return VideoInfo(notes=["No video stream found."])
    s = streams[0]
    r, avg = _rate(s.get("r_frame_rate")), _rate(s.get("avg_frame_rate"))
    info = VideoInfo(width=int(s.get("width", 0)), height=int(s.get("height", 0)), container_fps=avg or r,
                     frames=int(s.get("nb_frames", 0) or 0))
    # Slow-mo: the stream's own rate is much higher than the average the container reports
    if r >= 100 and r > 1.2 * (avg or r):
        info.capture_fps, info.fps_source = r, "capture_metadata"
        info.notes.append(f"Container reports about {avg:g} fps but the clip looks like slow-mo filmed at {r:g} fps.")
    else:
        info.capture_fps, info.fps_source = (avg or r), "container"
    kind = HDR_TRANSFERS.get(str(s.get("color_transfer", "")).lower())
    dovi = any("dovi" in str(sd.get("side_data_type", "")).lower() for sd in s.get("side_data_list", []) or [])
    if kind or dovi:
        info.hdr, info.hdr_kind = True, kind or "Dolby Vision"
        info.notes.append(HDR_NOTE)
    return info


Runner = Callable[[str], dict]


def _ffprobe_runner(path: str) -> dict:
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_streams", "-of", "json", path],
                         capture_output=True, text=True, timeout=30, check=True)
    return json.loads(out.stdout)


def probe_video(path: str | Path, fps_override: float | None = None, runner: Runner | None = None) -> VideoInfo:
    """Probe a clip. `runner` returns ffprobe-style JSON (swap it in tests); default runs ffprobe if it is installed."""
    path = str(path)
    info: VideoInfo | None = None
    run = runner or (_ffprobe_runner if shutil.which("ffprobe") else None)
    if run is not None:
        try:
            info = parse_ffprobe(run(path))
        except (OSError, ValueError, subprocess.SubprocessError):
            info = None
    if info is None or not info.capture_fps:
        cap = cv2.VideoCapture(path)
        fps = float(cap.get(cv2.CAP_PROP_FPS) or 0.0)
        w, h = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)), int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        n = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        cap.release()
        keep = info.notes if info else []
        info = VideoInfo(w, h, fps, fps, "container", n, info.hdr if info else False, info.hdr_kind if info else None, keep)
        info.notes.append("Could not read the capture frame rate, so the container rate is used. Pass --fps if you filmed in slow-mo.")
    if fps_override:
        info.notes = [n for n in info.notes if "Container reports" not in n and "Could not read" not in n]
        info.capture_fps, info.fps_source = float(fps_override), "override"
    return info
