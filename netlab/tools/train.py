"""Fine-tune YOLO on our own labelled ball frames (one class: ball).

Expected layout (YOLO format, made by any labelling tool):
    data/ball/images/train/*.jpg   data/ball/labels/train/*.txt
    data/ball/images/val/*.jpg     data/ball/labels/val/*.txt
Each label line: `0 cx cy w h`, all 0 to 1.

    python tools/train.py --data data/ball --epochs 80

Ultralytics is AGPL-3.0: internal prototype only. Buy the Enterprise licence before SHIFTUP sells or ships this.
"""

from __future__ import annotations

import argparse
from pathlib import Path


def main() -> int:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--data", required=True, help="folder with images/ and labels/ (train and val)")
    p.add_argument("--base", default="yolov8n.pt")
    p.add_argument("--epochs", type=int, default=80)
    p.add_argument("--imgsz", type=int, default=1280, help="large, because the ball is only a few pixels wide")
    p.add_argument("--project", default="runs")
    a = p.parse_args()
    root = Path(a.data).resolve()
    for sub in ("images/train", "images/val", "labels/train", "labels/val"):
        if not (root / sub).is_dir():
            print(f"Missing {root / sub}. See the docstring for the layout.")
            return 2
    cfg = root / "ball.yaml"
    cfg.write_text(f"path: {root}\ntrain: images/train\nval: images/val\nnames:\n  0: ball\n")
    from ultralytics import YOLO

    YOLO(a.base).train(data=str(cfg), epochs=a.epochs, imgsz=a.imgsz, project=a.project, name="ball", degrees=0.0, flipud=0.0,
                       fliplr=0.0, mosaic=0.5)
    print("Weights are in runs/ball/weights/best.pt. Use: netlab analyse ... --weights that_file --classes 0")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
