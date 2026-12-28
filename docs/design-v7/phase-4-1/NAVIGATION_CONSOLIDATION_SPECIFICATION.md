# Navigation consolidation specification (Phase 4.1)

No navigation was changed and no items were removed. The native app is untouched.

## The definitions
| File | Responsibility |
|---|---|
| `lib/nav/menu.ts` | Full link catalogue (`NAV_GROUPS`), `canSee` (role, junior, adult-only), `isParked` / `isParkedPath`, `menuFor`. The proxy uses `isParkedPath`. **Proposed authoritative source.** |
| `lib/nav/hubs.ts` | v6 tab bar per role and sub-tabs; `hideForJunior`; mirrored by `expo/lib/hubs.ts` (a test keeps them level) |
| `lib/nav/bottom.ts` | Phone bottom bar |
| `lib/nav/role-pages.ts` | Role page views |
| `lib/nav/pillars.ts` and pillar facts | Pillar groupings derived from `menuFor` |

## Specification
1. Keep `menu.ts` as the single catalogue of links with conditions (role, junior, adult, feature, entitlement). Make `hubs.ts`, `bottom.ts` and `role-pages.ts` select from it by key rather than redeclaring hrefs and labels.
2. Move "hidden for junior" onto the catalogue entry and add a server-side `canAccessPath(audience, path)` built from the same data, so hiding and enforcing cannot drift (see JUNIOR_ACCESS_REVIEW.md).
3. Generate the Expo copy from the same data (shared JSON) for web and native parity, in a later native phase.
4. Preserve all conditions. Do not expose Community, Scores or fixtures while parked.
5. A test per definition: every href in hubs, bottom and role-pages exists in the catalogue.
