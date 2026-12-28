# Net Lab pace measurement review

Read-only inspection. No Net Lab algorithm was changed. This corrects an earlier statement that speed was "stump-scale": it is metre-based, through a pitch calibration.

## Two code paths

### 1. Python service (`netlab/`, `metrics.py estimate_pace`, `config.py PaceAssumptions`)

| Aspect | Finding |
|---|---|
| Method | A homography from 4 to 6 marked crease and stump points (metres) maps image positions to the pitch. The ball track is fitted and projected back to an assumed release |
| Assumptions | Release at 18.6 m (plus or minus 0.6 m), release height 2.1 m, quadratic drag 0.0076 per metre (plus or minus 0.0010), frame-timing slack |
| Unit | Kilometres per hour |
| Output | A range (low, mid, high). Not a single measured value |
| Plausible band | 40 to 175 km/h; outside it lowers confidence |
| Confidence drops | Under 120 fps, short track, outside band, late first detection |
| Validation | High confidence is disabled (`allow_high_confidence=False`) until validated against radar. `netlab/README.md` says so |
| Calibration needs | Fixed camera, all calibration points visible and marked correctly, known pitch dimensions |
| Class | **Estimated** release speed. Not measured |

### 2. Web Net Lab Contest (`src/lib/net-lab/contest/fit.ts`, `ballstory.ts`, `view.ts`, `ResultCard.tsx`)

| Aspect | Finding |
|---|---|
| Method | `fitDelivery` fits arcs to detections in pitch metres (default position noise 0.08 m) |
| Quantity | `pace = |v0|` in metres per second **at first detection**, not at release |
| Display | `paceKmh = round(paceMs * 3.6)`, shown as one integer "Pace N km/h" |
| Confidence | From fit residual and sigma, but the single number carries no range |
| Stored speed | `net_lab_balls.ball_speed_kph` comes from an external tracker (`NET_LAB_TRACKER_URL`). Unset means manual and no speed |
| Class | **Estimated**, and subtly different from the Python figure (first-detection speed versus release estimate) |

## Measured versus estimated

Nothing in Net Lab pace is a direct measurement. Positions are measured from video within pixel and frame-timing error; speed is derived from them with assumptions. Only the Python path states a range.

## Presentation correction recommended (owner approval needed, not applied)

1. Label "Estimated pace", never "Pace" or "Speed".
2. Show the range and a confidence word, not one integer.
3. Hide or qualify the figure at low confidence.
4. Say it is not radar-validated and depends on correct calibration.
5. Decide whether the web contest should show first-detection speed at all, or the release estimate with the same range, so the two paths agree.
6. Keep speed out of single-clip technique analysis (already done in 4.1).

## Do not claim

Radar accuracy, a tolerance in km/h, or comparability with commercial speed guns.
