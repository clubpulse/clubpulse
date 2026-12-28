# Net Lab tracker contract v2 (pace)

Status: implemented on branch `net-lab/tracker-contract-v2`. Not verified on a physical phone, Firefox, WebKit or a screen reader. No claim is made that the pace estimate is accurate: it is **not validated against radar measurements**.

## What changed

The tracker reply used to carry one number, `ballSpeedKph`. It can now also carry an optional `pace` object. The existing Python algorithm is unchanged: assumed release point 18.6 m (+/-0.6), drag 0.0076 (+/-0.0010), `allow_high_confidence=False`, existing confidence thresholds, existing calibration maths. The new fields only expose values the algorithm already computes.

## `pace` object

| Field | Type | Meaning |
|---|---|---|
| `kind` | `release` or `first_detection` | What the range describes. Python currently writes `release`. |
| `lowKph`, `highKph` | number, 0 to 250, low <= high | The supported range. Never invented. |
| `midKph` | number or null | Central estimate, only when supplied and inside the range. |
| `confidence` | `low`, `medium`, `high` | Existing classification. `high` is capped to `medium` on the web unless `validation` is `radar_validated`. |
| `reference` | string | Measurement reference, currently `assumed_release_point`. |
| `calibration` | `{points, rmsM, cameraEnd}` or null | Number of calibration points, RMS residual in metres, camera end. |
| `validation` | `not_validated` or `radar_validated` | Radar validation status. Always `not_validated` today. |
| `methodVersion` | string | Currently `net_lab_pace.v1`. |

A golden example is shared by both test suites: `src/__tests__/fixtures/net-lab-pace-contract.json` (Python `netlab/tests/test_pace_contract.py`, TypeScript `src/__tests__/net-lab.pace.test.ts`).

## Backwards compatibility

- A reply without `pace` still parses; `pace` is null and `ballSpeedKph` is used exactly as before.
- Stored balls with only `ball_speed_kph` get no range. No range is manufactured for historical single-value estimates. They are shown as "Estimated pace" with the note "A range and confidence were not recorded for this ball."
- Incoherent `pace` (low above high, out of range, unknown kind or confidence, wrong types) is dropped, not repaired.
- Stored `pace` is re-validated on read, never trusted.

## Presentation

| Situation | Label | Value |
|---|---|---|
| Release range supplied | Estimated release pace | `118 to 124 km/h`, confidence, notes |
| First-detection only | Estimated pace at first detection | as supplied |
| Historical single number | Estimated pace | single value, no range, no confidence |
| Low confidence | label as above | qualified as a rough guide |

Every range carries: "The estimate depends on video tracking and pitch calibration." and "Not validated against radar measurements."

The Contest card (`ResultCard`, `paceTile`) keeps "Estimated pace at first detection" because the contest path does not carry the Python release range.

## Terminology correction (web and native)

"Release speed" was replaced with "Estimated pace" in web `LowerThird`, `BallTrackClient`, `PitchMap` and native `expo/components/net-lab/LowerThird.tsx`. Wording only; no native layout or visual change. Parity tests were updated and now also assert that "Release speed" is absent, so coverage is stronger, not weaker.

## Not done

- No high confidence before radar validation.
- No change to drag, release assumptions, calibration or thresholds.
- No TypeScript adapter between the Python story and the web tracker: the external tracker glue must pass `tracker_pace(story)` as `pace`. Until it does, balls simply show no range.
