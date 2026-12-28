# Phase 11C report: commercial, safeguarding and functional proposals

Proposal and investigation only. No source, constant, balance, price, fee, entitlement or flag changed.

Deliverables
- `commercial/COMMERCIAL_CORRECTION_PLAN.md`: 11 paths, per-path files, calculations, impact, historical implications, DB changes, order, tests, rollback.
- `safeguarding/SAFEGUARDING_ELIGIBILITY_DECISION.md`: three-way Wellness discrepancy, per sub-feature options.
- `functional/FUNCTIONAL_CORRECTION_PROPOSALS.md`: A1 to A4, B1 to B4.
- Corrections of fact appended to the two Phase 10 registers.
- `src/__tests__/phase11-commercial-characterisation.test.ts` (3 tests, pass against current code).

Headline findings
1. Three coexisting Scores rates (SQL 500, TS UI 100, Rewards V1 about 100). Cash-out preview and payout disagree if the SQL migration is live.
2. Queued cash-outs store no GBP amount.
3. Rewards V1 gift tiers conflict with the 500 Scores = £1 standard; owner decision needed.
4. Junior Wellness is hidden in hub tabs, shown in the sidebar and reachable in routes and APIs; public copy contradicts the sidebar.
5. `adult: true` routes are hidden from juniors in the menu only.

Unverified: production state of migrations `20261111000001` and `20261227000002`; WebView dialog behaviour; hydration warning reproduction.

Appendix: unused component candidates (30) were listed in the Stream C investigation; to be re-scanned before deletion.
