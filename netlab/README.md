# SHIFTUP Net Lab

A standalone Python tool. One phone clip of a net delivery in, a ball story out (`net_lab_balls.v1`). It is not part of the Node build, it does not touch Supabase, Vercel, Expo or any env var, and it never uses production data.

Body pose is RTMDet + RTMPose (both Apache-2.0, on ONNX Runtime). The ball detector is still Ultralytics YOLO (AGPL-3.0) until RTMDet beats it on the benchmark. Read the licence note before shipping anything.

## What it measures, and what it does not

From one clip (120 or 240 fps, phone on a fixed stand at either end):

| Output | How | How much to trust it |
| --- | --- | --- |
| Ball pixel track per frame | YOLO (or the blob detector on synthetic clips) plus a Kalman tracker | good when the ball is seen; gaps are marked, never faked |
| Bounce point in metres, and pitch-map coordinates | pitch homography at the bounce frame | good. Expect about 0.2 m on clean synthetic clips; real clips will be worse |
| Line | wide off, off, middle, leg, down leg (`outside_off`, `off_stump`, `middle`, `leg`, `down_leg`) | follows the bounce point |
| Length | yorker, full, good, short, bouncer | follows the bounce point |
| Pace | a range, in km/h and mph | an estimate. It assumes the release point (see below) |
| Strike, exit track, shot speed, launch angle | the next change of direction after the bounce, then a short fit against the camera pose | a range. Needs the camera pose. A ball hit straight back at the lens barely moves in the picture, so those strikes are the easiest to miss |
| Wagon wheel | 0° is straight back at the bowler, positive is the batter's off side. Handedness (`RHB` / `LHB`) and camera end (`behind_bowler` / `behind_batter`) are both applied | follows the exit fit |
| Projected runs 0, 1, 2, 3, 4 or 6 | a simulated flight on a standard club ground | always `projected: true` and `simulated: true`. This is not the score in the net |

Not measured, and never faked: swing, seam, LBW. Shot speed and launch angle stay in `not_measured` when no strike is seen.

If there is no bounce (a full toss) or no track, the story says so and leaves those bowling fields empty.

## Install

```bash
cd netlab
python3.11 -m venv .venv && source .venv/bin/activate
pip install -e '.[dev]'
pytest -q && ruff check .
```

## How to film

Get this right and nothing else matters.

1. **Phone on a stand behind the bowler's arm, at head height.** This is the single recommended default. Centred behind the bowler, a little off the stumps line so the bowler's body is not in the way.
2. **Whole pitch in frame**: both sets of stumps and all four crease corners visible for the whole delivery. Leave room around the edges.
3. **240 fps slow-mo.** 120 fps works but is worse. Under 120 the tool warns you.
4. **Good light.** Daylight or floodlights. No dusk. Sun behind the phone, not in the lens.
5. **Lock focus and exposure** (tap and hold on the pitch). No auto-zoom, no stabilisation, no digital zoom.
6. **Do not move the phone** between marking the pitch and the end of the session. If it is knocked, mark the pitch again.
7. Use a white or bright ball for first tests.
8. Turn HDR off (Settings, Camera, Record Video). HDR footage can make detection weaker, and the tool warns when it sees it.
9. Note the real fps you filmed at. Slow-mo files often report 30 fps in their metadata. `netlab analyse` reads the capture rate from the file when it can, but if you know the true rate, pass it with `--fps` (the override always wins).

A single camera at head height cannot see depth well: one pixel along the pitch is about 0.2 to 0.3 m at 20 to 26 m. That is why the pitch point is good but not exact, and why pace is a range.

## Run it

```bash
# 1. Grab one frame from the clip (any tool), then mark the pitch on it.
#    Order: striker_left, striker_right, bowler_right, bowler_left (the four crease corners).
#    Add striker_stumps,bowler_stumps for an error check (4 points cannot be checked).
netlab calibrate frame.png --names striker_left,striker_right,bowler_right,bowler_left,striker_stumps,bowler_stumps --out calib.json

# 2. Analyse a delivery (--fps is optional: it is read from the file if you leave it out)
netlab analyse clip.mov --calib calib.json --fps 240 --out out/ball01

# Left-handed batter, spinner, ball number 4, phone behind the batter
netlab analyse clip.mov --calib calib.json --fps 240 --handedness LHB --camera-end behind_batter --bowler spin --index 4

# Real-net tuning (bands, pace assumptions, strike window, simulated ground). No clip is read.
netlab tune --init tuning.json
netlab analyse clip.mov --calib calib.json --tune tuning.json

# Local API (127.0.0.1 only, no auth, do not expose it)
netlab serve
```

The CLI prints a short plain summary (length, line, pace range and confidence, why anything is low confidence, and what was not measured). Add `--json` to print the full story as well.

Outputs in `out/<name>/`: `story.json` (the contract below), `analysis.json` (bounce details, pace notes, warnings), `track.csv`, `overlay.png`.

The CLI warns when the frame rate is low, when calibration points fall outside the frame, when there are only four calibration points, or when the clicks look loose. It refuses swapped or collinear points.

Pitch coordinates: origin at the middle stump at the striker's end, `y` along the pitch (0 at the striker, 20.12 at the bowler), `x` positive to the off side of a right-hander.

## Try it with no real clip

```bash
netlab synth /tmp/test.avi            # draws a ball on a known path, writes /tmp/test.calib.json
netlab analyse /tmp/test.avi --calib /tmp/test.calib.json --fps 240 --detector blob --out /tmp/out
python tools/synth_accuracy.py --n 30 # accuracy over randomised synthetic deliveries
```

The `blob` detector is for synthetic clips only. Real nets need the YOLO detector, or RTMDet (`--detector rtmdet`) once it has passed the benchmark.

## What the tracker does about real-clip problems

- **Resting ball on the floor:** detections that barely move over a window of frames (default under 3 px over 10 frames, scaled to the frame width) are dropped before tracking, so a track never starts from or runs through a ball lying still.
- **Ball lost for a few frames:** the tracker coasts through gaps up to 150 ms (9 frames at 60 fps, 36 at 240 fps). Pieces of one delivery that are separated by a longer gap are stitched back together when they agree on time, sideways position and direction. The bounce may change the vertical velocity.
- **Short flights:** the bounce finder works with as few as six points, falls back to a quadratic, and uses the image-y peak as a backup. Every bounce carries a `bounce_confidence`.
- **Low frame rate:** under 120 fps pace confidence is capped at low, with a note in the story.
- **Honest output:** `confidence_reasons` and `notes` in the story say why a value is low confidence (frame rate, unchecked calibration, frames not seen).

Added story fields (the original contract is unchanged): `delivery.bounce_confidence`, `confidence_reasons`, `notes`.

Check it on a fixed synthetic over (no real footage): `python tools/over12.py --fps 240 --hard --out local/over.json`. `local/` is git-ignored.

## Ball story JSON

`out/<name>/net_lab_ball.json` is the flat row for a `net_lab_balls` insert (`to_net_lab_ball` in `story.py`). `story.json` is the same delivery, nested. Schema `net_lab_balls.v1`.

Pitch-map coordinates sit on the pitch point: `x_norm` 0.5 is middle stump (0 and 1 are the edges of the 10 ft pitch), `y_norm` 0 is the striker's stumps and 1 is the bowler's. Line ids stay `outside_off`, `off_stump`, `middle`, `leg`, `down_leg`; `line` is the coach wording (wide off, off, middle, leg, down leg).

```json
{"schema_version":"net_lab_balls.v1","ball_id":"uuid","session_id":"uuid","index":4,
 "delivery":{"pitch_point_m":{"x":0.12,"y":6.4,"x_norm":0.54,"y_norm":0.32},
             "length_band":"good","line_band":"off_stump","line":"off",
             "pace_kmh":{"low":118,"high":124,"low_mph":73,"high_mph":77,"confidence":"medium"}},
 "shot":{"source":"tracker","handedness":"RHB","camera_end":"behind_bowler","contact_frame":120.4,
         "exit_speed":{"low":98,"high":130,"mid":112,"low_mph":61,"high_mph":81,"mid_mph":69.6,"confidence":"medium"},
         "launch_angle_deg":12.0,"wagon_angle_deg":42.0,"wagon_direction":"cover","direction_deg":42.0},
 "outcome":{"runs":2,"why":"simulated: stopped inside the ground","projected":true,"simulated":true},
 "measured":["pitch_point","length_band","line_band","pace_range","shot_speed","launch_angle","wagon_angle","simulated_runs"],
 "not_measured":["swing","seam","lbw"]}
```

When no strike is seen, `shot.source` stays `batter_tag` and `not_measured` still begins `swing`, `seam`, `shot_speed`, `launch_angle`, `lbw`.

## How pace works, and where it can be wrong

Pace is the speed at the release point, which is what a broadcast speed gun shows. The ball slows in the air, so the average speed from release to bounce is lower than the speed it left the hand at. Net Lab works back to release in two parts:

- Flat part: the distance from an ASSUMED release point (on the centre line, 18.6 m from the striker) to the bounce, over the time from the first confident detection to the bounce. Drag is quadratic, `v' = -k v^2`, with `k = 0.0076` per metre for a 156 g, 72 mm cricket ball (`drag_k_per_m` in `config.py`). The exact solution is `v0 = (exp(k d) - 1) / (k t)`.
- Vertical part: gravity only, from an assumed release height of 2.1 m, `vz0 = (g t^2 / 2 - h) / t`.

The pace is the 3D release speed, `hypot(v0, vz0)`. The range comes from the release point (plus or minus 0.6 m), one frame of timing slack, and the drag constant (plus or minus 0.0010).

Known weaknesses:

- If the first detection is later than the real release, pace comes out too high. The tool flags this as low confidence when the ball is first seen well down the pitch.
- The drag constant is for a standard ball and is not measured per delivery. A scuffed or wet ball differs, which the plus or minus 0.0010 only partly covers.
- "High" confidence is switched off (`allow_high_confidence` in `config.py`) until pace is checked against real clips with a radar or timing gates.

## Camera pose and the tuning hook

Exit speed needs to know where the phone was. Pass it once, with the pitch marks:

```bash
netlab calibrate frame.png --names striker_left,striker_right,bowler_right,bowler_left \
  --camera-end behind_bowler --camera-position 0.7,26.5,1.8 --camera-target 0,9,0.5 --focal-px 1200
```

`position` and `target` are pitch metres (origin at the striker's middle stump, y toward the bowler, x to the off side of a right-hander). The pose is stored on the calibration and reused for every ball until the phone moves.

`netlab tune --init tuning.json` writes every other knob: length bands, pace assumptions, the strike window, and the standard ground used for simulated runs. Edit it for a real net and pass `--tune`. It does not read a clip.

## Body motion for the 3D replay (GVHMR, optional, locked down)

`POST /analyse` takes `body=true` to also run [GVHMR](https://github.com/zju3dv/GVHMR) on the clip and return the batter's SMPL motion as `body`
(`fps`, `globalOrient`, `bodyPose`, `transl`, `impactFrame`). It runs here, on this server, after the clip is uploaded; never on a phone.

- GVHMR is not a dependency and none of its code, weights or outputs are in this repo. Install it on the machine that runs this API and set
  `NETLAB_GVHMR_DIR` (its checkout, weights in place) and, if it has its own environment, `NETLAB_GVHMR_PYTHON`.
- Not installed, no GPU, a crash, a timeout, or a clip over 600 frames or 20 seconds: `body` is `null` and the replay uses the pose-based batter.
- The website asks for it only for people on `NETLAB_GVHMR_USER_IDS` (comma-separated user ids) while `NETLAB_GVHMR_ENABLED=true` and the Net Lab
  switch is on. Those are website server settings; everyone else never asks for it and never receives it. It is not stored.
- GVHMR gives no bat: the replay draws the bat from the two hands.

## Layout

```
netlab/
  pyproject.toml  README.md
  netlab/   calibrate.py detect.py track.py bounce.py metrics.py story.py shot.py tuning.py
            cli.py api.py pipeline.py synth.py config.py
  tools/    extract_frames.py label_guide.md train.py synth_accuracy.py
  tests/
```

## Train the ball detector on our own clips

1. Film clips (see above). Only clips we film ourselves.
2. `python tools/extract_frames.py data/clips/net01.mov --out data/frames/net01 --every 2`
3. Label the ball, one class `ball`. Rules in `tools/label_guide.md`.
4. `python tools/train.py --data data/ball --epochs 80`
5. `netlab analyse ... --weights runs/ball/weights/best.pt --classes 0`

Until you have trained weights, `netlab analyse` uses the stock COCO "sports ball" class. Expect it to miss a lot on a small, fast ball.

## Data rules

- Use only clips we film ourselves. Never use private YouTube pro clips, and never use any under-18 footage, as data, fixtures or references.
- Tests draw their own balls. Nothing in `tests/` is a real clip.
- `netlab/data/`, `*.mp4`, `*.mov`, `*.avi` and `runs/` are git-ignored. Do not commit clips or weights.
- No secrets, no env vars, no production data anywhere in this folder.

## Licence note

- **The ball detector is still Ultralytics YOLO** (Ishwar, 11 Dec 2026), and is to be replaced by RTMDet (Apache-2.0) if the benchmark shows it is equal or better (16 Dec 2026). Pose never used Ultralytics any more: it is RTMDet + RTMPose.
- **Until that licence is in place, Ultralytics is AGPL-3.0.** Do not ship the detector as if the commercial licence were already bought.
- Do not copy PerceptStudio's virtual-field design (Indian patent application 202541012829). The ball story, the wagon wheel and the simulated ground here are our own design.

### The body reading is a background job

Reading a whole clip takes minutes on a CPU server (about 240 s for one 8.9 s 60 fps clip with the whole-frame detector), far longer than the website may wait for a request. So the website never asks for it inside a request. It sends a job and the service posts the result back (`netlab/poseservice.py`, tested in `tests/test_poseservice.py` with the request shape the website sends, `tests/fixtures/pose-job.json`):

```
POST /v1/pose            Authorization: Bearer $NETLAB_SERVICE_KEY
{ "version": 1, "ballId", "storagePath", "playbackUrl": <signed https clip link>, "callbackUrl": <https website address> }
-> 202 { "jobId", "state": "queued" }          GET /v1/jobs/<jobId> gives the state
later:  POST <callbackUrl>  Authorization: Bearer $NETLAB_SERVICE_KEY
{ "version": 1, "ballId", "storagePath", "state": "ready" | "failed", "pose": {...} | null, "reason": string | null }
```

- The same secret is the website's `NET_LAB_TRACKER_KEY`. The website's `NET_LAB_POSE_URL` is this service's `/v1/pose` address. Neither is set in the repo; the pose reading is simply off when they are unset.
- The service holds no Supabase credentials. It only fetches `playbackUrl` from hosts in `NETLAB_CLIP_HOSTS` (default `.supabase.co`) and only posts to hosts in `NETLAB_CALLBACK_HOSTS` (default `www.shiftup.club,shiftup.club`), https only, so a caller cannot make it fetch or post anywhere else.
- One worker by default (`NETLAB_POSE_WORKERS`), the same ball is not queued twice, and a callback that fails is retried four times.
- `/analyse` (the ball tracker, multipart upload) no longer takes a pose: it only uses the pose for GVHMR's `keys` when `wantBody` is asked for.

How the pose is read (`pose.py`, `smooth.py`): RTMDet finds people on the first frame, every 8th sampled frame, and whenever the joints give no box; between those the batter's box comes from their own joints. One person is followed all the way: the batter is re-found only close to where they were last seen, at about the same size, so a bystander is never taken. A batter under 30% of the frame tall (about 25 yards away) is read with `rtmpose-x` on the crop, otherwise `rtmpose-m`; a tiny figure is searched for in overlapping tiles. A One Euro filter (`smooth.py`, in body-height units) then removes joint jitter without lagging a fast swing. The result is `{version, models: {person, pose, filter}, fps, sourceFps, stride, width, height, frames: [{i, t, kp: [[x, y, score] x 17] | null}]}` with x and y as fractions of the frame. The website stores it in a private bucket and the replay draws it beside the clip, never on it.

`/analyse` still takes `body` (`wantBody`, allowed people only): GVHMR's SMPL motion with `releaseFrame` and `impactFrame`. When GVHMR gave nothing, `keys` (stance, backlift, impact, finish) are cut from the same RTMPose keypoints. Neither: both `null`.

Repeatability: the same clip gives byte-identical `pose` every time. Frames are sampled at fixed indices (30 per second, at most 600), ONNX Runtime runs on one CPU thread in sequential, deterministic mode, there is no random augmentation, keypoints are decoded by arg-max, smoothing is plain arithmetic in a fixed order, and numbers are rounded to 4 decimals (3 for scores) before they are written with sorted keys. `tests/test_pose.py` and `tests/test_pose_quality.py` run a clip three times; `tests/test_pose_real.py` does the same with the real weights.

#### Set up the models (weights are never committed)

`netlab/models.json` lists each model with its official release URL, licence and the SHA-256 of the zip (rtmpose-s, -m, -x and rtmdet-person are pinned). A model with no pinned hash, a non-permissive licence or a hash mismatch is refused, and a model that fails to load is logged with the reason and the job is reported as failed. There is no override that skips the check. Weights download once to `NETLAB_MODEL_DIR` (default `~/.cache/shiftup-netlab`).

```bash
python tools/pin_models.py --verify    # where download.openmmlab.com is reachable: downloads every model and checks it against models.json (exit 1 on a mismatch)
export NETLAB_POSE_SIZE=m              # s, m or x for the normal batter (default m); a far batter is always read with x
python tools/bench_pose.py clip.mp4 --budget 20   # times s, m and x on this machine and names the largest within the budget
```

`rtmpose-m` is the default because the website's score-to-visibility calibration was fitted on it; `rtmpose-x` scores go through the same curve until one is fitted on real clips. The job log prints frames, detector runs, pose runs and the pose model for every clip, which is the real timing per clip.

#### Ball detector: YOLO against RTMDet

`tools/bench_detectors.py` scores both detectors on the same labelled clips (ball found %, mean position error in px, missed bounces) and exits 0 only when RTMDet is equal or better on all three. Use `--detector rtmdet` with a fine-tuned single-class ONNX (`NETLAB_BALL_ONNX`, NMS baked in). Do not remove `ultralytics` until that passes; the only licence exception is the one in `../licence-exceptions.json`.

CI runs `npm run lint:licences`, which fails on any AGPL or GPL dependency (LGPL is allowed) in `package-lock.json`, `expo/package-lock.json` and `netlab/pyproject.toml`; every Python dependency has to be listed with its licence in `netlab/licences.json`.
