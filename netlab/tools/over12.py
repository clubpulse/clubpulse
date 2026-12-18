"""A fixed 12-ball synthetic over, run through the full video pipeline. Synthetic only: no real footage.
    python tools/over12.py --fps 60 --out local/over12.json
Hard mode adds a resting ball in shot, 8 hidden frames early in the flight and a 3-frame dropout at the bounce.
"""

from __future__ import annotations

import argparse
import json
import tempfile
from pathlib import Path

import numpy as np

from netlab import calibrate as cal_mod
from netlab import synth
from netlab.config import DEFAULT_POINT_ORDER
from netlab.detect import BlobDetector, BrightBlobDetector
from netlab.metrics import length_band, line_band
from netlab.pipeline import analyse_clip

# (x m, y m, horizontal km/h). Several sit close to a line band edge on purpose. Ball 12 is a short, fast one.
OVER = [(0.05, 6.4, 122), (0.20, 5.8, 128), (-0.10, 7.0, 115), (0.30, 4.5, 135), (0.09, 6.9, 118), (-0.25, 3.2, 140),
        (0.14, 8.0, 100), (0.00, 6.0, 125), (0.45, 7.5, 95), (0.07, 2.8, 138), (-0.05, 6.6, 110), (0.10, 9.6, 146)]


def run_over(fps: float, hard: bool = False, click_noise_px: float = 1.0, seed: int = 0) -> list[dict]:
    rng = np.random.default_rng(seed)
    cam = synth.behind_bowler_camera()
    names = DEFAULT_POINT_ORDER + ["striker_stumps", "bowler_stumps"]
    px, world = synth.calibration_points(cam, names, noise_px=click_noise_px, rng=rng)
    cal = cal_mod.calibrate(px, world, cam.size)
    rows = []
    with tempfile.TemporaryDirectory() as tmp:
        for k, (x, y, kmh) in enumerate(OVER):
            fl = synth.simulate(synth.Delivery(bounce_xy=(x, y), horizontal_speed_ms=kmh / 3.6), fps,
                                offset_frames=float(rng.uniform(0, 1)))
            hide, rest = None, None
            if hard:
                bf = int(fl.bounce_time * fps)
                hide = set(range(max(1, int(0.2 * fps)), max(1, int(0.2 * fps)) + 8)) | {bf - 1, bf, bf + 1}
                rest = [tuple(map(float, cam.project([[0.9, 12.0, 0.04]])[0]))]
            clip = Path(tmp) / f"{k}.avi"
            synth.render_clip(clip, cam, fl, fps, seed=k, hide=hide, resting_px=rest)
            r = analyse_clip(clip, cal, fps, BrightBlobDetector() if hard else BlobDetector())
            d = r.story.delivery
            row = {"ball": k + 1, "true": {"x": x, "y": y, "kmh": round(fl.release_speed_kmh, 1)}, "found": d.pitch_point_m is not None}
            if d.pitch_point_m is not None:
                dx, dy = d.pitch_point_m.x - x, d.pitch_point_m.y - y
                row.update(err_m=float(np.hypot(dx, dy)), line_err_m=abs(dx), line_bias_m=dx,
                           line_ok=d.line_band == line_band(x), length_ok=d.length_band == length_band(y),
                           pace_ok=d.pace_kmh.low <= fl.release_speed_kmh <= d.pace_kmh.high, pace_width=d.pace_kmh.high - d.pace_kmh.low,
                           confidence=d.pace_kmh.confidence)
            else:
                row["warnings"] = r.warnings
                row["track_points"] = 0 if r.track is None else len(r.track)
            rows.append(row)
    return rows


def summarise(rows: list[dict]) -> dict:
    ok = [r for r in rows if r["found"]]
    f = lambda key: [r[key] for r in ok]  # noqa: E731
    return {
        "balls": len(rows), "bounces_found": len(ok),
        "bounce_err_m_median": round(float(np.median(f("err_m"))), 3) if ok else None,
        "bounce_err_m_max": round(float(np.max(f("err_m"))), 3) if ok else None,
        "line_err_m_median": round(float(np.median(f("line_err_m"))), 3) if ok else None,
        "line_bias_m_median": round(float(np.median(f("line_bias_m"))), 3) if ok else None,
        "line_band_correct": f"{sum(f('line_ok'))}/{len(rows)}", "length_band_correct": f"{sum(f('length_ok'))}/{len(rows)}",
        "pace_range_held_truth": f"{sum(f('pace_ok'))}/{len(rows)}",
        "pace_width_median_kmh": round(float(np.median(f("pace_width"))), 1) if ok else None,
    }


def main() -> int:
    p = argparse.ArgumentParser()
    p.add_argument("--fps", type=float, default=60.0)
    p.add_argument("--hard", action="store_true", help="resting ball, 8 hidden frames, 3-frame dropout at the bounce")
    p.add_argument("--out", help="write json here (use a git-ignored folder such as local/)")
    a = p.parse_args()
    rows = run_over(a.fps, a.hard)
    s = summarise(rows)
    print(json.dumps(s, indent=1))
    if a.out:
        Path(a.out).parent.mkdir(parents=True, exist_ok=True)
        Path(a.out).write_text(json.dumps({"summary": s, "balls": rows, "fps": a.fps, "hard": a.hard}, indent=1))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
