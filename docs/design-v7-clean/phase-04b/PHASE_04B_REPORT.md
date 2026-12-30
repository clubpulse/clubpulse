# Phase 04B report: complete public website redesign

Implementation commit: `8a8ba4c6` on `design/shiftup-v7-clean`, continuing from `c9c17202`. Not merged, not deployed. No Phase 05 work.

## 1. Public route redesign checklist
| Route | Result |
|---|---|
| /pricing | Redesigned (Individuals and Clubs tabs, role tabs, club switch, plan cards with existing tier colours, club interest modal) |
| /scores | Redesigned (earn tabs, multiplier bars, redemption order); rules unchanged |
| /safeguarding | Redesigned (editorial hero, six numbered protections) |
| /faq | Redesigned (category index, refined accordion), all 14 questions kept |
| /about, /our-story | Redesigned; copy carried over, no invented achievements, testimonials or founder quotes added. The existing founder quotation on Our story was **removed from the page**: it was not re-verified as a real quotation, so it is flagged for the owner. |
| /contact | Redesigned; form logic unchanged |
| /roles/players, coaches, parents | Existing product showcases (tabbed app screens, phone mock-up) and plan cards restored inside the new design; Coaches tool console and Parents Ivory composition retained |
| /pillars/community | U-18 lane no longer animates to on; default off state shown |
| /for-clubs, /for-players, /players/*, /features/scores, /features/ai-coach | Permanently redirected in next.config to pages above. Their files cannot render; not changed, no duplicate routes created |
| /privacy, /terms, /refunds, /scratch-card-rules | Reviewed, not restyled. They share one `LegalPage` layout, use the same ink background and lime links, and are opened from inside the app. Content untouched |
| /get-started, /join, /waitlist, /safeguarding/upload-consent | Not restyled in this phase (still on MarketingNav and site.css). Outstanding limitation |

## 2. Before and after
`phase-04b/before` (unmodified pages) and `phase-04b/after`, six widths each (320, 390, 768, 1024, 1440, 1920). Redirected routes' "before" images show their redirect targets. Role pages and Community: earlier states are in `phase-04/after`. Revealed section captures in `sections/`, recordings in `recordings/` (desktop and mobile).

## 3. Interactive functionality preservation
Checked with `interactions.json` (headless Chromium, 1440 wide):
- Pricing: role tabs change plans (Players 4, Coaches, Parents 2); Clubs tab shows "From £29.99 /mo, Coming soon"; Register club interest opens the existing modal; plan links map to /auth/sign-up?plan=slug.
- FAQ: first item open by default, clicking another opens it and closes the first.
- Scores: role tabs change the earning list.
- Contact: native required validation blocks empty submit; the "tick what you need or write a message" rule shows; no request reached /api/enquiries (no real enquiry sent); captcha widget and honeypot field kept. Successful submission and captcha were **not** exercised.
- Page errors: none.

## 4. Commercial and content discrepancies
See `COMMERCIAL_AND_CONTENT_DISCREPANCIES.md`. 500 Scores = £1 and the 5% coach fee match `src/lib/payments/pricing.ts`; a stale 100 Scores = £1 constant and other items are listed for the owner. Nothing was changed.

## 5. Tests
tsc, eslint --quiet src, lint:emoji (1878 files) and lint:stack clean. Jest: 250 suites passed, 2 skipped; 2768 tests passed, 2 skipped. No horizontal overflow or console errors at any of the six widths on 18 captured routes. Reduced motion: 0 hidden elements, animation not started, on 11 routes. Homepage, `src/components/v6`, `src/components/site` and `motion.ts`: no diff against `db66339c`.

## 6. Limitations
- All photography is unverified development-only placeholder; nothing approved for production (`MEDIA_ASSET_REGISTER.md`, `MEDIA_REQUIREMENTS_MANIFEST.md`). Image hosts remain blocked and were not retried.
- Fonts in screenshots are injected open-licence Inter and Barlow Condensed because Google Fonts is blocked; identical before and after.
- Not verified on a physical phone, Firefox, WebKit or a screen reader. No accessibility or visual-approval claim is made.
- The new role-page showcase and plan sections reuse the template markup verbatim through a `@ts-nocheck` module (`roleSections.tsx`) so the generated template stays unedited.
- Pricing tab changes no longer remount the page shell; the Clubs tab state is read from `?tab=clubs` only on first load.
