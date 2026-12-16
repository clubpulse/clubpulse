"""The pose job the website calls: POST /v1/pose answers at once, the clip is read in the background, and the result is posted back.

Why a job: reading a whole clip takes minutes on a CPU server, far longer than the website may wait for a request. The website sends

    POST /v1/pose            Authorization: Bearer <NETLAB_SERVICE_KEY>   (the same secret the website holds as NET_LAB_TRACKER_KEY)
    { "version": 1, "ballId": "<uuid>", "storagePath": "<user>/<session>/<ball>.mp4",
      "playbackUrl": "<short-lived signed https URL of the clip>",
      "callbackUrl": "https://www.shiftup.club/api/net-lab/pose-callback" }
    -> 202 { "jobId": "...", "state": "queued" | "running" }

and later this service posts, with the same bearer key,

    POST <callbackUrl>   { "version": 1, "ballId", "storagePath", "state": "ready" | "failed", "pose": { ... } | null, "reason": string | null }

The service holds no Supabase credentials: it downloads the clip from the signed URL and hands the result back to the website, which stores it
privately. Downloads and callbacks are only made to hosts on an allow-list, so a caller cannot make this server fetch an arbitrary address.
"""

from __future__ import annotations

import hmac
import json
import logging
import os
import tempfile
import threading
import time
import urllib.request
import uuid
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlparse

from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel, Field

from . import pose as pose_mod

log = logging.getLogger("netlab.poseservice")
router = APIRouter()

MAX_CLIP_BYTES = 200 * 1024 * 1024
DEFAULT_CLIP_HOSTS = ".supabase.co"
DEFAULT_CALLBACK_HOSTS = "www.shiftup.club,shiftup.club"


class PoseJob(BaseModel):
    version: int = 1
    ballId: str = Field(min_length=8, max_length=64)
    storagePath: str = Field(min_length=3, max_length=300)
    playbackUrl: str = Field(min_length=10, max_length=4000)
    callbackUrl: str = Field(min_length=10, max_length=500)


def _hosts(env: str, default: str) -> list[str]:
    return [h.strip().lower() for h in os.environ.get(env, default).split(",") if h.strip()]


def host_allowed(url: str, allowed: list[str]) -> bool:
    """https only, and the host is one listed (an entry starting with a dot allows that domain and its subdomains)."""
    u = urlparse(url)
    host = (u.hostname or "").lower()
    if u.scheme != "https" or not host or u.username or u.password:
        return False
    return any(host == a or (a.startswith(".") and host.endswith(a)) for a in allowed)


def key_ok(authorization: str | None) -> bool:
    key = os.environ.get("NETLAB_SERVICE_KEY", "")
    if not key or not authorization or not authorization.startswith("Bearer "):
        return False
    return hmac.compare_digest(authorization[7:].encode(), key.encode())


# ---------- the doing (injectable, so tests need no network and no models) ----------

def download(url: str, dest: Path) -> None:
    req = urllib.request.Request(url, headers={"User-Agent": "shiftup-netlab"})  # noqa: S310 - https and allow-listed host, checked before
    size = 0
    with urllib.request.urlopen(req, timeout=60) as r, dest.open("wb") as f:  # noqa: S310
        while chunk := r.read(1 << 20):
            size += len(chunk)
            if size > MAX_CLIP_BYTES:
                raise RuntimeError("The clip is larger than the service accepts.")
            f.write(chunk)


def post_json(url: str, body: dict, key: str) -> int:
    data = json.dumps(body, separators=(",", ":")).encode()
    req = urllib.request.Request(url, data=data, method="POST", headers={"Content-Type": "application/json", "Authorization": f"Bearer {key}"})  # noqa: S310
    with urllib.request.urlopen(req, timeout=60) as r:  # noqa: S310
        return r.status


def read_pose(clip: Path) -> dict | None:
    stats: dict = {}
    t0 = time.perf_counter()
    doc = pose_mod.read_whole_clip(clip, None, stats)
    log.info("pose job: %s in %.1f s (%s)", "read" if doc else "nobody found", time.perf_counter() - t0, stats)
    return doc


class Jobs:
    """One worker by default: a clip uses the CPU while it runs, and jobs for the same ball are not repeated while one is waiting."""

    def __init__(self, workers: int = 1, fetch: Callable[[str, Path], None] = download, read: Callable[[Path], dict | None] = read_pose,
                 post: Callable[[str, dict, str], int] = post_json, retry_wait: float = 5.0) -> None:
        self._pool = ThreadPoolExecutor(max_workers=max(1, workers), thread_name_prefix="pose")
        self._fetch, self._read, self._post, self._wait = fetch, read, post, retry_wait
        self._lock = threading.Lock()
        self._state: dict[str, dict] = {}
        self._active: dict[tuple[str, str], str] = {}

    def submit(self, job: PoseJob, key: str) -> dict:
        ident = (job.ballId, job.storagePath)
        with self._lock:
            if ident in self._active:
                jid = self._active[ident]
                return {"jobId": jid, "state": self._state[jid]["state"]}
            jid = uuid.uuid4().hex
            self._state[jid] = {"state": "queued", "ballId": job.ballId, "reason": None}
            self._active[ident] = jid
        self._pool.submit(self._run, jid, job, key)
        return {"jobId": jid, "state": "queued"}

    def state(self, jid: str) -> dict | None:
        with self._lock:
            return dict(self._state[jid]) if jid in self._state else None

    def _set(self, jid: str, **kw) -> None:
        with self._lock:
            self._state[jid].update(kw)

    def _run(self, jid: str, job: PoseJob, key: str) -> None:
        self._set(jid, state="running")
        pose, reason = None, None
        try:
            with tempfile.TemporaryDirectory() as tmp:
                clip = Path(tmp) / "clip.mp4"
                self._fetch(job.playbackUrl, clip)
                pose = self._read(clip)
                if pose is None:
                    reason = "No batter was found in this clip."
        except Exception as e:  # noqa: BLE001 - reported to the website as a failure, with the cause in this service's log
            log.exception("pose job %s failed", jid)
            reason = "The clip could not be read." if not isinstance(e, pose_mod.ModelUnavailable) else "The pose models are not set up on the service."
        body = {"version": 1, "ballId": job.ballId, "storagePath": job.storagePath, "state": "ready" if pose else "failed", "pose": pose, "reason": reason}
        sent = self._deliver(job.callbackUrl, body, key)
        self._set(jid, state=body["state"] if sent else "undelivered", reason=reason)
        with self._lock:
            self._active.pop((job.ballId, job.storagePath), None)

    def _deliver(self, url: str, body: dict, key: str) -> bool:
        for attempt in range(4):
            try:
                if 200 <= self._post(url, body, key) < 300:
                    return True
            except Exception:  # noqa: BLE001
                log.warning("pose callback attempt %d failed", attempt + 1, exc_info=True)
            time.sleep(self._wait * (attempt + 1))
        return False


_jobs: Jobs | None = None


def jobs() -> Jobs:
    global _jobs
    if _jobs is None:
        _jobs = Jobs(int(os.environ.get("NETLAB_POSE_WORKERS", "1")))
    return _jobs


@router.post("/v1/pose", status_code=202)
def start(job: PoseJob, authorization: str | None = Header(None)) -> dict:
    if not os.environ.get("NETLAB_SERVICE_KEY"):
        raise HTTPException(503, "The service key is not set.")
    if not key_ok(authorization):
        raise HTTPException(401, "Unauthorised.")
    if job.version != 1:
        raise HTTPException(422, "Unknown job version.")
    if not host_allowed(job.playbackUrl, _hosts("NETLAB_CLIP_HOSTS", DEFAULT_CLIP_HOSTS)):
        raise HTTPException(422, "The clip address is not on the allowed list.")
    if not host_allowed(job.callbackUrl, _hosts("NETLAB_CALLBACK_HOSTS", DEFAULT_CALLBACK_HOSTS)):
        raise HTTPException(422, "The callback address is not on the allowed list.")
    return jobs().submit(job, os.environ["NETLAB_SERVICE_KEY"])


@router.get("/v1/jobs/{job_id}")
def job_state(job_id: str, authorization: str | None = Header(None)) -> dict:
    if not key_ok(authorization):
        raise HTTPException(401, "Unauthorised.")
    s = jobs().state(job_id)
    if s is None:
        raise HTTPException(404, "No such job.")
    return s
