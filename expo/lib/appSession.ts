// Hands the phone's sign-in to the website inside a WebView (POST /auth/app-session).
// The access token only lasts about an hour, and a phone that has been idle holds an old one. The server
// treats a bad token as "signed out" and clears the web session, which would show the web Sign-in page in a
// signed-in app. So the token is renewed first whenever it is missing an expiry or close to running out.
// Kept free of React Native imports so it can be tested on its own.

/** Renew the token when this close to running out, in seconds. */
export const REFRESH_WINDOW_S = 90;

type SessionLike = { access_token: string; expires_at?: number | null };
export type AuthLike = {
  getSession(): Promise<{ data: { session: SessionLike | null } }>;
  refreshSession(): Promise<{ data: { session: SessionLike | null }; error?: unknown }>;
};

export type AppSessionSource = { uri: string; method: 'POST'; body: string; headers: Record<string, string> };

/** An access token that is good for at least the next 90 seconds, or null when nobody is signed in on the phone. */
export async function freshAccessToken(auth: AuthLike, options: { force?: boolean; now?: () => number } = {}): Promise<string | null> {
  const { data } = await auth.getSession();
  const session = data.session;
  if (!session) return null;
  const nowS = (options.now ?? Date.now)() / 1000;
  const stale = options.force || !session.expires_at || session.expires_at - nowS <= REFRESH_WINDOW_S;
  if (!stale) return session.access_token;
  try {
    const { data: renewed, error } = await auth.refreshSession();
    if (!error && renewed.session?.access_token) return renewed.session.access_token;
  } catch {
    // Offline or refused: fall back to what the phone holds, which the server will check
  }
  return session.access_token;
}

/** The POST that signs the WebView in and then moves on to `next`. `signedIn` is false when the phone has no session. */
export async function buildAppSessionSource(
  auth: AuthLike,
  baseUrl: string,
  next: string,
  options: { force?: boolean; now?: () => number } = {},
): Promise<{ source: AppSessionSource; signedIn: boolean }> {
  const token = await freshAccessToken(auth, options);
  return {
    signedIn: !!token,
    source: {
      uri: `${baseUrl}/auth/app-session`,
      method: 'POST',
      body: `token=${encodeURIComponent(token ?? '')}&next=${encodeURIComponent(next)}`,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    },
  };
}

/** True for the website's sign-in page, which should never show inside the signed-in app. */
export function isSignInUrl(url: string | undefined | null, baseUrl: string): boolean {
  if (!url) return false;
  const bare = (value: string) => value.replace(/^(https?:\/\/)www\./, '$1');
  const base = bare(baseUrl);
  const target = bare(url);
  if (!target.startsWith(base)) return false;
  const path = target.slice(base.length).split(/[?#]/)[0];
  return path === '/auth/sign-in' || path.startsWith('/auth/sign-in/');
}

/** Allows one repeat of the handoff at a time. Reset it only on something the person did (the app coming back to the front). */
export function createRetryGuard() {
  let used = false;
  return {
    take(): boolean {
      if (used) return false;
      used = true;
      return true;
    },
    reset() {
      used = false;
    },
  };
}
