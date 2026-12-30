# Phase 09A report: Coach AI, notifications, settings and account

Presentation only. No handler, endpoint, validation, prompt, model, limit, entitlement, preference or default was changed.

## Inventory
- Coach AI is the Companion: `ChatWindow`, `ChatInput`, `ChatMessage` (now unused, left in place), `CoachingInsightsCard` (no importer found in the app).
- Notifications: `InboxView` (Messages and Notifications). No notification-preferences screen exists.
- Account: `EditProfileForm` (name and display name only), public guardian confirmation page.
- Not found in the repository: linked accounts, membership settings, data-management or support settings screens. Nothing was invented.
- Not restyled in this stream: `UploadConsentGate`, `ResetPasswordForm`, sign-in/sign-up (consent and auth handlers, left untouched on purpose).

## Visual changelog
- Coach AI: coach and player turns labelled, coach replies carry a lime rule, suggested questions become a ruled list, send control squared, thread is a labelled live region. Same STARTERS, copy, loading text ("Coach is thinking…"), toast on error and history behaviour. `CoachView` is a presentation view; `ChatWindow` still owns state and the POST.
- Coaching observations: tagged categories (Strength, Focus area, Trend, Technique), "Try:" recommendation, "Noted" without a glyph. Fetch, realtime and PATCH remain in the card.
- Inbox: ruled lists, unread dot plus text label, unread count, timestamps (existing `createdAt`, shown as `28 Dec, 09:15`, Europe/London). Category label mirrors the existing link mapping. Same links and "Mark all as read" action.
- Account form: grouped Profile and Sign-in sections, email and sport shown read-only (existing profile fields). Same fields, limits and save call.
- Guardian confirmation: restyled card; token handling and form POST unchanged.

## Preservation
No change to `src/app/api/**`, `src/lib/**`, `.env`, flags, migrations or `src/components/v6`. Shared files `app-v6.css` and `screens.tsx` not edited. Styles live in `src/components/phase09a/p9a.css` (scoped `.p9a`).

## Evidence
`before/` and `after/` at 320, 390, 768, 1024, 1440, 1920 with `report.json`; `recordings/` has three interactions (composer and suggested topics, inbox keyboard navigation, account form editing). All fixtures are synthetic and labelled. "Before" was rendered from a baseline worktree at `f06ba394` using the old components. One before capture set is 53 of 54 images.

## Limits
- Dev server was restarted several times under memory pressure; a few after captures logged "Invalid or unexpected token" and a 500 during a restart. Horizontal overflow: none at any width.
- Not verified on a physical phone, Firefox, WebKit or a screen reader; no accessibility or visual-approval claim is made. No authenticated checks.
- Unavailable state of Coach AI is a preview of the existing error text; in the product the error still appears as the existing toast.
- Guardian page captured through its public route with a dummy token; no confirmation was submitted.

## Functional concerns (not changed)
- `ChatMessage.tsx` and `CoachingInsightsCard` appear unreferenced in the app.
- `ActionButton` uses `window.confirm`.
