# Action change: what changed in a bowler's action

Compares a new bowling clip with the player's own baseline and says what changed, in up to three plain sentences. It is off unless `NEXT_PUBLIC_ACTION_CHANGE_ENABLED` is exactly `true`; with the flag off the routes answer 404.

## What it needs

The 3D pose output of a clip: 33 world landmarks per native frame (metres, hip-centred, y up), the per-frame quality string (`m` measured, `l` low confidence, `f` filled) and the coverage score. That is the shape the 3D technique view (#200) saves; nothing is imported from it, so this branch stands alone. **The capture side is not on main yet.** Until #200 merges, nothing in the app produces this input, so the panel is not mounted anywhere. `ActionChangePanel` takes the pose of the clip on screen and is ready to be dropped into the technique view.

Optional inputs: a hip track from the 2D pose (for run-up speed, steady camera only) and the release speed estimate with its range (#204).

## Baseline

A player marks three to five clips of their normal action. For each clip the server works out the key frames, six phase profiles (run-up, gather, back-foot contact, front-foot contact, release, follow-through) and the headline measures. Only those numbers are stored, never the landmarks. The baseline keeps each metric's mean, spread, range and typical measurement error, and the baseline clip nearest the mean, so a finding can show the same moment.

## Measures

Run-up arm width (wrist distance from the trunk line, in shoulder widths); hip-shoulder separation at back-foot contact; shoulder counter-rotation (extra wind-back after back-foot contact, direction read from the clip); front-knee angle at front-foot contact and at release; trunk side-bend at release (positive is away from the bowling arm); release height; run-up speed; release speed with its range.

Key frames are found from the skeleton (release is the highest bowling wrist, front-foot contact is where the front foot lands and stays down, back-foot contact is the single-support landing before it). They are estimates and can be a frame or two out; that error is carried into each measure's noise.

## When a change is reported

A change is reported only when all of these hold:

1. the new value is outside the baseline's observed range;
2. it is more than 2.5 times the baseline spread (at least as large as the typical measurement error);
3. it is more than 2 times the error of the change itself (this clip's noise and the baseline's);
4. it is at least the minimum worth reporting for that measure.

Measurement noise comes from the pose model's floor error, how fast the number moves around the key frame (event timing), the share of measured versus filled frames, and the coverage score. **A clip with coverage under 0.7, under 20 fps, without a quality score, or whose events cannot be found is skipped, not compared.** A measure whose window was mostly filled is listed under "not checked".

The noise floors and minimum changes in `metrics.ts` are set by reasoning, not from a validation study. Treat them as a starting point.

## Load note

When counter-rotation rises and is over 30 degrees (a mixed action), or trunk side-bend at release rises, the card adds a note that this "is worth checking with a coach". It never diagnoses, and says it is an estimate from phone video. The change behind the note is always among the findings.

## Who can see it

`action_baselines` and `action_baseline_clips` (migration `20261128000001`, **staging only until applied on purpose**): the player has full access to their own rows. A club coach can read, never write, and only when the player has switched sharing on, the coach is an active `coach` in a club the player is an active member of, and the player is not a junior (the same exclusion other personal-data views use). Club admins, other players and anon get nothing. Checked in `src/__tests__/sql/action-baseline-rls.sql`.

## Tests

`action-change.test.ts` uses made-up bowlers (`helpers/bowler-synth.ts`) built from joint angles chosen in the test, so every true value is known. No real player, broadcast or private clip is used as data or fixture. Known changes are found, small changes and ordinary variation are not (at most 3 false flags in 60 repeat clips), and low-coverage clips are skipped.
