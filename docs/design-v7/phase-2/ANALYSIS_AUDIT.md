# Phase 2 audit: Analysis pillar page

Audit only. Nothing on this page has been redesigned or changed. Route `/pillars/analysis`, rendered by `src/app/pillars/[slug]/page.tsx` -> `SubpageV6` -> `renderSubpage` (`src/components/v6/subpage.template.tsx`), with all copy in `src/components/v6/site-content.ts`.

**Metadata (generated):** title `Analysis: One clip. One clear fix.`; description `Film a net session on your phone. SHIFTUP reads your action and the ball path, then gives you the one thing to change first.`.

**Capture notes:** screenshots at 1440x900 (1x) and 390x844 (2x, touch), Chromium, development server with locally served copies of Barlow Condensed (800) and Inter so the intended fonts render (verified loaded via `document.fonts`). The small "Rendering..." pill at bottom left of some crops is the Next.js development indicator, not site UI. Crops of single sections show the fixed navigation overlapping the top edge; that is a capture artefact. Full-page captures: `screenshots/analysis-1440-full.jpg`, `screenshots/analysis-390-full.jpg`. Firefox, WebKit and a physical device were not available.

**Creative direction for this pillar (from the brief):** Professional performance analysis. Navy and carbon with amber. Video-first. Technical observations, pitch maps, trajectories and statistics only where a real capability supports them; no estimated or illustrative measurements presented as verified.

**Page-wide structural finding.** The four pillar pages are one template with swapped copy and accent colour. Section heights are identical (hero 929px, How 612px, app 1,211px, Roles 463px, CTA 429px at 1440) and the section order, grid, card style and type scale do not change. The brief asks that pillars are not identical templates with different accents. See `SHARED_COMPONENTS.md`.

**Page-wide accessibility and mobile notes.** One `main` landmark and a keyboard-operable tablist now exist (Phase 1 closure). Eyebrows and tab labels are 12px uppercase. Phone mocks are decorative and should be `aria-hidden` with the information carried by the text beside them (to verify in a screen reader). On mobile the app showcase stacks to one column, the phone scales to roughly 0.7 to 1.0, and the five-tab bar labels ("Community", "Wellness") sit very tight at 390px.

---

## Section-by-section audit

### Hero

**Screenshots:** `screenshots/analysis-1440-top.jpg`, `screenshots/analysis-390-top.jpg`

**Exact copy (rendered):** ANALYSIS | One clip. One clear fix. | Film a net session on your phone. SHIFTUP reads your action and the ball path, then gives you the one thing to change first. | Start for free | [ SEE IT IN THE APP ]

**Visual structure:** Two-column hero (copy 6 of 12 columns, 4:5 photograph in 5 columns, max height 72vh) on navy. Accent-dot badge, two-line display H1 with the second line in the pillar accent, 18px lede capped at 46ch, lime pill CTA and a bracketed text link to #app.

**Imagery and iconography:** `/site/photos/02.webp`, alt "Bowler at release in a floodlit net". Authentic, dramatic and on-brand; the strongest asset on the page. A still: there is no moving image anywhere in the hero.

**Animation:** Reveal system in `v6/motion.ts`: `data-a-t` (text slide-up from a clip), `data-a-h` (headline), `data-a-p` (paragraph), `data-a-o` (opacity), `data-a-l` (hairline scaleX), `data-in-view` triggers; pill hover swap (`data-pill-a/b`). Reduced motion applies the final state.

**Findings**

- *UX:* Hero is a still image beside copy. For a video-first pillar the hero should show real footage (or a looping real clip with overlay) in the first viewport.
- *Sporting authenticity:* "your action and the ball path" is sound and matches `ball-track.ts`. "action" is the correct bowling term.
- *Generic or AI-sounding:* "One clear fix" is crisp but is repeated as a slogan across Home, Analysis, Academy and roles; it risks reading as a formula.
- *Product claims:* "reads ... the ball path" is supported (`src/lib/analysis/ball-track.ts`) but ball speed there is a rough estimate (frame treated as about one pitch wide), so the lede must not imply measurement-grade accuracy.
- *Accessibility:* Image alt is descriptive. `[ SEE IT IN THE APP ]` link is 44px tall; the bracket and caps style reads poorly in a screen reader as "left bracket".
- *Mobile:* Photo stacks under the copy at 4:5 and is tall; the first viewport is copy only.

**Recommended design and content improvements:** Lead with a short real-clip loop (licensed or user-consented footage) with a restrained amber overlay of one observation. Keep the photograph as the poster frame. Replace the bracketed link with an underlined text link.

**Source:** `src/components/v6/subpage.template.tsx 20-67`; copy in `src/components/v6/site-content.ts` (page `analysis`).

**Complexity and dependencies:** Medium. Needs approved footage and a video component; photo already exists. No backend.

---

### How it works

**Screenshots:** `screenshots/analysis-1440-how.jpg`, `screenshots/analysis-390-how.jpg`

**Exact copy (rendered):** HOW IT WORKS | Three steps to your fix. | STEP 01 | Film | Prop your phone up side on at the nets and record one session. | STEP 02 | Read | SHIFTUP maps your action and where the ball went, frame by frame. | STEP 03 | Fix | Get one priority fix and the drills that go with it. Nothing more.

**Visual structure:** Full-width band in `--su-cream` (#F0E2BE, not the Phase 1 ivory #F5F4EF) with an eyebrow, display H2 and three numbered steps separated by hairlines. Text only: no imagery or iconography.

**Imagery and iconography:** None. Text on cream.

**Animation:** Reveal system in `v6/motion.ts`: `data-a-t` (text slide-up from a clip), `data-a-h` (headline), `data-a-p` (paragraph), `data-a-o` (opacity), `data-a-l` (hairline scaleX), `data-in-view` triggers; pill hover swap (`data-pill-a/b`). Reduced motion applies the final state.

**Findings**

- *UX:* Three text-only steps on a flat cream band; no visual of filming, reading or fixing. Weakest section for a video-first page.
- *Grammar and terminology:* "side on" should be "side-on" (the app and FAQ use "side on" too). "where the ball went" is vaguer than "the ball path" used above. "Nothing more." is clipped, filler-like phrasing.
- *Colour:* Uses `--su-cream` (#F0E2BE), a yellower surface than the Phase 1 ivory (#F5F4EF) now used on the homepage. The nav pill turns translucent grey over it, which looks muddy.
- *Product claims:* "frame by frame" is plausible (`display-frames.ts`, `phase-stills.ts`) but unverified as a user-visible feature.

**Recommended design and content improvements:** Replace with a three-frame storyboard (phone on stand, analysed frame with amber overlay, fix card) using real UI captures. Move to ivory or carbon to match Phase 1.

**Source:** `src/components/v6/subpage.template.tsx 69-96`; copy in `src/components/v6/site-content.ts` (page `analysis`).

**Complexity and dependencies:** Medium. Needs UI captures; swap one background token.

---

### In the app (showcase)

**Screenshots:** `screenshots/analysis-1440-app.jpg`, `screenshots/analysis-390-app.jpg`

**Exact copy (rendered):** IN THE APP | From clip to fix. | 01 | Analysis | Film from a phone at the nets. See the ball path and one priority fix. | RELEASE | 118.4 km/h | LINE | 0.12 m | ILLUSTRATIVE | 02 | Sessions | Every net session in one place, so you can see the fix take hold. | SESSIONS | 3 | FIX | Front arm | ILLUSTRATIVE | 03 | Film a session | Simple prompts for a clean clip. A licensed filming guide is on the way. | VIEW | Side on | LENGTH | 1 over+ | ILLUSTRATIVE | HOW TO FILM | 9:41 | Analysis | 2D | 3D | PRIORITY FIX | Keep your front arm high through release. | Release | High arm | Length | Good | Line | Off stump | Film a session | Sessions | Net session · Bowling | Thursday · 4 overs | View | Net session · Bowling | Last Saturday · 3 overs | View | Net session · Batting | Last Tuesday · 20 balls | View | TREND | Front arm staying higher on more deliveries. | Film a session | Before you record | Prop the phone side on | Steady and at hip height | Keep the whole action in frame | Run up to follow through | Film at least one over | More balls, clearer read | Start recording | Home | Analysis | Academy | Wellness | Community

**Visual structure:** Left: vertical tablist of 3 app screens (number, label, accent dot, one-line description, two HUD tiles and an "Illustrative" tag). Right: a phone mock in a raised navy panel with a five-tab (or per-page) bottom bar. Block-based screens from `site-content.ts`.

**Imagery and iconography:** Phone mock with a 3D bowler render (2D/3D toggle), amber priority-fix card, three tiles, and a "how to film" image (`/site/media/how-to-film.png`) with a stand and framing guides.

**Animation:** Reveal system in `v6/motion.ts`: `data-a-t` (text slide-up from a clip), `data-a-h` (headline), `data-a-p` (paragraph), `data-a-o` (opacity), `data-a-l` (hairline scaleX), `data-in-view` triggers; pill hover swap (`data-pill-a/b`). Reduced motion applies the final state.

**Findings**

- *Unsupported or illustrative measurements:* HUD tiles show "Release 118.4 km/h" and "Line 0.12 m" tagged "Illustrative". The brief says no estimated or illustrative measurements presented as verified; two precise figures in the accent colour read as verified despite the small tag. Also "Line 0.12 m" sits beside a phone tile that says "Line: Off stump", which is inconsistent.
- *Product claims:* The phone shows a 2D/3D toggle. 3D technique is flagged in `src/lib/flags.ts` as `NEXT_PUBLIC_3D_TECHNIQUE_ENABLED` (open PR). Do not advertise 3D until confirmed live. "Film a session" row says phone "at hip height"; `src/lib/analysis/film-guide.ts` and the image label say "chest height, phone level". The page contradicts itself and the product.
- *Copy:* "A licensed filming guide is on the way." is internal, apologetic and describes a roadmap item. Remove.
- *Terminology:* "Net session - Bowling / Thursday - 4 overs" is plausible. "TREND Front arm staying higher on more deliveries" implies multi-session trend analysis (`progress.ts` exists) and should be verified.
- *UX:* On the left, the three tabs sit low with a large empty area above on desktop (visible in the 1440 crop). The phone nav shows five tabs including Community (see claims register: Community is described as "not available in the phone app").
- *Accessibility:* Phone mock content is duplicated as real text, which will be read twice by screen readers unless the mock is hidden.

**Recommended design and content improvements:** Make the showcase video-first: a recorded, real app walk-through of one analysed clip (pose overlay, ball path on a pitch map, one fix) with no numeric claims unless from a labelled sample clip. Remove the km/h and metre HUD, the 3D toggle and the licensed-guide line until verified. Align filming guidance with `film-guide.ts`.

**Source:** `src/components/v6/subpage.template.tsx 99-520`; copy in `src/components/v6/site-content.ts` (page `analysis`).

**Complexity and dependencies:** High. Needs real captures of shipped screens, product sign-off on what is live, and a restructured showcase component.

---

### Why it works

**Screenshots:** `screenshots/analysis-1440-benefits.jpg`, `screenshots/analysis-390-benefits.jpg`

**Exact copy (rendered):** WHY IT WORKS | Clearer data. Faster progress. | One priority fix | No wall of numbers. Just the one thing to change first. | Phone only | No sensors or special kit. Your phone at the nets is enough. | Bowling and batting | Read your bowling action or your bat path from the same app. | Linked to drills | Every fix opens a short Academy plan to work on it.

**Visual structure:** Eyebrow, H2 and a four-up card grid (accent dot, tag, 26px display title, 15px body) on `--su-surface-1`.

**Imagery and iconography:** None; text cards.

**Animation:** Reveal system in `v6/motion.ts`: `data-a-t` (text slide-up from a clip), `data-a-h` (headline), `data-a-p` (paragraph), `data-a-o` (opacity), `data-a-l` (hairline scaleX), `data-in-view` triggers; pill hover swap (`data-pill-a/b`). Reduced motion applies the final state.

**Findings**

- *Generic or AI-sounding:* "Clearer data. Faster progress." is generic. "No wall of numbers" contradicts the numeric HUD in the showcase.
- *Product claims:* "Linked to drills: Every fix opens a short Academy plan". `src/lib/academy/fixit.ts` maps a low mark to one lesson and one drill via `fixit-map.ts`, not necessarily a plan, and not for every metric: "Every" overclaims (verify). "Bowling and batting ... your bat path" is supported in part (`bat-line.ts`, `bat-read.ts`; depth unverified).
- *Structure:* Cards have no tag text here (the tag line is empty), so the accent dot sits beside nothing.

**Recommended design and content improvements:** Rewrite around what the analysis actually produces: pose overlay, ball path, a single priority fix, session history. Tag each card (Capture, Read, Fix, Track).

**Source:** `src/components/v6/subpage.template.tsx 558-591`; copy in `src/components/v6/site-content.ts` (page `analysis`).

**Complexity and dependencies:** Low. Copy only, plus a verification pass.

---

### Every role

**Screenshots:** `screenshots/analysis-1440-roles.jpg`, `screenshots/analysis-390-roles.jpg`

**Exact copy (rendered):** EVERY ROLE | How Players, Coaches and Parents use it. | PLAYERS | Film a session and get your one fix before the weekend. | COACHES | Review shared clips and send one clear cue back. | PARENTS | Approve uploads and see what your junior is working on.

**Visual structure:** Eyebrow, H2 and three role cards (Players, Coaches, Parents) linking to `/roles/*`.

**Imagery and iconography:** None; text cards.

**Animation:** Reveal system in `v6/motion.ts`: `data-a-t` (text slide-up from a clip), `data-a-h` (headline), `data-a-p` (paragraph), `data-a-o` (opacity), `data-a-l` (hairline scaleX), `data-in-view` triggers; pill hover swap (`data-pill-a/b`). Reduced motion applies the final state.

**Findings**

- *Product claims:* "Review shared clips and send one clear cue back" (coach) is partly supported (`src/lib/coach/one-fix.ts`, `simple-read.ts`); the share-and-reply flow needs confirming. "Approve uploads" (parent) is supported by `/api/upload-consent`.
- *UX:* Identical card layout on all four pillars; no role imagery.

**Recommended design and content improvements:** Keep as a short strip, reduce to one line each and link to role pages. Use role-specific photography.

**Source:** `src/components/v6/subpage.template.tsx 593-627`; copy in `src/components/v6/site-content.ts` (page `analysis`).

**Complexity and dependencies:** Low.

---

### Final call to action

**Screenshots:** `screenshots/analysis-1440-start.jpg`, `screenshots/analysis-390-start.jpg`

**Exact copy (rendered):** Film your first session. | Free to start. Junior safeguarding on by default. | Start for free

**Visual structure:** Large H2, one reassurance line and a lime pill CTA to `/auth/sign-up`.

**Imagery and iconography:** None.

**Animation:** Reveal system in `v6/motion.ts`: `data-a-t` (text slide-up from a clip), `data-a-h` (headline), `data-a-p` (paragraph), `data-a-o` (opacity), `data-a-l` (hairline scaleX), `data-in-view` triggers; pill hover swap (`data-pill-a/b`). Reduced motion applies the final state.

**Findings**

- *Copy:* "Film your first session." is the best line on the page: specific, sporting and actionable.
- *Product claims:* "Free to start. Junior safeguarding on by default." is generic across pages; confirm it applies to Analysis uploads (parent consent exists).

**Recommended design and content improvements:** Keep the headline. Add a small real-UI thumbnail.

**Source:** `src/components/v6/subpage.template.tsx 708-724`; copy in `src/components/v6/site-content.ts` (page `analysis`).

**Complexity and dependencies:** Low.

---

## Summary of priorities

See `PRODUCT_CLAIMS_REGISTER.md` for the status of every claim on this page and `SHARED_COMPONENTS.md` for what a page-specific design would change in shared code.
