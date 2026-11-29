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
| Contact | The corner in the bat's speed: it rises, then drops at once when the bat meets the ball. There is no ball track in this work, so contact is the bat-speed corner, not the ball. |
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
| Downswing angle at contact (up or down) | 7° | side-on | 240 |
| Bat face tilt at contact (lean of the bat) | 7° | behind | 240 |
| Bat speed at contact | 8% | side-on, stumps | 120+ |
| Trigger against bowler release | 1 frame | side-on, bowler in frame | 60 to 120 |
| Weight transfer (centre of mass between the feet, in percentage points of the gap) | 5 pp | side-on | 60+ |
| Shot type (drive, pull, cut, defence) | 10% wrong | behind, stumps | 120+ |

Hip, shoulder, bat-path, backlift-direction and tilt angles are measured against the pitch line, so they need the stumps. Without them the camera angle is unknown (taken as ±30°), and they are never shown as a single number.

**The bat is tracked as a stick, not as a blade.** The two keypoints are the handle and the toe. "Bat face tilt" is the lean of that stick, not where the face of the blade points, and the downswing angle is the direction of the hitting point. Nothing here measures the blade face.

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
3. Contact is found from a rising line meeting a falling line in the bat's speed, refitted without the frames nearest the corner so smoothing does not round it. Values at contact are read at that moment from several frames, not one; bat speed is the top of the corner.
4. Each metric's predicted error is built from the pose model's noise near that moment, carried through the metric's geometry (`frameSigma`), the camera view, the timing uncertainty times how fast the value is changing, the stumps' scale error and the tracker's quality. The contact is timed to about 8 ms whatever the frame rate, so a fast-turning bat at contact is the limit for the downswing angle and tilt.
5. A calibration factor per metric (`calibration.batting.ts`, generated) scales that so the range holds the truth about 90% of the time on the validation set. Shot type is not calibrated: its predicted chance of being wrong is used as it is, and the check is that it is right at least 90% of the time when shown.
6. In heavy noise the foot can look as if it lifts from noise alone. When the pose noise is a large share of the 3 cm lift, the predicted error of the trigger, landing and everything read at them is widened.

## Published error (synthetic)

Rendered batters with known angles, a rendered bat with known speed and direction, two views (side-on, behind at 80°), 30/60/120/240 fps, three noise and blur levels, with and without stumps, a random 2% error in the pose model's size and a random sub-frame event offset. Calibrated on one set of seeds and reported on a different set. "Recommended conditions" means the right view for the metric, at or above its minimum frame rate (and at or below its maximum, for trigger timing), stumps in frame, mild noise, no blur.

| Metric | Target | Recommended conditions: MAE | P95 | Bias | 90% range holds | Min fps | All conditions: MAE | Range holds (all) | Shown as one number (all) |
|---|---|---|---|---|---|---|---|---|---|---|
| Front knee at contact | ≤4° | 1.1° | 2.6° | 0.6° | 100% | 120 | 3.7° | 92% | 21% |
| Back knee at contact | ≤4° | 0.7° | 1.8° | 0.2° | 100% | 120 | 3.3° | 91% | 22% |
| Head over front knee at contact | ≤4cm | 0.6cm | 1.5cm | 0.1cm | 96% | 120 | 2.1cm | 90% | 50% |
| Hip alignment at contact | ≤7° | 0.9° | 2.2° | -0.6° | 100% | 120 | 22.5° | 96% | 5% |
| Shoulder alignment at contact | ≤7° | 0.7° | 1.8° | -0.2° | 100% | 120 | 22.2° | 93% | 7% |
| Weight transfer | ≤5pp | 1.1pp | 1.9pp | 0.1pp | 97% | 60 | 4.8pp | 92% | 32% |
| Head movement after the front foot lands | ≤3cm | 0.9cm | 2.1cm | -0.4cm | 100% | 120 | 4.8cm | 93% | 10% |
| Stride length | ≤5% | 0.4% | 1.2% | 0.0% | 100% | 60 | 9.2% | 92% | 13% |
| Trigger against bowler release | ≤1frames | 0.4frames | 0.9frames | -0.3frames | 100% | 60 | 18.6frames | 91% | 0% |
| Bat path at contact | ≤7° | 2.7° | 8.2° | -0.3° | 100% | 120 | 30.0° | 95% | 4% |
| Downswing angle at contact | ≤7° | 9.0° | 18.3° | 1.1° | 83% | 240 | 17.9° | 96% | 0% |
| Bat speed at contact | ≤8% | 3.4% | 11.7% | -1.8% | 100% | 120 | 12.4% | 96% | 1% |
| Shot type | ≤10% | 0.0% | 0.0% | 0.0% | 100% | 120 | 10.8% | 89% | 44% |
| Bat face tilt at contact | ≤7° | 4.0° | 9.4° | -0.4° | 100% | 240 | 11.4° | 97% | 4% |
| Backlift height | ≤5° | 0.5° | 1.0° | 0.2° | 100% | 60 | 1.7° | 95% | 55% |
| Backlift direction | ≤5° | 0.9° | 1.9° | 0.0° | 100% | 60 | 26.5° | 91% | 5% |


The shot type row counts a wrong class as 100 and a right one as 0, so its "MAE" is the percentage wrong, and its "range holds" is the percentage right.

Event timing in frames on the recommended conditions (side-on, mild noise, stumps), 12 clips per frame rate:

| Event | fps | n | Mean error (frames) | P90 (frames) | Within 1 frame |
|---|---|---|---|---|---|
| backliftPeak | 120 | 12 | 1.05 | 2.63 | 58% |
| backliftPeak | 240 | 12 | 1.82 | 3.05 | 50% |
| backliftPeak | 60 | 12 | 0.49 | 1.02 | 83% |
| contact | 120 | 12 | 1.31 | 3.04 | 50% |
| contact | 240 | 12 | 2.54 | 5.50 | 42% |
| contact | 60 | 12 | 0.61 | 1.60 | 83% |
| downswingStart | 120 | 12 | 0.87 | 1.88 | 67% |
| downswingStart | 240 | 12 | 1.99 | 6.51 | 42% |
| downswingStart | 60 | 12 | 0.91 | 2.43 | 67% |
| followThroughEnd | 120 | 12 | 0.84 | 1.69 | 67% |
| followThroughEnd | 240 | 12 | 1.27 | 2.60 | 42% |
| followThroughEnd | 60 | 12 | 0.30 | 0.51 | 100% |
| frontFootLanding | 120 | 12 | 1.46 | 2.54 | 50% |
| frontFootLanding | 240 | 12 | 1.48 | 4.43 | 75% |
| frontFootLanding | 60 | 12 | 1.02 | 3.73 | 83% |
| stance | 120 | 12 | 0.00 | 0.00 | 100% |
| stance | 240 | 12 | 0.00 | 0.00 | 100% |
| stance | 60 | 12 | 0.00 | 0.00 | 100% |
| trigger | 120 | 12 | 0.46 | 0.69 | 100% |
| trigger | 240 | 12 | 0.92 | 1.72 | 67% |
| trigger | 60 | 12 | 0.35 | 0.86 | 92% |


CI (`npm test`, `batting-accuracy.test.ts`; the same check runs with `--ci`) fails if the mean error on the recommended conditions is over 60% of target. All metrics pass except the two below, which are published as known misses.

## What does not meet target

- **Downswing angle at contact: mean error about 9° at 240 fps against a 7° target** (the CI limit would be 4.2°). The bat turns about 30 rad/s at contact, so the angle changes about 14° per frame at 120 fps, and the contact can be timed only to about 8 ms from a bat track that is itself a centimetre out. At 120 fps it is worse (about 11°), so 240 fps is the stated minimum, and even there the gate usually gives a range, not a number. CI holds it to a 10° ceiling so it cannot get worse.
- **Bat face tilt at contact: mean error about 4° at 240 fps, at the edge of the CI limit (4.2°).** Same cause. It is held to a 5.5° ceiling rather than called a pass.
- **Trigger against release is a count of frames, so more frames do not help.** The foot lift is timed to about 6 to 8 ms, which is under a frame at 60 and 120 fps and about one frame at 240. The target is set for 60 to 120 fps.
- **Backlift top and downswing start** are within one frame only about 60 to 70% of the time at 120 fps: the bat is nearly still there, so the moment is soft. The values read there (backlift height and direction) are accurate because they hardly change at that moment.
- **Contact itself** is within one frame about half the time at 120 fps (mean 1.3 frames, 8 to 11 ms). The brief asked for ±1 frame on every event; this is not met for contact, landing and the backlift top at 120 fps or more.
- At 30 fps the bat, contact and the foot landing fall between frames, and most bat measures come out as a range or are withheld.

## Assumptions to replace first

These are not measured; they are the first things to change when real footage is available.

- Pose and bat-keypoint noise is 0.8 cm (one sigma) at the recommended conditions, with the depth axis 2.5 times noisier. The bat keypoints carry 1.3 times that. A real bat tracker may be worse, and real bats are blurred and partly hidden far more than this set renders.
- The stumps give the scale to 0.75% and the camera angle to 1°. Lens distortion and where the stumps are marked are not modelled.
- The camera is taken to be on the positive side of the pitch line; a camera on the other side would flip the sign of the angles.
- The swing is one rotation about the handle in one plane, with a corner in speed at contact. A real swing, with the wrists rolling and a ball that deflects the bat, is messier.
- Contact is the bat-speed corner. Without a ball track there is no ball-and-bat contact to test it against; a ball track would time contact much more tightly and should improve the downswing angle and tilt.
- The batter is a right-hander in a side-on stance. Left-handers use the same code with the sides swapped and are not rendered in the synthetic set.
- Weight transfer uses a fixed-weight stand-in for the centre of mass, not a body model.

## Running the validation

```
npm run validate-metrics -- --synthetic --sport batting --seeds 12 --calibrate --ci
```

renders the grid, fits `calibration.batting.ts` on one set of seeds, reports on another, prints the tables above and runs the CI gate.

For real ground truth, give a CSV and one pose file per clip:

```
npm run validate-metrics -- --sport batting --truth truth.csv --poses poses/
```

The CSV is `clip_id,metric,truth,unit,view,fps` (optionally `measured`), with `metric` one of the batting ids (`batSpeed`, `batFrontKnee`, `triggerTiming`, `shotClass` and so on). Truth can come from an IMU on the bat (bat speed, path, backlift) or from hand-digitised frames (angles, events, stride). Each `<clip_id>.json` is a pose clip with the `bat` track (and `stumps`, `bowlerRelease`) in the shape of `BattingClip`. Shot type truth is the index 0 drive, 1 pull, 2 cut, 3 defence.

## Camera guidance and results display

`recordingGuide('batting')` gives the standing advice per metric (view, minimum frame rate, why). `precheck({ sport: 'batting', fps, stumps, bowlerInFrame })` warns before analysis about frame rate (60, 120 and 240 fps tiers), missing stumps, the bowler out of frame and the wrong camera angle. `describe()` and `MetricReadout` show "value ± error" with a "Within target" badge, a range with its reason, or "Not shown", with a plain-English meaning for each metric. Nothing here is wired to a screen yet.
