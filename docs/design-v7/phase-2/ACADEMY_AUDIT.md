# Phase 2 audit: Academy pillar page

Audit only. Nothing on this page has been redesigned or changed. Route `/pillars/academy`, rendered by `src/app/pillars/[slug]/page.tsx` -> `SubpageV6` -> `renderSubpage` (`src/components/v6/subpage.template.tsx`), with all copy in `src/components/v6/site-content.ts`.

**Metadata (generated):** title `Academy: Never stop learning.`; description `Short drill plans matched to your fix, so every session at nets has a purpose. Finish plans and earn Scores.`.

**Capture notes:** screenshots at 1440x900 (1x) and 390x844 (2x, touch), Chromium, development server with locally served copies of Barlow Condensed (800) and Inter so the intended fonts render (verified loaded via `document.fonts`). The small "Rendering..." pill at bottom left of some crops is the Next.js development indicator, not site UI. Crops of single sections show the fixed navigation overlapping the top edge; that is a capture artefact. Full-page captures: `screenshots/academy-1440-full.jpg`, `screenshots/academy-390-full.jpg`. Firefox, WebKit and a physical device were not available.

**Creative direction for this pillar (from the brief):** Structured coaching and education. Teal with navy and warm ivory. Practical programmes, drills and progression. Avoid a generic course-marketplace look.

**Page-wide structural finding.** The four pillar pages are one template with swapped copy and accent colour. Section heights are identical (hero 929px, How 612px, app 1,211px, Roles 463px, CTA 429px at 1440) and the section order, grid, card style and type scale do not change. The brief asks that pillars are not identical templates with different accents. See `SHARED_COMPONENTS.md`.

**Page-wide accessibility and mobile notes.** One `main` landmark and a keyboard-operable tablist now exist (Phase 1 closure). Eyebrows and tab labels are 12px uppercase. Phone mocks are decorative and should be `aria-hidden` with the information carried by the text beside them (to verify in a screen reader). On mobile the app showcase stacks to one column, the phone scales to roughly 0.7 to 1.0, and the five-tab bar labels ("Community", "Wellness") sit very tight at 390px.

---

## Section-by-section audit

### Hero

**Screenshots:** `screenshots/academy-1440-top.jpg`, `screenshots/academy-390-top.jpg`

**Exact copy (rendered):** ACADEMY | Never stop learning. | Short drill plans matched to your fix, so every session at nets has a purpose. Finish plans and earn Scores. | Start for free | [ SEE IT IN THE APP ]

**Visual structure:** Two-column hero (copy 6 of 12 columns, 4:5 photograph in 5 columns, max height 72vh) on navy. Accent-dot badge, two-line display H1 with the second line in the pillar accent, 18px lede capped at 46ch, lime pill CTA and a bracketed text link to #app.

**Imagery and iconography:** `/site/photos/03.webp`, alt "Cricket ball beside a row of training cones". Reads as a generic practice still; no coach, no learner, no ground.

**Animation:** Reveal system in `v6/motion.ts`: `data-a-t` (text slide-up from a clip), `data-a-h` (headline), `data-a-p` (paragraph), `data-a-o` (opacity), `data-a-l` (hairline scaleX), `data-in-view` triggers; pill hover swap (`data-pill-a/b`). Reduced motion applies the final state.

**Findings**

- *UX:* Hero photo has no people and little sense of coaching. The page opens with a motivational slogan, not a programme.
- *Generic or AI-sounding:* "Never stop learning." is a generic education slogan that could sit on any course site, the opposite of the brief.
- *Product claims:* "matched to your fix" is supported in part (`fixit.ts`). "Finish plans and earn Scores": launch rules in `src/lib/scores/launch.ts` pay 15 for a drill and 10 for a lesson, once a day, behind `LAUNCH_SCORES_ENABLED`; the amount and availability should not be implied.
- *Accessibility:* Same as other pillars.

**Recommended design and content improvements:** Lead with a coach-led image (a session, a whiteboard, a cone drill with a person) and a programme-first headline such as a named pathway. Use teal on navy with ivory.

**Source:** `src/components/v6/subpage.template.tsx 20-67`; copy in `src/components/v6/site-content.ts` (page `academy`).

**Complexity and dependencies:** Medium. New photography; copy.

---

### How it works

**Screenshots:** `screenshots/academy-1440-how.jpg`, `screenshots/academy-390-how.jpg`

**Exact copy (rendered):** HOW IT WORKS | Practice with purpose. | STEP 01 | Get a plan | Your fix from Analysis turns into a short plan of two or three drills. | STEP 02 | Do the drills | Follow clear demos at nets or at home and tick each one off. | STEP 03 | Compare | Film one over again to see if the fix is taking hold.

**Visual structure:** Full-width band in `--su-cream` (#F0E2BE, not the Phase 1 ivory #F5F4EF) with an eyebrow, display H2 and three numbered steps separated by hairlines. Text only: no imagery or iconography.

**Imagery and iconography:** None. Text on cream.

**Animation:** Reveal system in `v6/motion.ts`: `data-a-t` (text slide-up from a clip), `data-a-h` (headline), `data-a-p` (paragraph), `data-a-o` (opacity), `data-a-l` (hairline scaleX), `data-in-view` triggers; pill hover swap (`data-pill-a/b`). Reduced motion applies the final state.

**Findings**

- *Product claims:* "Your fix from Analysis turns into a short plan of two or three drills." conflicts with `fixit.ts` (one lesson and one drill per low mark). A weekly plan exists (`/academy/plan`, `plan-build.ts`), but the link between the two is not as described. "Follow clear demos at nets or at home" needs a check that every drill has a demo.
- *Terminology:* "nets" and "overs" are right. "Compare: Film one over again" is a good, sporting instruction.
- *Colour:* Same cream band as every pillar; teal never appears, so the page does not feel like Academy.

**Recommended design and content improvements:** Rebuild as a progression ladder (assess, plan, practise, retest) with pathway names drawn from `src/lib/academy/pathways.ts` (verify which are live).

**Source:** `src/components/v6/subpage.template.tsx 69-96`; copy in `src/components/v6/site-content.ts` (page `academy`).

**Complexity and dependencies:** Medium. Needs pathway content decisions.

---

### In the app (showcase)

**Screenshots:** `screenshots/academy-1440-app.jpg`, `screenshots/academy-390-app.jpg`

**Exact copy (rendered):** IN THE APP | Drills, plans and Scores. | 01 | Academy | Short drill plans built around your fix. Tick them off as you go. | PLAN | 1 of 3 | DRILL | 5 min | ILLUSTRATIVE | 02 | Coach AI plan | Ask Coach AI what to work on and it points you to the right plan. | STATUS | Live | PLAN | 3 drills | ILLUSTRATIVE | 03 | Scores | Finish plans and check-ins to earn Scores. | BALANCE | 1,250 | EARNED TODAY | +100 | ILLUSTRATIVE | 9:41 | Academy | FRONT ARM HOLD | 1 OF 3 | Shadow bowling | 10 reps | Target cone | 2 overs | Film and compare | 1 over | Coach AI | LIVE | What should I work on this week? | One thing: your front arm. Three short Academy drills are lined up for you. | Illustrative conversation | PLAN | Front arm hold · 3 drills · 12 min | Scores | BALANCE | 1,250 Scores | Drill plan complete | Front arm hold | +50 | Daily check-in | Wellness | +20 | Session analysed | Analysis | +100 | Redeem | Use Scores on rewards | Academy | Coach | Scores

**Visual structure:** Left: vertical tablist of 3 app screens (number, label, accent dot, one-line description, two HUD tiles and an "Illustrative" tag). Right: a phone mock in a raised navy panel with a five-tab (or per-page) bottom bar. Block-based screens from `site-content.ts`.

**Imagery and iconography:** Phone mock: Academy progress ("Front arm hold, 1 of 3", three drills with photographs), Coach AI chat, Scores wallet. Phone bar shows only Academy, Coach and Scores, unlike the five-tab bar on Analysis.

**Animation:** Reveal system in `v6/motion.ts`: `data-a-t` (text slide-up from a clip), `data-a-h` (headline), `data-a-p` (paragraph), `data-a-o` (opacity), `data-a-l` (hairline scaleX), `data-in-view` triggers; pill hover swap (`data-pill-a/b`). Reduced motion applies the final state.

**Findings**

- *Product claims:* Screen two is headed "Coach AI plan" with a "LIVE" chip and "Status: Live". Coach AI availability depends on encrypted environment settings that could not be read, so "Live" is unverified. Screen three shows "Balance 1,250", "Earned today +100" and rows "+50 drill plan", "+20 daily check-in", "+100 session analysed" which do not match the launch point values (drill 15, check-in 5, clip 20). Scores amounts must be removed or aligned with the approved rules by the Scores workstream.
- *UX:* Inconsistent phone nav between pillars (three tabs here, five on Analysis). Large empty zone above the tab list on desktop.
- *Sporting authenticity:* "Shadow bowling, 10 reps", "Target cone, 2 overs" and "Front arm hold" are credible. Drill thumbnails are small atmospheric photographs, not demonstrations.
- *Mobile:* Works at 390px; the phone panel is tall and the three tabs push the demo below the fold.

**Recommended design and content improvements:** Show one real drill with a short demonstration clip, a pathway progress view and the coach feedback loop. Remove all Scores figures from this page, or link to `/scores` instead.

**Source:** `src/components/v6/subpage.template.tsx 99-520`; copy in `src/components/v6/site-content.ts` (page `academy`).

**Complexity and dependencies:** High. Real captures; Scores sign-off; coach content.

---

### Why it works

**Screenshots:** `screenshots/academy-1440-benefits.jpg`, `screenshots/academy-390-benefits.jpg`

**Exact copy (rendered):** WHY IT WORKS | Short, focused, matched. | Matched to your fix | Plans come from your own clip, not a generic list. | Minutes, not hours | Most drills take five minutes or less. | Clear demos | Every drill has a short demo to follow. | Earn Scores | Finishing a plan earns Scores.

**Visual structure:** Eyebrow, H2 and a four-up card grid (accent dot, tag, 26px display title, 15px body) on `--su-surface-1`.

**Imagery and iconography:** None; text cards.

**Animation:** Reveal system in `v6/motion.ts`: `data-a-t` (text slide-up from a clip), `data-a-h` (headline), `data-a-p` (paragraph), `data-a-o` (opacity), `data-a-l` (hairline scaleX), `data-in-view` triggers; pill hover swap (`data-pill-a/b`). Reduced motion applies the final state.

**Findings**

- *Generic or AI-sounding:* "Short, focused, matched." is clipped marketing rhythm. "Minutes, not hours" and "Most drills take five minutes or less" need a data check; the drill library (`content.ts`) is the source.
- *Product claims:* "Plans come from your own clip, not a generic list" is supported in part by `fixit.ts`. "Every drill has a short demo" is unverified. "Finishing a plan earns Scores" restates a Scores claim.

**Recommended design and content improvements:** Describe the programme structure (pathways, levels, certificates: `academy-certificate`, `academy-pathway` screens exist in the Expo app).

**Source:** `src/components/v6/subpage.template.tsx 558-591`; copy in `src/components/v6/site-content.ts` (page `academy`).

**Complexity and dependencies:** Low to medium.

---

### Every role

**Screenshots:** `screenshots/academy-1440-roles.jpg`, `screenshots/academy-390-roles.jpg`

**Exact copy (rendered):** EVERY ROLE | How Players, Coaches and Parents use it. | PLAYERS | Work through a plan between net sessions. | COACHES | Assign short drills to match the cue you sent. | PARENTS | See the next session and the drills that go with it.

**Visual structure:** Eyebrow, H2 and three role cards (Players, Coaches, Parents) linking to `/roles/*`.

**Imagery and iconography:** None; text cards.

**Animation:** Reveal system in `v6/motion.ts`: `data-a-t` (text slide-up from a clip), `data-a-h` (headline), `data-a-p` (paragraph), `data-a-o` (opacity), `data-a-l` (hairline scaleX), `data-in-view` triggers; pill hover swap (`data-pill-a/b`). Reduced motion applies the final state.

**Findings**

- *Product claims:* "Assign short drills to match the cue you sent" (coach) is plausible (`src/lib/academy/roles.ts`) but unverified in the UI.

**Recommended design and content improvements:** Differentiate with coach-pathway and parent-progress imagery.

**Source:** `src/components/v6/subpage.template.tsx 593-627`; copy in `src/components/v6/site-content.ts` (page `academy`).

**Complexity and dependencies:** Low.

---

### Final call to action

**Screenshots:** `screenshots/academy-1440-start.jpg`, `screenshots/academy-390-start.jpg`

**Exact copy (rendered):** Start your first plan. | Free to start. Junior safeguarding on by default. | Start for free

**Visual structure:** Large H2, one reassurance line and a lime pill CTA to `/auth/sign-up`.

**Imagery and iconography:** None.

**Animation:** Reveal system in `v6/motion.ts`: `data-a-t` (text slide-up from a clip), `data-a-h` (headline), `data-a-p` (paragraph), `data-a-o` (opacity), `data-a-l` (hairline scaleX), `data-in-view` triggers; pill hover swap (`data-pill-a/b`). Reduced motion applies the final state.

**Findings**

- *Copy:* "Start your first plan." is clear and fine.

**Recommended design and content improvements:** Keep.

**Source:** `src/components/v6/subpage.template.tsx 708-724`; copy in `src/components/v6/site-content.ts` (page `academy`).

**Complexity and dependencies:** Low.

---

## Summary of priorities

See `PRODUCT_CLAIMS_REGISTER.md` for the status of every claim on this page and `SHARED_COMPONENTS.md` for what a page-specific design would change in shared code.
