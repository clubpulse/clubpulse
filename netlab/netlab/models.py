"""Model files: fetched from their official release URL, checked against a pinned SHA-256, never committed.

`models.json` lists each model with its licence, official URL and pinned hash. A model with no pinned hash does not load, so a changed or
tampered file cannot be used by accident. `tools/pin_models.py` writes the hashes once, from a machine that can reach the host.
"""

from __future__ import annotations

import hashlib
import json
import os
import shutil
import urllib.request
import zipfile
from collections.abc import Callable
from pathlib import Path

LOCK = Path(__file__).with_name("models.json")
ALLOWED_LICENCES = {"Apache-2.0", "MIT", "BSD-3-Clause", "BSD-2-Clause"}


class ModelError(RuntimeError):
    pass


def load_lock(path: Path = LOCK) -> dict:
    return json.loads(path.read_text())["models"]


def model_dir() -> Path:
    return Path(os.environ.get("NETLAB_MODEL_DIR") or Path.home() / ".cache" / "shiftup-netlab")


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def _download(url: str, dest: Path) -> None:
    with urllib.request.urlopen(url, timeout=120) as r, dest.open("wb") as f:  # noqa: S310 - https URL from the pinned list
        shutil.copyfileobj(r, f)


def ensure(name: str, lock: dict | None = None, fetch: Callable[[str, Path], None] = _download, root: Path | None = None) -> Path:
    """The path of the model's ONNX file, downloaded and verified when needed. Raises ModelError for anything that is not pinned and clean."""
    lock = load_lock() if lock is None else lock
    entry = lock.get(name)
    if entry is None:
        raise ModelError(f"Unknown model '{name}'.")
    if entry.get("licence") not in ALLOWED_LICENCES:
        raise ModelError(f"{name} has licence {entry.get('licence')!r}; only Apache-2.0, MIT or BSD models may be used.")
    pinned = entry.get("sha256")
    if not pinned:
        raise ModelError(f"{name} is not pinned yet. Run tools/pin_models.py, check the hash and commit models.json.")
    if not entry.get("url"):
        raise ModelError(f"{name} has no official download URL recorded. See models.json.")
    out_dir = (root or model_dir()) / name
    member = entry.get("member", "end2end.onnx")
    onnx = out_dir / member
    archive = out_dir / "download.zip"
    # the archive is what the hash covers; the extracted file is re-extracted whenever the archive has to be checked again
    if onnx.is_file() and archive.is_file() and sha256_file(archive) == pinned:
        return onnx
    out_dir.mkdir(parents=True, exist_ok=True)
    tmp = archive.with_suffix(".part")
    fetch(entry["url"], tmp)
    got = sha256_file(tmp)
    if got != pinned:
        tmp.unlink(missing_ok=True)
        raise ModelError(f"{name}: the downloaded file does not match its pinned hash (got {got[:12]}..., expected {pinned[:12]}...). Not used.")
    tmp.replace(archive)
    with zipfile.ZipFile(archive) as z:
        names = [n for n in z.namelist() if n.endswith(member)]
        if len(names) != 1 or names[0].startswith(("/", "..")) or ".." in names[0].split("/"):
            raise ModelError(f"{name}: the archive does not hold exactly one {member}.")
        onnx.write_bytes(z.read(names[0]))
    return onnx
