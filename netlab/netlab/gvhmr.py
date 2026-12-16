"""Optional body motion from GVHMR (SMPL), run on the server after a clip is uploaded. Never on the phone.

GVHMR is not a dependency of this package and none of its code, weights or outputs are committed. A machine that has it points two
environment variables at it:

  NETLAB_GVHMR_DIR      a checkout of GVHMR, with its weights in place (its own README says how)
  NETLAB_GVHMR_PYTHON   the python that has GVHMR's requirements (default: this python)

`run_gvhmr` shells out to GVHMR's demo on the clip, reads the SMPL result it writes and returns the motion in the JSON shape the website's
`parseBodyMotion` accepts. Any failure (not installed, no GPU, a crash, a bad file, a timeout) returns None, and the replay falls back to the
pose-based placement. It never raises into the analyse request.
"""

from __future__ import annotations

import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

MAX_FRAMES = 600
MAX_SECONDS = 20
TIMEOUT_S = 240


def configured() -> bool:
    d = os.environ.get("NETLAB_GVHMR_DIR")
    return bool(d) and (Path(d) / "tools" / "demo" / "demo.py").is_file()


def motion_from_params(params: dict, fps: float, impact_frame: int | None = None, release_frame: int | None = None) -> dict | None:
    """GVHMR's `smpl_params_global` (global_orient T x 3, body_pose T x 63, transl T x 3, axis-angle and metres) as the website's payload,
    or None when it is the wrong shape or too long. Pure, so it is testable without GVHMR."""
    try:
        go, bp, tr = params["global_orient"], params["body_pose"], params["transl"]
        t = len(tr)
        if not (8 <= t <= MAX_FRAMES) or t / fps > MAX_SECONDS or len(go) != t or len(bp) != t:
            return None
        if any(len(r) != 3 for r in go) or any(len(r) != 63 for r in bp) or any(len(r) != 3 for r in tr):
            return None
        rows = lambda m: [[round(float(x), 4) for x in r] for r in m]  # noqa: E731
        out = {"fps": float(fps), "globalOrient": rows(go), "bodyPose": rows(bp), "transl": rows(tr), "impactFrame": None, "releaseFrame": None, "source": "gvhmr"}
        # this ball's own release and impact, as frames of this clip: the replay lines both up with its ball
        if impact_frame is not None and 0 <= impact_frame < t:
            out["impactFrame"] = int(impact_frame)
        if release_frame is not None and 0 <= release_frame < t and (out["impactFrame"] is None or release_frame < out["impactFrame"]):
            out["releaseFrame"] = int(release_frame)
        return out
    except (KeyError, TypeError, ValueError):
        return None


def _load_result(path: Path) -> dict | None:
    """GVHMR writes a torch file. torch is imported only here, and only on a machine that has GVHMR."""
    import torch  # noqa: PLC0415

    data = torch.load(path, map_location="cpu", weights_only=False)
    p = data["smpl_params_global"]
    return {k: p[k].detach().cpu().numpy().tolist() for k in ("global_orient", "body_pose", "transl")}


def run_gvhmr(clip: Path, fps: float, impact_frame: int | None = None, release_frame: int | None = None) -> dict | None:
    if not configured():
        return None
    root = Path(os.environ["NETLAB_GVHMR_DIR"])
    py = os.environ.get("NETLAB_GVHMR_PYTHON") or sys.executable
    try:
        with tempfile.TemporaryDirectory() as out:
            subprocess.run(
                [py, str(root / "tools" / "demo" / "demo.py"), f"--video={clip}", f"--output_root={out}", "-s"],
                cwd=root, check=True, capture_output=True, timeout=TIMEOUT_S,
            )
            found = sorted(Path(out).rglob("hmr4d_results.pt"))
            if not found:
                return None
            params = _load_result(found[0])
        return motion_from_params(params or {}, fps, impact_frame, release_frame)
    except Exception:  # noqa: BLE001 - the replay has its own fallback, so any failure is just "no body motion"
        return None


def dumps(motion: dict | None) -> str:
    return json.dumps(motion, separators=(",", ":"))
