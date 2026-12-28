# Measurement limitations (Phase 4.1)

- **Speed (single clip):** `lib/analysis/ball-track.ts` `estimateSpeed` assumes the frame is about one pitch wide (20.12 m) and returns `calibration: null`. It is not a measurement, so numeric km/h is no longer shown in progress charts, session reports, ball track or the pitch map. The ball-track note says no pitch calibration was done.
- **Net Lab speed (`net_lab_balls.ball_speed_kph`, "Pace" contest):** a separate stump-scale server path. Left unchanged and flagged for the commercial/editorial review: the units need confirming before any public claim.
- **Swing** is in pixels, not metres. Left as is, documented.
- **Elbow angle** is a 2D angle in one camera view. It cannot separate camera angle from true arm movement. It is not a legality test.
- **Technique assessment** is a SHIFTUP mark from pose checkpoints. It is a guide for practice, with confidence caps, not a coaching grade.
- **3D movement visualisation** is a reconstruction from picture points (the RTM models give image points only, no real-world metres). It is a visual aid, not lab-grade capture. Recorded footage and the reconstruction must stay visibly separate. The tab now reads "3D movement visualisation" to assistive technology (visible label stays "3D"). Public 3D claims are not restored until an authenticated browser review. "Clip or 3D review" (`lib/payments/checkout.ts`) is a paid-service name and is untouched.
