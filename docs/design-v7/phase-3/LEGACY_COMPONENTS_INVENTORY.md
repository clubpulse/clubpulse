# Legacy public components: inventory and cleanup recommendation

Nothing here was deleted. This is the evidence for a separate cleanup commit.

## A. No longer routed by any page

| File | Lines | Referenced by (non-test) | Notes |
|---|---|---|---|
| `components/v6/PagesV6.tsx` | 58 | none in `app/` | Wrapper for faq, safeguarding, scores, pricing templates |
| `components/v6/SubpageV6.tsx` | 70 | none in `app/` | Wrapper for `subpage.template` |
| `components/v6/subpage.template.tsx` | 732 | `SubpageV6.tsx` | Old role and pillar subpage; imports `tab-keys`, `site-content`; hover CSS `subpage.template.hover.css` |
| `components/v6/faq.template.tsx` | 69 | `PagesV6.tsx` | |
| `components/v6/safeguarding.template.tsx` | 68 | `PagesV6.tsx` | `.hover.css` companion |
| `components/v6/scores.template.tsx` | 159 | `PagesV6.tsx` | Contains "Amounts shown are examples"; `.hover.css` companion |
| `components/v6/pricing.template.tsx` | 199 | `PagesV6.tsx` | Uses `tab-keys`; `.hover.css` companion |
| `components/v6/pages-logic.ts` | 84 | `PagesV6.tsx` | Old pricing, scores and DBS wording logic |
| `components/site/DesignPage.tsx` | n/a | none | Imports `lib/marketing/site-content`; unreferenced; imports `RoleShowcase` |

## B. Still live, do not remove with the above

| File | Why it stays |
|---|---|
| `components/v6/site-content.ts` | Imported by `PricingView`, `PhoneMock`, `RoleShowcase`, `DesignPage` and read as a file by a Phase 2 test |
| `components/site/PricingView.tsx` | `EnquiryModal` is used by the new `PricingPage`; also imported by `PagesV6` |
| `components/site/PhoneMock.tsx`, `RoleShowcase.tsx` | Only reachable through `DesignPage`; become dead if `DesignPage` is removed, but verify nothing else uses them first |
| `v6/tab-keys.ts`, `paths.ts`, `css.ts`, `motion.ts`, `V6Nav`, `V6Footer`, `home.template`, `HomeV6`, `nav.template`, `footer.template` | Used by the homepage, new pages and Phase 2 `Tabs` |

## C. Tests that read the legacy files

| Test | Dependency | Effect of removal |
|---|---|---|
| `__tests__/home.v7-phase-1.test.ts` | reads `scores.template`, `pricing.template`, `pages-logic`, `site-content`, and loops over `subpage, scores, safeguarding, pricing, faq` templates for one-main and tab-key assertions | Those assertions would fail; replace with equivalents on the new page components (the Phase 3 test already asserts one `<H1`, one `<main` in the shell, headings and prices) |
| `__tests__/pillars.v7-phase-2.test.ts` | reads `site-content.ts` for wellness privacy strings | Keep the file, or move the assertion to the pillar `copy.ts` |
| `__tests__/site-auth-entry.test.ts` | reads `nav.template.tsx`; pricing assertion now reads `PricingPage.tsx` | No change needed |

## D. Regression risks
1. Phase 1 test coverage of "no emoji, no unsupported claims" in old templates is lost unless mirrored: the new `public.v7-phase-3` tests cover the live pages.
2. `site-content.ts` carries pillar demo data that `PhoneMock` and `RoleShowcase` use; deleting it with the templates would break the build via `PricingView`.
3. The `.hover.css` files are imported by their templates; remove together.
4. `lint:emoji` and `lint:stack` scan all files; removal reduces scope only.
5. Next.js build has no dynamic import of these files (searched `import(`); no route references them.

## E. Recommended cleanup (separate commit, after Phase 3 merges)
1. Delete group A except `DesignPage` chain, together with the `.hover.css` files.
2. Rewrite the affected Phase 1 test blocks (section C) against the new components in the same commit.
3. Remove `DesignPage`, `RoleShowcase`, `PhoneMock` and `site-content.ts` only after confirming by search and build that nothing imports them; move `EnquiryModal` out of `PricingView` into `components/public/` first.
4. Gate: `tsc`, lint, emoji lint, full Jest and CI on the branch.
