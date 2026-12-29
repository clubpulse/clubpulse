# Changed tests

## CR-E
- `src/__tests__/brand-logo.test.ts`, "footer and legal headers use the larger size too": the legal pages no longer contain their own `<BrandLogo>`; their header is the public shell's nav (36px high logo, about 143px wide). The assertion for `LegalPage.tsx` was replaced by a check that legal pages render inside `PublicShell` and that the shell logo is at least 36px high. The MarketingFooter check is unchanged. Reason: superseded visual structure, not weakened intent.
