"""The ball story: what the app stores for one delivery. Schema `net_lab_balls.v1`.

Bowling fields keep the draft contract (pitch point, line, length, pace range, and what was not measured).
Pace now also carries mph. The pitch point carries pitch-map coordinates.
A tracked strike fills shot speed, launch angle and the wagon wheel, and projects simulated runs.
"""

from __future__ import annotations

import uuid
from typing import Literal

from pydantic import BaseModel, Field, model_validator

from .config import KMH_TO_MPH
from .metrics import kmh_to_mph, line_name, pitch_map_norm

SCHEMA_VERSION = "net_lab_balls.v1"
NOT_MEASURED = ["swing", "seam", "shot_speed", "launch_angle", "lbw"]


class PitchPoint(BaseModel):
    x: float
    y: float
    x_norm: float | None = None
    y_norm: float | None = None

    @model_validator(mode="after")
    def fill_pitch_map(self):
        if self.x_norm is None or self.y_norm is None:
            nx, ny = pitch_map_norm(self.x, self.y)
            self.x_norm = round(nx, 4)
            self.y_norm = round(ny, 4)
        return self


PACE_METHOD_VERSION = "net_lab_pace.v1"


class PaceCalibration(BaseModel):
    """What the pitch calibration behind a pace range looked like. Recorded, never used to change the range."""

    points: int
    rms_m: float | None = None  # None with only four points: nothing to check against
    camera_end: str | None = None


class PaceRange(BaseModel):
    low: int
    high: int
    confidence: Literal["low", "medium", "high"]
    low_mph: int | None = None
    high_mph: int | None = None
    # Added in net_lab_pace.v1. All optional, so older stories and readers are unaffected.
    mid: float | None = None  # the central estimate the range was built around
    kind: Literal["release"] = "release"  # speed at an ASSUMED release point, from first detection to bounce
    reference: str = "assumed_release_point"
    calibration: PaceCalibration | None = None
    validation: Literal["not_validated", "radar_validated"] = "not_validated"
    method_version: str = PACE_METHOD_VERSION

    @model_validator(mode="after")
    def fill_mph(self):
        if self.low_mph is None:
            self.low_mph = kmh_to_mph(self.low)
        if self.high_mph is None:
            self.high_mph = kmh_to_mph(self.high)
        return self


class SpeedRange(BaseModel):
    """A shot-speed range. km/h fields match the pace range; mph is the same range converted."""

    low: int
    high: int
    mid: float
    low_mph: int
    high_mph: int
    mid_mph: float
    confidence: Literal["low", "medium", "high"]


class Delivery(BaseModel):
    pitch_point_m: PitchPoint | None
    length_band: str | None
    line_band: str | None
    pace_kmh: PaceRange | None
    bounce_confidence: Literal["low", "medium", "high"] | None = None
    line: str | None = None  # coach words: wide off, off, middle, leg, down leg

    @model_validator(mode="after")
    def fill_line_name(self):
        if self.line is None and self.line_band:
            self.line = line_name(self.line_band)
        return self


class PixelSample(BaseModel):
    frame: int
    x_px: float
    y_px: float
    detected: bool


class Shot(BaseModel):
    source: str = "batter_tag"
    type: str | None = None
    direction_deg: float | None = None  # wagon angle; kept from the original contract
    handedness: Literal["RHB", "LHB"] = "RHB"
    camera_end: Literal["behind_bowler", "behind_batter"] = "behind_bowler"
    contact_frame: float | None = None
    exit_speed: SpeedRange | None = None
    launch_angle_deg: float | None = None
    wagon_angle_deg: float | None = None
    wagon_direction: str | None = None


class Outcome(BaseModel):
    runs: int | None = None
    why: str | None = None
    projected: bool = False
    simulated: bool = False


class BallStory(BaseModel):
    schema_version: str = SCHEMA_VERSION
    ball_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    session_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    index: int = 0
    delivery: Delivery
    shot: Shot = Field(default_factory=Shot)
    outcome: Outcome = Field(default_factory=Outcome)
    coaching_link: str | None = None
    measured: list[str]
    not_measured: list[str] = Field(default_factory=lambda: list(NOT_MEASURED))
    confidence_reasons: dict[str, list[str]] = Field(default_factory=dict)
    notes: list[str] = Field(default_factory=list)
    track: list[PixelSample] = Field(default_factory=list)
    exit_track: list[PixelSample] = Field(default_factory=list)
    detector: str | None = None


def build_story(
    pitch_point: tuple[float, float] | None,
    length: str | None,
    line: str | None,
    pace: tuple[int, int, str] | None,
    session_id: str | None = None,
    index: int = 0,
    bounce_confidence: str | None = None,
    confidence_reasons: dict[str, list[str]] | None = None,
    notes: list[str] | None = None,
) -> BallStory:
    measured, missing = [], []
    for name, ok in (("pitch_point", pitch_point), ("length_band", length), ("line_band", line), ("pace_range", pace)):
        (measured if ok is not None else missing).append(name)
    return BallStory(
        session_id=session_id or str(uuid.uuid4()),
        index=index,
        delivery=Delivery(
            pitch_point_m=PitchPoint(x=round(pitch_point[0], 2), y=round(pitch_point[1], 2)) if pitch_point else None,
            length_band=length,
            line_band=line,
            pace_kmh=PaceRange(low=pace[0], high=pace[1], confidence=pace[2]) if pace else None,  # type: ignore[arg-type]
            bounce_confidence=bounce_confidence,  # type: ignore[arg-type]
        ),
        measured=measured,
        not_measured=NOT_MEASURED + missing,
        confidence_reasons=confidence_reasons or {},
        notes=notes or [],
    )


def speed_range(low_kmh: int, high_kmh: int, mid_kmh: float, confidence: str) -> SpeedRange:
    return SpeedRange(
        low=low_kmh, high=high_kmh, mid=round(mid_kmh, 1),
        low_mph=kmh_to_mph(low_kmh), high_mph=kmh_to_mph(high_kmh), mid_mph=round(mid_kmh * KMH_TO_MPH, 1),
        confidence=confidence,  # type: ignore[arg-type]
    )


def with_shot(
    story: BallStory,
    *,
    contact_frame: float,
    exit_speed: SpeedRange | None,
    launch_deg: float | None,
    wagon_deg: float | None,
    wagon_direction: str | None,
    handedness: str,
    camera_end: str,
    runs: int | None,
    why: str | None,
    track: list[PixelSample],
    exit_track: list[PixelSample],
    notes: list[str],
    reasons: dict[str, list[str]],
    detector: str | None,
) -> BallStory:
    """Fill the strike fields. Shot speed and launch angle leave `not_measured` only when they were actually fit."""
    measured = list(story.measured)
    missing = list(story.not_measured)

    def take(name: str, present: bool) -> None:
        if present:
            if name in missing:
                missing.remove(name)
            if name not in measured:
                measured.append(name)
        elif name not in missing and name not in measured:
            missing.append(name)

    take("shot_speed", exit_speed is not None)
    take("launch_angle", launch_deg is not None)
    take("wagon_angle", wagon_deg is not None)
    take("simulated_runs", runs is not None)
    shot = Shot(
        source="tracker",
        direction_deg=None if wagon_deg is None else round(wagon_deg, 1),
        handedness=handedness,  # type: ignore[arg-type]
        camera_end=camera_end,  # type: ignore[arg-type]
        contact_frame=round(contact_frame, 2),
        exit_speed=exit_speed,
        launch_angle_deg=None if launch_deg is None else round(launch_deg, 1),
        wagon_angle_deg=None if wagon_deg is None else round(wagon_deg, 1),
        wagon_direction=wagon_direction,
    )
    simulated = runs is not None
    outcome = Outcome(runs=runs, why=why, projected=simulated, simulated=simulated)
    extra_notes = [n for n in notes if n not in story.notes]
    return story.model_copy(update={
        "shot": shot,
        "outcome": outcome,
        "measured": measured,
        "not_measured": missing,
        "notes": list(story.notes) + extra_notes,
        "confidence_reasons": {**story.confidence_reasons, **reasons},
        "track": track,
        "exit_track": exit_track,
        "detector": detector if detector is not None else story.detector,
    })


def to_net_lab_ball(story: BallStory) -> dict:
    """Flat row for the `net_lab_balls` table. The nested story JSON is the same delivery, written out for a column insert."""
    d, shot, pace, pp = story.delivery, story.shot, story.delivery.pace_kmh, story.delivery.pitch_point_m
    es = shot.exit_speed
    return {
        "schema_version": story.schema_version,
        "ball_id": story.ball_id,
        "session_id": story.session_id,
        "ball_index": story.index,
        "pitch_x_m": None if pp is None else pp.x,
        "pitch_y_m": None if pp is None else pp.y,
        "pitch_x_norm": None if pp is None else pp.x_norm,
        "pitch_y_norm": None if pp is None else pp.y_norm,
        "line_band": d.line_band,
        "line": d.line,
        "length_band": d.length_band,
        "pace_kmh_low": None if pace is None else pace.low,
        "pace_kmh_high": None if pace is None else pace.high,
        "pace_mph_low": None if pace is None else pace.low_mph,
        "pace_mph_high": None if pace is None else pace.high_mph,
        "pace_confidence": None if pace is None else pace.confidence,
        "bounce_confidence": d.bounce_confidence,
        "contact_frame": shot.contact_frame,
        "shot_speed_kmh_low": None if es is None else es.low,
        "shot_speed_kmh_high": None if es is None else es.high,
        "shot_speed_kmh_mid": None if es is None else es.mid,
        "shot_speed_mph_low": None if es is None else es.low_mph,
        "shot_speed_mph_high": None if es is None else es.high_mph,
        "shot_speed_mph_mid": None if es is None else es.mid_mph,
        "shot_speed_confidence": None if es is None else es.confidence,
        "launch_angle_deg": shot.launch_angle_deg,
        "wagon_angle_deg": shot.wagon_angle_deg,
        "wagon_direction": shot.wagon_direction,
        "handedness": shot.handedness,
        "camera_end": shot.camera_end,
        "simulated_runs": story.outcome.runs,
        "projected": story.outcome.projected,
        "simulated": story.outcome.simulated,
        "projection_why": story.outcome.why,
        "measured": story.measured,
        "not_measured": story.not_measured,
        "confidence_reasons": story.confidence_reasons,
        "notes": story.notes,
        "track": [p.model_dump() for p in story.track],
        "exit_track": [p.model_dump() for p in story.exit_track],
        "detector": story.detector,
    }


def tracker_pace(story: BallStory) -> dict | None:
    """The `pace` object of the website's tracker contract (v2), from a ball story. camelCase, as the website reads it.

    None when the story has no pace range. Nothing is computed here: every value is copied from the range the estimator already made.
    """
    p = story.delivery.pace_kmh
    if p is None:
        return None
    cal = p.calibration
    return {
        "kind": p.kind,
        "lowKph": p.low,
        "highKph": p.high,
        "midKph": p.mid,
        "confidence": p.confidence,
        "reference": p.reference,
        "calibration": None if cal is None else {"points": cal.points, "rmsM": cal.rms_m, "cameraEnd": cal.camera_end},
        "validation": p.validation,
        "methodVersion": p.method_version,
    }
