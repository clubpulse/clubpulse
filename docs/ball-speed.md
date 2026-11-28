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
   line to the ball's position against time over the first quarter-second (real time) after it is
   first seen, stopping before the bounce. Each sighting carries its own real timestamp, so uneven
   frames and missed frames do not matter. One sighting that clearly is not on the path is dropped.
   The fit gives the velocity half-way through the window, and the ball has been slowed by the
   air and pulled down by gravity since it left the hand. So that velocity is worked back to the
   first sighting (velocity at release = velocity at the middle minus acceleration times time
   elapsed), with gravity taken as straight down the picture and air drag as 0.007 times speed
   squared per metre (a 7.2 cm, 156 g ball). At about 100 kph this adds a few kph. The result
   reports both `kph` (at release) and `meanKph` (plain average over the window), and part of the
   correction counts as doubt in the range because drag varies with seam and air.
3. **An honest range.** The result carries a 95% range built from the scatter of the fit and the
   marking error, and a confidence of high, medium or low.
4. **No number when it is not supported.** No marked distance, fewer than four sightings, a
   result outside 20 to 175 kph, or a range wider than about 30% either way all give no speed,
   with a plain reason.
5. **Direction check.** The scale is exact along the marked line. If the ball travels more than
   15 degrees off it, confidence drops (more than 30 degrees, it is low). This is a flag, not a
   correction.

## Frame rate and timing

- **Native frame rate.** `src/lib/analysis/clip-timing.ts` reads the MP4/MOV `moov` box (media
  timescale, per-frame lengths from `stts`, and the Android `com.android.capture.fps` tag) without
  loading the whole file. If the container gives nothing, `track-video.ts` measures frame
  timestamps with `requestVideoFrameCallback`. The user can also say the clip was recorded at
  60, 120 or 240 fps.
- **Slow motion.** Phone slo-mo clips play back at 30 fps but were recorded at 120 or 240. The
  recorded rate comes from the metadata or the override; the time scale (playback / recorded) turns
  media time into real time. A slo-mo clip with no metadata and no override reads as a very slow
  ball and is refused as outside 20 to 175 kph, rather than shown wrong.
- **Two passes.** Pass 1 samples at 30 per second to find the ball, the bounce and the path.
  Pass 2 (`release-window.ts`) reads every native frame from 0.05 s before the first sighting to
  0.3 s of real time after it (at most 160 frames) and tracks the ball through them. The speed fit
  uses those frames and their real timestamps. If pass 2 fails the sampled speed is kept and the
  screen says so.
- **When the rate cannot be trusted.** Under 50 fps, uneven frames (a gap of 2x the usual or more,
  or more than 25% jitter), or an assumed rather than measured rate each add timing doubt (0.06,
  0.08 and 0.10 of relative error, combined in quadrature, capped at 0.2). The range widens, high
  confidence drops to medium, and the result screen lists the reason.
- **On screen.** The result is labelled "Estimated release speed", shows the detected frame rate
  (with recorded vs playback rate for slo-mo and where it came from), and states that it has not
  been checked against a radar gun.

## Limits that remain

- Frames are read by seeking to each frame's timestamp, so a browser that seeks inexactly (some
  iOS Safari versions) would add timing error. This path has been run in headless Chrome only,
  not on a phone.
- The frame-rate reading follows the 3D technique view's design (play pass plus seek fill) but is
  separate code, so this PR does not depend on #200. The two can share it once #200 merges.
- Gravity is assumed straight down the picture, so the phone should be upright and level.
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

`src/__tests__/speed-timing.test.ts` does the same at 30, 60, 120 and 240 fps, with variable frame
timing, and with slo-mo clips (via metadata and via the override), within the same tolerance.
`src/__tests__/clip-timing.test.ts` builds small MP4 headers and checks the container parser.

The browser reading path (`track-video.ts`) is not covered by jest. It was run in headless Chrome
on ffmpeg-made H.264 clips of a ball at a known 80 kph: 120, 60 and 240 fps read 79.6 to 79.8 kph;
30 fps read 79.6 with a wider range and the "only 30 fps" note; a 240 fps slo-mo clip read 79.7
with the metadata and with the override, and gave no speed with neither; a clip with dropped
frames read 79.6 with a widened range. A phone clip checked against a radar gun is still to do.
