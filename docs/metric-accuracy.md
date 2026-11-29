# Metric accuracy (bowling)

Every SHIFTUP bowling metric is an estimate from one phone video. This page says how accurate each one is meant to be, how the app decides whether to show it, and what has and has not been validated.

**Read this first: every error figure below comes from rendered skeletons, not from real bowlers.** There is no real footage and no ground-truth set behind it yet. The numbers show the method works on a controlled set with known answers. They are not a claim about real deliveries until `npm run validate-metrics -- --truth …` has been run on real ground truth (see below).

## Targets and the gate

Targets live in `src/lib/accuracy/targets.ts`. A target is the largest *predicted* error (the half-width of a range that should hold the truth 90% of the time) at which one number is shown.

| Measure | Target | Best camera | Frame rate |
|---|---|---|---|
| Big joint angles (front knee at contact and at release, trunk side-bend) | 4° | side-on (knee), behind (side-bend) | 60+ (120 for contact) |
| Hip-shoulder separation, shoulder counter-rotation | 7° | behind | 60+ |
| Release height | 4 cm | side-on | 60+ |
| Arm width in the run-up | 4 cm | behind | 60+ |
| Stride length | 5% | side-on | 60+ |
| Run-up speed | 5% | side-on, stumps in frame | 60+ |
| Release speed | 5% | side-on | passed through from the ball track |
| Line, length | none | | not measured |

Side-bend and arm width were not named in the brief. Side-bend takes the big-joint target, arm width takes the length target. Change them in one place if you disagree.

The gate (`gate.ts`) has three outcomes: **value** (predicted error within target: shown as "value ± error", badge "Within target"), **range** (up to 3× target: shown as a range with the reason, badge "Range only"), **withheld** (beyond that: no number). The raw measured value is never read by the screen.

Line and length have no measurement and no invented target. They are listed as not measured and are never shown.

## How the numbers are made

1. Every landmark is smoothed with a Kalman and Rauch-Tung-Striebel smoother whose process noise grows with speed, so the fast arm at release is followed rather than flattened.
2. Leg bones and the shoulder and hip widths are held to this player's own median length. The knees and ankles take up the correction, the hips barely move. **Arm bones are not constrained**: the elbow is the weakest landmark, and the synthetic skeleton has no real elbow to test it on.
3. If the stumps are in frame, the pitch and crease lines give the camera angle and the scale (`camera.ts`). The pose model's size is corrected to match.
4. Events are found to a fraction of a frame: landings by fitting two straight lines to the raw ankle heights (the corner is where the foot stops); release as the moment the bowling arm is vertical.
5. Values at a landing are read with two straight lines meeting at the landing, from the frames before smoothing. A smoother or a curve through a corner pulls the value off it.
6. Each metric gets a predicted error built from: the pose model's noise measured on this clip near that moment (so blur and bad frames widen it), how that noise reaches the angle given the camera view (depth is about 2.5× noisier than across the picture, so a knee bending toward the lens is less certain than one bending across it), the frame rate (timing error times how fast the number changes), the share of low-confidence and filled frames, and the stumps' scale error.
7. A calibration factor per metric (`calibration.bowling.ts`, generated) scales that so the range holds the truth about 90% of the time on the validation set.

## Published error (synthetic)

Rendered bowlers with known angles, two views (side-on, behind), 30/60/120/240 fps, three noise and blur levels, with and without stumps. Calibrated on one set of seeds and reported on a different set. "Recommended conditions" means the right view for that metric, at or above its minimum frame rate, stumps in frame, mild noise, no blur.

| Metric | Target | Recommended conditions: MAE | P95 | Bias | 90% range holds | Min fps | All conditions: MAE | Range holds (all) | Shown as one number (all) |
|---|---|---|---|---|---|---|---|---|---|---|
| Front knee at front-foot contact | ≤4° | 2.1° | 5.0° | -2.1° | 100% | 120 | 13.1° | 92% | 0% |
| Front knee at release | ≤4° | 1.0° | 2.5° | -0.3° | 94% | 60 | 4.7° | 96% | 17% |
| Trunk side-bend at release | ≤4° | 0.8° | 2.0° | 0.4° | 97% | 60 | 2.1° | 97% | 20% |
| Hip-shoulder separation | ≤7° | 2.9° | 8.4° | -0.1° | 100% | 60 | 8.0° | 99% | 0% |
| Shoulder counter-rotation | ≤7° | 1.8° | 4.4° | 0.3° | 94% | 60 | 4.8° | 98% | 24% |
| Release height | ≤4cm | 0.6cm | 1.7cm | 0.4cm | 100% | 60 | 4.1cm | 98% | 17% |
| Stride length | ≤5% | 1.0% | 2.2% | 0.5% | 100% | 60 | 8.0% | 96% | 6% |
| Arm width in the run-up | ≤4cm | 0.1cm | 0.1cm | 0.0cm | 100% | 60 | 0.4cm | 96% | 100% |
| Run-up speed | ≤5% | 0.1% | 0.2% | -0.0% | 100% | 60 | 21.4% | 94% | 25% |
| Release speed | ≤5% | 1.4% | 3.5% | -0.4% | 89% | 60 | 1.5% | 92% | 100% |

MAE is the mean absolute error, P95 the 95th percentile, bias the mean signed error. "90% range holds" is how often the stated range held the truth. On all conditions the ranges hold the truth 92 to 99% of the time; the row for release speed is 89% on the recommended set.

What the table does and does not say:

- **Front knee at contact needs 120 fps.** At 60 fps the angle changes about 8° a frame at landing, so a third of a frame of timing error is 2.7°. Its recommended conditions start at 120 fps, and below that the gate usually shows a range, not a number.
- **Shown as one number (all conditions)** is low for most metrics because the validation set deliberately includes the bad conditions: 30 fps, heavy noise, blur, the wrong camera view. Under the recommended conditions most of these are shown as one number.
- **Run-up speed is withheld without the stumps.** The camera angle is unknown, and a run-up filmed at 80° reads about 83% slow. No stumps, no number.
- **Release speed is #204's own range passed through**, here simulated with 2% error. It is not re-estimated.
- **The synthetic bowler is not a real bowler.** It has no hair, clothing, lens distortion, rolling shutter, or pose-model failure on unusual poses. Real error will be larger. The depth noise ratio (2.5×) and the stumps' scale error (0.75%) are assumptions that need replacing with measured values.

## What is not validated

- No real footage. The pose model (#200, unmerged) and native-fps capture are not exercised: this runs on pose frames in the same shape.
- Release is defined as the arm vertical. A hand-labelled ball release is usually a frame or two earlier. The ground-truth CSV should say which it uses.
- Foot contact on the synthetic bowler is an abrupt stop. A real foot rolls on; contact timing may be worse.
- Calibration is on synthetic data only (`source: 'synthetic'`).

## Recording guide and pre-check

`precheck.ts` takes the frame rate, the stumps view and the coverage and returns plain-English warnings before analysis (low frame rate, no stumps, wrong camera view for a metric, camera not seeing the body) and which metrics each affects. It never blocks the analysis. `recordingGuide()` gives one row per metric: where to put the camera and the lowest frame rate.

## Validating on real ground truth

```
npm run validate-metrics -- --synthetic --seeds 12 --calibrate --ci   # the CI gate and the table above
npm run validate-metrics -- --truth truth.csv --poses poses/ --cells  # real ground truth
```

Truth CSV columns: `clip_id,metric,truth,unit,view,fps` and optionally `measured`. Without `measured`, `poses/<clip_id>.json` (a pose clip with optional `stumps`) is run through the same code. The report gives MAE, P95, bias and how often the stated range held, per metric, view and frame rate. Use IMU, motion-capture or hand-digitised values; never broadcast footage or the private pro clips.

CI (`src/__tests__/metric-accuracy.test.ts`) fails if the mean synthetic error on the recommended conditions passes 60% of any target, if the stated range holds less than 85% of the time on any metric, or if a number is shown outside its target.
