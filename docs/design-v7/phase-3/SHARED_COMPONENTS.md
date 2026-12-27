# Shared components (Phase 3 scope)

| Component | Files | Used by | Notes |
|---|---|---|---|
| `SubpageV6` / `renderSubpage` | `subpage.template.tsx` (732 lines, `@ts-nocheck`) | all three role pages | one skeleton, copy in `site-content.ts`; roles read as recoloured copies |
| `site-content.ts` `P`, `S`, `PR` | one 150-line file of dense objects | roles, pricing | data and copy mixed with colours and SVG paths; hard to review or test |
| Pricing, Scores, Safeguarding, FAQ templates | `*.template.tsx` plus `pages-logic.ts` (`@ts-nocheck`, view-model with hard-coded copy) | the four commercial pages | copy in logic file, not typed |
| `V6Nav`, `V6Footer` | `V6Nav.tsx`, `V6Footer.tsx` | V6 pages | footer text "Values shown on this site are illustrative." |
| `MarketingNav`, `MarketingFooter` | `components/marketing/` | about, our-story, contact, get-started | second nav system |
| `LegalPage` | `components/legal/` | four legal pages | stable |
| `AuthShell` | `components/auth/` | sign-in, sign-up | minimal copy |
| Phase 2 primitives | `components/pillars/{primitives,Tabs,icons}` | pillars | typed, could host role and commercial pages |
| Motion | `v6/motion.ts`, `tab-keys.ts` | V6 pages | Phase 1 and 2 fixes included |

Recommendation: before redesign, move role, pricing and FAQ copy out of `site-content.ts` and `pages-logic.ts` into typed modules like the pillar copy modules so claims can be tested; give role pages distinct compositions; retire the legacy nav.
