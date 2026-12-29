# Pillar pages (CR-C)

Routes `/pillars/analysis`, `/pillars/academy`, `/pillars/wellness`, `/pillars/community`. Redirects from `/players/*` and `/features/ai-coach`, slugs, `generateStaticParams`, titles and CTAs unchanged. Wellness meta description corrected (see claims audit). Code: `src/components/public/pages/pillars/`.

## Compositions
- Analysis (Carbon with Ivory interlude, Navy, Graphite): viewfinder hero around the 3D replay capture with a drawn ball-path plan; five-stage staggered timeline (record, review, priorities, Academy, track); original vector filming diagram; large analysis-screen capture with notes; pitch map and wagon wheel capture; comparison and trend; the four evidence labels (Observed, Estimated, Illustrative, Validated) with a plain statement that pose feedback is not validated.
- Academy (Ivory coaching manual): oversized manual headline with a contents margin; sticky "three parts" manual with a tick that draws on completion; pathway diagram Foundation, Club, Performance (list on mobile); Coach AI exchange; ruled definition list; Forest roles band.
- Wellness (Ivory, Carbon, Navy, Forest): check-in crop; four-scale entry in sequence; eight-week illustrative trend line that draws; real trend and support captures; private by default; junior notice in the RC2 wording; support link.
- Community (Forest, Ivory, Navy, Carbon): club typography (Share, Applaud, Reply); feed capture; eligibility as a ruled table with no switch graphic; moderation and safeguarding explained from the code behaviour; PhotoSlot for the club photograph.

## Verified in a real browser (Chrome via Playwright, isolated copy of the commit served by `next dev` on port 3204)
- No horizontal overflow at 1920, 1440, 1024, 768, 390, 320 on all four pages (document scrollWidth equals clientWidth).
- Full-page screenshots at those widths: `responsive/`. Reduced-motion emulation: all content visible, no hidden sections.
- Motion with preferences unrestricted: frames at fixed scroll positions in `motion/` (hero at 2.5 s, each signature section at 0.3 s and 2.9 s after entry); recordings in `../recordings/pillar-*-signature-motion.mp4` (1280x720, about 30 s each).
## Not verified
Safari, Firefox, real phones, screen readers, keyboard-only pass, contrast measurement, Lighthouse. Production build of this commit (the shared memory limit killed my isolated `next build`; the full build belongs to the integration regression). The Academy tick entry is quick and was seen only in the recording.

## Decisions and flags for the owner
1. The analysis capture shows placeholder angle and mark values inside the app screen; the caption says so. Remove that crop if no numbers at all may appear.
2. Photograph required: `community-hero` (see PhotoSlot brief in `CommunityPillar.tsx`). No other photographs are used; `public/site/photos/*` and `public/site/media/*` stay unused here (provenance unverified).
3. Homepage and role pages (protected copy in `site-content.ts`) still say "ten second check-in", "sleep, soreness and energy" and "Respect and Reply". The product uses four scales (sleep, mood, soreness, stress) and Applaud. Not changed by CR-C.
4. Shared `Grid` pins every child to column 1 unless it has a `pub-start-N` class, so spans without starts stack. CR-C works around this in `pillars.css` under `.pp-page`; a fix in `public.css` would be cleaner.
5. No test needed changing. `CHANGED_TESTS.md`: none from CR-C.
