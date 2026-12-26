// The phone's side of the Community "Open The XI" card. Keep in step with src/lib/xi/launch-bridge.ts.
// Free of React Native imports so it can be tested on its own.

export const XI_OPEN_TYPE = 'xi:open';
const ALLOWED_HOSTS = ['the-xi.app', 'www.the-xi.app'];

/** The URL to open from a page message, or null for anything else. Only https links on The XI's own site are accepted. */
export function parseXiOpen(data: string): string | null {
  try {
    const m = JSON.parse(data) as { type?: unknown; url?: unknown };
    if (m?.type !== XI_OPEN_TYPE || typeof m.url !== 'string' || m.url.length > 2048) return null;
    const u = new URL(m.url);
    if (u.protocol !== 'https:' || u.username || u.password) return null;
    return ALLOWED_HOSTS.includes(u.hostname.toLowerCase()) ? u.toString() : null;
  } catch {
    return null;
  }
}
