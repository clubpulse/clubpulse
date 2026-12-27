# Phase 2 audit: Wellness pillar page

Audit only. Nothing on this page has been redesigned or changed. Route `/pillars/wellness`, rendered by `src/app/pillars/[slug]/page.tsx` -> `SubpageV6` -> `renderSubpage` (`src/components/v6/subpage.template.tsx`), with all copy in `src/components/v6/site-content.ts`.

**Metadata (generated):** title `Wellness: Performance starts within.`; description `A short check-in on sleep, soreness and energy helps you plan training and keep workloads sensible.`.

**Capture notes:** screenshots at 1440x900 (1x) and 390x844 (2x, touch), Chromium, development server with locally served copies of Barlow Condensed (800) and Inter so the intended fonts render (verified loaded via `document.fonts`). The small "Rendering..." pill at bottom left of some crops is the Next.js development indicator, not site UI. Crops of single sections show the fixed navigation overlapping the top edge; that is a capture artefact. Full-page captures: `screenshots/wellness-1440-full.jpg`, `screenshots/wellness-390-full.jpg`. Firefox, WebKit and a physical device were not available.

**Creative direction for this pillar (from the brief):** Preparation, recovery and readiness. Pink used selectively with calm neutrals. No medical diagnosis and no unsupported health or injury-prevention claims. Credible sporting terminology.

**Page-wide structural finding.** The four pillar pages are one template with swapped copy and accent colour. Section heights are identical (hero 929px, How 612px, app 1,211px, Roles 463px, CTA 429px at 1440) and the section order, grid, card style and type scale do not change. The brief asks that pillars are not identical templates with different accents. See `SHARED_COMPONENTS.md`.

**Page-wide accessibility and mobile notes.** One `main` landmark and a keyboard-operable tablist now exist (Phase 1 closure). Eyebrows and tab labels are 12px uppercase. Phone mocks are decorative and should be `aria-hidden` with the information carried by the text beside them (to verify in a screen reader). On mobile the app showcase stacks to one column, the phone scales to roughly 0.7 to 1.0, and the five-tab bar labels ("Community", "Wellness") sit very tight at 390px.

---

## Section-by-section audit

### Hero

**Screenshots:** `screenshots/wellness-1440-top.jpg`, `screenshots/wellness-390-top.jpg`

**Exact copy (rendered):** WELLNESS | Performance starts | within. | A short check-in on sleep, soreness and energy helps you plan training and keep workloads sensible. | Start for free | [ SEE IT IN THE APP ]

**Visual structure:** Two-column hero (copy 6 of 12 columns, 4:5 photograph in 5 columns, max height 72vh) on navy. Accent-dot badge, two-line display H1 with the second line in the pillar accent, 18px lede capped at 46ch, lime pill CTA and a bracketed text link to #app.

**Imagery and iconography:** `/site/photos/04.webp`, alt "Player taping a bat handle beside a water bottle". Credible and quiet, but says "kit prep", not "readiness".

**Animation:** Reveal system in `v6/motion.ts`: `data-a-t` (text slide-up from a clip), `data-a-h` (headline), `data-a-p` (paragraph), `data-a-o` (opacity), `data-a-l` (hairline scaleX), `data-in-view` triggers; pill hover swap (`data-pill-a/b`). Reduced motion applies the final state.

**Findings**

- *Generic or AI-sounding:* "Performance starts within." is an inspirational cliche with an unclear sporting meaning.
- *Product claims:* "sleep, soreness and energy": the product asks about sleep, mood and soreness (Expo `checkin.tsx`: three taps, Great/OK/Poor) and, on the web, sleep, mood, soreness and stress on 1 to 5 scales (`src/lib/wellness/readiness.ts`). There is no "energy" question. "keep workloads sensible" is supported by the recovery and workload section (`/wellness/recovery`).
- *Safety:* Copy stays clear of diagnosis. Good.

**Recommended design and content improvements:** Open with preparation and readiness language and real check-in UI. Calm neutral surfaces with pink only on the active control.

**Source:** `src/components/v6/subpage.template.tsx 20-67`; copy in `src/components/v6/site-content.ts` (page `wellness`).

**Complexity and dependencies:** Medium.

---

### How it works

**Screenshots:** `screenshots/wellness-1440-how.jpg`, `screenshots/wellness-390-how.jpg`

**Exact copy (rendered):** HOW IT WORKS | Check in before you train. | STEP 01 | Check in | Three quick five-step bars: sleep, soreness and energy. | STEP 02 | See your load | A calm weekly view so heavy weeks are easy to spot. | STEP 03 | Train smart | Gentle prompts when a lighter session makes sense.

**Visual structure:** Full-width band in `--su-cream` (#F0E2BE, not the Phase 1 ivory #F5F4EF) with an eyebrow, display H2 and three numbered steps separated by hairlines. Text only: no imagery or iconography.

**Imagery and iconography:** None. Text on cream.

**Animation:** Reveal system in `v6/motion.ts`: `data-a-t` (text slide-up from a clip), `data-a-h` (headline), `data-a-p` (paragraph), `data-a-o` (opacity), `data-a-l` (hairline scaleX), `data-in-view` triggers; pill hover swap (`data-pill-a/b`). Reduced motion applies the final state.

**Findings**

- *Product claims:* "Three quick five-step bars: sleep, soreness and energy." is wrong on two counts: the phone check-in is three taps with three options (not five-step bars), and the three questions are sleep, mood and soreness. "A calm weekly view so heavy weeks are easy to spot" is plausible (`trend.ts`). "Gentle prompts when a lighter session makes sense" is supported by the one-line advice (`summary()` in `checkin.tsx`).
- *Colour:* Cream band, no pink or calm-neutral treatment.

**Recommended design and content improvements:** Rewrite to match the shipped three-tap check-in and the advice line.

**Source:** `src/components/v6/subpage.template.tsx 69-96`; copy in `src/components/v6/site-content.ts` (page `wellness`).

**Complexity and dependencies:** Low (copy), after product confirmation.

---

### In the app (showcase)

**Screenshots:** `screenshots/wellness-1440-app.jpg`, `screenshots/wellness-390-app.jpg`

**Exact copy (rendered):** IN THE APP | A calm check-in. | 01 | Wellness | Three five-step bars for sleep, soreness and energy before you train. | CHECK-IN | 10 s | SLEEP | 4 / 5 | ILLUSTRATIVE | 02 | This week | A simple view of how hard you have trained this week. | CHECK-INS | 4 / 7 | LOAD | Moderate | ILLUSTRATIVE | 03 | Privacy | Your check-in stays private to you. | VISIBLE TO | You | DEFAULT | Private | ILLUSTRATIVE | 9:41 | Check-in | How are you feeling before training? | Sleep | Good | Soreness | Mild | Energy | Okay | Save check-in | This week | Monday | Light | Wednesday | Moderate | Saturday | High | PROMPT | Soreness is up after Saturday. A lighter session makes sense today. | Privacy | YOUR CHECK-INS | Private by default | Only you can see them | Junior accounts | Parent can view | Wellness | Week | Privacy

**Visual structure:** Left: vertical tablist of 3 app screens (number, label, accent dot, one-line description, two HUD tiles and an "Illustrative" tag). Right: a phone mock in a raised navy panel with a five-tab (or per-page) bottom bar. Block-based screens from `site-content.ts`.

**Imagery and iconography:** Phone mock: check-in with Sleep 4/5, Soreness, Energy bars; This week load view; Privacy toggles ("Junior accounts: Parent can view").

**Animation:** Reveal system in `v6/motion.ts`: `data-a-t` (text slide-up from a clip), `data-a-h` (headline), `data-a-p` (paragraph), `data-a-o` (opacity), `data-a-l` (hairline scaleX), `data-in-view` triggers; pill hover swap (`data-pill-a/b`). Reduced motion applies the final state.

**Findings**

- *Product claims (high priority):* The Privacy screen says "Junior accounts: Parent can view" and the Parents card says "Keep an eye on your junior’s workload". `src/app/(dashboard)/parent/progress/page.tsx` states that wellness check-ins, soreness, recovery and mood stay private to the child. This is a direct contradiction of source and is a safeguarding-sensitive claim. Do not republish until the product owner confirms the rule.
- *Product claims:* The "Energy" bar and five-segment bars do not exist in the shipped check-in. HUD "Check-in 10 s" and "Check-ins 4 / 7" are illustrative.
- *Sporting authenticity:* "Soreness is up after Saturday. A lighter session makes sense today." is credible club-cricket language (match day Saturday).
- *Accessibility:* Bars are colour segments; ensure the text value ("Good", "Mild") carries the meaning (it does).

**Recommended design and content improvements:** Show the real three-tap check-in and the recovery and workload view. Show privacy as "Only you can see your check-ins" without any parent-visibility toggle until confirmed.

**Source:** `src/components/v6/subpage.template.tsx 99-520`; copy in `src/components/v6/site-content.ts` (page `wellness`).

**Complexity and dependencies:** Medium.

---

### Why it works

**Screenshots:** `screenshots/wellness-1440-benefits.jpg`, `screenshots/wellness-390-benefits.jpg`

**Exact copy (rendered):** WHY IT WORKS | Simple and private. | Quick to complete | Rate sleep, soreness and energy on a five-step scale. No long forms. | Workload aware | Spot heavy weeks before they turn into sore ones. | Private | Your check-in is only for you. | Not medical advice | If something persists, speak to your coach or a medical professional.

**Visual structure:** Eyebrow, H2 and a four-up card grid (accent dot, tag, 26px display title, 15px body) on `--su-surface-1`.

**Imagery and iconography:** None; text cards.

**Animation:** Reveal system in `v6/motion.ts`: `data-a-t` (text slide-up from a clip), `data-a-h` (headline), `data-a-p` (paragraph), `data-a-o` (opacity), `data-a-l` (hairline scaleX), `data-in-view` triggers; pill hover swap (`data-pill-a/b`). Reduced motion applies the final state.

**Findings**

- *Product claims:* "Rate sleep, soreness and energy on a five-step scale" is inaccurate (see above). "Spot heavy weeks before they turn into sore ones" edges toward an injury-prevention claim, which the brief says to avoid; reword to "see how hard the week has been". "Not medical advice. If something persists, speak to your coach or a medical professional." is good and should stay, but is the fourth of four cards and is easy to miss on mobile.

**Recommended design and content improvements:** Reword the injury-adjacent line; promote the not-medical-advice note to a visible, consistent footnote across the pillar.

**Source:** `src/components/v6/subpage.template.tsx 558-591`; copy in `src/components/v6/site-content.ts` (page `wellness`).

**Complexity and dependencies:** Low.

---

### Every role

**Screenshots:** `screenshots/wellness-1440-roles.jpg`, `screenshots/wellness-390-roles.jpg`

**Exact copy (rendered):** EVERY ROLE | How Players, Coaches and Parents use it. | PLAYERS | Check in before nets and train to how you feel. | COACHES | Support your players with simple, safe guidance. | PARENTS | Keep an eye on your junior’s workload.

**Visual structure:** Eyebrow, H2 and three role cards (Players, Coaches, Parents) linking to `/roles/*`.

**Imagery and iconography:** None; text cards.

**Animation:** Reveal system in `v6/motion.ts`: `data-a-t` (text slide-up from a clip), `data-a-h` (headline), `data-a-p` (paragraph), `data-a-o` (opacity), `data-a-l` (hairline scaleX), `data-in-view` triggers; pill hover swap (`data-pill-a/b`). Reduced motion applies the final state.

**Findings**

- *Product claims:* Parent line contradicts the private-wellness rule (see above). Coach line "Support your players with simple, safe guidance" is vague and unsupported by a coach wellness feature (unverified).

**Recommended design and content improvements:** Remove the parent workload line until verified; describe what a parent can actually see (technique clips and marks).

**Source:** `src/components/v6/subpage.template.tsx 593-627`; copy in `src/components/v6/site-content.ts` (page `wellness`).

**Complexity and dependencies:** Low.

---

### Final call to action

**Screenshots:** `screenshots/wellness-1440-start.jpg`, `screenshots/wellness-390-start.jpg`

**Exact copy (rendered):** Check in before you train. | Free to start. Junior safeguarding on by default. | Start for free

**Visual structure:** Large H2, one reassurance line and a lime pill CTA to `/auth/sign-up`.

**Imagery and iconography:** None.

**Animation:** Reveal system in `v6/motion.ts`: `data-a-t` (text slide-up from a clip), `data-a-h` (headline), `data-a-p` (paragraph), `data-a-o` (opacity), `data-a-l` (hairline scaleX), `data-in-view` triggers; pill hover swap (`data-pill-a/b`). Reduced motion applies the final state.

**Findings**

- *Copy:* "Check in before you train." is good and sporting.

**Recommended design and content improvements:** Keep.

**Source:** `src/components/v6/subpage.template.tsx 708-724`; copy in `src/components/v6/site-content.ts` (page `wellness`).

**Complexity and dependencies:** Low.

---

## Summary of priorities

See `PRODUCT_CLAIMS_REGISTER.md` for the status of every claim on this page and `SHARED_COMPONENTS.md` for what a page-specific design would change in shared code.
