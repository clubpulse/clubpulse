# Owner feedback resolution matrix

Status key: A = fixed and independently verified; B = fixed, awaiting browser verification; C = partially fixed; D = not fixed. "Verified" here means local Chromium (dev and production builds) only. No Safari, Firefox, physical device or screen reader testing was done.

| Item | Status | Evidence / note |
|---|---|---|
| Opening animation preserved, plays on first visit, refresh, logo, Home | A (Chromium, local) | Engine file `src/components/v6/motion.ts` untouched; reload shows loader (`display:flex`). |
| No replay on Back/Forward | A (Chromium, local) | 10 consecutive Back cycles on dev and on the production build: zero overlay frames after Back. |
| Exact scroll restored | A (Chromium, local) | y identical across all 10 cycles (production: 7764). |
| Accordion state restored after Back | A (Chromium, local) | Open row restored in all 10 cycles, no animated re-open. |
| Five-stage story position restore | B | Scroll position restores; per-stage state follows scroll. Not separately recorded. |
| Skip before/after hydration | B | Not re-tested in V7.2. |
| Reduced motion final state | B | Existing behaviour retained; not re-tested. |
| Story stage consistent 16:10, no clipped captures | A (visual, Chromium 1440) | Homepage and Players journeys reviewed. Mobile composition reviewed less thoroughly. |
| Story ghosting | B | Transition timings changed; viewed in stills only, not video. |
| Players "1-to-1" plate | A (visual, 1440) | Restyled as dark 16:10 row layout. |
| Technical credibility compact | A (visual, 1440) | Four rows: Observed, Estimated, Illustrative, Validated, plus 3D replay note. |
| Closing section and footer not two oversized statements | A (visual, 1440) | One lime closing band; footer slogan scaled down. |
| Blanket "illustrative" footer line removed | A | Removed from `PublicFooter.tsx`. `v6/footer.template.tsx` still has it; unused by the V7 public site, not confirmed. |
| Typography/spacing reduced | C | Tokens reduced and homepage reviewed at 1440. Tablet/mobile and secondary pages not fully reviewed. |
| Page-specific compositions (Analysis, Academy, Wellness, Community, Coaches, Parents, Pricing, Scores, Safeguarding, About, Scout) | C | Analysis reviewed in full at 1440 and reads as its own composition. Others not individually re-reviewed in V7.2. |
| Navigation/button consistency | D | Not audited in V7.2. |
| Responsive sweep at nine widths | D | Not completed. |
| axe / keyboard / WCAG pass | D | Not run in V7.2. |
| Safari/WebKit, Firefox | D | Not tested. Owner checklist in BROWSER_COMPATIBILITY_REPORT.md. |
| Before/after screenshots and videos | D | Not produced. |
