/**
 * Where to send a plain-http request, or null when it is already https (or not behind a proxy).
 * Vercel redirects http to https at the edge already; this keeps that true if the app is served elsewhere.
 * Only trusts x-forwarded-proto, so `next start` on localhost over http is left alone.
 */
export function httpsRedirectUrl(headers: Pick<Headers, 'get'>, url: string, nodeEnv = process.env.NODE_ENV): string | null {
  if (nodeEnv !== 'production') return null;
  if (headers.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase() !== 'http') return null;
  const target = new URL(url);
  if (target.hostname === 'localhost' || target.hostname === '127.0.0.1' || target.hostname === '[::1]') return null;
  target.protocol = 'https:';
  target.port = '';
  return target.toString();
}
