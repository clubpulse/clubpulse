"""Time RTMPose s, m and x on the same clip and pick the largest that fits the server's time budget.

    python tools/bench_pose.py clip.mp4 [--budget 20] [--hint 0.5,0.5]

Needs the models set up (see README: pin_models.py, NETLAB_PERSON_ONNX). Runs each size three times, reports the median wall time per clip and
per frame, confirms the three runs gave identical output, and prints the largest size whose median is within the budget (seconds per clip).
Run it on the machine that will serve Net Lab; the answer is only true for that machine.
"""

from __future__ import annotations

import argparse
import statistics
import sys
import time

from netlab import pose as pose_mod

SIZES = ("s", "m", "x")


def pick(times: dict[str, float], budget: float) -> str | None:
    """Pure. The largest size (s < m < x) whose time is within the budget, or None when even the smallest is over."""
    best = None
    for size in SIZES:
        if size in times and times[size] <= budget:
            best = size
    return best


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("clip")
    ap.add_argument("--budget", type=float, default=20.0, help="seconds allowed per clip")
    ap.add_argument("--hint", default=None, help="x,y of the batter as fractions of the frame")
    a = ap.parse_args(argv)
    hint = None
    medians: dict[str, float] = {}
    print("| Size | Median s per clip | ms per frame | Frames | Identical x3 |\n| --- | --- | --- | --- | --- |")
    for size in SIZES:
        backend = pose_mod.default_backend(size)
        runs, docs = [], []
        for _ in range(3):
            t0 = time.perf_counter()
            doc = pose_mod.read_clip_pose(a.clip, backend, hint, {"pose": f"rtmpose-{size}"})
            runs.append(time.perf_counter() - t0)
            docs.append(pose_mod.dumps(doc) if doc else "")
        n = len(docs[0] and pose_mod.json.loads(docs[0])["frames"])
        medians[size] = statistics.median(runs)
        print(f"| rtmpose-{size} | {medians[size]:.1f} | {1000 * medians[size] / max(n, 1):.0f} | {n} | {'yes' if len(set(docs)) == 1 else 'NO'} |")
    chosen = pick(medians, a.budget)
    print(f"Largest within {a.budget:.0f} s per clip: " + (f"rtmpose-{chosen}" if chosen else "none, even rtmpose-s is over budget"))
    return 0 if chosen else 1


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
