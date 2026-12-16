"""Repeatability with the real RTMDet and RTMPose weights. Skipped in CI, where no weights are downloaded.

Run it where the models are set up, with a synthetic or consented sample clip (never one from the repo):
    NETLAB_SAMPLE_CLIP=/path/to/clip.mp4 NETLAB_PERSON_ONNX=/path/to/rtmdet-person.onnx python -m pytest tests/test_pose_real.py
"""

import os
from pathlib import Path

import pytest

from netlab import pose

CLIP = os.environ.get("NETLAB_SAMPLE_CLIP")


@pytest.mark.skipif(not CLIP or not Path(CLIP).exists(), reason="NETLAB_SAMPLE_CLIP is not set")
def test_real_models_give_byte_identical_output_three_times():
    backend = pose.default_backend(os.environ.get("NETLAB_POSE_SIZE", "m"))
    outs = [pose.dumps(pose.read_clip_pose(CLIP, backend, None, {"pose": "real"})) for _ in range(3)]
    assert outs[0] and outs[0] == outs[1] == outs[2]
