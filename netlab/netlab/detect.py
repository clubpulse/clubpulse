"""Ball detectors. Everything else talks to the `Detector` protocol, so the detector can be swapped.

LICENCE: `YoloDetector` is Ultralytics YOLO, AGPL-3.0. `RtmDetDetector` is RTMDet (Apache-2.0) on ONNX Runtime and is the replacement.
Decision (Ishwar, 11 Dec 2026): keep YOLO until the commercial licence is in place. Updated 16 Dec 2026: replace it with RTMDet, but only if
RTMDet is equal or better on the same test clips (`tools/bench_detectors.py`: ball found %, position error, missed bounces). Until that
benchmark has been run and passes, YOLO stays and `ultralytics` stays in pyproject.toml, listed as the one exception in licence-exceptions.json.
"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Protocol

import cv2
import numpy as np


@dataclass(frozen=True)
class Detection:
    x: float  # pixel centre
    y: float
    conf: float
    w: float = 0.0
    h: float = 0.0


class Detector(Protocol):
    def detect(self, frame: np.ndarray, hint: tuple[float, float] | None = None) -> list[Detection]:
        """Ball candidates in one BGR frame. `hint` is where the tracker expects the ball, to look closer there."""


class YoloDetector:
    """Ultralytics YOLO. Start from pretrained 'sports ball' (COCO class 32); use class 0 after fine-tuning on 'ball'.

    The ball is only a few pixels wide, so run at a large image size, and when the tracker gives a hint and the
    full frame finds nothing, look again in a crop around the hint at higher effective resolution.
    """

    def __init__(self, weights: str = "yolov8n.pt", class_ids: tuple[int, ...] = (32,), imgsz: int = 1280,
                 conf: float = 0.15, crop: int = 320, device: str | None = None):
        try:
            from ultralytics import YOLO
        except ImportError as e:  # keep the rest of netlab usable without the heavy install
            raise RuntimeError("ultralytics is not installed. Run: pip install -e '.[dev]' (it is AGPL-3.0, prototype only).") from e
        self.model = YOLO(weights)
        self.class_ids, self.imgsz, self.conf, self.crop, self.device = class_ids, imgsz, conf, crop, device

    def _run(self, img: np.ndarray, imgsz: int, ox: float = 0.0, oy: float = 0.0) -> list[Detection]:
        res = self.model.predict(img, imgsz=imgsz, conf=self.conf, classes=list(self.class_ids), verbose=False, device=self.device)[0]
        out = []
        for b in res.boxes:
            x1, y1, x2, y2 = (float(v) for v in b.xyxy[0].tolist())
            out.append(Detection(ox + (x1 + x2) / 2, oy + (y1 + y2) / 2, float(b.conf[0]), x2 - x1, y2 - y1))
        return out

    def detect(self, frame: np.ndarray, hint: tuple[float, float] | None = None) -> list[Detection]:
        found = self._run(frame, self.imgsz)
        if found or hint is None:
            return found
        h, w = frame.shape[:2]
        half = self.crop // 2
        x0, y0 = int(max(0, min(w - self.crop, hint[0] - half))), int(max(0, min(h - self.crop, hint[1] - half)))
        crop = frame[y0 : y0 + self.crop, x0 : x0 + self.crop]
        return self._run(crop, self.imgsz, x0, y0) if crop.size else []


class BlobDetector:
    """Background subtraction for a fixed camera. For synthetic test clips and quick checks only, not for real nets.

    Call prepare(path) once so it can learn the empty scene (the per-pixel median over the clip).
    """

    def __init__(self, threshold: float = 30.0, min_area: int = 4, max_area: int = 400, samples: int = 60):
        self.threshold, self.min_area, self.max_area, self.samples = threshold, min_area, max_area, samples
        self.background: np.ndarray | None = None
        self.conf_scale = 255.0  # the difference that counts as a full-confidence blob

    def prepare(self, path: str | Path) -> None:
        cap = cv2.VideoCapture(str(path))
        n = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        picks = set(np.linspace(0, max(n - 1, 0), min(self.samples, max(n, 1))).astype(int).tolist())
        grabbed = []
        for i in range(n):
            ok, frame = cap.read()
            if not ok:
                break
            if i in picks:
                grabbed.append(cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY))
        cap.release()
        if not grabbed:
            raise RuntimeError(f"Could not read frames from {path}.")
        self.background = np.median(np.stack(grabbed), axis=0).astype(np.float32)

    def _diff(self, frame: np.ndarray) -> np.ndarray:
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY).astype(np.float32)
        return np.abs(gray - self.background)

    def detect(self, frame: np.ndarray, hint: tuple[float, float] | None = None) -> list[Detection]:
        if self.background is None:
            raise RuntimeError("Call prepare(path) first.")
        diff = self._diff(frame)
        mask = (diff > self.threshold).astype(np.uint8)
        n, labels, stats, _ = cv2.connectedComponentsWithStats(mask, connectivity=8)
        out: list[Detection] = []
        for i in range(1, n):
            area = int(stats[i, cv2.CC_STAT_AREA])
            if not (self.min_area <= area <= self.max_area):
                continue
            x, y, w, h = (int(stats[i, k]) for k in (cv2.CC_STAT_LEFT, cv2.CC_STAT_TOP, cv2.CC_STAT_WIDTH, cv2.CC_STAT_HEIGHT))
            patch = diff[y : y + h, x : x + w] * (labels[y : y + h, x : x + w] == i)
            tot = float(patch.sum())
            if tot <= 0:
                continue
            ys, xs = np.mgrid[y : y + h, x : x + w]
            cx, cy = float((patch * xs).sum() / tot), float((patch * ys).sum() / tot)  # brightness-weighted centre
            squareness = min(w, h) / max(w, h)
            conf = float(min(1.0, (patch.max() / self.conf_scale) * (0.5 + 0.5 * squareness)))
            out.append(Detection(cx, cy, conf, float(w), float(h)))
        return out


class BrightBlobDetector(BlobDetector):
    """Finds any bright round blob, with no background model, so a ball resting in shot is detected too.
    For synthetic clips only (white ball on a grey scene). It exists so the static-ball filter can be tested."""

    def __init__(self, bright: float = 230.0, **kw):
        super().__init__(**kw)
        self.bright = bright
        self.background = np.zeros(1, np.float32)  # no background to learn
        self.conf_scale = 255.0 - (bright - self.threshold)

    def prepare(self, path: str | Path) -> None:
        return None

    def _diff(self, frame: np.ndarray) -> np.ndarray:
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY).astype(np.float32)
        return np.clip(gray - (self.bright - self.threshold), 0, None)


class RtmDetDetector:
    """RTMDet (Apache-2.0) through ONNX Runtime, for the ball. Same protocol, same crop-around-the-hint retry as the YOLO detector.

    `onnx` is a single-class "ball" RTMDet exported with the NMS baked in (boxes and a score per row). The weights are provided at run time
    (NETLAB_BALL_ONNX) and never committed. The ball is a few pixels wide, so the input is large (1280 by default).
    """

    def __init__(self, onnx: str | Path, imgsz: int = 1280, conf: float = 0.15, crop: int = 320):
        from rtmlib import RTMDet  # noqa: PLC0415

        from .pose import make_session  # noqa: PLC0415

        self.imgsz, self.conf, self.crop = imgsz, conf, crop
        self._tool = RTMDet(str(onnx), model_input_size=(imgsz, imgsz), det_mode="human", backend="onnxruntime", device="cpu")
        self._tool.session = make_session(onnx)  # one thread, sequential, deterministic

    def _run(self, img: np.ndarray, ox: float = 0.0, oy: float = 0.0) -> list[Detection]:
        x, ratio = self._tool.preprocess(img)
        rows = np.asarray(self._tool.inference(x)[0])
        rows = rows.reshape(-1, rows.shape[-1])
        if rows.shape[1] != 5:
            raise RuntimeError("The ball model must be exported with NMS baked in (boxes and one score per row).")
        out = []
        for x1, y1, x2, y2, sc in rows.tolist():
            if sc >= self.conf:
                x1, y1, x2, y2 = (v / ratio for v in (x1, y1, x2, y2))
                out.append(Detection(ox + (x1 + x2) / 2, oy + (y1 + y2) / 2, float(sc), x2 - x1, y2 - y1))
        return sorted(out, key=lambda d: (-d.conf, d.x, d.y))

    def detect(self, frame: np.ndarray, hint: tuple[float, float] | None = None) -> list[Detection]:
        found = self._run(frame)
        if found or hint is None:
            return found
        h, w = frame.shape[:2]
        half = self.crop // 2
        x0, y0 = int(max(0, min(w - self.crop, hint[0] - half))), int(max(0, min(h - self.crop, hint[1] - half)))
        crop = frame[y0 : y0 + self.crop, x0 : x0 + self.crop]
        return self._run(crop, x0, y0) if crop.size else []
