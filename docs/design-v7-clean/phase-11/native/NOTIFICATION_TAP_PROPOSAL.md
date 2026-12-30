# Proposal: notification tap navigation (not activated)

Status: proposal. **Nothing here is implemented or active.** Tapping a notification currently only opens the app.

## Why the handler does nothing
In `expo/hooks/usePushNotifications.ts` the listener `addNotificationResponseReceivedListener` has an empty body with a comment ("Could deep-link to store, wallet, scratch card, etc.") and the data read is commented out. It has been that way since the file was introduced in `acdbb2a6` (9 December 2026): it is an unfinished stub, not a handler that was later disabled. The comment mentions store and scratch cards, which are parked features, so a quick implementation would risk routing to parked screens.

## What the server actually sends
`src/lib/community/notify.ts` posts to Expo push with `data` containing only ids as strings: `connectionId`, `postId` (with `from`), `requestId`, `sessionId`, `shortageId` (with `userId`). It carries **no `kind` and no route**. The kind exists only on the stored in-app notification. Safeguarding alerts send a push with title and body only. So a handler cannot reliably infer a destination from the payload.

## Minimal safe design
- Only act on a tap when a session exists (the auth gate has finished and the user is signed in); otherwise do nothing and let the normal launch flow run. Never navigate before authentication.
- Do not read a route from the payload. Allow-list by the **keys present**: any push whose `data` contains one of `connectionId`, `postId`, `requestId`, `sessionId`, `shortageId` opens the existing `/community/notifications` list; everything else is ignored. That is the one destination that already shows every notification, so a wrong guess cannot land on the wrong record.
- Only when `COMMUNITY_ENABLED` is true (the same flag that gates the screen); otherwise ignore.
- Ignore malformed payloads (non-object, non-string values, extra keys); never pass payload values into a path or URL; never open external URLs.
- Handle the cold-start tap with `Notifications.getLastNotificationResponseAsync()` once after the auth gate, and clear it afterwards so it does not re-fire.
- Junior and parent rules are unchanged because the destination screen applies them; the handler adds no access.
- Do not route to store, wallet, scratch cards or any parked screen.

## Tests (to write when approved)
Unit tests for a pure function `routeForNotification(data, { signedIn, communityEnabled })` returning a path or null: signed out returns null; flag off returns null; each known key returns `/community/notifications`; unknown keys, arrays, nested objects and URL-like values return null. A source test that the hook does not reference `router.push` with payload-derived strings and that no parked route appears in the allow-list.

## Risks
A notification could arrive for a record the user can no longer see (handled by the list showing current state). A push sent while signed out of a different account must not navigate (handled by the session check). Deep linking to a specific item needs the server to add a `kind` or route to `data`, which is an API contract change and out of scope here.

## Approval needed
Owner approval to implement the minimal handler above, or to extend the push payload (a server change) for item-level links.
