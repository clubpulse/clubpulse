"""The fallback when GVHMR fails for a ball: that ball's OWN 2D pose keypoints at four moments, for the website to blend into a replay.

Four moments, all from the clip itself: the stance (before the release), the backlift (hands at their highest between release and impact), the impact
(the detected contact frame) and the finish (a little after the impact). Nothing here is a template: if the clip gives no usable pose at one of the moments,
there are no keys, and the website says "No motion read for this ball" instead of making a swing up.

`select_keys` is pure and tested without a model. The poses come from `pose.py` (RTMDet + RTMPose, Apache-2.0); the weights are fetched and hash-checked by `models.py`, never committed.
"""
from __future__ import annotations

import math

NAMES = ["nose", "leftShoulder", "rightShoulder", "leftElbow", "rightElbow", "leftWrist", "rightWrist", "leftHip", "rightHip", "leftKnee", "rightKnee", "leftAnkle", "rightAnkle"]
COCO = [0, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]
MIN_CONF = 0.3
MIN_SURE = 9          # of the 13 points; the website refuses a pose with fewer
MAX_FRAMES = 600

Pose = dict[str, tuple[float, float, float]]  # name -> (x, y, confidence); x, y are fractions of the frame, y down


def _sure(p: Pose | None) -> bool:
    return p is not None and sum(1 for k in NAMES if k in p and p[k][2] >= MIN_CONF) >= MIN_SURE


def _near(poses: list[Pose | None], f: int, reach: int = 2) -> int | None:
    """The frame nearest to `f` (within `reach`) that has a usable pose."""
    for d in range(reach + 1):
        for g in (f - d, f + d):
            if 0 <= g < len(poses) and _sure(poses[g]):
                return g
    return None


def _wrist_height(p: Pose) -> float:
    ys = [p[k][1] for k in ("leftWrist", "rightWrist") if p[k][2] >= MIN_CONF]
    return sum(ys) / len(ys) if ys else 9.0   # smaller y is higher in the picture


def select_keys(poses: list[Pose | None], fps: float, aspect: float, release: int | None, impact: int | None) -> dict | None:
    """Stance, backlift, impact and finish from one clip's per-frame poses of the batter. None when the clip does not give all four."""
    n = len(poses)
    if impact is None or release is None or not (1 <= release < impact < n) or n > MAX_FRAMES or fps <= 0:
        return None
    stance = _near(poses, max(0, release - round(0.1 * fps)), 3)
    if stance is None:
        stance = next((i for i in range(0, release) if _sure(poses[i])), None)
    imp = _near(poses, impact)
    if stance is None or imp is None or stance >= release:
        return None
    window = [i for i in range(release, imp) if _sure(poses[i])]
    if not window:
        return None
    backlift = min(window, key=lambda i: _wrist_height(poses[i]))  # type: ignore[arg-type]
    finish = _near(poses, min(n - 1, imp + round(0.4 * fps)), 4)
    if finish is None or not (stance < backlift < imp < finish):
        return None

    def pack(i: int) -> dict:
        p = poses[i]
        assert p is not None
        return {k: {"x": round(p[k][0], 4), "y": round(p[k][1], 4), "c": round(p[k][2], 3)} for k in NAMES}

    frames = [stance, backlift, imp, finish]
    return {"fps": float(fps), "aspect": round(float(aspect), 4), "releaseFrame": int(release),
            "stages": [{"stage": s, "frame": int(f), "pts": pack(f)} for s, f in zip(["stance", "backlift", "impact", "finish"], frames, strict=True)]}


# RTMPose-m's raw score to a 0..1 value, the same provisional fit the website uses (midpoint 0.54, slope 18)
def visibility(score: float) -> float:
    return 0.0 if score <= 0 else 1.0 / (1.0 + math.exp(-18.0 * (score - 0.54)))


def poses_from_clip_pose(doc: dict) -> list[Pose | None]:
    """The sampled frames of a `pose.read_clip_pose` result as per-frame poses of the 13 points used here."""
    out: list[Pose | None] = []
    for f in doc["frames"]:
        kp = f["kp"]
        out.append(None if kp is None else {n: (kp[i][0], kp[i][1], visibility(kp[i][2])) for n, i in zip(NAMES, COCO, strict=True)})
    return out


def keys_from_clip_pose(doc: dict, fps: float, release: int | None, impact: int | None) -> dict | None:
    """Stance, backlift, impact and finish from a clip's stored pose. Frame numbers in and out are of the original clip; the pose was sampled
    every `stride` frames, so they are converted for the selection and back again."""
    stride = int(doc.get("stride") or 1)
    if release is None or impact is None or fps <= 0:
        return None
    aspect = doc["width"] / doc["height"]
    keys = select_keys(poses_from_clip_pose(doc), fps / stride, aspect, release // stride, impact // stride)
    if keys is None:
        return None
    keys["fps"] = float(fps)
    keys["releaseFrame"] = int(release)
    for st in keys["stages"]:
        st["frame"] = int(st["frame"]) * stride
    return keys
