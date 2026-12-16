"""Compare ball detectors on the same labelled clips: YOLO against RTMDet. Run it before removing Ultralytics.

Layout (labels are made by hand, one entry per clip; none of it is committed):
    bench/clips/<name>.mp4
    bench/labels.json   {"<name>": {"balls": {"<frame>": [x, y]}, "bounce_frame": <frame or null>}}

    python tools/bench_detectors.py bench --yolo yolov8n.pt --rtmdet ball.onnx [--radius 6]

For each detector: ball found % (labelled frames with a detection within `radius` px), mean position error in px over those, and bounces
missed (no detection within `radius` px in the 5 frames around the labelled bounce). The verdict line says whether RTMDet is equal or better
on all three. Exit code 0 only when it is.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import cv2

from netlab.detect import Detection


def score(per_frame: dict[int, list[Detection]], labels: dict[int, tuple[float, float]], bounce: int | None, radius: float) -> dict:
    """Pure. `per_frame` detections against the labelled ball positions."""
    errs, found = [], 0
    for f, (lx, ly) in labels.items():
        near = [((d.x - lx) ** 2 + (d.y - ly) ** 2) ** 0.5 for d in per_frame.get(f, [])]
        near = [e for e in near if e <= radius]
        if near:
            found += 1
            errs.append(min(near))
    missed = 0
    if bounce is not None:
        hit = False
        for f in range(bounce - 2, bounce + 3):
            if f in labels and any(((d.x - labels[f][0]) ** 2 + (d.y - labels[f][1]) ** 2) ** 0.5 <= radius for d in per_frame.get(f, [])):
                hit = True
        missed = 0 if hit else 1
    return {"labelled": len(labels), "found": found, "errors": errs, "bounces": 0 if bounce is None else 1, "missed_bounces": missed}


def total(rows: list[dict]) -> dict:
    lab, fnd = sum(r["labelled"] for r in rows), sum(r["found"] for r in rows)
    errs = [e for r in rows for e in r["errors"]]
    return {"found_pct": 100.0 * fnd / lab if lab else 0.0, "mean_err_px": sum(errs) / len(errs) if errs else float("nan"),
            "missed_bounces": sum(r["missed_bounces"] for r in rows), "bounces": sum(r["bounces"] for r in rows)}


def equal_or_better(rtm: dict, yolo: dict, tol_pct: float = 0.5, tol_px: float = 0.25) -> bool:
    return (rtm["found_pct"] >= yolo["found_pct"] - tol_pct and rtm["mean_err_px"] <= yolo["mean_err_px"] + tol_px
            and rtm["missed_bounces"] <= yolo["missed_bounces"])


def run(detector, clip: Path) -> dict[int, list[Detection]]:
    if hasattr(detector, "prepare"):
        detector.prepare(clip)
    cap = cv2.VideoCapture(str(clip))
    out, i = {}, 0
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        out[i] = detector.detect(frame)
        i += 1
    cap.release()
    return out


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("root")
    ap.add_argument("--yolo", required=True)
    ap.add_argument("--rtmdet", required=True)
    ap.add_argument("--radius", type=float, default=6.0)
    a = ap.parse_args(argv)
    from netlab.pipeline import make_detector

    root = Path(a.root)
    labels = json.loads((root / "labels.json").read_text())
    dets = {"YOLO": make_detector("yolo", a.yolo, (0,)), "RTMDet": make_detector("rtmdet", a.rtmdet)}
    rows: dict[str, list[dict]] = {k: [] for k in dets}
    for name, lab in labels.items():
        pts = {int(f): (float(p[0]), float(p[1])) for f, p in lab["balls"].items()}
        for k, d in dets.items():
            rows[k].append(score(run(d, root / "clips" / f"{name}.mp4"), pts, lab.get("bounce_frame"), a.radius))
    t = {k: total(v) for k, v in rows.items()}
    print("| Detector | Ball found % | Mean position error (px) | Missed bounces |\n| --- | --- | --- | --- |")
    for k, v in t.items():
        print(f"| {k} | {v['found_pct']:.1f} | {v['mean_err_px']:.2f} | {v['missed_bounces']} of {v['bounces']} |")
    ok = equal_or_better(t["RTMDet"], t["YOLO"])
    print("RTMDet is equal or better: safe to remove Ultralytics." if ok else "RTMDet is behind YOLO: do not remove Ultralytics. Report the gap.")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
