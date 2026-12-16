"""Download each model from its official URL and write its SHA-256 into netlab/models.json.

Run this once on a machine that can reach the host, read the hashes, and commit the file. Weights themselves are never committed.

    python tools/pin_models.py            # every model that has a URL and no hash yet
    python tools/pin_models.py rtmpose-m  # just this one
"""

from __future__ import annotations

import json
import sys
import tempfile
from pathlib import Path

from netlab import models


def main(argv: list[str]) -> int:
    doc = json.loads(models.LOCK.read_text())
    wanted = argv or [n for n, e in doc["models"].items() if e.get("url") and not e.get("sha256")]
    for name in wanted:
        e = doc["models"][name]
        if not e.get("url"):
            print(f"{name}: no URL recorded, skipped")
            continue
        with tempfile.TemporaryDirectory() as tmp:
            dest = Path(tmp) / "f.zip"
            models._download(e["url"], dest)
            e["sha256"] = models.sha256_file(dest)
            print(f"{name}: {e['sha256']}  ({dest.stat().st_size} bytes)")
    models.LOCK.write_text(json.dumps(doc, indent=2) + "\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
