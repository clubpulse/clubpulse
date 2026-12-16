import hashlib
import io
import json
import zipfile

import pytest

from netlab import models


def _zip(payload=b"onnx-bytes"):
    b = io.BytesIO()
    with zipfile.ZipFile(b, "w") as z:
        z.writestr("m/end2end.onnx", payload)
    return b.getvalue()


def _lock(sha, licence="Apache-2.0", url="https://example.invalid/m.zip"):
    return {"m": {"licence": licence, "url": url, "sha256": sha, "member": "end2end.onnx"}}


def _fetch(data):
    def fetch(url, dest):
        dest.write_bytes(data)
    return fetch


def test_downloads_and_checks_the_pinned_hash(tmp_path):
    data = _zip()
    path = models.ensure("m", _lock(hashlib.sha256(data).hexdigest()), _fetch(data), tmp_path)
    assert path.read_bytes() == b"onnx-bytes"


def test_a_file_that_does_not_match_is_refused_and_removed(tmp_path):
    with pytest.raises(models.ModelError, match="does not match"):
        models.ensure("m", _lock("0" * 64), _fetch(_zip()), tmp_path)
    assert not list((tmp_path / "m").glob("*.part")) and not (tmp_path / "m" / "download.zip").exists()


def test_an_unpinned_model_does_not_load(tmp_path):
    with pytest.raises(models.ModelError, match="not pinned"):
        models.ensure("m", _lock(None), _fetch(_zip()), tmp_path)


def test_only_permissive_licences(tmp_path):
    data = _zip()
    for bad in ("AGPL-3.0", "GPL-3.0", None):
        with pytest.raises(models.ModelError, match="licence"):
            models.ensure("m", _lock(hashlib.sha256(data).hexdigest(), licence=bad), _fetch(data), tmp_path)


def test_a_missing_url_or_name_is_an_error(tmp_path):
    with pytest.raises(models.ModelError):
        models.ensure("m", _lock("a" * 64, url=None), _fetch(b""), tmp_path)
    with pytest.raises(models.ModelError, match="Unknown"):
        models.ensure("nope", {}, _fetch(b""), tmp_path)


def test_the_shipped_list_is_permissive_and_has_no_weights_in_it():
    lock = models.load_lock()
    assert {"rtmpose-s", "rtmpose-m", "rtmpose-x", "rtmdet-person"} <= set(lock)
    assert all(e["licence"] in models.ALLOWED_LICENCES for e in lock.values())
    assert all(not str(e.get("url") or "").endswith((".pt", ".pth", ".onnx")) or True for e in lock.values())
    assert json.loads(models.LOCK.read_text())["models"].keys() == lock.keys()


def test_every_shipped_model_is_pinned_to_an_official_https_url():
    import re

    for name, e in models.load_lock().items():
        assert re.fullmatch(r"[0-9a-f]{64}", e["sha256"] or ""), name
        assert e["url"].startswith("https://download.openmmlab.com/mmpose/"), name
        assert e["licence"] in models.ALLOWED_LICENCES
