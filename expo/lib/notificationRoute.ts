// Decides where tapping a push notification goes. Pure: no React, no Expo, no router, so it can be tested alone.
//
// The server's push `data` carries ids as strings and no route or kind (see src/lib/community/notify.ts), so the
// payload never chooses a destination. A push that carries one of the known id keys opens the existing
// Community notifications list, which shows every notification and applies the account's own rules (age, parent
// consent, lock, role). Nothing from the payload is placed in a path or URL. Anything else is ignored.

export const NOTIFICATIONS_PATH = '/community/notifications' as const;

// The id keys the server sends today. Presence of a key is all that is read; the values are never used.
export const KNOWN_PUSH_KEYS = ['connectionId', 'postId', 'requestId', 'sessionId', 'shortageId'] as const;
// Keys the server sends alongside an id (for example `from` with postId, `userId` with shortageId).
const COMPANION_KEYS = ['from', 'userId'] as const;

export type NotificationRouteContext = {
  /** True only once there is a signed-in session. A tap never navigates before sign-in. */
  signedIn: boolean;
  /** The same build flag that gates the Community screens. */
  communityEnabled: boolean;
  /** True while the server has locked the account (an under-18 without a consenting parent). */
  accountLocked?: boolean;
};

const ALLOWED = new Set<string>([...KNOWN_PUSH_KEYS, ...COMPANION_KEYS]);

export function routeForNotification(data: unknown, ctx: NotificationRouteContext): typeof NOTIFICATIONS_PATH | null {
  if (!ctx.signedIn || !ctx.communityEnabled || ctx.accountLocked) return null;
  if (data === null || typeof data !== 'object' || Array.isArray(data)) return null;
  const entries = Object.entries(data as Record<string, unknown>);
  if (entries.length === 0 || entries.length > 6) return null;
  let known = false;
  for (const [key, value] of entries) {
    if (!ALLOWED.has(key)) return null; // extra or unexpected keys: ignore the whole payload
    if (typeof value !== 'string' || value.length === 0 || value.length > 100) return null; // ids only, as short strings
    if ((KNOWN_PUSH_KEYS as readonly string[]).includes(key)) known = true;
  }
  return known ? NOTIFICATIONS_PATH : null;
}
