"""The batter's 2D pose for one clip: RTMDet finds the people, RTMPose reads 17 keypoints on the batter. Server side only.

Models: RTMDet (person) and RTMPose (COCO 17 keypoints), both Apache-2.0, run with ONNX Runtime through rtmlib (Apache-2.0).
No MediaPipe, no Ultralytics, no SMPL. Weights are fetched and hash-checked by `models.py`; none is committed.

Repeatable: the same video gives byte-identical output.
  * frames are sampled by a fixed rule (every `stride`-th frame, `stride = round(fps / 30)`, at most 600), never by a clock or at random
  * inference is the same ONNX graph on one CPU thread, sequential, deterministic compute, no augmentation, no test-time flips
  * decoding is plain argmax; the output is rounded to fixed decimals and written with sorted keys

The batter is followed from frame to frame (overlap with his last box), so other people in the nets are ignored. When he is lost for a moment
the frame has no pose; it is never filled in. Far clips (the batter 25 yards away is a small figure) are searched in an enlarged crop around
where he was, so the detector sees him at a usable size.

Confidence is the weaker of the x and y SimCC peaks for a joint (the same scale the website's score calibration was fitted on).
"""

from __future__ import annotations

import json
import logging
from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path
from typing import Protocol

import cv2
import numpy as np

from .smooth import smooth_track

VERSION = 1
SAMPLE_FPS = 30.0
MAX_FRAMES = 600
POSE_DECIMALS = 4
SCORE_DECIMALS = 3
KEYPOINTS = 17
MAX_LOST = 8              # sampled frames without the batter before a fresh search from scratch
MIN_IOU = 0.1
SEARCH_PAD = 1.5          # the search crop is the last box grown by this much on each side
DET_SIZE = 640            # the detector's input; a smaller crop is enlarged to about this before it is searched

DETECT_EVERY = 8          # sampled frames between detector runs; in between the batter's box comes from his own joints
REJOIN_HEIGHTS = 1.5      # after a loss, the batter is taken again only within this many body heights of where he was
GIVE_UP_LOST = 90         # sampled frames lost (3 s) before any person may be taken as the batter
FAR_FRAC = 0.30           # a batter shorter than this share of the picture is read with the biggest pose model (rtmpose-x)
MIN_JOINTS = 6
TRACK_SCORE = 0.3

Box = tuple[float, float, float, float]  # x1, y1, x2, y2 in pixels


class Backend(Protocol):
    name: str

    def people(self, frame: np.ndarray) -> list[Box]:
        """Person boxes in this BGR image."""

    def keypoints(self, frame: np.ndarray, box: Box) -> tuple[np.ndarray, np.ndarray]:
        """(17, 2) pixel points and (17,) confidences for the person in `box`."""


# ---------- pure helpers (tested without a model) ----------

def sample_indices(total: int, fps: float) -> list[int]:
    """Which frames are read. A fixed rule of the frame rate, so the same clip always gives the same frames."""
    stride = stride_for(fps)
    return list(range(0, max(0, total), stride))[:MAX_FRAMES]


def stride_for(fps: float) -> int:
    return max(1, round(float(fps) / SAMPLE_FPS)) if fps and fps > 0 else 1


def iou(a: Box, b: Box) -> float:
    ix = max(0.0, min(a[2], b[2]) - max(a[0], b[0]))
    iy = max(0.0, min(a[3], b[3]) - max(a[1], b[1]))
    inter = ix * iy
    union = (a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - inter
    return inter / union if union > 0 else 0.0


def pick_batter(people: list[Box], previous: Box | None, hint: tuple[float, float] | None, size: tuple[int, int], anchor: Box | None = None) -> Box | None:
    """The batter among the people found. With a previous box: the one that overlaps it most (and enough). After he was lost, with the last box
    we saw him in (`anchor`): only a person near it and of about his size, so the same batter is picked up again and nobody else is taken instead.
    With nothing to go on: the person nearest the hint (where the ball was first seen), else the biggest near the middle. Ties go to the
    leftmost, so the choice never depends on list order."""
    if not people:
        return None
    ordered = sorted(people, key=lambda b: (b[0], b[1], b[2], b[3]))
    if previous is not None:
        best = max(ordered, key=lambda b: iou(b, previous))
        return best if iou(best, previous) >= MIN_IOU else None
    if anchor is not None:
        ah = max(1.0, anchor[3] - anchor[1])
        acx, acy = (anchor[0] + anchor[2]) / 2, (anchor[1] + anchor[3]) / 2

        def away(b: Box) -> float:
            return (((b[0] + b[2]) / 2 - acx) ** 2 + ((b[1] + b[3]) / 2 - acy) ** 2) ** 0.5 / ah

        near = [b for b in ordered if away(b) <= REJOIN_HEIGHTS and 0.6 <= (b[3] - b[1]) / ah <= 1.6]
        return min(near, key=away) if near else None
    w, h = size
    if hint is not None:
        return min(ordered, key=lambda b: (((b[0] + b[2]) / 2 - hint[0]) ** 2 + ((b[1] + b[3]) / 2 - hint[1]) ** 2))
    def score(b: Box) -> float:
        cx = (b[0] + b[2]) / 2
        return (b[2] - b[0]) * (b[3] - b[1]) * (1.0 - abs(cx - w / 2) / w)
    return max(ordered, key=score)


def box_from_keypoints(pts: np.ndarray, conf: np.ndarray, reference: Box | None) -> Box | None:
    """The batter's box worked out from his own joints, so the detector is not needed on every frame. None when too few joints are sure, or the
    box is not about the size of the last one (then the detector looks again)."""
    good = conf >= TRACK_SCORE
    if int(good.sum()) < MIN_JOINTS:
        return None
    xs, ys = pts[good, 0], pts[good, 1]
    x1, x2, y1, y2 = float(xs.min()), float(xs.max()), float(ys.min()), float(ys.max())
    bw, bh = x2 - x1, y2 - y1
    if bw <= 1 or bh <= 1:
        return None
    box = (x1 - bw * 0.15, y1 - bh * 0.12, x2 + bw * 0.15, y2 + bh * 0.06)
    if reference is not None:
        ratio = (box[3] - box[1]) / max(1.0, reference[3] - reference[1])
        if not 0.6 <= ratio <= 1.6:
            return None
    return box


def search_window(box: Box, size: tuple[int, int], pad: float = SEARCH_PAD) -> tuple[int, int, int, int]:
    """Integer crop (x1, y1, x2, y2) around `box`, grown and kept inside the frame."""
    w, h = size
    bw, bh = box[2] - box[0], box[3] - box[1]
    x1, y1 = max(0, int(np.floor(box[0] - bw * pad))), max(0, int(np.floor(box[1] - bh * pad)))
    x2, y2 = min(w, int(np.ceil(box[2] + bw * pad))), min(h, int(np.ceil(box[3] + bh * pad)))
    return x1, y1, max(x1 + 1, x2), max(y1 + 1, y2)


def decode_simcc(simcc_x: np.ndarray, simcc_y: np.ndarray, split: float = 2.0) -> tuple[np.ndarray, np.ndarray]:
    """argmax locations (in model-input pixels) and the weaker of the two axis peaks, for one person. Shapes (K, Wx) and (K, Wy)."""
    xs, ys = np.argmax(simcc_x, axis=1), np.argmax(simcc_y, axis=1)
    locs = np.stack([xs, ys], axis=1).astype(np.float64) / split
    vals = np.minimum(np.amax(simcc_x, axis=1), np.amax(simcc_y, axis=1)).astype(np.float64)
    locs[vals <= 0.0] = -1.0
    return locs, vals


def to_frame_pixels(locs: np.ndarray, centre: np.ndarray, scale: np.ndarray, model_input: tuple[int, int]) -> np.ndarray:
    """Model-input pixels back to the picture, as rtmlib's RTMPose does."""
    return locs / np.asarray(model_input, dtype=np.float64) * scale + centre - scale / 2


@dataclass(frozen=True)
class FramePose:
    index: int
    t: float
    kp: list[list[float]] | None   # 17 x [x, y, confidence]; x, y are fractions of the frame, y down


def clip_pose_json(frames: list[FramePose], fps: float, width: int, height: int, models: dict[str, str]) -> dict:
    stride = stride_for(fps)
    return {
        "version": VERSION, "models": models, "fps": round(float(fps) / stride, 4), "sourceFps": round(float(fps), 4), "stride": stride,
        "width": int(width), "height": int(height),
        "frames": [{"i": f.index, "t": round(f.t, 4), "kp": f.kp} for f in frames],
    }


def dumps(doc: dict) -> str:
    return json.dumps(doc, sort_keys=True, separators=(",", ":"))


# ---------- the reader ----------

log = logging.getLogger("netlab.pose")


def read_clip_pose(clip: Path | str, backend: Backend, hint_px: tuple[float, float] | None = None, models: dict[str, str] | None = None,
                   far: Callable[[], Backend] | None = None, stats: dict | None = None) -> dict | None:
    """The whole clip's batter pose, or None when the clip cannot be read or has no person. Deterministic.

    The detector runs on the first sighting, every `DETECT_EVERY` sampled frames after it, and whenever the batter's own joints stop giving a
    usable box; in between the box is cut from his joints. One batter is followed through the clip: a person who is not him is never taken instead.
    When he is a small figure (far camera) `far()` supplies the biggest pose model, used for the whole clip so the skeleton does not change style.
    """
    cap = cv2.VideoCapture(str(clip))
    n_detect = n_pose = 0
    chosen = backend
    heights: list[float] = []
    try:
        w, h = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)), int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        fps = float(cap.get(cv2.CAP_PROP_FPS)) or 30.0
        total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT)) or 0
        if not w or not h:
            log.warning("pose: %s could not be opened or has no picture", clip)
            return None
        stride = stride_for(fps)
        wanted = set(sample_indices(total, fps)) if total else None
        out: list[FramePose] = []
        prev: Box | None = None       # the box used for the next frame
        anchor: Box | None = None     # the last box the detector gave for him
        since_detect = 0
        lost = 0
        decided = False
        i = -1
        while True:
            ok, frame = cap.read()
            if not ok:
                break
            i += 1
            if (wanted is not None and i not in wanted) or (wanted is None and i % stride):
                continue
            if len(out) >= MAX_FRAMES:
                break
            box = prev
            fresh = False
            if prev is None or since_detect >= DETECT_EVERY:
                found = _find(frame, chosen, prev, hint_px if not out else None, (w, h), anchor if lost <= GIVE_UP_LOST else None)
                n_detect += 1
                if found is not None:
                    box, anchor, since_detect, fresh = found, found, 0, True
                elif prev is not None and since_detect < DETECT_EVERY * 2:
                    box = prev          # the detector missed once; his joints still say where he is
                else:
                    box = None
            pts = conf = None
            while box is not None:
                if not decided:
                    decided = True
                    if far is not None and (box[3] - box[1]) / h < FAR_FRAC:
                        chosen = far()
                        log.info("pose: batter is %.0f%% of the picture high, reading with %s", 100 * (box[3] - box[1]) / h, chosen.name)
                pts, conf = chosen.keypoints(frame, box)
                n_pose += 1
                if int((conf >= TRACK_SCORE).sum()) >= MIN_JOINTS:
                    break
                # nobody sure in that box (he walked out of it): the detector looks once more, unless it just did
                pts = conf = None
                if fresh:
                    box = None
                    break
                found = _find(frame, chosen, None, None, (w, h), anchor if lost <= GIVE_UP_LOST else None)
                n_detect += 1
                box, fresh = found, True
                if found is not None:
                    anchor, since_detect = found, 0
            if box is None or pts is None:
                lost += 1
                prev = None
                out.append(FramePose(i, i / fps, None))
                continue
            lost = 0
            since_detect += 1
            prev = box_from_keypoints(pts, conf, anchor)
            heights.append(box[3] - box[1])
            kp = [[float(x) / w, float(y) / h, float(c)] for (x, y), c in zip(pts, conf, strict=True)]
            out.append(FramePose(i, i / fps, kp))
    finally:
        cap.release()
    if not any(f.kp for f in out):
        log.warning("pose: nobody found in %s (%d frames read, %d detector runs)", clip, len(out), n_detect)
        return None
    ts = [f.t for f in out]
    body_h = float(np.median(heights)) if heights else 0.0
    smoothed = smooth_track(ts, [f.kp for f in out], w, h, body_h)
    frames = [FramePose(f.index, f.t, None if k is None else [[round(x, POSE_DECIMALS), round(y, POSE_DECIMALS), round(c, SCORE_DECIMALS)] for x, y, c in k]) for f, k in zip(out, smoothed, strict=True)]
    if stats is not None:
        stats.update({"frames": len(frames), "detector_runs": n_detect, "pose_runs": n_pose, "pose_model": chosen.name})
    base = dict(models or {"backend": chosen.name})
    base["pose"] = getattr(chosen, "pose_name", base.get("pose", chosen.name))
    base["filter"] = "one-euro-1"
    return clip_pose_json(frames, fps, w, h, base)


def _enlarged(frame: np.ndarray, x1: int, y1: int, x2: int, y2: int) -> tuple[np.ndarray, float]:
    crop = frame[y1:y2, x1:x2]
    k = max(1.0, DET_SIZE / max(crop.shape[0], crop.shape[1]))
    return (cv2.resize(crop, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC) if k > 1.0 else crop), k


def _people_in(frame: np.ndarray, backend: Backend, win: tuple[int, int, int, int]) -> list[Box]:
    x1, y1, x2, y2 = win
    view, k = _enlarged(frame, x1, y1, x2, y2)
    return [(x1 + b[0] / k, y1 + b[1] / k, x1 + b[2] / k, y1 + b[3] / k) for b in backend.people(view)]


def _find(frame: np.ndarray, backend: Backend, prev: Box | None, hint: tuple[float, float] | None, size: tuple[int, int], anchor: Box | None = None) -> Box | None:
    w, h = size
    if prev is not None:
        hit = pick_batter(_people_in(frame, backend, search_window(prev, size)), prev, None, size)
        if hit is not None:
            return hit
    if prev is None and anchor is not None:
        # he was lost: look where he was, enlarged, and take only someone who is him
        hit = pick_batter(_people_in(frame, backend, search_window(anchor, size, 2.5)), None, None, size, anchor)
        if hit is not None:
            return hit
        return pick_batter(backend.people(frame), None, None, size, anchor)
    if prev is None and hint is not None:
        # first sighting of a far batter: look closely where the ball was, enlarged, before the whole frame
        r = max(size) // 10
        win = (max(0, int(hint[0]) - r), max(0, int(hint[1]) - r), min(w, int(hint[0]) + r), min(h, int(hint[1]) + r))
        if win[2] - win[0] > 8 and win[3] - win[1] > 8:
            hit = pick_batter(_people_in(frame, backend, win), None, hint, size)
            if hit is not None:
                return hit
    people = backend.people(frame)
    if not people and prev is None:
        # nobody at full size: a small far figure. Look in four overlapping tiles, each enlarged, in a fixed order.
        tw, th = int(w * 0.6), int(h * 0.6)
        for y0 in (0, h - th):
            for x0 in (0, w - tw):
                people = _people_in(frame, backend, (x0, y0, x0 + tw, y0 + th))
                if people:
                    break
            if people:
                break
    return pick_batter(people, prev, hint, size, anchor)


# ---------- the real models ----------

def make_session(onnx_path: Path | str):
    """One ONNX Runtime session, set up so a run is repeatable: CPU only, one thread, sequential, deterministic compute."""
    import onnxruntime as ort  # noqa: PLC0415

    o = ort.SessionOptions()
    o.intra_op_num_threads = 1
    o.inter_op_num_threads = 1
    o.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL
    o.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_BASIC
    o.use_deterministic_compute = True
    return ort.InferenceSession(str(onnx_path), sess_options=o, providers=["CPUExecutionProvider"])


class RtmBackend:
    """RTMDet (person) + RTMPose, through rtmlib, on sessions made by `make_session`."""

    def __init__(self, person_onnx: Path | str, pose_onnx: Path | str, pose_input: tuple[int, int] = (192, 256), person_name: str = "rtmdet-person", pose_name: str = "rtmpose-m", _det=None) -> None:
        from rtmlib import RTMDet, RTMPose  # noqa: PLC0415

        self.person_name, self.pose_name = person_name, pose_name
        self.name = f"{person_name}+{pose_name}"
        self._input = pose_input
        if _det is None:
            _det = RTMDet(str(person_onnx), model_input_size=(DET_SIZE, DET_SIZE), det_mode="human", backend="onnxruntime", device="cpu", score_thr=0.5, nms_thr=0.45)
            _det.session = make_session(person_onnx)
        self._det = _det
        self._pose = RTMPose(str(pose_onnx), model_input_size=pose_input, backend="onnxruntime", device="cpu")
        self._pose.session = make_session(pose_onnx)

    def with_pose(self, pose_onnx: Path | str, pose_input: tuple[int, int], pose_name: str) -> RtmBackend:
        """The same detector with another pose model, so the detector is loaded once."""
        return RtmBackend("", pose_onnx, pose_input, self.person_name, pose_name, _det=self._det)

    def people(self, frame: np.ndarray) -> list[Box]:
        boxes = self._det(frame)
        return [(float(b[0]), float(b[1]), float(b[2]), float(b[3])) for b in np.asarray(boxes).reshape(-1, 4)]

    def keypoints(self, frame: np.ndarray, box: Box) -> tuple[np.ndarray, np.ndarray]:
        img, centre, scale = self._pose.preprocess(frame, list(box))
        sx, sy = self._pose.inference(img)
        locs, vals = decode_simcc(np.asarray(sx)[0], np.asarray(sy)[0])
        return to_frame_pixels(locs, centre, scale, self._input), vals


class ModelUnavailable(RuntimeError):
    """A pose model could not be loaded: not pinned, not downloadable, or its file does not match the pinned hash."""


def _load(name: str):
    """A pinned, licence-checked model file. Every model goes through models.ensure: there is no way to point at an unchecked file."""
    from . import models  # noqa: PLC0415

    try:
        return models.ensure(name)
    except Exception as e:
        log.exception("pose: model %s could not be loaded (not pinned, download failed, hash mismatch or bad archive)", name)
        raise ModelUnavailable(f"{name}: {e}") from e


def default_backend(size: str = "m") -> RtmBackend:
    """The configured RTM models, fetched and hash-checked. Raises models.ModelError when one is not pinned or does not match."""
    from . import models  # noqa: PLC0415

    pose_name = f"rtmpose-{size}"
    entry = models.load_lock()[pose_name]
    return RtmBackend(_load("rtmdet-person"), _load(pose_name), tuple(entry["input"]), pose_name=pose_name)


def far_backend_factory(backend: RtmBackend, size: str = "x") -> Callable[[], RtmBackend]:
    """A function that loads the biggest pose model on the same detector, only when a far batter needs it."""
    from . import models  # noqa: PLC0415

    name = f"rtmpose-{size}"

    def make() -> RtmBackend:
        return backend.with_pose(_load(name), tuple(models.load_lock()[name]["input"]), name)

    return make


def read_whole_clip(clip: Path | str, hint: tuple[float, float] | None = None, stats: dict | None = None) -> dict | None:
    """The configured way to read a clip: size from NETLAB_POSE_SIZE (default m), the biggest model for a far batter. Raises when a model is not usable."""
    import os  # noqa: PLC0415

    backend = default_backend(os.environ.get("NETLAB_POSE_SIZE", "m"))
    models_used = {"person": backend.person_name, "pose": backend.pose_name}
    return read_clip_pose(clip, backend, hint, models_used, far_backend_factory(backend), stats)
