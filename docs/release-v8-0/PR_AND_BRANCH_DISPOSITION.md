# Open pull request and branch disposition (proposal, nothing merged or closed)

Base for all comparisons: the release candidate branch. "Not in RC" = commits on the PR branch missing from the RC.

| PR | Branch | Not in RC | Proposed action | Reason |
|---|---|---|---|---|
| 383 | safeguarding/under-18-wellness-coach-ai | 4 | Do NOT merge as is | Adult-only Wellness and Coach AI for under-18s; conflicts with the approved junior policy (junior Wellness from age 14, subject to safeguarding-lead review). Review separately for reusable server-side checks and checklists. |
| 385 | safeguarding/restricted-feature-recommendations | 6 | Do NOT merge as is | Built on 383; same conflict. |
| 387 | stack-check/safeguarding-into-design | 38 | Do not merge | Marked DO NOT MERGE (CI check only). |
| 384 | net-lab/estimated-pace-presentation | 1 | Candidate, review then cherry-pick | Presents pace as an estimate; consistent with no invented pace. 5 files. |
| 386 | net-lab/tracker-contract-v2 | 3 | Candidate, needs review | Adds pace range, confidence, provenance to the contract; `NET_LAB_PACE_STORED` must stay disabled. 25 files. |
| 377 | fix/next-route-exports | 1 | Check against RC build | Fixes route export validation errors; may already be unnecessary if the RC builds. |
| 366 | cursor/rewards-v1-cleanups-50e2 | 1 | EXCLUDE | Locks 500 Scores = £1; contradicts approved 100 Scores = £1. |
| 367 | cursor/rewards-v1-cleanups-e746 | 1 | Review for overlap | 100 per pound; 29 files; may overlap RC1/RC2 commercial work. |
| 378-382 | design/shiftup-v7-phase-1..4 stack | 10-28 | Presumed superseded by V7.x/V8 lineage | Not reviewed commit by commit. |
| 193-258 | older cursor/* and research/proto branches | 500+ | Do not merge | Branched long ago; hundreds of commits behind. Any wanted feature should be re-checked against main. |
| 220-231, 357, 388 | Dependabot | n/a | Exclude from this release | Major bumps (TypeScript 7, ESLint 10, Anthropic SDK 1.x, Expo packages) are separate, risky changes; do after launch. |

Nothing above has been merged, closed or cherry-picked.
