"""Pull frames out of a clip we filmed, for labelling. Example:
    python tools/extract_frames.py data/clips/net01.mov --out data/frames/net01 --every 2 --start 0 --count 120
Only use clips we film ourselves. Never use private or pro clips from YouTube.
"""

from __future__ import annotations

import argparse
from pathlib import Path

import cv2


def main() -> int:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("clip")
    p.add_argument("--out", required=True)
    p.add_argument("--every", type=int, default=2, help="keep every Nth frame (default 2)")
    p.add_argument("--start", type=int, default=0, help="first frame index")
    p.add_argument("--count", type=int, default=0, help="stop after this many saved frames (0 = all)")
    a = p.parse_args()
    cap = cv2.VideoCapture(a.clip)
    if not cap.isOpened():
        print(f"Could not open {a.clip}")
        return 2
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    stem = Path(a.clip).stem
    i = saved = 0
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        if i >= a.start and (i - a.start) % a.every == 0:
            cv2.imwrite(str(out / f"{stem}_{i:05d}.jpg"), frame, [cv2.IMWRITE_JPEG_QUALITY, 95])
            saved += 1
            if a.count and saved >= a.count:
                break
        i += 1
    cap.release()
    print(f"Saved {saved} frames to {out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
