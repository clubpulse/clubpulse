# Warm-up and fitness content: age-appropriateness review (RC2-B, brief section 12)

Status: **Implemented and verified by unit tests. No qualified youth strength and conditioning professional has reviewed any of this content. No review is claimed.** No programme was written or altered.

## What exists

| Content | File | Age handling before | Now |
|---|---|---|---|
| Four fitness sessions (speed and agility, strength for bowlers, core and rotation, mobility), each with a warm-up line, a table of sets and reps, a note and a cool-down line | `src/content/v1/wellness.json`, page `/wellness/fitness` | One programme for all. Open 14 to 17 with consent; closed under 14 | Unchanged for the full sessions |
| Age-banded basics (under 11, 11 to 13, 14 to 17, senior): strength, mobility, speed | `src/lib/wellness/fitness.ts`, `GET /api/wellness/fitness` | API returned **every** band, including the senior band, to any consented junior | A junior now receives **only their own age group** (14 to 17 for a club-marked junior aged 18 or over). Unknown age: refused. Adults unchanged |
| Warm-up and cool-down lines | inside the four sessions | Not separable | New feature `warmup_general` |

## General versus advanced

| Class | Items | Access |
|---|---|---|
| General preparation | The four warm-up lines (jog, leg swings, high knees, side shuffles, bodyweight squats, arm circles, hip circles, gentle trunk turns, marching) and four cool-down lines (walking, easy stretches, child's pose, slow breathing) | New: with parental consent, any age. Shown as plain lists with no sets, reps, distances, timings of effort, load, or session titles. Derived by code from the existing text; nothing added |
| Strength, speed and agility sessions, including the sprint, shuttle and plyometric-style items | Sessions 1 to 3 tables | Unchanged: 14 to 17 with consent; closed under 14 |
| Mobility session | Session 4 | Same as above (part of the programme) |
| Age-banded basics | `FITNESS` | Own age band only, with consent |

A consented junior under 14 who opens Fitness sees the existing "not open to your age group yet" notice, then the general warm-up and cool-down lists.

## Content needing qualified youth S&C review before any wider use

Flag `FITNESS_NEEDS_QUALIFIED_COACH_REVIEW` is still `true`. Do not treat the following as reviewed.

1. All four sessions, in particular: 5-10-5 shuttle and sprint repeats with 45 to 60 second rests (session 1), standing sprint starts (1), bounds (14 to 17 band), loaded squats and reverse lunges at 3 x 8 to 10 (2), plank durations for juniors (2, 3), the statement "Adults may add light weights" (2), and the 14 to 17 band's "add a little load only with a coach".
2. Whether the warm-up lines themselves (a 5 minute jog and dynamic moves) suit every age from under 11. They look conventional, but no one qualified has said so.
3. Whether "Stop if anything feels sharp" is sufficient safety wording for juniors, and whether a supervising adult should be required under a stated age.
4. The under 11 and 11 to 13 bands, which are play-based and bodyweight, and are currently open with consent through the API and the older native screen `expo/app/warmup/fitness.tsx`.
5. Bowler workload advice and the ECB workload tables on the Recovery page (already age-banded; sourced, but not re-reviewed here).

## Left restricted

Anything in the programme that is not a warm-up or cool-down line stays closed under 14. Mood and soreness check-ins stay 14 to 17 with consent. No new wording about age-specific exercise was invented.

## Tests

`rc2.support-signposting.test.ts`: warm-up open with consent at ages 10 and unknown; closed without consent; programme still closed under 14; every shown line exists in the content file; no sets, reps, weights or session titles; band filter returns one band for a junior, none for unknown age, all for adults. Existing `wellness.eligibility*` suites pass.

## Questions for the safeguarding lead and the qualified reviewer

1. Is the general warm-up suitable for under 11s as written? Who supervises?
2. Should the age-banded basics for under 14s stay open with consent until reviewed, or close until review?
3. Is 14 right for the strength programme?
