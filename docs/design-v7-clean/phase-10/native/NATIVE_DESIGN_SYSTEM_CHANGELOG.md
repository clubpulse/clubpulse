# Native design system changelog (Phase 10A)

Scope: presentation only. No handler, route, permission, flag, API or dependency changed. Evidence level: native TypeScript compiles (`cd expo && npx tsc --noEmit`, clean). Nothing here has been seen on a simulator, emulator or physical phone.

## Tokens (parent commit af08a314)
- `v7` colours added to `expo/constants/theme.ts`: Carbon #101211, Ivory #F5F4EF, Forest #10251E, Graphite #252925, plus `rule` and `ruleStrong` hairlines.
- `touch` (44 iOS, 48 Android) and `tabularNums` helpers. Existing palette, logo, navy, lime and role colours are untouched.
- Barlow Condensed (`display`) stays the heading and statistic face. Inter is not a dependency and was not added; the system font carries UI text. Owner decision required if Inter is wanted (it needs a new package).

## Shared components
| Component | Change |
|---|---|
| `Magic.Hero` | Drifting glow blobs and ring glow removed; now a flat panel with a role-colour rule. Props kept (`to` optional). Unused elsewhere today. |
| `Magic.GlowCard` | Entrance travel 12 to 6 points, 520 to 360 ms, press scale 0.97 to 0.985, tint border alpha reduced. Reduced-motion path unchanged. |
| `Magic.CountUp` | Tabular numerals. |
| `MotionIcon` | Bob amplitude 4 to 2 points, scale 1.08 to 1.03, slower. Reduced-motion path unchanged. |
| `Card` | Border now `v7.rule`. Optional `onPress` and `accessibilityLabel` added (adds a pressed state); existing callers unaffected. |
| `Screen` | Keyboard handling: `automaticallyAdjustKeyboardInsets`, `keyboardDismissMode="on-drag"`. |
| `AppHeader`, `BackBar` | Back targets 44 points high. |
| `HubScreen` | Segment pills 40 to 44 points. Role and segment logic untouched. |
| `v6/Blocks` | Seg and Chips 44 points; pressed states on CTAs, prompt, Seg, Chips, Button; Button disabled styling; section action hit area enlarged. |
| `StateNotice` (new) | One loading, empty and error presentation with 44 point retry. Not yet adopted by Stream B screens; available for them. |
| Tab bar (`(tabs)/_layout.tsx`) | Landscape left and right safe-area padding; pressed state; tabular badge numerals; hidden on Android while the keyboard is open so it does not ride over the field. Tab list, order, role visibility and badge counts unchanged. |

## Not changed
Logo assets, colours of role pillars, fonts loaded, `statNum` (already tabular), Turnstile, TopBar (already 44 point with tabular Scores), LogoLoader (already reduced-motion aware).
