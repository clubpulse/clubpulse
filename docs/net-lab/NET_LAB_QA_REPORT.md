# Net Lab tracker contract v2: QA report

Scope: code and automated checks only. Not verified on a physical phone, Firefox, WebKit or a screen reader. No accessibility or visual-approval claim. Pace is not validated against radar measurements.

## Automated coverage
| Area | Test file |
|---|---|
| Python contract, golden fixture, `tracker_pace`, no algorithm drift | `netlab/tests/test_pace_contract.py` |
| Tracker parsing, golden fixture, legacy reply, incoherent input | `src/__tests__/net-lab.pace.test.ts` |
| Confidence cap (high needs radar_validated) | same |
| Storage compatibility (flag off/on, historical row, re-validation on read) | same |
| Presentation (release range, first detection, low confidence, legacy single value, nothing recorded) | same |
| Web and native wording parity ("Estimated pace", no "Release speed") | `broadcast-skin.test.ts`, `expo.net-lab.test.ts` |
| Contest note wording | `net-lab-contest.view.test.ts` |

## Results
See the PR description for the final run (tsc, eslint, emoji, stack lint, pytest, Jest, real-Postgres boundary tests, CI).

## Known gaps
- No tracker glue in this repo passes `pace` yet, so live balls show no range until the external tracker sends it.
- Migration not applied; storage path exercised by unit tests with mocked data only.
- Contest card still shows first-detection pace.
