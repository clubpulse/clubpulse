# V8 native: what changed and how to verify on a device

Status: implemented in source. Not run on a simulator or device by Claude. `npx tsc --noEmit -p .` in `expo/` is clean (dependencies installed with `npm ci --ignore-scripts`).

## What changed (presentation only)
- `constants/theme.ts`: `radius` is now sm 4, md 4, lg 6, xl 6 (pill unchanged). Every panel, button and input that used the tokens becomes square-cornered.
- `components/Card.tsx`: carbon surface with a 2 pt ruled top edge instead of a bordered rounded navy card; pressed state uses graphite.
- `components/Screen.tsx`: 48 x 4 lime rule above the title; title 36 pt condensed, uppercase.
- Three close/menu buttons (`OfferUnlockSheet`, `HubScreen`, `v6/TopBar`) squared.
No versions, build config, flags, permissions, notification setup or native modules were touched. No WebView-to-native migration.

## To verify (owner, on the iMac or a phone)
1. `cd expo && npm ci && npx expo start` (Expo Go is not enough if the build uses custom native config; use the existing development build).
2. Check on a small iPhone (SE size), a large iPhone, an Android phone, and an iPad if you support it: Home cards, Wallet, Offers, Academy, Wellness, Community, Coach chat, Net Lab, Settings.
3. Look for: text clipped by the larger 36 pt screen titles (try Dynamic Type at the largest setting), buttons smaller than 44 pt, low-contrast text on the carbon cards, and any screen that still shows the old rounded navy card.
4. Confirm VoiceOver/TalkBack reads each screen title once as a header.
Record results in `docs/release-v8-0/VERIFICATION_LOG.md`.
