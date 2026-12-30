# Club workspace changelog (Phase 10B)

Presentation only. No new native capability was added to match web.

| File | Change |
|---|---|
| `app/(tabs)/club.tsx` | Figure row (members, plan), tab roles and selected state, quick actions as flat tiles, row list for club tools and approvals, member rows, empty and loading states from the kit. All handlers kept: roles, add player side, members load, approval POST with Alert on failure, invite sheet (GET/POST, share, confirm to regenerate), join club (6-character code, pending state). "To decline, use the club dashboard on the web." and "To change someone's role or switch a member off, use the club dashboard on the web." kept. |
| `app/(tabs)/shifts.tsx` | Kit empty and loading states, Btn actions, tab roles, 44 pt tabs, flat card. |
| `app/post-shift.tsx` | Labelled inputs, 44 pt chips and days, alert role on errors, lime primary button. Validation and API unchanged. |

Parked flags (VOLUNTEERS, FIXTURES, CLUB tab) were not enabled or altered; shifts and post-shift remain reachable only as before.
