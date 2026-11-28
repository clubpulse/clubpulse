# Ball speed

How the Ball Tracking tool turns a phone video into a release speed, and what it will not do.

## What was wrong

The browser tracker assumed the camera frame was exactly one pitch (20.12 m) wide, took the first
ten sightings of the ball wherever they fell, and always printed a number. Speed therefore moved
with how far the phone was zoomed, and a few mis-placed frames moved it further. The Python
calibration in `scripts/cv/calibration.py` was never used by the browser path.

## What it does now

1. **A marked distance.** The player taps two points a known distance apart (stump to stump,
   20.12 m, by default; crease to crease, 17.68 m, is a preset). `scaleFromPoints` turns that into
   metres per pixel, and records the direction of the line and how much a hand-placed tap could
   be out.
2. **Release speed.** `estimateReleaseSpeed` (`src/lib/analysis/ball-speed.ts`) fits a straight
   line to the ball's position against time over the first quarter-second after it is first seen,
   stopping before the bounce. Time comes from frame numbers, so missed frames do not matter.
   One sighting that clearly is not on the path is dropped.
3. **An honest range.** The result carries a 95% range built from the scatter of the fit and the
   marking error, and a confidence of high, medium or low.
4. **No number when it is not supported.** No marked distance, fewer than four sightings, a
   result outside 20 to 175 kph, or a range wider than about 30% either way all give no speed,
   with a plain reason.
5. **Direction check.** The scale is exact along the marked line. If the ball travels more than
   15 degrees off it, confidence drops (more than 30 degrees, it is low). This is a flag, not a
   correction.

## Limits that remain

- Frames are still sampled at 30 fps by seeking, not read at the clip's own rate, so the window
  is only five to eight sightings. A 60 to 120 fps clip would help a lot; reading every native
  frame (as the 3D technique view does) is the next step.
- The first sighting stands in for release. If the hand hides the ball for a few frames, speed is
  measured from just after release.
- Perspective is not corrected: a ball coming towards the camera is under-measured.
- It has not been checked against a radar gun or a timed run. Until it has, the range is a model
  of the measurement, not proof of accuracy.
- `scripts/cv/ball_tracker.py` (server side) still uses the old rule. It is not used by the
  browser tool.

## Tests

`src/__tests__/ball-speed.test.ts` generates balls of known speed and checks they are read back,
that the result does not depend on zoom once the distance is marked, that the range holds the
true speed on noisy clips at least 90% of the time, and that bad input gives no speed.
