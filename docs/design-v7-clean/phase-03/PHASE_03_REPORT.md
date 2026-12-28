# SHIFTUP V7 Performance Editorial, Phase 03: Public feature pages

Branch `design/shiftup-v7-clean`, from `fad01a48`. Not merged, not deployed. Stopped for creative review.

## 1. Implementation
Single implementation commit (see git log, "Phase 03: four bespoke public feature pages"). New `src/components/features/` (FeatureShell, four page components, `parts.tsx`, scoped `feature.css`) and a route switch in `src/app/pillars/[slug]/page.tsx`. Metadata, slugs and static params unchanged. No new dependency; reuses gsap, ScrollTrigger and the existing `initMotion` (nav, smooth scroll, split-text reveals).

## 2. Visual changelog
- **Analysis** (Carbon, Navy, Amber): footage-first hero with viewfinder brackets and a broadcast lower-third labelled Illustrative; a sticky three-state stage (Film guide, 3D replay, Priority fix) driven by scroll; a ball-path overlay drawn on scroll, labelled "Illustrative layout, not a measurement". No tracking numbers anywhere.
- **Academy** (Navy, Ivory, Teal): split hero with a wipe reveal; an Ivory plan timeline whose line fills as you scroll and ticks each part; four-point strip; Coach AI band.
- **Wellness** (Ivory, Navy, Pink): calm hero with three stats taken from the existing copy (10 seconds, 3 bars, 5 steps); animated five-step check-in bars; weekly load chart labelled Illustrative with unchecked days left empty; privacy and "not medical advice".
- **Community** (Navy, Forest, Ivory, Blue): sunset team photograph hero; illustrative post card; two age-banded lanes with a parent switch that is off by default and is switched on in the demonstration; "No direct adult-to-child messaging" bar.
- Copy: existing statements retained; headlines per brief; British English; no emojis or em-dashes.

## 3. Signature animations
Analysis: stage state changes plus scan line and ball-path draw. Academy: plan line fill and tick draw. Wellness: check-in segments filling, then weekly bars rising. Community: parent switch turning the U-18 lane on. Recordings in `recordings/` (desktop 1440 and mobile 390, four pages).

## 4. Animation preservation and quality checklist
- Homepage, `motion.ts`, `SubpageV6`, `subpage.template.tsx`, `site-content.ts`, role pages: no diff against `fad01a48`.
- Reduced motion: no GSAP sequence runs; zero hidden elements; page shows final state (`behaviour.json`).
- Default DOM is the final state; JS animates from hidden states only.
- Cleanup via `gsap.context().revert()` and `initMotion().destroy()`.
- Mobile: parallax disabled; sticky stage replaced by inline figures under 900px.
- No particles, bounce or artificial progress indicators.

## 5. Feature preservation
No change to Analysis, Net Lab, 3D rendering, algorithms, schemas, APIs, eligibility, parental consent, safeguarding, pricing, entitlements, Scores, auth. Community statements (U-18 off by default, parent control, age-banded, no adult-to-child messaging) taken from existing copy.

## 6. Asset requirements (not invented)
1. No genuine cricket footage exists; existing photographs appear stylised. Genuine net footage is needed for the Analysis hero and stage.
2. No validated tracking data or approved measurement visualisation; the ball path is a labelled illustration.
3. No daytime grassroots community photography; Community uses the sunset team photograph and the kit-bag photograph.
4. `net-clip-pose.png` shows a real club name on the stumps and was not used; it needs consent or a crop.
5. No coaching-session photography for Academy beyond existing images.

## 7. Functional concerns (not changed)
- The earlier Phase 02 open item (juniors seeing Wellness) remains an owner decision.
- Pillar CTAs now read "Start free" in the closing band, linking to `/auth/sign-up` as before.

## 8. Tests and limitations
- `tsc`, `eslint`, `lint:emoji`, `lint:stack` clean. Jest: 250 suites passed, 2 skipped; 2768 tests passed, 2 skipped.
- Before and after captures at 320, 390, 768, 1024, 1440, 1920 for all four pages: no horizontal overflow, no console errors (`before/report.json`, `after/report.json`).
- Revealed section viewport captures at 1440 and 390 in `sections/`.
- Fonts: Google Fonts is blocked in the workspace, so captures inject open-licence Inter and Barlow Condensed identically for before and after. Production delivery of fonts was not verified.
- Not verified on a physical phone, Firefox, WebKit or a screen reader. No accessibility or visual-approval claims. Production build 404 check for dev preview was not rerun (no routes changed).
