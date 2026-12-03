# SHIFTUP Net Lab (prototype, step 1)

A standalone Python prototype. One phone clip of a net delivery in, a "ball story" out. It is not part of the Node build, it does not touch Supabase, Vercel, Expo or any env var, and it never uses production data.

**Internal testing only. Read the licence note below before anything else.**

## What it measures, and what it does not

From one clip (120 or 240 fps, phone on a fixed stand):

| Output | How | How much to trust it |
| --- | --- | --- |
| Ball pixel track per frame | detector plus Kalman tracker | good when the ball is seen; gaps are marked, never faked |
| Bounce point in metres | pitch homography at the bounce frame | good. Expect about 0.2 m on clean synthetic clips; real clips will be worse |
| Line band | outside off, off stump, middle, leg, down leg | follows the bounce point, so same accuracy |
| Length band | yorker, full, good, short, bouncer | follows the bounce point |
| Pace | a RANGE, with a confidence flag | an estimate. It assumes the release point (see below) |

Not measured, always listed under `not_measured` and never faked: swing, seam, shot speed, launch angle, LBW. The shot is a manual tag for now.

If there is no bounce (a full toss) or no track, the story says so and leaves those fields empty.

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
8. Note the real fps you filmed at. Slow-mo files often report 30 fps in their metadata, so pass the true one with `--fps`.

A single camera at head height cannot see depth well: one pixel along the pitch is about 0.2 to 0.3 m at 20 to 26 m. That is why the pitch point is good but not exact, and why pace is a range.

## Run it

```bash
# 1. Grab one frame from the clip (any tool), then mark the pitch on it.
#    Order: striker_left, striker_right, bowler_right, bowler_left (the four crease corners).
#    Add striker_stumps,bowler_stumps for an error check (4 points cannot be checked).
netlab calibrate frame.png --names striker_left,striker_right,bowler_right,bowler_left,striker_stumps,bowler_stumps --out calib.json

# 2. Analyse a delivery
netlab analyse clip.mov --calib calib.json --fps 240 --out out/ball01

# Left-handed batter, spinner, ball number 4 in the session
netlab analyse clip.mov --calib calib.json --fps 240 --left-handed --bowler spin --index 4

# Local API (127.0.0.1 only, no auth, do not expose it)
netlab serve
```

Outputs in `out/<name>/`: `story.json` (the contract below), `analysis.json` (bounce details, pace notes, warnings), `track.csv`, `overlay.png`.

The CLI warns when the frame rate is low, when calibration points fall outside the frame, when there are only four calibration points, or when the clicks look loose. It refuses swapped or collinear points.

Pitch coordinates: origin at the middle stump at the striker's end, `y` along the pitch (0 at the striker, 20.12 at the bowler), `x` positive to the off side of a right-hander.

## Try it with no real clip

```bash
netlab synth /tmp/test.avi            # draws a ball on a known path, writes /tmp/test.calib.json
netlab analyse /tmp/test.avi --calib /tmp/test.calib.json --fps 240 --detector blob --out /tmp/out
python tools/synth_accuracy.py --n 30 # accuracy over randomised synthetic deliveries
```

The `blob` detector is for synthetic clips only. Real nets need the YOLO detector.

## Ball story JSON

```json
{"ball_id":"uuid","session_id":"uuid","index":4,
 "delivery":{"pitch_point_m":{"x":0.12,"y":6.4},"length_band":"good","line_band":"off_stump",
             "pace_kmh":{"low":118,"high":124,"confidence":"medium"}},
 "shot":{"source":"batter_tag","type":null,"direction_deg":null},
 "outcome":{"runs":null,"why":null},"coaching_link":null,
 "measured":["pitch_point","length_band","line_band","pace_range"],
 "not_measured":["swing","seam","shot_speed","launch_angle","lbw"]}
```

## How pace works, and where it can be wrong

Pace is the straight-line distance from an ASSUMED release point (on the centre line, 18.6 m from the striker, 2.1 m high) to the bounce, divided by the time from the first confident detection to the bounce. The range comes from the release point (plus or minus 0.6 m) and from one frame of timing slack.

Known weaknesses:

- If the first detection is later than the real release, pace comes out too high. The tool flags this as low confidence when the ball is first seen well down the pitch.
- It is an average to the bounce, not the release speed.
- "High" confidence is switched off (`allow_high_confidence` in `config.py`) until pace is checked against real clips with a radar or timing gates.

## Layout

```
netlab/
  pyproject.toml  README.md
  netlab/   calibrate.py detect.py track.py bounce.py metrics.py story.py cli.py api.py
            pipeline.py synth.py config.py   (all tunable numbers live in config.py)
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

- Use only clips we film ourselves. Never use private YouTube pro clips as data, fixtures or references.
- `netlab/data/`, `*.mp4` and `runs/` are git-ignored. Do not commit clips or weights.
- No secrets, no env vars, no production data anywhere in this folder.

## Licence note (founders' decision, 3 Dec 2026)

- **Ultralytics YOLO is AGPL-3.0.** This prototype is for internal testing only.
- **Buy the Ultralytics Enterprise licence before SHIFTUP sells or ships this feature.**
- The detector is swappable behind `netlab/detect.py` (the `Detector` protocol), so it can be replaced without touching anything else.
- Do not copy PerceptStudio's virtual-field design (Indian patent application 202541012829). The ball story and the virtual field here are our own design.
