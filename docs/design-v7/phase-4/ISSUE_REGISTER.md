# Phase 4 issue register

Severity: **P0** blocks release or is unsafe; **P1** should be resolved before the application redesign ships; **P2** polish or hardening. Complexity: S under a day, M a few days, L a week or more. Status for all items: open, audit only. IDs continue the numbering of the Phase 3 register where noted.

## P0

None found. No safeguarding bypass or data exposure was identified in the source read. This is a statement about the files reviewed, not a security audit.

## P1

| ID | Area | Finding | Source | Complexity |
|---|---|---|---|---|
| P4-01 | Home, Schedule | Live link to parked `/availability` redirects to `/dashboard` | `TodayPlayer`, `PlayerSchedule`, `proxy.ts` | S |
| P4-02 | Home | "Clips analysed" capped at 30 | `PlayerProgress` | S |
| P4-03 | Home | Clip and session links go to generic `/analyse` | `PlayerProgress` | S |
| P4-04 | Home | Zero, unavailable and failed look the same (fail open) | `PlayerProgress`, `PlayerSchedule`, `getMyFixtures` | M |
| P4-06 | Schedule | No bookings, plan or lessons on Schedule | `PlayerSchedule` | M-L |
| P4-07 | Analysis, coaching | 3D replay and "Clip or 3D review" exist; public claims removed | `/analyse?view=3d`, `coaches/[id]`, checkout | S (decision) |
| P4-09 | Analysis | "Bowling arm straightness" near legality language | `pose-metrics.ts` | S |
| P4-10 | Analysis, Progress | Uncalibrated speed charted with km/h and delta | `ball-track.ts`, `coaching-history` | S-M |
| P4-11 | Analysis | Technique mark from unvalidated ranges, labelled only in detail | `pose-metrics.ts` | S |
| P4-12 | Academy | Only 20 of 60 lessons written | `academy.json` | S (copy) |
| P4-14 | Wellness | Junior content exists but nav hides it; route guard unverified | `hubs.ts`, `wellness/page.tsx` | M (decision) |
| P4-15 | Community | Entire tab closed at launch; entry points must not imply otherwise | `communityOpen` | S |
| P4-19 | Commerce | Coach and Parent plans purchasable without the player switch (Phase 3 register) | `checkout.ts` | M |
| P4-30 | Analysis | Framing guidance only after a failure | `AnalyseClient` | S |
| P4-31 | Analysis | 2,399-line client component | `AnalyseClient.tsx` | L |
| P4-40 | Progress | Three progress summaries with different windows | Home, My Progress, Academy progress | M |
| P4-44 | Academy | Analysis to lesson mapping is coarse (about four lessons) | `fixit-map.ts` | S (copy) / M |
| P4-49 | Wellness | Mood data sensitivity, who can see it | `readiness` API | M (decision) |
| P4-53 | Community | Reporting and moderation controls not located | `components/community` | M |
| P4-57 | Coach AI | No AI label or safety line in the chat | `ChatMessage`, `ChatWindow` | S |
| P4-58 | Coach AI | Paid requirement discovered only after sending | `api/ai/companion` | S-M |
| P4-59 | Coach AI | Prompt states 500 Scores = 1 pound; rate unresolved | `lib/ai/companion.ts` | S (Phase 7) |
| P4-64 | Coaching | "qualified coaches" not enforced | `coaching/page.tsx` | S |
| P4-65 | Coaching | Clip sharing, retention and revocation not shown or verified | coach review flow | M |
| P4-69 | Profile | No settings hub; deletion UI not located | `profile/*` | M-L |
| P4-74 | Scores | Rate conflict (100 vs 500 per pound) | `SCORES_CONVERSION_AUDIT.md` | M (decision) |
| P4-80 | Design system | About 1,335 inline style objects, hard-coded colours | `app/(dashboard)` | L |
| P4-88 | Accessibility | Chat replies not announced; no live region | `ChatWindow` | S |

## P2

P4-05, P4-16, P4-22, P4-24, P4-32 to P4-38, P4-41 to P4-43, P4-45 to P4-48, P4-50 to P4-52, P4-54 to P4-56, P4-60 to P4-63, P4-66 to P4-68, P4-70 to P4-73, P4-75 to P4-79, P4-81 to P4-87, P4-89, P4-90. See the area files for wording and source locations. Notable: five web nav definitions (P4-22), Glyph header comment stale and silent fallback dot (P4-84), mixed breakpoints (P4-82), muted-text contrast unmeasured (P4-83), naming collisions "Score" and "Scores" (P4-87).

## Not verified (cannot be turned into findings yet)

Rendered appearance at 1440 and 390; every empty, pending and failed analysis state; clip storage and visibility; coach access to wellness data; keyboard and screen reader behaviour of video controls; payment flows; Expo parity of copy and metrics.
