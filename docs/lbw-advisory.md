# Advisory LBW prediction (backend module, synthetic data only)

**Advisory only.** This module estimates where a delivery would have gone after hitting the pad and says whether that is hitting the stumps, missing, or too close to call. It never gives an out/not-out decision. It is built and measured on synthetic tracks only: no real, YouTube or broadcast footage was used, and nothing here has been checked against a real pitch.

Code is in `src/lib/lbw/`. There is no API route or UI yet. The SQL migration `supabase/migrations/20261129000001_lbw_pitch_profiles.sql` is a proposal and has not been applied to any database.

## What goes in

A 3D ball track in pitch coordinates (metres: x across, 0 at the middle stump; y up; z along the pitch, 0 at the bowler's stumps and 20.12 at the batter's), the z where the ball struck the pad, and optionally the pitch metadata and the match's earlier deliveries. **2D tracks are not supported**: turning 2D camera points into 3D is assumed to happen upstream.

## Method

1. **Bounce.** Two lines per horizontal axis joined at the bounce, a ballistic curve for height with the ball's centre at one ball radius at the bounce, and drag removed. The bounce time comes from a grid search over the frames near the lowest point.
2. **Behaviour at the bounce**, from this delivery's own frames: rebound ratio (up speed after / before), pace kept (along-pitch speed after / before, so pace loss is one minus this), and sideways kick (seam for pace bowlers, turn for spin), also given as a deviation angle.
3. **Path to the stumps.** Fly on from the bounce with gravity and drag to the stumps' line. The uncertainty comes from propagating the fit's covariance through the flight, plus a model-error term that grows with the distance from the bounce to the stumps. The scale factors for both were fitted on synthetic seeds 1000+.
4. **Priors when post-bounce frames are few.** The bounce numbers are pulled towards a prior as an extra weighted row. The prior is, in order of preference:
   - the **match profile**: the earlier deliveries of that bowler class in the session (mean and variance, used once there are three well-measured ones; only deliveries with at least 4 frames after the bounce and at least 2 m from bounce to pad teach it, and the profile learns from measured values, never from priors);
   - the **pitch-type prior**: learned per bowler class and surface, then per surface, grass cover, moisture and wear, blended by how many deliveries each level has seen;
   - a broad **global** prior.
5. **Call.** P(hit) is the chance the ball is within the stumps in width and under the top, treating the two axes as independent. At 80% or more it says *hitting*, at 20% or less *missing*, otherwise *inconclusive*. It also reports a 90% range at the stumps.

## Refusals

No call is made, and the reason is given, when: the track drops out (a gap of more than 2 lost frames inside it or at the end, or under 70% of frames tracked); there are fewer than 4 frames before the bounce (or 6 in all); no bounce can be found; fewer than 2 frames after it; the bounce-to-pad distance is under 0.6 m; or the track is physically implausible.

## How it was measured

Synthetic matches of 20 deliveries each, with a pitch per match (surface turf, matting or artificial, with grass, moisture and wear) that sets bounce, pace loss, seam and spin, plus the pitch's own small offsets. Each delivery has its own drag and swing, 60/120/240 fps, tracker noise of 2.5 cm sideways and up and 8 cm in depth (an assumption), and dropouts. Bounce-to-pad gaps run from 0.4 m to 9 m. Deliveries are predicted in order, each using only the earlier ones in its match.

Calibrated on 250 matches (seeds 1000+). Reported on 100 different matches, seeds 5000+ (2,000 deliveries). Re-run with `npx tsx scripts/validate-lbw/index.ts --calibrate --matches 250 --report --report-matches 100`.

Columns: **shown** is the share of deliveries it gave a prediction for (the rest were refused); **error** is the mean distance between the predicted and true position at the stumps; **range holds** is how often the true position fell inside the 90% range (across, up, and both together, which is lower because it is two ranges at once); **decisive** is how often it said hitting or missing rather than inconclusive; **right** is how often a decisive call matched what the ball would have done; **wrong calls** counts said-hit-but-would-miss / said-miss-but-would-hit.


### All predictions

Refused 302 of 2,000 (15.1%): dropout 197, bounce-to-pad too short 55, too few frames before the bounce 36, no bounce found 7, too few frames after 7.

| | n | shown | Error across (cm) | Error up (cm) | Range holds: across / up / both | Decisive calls | Decisive calls right | Wrong calls (said hit / said miss) |
|---|---|---|---|---|---|---|---|
| all | 2000 | 84.9% | 2.1 | 2.2 | 89.9% / 90.1% / 80.9% | 89.3% | 98.6% | 5 / 16 |

### By pitch surface and bounce-to-pad distance

| Surface | Bounce-to-pad | n | shown | Error across (cm) | Error up (cm) | Range holds: across / up / both | Decisive calls | Decisive calls right | Wrong calls (said hit / said miss) |
|---|---|---|---|---|---|---|---|---|---|
| turf | 0.6 to 1.5 m | 289 | 76.8% | 4.1 | 3.7 | 90.1% / 89.2% / 81.1% | 81.5% | 96.1% | 3 / 4 |
| turf | 1.5 to 4 m | 429 | 89.0% | 1.9 | 1.8 | 87.7% / 90.6% / 79.8% | 89.5% | 99.7% | 0 / 1 |
| turf | 4 m and over | 242 | 88.4% | 1.2 | 1.5 | 91.6% / 90.7% / 82.2% | 94.9% | 99.0% | 0 / 2 |
| matting | 0.6 to 1.5 m | 156 | 78.2% | 2.8 | 2.9 | 89.3% / 92.6% / 82.0% | 86.1% | 94.3% | 1 / 5 |
| matting | 1.5 to 4 m | 199 | 86.4% | 1.5 | 1.7 | 91.3% / 91.3% / 82.6% | 87.8% | 99.3% | 0 / 1 |
| matting | 4 m and over | 125 | 86.4% | 1.2 | 1.3 | 90.7% / 94.4% / 85.2% | 94.4% | 99.0% | 0 / 1 |
| artificial | 0.6 to 1.5 m | 168 | 81.0% | 2.6 | 3.4 | 91.9% / 87.5% / 80.9% | 84.6% | 98.3% | 1 / 1 |
| artificial | 1.5 to 4 m | 253 | 88.9% | 1.6 | 1.9 | 91.1% / 88.0% / 80.4% | 91.1% | 99.5% | 0 / 1 |
| artificial | 4 m and over | 139 | 84.2% | 1.3 | 1.6 | 87.2% / 88.0% / 75.2% | 96.6% | 100.0% | 0 / 0 |

### By bounce-to-pad distance, finer

| Bounce-to-pad | n | shown | Error across (cm) | Error up (cm) | Range holds: across / up / both | Decisive calls | Decisive calls right | Wrong calls (said hit / said miss) |
|---|---|---|---|---|---|---|---|---|
| under 1 m | 296 | 66.2% | 4.2 | 4.0 | 88.8% / 90.3% / 80.6% | 78.1% | 95.4% | 4 / 3 |
| 1 to 1.5 m | 317 | 89.6% | 2.8 | 3.0 | 91.5% / 89.1% / 81.7% | 87.3% | 96.8% | 1 / 7 |
| 1.5 to 2.5 m | 350 | 89.4% | 2.1 | 2.2 | 89.5% / 88.8% / 80.2% | 89.1% | 99.6% | 0 / 1 |
| 2.5 to 4 m | 531 | 87.8% | 1.5 | 1.6 | 89.5% / 90.8% / 80.9% | 89.9% | 99.5% | 0 / 2 |
| 4 to 6 m | 255 | 87.1% | 1.2 | 1.4 | 89.6% / 91.4% / 81.1% | 94.1% | 99.0% | 0 / 2 |
| 6 m and over | 251 | 86.5% | 1.2 | 1.6 | 90.8% / 90.3% / 81.1% | 96.3% | 99.5% | 0 / 1 |

### By frames after the bounce

| Frames | n | shown | Error across (cm) | Error up (cm) | Range holds: across / up / both | Decisive calls | Decisive calls right | Wrong calls (said hit / said miss) |
|---|---|---|---|---|---|---|---|---|
| 2 to 3 | 101 | 100.0% | 4.1 | 3.4 | 95.0% / 95.0% / 90.1% | 73.3% | 98.6% | 1 / 0 |
| 4 to 5 | 111 | 100.0% | 3.5 | 3.4 | 90.1% / 89.2% / 80.2% | 83.8% | 95.7% | 1 / 3 |
| 6 to 9 | 270 | 100.0% | 2.6 | 2.7 | 91.5% / 93.3% / 85.2% | 85.6% | 98.3% | 2 / 2 |
| 10 and more | 1216 | 100.0% | 1.6 | 1.8 | 89.1% / 89.1% / 79.3% | 92.0% | 98.9% | 1 / 11 |

### Is the stated chance right? (chance of hitting said, against how often the ball would have hit)

| Said | n | Would have hit |
|---|---|---|
| 0% to 5% | 1050 | 0.1% |
| 5% to 20% | 91 | 16.5% |
| 20% to 50% | 103 | 34.0% |
| 50% to 80% | 78 | 62.8% |
| 80% to 95% | 81 | 95.1% |
| 95% to 100% | 295 | 99.7% |

### By frame rate

| fps | n | shown | Error across (cm) | Error up (cm) | Range holds: across / up / both | Decisive calls | Decisive calls right | Wrong calls (said hit / said miss) |
|---|---|---|---|---|---|---|---|---|
| 60 | 601 | 81.7% | 2.6 | 2.5 | 90.6% / 91.0% / 82.1% | 85.3% | 98.8% | 1 / 4 |
| 120 | 769 | 84.9% | 1.9 | 2.0 | 90.8% / 92.6% / 84.2% | 90.2% | 98.8% | 2 / 5 |
| 240 | 630 | 87.9% | 1.8 | 2.1 | 88.3% / 86.3% / 76.0% | 91.9% | 98.2% | 2 / 7 |

### By bowler class

| Class | n | shown | Error across (cm) | Error up (cm) | Range holds: across / up / both | Decisive calls | Decisive calls right | Wrong calls (said hit / said miss) |
|---|---|---|---|---|---|---|---|---|
| pace | 1416 | 84.6% | 2.0 | 2.0 | 90.3% / 92.2% / 83.1% | 89.6% | 98.9% | 3 / 9 |
| spin | 584 | 85.6% | 2.3 | 2.5 | 89.0% / 85.0% / 75.8% | 88.8% | 98.0% | 2 / 7 |

### What each prior adds: mean error across (cm) at the stumps, same deliveries

| Bounce-to-pad | none | global | pitch-type | full |
|---|---|---|---|---|
| 0.6 to 1.5 m (480) | 5.0 | 3.7 | 3.4 | 3.4 |
| 1.5 to 4 m (779) | 2.0 | 1.8 | 1.7 | 1.8 |
| 4 m and over (439) | 1.2 | 1.2 | 1.2 | 1.2 |

### Range holds (both axes), same deliveries

| Bounce-to-pad | none | global | pitch-type | full |
|---|---|---|---|---|
| 0.6 to 1.5 m | 78.1% | 77.5% | 80.4% | 81.3% |
| 1.5 to 4 m | 79.1% | 79.6% | 81.1% | 80.6% |
| 4 m and over | 81.8% | 82.2% | 81.5% | 81.1% |

Prior used by the full pipeline: match 789, pitch-type 909, global 0

## What the numbers say, and where it falls short

- **Overall**: 2.1 cm mean error across and 2.2 cm up at the stumps; 98.6% of decisive calls right, but only 89.9% of predictions were decisive. The wrong calls lean one way: 16 said-missing against 5 said-hitting, so it is more likely to under-call a hit than over-call one.
- **Short gaps are where it is weakest.** Under 1 m the error is about 4 cm, only 78% of predictions are decisive, 95.4% of those are right, and 34% of deliveries are refused. From 1 to 1.5 m, 7 of the 8 wrong calls were said-missing. Matting at 0.6 to 1.5 m is the worst surface cell for call accuracy (94.3%). From 2.5 m up, decisive calls are 99% or more right.
- **The range holds about 90% per axis, as designed, and about 81% for both axes together.** Weaker cells: spin bowling up the pitch (85.0%), 240 fps (86.3% up, 76.0% both) and artificial at 4 m and over (75.2% both). Those ranges are somewhat too narrow there.
- **The stated chance is roughly honest.** Deliveries it said 20 to 50% for hit 34% of the time, 50 to 80% hit 62.8%, and 80 to 95% hit 95.1% (a little cautious at the top).
- **Priors help mostly at short gaps** (mean error 5.0 cm with none, 3.7 with the global prior, 3.4 with the pitch-type prior), and barely at 4 m and over. **The match profile added nothing beyond the pitch-type prior** in this generator (3.4 against 3.4 cm short, 1.8 against 1.7 cm medium). The generator's per-pitch offsets are small compared with the spread within a pitch type, so this is a finding about the generator. Whether a real pitch behaves more like its own recent history than like its type is not something this data can say.
- **Few frames after the bounce did not collapse the result** (2 to 3 frames: 4.1 cm), so the limits of 4, 2 and 0.6 m were kept as they were. They have not been tuned any further.
- The global prior was never used in the held-out run, because the shipped priors cover every pitch type the generator produces. That path is only exercised by tests.

## Caveats

- **Synthetic only.** The generator and the model share a physics family (gravity, quadratic drag, a bounce with three numbers), so the results are friendlier than real life. The model-error term and the shipped priors were fitted on the generator's own drag and swing spread. The priors are learned in-sample from synthetic matches. None of this has been tested on a real pitch, ball or camera.
- **Tracker noise is an assumption** (2.5 cm, 2.5 cm, 8 cm). If real 3D reconstruction is worse, errors and refusals grow and the range will be too narrow until it is recalibrated.
- **3D input only.** There is no 2D-to-3D step.
- **The two axes are treated as independent** when turning position into a chance of hitting.
- **Ball-to-ball and swing differences** are folded into one distance-based term, not modelled.
- **Not an umpiring tool.** It does not decide wicket-to-wicket, impact or pitching rules beyond the optional outside-leg flag, and it says advisory only everywhere.
- **No route, no UI, no data written anywhere.** The store functions (`src/lib/lbw/store.ts`) take a Supabase client and are tested against an in-memory stand-in. The migration creates `pitch_profiles`, `pitch_delivery_observations` and `pitch_type_priors` with row-level security, and is not applied.
