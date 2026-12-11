"""Calibration hook for a real net.

`netlab tune --init tuning.json` writes a file of every number a coach may want to change:
length bands, the pace assumptions, the strike window, and the standard ground used for simulated runs.
`netlab analyse --tune tuning.json` applies it. The camera pose is separate and lives on the calibration
(`netlab calibrate --camera-position ...`).

This file never reads a clip. Real footage stays on the machine that filmed it.
"""

from __future__ import annotations

import json
from dataclasses import asdict, dataclass, fields
from pathlib import Path

from .config import (
    LENGTH_BANDS,
    BounceConfig,
    LengthBands,
    PaceAssumptions,
    ShotConfig,
    SimulationConfig,
)


@dataclass
class Tuning:
    pace: PaceAssumptions
    bounce: BounceConfig
    shot: ShotConfig
    simulation: SimulationConfig
    length_bands: dict[str, LengthBands] | None = None


def _overlay(cls, data: dict | None):
    if not data:
        return cls()
    known = {f.name for f in fields(cls)}
    unknown = sorted(set(data) - known)
    if unknown:
        raise ValueError(f"Unknown {cls.__name__} field(s): {', '.join(unknown)}")
    return cls(**{k: data[k] for k in data})


def template_dict() -> dict:
    """Defaults, so a coach can see every knob. Keys starting with '_' are ignored on load."""
    return {
        "_comment": (
            "Edit this for one net, then pass it with netlab analyse --tune. "
            "Film your own clips. Do not use private YouTube footage or any under-18 footage. "
            "The camera pose goes on the calibration, not in this file."
        ),
        "length_bands": {name: asdict(bands) for name, bands in LENGTH_BANDS.items()},
        "pace": asdict(PaceAssumptions()),
        "bounce": asdict(BounceConfig()),
        "shot": asdict(ShotConfig()),
        "simulation": asdict(SimulationConfig()),
    }


def load_tuning(path: str | Path) -> Tuning:
    raw = json.loads(Path(path).read_text())
    if not isinstance(raw, dict):
        raise ValueError("A tuning file has to be a JSON object.")
    unknown = sorted(k for k in raw if not k.startswith("_") and k not in {"length_bands", "pace", "bounce", "shot", "simulation"})
    if unknown:
        raise ValueError(f"Unknown tuning section(s): {', '.join(unknown)}")
    bands = None
    if "length_bands" in raw:
        bands = {}
        for name, body in raw["length_bands"].items():
            if name not in LENGTH_BANDS:
                raise ValueError(f"Unknown length band set '{name}'. Use pace or spin.")
            bands[name] = _overlay(LengthBands, body)
    return Tuning(
        pace=_overlay(PaceAssumptions, raw.get("pace")),
        bounce=_overlay(BounceConfig, raw.get("bounce")),
        shot=_overlay(ShotConfig, raw.get("shot")),
        simulation=_overlay(SimulationConfig, raw.get("simulation")),
        length_bands=bands,
    )


def write_template(path: str | Path) -> None:
    Path(path).write_text(json.dumps(template_dict(), indent=2) + "\n")
