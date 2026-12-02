// Cloudflare Turnstile. Env-gated: with no site key the widget is not shown and with no secret the
// server skips the check, so local development and tests work without a Cloudflare account.
//   NEXT_PUBLIC_TURNSTILE_SITE_KEY  public site key (shown in the page)
//   TURNSTILE_SECRET_KEY            server secret (never sent to the browser)
// Supabase Auth checks the token itself for sign-in, sign-up and password reset once Captcha protection is
// switched on in the dashboard; we pass it as options.captchaToken.
// That switch is project-wide. The Expo app sends a token from its own Turnstile widget
// (expo/components/Turnstile.tsx) only when the build includes EXPO_PUBLIC_TURNSTILE_SITE_KEY.
// Leave the dashboard captcha off until that build is the one people use, or the app cannot sign in.
// See expo/RELEASE.md.

export const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export const captchaEnabled = () => Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);

/** Server-side check for our own public routes. Returns true when the check passes or is not configured. */
export async function verifyTurnstile(token: string | null | undefined, ip?: string, fetcher: typeof fetch = fetch): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;
  try {
    const body = new URLSearchParams({ secret, response: token });
    if (ip && ip !== 'unknown') body.set('remoteip', ip);
    const res = await fetcher(TURNSTILE_VERIFY_URL, { method: 'POST', body });
    const json = (await res.json()) as { success?: boolean };
    return json.success === true;
  } catch {
    return false;
  }
}
