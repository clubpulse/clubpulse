# Batting accuracy

Every SHIFTUP batting metric is an estimate from one phone video. This page says what is measured, how accurate each metric is meant to be, how the app decides whether to show it, and what has and has not been validated. It builds on the bowling framework in [metric-accuracy.md](./metric-accuracy.md): the same targets file, gate, calibration, harness and readout, with the batting-specific parts added.

**Read this first: every error figure below comes from rendered skeletons and a rendered bat, not from real batters.** There is no real footage and no ground-truth set behind it yet. No broadcast or YouTube footage was used for anything. The numbers show that the method works on a controlled set with known answers; they are not a claim about real innings until `npm run validate-metrics -- --truth …` has been run on real ground truth (IMU bat sensor or hand-digitised frames, see below).

## What is measured

Events (all to a fraction of a frame; the table further down says how close they come):

| Event | Definition |
|---|---|
| Stance | The start of the clip: the batter must be set when filming starts. |
| Trigger | The front foot 3 cm above the back foot. A smooth start has no sharp moment, so a fixed height is used. |
| Backlift top | The first moment the bat is within 2° of its highest angle before the downswing. The very top is flat. |
| Front-foot landing | Where the front ankle stops coming down: two straight lines fitted to the raw ankle heights. |
| Downswing start | The bat's hitting point first moves faster than 10% of its peak speed (and at least 1.5 m/s). |
| Contact | With the ball tracked, the instant the ball's path kinks (it changes speed by at least 4 m/s), combined with the swing fit below. Without it, the corner in the bat's speed: it rises, then drops at once when the bat meets the ball. |
| Follow-through end | The hitting point drops below the same speed level after contact. |

Metrics (targets are in `src/lib/accuracy/targets.ts`, the one place to change them):

| Metric | Target | Camera | Frame rate |
|---|---|---|---|
| Head movement after the front foot lands (head position over the front foot, landing to contact) | 3 cm | side-on | 120+ |
| Head over front knee at contact | 4 cm | side-on | 120+ |
| Front knee and back knee angle at contact | 4° | side-on | 120+ |
| Stride length (gap between the feet once the front foot is down) | 5% | side-on, stumps | 60+ |
| Hip and shoulder openness at contact (angle to the pitch line) | 7° | behind, stumps | 120+ |
| Backlift height (bat angle above the horizontal) | 5° | side-on | 60+ |
| Backlift direction (which way the bat points, to the pitch line) | 5° | behind, stumps | 60+ |
| Bat path at contact (direction of the bat's travel along the ground) | 7° | behind, stumps | 120+ |
| Downswing angle at contact (up or down) | 7° | side-on, **ball tracked** | 240 |
| Bat face tilt at contact (roll of the blade about the bat, from square to the swing) | 7° | behind | 240 |
| Bat speed at contact | 8% | side-on, stumps, **ball tracked** | 120+ |
| Trigger against bowler release | 1 frame | side-on, bowler in frame | 60 to 120 |
| Weight transfer (centre of mass between the feet, in percentage points of the gap) | 5 pp | side-on | 60+ |
| Shot type (drive, pull, cut, defence) | 10% wrong | behind, stumps | 120+ |

Hip, shoulder, bat-path, backlift-direction and tilt angles are measured against the pitch line, so they need the stumps. Without them the camera angle is unknown (taken as ±30°), and they are never shown as a single number.

**The bat is tracked as a stick, and the blade face is read from its two edges.** The handle and toe keypoints give the stick. "Bat face tilt" is no longer the lean of the stick (that depends on where the camera is, and is kept in the generator only as `batStickLean`). It is the roll of the blade about the bat's axis, from square to the swing, read from the two blade edges and their width. It does not depend on the camera angle, but it can only be seen from behind: if the blade is edge-on to the lens (less than 60% of its width visible), or the edges were not tracked, it is refused with that reason rather than guessed from the stick.

**The ball is now a recommended condition for two metrics.** The downswing angle and the bat speed are met only when the ball is tracked through the hit (see "What does not meet target" for why). Without a ball track they are shown as a range with the reason, and CI holds their no-ball error to a ceiling so it cannot get worse.

The shot type comes from the bat's path and speed: slower than 36 kph is a defence; otherwise a path within 30° of the pitch line is a drive, further round to one side is a pull, to the other a cut. A close call is shown as two words ("Drive or pull").

## The gate

Same three outcomes as bowling (`gate.ts`): **value** (predicted error within target, shown as "value ± error"), **range** (up to 3× target, shown as a range with the reason), **withheld** (beyond that). The raw number is never read by the screen. Shot type is shown as one word only when the predicted chance of being wrong is 10% or less.

Extra refusal rules for the bat. The bat measures (path, downswing angle, tilt, speed, shot type, backlift) are withheld, with the reason, when:

- the tracker's confidence around the moment is below 0.5 (the bat is hidden or lost);
- the blur streak at the toe is longer than 15 cm;
- the tracked bat is not the length of a bat (more than 15% from 85 cm once scaled): a rigid-stick check.

Body measures do not depend on the bat and are still given.

## How the numbers are made

1. The body goes through the same smoothing, bone-length hold and stumps scale as bowling (`measure.ts` helpers, shared, not copied).
2. The handle and the toe are each smoothed with the same Kalman/RTS filter, the toe is held to the one bat length the clip shows, and the hitting point (80% of the way to the toe) is followed.
3. The swing is fitted as a rigid body, not read frame by frame (`swing.ts`). Over about 65 ms before contact and after it, the handle is a quadratic per axis, and the bat's direction is an angle in the swing plane (a quadratic before contact and a quadratic after it, so there can be a jolt at contact) plus an out-of-plane angle. For a given contact time this is a linear weighted least squares; the contact time is found by a 0.05-frame search, and its uncertainty is the interval where the fit's chi-squared rises by one. The motion-blur streak, when the clip has one, adds the two ends of each streak as extra, noisier direction samples. The ball's path (a line before and a line after, kinked at contact) is fitted over the whole track and enters the same chi-squared. The bat path, downswing angle and speed are read from the fit at the fitted contact time, and the fit's covariance and the timing uncertainty are carried into the predicted error.
   Where no ball is tracked, the contact stays at the bat-speed corner (a rising line meeting a falling line, refitted without the frames nearest it) and the velocity measures are read as before from several frames around it, because the bat alone times the contact only to about a frame. Where a ball is tracked, bat speed is the higher of the fit's speed and the corner's, since both read low.
4. Each metric's predicted error is built from the pose model's noise near that moment, carried through the metric's geometry (`frameSigma`), the camera view, the timing uncertainty times how fast the value is changing, the stumps' scale error and the tracker's quality. The contact is timed to about 1 to 1.5 frames from the bat alone and about 0.1 to 0.2 frames from the ball, so the ball is what lets a fast-turning bat meet the downswing target.
5. A calibration factor per metric (`calibration.batting.ts`, generated) scales that so the range holds the truth about 90% of the time on the validation set. Shot type is not calibrated: its predicted chance of being wrong is used as it is, and the check is that it is right at least 90% of the time when shown.
6. In heavy noise the foot can look as if it lifts from noise alone. When the pose noise is a large share of the 3 cm lift, the predicted error of the trigger, landing and everything read at them is widened.

## Published error (synthetic)

Rendered batters with known angles and a rendered bat with known speed, direction, blade roll and non-planar swing: right- and left-handers (about 30% left, mirrored), bat speeds from slow defence to fast, a blade that rolls, motion blur matched to the shutter, a ball that is tracked with 2 cm noise and 10% dropouts, two views (side-on, behind at 80°), 30/60/120/240 fps, three noise and blur levels, with and without stumps, a random 2% error in the pose model's size and a random sub-frame event offset. The calibration is fitted on seeds 1000 and up; everything below is reported on seeds 5000 and up, which it never saw. "Recommended conditions" means the right view for the metric, at or above its minimum frame rate (and at or below its maximum, for trigger timing), stumps in frame, mild noise, no blur, and, for the downswing angle and bat speed, the ball tracked.

Before and after, mean error on the recommended conditions. "New scenes" is the extended generator (before is right-handers only; after has left-handers too). "Original scenes" is the generator from the previous PR (`--legacy-scenes`), the like-for-like check.

| Metric | Target | Before (new scenes) | After (new scenes) | 90% range holds, before → after | Before (original scenes) | After (original scenes) |
|---|---|---|---|---|---|---|
| Front knee at contact | ≤4° | 0.8° | 0.8° | 99% → 99% | 0.9° | 0.9° |
| Back knee at contact | ≤4° | 0.9° | 1.0° | 99% → 98% | 0.9° | 1.0° |
| Head over front knee at contact | ≤4cm | 0.6cm | 0.5cm | 96% → 100% | 0.5cm | 0.5cm |
| Hip alignment at contact | ≤7° | 0.9° | 0.9° | 100% → 100% | 0.9° | 0.9° |
| Shoulder alignment at contact | ≤7° | 0.7° | 0.7° | 100% → 100% | 0.6° | 0.6° |
| Weight transfer | ≤5pp | 1.0pp | 1.1pp | 90% → 96% | 1.1pp | 1.1pp |
| Head movement after the front foot lands | ≤3cm | 0.8cm | 0.8cm | 99% → 100% | 0.8cm | 0.7cm |
| Stride length | ≤5% | 0.4% | 0.4% | 100% → 100% | 0.4% | 0.4% |
| Trigger against bowler release | ≤1frames | 0.5frames | 0.5frames | 100% → 100% | 0.5frames | 0.5frames |
| Bat path at contact | ≤7° | 3.6° | 2.0° | 99% → 100% | 2.1° | 1.5° |
| **Downswing angle at contact** (ball tracked) | ≤7° | 14.1° | **1.0°** | 55% → 100% | 8.2° | 0.9° |
| Bat speed at contact (ball tracked) | ≤8% | 9.5% | 3.3% | 79% → 98% | 3.5% | 2.3% |
| Shot type | ≤10% | 0.0% | 0.0% | 100% → 100% | 0.0% | 0.0% |
| Backlift height | ≤5° | 0.5° | 0.5° | 99% → 99% | 0.5° | 0.5° |
| Backlift direction | ≤5° | 1.0° | 1.0° | 100% → 100% | 0.9° | 0.9° |
| **Bat face tilt at contact** | ≤7° | 15.3° | **3.8°** | 38% → 100% | 4.5° | 5.6° |

Two things in that table are not improvements. The back knee reads 0.1° higher (1.0° against 0.9°) and the original-scenes tilt is 5.6° against 4.5°; the first is inside the noise of the seed set and the code path is unchanged apart from the left-hander mirror, and the second was not investigated (the tilt is now the blade roll, so the original scenes are not like for like, and that scene set is not the one CI uses). The "before" tilt in the new scenes (15.3°) is the old stick-lean reading against the new blade-roll truth, so it shows that the stick cannot give the face, not that the old estimator regressed.

The full table, new scenes, held-out seeds:

| Metric | Target | Recommended conditions: MAE | P95 | Bias | 90% range holds | Min fps | All conditions: MAE | Range holds (all) | Shown as one number (all) |
|---|---|---|---|---|---|---|---|---|---|---|
| Front knee at contact | ≤4° | 0.8° | 2.1° | 0.2° | 99% | 120 | 2.9° | 95% | 19% |
| Back knee at contact | ≤4° | 1.0° | 2.5° | 0.0° | 98% | 120 | 2.9° | 94% | 23% |
| Head over front knee at contact | ≤4cm | 0.5cm | 1.4cm | 0.0cm | 100% | 120 | 1.7cm | 94% | 46% |
| Hip alignment at contact | ≤7° | 0.9° | 1.8° | -0.2° | 100% | 120 | 22.4° | 96% | 6% |
| Shoulder alignment at contact | ≤7° | 0.7° | 1.7° | -0.1° | 100% | 120 | 21.8° | 94% | 8% |
| Weight transfer | ≤5pp | 1.1pp | 2.4pp | 0.3pp | 96% | 60 | 4.1pp | 95% | 20% |
| Head movement after the front foot lands | ≤3cm | 0.8cm | 1.9cm | -0.4cm | 100% | 120 | 4.8cm | 96% | 5% |
| Stride length | ≤5% | 0.4% | 1.1% | -0.0% | 100% | 60 | 9.9% | 95% | 11% |
| Trigger against bowler release | ≤1frames | 0.5frames | 1.2frames | -0.3frames | 100% | 60 | 19.1frames | 94% | 0% |
| Bat path at contact | ≤7° | 2.0° | 6.6° | -0.1° | 100% | 120 | 26.5° | 97% | 21% |
| Downswing angle at contact | ≤7° | 1.0° | 2.9° | 0.4° | 100% | 240 | 12.2° | 96% | 9% |
| Bat speed at contact | ≤8% | 3.3% | 6.1% | -0.6% | 98% | 120 | 12.8% | 96% | 4% |
| Shot type | ≤10% | 0.0% | 0.0% | 0.0% | 100% | 120 | 10.5% | 89% | 57% |
| Backlift height | ≤5° | 0.5° | 1.1° | 0.2° | 99% | 60 | 2.8° | 95% | 54% |
| Backlift direction | ≤5° | 1.0° | 2.4° | -0.0° | 100% | 60 | 24.7° | 94% | 7% |
| Bat face tilt at contact | ≤7° | 3.8° | 8.7° | -1.3° | 100% | 240 | 11.3° | 95% | 0% |
|---|---|---|---|---|---|

The shot type row counts a wrong class as 100 and a right one as 0, so its "MAE" is the percentage wrong, and its "range holds" is the percentage right.

Event timing in frames on the recommended conditions (side-on, mild noise, stumps), 40 clips per frame rate:

| Event | fps | n | Mean error (frames) | P90 (frames) | Within 1 frame |
|---|---|---|---|---|---|
| backliftPeak | 120 | 40 | 0.92 | 2.27 | 70% |
| backliftPeak | 240 | 40 | 1.71 | 4.29 | 48% |
| backliftPeak | 60 | 40 | 0.43 | 0.96 | 93% |
| contact | 120 | 40 | 0.67 | 1.96 | 73% |
| contact | 240 | 40 | 1.40 | 3.53 | 55% |
| contact | 60 | 40 | 0.57 | 1.62 | 80% |
| downswingStart | 120 | 40 | 1.05 | 2.07 | 65% |
| downswingStart | 240 | 40 | 1.85 | 5.40 | 40% |
| downswingStart | 60 | 40 | 0.63 | 2.26 | 90% |
| followThroughEnd | 120 | 40 | 1.03 | 1.97 | 57% |
| followThroughEnd | 240 | 40 | 1.65 | 3.13 | 28% |
| followThroughEnd | 60 | 40 | 0.47 | 0.84 | 95% |
| frontFootLanding | 120 | 40 | 1.49 | 3.47 | 50% |
| frontFootLanding | 240 | 40 | 1.72 | 4.43 | 45% |
| frontFootLanding | 60 | 40 | 0.65 | 1.39 | 80% |
| stance | 120 | 40 | 0.00 | 0.00 | 100% |
| stance | 240 | 40 | 0.00 | 0.00 | 100% |
| stance | 60 | 40 | 0.00 | 0.00 | 100% |
| trigger | 120 | 40 | 0.44 | 1.06 | 90% |
| trigger | 240 | 40 | 0.92 | 1.82 | 63% |
| trigger | 60 | 40 | 0.39 | 0.86 | 98% |

Without the ball (same recommended conditions, ball not tracked), the downswing angle's mean error is 12.0° and the bat speed's is 10.0%, shown as ranges with the reason. With a 1 ms shutter the bat measures change little (downswing 1.1°, speed 5.2%, tilt 4.0°); at a 4 ms shutter, which smears the bat, they go to 3.2°, 12.0% and 7.2°, and the range check holds 84 to 89% rather than 90%, so a fast shutter matters. I did not run the same sweep with the streak signal turned off, so the streak's own contribution is not separated out.

## What does not meet target

CI (`npm test`, `batting-accuracy.test.ts`; the same check runs with `--ci`) fails if the mean error on the recommended conditions is over 60% of target. Every batting metric passes it now, with the ball tracked for the two that need it.

- **Downswing angle and bat speed need the ball.** Without it they are a range with the reason, not a number. From the bat alone the contact can be timed only to about 1 to 1.5 frames (about 8 ms at 120 fps). The bat turns about 14° a frame at 120 fps and speeds up until it is hit and loses speed at once, so that timing error is several degrees of downswing angle and several percent of speed. The ball's kink times the contact to about 0.1 to 0.2 frames. Without the ball the mean error is 12.0° (CI ceiling 16°) for the angle and 10.0% (ceiling 12%) for speed. I did not find a way to get below that from the bat alone; I tried a longer fit window, a cubic term, a speed-series readout and reading the speed from the run-up only, and none beat what is shipped.
- **Front-foot and head events do not help to time contact below a frame.** The gap from the front foot landing to contact varies by tens of milliseconds from one shot to the next, so it only bounds where contact can be. They are used as a plausibility check, not as a timing source. This is reasoned from the size of that gap, not trialled as an estimator.
- **Bat face tilt passes with little room: 3.8° against a 4.2° limit,** on 26 clips. It is only readable from behind, with the blade not edge-on, at 240 fps; the original-scene set reads 5.6°.
- **Trigger against release is a count of frames, so more frames do not help.** The foot lift is timed to about 6 to 8 ms, which is under a frame at 60 and 120 fps and about one frame at 240. The target is set for 60 to 120 fps.
- **±1 frame on every event is still not met.** Contact is within one frame 73% of the time at 120 fps from the bat alone (55% at 240), the front-foot landing 50% (45% at 240), the backlift top and downswing start 40 to 70%. With the ball, contact is timed to a fraction of a frame; the table above is the no-ball timing.
- At 30 fps the bat, contact and the foot landing fall between frames, and most bat measures come out as a range or are withheld.

## Assumptions to replace first

These are not measured; they are the first things to change when real footage is available.

- Pose and bat-keypoint noise is 0.8 cm (one sigma) at the recommended conditions, with the depth axis 2.5 times noisier. The bat keypoints carry 1.3 times that. A real bat tracker may be worse, and real bats are blurred and partly hidden far more than this set renders.
- The stumps give the scale to 0.75% and the camera angle to 1°. Lens distortion and where the stumps are marked are not modelled.
- The camera is taken to be on the positive side of the pitch line; a camera on the other side would flip the sign of the angles.
- The swing is a rotation about the handle with a jolt in speed at contact, a small out-of-plane turn (up to 20°) and a blade that rolls. A real swing, with the wrists rolling much more and a ball that deflects the bat, is messier.
- **The ball track is assumed:** 2 cm noise, 10% dropouts, daylight, the ball in view through the hit. A phone at 240 fps may lose the ball in the blur or against the background far more often than this. If the ball is not found, the downswing angle and bat speed fall back to the ranges above.
- Contact without a ball is the bat-speed corner; the speed corner is not tested against real ball-and-bat contact.
- Left-handers are rendered as the mirror image of a right-hander (about 30% of the synthetic set) and handled by mirroring the clip back before measuring. `--hand left` and `--hand right` therefore give identical numbers: it checks the mirror plumbing, not that left-handed technique differs.
- Weight transfer uses a fixed-weight stand-in for the centre of mass, not a body model.

## Running the validation

```
npm run validate-metrics -- --synthetic --sport batting --seeds 12 --calibrate --ci
```

renders the grid, fits `calibration.batting.ts` on seeds 1000 and up, reports on seeds 5000 and up (`--seed-base 5000`), prints the tables above and runs the CI gate. Other switches: `--legacy-scenes` (the previous generator), `--ball` / `--no-ball`, `--hand left|right`, `--shutter <s>`, `--no-blade`.

For real ground truth, give a CSV and one pose file per clip:

```
npm run validate-metrics -- --sport batting --truth truth.csv --poses poses/
```

The CSV is `clip_id,metric,truth,unit,view,fps` (optionally `measured`), with `metric` one of the batting ids (`batSpeed`, `batFrontKnee`, `triggerTiming`, `shotClass` and so on). Truth can come from an IMU on the bat (bat speed, path, backlift) or from hand-digitised frames (angles, events, stride). Each `<clip_id>.json` is a pose clip with the `bat` track (and `stumps`, `bowlerRelease`) in the shape of `BattingClip`. Shot type truth is the index 0 drive, 1 pull, 2 cut, 3 defence.

## Camera guidance and results display

`recordingGuide('batting')` gives the standing advice per metric (view, minimum frame rate, why). `precheck({ sport: 'batting', fps, stumps, bowlerInFrame })` warns before analysis about frame rate (60, 120 and 240 fps tiers), missing stumps, the bowler out of frame and the wrong camera angle. `describe()` and `MetricReadout` show "value ± error" with a "Within target" badge, a range with its reason, or "Not shown", with a plain-English meaning for each metric. Nothing here is wired to a screen yet.
