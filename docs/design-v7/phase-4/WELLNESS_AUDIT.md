# Wellness audit

Audit only. Sources: `src/app/(dashboard)/wellness/**`, `components/wellness/**`, `lib/wellness/**`, `src/content/v1/wellness.json`, `app/api/wellness/{readiness,fitness,recovery}`.

## Content structure

Six sections: Overview (check-in and trend), Mental Skills (six one-minute skills), My Routine (pre-match and pre-net checklist), Recovery (rest, workload, red flags), Fitness (four cricket sessions by age band: under 11, 11 to 13, 14 to 17, 18 plus), Support (people to talk to).

## Check-in (verified wording)

"How are you today? Four taps. 5 is always the good end of the scale." Questions: Sleep (Poor night to Slept well), Mood (Low to Great), Soreness (Very sore to Fresh), Stress (Very stressed to Calm). Tie rule for choosing the tip: Sleep, then Soreness, then Stress, then Mood. Trend appears after three check-ins ("Your trend starts after 3 check-ins."). Tips are short and non-clinical; the soreness tip says "tell your coach or physio" (adult) or "tell a grown-up you trust" (under 13 rule). A "Need to talk to someone?" card links to Support.

## Handling and privacy

- API routes call `refuseIfLocked`. Data is the player's own readiness row. Who can read it (coach, parent, club admin) was **not verified**; do not state in copy that it is private or shared until checked.
- No injury prediction or diagnosis found. The AI plan prompt forbids diagnosis. The recovery content uses "red flags" language; read in a rendered page before editing.

## Findings

- **P4-14 (P1) Junior access contradiction.** Content is written for under-13s (`under13Rule`, Fitness has an Under 11 band) but the nav hides Wellness for juniors (`hideForJunior`), and `/wellness/page.tsx` itself does not check age. Whether `proxy.ts` or the layout blocks juniors by URL was not verified, so treat direct access as unconfirmed rather than possible or impossible. Owner decision needed: either junior Wellness is intended (then show it with safeguarding review) or it is hidden (then guard the routes). Do not change in Phase 4.
- **P4-49 (P1)** Mood data is sensitive. Adult opt-in, retention and who can see it need a decision before promotion (carried from Phase 3).
- **P4-50 (P2)** Three of the six pages have no `h1` in the page file except through `WellnessFrame` (which does render one).
- **P4-51 (P2)** Support card "See Support" target and the content of Support (named services) need an editorial check that numbers and services are current.
- **P4-52 (P2)** `TrendChart` accessibility (text alternative for the chart) not verified.
