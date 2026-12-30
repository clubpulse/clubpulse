# RC1 owner-approved decision register

Recorded 29 December 2026 from the owner's RC1 brief (00:36). This supersedes earlier conflicting recommendations, including the Phase 11 recommendation of 500 Scores = £1.

| # | Decision | Scope and limits |
| --- | --- | --- |
| D1 | Production build: isolated relocation of `coachChatOpen` and `signatureMatches` into library modules | Signatures, implementation, auth, error handling unchanged; imports and tests updated |
| D2 | Standard Scores conversion: **100 Scores = £1** | Supersedes 500 = £1. Standard conversion only; not charity, fee-offset, club overrides, reward prices, earning rates, joining bonuses, pack prices or historical rates |
| D3 | Gift cards: explicit catalogue face values; reject missing or invalid | No inferred face value from Scores; reward tiers and prices unchanged |
| D4 | Charity defaults retained as they are | Not aligned to the standard conversion; discrepancies reported, not fixed |
| D5 | Club fee-offset defaults retained as they are | Same |
| D6 | Club cash-out: retain 20% margin, disclose clearly | New calculations only: gross = Scores / 100, net = 80% of gross; queued and historical cash-outs are not revalued |
| D7 | Club-funded Scores packs retained; public wording clarified | Prices, quantities, eligibility and payment handlers unchanged |
| D8 | Junior Wellness: age-appropriate, parental-consent-controlled access | Grassroots-first; fail safely where policy is unspecific; consent does not override statutory or third-party age limits; no new sensitive-data collection |
| D9 | Native version retained at 1.1.0 after release-history verification | `RELEASE.md` is the stale document |
| D10 | Native Community retained enabled, subject to safeguarding verification | No unrelated flag changes |
| D11 | Notification tap navigation: isolated permission-aware correction | Existing destinations only; payload validated; no access-control bypass |
| D12 | Accessibility: correct all reported findings | WCAG 2.2 AA target; no compliance claim without evidence |
| D13 | Phase 10D: local GVHMR testing approved subject to licence conditions and footage consent | See `PHASE_10D_STATUS.md`; no footage processed |

Not authorised: merge, deploy, publish, production migrations, spending, rescaling balances, rewriting or revaluing historical transactions, repricing reward tiers, changing earning rates or joining bonuses, executing financial transactions, changing production settings.
