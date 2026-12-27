# Phase 2 audit: Community pillar page

Audit only. Nothing on this page has been redesigned or changed. Route `/pillars/community`, rendered by `src/app/pillars/[slug]/page.tsx` -> `SubpageV6` -> `renderSubpage` (`src/components/v6/subpage.template.tsx`), with all copy in `src/components/v6/site-content.ts`.

**Metadata (generated):** title `Community: Better together.`; description `A calm cricket feed for sharing clips and progress. Open to adult players on the web.`.

**Capture notes:** screenshots at 1440x900 (1x) and 390x844 (2x, touch), Chromium, development server with locally served copies of Barlow Condensed (800) and Inter so the intended fonts render (verified loaded via `document.fonts`). The small "Rendering..." pill at bottom left of some crops is the Next.js development indicator, not site UI. Crops of single sections show the fixed navigation overlapping the top edge; that is a capture artefact. Full-page captures: `screenshots/community-1440-full.jpg`, `screenshots/community-390-full.jpg`. Firefox, WebKit and a physical device were not available.

**Creative direction for this pillar (from the brief):** Grassroots culture. Blue accent, with Forest green explored as a surface. Respect age restrictions, platform availability, safeguarding and moderation. Do not advertise disabled features.

**Page-wide structural finding.** The four pillar pages are one template with swapped copy and accent colour. Section heights are identical (hero 929px, How 612px, app 1,211px, Roles 463px, CTA 429px at 1440) and the section order, grid, card style and type scale do not change. The brief asks that pillars are not identical templates with different accents. See `SHARED_COMPONENTS.md`.

**Page-wide accessibility and mobile notes.** One `main` landmark and a keyboard-operable tablist now exist (Phase 1 closure). Eyebrows and tab labels are 12px uppercase. Phone mocks are decorative and should be `aria-hidden` with the information carried by the text beside them (to verify in a screen reader). On mobile the app showcase stacks to one column, the phone scales to roughly 0.7 to 1.0, and the five-tab bar labels ("Community", "Wellness") sit very tight at 390px.

---

## Section-by-section audit

### Hero

**Screenshots:** `screenshots/community-1440-top.jpg`, `screenshots/community-390-top.jpg`

**Exact copy (rendered):** COMMUNITY | Better together. | A calm cricket feed for sharing clips and progress. Open to adult players on the web. | Start for free | [ SEE IT IN THE APP ]

**Visual structure:** Two-column hero (copy 6 of 12 columns, 4:5 photograph in 5 columns, max height 72vh) on navy. Accent-dot badge, two-line display H1 with the second line in the pillar accent, 18px lede capped at 46ch, lime pill CTA and a bracketed text link to #app.

**Imagery and iconography:** `/site/photos/05.webp`, alt "Five players walking out at sunset carrying kit bags". Warm and grassroots; the strongest community asset.

**Animation:** Reveal system in `v6/motion.ts`: `data-a-t` (text slide-up from a clip), `data-a-h` (headline), `data-a-p` (paragraph), `data-a-o` (opacity), `data-a-l` (hairline scaleX), `data-in-view` triggers; pill hover swap (`data-pill-a/b`). Reduced motion applies the final state.

**Findings**

- *Product claims:* "Open to adult players on the web." is accurate to production as reported (adults on web only; `communityOpen()` and `juniorsOpen()` in `src/lib/community/service.ts`, `COMMUNITY_ENABLED`). The H1 "Better together." and lede "A calm cricket feed" are fine, but the hero CTA is "Start for free" which does not tell a junior or parent that the Community is not for them.
- *Safeguarding:* Age restriction is not visible until the third viewport, well below the hero. It should be stated near the top.
- *Generic or AI-sounding:* "Better together." is generic; "calm" is used repeatedly (also "Calm by design") and is the register of a wellbeing app, not a club dressing room.

**Recommended design and content improvements:** Add a plain age and platform line in the hero. Use Forest green as the surface for the whole page to separate it from the other pillars; blue as the accent.

**Source:** `src/components/v6/subpage.template.tsx 20-67`; copy in `src/components/v6/site-content.ts` (page `community`).

**Complexity and dependencies:** Medium.

---

### How it works

**Screenshots:** `screenshots/community-1440-how.jpg`, `screenshots/community-390-how.jpg`

**Exact copy (rendered):** HOW IT WORKS | Share progress, not noise. | STEP 01 | Right space | Adult players join the main feed. The Community is not yet open to under-18s. | STEP 02 | Share a clip | Post a session or a milestone when you want to. | STEP 03 | Back each other | Respect and Reply. No public scores, no pile-ons.

**Visual structure:** Full-width band in `--su-cream` (#F0E2BE, not the Phase 1 ivory #F5F4EF) with an eyebrow, display H2 and three numbered steps separated by hairlines. Text only: no imagery or iconography.

**Imagery and iconography:** None. Text on cream.

**Animation:** Reveal system in `v6/motion.ts`: `data-a-t` (text slide-up from a clip), `data-a-h` (headline), `data-a-p` (paragraph), `data-a-o` (opacity), `data-a-l` (hairline scaleX), `data-in-view` triggers; pill hover swap (`data-pill-a/b`). Reduced motion applies the final state.

**Findings**

- *Product claims:* "Respect and Reply. No public scores, no pile-ons." No reaction called "Respect" was found in `src/lib/community`, `src/app/(dashboard)/community` or the Expo app; treat "Respect and Reply" as unverified. "Post a session or a milestone" is plausible (`sessions.ts`, feed).
- *Terminology:* "Right space" is an unclear step title.

**Recommended design and content improvements:** Describe how the feed and net challenges actually work (`/community/feed`, `/community/challenges`) once verified.

**Source:** `src/components/v6/subpage.template.tsx 69-96`; copy in `src/components/v6/site-content.ts` (page `community`).

**Complexity and dependencies:** Low (copy), pending verification.

---

### In the app (showcase)

**Screenshots:** `screenshots/community-1440-app.jpg`, `screenshots/community-390-app.jpg`

**Exact copy (rendered):** IN THE APP | Calm by design. | 01 | Feed | Clips and milestones from adult players. Respect and Reply only. | ACCESS | Senior | POSTS | Illustrative | ILLUSTRATIVE | 02 | Under-18s | The Community is not open to under-18s yet. Any future opening would need parental verification and safeguarding approval. | UNDER-18S | Not open | PHONE APP | Not available | ILLUSTRATIVE | 9:41 | Community | Senior | Seam bowler | Posted a progress clip | 18+ · Illustrative | Respect | Reply | Opening batter | Finished a 7 day drill streak | Community | Under-18 account | Community | Not available under 18 | Parent approval | Needed for under-18 accounts | Feed | Under 18

**Visual structure:** Left: vertical tablist of 3 app screens (number, label, accent dot, one-line description, two HUD tiles and an "Illustrative" tag). Right: a phone mock in a raised navy panel with a five-tab (or per-page) bottom bar. Block-based screens from `site-content.ts`.

**Imagery and iconography:** Phone mock: Feed with a "Senior" chip and an illustrative post, and an Under-18s screen showing a locked Community toggle and parent approval switch.

**Animation:** Reveal system in `v6/motion.ts`: `data-a-t` (text slide-up from a clip), `data-a-h` (headline), `data-a-p` (paragraph), `data-a-o` (opacity), `data-a-l` (hairline scaleX), `data-in-view` triggers; pill hover swap (`data-pill-a/b`). Reduced motion applies the final state.

**Findings**

- *Product claims:* The phone mock shows Community inside the app, and every pillar phone has a Community tab, while the safeguarding panel says the Community "is not available in the phone app". `src/lib/flags.ts` describes the launch phone bar as Home, Analysis, Academy, Wellness, Community. These cannot all be true. Needs product-owner confirmation before any redesign.
- *Do not advertise disabled features:* The Under-18s screen is useful for parents but depicts a "Parent approval" toggle for a feature that is closed. Present it as information, not as a control.
- *UX:* Illustrative post labelled "Illustrative" in HUD; the Feed is the only pillar where the showcase is a social feed with a stock-like post.

**Recommended design and content improvements:** Show an honest, real adult feed screenshot (with moderation visible), and a separate plain-language "Who can use it" panel.

**Source:** `src/components/v6/subpage.template.tsx 99-520`; copy in `src/components/v6/site-content.ts` (page `community`).

**Complexity and dependencies:** High. Needs product decision on phone availability.

---

### Safeguarding

**Screenshots:** `screenshots/community-1440-safety.jpg`, `screenshots/community-390-safety.jpg`

**Exact copy (rendered):** SAFEGUARDING | Adults only for now. | The Community is open to adult players on the web. It is not yet open to under-18s and is not available in the phone app. Any future opening to under-18s would depend on parental verification and safeguarding approval. | The Community is open to adult players on the web. It is not yet open to under-18s. | Any future opening to under-18s would depend on parental verification and safeguarding approval. | Under-18s are kept out of adult spaces.

**Visual structure:** Cream rounded panel, photograph left, eyebrow, H2, paragraph and three shield-icon bullets on the right.

**Imagery and iconography:** `/site/photos/12.webp`, alt "A parent’s hand resting on a junior player’s shoulder". Shield icons.

**Animation:** Reveal system in `v6/motion.ts`: `data-a-t` (text slide-up from a clip), `data-a-h` (headline), `data-a-p` (paragraph), `data-a-o` (opacity), `data-a-l` (hairline scaleX), `data-in-view` triggers; pill hover swap (`data-pill-a/b`). Reduced motion applies the final state.

**Findings**

- *Copy:* The paragraph and the first bullet say the same sentence ("The Community is open to adult players on the web. It is not yet open to under-18s."): duplicated. Third bullet "Under-18s are kept out of adult spaces." is fine.
- *Imagery:* The image is a parent’s hand on a junior player’s shoulder, placed in a section about keeping under-18s out of adult spaces. The alt text is accurate, but the pairing is ambiguous in a safeguarding context. Replace with a neutral kit or ground image.
- *Colour:* Cream panel rather than Forest; this is the obvious place to trial the Forest surface.
- *Accessibility:* Heading, paragraph and list are semantic; verify icon decorative.

**Recommended design and content improvements:** Move this section directly under the hero, remove duplication, use Forest with ivory text and a neutral image. Link to `/safeguarding`.

**Source:** `src/components/v6/subpage.template.tsx 523-556`; copy in `src/components/v6/site-content.ts` (page `community`).

**Complexity and dependencies:** Low to medium.

---

### Why it works

**Screenshots:** `screenshots/community-1440-benefits.jpg`, `screenshots/community-390-benefits.jpg`

**Exact copy (rendered):** WHY IT WORKS | Calm by design. | Adults only for now | The Community is open to adult players. Under-18s cannot use it yet. | Respect and Reply | Two simple actions that keep the feed supportive. | Safeguarding first | Under-18s are kept out of adult spaces. Any future opening needs parental verification and safeguarding approval. | Players from your club | Connect with players you train and play with.

**Visual structure:** Eyebrow, H2 and a four-up card grid (accent dot, tag, 26px display title, 15px body) on `--su-surface-1`.

**Imagery and iconography:** None; text cards.

**Animation:** Reveal system in `v6/motion.ts`: `data-a-t` (text slide-up from a clip), `data-a-h` (headline), `data-a-p` (paragraph), `data-a-o` (opacity), `data-a-l` (hairline scaleX), `data-in-view` triggers; pill hover swap (`data-pill-a/b`). Reduced motion applies the final state.

**Findings**

- *Product claims:* "Adults only for now" and "Safeguarding first" are supported. "Any future opening needs parental verification and safeguarding approval" is a roadmap statement; keep only if the safeguarding owner approves. "Players from your club: Connect with players you train and play with" matches `connections` and `clubs` routes (verify).
- *Do not advertise disabled features:* Two of four cards talk about future under-18 opening, which promotes something that is not available.

**Recommended design and content improvements:** Cut future-tense statements. Focus on what adults can do now.

**Source:** `src/components/v6/subpage.template.tsx 558-591`; copy in `src/components/v6/site-content.ts` (page `community`).

**Complexity and dependencies:** Low.

---

### Every role

**Screenshots:** `screenshots/community-1440-roles.jpg`, `screenshots/community-390-roles.jpg`

**Exact copy (rendered):** EVERY ROLE | How Players, Coaches and Parents use it. | PLAYERS | Adult players share clips and back each other. | COACHES | Adult coaches can take part in the conversation. | PARENTS | The Community is not open to under-18s yet. Safeguarding controls stay in your account.

**Visual structure:** Eyebrow, H2 and three role cards (Players, Coaches, Parents) linking to `/roles/*`.

**Imagery and iconography:** None; text cards.

**Animation:** Reveal system in `v6/motion.ts`: `data-a-t` (text slide-up from a clip), `data-a-h` (headline), `data-a-p` (paragraph), `data-a-o` (opacity), `data-a-l` (hairline scaleX), `data-in-view` triggers; pill hover swap (`data-pill-a/b`). Reduced motion applies the final state.

**Findings**

- *Safeguarding:* Parent card correctly says not open to under-18s. Players and Coaches cards add "Adult" qualifier, which is good.

**Recommended design and content improvements:** Keep; add a link to `/safeguarding`.

**Source:** `src/components/v6/subpage.template.tsx 593-627`; copy in `src/components/v6/site-content.ts` (page `community`).

**Complexity and dependencies:** Low.

---

### Final call to action

**Screenshots:** `screenshots/community-1440-start.jpg`, `screenshots/community-390-start.jpg`

**Exact copy (rendered):** Join the conversation. | Free to start. Junior safeguarding on by default. | Start for free

**Visual structure:** Large H2, one reassurance line and a lime pill CTA to `/auth/sign-up`.

**Imagery and iconography:** None.

**Animation:** Reveal system in `v6/motion.ts`: `data-a-t` (text slide-up from a clip), `data-a-h` (headline), `data-a-p` (paragraph), `data-a-o` (opacity), `data-a-l` (hairline scaleX), `data-in-view` triggers; pill hover swap (`data-pill-a/b`). Reduced motion applies the final state.

**Findings**

- *Copy:* "Join the conversation." is generic and invites under-18s to a closed feature; consider "Join as an adult player".

**Recommended design and content improvements:** Rewrite with an age qualifier.

**Source:** `src/components/v6/subpage.template.tsx 708-724`; copy in `src/components/v6/site-content.ts` (page `community`).

**Complexity and dependencies:** Low.

---

## Summary of priorities

See `PRODUCT_CLAIMS_REGISTER.md` for the status of every claim on this page and `SHARED_COMPONENTS.md` for what a page-specific design would change in shared code.
