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
from dataclasses import dataclass
from pathlib import Path
from typing import Protocol

import cv2
import numpy as np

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


def pick_batter(people: list[Box], previous: Box | None, hint: tuple[float, float] | None, size: tuple[int, int]) -> Box | None:
    """The batter among the people found. With a previous box: the one that overlaps it most (and enough). Without one: the person nearest the
    hint (where the ball was last seen), else the biggest near the middle. Ties go to the leftmost, so the choice never depends on list order."""
    if not people:
        return None
    ordered = sorted(people, key=lambda b: (b[0], b[1], b[2], b[3]))
    if previous is not None:
        best = max(ordered, key=lambda b: iou(b, previous))
        return best if iou(best, previous) >= MIN_IOU else None
    w, h = size
    if hint is not None:
        return min(ordered, key=lambda b: (((b[0] + b[2]) / 2 - hint[0]) ** 2 + ((b[1] + b[3]) / 2 - hint[1]) ** 2))
    def score(b: Box) -> float:
        cx = (b[0] + b[2]) / 2
        return (b[2] - b[0]) * (b[3] - b[1]) * (1.0 - abs(cx - w / 2) / w)
    return max(ordered, key=score)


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

def read_clip_pose(clip: Path | str, backend: Backend, hint_px: tuple[float, float] | None = None, models: dict[str, str] | None = None) -> dict | None:
    """The whole clip's batter pose, or None when the clip cannot be read or has no person. Deterministic."""
    cap = cv2.VideoCapture(str(clip))
    try:
        w, h = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)), int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        fps = float(cap.get(cv2.CAP_PROP_FPS)) or 30.0
        total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT)) or 0
        if not w or not h:
            return None
        stride = stride_for(fps)
        wanted = set(sample_indices(total, fps)) if total else None
        out: list[FramePose] = []
        prev: Box | None = None
        lost = 0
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
            box = _find(frame, backend, prev, hint_px if not out else None, (w, h))
            if box is None:
                lost += 1
                if lost > MAX_LOST:
                    prev = None
                out.append(FramePose(i, i / fps, None))
                continue
            lost = 0
            prev = box
            pts, conf = backend.keypoints(frame, box)
            kp = [[round(float(x) / w, POSE_DECIMALS), round(float(y) / h, POSE_DECIMALS), round(float(c), SCORE_DECIMALS)] for (x, y), c in zip(pts, conf, strict=True)]
            out.append(FramePose(i, i / fps, kp))
    finally:
        cap.release()
    if not any(f.kp for f in out):
        return None
    return clip_pose_json(out, fps, w, h, models or {"backend": backend.name})


def _find(frame: np.ndarray, backend: Backend, prev: Box | None, hint: tuple[float, float] | None, size: tuple[int, int]) -> Box | None:
    if prev is not None:
        x1, y1, x2, y2 = search_window(prev, size)
        crop = frame[y1:y2, x1:x2]
        k = max(1.0, DET_SIZE / max(crop.shape[0], crop.shape[1]))
        view = cv2.resize(crop, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC) if k > 1.0 else crop
        found = [(x1 + b[0] / k, y1 + b[1] / k, x1 + b[2] / k, y1 + b[3] / k) for b in backend.people(view)]
        hit = pick_batter(found, prev, None, size)
        if hit is not None:
            return hit
    if prev is None and hint is not None:
        # first sighting of a far batter: look closely where the ball was, enlarged, before the whole frame
        r = max(size) // 10
        x1, y1 = max(0, int(hint[0]) - r), max(0, int(hint[1]) - r)
        x2, y2 = min(size[0], int(hint[0]) + r), min(size[1], int(hint[1]) + r)
        if x2 - x1 > 8 and y2 - y1 > 8:
            crop = frame[y1:y2, x1:x2]
            k = max(1.0, DET_SIZE / max(crop.shape[0], crop.shape[1]))
            view = cv2.resize(crop, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC) if k > 1.0 else crop
            found = [(x1 + b[0] / k, y1 + b[1] / k, x1 + b[2] / k, y1 + b[3] / k) for b in backend.people(view)]
            hit = pick_batter(found, None, hint, size)
            if hit is not None:
                return hit
    return pick_batter(backend.people(frame), prev, hint, size)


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

    def __init__(self, person_onnx: Path | str, pose_onnx: Path | str, pose_input: tuple[int, int] = (192, 256), person_name: str = "rtmdet-person", pose_name: str = "rtmpose-m") -> None:
        from rtmlib import RTMDet, RTMPose  # noqa: PLC0415

        self.name = f"{person_name}+{pose_name}"
        self._input = pose_input
        self._det = RTMDet(str(person_onnx), model_input_size=(DET_SIZE, DET_SIZE), det_mode="human", backend="onnxruntime", device="cpu", score_thr=0.5, nms_thr=0.45)
        self._det.session = make_session(person_onnx)
        self._pose = RTMPose(str(pose_onnx), model_input_size=pose_input, backend="onnxruntime", device="cpu")
        self._pose.session = make_session(pose_onnx)

    def people(self, frame: np.ndarray) -> list[Box]:
        boxes = self._det(frame)
        return [(float(b[0]), float(b[1]), float(b[2]), float(b[3])) for b in np.asarray(boxes).reshape(-1, 4)]

    def keypoints(self, frame: np.ndarray, box: Box) -> tuple[np.ndarray, np.ndarray]:
        img, centre, scale = self._pose.preprocess(frame, list(box))
        sx, sy = self._pose.inference(img)
        locs, vals = decode_simcc(np.asarray(sx)[0], np.asarray(sy)[0])
        return to_frame_pixels(locs, centre, scale, self._input), vals


def default_backend(size: str = "m") -> RtmBackend:
    """The configured RTM models, fetched and hash-checked. Raises models.ModelError when one is not pinned."""
    import os  # noqa: PLC0415

    from . import models  # noqa: PLC0415

    pose_name = f"rtmpose-{size}"
    entry = models.load_lock()[pose_name]
    person = os.environ.get("NETLAB_PERSON_ONNX")
    person_path = Path(person) if person else models.ensure("rtmdet-person")
    return RtmBackend(person_path, models.ensure(pose_name), tuple(entry["input"]), pose_name=pose_name)
