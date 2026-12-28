# Players page specification

Route `/roles/players`. Component `src/components/public/players/PlayersPage.tsx`, copy `players/copy.ts`. Title "Cricket Player Development | ShiftUp".

## Structure
Hero ("TAKE OWNERSHIP OF YOUR GAME.", given lede, CTA "Start for free" to `/auth/sign-up`) then eight sections: a sample week (Monday review technique, Wednesday targeted drill, Friday match-day preparation, Saturday match, Sunday reflect; labelled as an example, not a real player), Analysis ("Understand what to work on."), Academy ("Take your learning into the nets."), Progress (record, review, practise, compare), Wellness ("Prepare for your next performance."), Memberships (prices read from `PLANS`), and a closing call to action ("Make your next session count."). Cricket terms are used for the work itself (nets, drills, match day).

## Corrections made (P0)
- Coach AI "Live now" removed. Analysis is described as film or upload, review and compare.
- Invented precise measurement (118.4 km/h) removed.
- Pricing caps, Scores multipliers and Coach AI session allowances removed.
- Wellness wording: "Your individual wellness check-ins and personal notes remain private. Junior players' wellness responses are not shared with parents or coaches."

## Held for owner decision
The sentence "Adults can choose to share weekly wellness averages with their club coaches" is not published. The database function exists but no app or web code lets an adult opt in, so it would describe a feature visitors cannot use. Full wording is stored in `public/wording.ts` (`WELLNESS_PRIVACY.heldFull`).

## Composition
Reuses Phase 2 primitives (Band, Eyebrow, H1/H2, Lede, Cta, TextLink, SampleTag, Note, Figure, MediaSlot) and `Tabs`. Page-specific layout lives in `public/public.css`.
