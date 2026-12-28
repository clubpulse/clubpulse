# SHIFTUP V7 Performance Editorial, Phase 04 (partial): supporting pages and authentic media

Branch `design/shiftup-v7-clean` from `db66339c`. Not merged, not deployed. Stopped for creative review.
Implementation commit: `d7439487`.

## Headline: what is and is not done
**Done:** media asset register; bespoke Players, Coaches and Parents pages with page-specific motion; evidence for those three pages.
**Not done, and why:**
1. **Authentic photography and video.** The workspace network blocks Unsplash, Pexels, Pixabay, Wikimedia Commons and Openverse (HTTP 403 from the proxy). I did not try to circumvent this. No licensed asset was downloaded, so no Phase 03 image was replaced. Candidate Wikimedia Commons assets were identified through search and are listed, unverified, in the register. They need downloading and licence checks by someone with access (note: several are CC BY-SA, which has a share-alike condition needing an owner decision).
2. **Pricing, Scores, Safeguarding, FAQ, About, Our Story, Contact and For clubs are not redesigned.** They carry interactive logic (pricing tabs, FAQ accordion, contact form with captcha and enquiry submission) and I chose not to rush changes to them. About, Our Story, Contact, For clubs, For players and Features/Scores also use the older marketing layout rather than the V6 one, which is a consistency gap to plan.
3. **Phase 03 refinements.** Layouts and motion are retained. Photography replacement is blocked as above. The Community demonstration was reviewed against existing copy: it uses only existing statements (U-18 off by default, parent control, age-banded, no direct adult-to-child messaging). Its demonstration switches the U-18 lane on to illustrate the parent control, labelled as an illustration; if you prefer it to stay off, that is a one-line change.

## Route inventory (public)
V6 template pages: /pricing, /scores, /safeguarding, /faq, /roles/[slug], /pillars/[slug]. Older marketing layout: /about, /our-story, /contact, /for-clubs, /for-players, /features/scores. Legal and utility: /privacy, /terms, /refunds, /scratch-card-rules, /get-started, /join, /waitlist, /safeguarding/upload-consent. /players/analysis, /players/academy, /players/wellness, /players/community also exist.

## Visual changelog (Phase 04)
- **Players:** full-bleed hero (placeholder photograph), a "week" rail that fills on scroll and lights each day (Monday to Saturday from existing copy), Ivory benefits grid.
- **Coaches:** Hudl-style split hero with the existing coaching photograph, a numbered tool console whose active row is marked on scroll, Ivory week list, benefits grid.
- **Parents:** Ivory, quiet and typographic; a safeguarding panel with the three existing parent controls (approval on, U-18 Community off, private profile on) whose switches settle in; numbered steps; screens summary.
- All text is the existing site copy. The old phone mock-ups on these pages were dropped; the underlying statements remain. A "See pricing" link was added to each closing band.

## Animation preservation
Homepage, motion.ts, V6 templates: no diff against db66339c. Reduced motion: zero hidden elements, final state shown (behaviour-roles.json). Cleanup via gsap context revert.

## Feature preservation
No change to product features, algorithms, schemas, APIs, eligibility, consent, safeguarding, pricing, entitlements, Scores, auth or payments.

## Functional and content concerns (not changed)
- Coaches page text mentions "Coaches earn too ... 500 Scores = £1" and Players the same; the Scores conversion remains as already published. I did not touch it.
- Coaches existing data shows a "Fee 5%" screen value that I did not reuse; it should be checked against the pricing page.
- Players page says juniors can see Wellness elsewhere; the Wellness-for-juniors question stays an owner decision.

## Tests and limitations
tsc, eslint, lint:emoji, lint:stack clean. Jest 250 suites passed (2 skipped), 2768 tests passed (2 skipped). Before and after at six widths for the three pages: no overflow, no console errors. Fonts injected (Google Fonts blocked), same before and after. Not tested on a physical phone, Firefox, WebKit or a screen reader; no accessibility claims. All imagery remains unverified placeholder (see register).
