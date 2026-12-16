"""The batter's 2D pose for one clip: RTMDet finds the people, RTMPose reads 17 keypoints on the batter. Server side only.

Models: RTMDet (person) and RTMPose (COCO 17 keypoints), both Apache-2.0, run with ONNX Runtime through rtmlib (Apache-2.0).
No MediaPipe, no Ultralytics, no SMPL. Weights are fetched and hash-checked by `models.py`; none is committed.

Repeatable: the same video gives byte-identical output.
  * frames are sampled by a fixed rule (every `stride`-th frame, `stride = round(fps / 30)`, at most 600), never by a clock or at random
  * inference is the same ONNX graph on one CPU thread, sequential, deterministic compute, no augmentation, no test-time flips
  * decoding is plain argmax; the output is rounded to fixed decimals and written with sorted keys

Who the batter is is decided across the clip, not on its first frame: people are found in a dozen frames spread through it, followed from sample to
sample, and the one who is a whole standing person (shoulders, hips and legs read) who moves is the batter. A poster face or any head-only box near the
top edge, or a person who never moves, is not. He is then followed from frame to frame (overlap with his last box), so other people in the nets are
ignored. When he is lost for a moment the frame has no pose; it is never filled in. Lost, or only weakly read, for more than half a second: the lock
is dropped and the whole frame is searched again. Far clips (the batter 25 yards away is a small figure) are searched in an enlarged crop around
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
LOST_FULL_SEARCH = 15     # sampled frames (0.5 s) lost or weakly read before the lock is dropped and the whole frame is searched
PREPASS_FRAMES = 12       # frames spread through the clip that are looked at to decide who the batter is
MIN_ASPECT = 1.1          # a person's box is taller than wide; a head-only box is about square
TOP_EDGE = 0.06           # a small box touching the top this much of the picture is a poster or a sign, not a batter
TOP_EDGE_MAX_H = 0.25     # ...small meaning shorter than this share of the picture
TORSO_JOINTS = (5, 6, 11, 12)
LEG_JOINTS = (13, 14, 15, 16)
MOVE_FULL = 0.6           # a batter has moved about this many body heights over the clip; a figure that has not is scored down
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


def pick_batter(people: list[Box], previous: Box | None, hint: tuple[float, float] | None, size: tuple[int, int], anchor: Box | None = None, ok: Callable[[Box], bool] | None = None) -> Box | None:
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
    ordered = [b for b in ordered if plausible_person(b, size)] or ordered
    if hint is not None:
        ranked = sorted(ordered, key=lambda b: (((b[0] + b[2]) / 2 - hint[0]) ** 2 + ((b[1] + b[3]) / 2 - hint[1]) ** 2))
    else:
        def score(b: Box) -> float:
            cx = (b[0] + b[2]) / 2
            return (b[2] - b[0]) * (b[3] - b[1]) * (1.0 - abs(cx - w / 2) / w)
        ranked = sorted(ordered, key=lambda b: -score(b))
    if ok is not None:
        # a whole person first; when nobody reads as one (legs out of the picture) the best by the old rule
        for b in ranked:
            if ok(b):
                return b
    return ranked[0]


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


def plausible_person(box: Box, size: tuple[int, int]) -> bool:
    """False for a box that cannot be a standing person: about square or wider (a face, a head and shoulders), or small and against the top edge
    (a poster, a sign)."""
    w, h = size
    bw, bh = box[2] - box[0], box[3] - box[1]
    if bw <= 0 or bh <= 0 or bh / bw < MIN_ASPECT:
        return False
    return not (box[1] <= TOP_EDGE * h and bh < TOP_EDGE_MAX_H * h)


def full_body(conf: np.ndarray) -> bool:
    """A whole person was read: three of the shoulders and hips, and two of the knees and ankles. A face alone never is."""
    good = conf >= TRACK_SCORE
    return int(good[list(TORSO_JOINTS)].sum()) >= 3 and int(good[list(LEG_JOINTS)].sum()) >= 2


def _centre(b: Box) -> tuple[float, float]:
    return (b[0] + b[2]) / 2, (b[1] + b[3]) / 2


def build_tracks(samples: list[tuple[int, list[Box]]]) -> list[list[tuple[int, Box]]]:
    """Join the people found in the sampled frames into tracks, in frame order. A person joins the track whose last box he overlaps, or sits within
    a body height of; each track takes one person per frame. Deterministic: people are taken in a fixed order."""
    tracks: list[list[tuple[int, Box]]] = []
    for idx, people in samples:
        taken: set[int] = set()
        for b in sorted(people, key=lambda q: (q[0], q[1], q[2], q[3])):
            best, best_d = None, 1e18
            cx, cy = _centre(b)
            for k, tr in enumerate(tracks):
                if k in taken or tr[-1][0] == idx:
                    continue
                last = tr[-1][1]
                lh = max(1.0, last[3] - last[1])
                lx, ly = _centre(last)
                d = (((cx - lx) ** 2 + (cy - ly) ** 2) ** 0.5) / lh
                if (iou(b, last) >= 0.2 or d <= 1.0) and d < best_d:
                    best, best_d = k, d
            if best is None:
                tracks.append([(idx, b)])
            else:
                tracks[best].append((idx, b))
                taken.add(best)
    return tracks


def _track_facts(track: list[tuple[int, Box]], size: tuple[int, int]) -> tuple[float, float, float, float]:
    """(median height, how far it moved in body heights, median box area, how near the middle: 0 to 1)."""
    w, _ = size
    hs = [b[3] - b[1] for _, b in track]
    med_h = float(np.median(hs))
    cs = [_centre(b) for _, b in track]
    travel = sum(((cs[i][0] - cs[i - 1][0]) ** 2 + (cs[i][1] - cs[i - 1][1]) ** 2) ** 0.5 + abs(hs[i] - hs[i - 1]) for i in range(1, len(cs)))
    area = float(np.median([(b[2] - b[0]) * (b[3] - b[1]) for _, b in track]))
    centre_f = 1.0 - min(1.0, abs(float(np.median([c[0] for c in cs])) - w / 2) / w)
    return med_h, travel / max(1.0, med_h), area, centre_f


def _near_hint(track: list[tuple[int, Box]], hint: tuple[float, float]) -> bool:
    return any(b[0] - 0.5 * (b[2] - b[0]) <= hint[0] <= b[2] + 0.5 * (b[2] - b[0]) and b[1] - 0.25 * (b[3] - b[1]) <= hint[1] <= b[3] + 0.25 * (b[3] - b[1]) for _, b in track)


def track_score(track: list[tuple[int, Box]], full: list[bool], size: tuple[int, int], n_samples: int, hint: tuple[float, float] | None = None) -> float:
    """How likely a track is the batter: seen often, a whole person (not a face), moving, a fair size, and near the middle. 0 means not him."""
    _, h = size
    if not track or n_samples <= 0:
        return 0.0
    full_frac = sum(full) / len(full) if full else 0.0
    if full_frac <= 0.0:
        return 0.0
    med_h, travel, _, centre_f = _track_facts(track, size)
    moved = min(1.0, travel / MOVE_FULL)
    size_f = min(1.0, med_h / (0.5 * h)) ** 0.5
    score = (0.3 + 0.7 * len(track) / n_samples) * (0.25 + 0.75 * moved) * (0.2 + 0.8 * full_frac) * (0.3 + 0.7 * size_f) * (0.5 + 0.5 * centre_f)
    return score * 1.5 if hint is not None and _near_hint(track, hint) else score


def choose_track(tracks: list[list[tuple[int, Box]]], fulls: list[list[bool]], size: tuple[int, int], n_samples: int, hint: tuple[float, float] | None = None) -> list[tuple[int, Box]] | None:
    """The batter's track: the best scoring one, or None when nobody scores (then the first frames decide, as before). Ties go to the earlier track.
    When nobody in the clip moves, movement cannot tell people apart, so the biggest whole person nearest the middle is the batter, as the first
    frame would have picked."""
    scored = [(tr, fl) for tr, fl in zip(tracks, fulls, strict=True) if tr and sum(fl) > 0]
    if not scored:
        return None
    if all(_track_facts(tr, size)[1] < MOVE_FULL / 3 for tr, _ in scored):
        best = max(scored, key=lambda t: _track_facts(t[0], size)[2] * _track_facts(t[0], size)[3])
        return best[0]
    best, best_s = None, 0.0
    for tr, fl in scored:
        sc = track_score(tr, fl, size, n_samples, hint)
        if sc > best_s:
            best, best_s = tr, sc
    return best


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


def _all_people(frame: np.ndarray, backend: Backend, size: tuple[int, int]) -> list[Box]:
    """Everybody the detector finds: the whole picture first, and when nobody is big enough, four overlapping enlarged tiles (a far batter)."""
    w, h = size
    people = backend.people(frame)
    if not people:
        tw, th = int(w * 0.6), int(h * 0.6)
        for y0 in (0, h - th):
            for x0 in (0, w - tw):
                people = _people_in(frame, backend, (x0, y0, x0 + tw, y0 + th))
                if people:
                    return people
    return people


def find_batter_track(clip: Path | str, backend: Backend, indices: list[int], size: tuple[int, int], hint: tuple[float, float] | None = None) -> list[tuple[int, Box]] | None:
    """Decide who the batter is from `PREPASS_FRAMES` frames spread evenly through the clip, not from its first frame. None when nobody is read as
    a whole person, so the caller falls back to following the first sighting. Deterministic: the same frames are always the ones looked at."""
    if not indices:
        return None
    picks = sorted({indices[int(round(k * (len(indices) - 1) / max(1, PREPASS_FRAMES - 1)))] for k in range(min(PREPASS_FRAMES, len(indices)))})
    want = set(picks)
    cap = cv2.VideoCapture(str(clip))
    samples: list[tuple[int, list[Box]]] = []
    flags: dict[tuple[int, Box], bool] = {}
    try:
        i = -1
        while len(samples) < len(picks):
            ok, frame = cap.read()
            if not ok:
                break
            i += 1
            if i not in want:
                continue
            people = [b for b in _all_people(frame, backend, size) if plausible_person(b, size)]
            for b in people:
                flags[(i, b)] = full_body(backend.keypoints(frame, b)[1])
            samples.append((i, people))
    finally:
        cap.release()
    tracks = build_tracks(samples)
    fulls = [[flags[(idx, b)] for idx, b in tr] for tr in tracks]
    best = choose_track(tracks, fulls, size, len(samples), hint)
    # The ball's first sighting says where the batter was at that moment. A track that was never near it is not trusted over it: the
    # first-sighting search around the ball (which can see a small far figure) decides, as it always did.
    if best is not None and hint is not None and not _near_hint(best, hint):
        return None
    return best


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
        track = find_batter_track(clip, chosen, sorted(wanted), (w, h), hint_px) if wanted else None
        out: list[FramePose] = []
        prev: Box | None = None       # the box used for the next frame
        anchor: Box | None = track[0][1] if track else None     # the last box the detector gave for him; at first, where the batter track starts
        weak = 0                      # sampled frames in a row without a whole person read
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
                found = _find(frame, chosen, prev, hint_px if not out and track is None else None, (w, h), anchor if lost <= LOST_FULL_SEARCH else None, _whole(chosen, frame))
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
                found = _find(frame, chosen, None, None, (w, h), anchor if lost <= LOST_FULL_SEARCH else None, _whole(chosen, frame))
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
            weak = 0 if full_body(conf) else weak + 1
            prev = box_from_keypoints(pts, conf, anchor)
            if weak > LOST_FULL_SEARCH:
                # more than half a second without a whole person in the box: it is on the wrong thing. Drop the lock and search the whole picture.
                prev, anchor, weak, since_detect = None, None, 0, DETECT_EVERY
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


def _whole(backend: Backend, frame: np.ndarray) -> Callable[[Box], bool]:
    return lambda b: full_body(backend.keypoints(frame, b)[1])


def _find(frame: np.ndarray, backend: Backend, prev: Box | None, hint: tuple[float, float] | None, size: tuple[int, int], anchor: Box | None = None, ok: Callable[[Box], bool] | None = None) -> Box | None:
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
            hit = pick_batter(_people_in(frame, backend, win), None, hint, size, None, ok)
            if hit is not None:
                return hit
    # nobody at full size: a small far figure is looked for in four overlapping tiles, each enlarged, in a fixed order
    people = _all_people(frame, backend, size) if prev is None else backend.people(frame)
    return pick_batter(people, prev, hint, size, anchor, ok)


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
