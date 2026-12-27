# Phase 2 audit: product claims register

Every product claim made on the four pillar pages, with what the repository shows. Status values: **Supported** (code present for the claim as worded), **Partly supported** (code present but narrower than the wording), **Unverified** (could not confirm from source or needs environment/product knowledge), **Contradicted** (source says otherwise), **Decision needed** (product owner choice).

Method: source search in the repository at branch `design/shiftup-v7-phase-2-audit` (from `ccb2ced5`). Environment-dependent items (encrypted or hidden environment values such as `COACH_CHAT_ENABLED`, `ANTHROPIC_API_KEY`, `UNDER_18_LOCK_ENABLED`) were not read, so their runtime state is unverified. Production behaviour was not tested. Screenshot references are in each page audit.

## Analysis (`/pillars/analysis`)

| # | Claim (exact) | Where | Status | Evidence / note |
|---|---|---|---|---|
| A1 | "Film a net session on your phone." | Hero lede | Supported | `src/lib/analysis/film-session.ts`, `clip-read.ts`; FAQ states phone only |
| A2 | "reads your action and the ball path" | Hero lede | Partly supported | Pose in `pose-metrics.ts`, `rtm-engine.ts`; ball in `ball-track.ts`, which notes no pitch calibration and a rough speed rule |
| A3 | "then gives you the one thing to change first" | Hero lede | Supported | `src/lib/academy/fixit.ts`, `src/lib/coach/one-fix.ts` |
| A4 | "SHIFTUP maps your action and where the ball went, frame by frame." | How, step 2 | Partly supported | `display-frames.ts`, `phase-stills.ts`; "frame by frame" as a user view unverified |
| A5 | "Get one priority fix and the drills that go with it." | How, step 3 | Partly supported | One lesson and one drill per low mark (`fixit.ts`), not several drills |
| A6 | "Release 118.4 km/h", "Line 0.12 m" (tagged Illustrative) | App HUD | Unverified / Decision needed | `ball-track.ts` estimates speed roughly; presenting precise numbers contradicts the "no illustrative measurements" direction; "Line 0.12 m" also conflicts with the phone tile "Line: Off stump" |
| A7 | 2D / 3D toggle and 3D replay image | App phone mock | Decision needed | The block is a static image (`/site/media/3d-front-on.jpg`); `NEXT_PUBLIC_3D_TECHNIQUE_ENABLED` is an open-PR flag per `src/lib/flags.ts` |
| A8 | "Prop the phone side on - Steady and at hip height" | Film a session screen | Contradicted | `film-guide.ts`: "chest height, phone level"; the page's own image says "Level, at chest height" |
| A9 | "A licensed filming guide is on the way." | Film a session screen | Decision needed | Roadmap statement; remove |
| A10 | "Front arm staying higher on more deliveries." (trend) | Sessions screen | Unverified | `progress.ts` exists; multi-session trend wording not confirmed |
| A11 | "No sensors or special kit. Your phone at the nets is enough." | Benefits | Supported | FAQ answer; `film-guide.ts` |
| A12 | "Read your bowling action or your bat path from the same app." | Benefits | Partly supported | `bat-line.ts`, `bat-read.ts`; depth of batting analysis unverified |
| A13 | "Every fix opens a short Academy plan to work on it." | Benefits | Partly supported | `fixit-map.ts` maps a mark to a lesson; not every metric, and not a plan |
| A14 | "Review shared clips and send one clear cue back." (coach) | Roles | Partly supported | `src/lib/coach/one-fix.ts`, `simple-read.ts`; share-and-reply flow unconfirmed |
| A15 | "Approve uploads and see what your junior is working on." (parent) | Roles | Supported | `src/app/api/upload-consent`; parent progress page shows technique clips and marks |
| A16 | "No wall of numbers." | Benefits | Decision needed | Conflicts with numeric HUD in the same page |

## Academy (`/pillars/academy`)

| # | Claim (exact) | Where | Status | Evidence / note |
|---|---|---|---|---|
| B1 | "Short drill plans matched to your fix" | Lede | Partly supported | `fixit.ts` (one drill) and `/academy/plan` (`plan-build.ts`); link between them unconfirmed |
| B2 | "Finish plans and earn Scores." | Lede, benefits | Decision needed | `src/lib/scores/launch.ts`: drill 15, lesson 10, clip 20, once a day; award path depends on `LAUNCH_SCORES_ENABLED` |
| B3 | "Your fix from Analysis turns into a short plan of two or three drills." | How, step 1 | Contradicted (partly) | One lesson and one drill per low mark in `fixit.ts` |
| B4 | "Follow clear demos at nets or at home" / "Every drill has a short demo" | How, benefits | Unverified | Drill library `src/lib/academy/content.ts`; demo coverage not checked |
| B5 | "Film one over again to see if the fix is taking hold." | How, step 3 | Supported | `src/lib/analysis/compare.ts` |
| B6 | "Most drills take five minutes or less." | Benefits | Unverified | Needs a data check against `content.ts` durations |
| B7 | Coach AI plan screen "Status: Live", chip "LIVE" | App screen 2 | Unverified | `COACH_CHAT_ENABLED` and `ANTHROPIC_API_KEY` are hidden/encrypted and were not read |
| B8 | "Balance 1,250 Scores", "Earned today +100", "+50 drill plan", "+20 daily check-in", "+100 session analysed", "Redeem: Use Scores on rewards" | App screen 3 | Contradicted | Launch rules pay 15 / 5 / 20; figures are not approved; Scores workstream owns values and redemption |
| B9 | "Assign short drills to match the cue you sent." (coach) | Roles | Unverified | `src/lib/academy/roles.ts` |

## Wellness (`/pillars/wellness`)

| # | Claim (exact) | Where | Status | Evidence / note |
|---|---|---|---|---|
| C1 | "A short check-in on sleep, soreness and energy" | Lede, how, benefits | Contradicted | Check-in asks sleep, mood and soreness (`expo/app/checkin.tsx`); web adds stress (`src/lib/wellness/readiness.ts`); no "energy" question |
| C2 | "Three quick five-step bars" / "Rate ... on a five-step scale" | How, benefits | Contradicted | Phone check-in is three taps with three options (Great/OK/Poor, Fresh/A bit sore/Very sore); web uses 1 to 5 scales |
| C3 | "A calm weekly view so heavy weeks are easy to spot." | How, step 2 | Partly supported | `src/lib/wellness/trend.ts`, `/wellness/recovery` |
| C4 | "Gentle prompts when a lighter session makes sense." | How, step 3 | Supported | One-line advice (`summary()` in `checkin.tsx`) |
| C5 | "Check-in 10 s", "Check-ins 4 / 7", "Load: Moderate" | App HUD | Unverified | Illustrative; "10 s" fits a three-tap flow |
| C6 | "Private by default - Only you can see them" | Privacy screen | Supported | Expo check-in intro "Private to you"; `src/app/(dashboard)/parent/progress/page.tsx` says check-ins stay private |
| C7 | "Junior accounts - Parent can view" | Privacy screen | Contradicted | Parent progress page: wellness check-ins, soreness, recovery and mood stay private to the child. Safeguarding-sensitive; correct first |
| C8 | "Keep an eye on your junior's workload." (parent) | Roles | Contradicted | Same source as C7 |
| C9 | "Spot heavy weeks before they turn into sore ones." | Benefits | Decision needed | Edges toward an injury-prevention claim; brief says avoid |
| C10 | "Not medical advice. If something persists, speak to your coach or a medical professional." | Benefits | Supported | `src/lib/wellness/content.ts` ("General preparation, not medical advice") |
| C11 | "Support your players with simple, safe guidance." (coach) | Roles | Unverified | No coach wellness feature found |

## Community (`/pillars/community`)

| # | Claim (exact) | Where | Status | Evidence / note |
|---|---|---|---|---|
| D1 | "Open to adult players on the web." | Lede, safeguarding | Supported (as reported) | `communityOpen()`, `juniorsOpen()` in `src/lib/community/service.ts`; runtime flags (`COMMUNITY_ENABLED`, `COMMUNITY_JUNIORS_ENABLED`) reported by the owner as adults on web only; not re-read |
| D2 | "not yet open to under-18s" / "Under-18s are kept out of adult spaces." | Safeguarding, benefits | Supported | `juniorsClosed` logic in `service.ts`; age rules in `age.ts` |
| D3 | "and is not available in the phone app" | Safeguarding | Decision needed | `src/lib/flags.ts` lists a Community tab on the launch phone bar and `expo/app/(tabs)/community.tsx` exists; every pillar phone mock shows a Community tab. Contradiction between page copy and mock |
| D4 | "Any future opening to under-18s would depend on parental verification and safeguarding approval." | Several | Decision needed | Roadmap statement; safeguarding owner to approve or remove (do not advertise disabled features) |
| D5 | "Respect and Reply. No public scores, no pile-ons." | How, benefits | Unverified | No reaction named "Respect" found in community code or the Expo app |
| D6 | "Post a session or a milestone when you want to." | How, step 2 | Partly supported | Feed and sessions code (`src/lib/community/sessions.ts`, `/community/feed`); AI moderation holds text (`moderation.ts`) |
| D7 | "Connect with players you train and play with." / "Adult coaches can take part" | Benefits, roles | Partly supported | `/community/connections`, `/community/clubs`; coaches' participation unverified |
| D8 | Feed with "Senior" chip, post by "Seam bowler" | App screen 1 | Unverified | Illustrative; not a real screen |
| D9 | "Under-18 account: Parent approval - Needed for under-18 accounts" toggle | App screen 2 | Decision needed | Depicts a control for a feature that is closed |

## Cross-page claims

| # | Claim | Status | Note |
|---|---|---|---|
| X1 | "Free to start. Junior safeguarding on by default." | Unverified | Generic; confirm wording with the safeguarding owner |
| X2 | Phone bar of Home, Analysis, Academy, Wellness, Community | Partly supported | Matches `src/lib/flags.ts` comment; conflicts with D3 |
| X3 | Net Lab references | Unverified | `NEXT_PUBLIC_NETLAB_CONTEST_ENABLED` is off unless "true"; do not mention |
| X4 | "Coach AI" session allowances and availability | Unverified | Hidden/encrypted environment values were not read |

## Highest priority before any pillar redesign

1. **C7 and C8** (parents can view check-ins): contradicted by source and safeguarding-relevant.
2. **B8** (Scores figures): contradicted and in the separate Scores workstream.
3. **D3** (Community phone availability): the page and the phone mock disagree.
4. **A6, A7, A8** (illustrative measurements, 3D toggle, camera height).
5. **C1 and C2** (check-in questions and scale).

## Phase 2 implementation corrections

| Page | Claim removed or corrected | Replacement and source |
|---|---|---|
| Wellness | Parents can view junior check-ins | Check-ins private; not shared through parent progress view (`parent/progress/page.tsx`) |
| Wellness | "Energy" question and five-step native bars | Native: Sleep, Mood, Soreness (`expo/app/checkin.tsx`); web: plus Stress, 1 to 5 (`readiness.ts`) |
| Academy | Fixed Scores amounts in demos; Scores wallet | Removed; earning rules untouched |
| Academy | Coach AI "Live" and plan claims | Removed (unverifiable) |
| Academy | Every analysis generates a multi-drill programme | One lesson and one drill per technical point (`fixit.ts`) |
| Academy | Review-pending pathways and lessons | Filtered programmatically via `COACH_REVIEW_LESSON_IDS` |
| Community | Native mobile Community demos | Desktop web demo with labelled sample content |
| Community | Parent approval toggle, "Respect and Reply" | Removed (no source) |
| Community | Implied parental enabling of under-18s | "Under-18s cannot currently use Community" |
| Community | Junior imagery (`12.webp`) | Adult grassroots imagery (`05.webp`) |
| Analysis | Precise speed and distance figures | Removed; no ball-path or speed claims |
| Analysis | 2D/3D toggle | Removed (3D behind `NEXT_PUBLIC_3D_TECHNIQUE_ENABLED`) |
| Analysis | Hip-height recording | Chest height (`film-guide.ts`) |
| Analysis | Trend and roadmap wording | Comparison described from `compare.ts` only |
