// Public Turnstile site key for the Expo app. The secret stays on the server and in Supabase.
// With no key, the auth screens send no captchaToken and behave as before. Supabase Auth captcha
// is project-wide, so leave it off in the dashboard until a build that includes
// EXPO_PUBLIC_TURNSTILE_SITE_KEY is the one people use. See expo/RELEASE.md.

const SITE_KEY = /^[A-Za-z0-9_-]+$/;

export function turnstileSiteKey(): string {
  const key = process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY ?? '';
  return SITE_KEY.test(key) ? key : '';
}

export function captchaRequired(): boolean {
  return turnstileSiteKey().length > 0;
}

/** Adds a one-time captcha token when the widget produced one, and leaves the options alone otherwise. */
export function withCaptchaToken<T extends object>(options: T, token: string | null | undefined): T & { captchaToken?: string } {
  if (!token) return options;
  return { ...options, captchaToken: token };
}

/** Hostname Turnstile will see. Must be a host the site key allows (the website). */
export function turnstileBaseUrl(): string {
  const raw = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '');
  if (!raw) return 'https://www.shiftup.club';
  try {
    return new URL(raw).origin;
  } catch {
    return 'https://www.shiftup.club';
  }
}

/** A small page that renders Turnstile and posts the token back to the app. Empty when the key is unusable. */
export function turnstileHtml(siteKey: string): string {
  if (!SITE_KEY.test(siteKey)) return '';
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<script src="https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onTurnstileLoad&render=explicit" async defer></script>
<style>html,body{margin:0;background:#04091A;} #c{display:flex;justify-content:center;}</style>
</head>
<body>
<div id="c"></div>
<script>
function post(payload) {
  if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(payload));
}
function onTurnstileLoad() {
  window.turnstile.render('#c', {
    sitekey: '${siteKey}',
    theme: 'dark',
    callback: function (token) { post({ type: 'token', token: token }); },
    'expired-callback': function () { post({ type: 'expired' }); },
    'error-callback': function () { post({ type: 'error' }); }
  });
}
</script>
</body>
</html>`;
}
