# Estimated pace presentation

Presentation change only. No Net Lab algorithm, threshold or model was changed.

## What exists
- Python service (`netlab/netlab/metrics.py`, `config.py`): release-point pace as a low to high km/h range with a confidence of low or medium. High is disabled (`allow_high_confidence=False`) until radar validation. It depends on the pitch calibration (4 to 6 marked points), an assumed release point and height, a drag constant and the frame timing. Under 120 fps, a short track or a late first detection caps it at low.
- Web tracker contract (`lib/net-lab/tracker.ts`): carries ONE number, `ballSpeedKph`. The range and confidence are not part of the contract and are not stored.
- Web contest (`lib/net-lab/contest/fit.ts`): `pace` is the speed at the FIRST DETECTION of the ball, not at release.

## What changed
- Contest result card: tile is "Estimated pace at first detection", shown only at or above the existing call confidence threshold (`LOW_CONFIDENCE`), otherwise withheld. Note beneath: estimated from the pitch calibration and video tracking, not radar-validated.
- Net Lab session screen: "Release speed" is now "Estimated pace", with the same note and a statement that a range and confidence are not stored for the ball.
- The two figures are labelled differently and never presented as equivalent.

## Not done, and why
- The actual low to high range and confidence classification cannot be shown on the web yet: they are not in the tracker contract or the stored ball. Showing them needs a contract and storage change (new optional fields, a migration), which was outside this presentation change. Nothing is manufactured in the meantime.
- Browser-side single-clip analysis (`BallTrackClient`, `LowerThird`, `PitchMap`) is unchanged. Its "Release speed" label is asserted by the Expo parity test (`expo.net-lab.test.ts`) and the native app must not be modified here; it already carries a "rough estimate" calibration note. Owner decision: align web and native labels together.
- Not verified on a physical phone, Firefox, WebKit or a screen reader.
