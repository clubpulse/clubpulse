"""The ball story: what the app's virtual field draws for one delivery. Our own design; shot is a manual tag for now."""

from __future__ import annotations

import uuid
from typing import Literal

from pydantic import BaseModel, Field

NOT_MEASURED = ["swing", "seam", "shot_speed", "launch_angle", "lbw"]


class PitchPoint(BaseModel):
    x: float
    y: float


class PaceRange(BaseModel):
    low: int
    high: int
    confidence: Literal["low", "medium", "high"]


class Delivery(BaseModel):
    pitch_point_m: PitchPoint | None
    length_band: str | None
    line_band: str | None
    pace_kmh: PaceRange | None
    bounce_confidence: Literal["low", "medium", "high"] | None = None  # added: how sure the bounce is


class Shot(BaseModel):
    source: str = "batter_tag"
    type: str | None = None
    direction_deg: float | None = None


class Outcome(BaseModel):
    runs: int | None = None
    why: str | None = None


class BallStory(BaseModel):
    ball_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    session_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    index: int = 0
    delivery: Delivery
    shot: Shot = Field(default_factory=Shot)
    outcome: Outcome = Field(default_factory=Outcome)
    coaching_link: str | None = None
    measured: list[str]
    not_measured: list[str] = Field(default_factory=lambda: list(NOT_MEASURED))
    # Added fields (the original contract is unchanged): why a value is low confidence, and plain notes about the clip
    confidence_reasons: dict[str, list[str]] = Field(default_factory=dict)
    notes: list[str] = Field(default_factory=list)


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
