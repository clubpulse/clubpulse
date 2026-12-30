# Pillar pages: claims audit and copy plan (CR-C)

Scope: `/pillars/analysis`, `/pillars/academy`, `/pillars/wellness`, `/pillars/community`. Every sentence on the redesigned pages traces to existing product behaviour, the protected RC2 copy or the RC1/RC2 safeguarding documents. Nothing here is new product capability.

## Claims kept (source in brackets)
| Page | Claim | Source |
|---|---|---|
| Analysis | Film a net session on a phone, side on, whole action in frame | existing page and `public/site/media/how-to-film.png` |
| Analysis | Action read frame by frame, ball path shown, 3D replay available | existing page; replay runs on the 33-point pose (TECHNICAL_STATUS_AND_BLOCKERS.md) |
| Analysis | One priority fix, linked to an Academy plan | existing page, site-content `players` |
| Analysis | Bowling and batting | existing page |
| Analysis | Pose analysis not yet biomechanically validated | existing `/players/analysis` wording |
| Academy | Fix becomes a plan of two or three drills; demos; tick off; film again to compare | site-content `academy` steps |
| Academy | Lessons, pathways, daily games and practice plans | site-content `players` Academy benefit |
| Academy | Coach AI points to the right plan | site-content `academy` Coach AI screen |
| Academy | Finishing plans earns Scores; 100 Scores = GBP 1 | site-content, RC2 pack-pricing facts |
| Wellness | Check-in covers sleep, mood, soreness and stress, each scored 1 to 5, optional private note | `src/lib/wellness/readiness.ts` |
| Wellness | Weekly view of load; plain-English summary line, general not medical | `readiness.ts`, `trend.ts`, existing page |
| Wellness | Private by default; adults can opt in to share weekly averages with senior club coaches; notes never shared | site-content `players` benefit |
| Wellness | Junior Wellness is age-appropriate and subject to parental consent and safeguarding controls; coaches and clubs never see a junior's readiness; support links always open | pages-logic (RC2-C text), JUNIOR_WELLNESS_SAFEGUARDING_REVIEW.md, SUPPORT_SIGNPOSTING_VERIFICATION.md |
| Community | Senior feed by default; Respect and Reply only; no public scores | existing page |
| Community | U-18 spaces separate, age-banded, off by default, switched on only by a verified parent; no direct adult-to-child messaging | site-content `community` |
| Community | Posts, replies and profiles are checked before others see them; if the check cannot run the text is held for ShiftUp review; reports are reviewed by ShiftUp staff | `src/lib/community/moderation.ts`, `review.ts` |

## Claims corrected or removed
| Old claim | Action | Why |
|---|---|---|
| Wellness "a ten second check-in", "10 seconds", "3 bars: sleep, soreness, energy", "5 steps" stat strip | Removed. Check-in described as four short scales | Nothing measures ten seconds; the real check-in has four scales (sleep, mood, soreness, stress), not "energy". The protected homepage copy still says "sleep, soreness and energy"; flagged for the homepage owner, not changed here |
| Wellness "A parent can view a junior's check-ins" | Removed | Not supported by the RC2 junior Wellness review (check-in is 14 to 17 with consent; coaches and clubs never see it). Replaced by the review's wording |
| Academy "Most drills take five minutes or less" | Removed | Unsupported figure |
| Academy "12 min" plan time in sample | Not used | Illustrative figure with no source |
| Analysis "Phone only. No sensors or special kit" | Softened to "a phone is the only kit needed to film" | Retains the filming requirement, drops an absolute |
| Community feed sample "Seam bowler posted a progress clip" with stock photo | Replaced by product capture and PhotoSlot | No authentic photograph cleared |
| Community U-18 animated switch | Removed | Brief: no animated consent or access switch implying unsupported function |
| Analysis hero/section photographs `public/site/photos/*` | Not used | Provenance unverified (MEDIA_PROVENANCE_REGISTER.md) |

## Not claimed anywhere
GVHMR or reconstruction as live; measurements, speeds, angles, accuracy; curriculum or drill names; qualifications; statistics; testimonials; junior Community or messaging as available.
