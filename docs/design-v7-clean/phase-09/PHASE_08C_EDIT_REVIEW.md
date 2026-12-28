# Review of the Phase 08C edits outside the stated ownership

Reviewed 28 December 2026 by reading `git diff 9d02375d f346ba10` for the listed files.

| File | Finding |
| --- | --- |
| `src/app/(admin)/admin/club/join/page.tsx` | Data loading, the club lookup, `nameOf`, pending and verified lists and the invite link are unchanged. Only the returned markup moved into `JoinView`, which receives the same values. No permission check was removed. |
| `src/app/(dashboard)/availability/page.tsx` | The membership query, fixture query and `canSelect` (`getSelectorClubId`) are unchanged. The "no club" and empty-fixtures markup moved into `FixturesView`. The "Select the XI" link to `/team-selection` is kept and still shown only when `canSelect`. |
| `src/app/(dashboard)/team-selection/page.tsx` | Row loading unchanged; markup moved into `SquadView`. |
| `src/components/availability/AvailabilityCard.tsx` | `handleStatus`, the pending state and the three statuses are unchanged. Inline styles became classes; icons removed in favour of text; `aria-pressed` added. Behaviour unchanged. |
| `src/components/availability/XISelector.tsx` | `toggle`, `confirm`, the 11-player limit logic and the note field are unchanged; the buttons keep `onClick={confirm}` and the same `disabled` condition. The status dot colours were lightened and short labels added. |

Conclusion: the edits are presentational. Handlers, permissions, data access and behaviour are intact. This is a read of the diff, backed by the existing Jest suite passing (252 suites), not an authenticated test. The edits were outside the 08C ownership list the fork was given; the report disclosed it, and ownership boundaries are restated for Phase 09.
