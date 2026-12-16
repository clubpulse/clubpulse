"""The pose job contract, with the request shape the website really sends (see src/lib/net-lab/replay/pose-job.ts)."""

from __future__ import annotations

import json
import time
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from netlab import poseservice
from netlab.api import app
from netlab.pose import ModelUnavailable

KEY = "service-secret"
# the same file the website's own test builds its request against (src/__tests__/netlab-pose-job.test.ts)
JOB = json.loads((Path(__file__).parent / "fixtures" / "pose-job.json").read_text())
DOC = {"version": 1, "models": {"person": "rtmdet-person", "pose": "rtmpose-m"}, "fps": 30.0, "sourceFps": 60.0, "stride": 2, "width": 1920, "height": 1080, "frames": []}
AUTH = {"Authorization": f"Bearer {KEY}"}


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setenv("NETLAB_SERVICE_KEY", KEY)
    monkeypatch.delenv("NETLAB_CLIP_HOSTS", raising=False)
    monkeypatch.delenv("NETLAB_CALLBACK_HOSTS", raising=False)
    sent: list[tuple[str, dict, str]] = []

    def post(url, body, key):
        sent.append((url, body, key))
        return 200

    box = {"read": lambda clip: DOC}

    def fetch(url, dest):
        dest.write_bytes(b"x")

    poseservice._jobs = poseservice.Jobs(1, fetch=fetch, read=lambda c: box["read"](c), post=post, retry_wait=0.0)
    yield TestClient(app), sent, box
    poseservice._jobs = None


def wait(c, jid, until=("ready", "failed", "undelivered")):
    for _ in range(200):
        s = c.get(f"/v1/jobs/{jid}", headers=AUTH).json()
        if s["state"] in until:
            return s
        time.sleep(0.01)
    raise AssertionError("job did not finish")


def test_the_website_request_is_accepted_at_once_and_the_pose_is_posted_back(client):
    c, sent, _ = client
    r = c.post("/v1/pose", json=JOB, headers=AUTH)
    assert r.status_code == 202 and r.json()["state"] == "queued"
    assert wait(c, r.json()["jobId"])["state"] == "ready"
    url, body, key = sent[0]
    assert url == JOB["callbackUrl"] and key == KEY
    assert body == {"version": 1, "ballId": JOB["ballId"], "storagePath": JOB["storagePath"], "state": "ready", "pose": DOC, "reason": None}


def test_a_clip_with_nobody_in_it_is_reported_as_failed_with_a_reason(client):
    c, sent, box = client
    box["read"] = lambda clip: None
    jid = c.post("/v1/pose", json=JOB, headers=AUTH).json()["jobId"]
    assert wait(c, jid)["state"] == "failed"
    assert sent[0][1]["state"] == "failed" and sent[0][1]["pose"] is None and "No batter" in sent[0][1]["reason"]


def test_unusable_models_are_reported_clearly_not_as_an_empty_pose(client):
    c, sent, box = client

    def boom(clip):
        raise ModelUnavailable("rtmpose-m: hash mismatch")

    box["read"] = boom
    jid = c.post("/v1/pose", json=JOB, headers=AUTH).json()["jobId"]
    wait(c, jid)
    assert sent[0][1]["state"] == "failed" and "models are not set up" in sent[0][1]["reason"]


def test_the_same_ball_is_not_queued_twice_while_it_waits(client):
    c, _, box = client
    import threading
    gate = threading.Event()
    box["read"] = lambda clip: (gate.wait(2), DOC)[1]
    a = c.post("/v1/pose", json=JOB, headers=AUTH).json()["jobId"]
    b = c.post("/v1/pose", json=JOB, headers=AUTH).json()["jobId"]
    gate.set()
    assert a == b
    wait(c, a)


def test_only_the_website_may_ask(client, monkeypatch):
    c, _, _ = client
    assert c.post("/v1/pose", json=JOB).status_code == 401
    assert c.post("/v1/pose", json=JOB, headers={"Authorization": "Bearer nope"}).status_code == 401
    assert c.get("/v1/jobs/x").status_code == 401
    monkeypatch.delenv("NETLAB_SERVICE_KEY")
    assert c.post("/v1/pose", json=JOB, headers=AUTH).status_code == 503


@pytest.mark.parametrize("field,value", [
    ("playbackUrl", "http://abcd.supabase.co/x"), ("playbackUrl", "https://169.254.169.254/latest"), ("playbackUrl", "https://evil.example/x"),
    ("callbackUrl", "https://evil.example/api/net-lab/pose-callback"), ("callbackUrl", "http://www.shiftup.club/x"), ("callbackUrl", "https://www.shiftup.club.evil.example/x"),
])
def test_it_will_not_fetch_or_post_to_addresses_that_are_not_listed(client, field, value):
    c, _, _ = client
    assert c.post("/v1/pose", json={**JOB, field: value}, headers=AUTH).status_code == 422


def test_a_bad_request_shape_is_refused(client):
    c, _, _ = client
    assert c.post("/v1/pose", json={"storagePath": "a/b.mp4"}, headers=AUTH).status_code == 422
    assert c.post("/v1/pose", json={**JOB, "version": 2}, headers=AUTH).status_code == 422


def test_a_callback_that_keeps_failing_is_reported_as_undelivered(monkeypatch):
    monkeypatch.setenv("NETLAB_SERVICE_KEY", KEY)

    def post(url, body, key):
        raise OSError("down")

    j = poseservice.Jobs(1, fetch=lambda u, d: d.write_bytes(b"x"), read=lambda c: DOC, post=post, retry_wait=0.0)
    poseservice._jobs = j
    try:
        c = TestClient(app)
        jid = c.post("/v1/pose", json=JOB, headers=AUTH).json()["jobId"]
        assert wait(c, jid)["state"] == "undelivered"
    finally:
        poseservice._jobs = None
