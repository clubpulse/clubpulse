"""Pitch calibration: a homography from the image to the pitch plane, in metres.

Mark the four crease corners (see config.CREASE_CORNERS_M) in one frame of the clip. Adding the two stump bases
gives five or six points, which is the only way to get a real error check: four points always fit exactly.
"""

from __future__ import annotations

import itertools
import json
from dataclasses import dataclass, field
from pathlib import Path

import cv2
import numpy as np

from .config import CREASE_CORNERS_M, DEFAULT_POINT_ORDER, EXTRA_POINTS_M, CalibrationConfig

Point = tuple[float, float]


class CalibrationError(ValueError):
    """The marked points cannot make a trustworthy pitch plane."""


@dataclass
class Calibration:
    image_points: list[Point]
    world_points: list[Point]
    homography: np.ndarray  # image pixels -> pitch metres
    image_size: tuple[int, int]  # (width, height) the points were marked at
    rms_m: float | None  # None with only four points: nothing to check against
    warnings: list[str] = field(default_factory=list)
    # Optional camera pose for exit speed. None until someone calibrates it. See netlab calibrate --camera-position.
    camera: dict | None = None
    camera_end: str = "behind_bowler"

    def to_pitch(self, pts: np.ndarray | list[Point]) -> np.ndarray:
        return apply_homography(self.homography, pts)

    def to_image(self, pts: np.ndarray | list[Point]) -> np.ndarray:
        return apply_homography(np.linalg.inv(self.homography), pts)

    def not_visible(self, width: int | None = None, height: int | None = None) -> list[int]:
        """Indexes of marked points that fall outside the frame."""
        w, h = (width or self.image_size[0]), (height or self.image_size[1])
        return [i for i, (x, y) in enumerate(self.image_points) if not (0 <= x <= w and 0 <= y <= h)]

    def scaled_to(self, width: int, height: int) -> Calibration:
        """The same calibration for a clip of another resolution, if it has the same shape."""
        w0, h0 = self.image_size
        if (w0, h0) == (width, height):
            return self
        if abs(w0 / h0 - width / height) > 0.01:
            raise CalibrationError(
                f"The calibration was made on a {w0}x{h0} frame but this clip is {width}x{height}. "
                "Calibrate again on a frame from this clip."
            )
        s = width / w0
        pts = [(x * s, y * s) for x, y in self.image_points]
        cam = None if self.camera is None else dict(self.camera)
        if cam is not None and "focal_px" in cam:
            cam["focal_px"] = float(cam["focal_px"]) * s
            cam["image_size"] = [width, height]
        return Calibration(pts, self.world_points, compute_homography(pts, self.world_points), (width, height), self.rms_m, self.warnings, cam, self.camera_end)


def apply_homography(h: np.ndarray, pts: np.ndarray | list[Point]) -> np.ndarray:
    a = np.asarray(pts, dtype=float).reshape(-1, 2)
    v = np.hstack([a, np.ones((len(a), 1))]) @ h.T
    return v[:, :2] / v[:, 2:3]


def compute_homography(image_pts: list[Point], world_pts: list[Point]) -> np.ndarray:
    if len(image_pts) != len(world_pts) or len(image_pts) < 4:
        raise CalibrationError("Mark at least four points.")
    # Fit metres -> pixels, so the error being minimised is the click error (pixels), then invert for pixels -> metres.
    h_wi, _ = cv2.findHomography(np.asarray(world_pts, float), np.asarray(image_pts, float), method=0)
    if h_wi is None or not np.all(np.isfinite(h_wi)) or abs(np.linalg.det(h_wi)) < 1e-12:
        raise CalibrationError("Those points do not make a pitch plane. Check none of them are in a line.")
    h = np.linalg.inv(h_wi)
    return h / h[2, 2]


def reprojection_rms_m(h: np.ndarray, image_pts: list[Point], world_pts: list[Point]) -> float:
    err = apply_homography(h, image_pts) - np.asarray(world_pts, float)
    return float(np.sqrt(np.mean(np.sum(err**2, axis=1))))


def _orient(a: Point, b: Point, c: Point) -> float:
    return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])


def calibrate(
    image_pts: list[Point],
    world_pts: list[Point],
    image_size: tuple[int, int],
    cfg: CalibrationConfig = CalibrationConfig(),  # noqa: B008
) -> Calibration:
    """Build and check a calibration. Raises CalibrationError for points that cannot be right."""
    if len(image_pts) != len(world_pts) or len(image_pts) < 4:
        raise CalibrationError("Mark at least four points.")
    w, h_px = image_size
    area = float(w * h_px)

    # No three points in a line (in the image or on the pitch)
    for i, j, k in itertools.combinations(range(len(image_pts)), 3):
        if abs(_orient(image_pts[i], image_pts[j], image_pts[k])) / 2 < cfg.min_triple_area_fraction * area:
            raise CalibrationError("Three of the marked points are almost in a line. Mark the four corners again.")

    # Swapped or mis-clicked points: every triple must turn the same way in the image as it does on the pitch
    signs = set()
    for i, j, k in itertools.combinations(range(len(image_pts)), 3):
        so, sw = _orient(image_pts[i], image_pts[j], image_pts[k]), _orient(world_pts[i], world_pts[j], world_pts[k])
        if abs(sw) < 1e-9:
            continue
        signs.add(np.sign(so) * np.sign(sw))
    if len(signs) > 1:
        raise CalibrationError("The marked points look swapped or mis-clicked. Mark them in the order shown.")

    homography = compute_homography(image_pts, world_pts)
    warnings: list[str] = []
    rms = None
    if len(image_pts) >= 5:
        rms = reprojection_rms_m(homography, image_pts, world_pts)
        # Judge the clicks in pixels, where the clicking error is. In metres the far end looks worse: one pixel there is 0.2 to 0.3 m.
        back = apply_homography(np.linalg.inv(homography), np.asarray(world_pts, float))
        rms_px = float(np.sqrt(np.mean(np.sum((back - np.asarray(image_pts, float)) ** 2, axis=1))))
        if rms_px > cfg.max_rms_px:
            raise CalibrationError(
                f"The points disagree by {rms_px:.1f} px on average (limit {cfg.max_rms_px:g} px). Mark them again, zoomed in."
            )
        if rms_px > cfg.warn_rms_px:
            warnings.append(f"Calibration clicks are a little loose ({rms_px:.1f} px). Zoom in and re-mark for a better result.")
    else:
        warnings.append("Only four points: the calibration cannot be checked. Add the two stump bases for a check.")

    cal = Calibration([(float(x), float(y)) for x, y in image_pts], [(float(x), float(y)) for x, y in world_pts], homography, (int(w), int(h_px)), rms, warnings)
    hidden = cal.not_visible()
    if hidden:
        warnings.append(f"{len(hidden)} marked point(s) are outside the frame.")
    return cal


def world_for(names: list[str]) -> list[Point]:
    table = {**CREASE_CORNERS_M, **EXTRA_POINTS_M}
    unknown = [n for n in names if n not in table]
    if unknown:
        raise CalibrationError(f"Unknown point name(s): {', '.join(unknown)}. Use {', '.join(table)}.")
    return [table[n] for n in names]


def save(cal: Calibration, path: str | Path) -> None:
    Path(path).write_text(
        json.dumps(
            {
                "image_points": cal.image_points,
                "world_points": cal.world_points,
                "homography": cal.homography.tolist(),
                "image_size": list(cal.image_size),
                "rms_m": cal.rms_m,
                "warnings": cal.warnings,
                "camera": cal.camera,
                "camera_end": cal.camera_end,
                "note": "Pitch metres: origin middle stump at the striker's end, y down the pitch, x positive to the off side of a right-hander.",
            },
            indent=2,
        )
    )


def load(path: str | Path) -> Calibration:
    d = json.loads(Path(path).read_text())
    return Calibration(
        [tuple(p) for p in d["image_points"]],
        [tuple(p) for p in d["world_points"]],
        np.asarray(d["homography"], float),
        (int(d["image_size"][0]), int(d["image_size"][1])),
        d.get("rms_m"),
        list(d.get("warnings", [])),
        d.get("camera"),
        d.get("camera_end", "behind_bowler"),
    )


def pick_points(frame_path: str | Path, names: list[str] | None = None) -> list[Point]:
    """Click the points on a frame, in order. Needs a screen; on a server pass --points instead."""
    names = names or DEFAULT_POINT_ORDER
    img = cv2.imread(str(frame_path))
    if img is None:
        raise CalibrationError(f"Could not open {frame_path}.")
    clicked: list[Point] = []
    win = "netlab calibrate (click each point, Esc to cancel)"

    def on_mouse(event, x, y, _flags, _param):
        if event == cv2.EVENT_LBUTTONDOWN and len(clicked) < len(names):
            clicked.append((float(x), float(y)))

    try:
        cv2.namedWindow(win)
    except cv2.error as e:  # headless build or no display
        raise CalibrationError("No screen available for clicking. Use --points 'x,y;x,y;x,y;x,y' instead.") from e
    cv2.setMouseCallback(win, on_mouse)
    while len(clicked) < len(names):
        view = img.copy()
        for i, (px, py) in enumerate(clicked):
            cv2.circle(view, (int(px), int(py)), 6, (0, 255, 255), -1)
            cv2.putText(view, names[i], (int(px) + 8, int(py) - 8), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 255), 2)
        cv2.putText(view, f"Click: {names[len(clicked)]}", (20, 40), cv2.FONT_HERSHEY_SIMPLEX, 1.0, (0, 255, 0), 2)
        cv2.imshow(win, view)
        if cv2.waitKey(30) == 27:
            cv2.destroyAllWindows()
            raise CalibrationError("Cancelled.")
    cv2.destroyAllWindows()
    return clicked
