"""How well does the pipeline recover known deliveries? Renders N synthetic clips and compares.
    python tools/synth_accuracy.py --n 30 --fps 240
Synthetic only: a clean scene, no wind, no swing, a perfect calibration. Real clips will be worse. This is a floor check.
"""

from __future__ import annotations

import argparse
import tempfile
from pathlib import Path

import numpy as np

from netlab import calibrate as cal_mod
from netlab import synth
from netlab.config import DEFAULT_POINT_ORDER
from netlab.detect import BlobDetector
from netlab.pipeline import analyse_clip


def main() -> int:
    p = argparse.ArgumentParser()
    p.add_argument("--n", type=int, default=30)
    p.add_argument("--fps", type=float, default=240.0)
    p.add_argument("--click-noise-px", type=float, default=1.5, help="error in the calibration clicks")
    p.add_argument("--seed", type=int, default=0)
    a = p.parse_args()
    rng = np.random.default_rng(a.seed)
    cam = synth.behind_bowler_camera()
    names = DEFAULT_POINT_ORDER + ["striker_stumps", "bowler_stumps"]
    px, world = synth.calibration_points(cam, names, noise_px=a.click_noise_px, rng=rng)
    cal = cal_mod.calibrate(px, world, cam.size)

    rows = []
    with tempfile.TemporaryDirectory() as tmp:
        for k in range(a.n):
            xy = (float(rng.uniform(-0.4, 0.5)), float(rng.uniform(2.5, 9.5)))
            kmh = float(rng.uniform(80, 145))
            fl = synth.simulate(synth.Delivery(bounce_xy=xy, horizontal_speed_ms=kmh / 3.6), a.fps, offset_frames=float(rng.uniform(0, 1)))
            clip = Path(tmp) / f"{k}.avi"
            synth.render_clip(clip, cam, fl, a.fps, seed=k)
            r = analyse_clip(clip, cal, a.fps, BlobDetector())
            d = r.story.delivery
            if d.pitch_point_m is None:
                rows.append(None)
                continue
            err = float(np.hypot(d.pitch_point_m.x - xy[0], d.pitch_point_m.y - xy[1]))
            inside = d.pace_kmh.low <= fl.release_speed_kmh <= d.pace_kmh.high
            rows.append((err, abs(d.pitch_point_m.y - xy[1]), abs(d.pitch_point_m.x - xy[0]), inside, d.pace_kmh.high - d.pace_kmh.low,
                         d.pace_kmh.confidence))
    ok = [r for r in rows if r]
    e = np.array([r[0] for r in ok])
    print(f"clips {a.n} at {a.fps:g} fps, calibration click noise {a.click_noise_px} px")
    print(f"bounce found: {len(ok)}/{a.n}")
    print(f"bounce error (m): median {np.median(e):.2f}, p90 {np.percentile(e, 90):.2f}, max {e.max():.2f}")
    print(f"  along the pitch (median) {np.median([r[1] for r in ok]):.2f} m, across {np.median([r[2] for r in ok]):.2f} m")
    print(f"pace range holds the true mean speed: {sum(r[3] for r in ok)}/{len(ok)}")
    print(f"pace range width (km/h): median {np.median([r[4] for r in ok]):.0f}")
    print("confidence flags:", {c: sum(1 for r in ok if r[5] == c) for c in ("low", "medium", "high")})
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
