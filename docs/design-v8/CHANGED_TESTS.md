# V8 changed tests

Only assertions that described superseded presentation were changed. No behavioural assertion was weakened or removed.

| Test | Change | Reason |
|---|---|---|
| `home.player-redesign` > Today view | Class-name checks (`bc-rows`, `today-actions`, a CSS grid rule, `hero-strip`, `stat-num`) replaced by `v8-next`, `v8-list`, `v8-focus`, `v8-num` | V8 replaces the card and tile presentation with ruled lists and a footage panel. Labels, destinations (`/launch-scores`, `/companion`, `/academy/plan`), order and dialog behaviour are still asserted. |

## 29 December 2026: Player Home footage states
`home.player-redesign.test.ts`: the Today view no longer prints "Next up:" twice (the heading is "Next up" and the row shows the title alone), and the card heading is "Technical focus" instead of "Your one fix". Assertions follow the new copy. No logic assertion changed.
