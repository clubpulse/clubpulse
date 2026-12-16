"""The fallback when GVHMR fails for a ball: that ball's OWN 2D pose keypoints at four moments, for the website to blend into a replay.

Four moments, all from the clip itself: the stance (before the release), the backlift (hands at their highest between release and impact), the impact
(the detected contact frame) and the finish (a little after the impact). Nothing here is a template: if the clip gives no usable pose at one of the moments,
there are no keys, and the website says "No motion read for this ball" instead of making a swing up.

`select_keys` is pure and tested without a model. `extract_pose` needs ultralytics and pose weights you provide (NETLAB_POSE_WEIGHTS, never committed).
"""
from __future__ import annotations

import os
from pathlib import Path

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
            "stages": [{"stage": s, "frame": int(f), "pts": pack(f)} for s, f in zip(["stance", "backlift", "impact", "finish"], frames)]}


def configured() -> bool:
    w = os.environ.get("NETLAB_POSE_WEIGHTS")
    return bool(w) and Path(w).is_file()


def extract_pose(clip: Path, near_px: tuple[float, float] | None = None) -> tuple[list[Pose | None], float, int] | None:
    """Per-frame pose of the batter (the person nearest `near_px`, else the biggest), the frame aspect and the frame count. None without weights or on any failure."""
    if not configured():
        return None
    try:
        import cv2  # noqa: PLC0415
        from ultralytics import YOLO  # noqa: PLC0415 - AGPL-3.0, prototype only, same as the ball detector

        model = YOLO(os.environ["NETLAB_POSE_WEIGHTS"])
        cap = cv2.VideoCapture(str(clip))
        w, h = cap.get(cv2.CAP_PROP_FRAME_WIDTH), cap.get(cv2.CAP_PROP_FRAME_HEIGHT)
        if not w or not h:
            return None
        out: list[Pose | None] = []
        while len(out) < MAX_FRAMES:
            ok, frame = cap.read()
            if not ok:
                break
            r = model(frame, verbose=False)[0]
            best, score = None, 0.0
            if r.keypoints is not None and r.boxes is not None:
                for kp, box in zip(r.keypoints.data.cpu().numpy(), r.boxes.xyxy.cpu().numpy()):
                    cx, cy = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2
                    s = (box[2] - box[0]) * (box[3] - box[1]) if near_px is None else 1.0 / (1.0 + ((cx - near_px[0]) ** 2 + (cy - near_px[1]) ** 2) ** 0.5)
                    if s > score:
                        best, score = kp, s
            out.append(None if best is None else {n: (float(best[i][0] / w), float(best[i][1] / h), float(best[i][2])) for n, i in zip(NAMES, COCO)})
        cap.release()
        return out, float(w / h), len(out)
    except Exception:  # noqa: BLE001 - no keys just means "no motion read", never a made-up one
        return None
