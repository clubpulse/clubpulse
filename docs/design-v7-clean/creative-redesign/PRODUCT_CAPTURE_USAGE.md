# Product capture usage (CR-F pages)

Source: `public/site/product/<screen>-<audience>-<desktop|phone>.webp` (1920x1200 desktop, 780x1688 phone). Every capture was opened at full size. Crops are fractions [x, y, w, h] of the capture, applied by `Shot` (`pages/pillars/shared.tsx`). Every caption ends "Illustrative screen with synthetic data." No production functionality was changed to improve a capture.

## Used, pass

| Capture | Device | Crop | Page | What it shows | Result |
|---|---|---|---|---|---|
| replay-3d-adult-player | desktop | [0.245,0.135,0.68,0.8] | Analysis hero; Coaches replay | 3D replay with play control and scrubber; in-image note says estimated, not motion capture | Pass |
| replay-3d-adult-player | phone | [0,0.1,1,0.52] | Players step 1; Players hero overlay (uncropped) | Same, on a phone | Pass |
| pitch-map-adult-player | desktop | [0.3,0.1,0.44,0.68] | Analysis, Ball tracking | Bounce point, 118 kph, 9px swing; note that swing is in video pixels | Pass |
| player-progress-adult-player | desktop | [0.2,0.195,0.775,0.365] | Analysis, Session on session | Technique mark and recent sessions. Crop excludes the dev banner | Pass (crop only) |
| academy-home-adult-player | desktop | [0.33,0.28,0.51,0.43] | Academy hero | Daily cricket question and levels. Crop excludes the age-group line and CTA | Pass (crop only) |
| academy-home-adult-player | phone | [0.03,0.3,0.94,0.53] | Players step 2 | Same, phone; crop avoids the row clipped by the nav | Pass (crop only) |
| wellness-overview-adult-player | desktop | three crops (check-in; readiness trend; support panel) | Wellness | Four scales (sleep, mood, soreness, stress); trend; support link | Pass |
| wellness-overview-adult-player | phone | [0.06,0.1,0.9,0.61] | Players step 3 | Check-in | Pass |
| community-feed-adult-player | desktop | [0.24,0.13,0.7,0.34] | Community | Tabs, composer, feed note. Crop excludes the placeholder post below | Pass (crop only) |
| coach-home-coach | desktop | [0,0,1,0.79] | Coaches hero | Roster, sessions, clips, next session. Crop excludes a clipped panel | Pass (crop only) |
| my-juniors-parent | phone | [0,0.08,1,0.66] | Parents | Linked juniors and consent status | Pass |
| junior-record-parent | phone | [0.04,0.37,0.92,0.53] | Parents | Consent rows only. Crop excludes DOB, emergency contact and medical notes | Pass (crop only) |
| player-schedule-adult-player | phone | [0.04,0.08,0.92,0.5] | Players step 4 | Fixtures and availability | Pass (sparse) |

## Reviewed and removed

| Capture | Reason | Replaced by |
|---|---|---|
| academy-lesson, academy-states | Placeholder wording for layout; coming-soon states | Photo slots `academy-drill-nets`, `academy-pathway-outfield` |
| community-feed (posts) | "Placeholder post for layout" | Crop to tabs and composer; photo slot `community-hero` |
| video-analysis-pose | Placeholder joint angles; contradictory synthetic text | Built SVG charts and ball-tracking capture |
| performance | Streak text and contradictory line | player-progress crop |
| video-analysis | Dev-only strip "Skip to highlights (dev)" | none |
| net-lab (phone) | Shows "Unauthorized" | none |
| net-lab-diagrams | Panel bottoms clipped by the viewport | `PitchMapChart` and `WagonWheelChart` (SVG, labelled illustrative) |
| club-squad, club-fixtures, club-dashboard | Truncated and placeholder club names; clipped table; "Off until moderation exists" | none on my pages |
| consent-list | Sparse; shows child ages | none |
| player-progress (phone) | Dev banner | none |

Not recaptured: the fixture gives no cleaner state for the failed screens, and the brief forbids changing product code for a screenshot. Phone captures carry a bottom nav overlay, hence all phone crops.
