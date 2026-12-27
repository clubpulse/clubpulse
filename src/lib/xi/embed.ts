// Marks a SHIFTUP -> The XI handoff as embedded, so The XI can hide its own chrome.
// Free of React so the launch route, the fantasy page and tests can share it.

export const XI_EMBED_PARAM = 'embed';
export const XI_EMBED_VALUE = 'shiftup';

const XI_HOSTS = ['the-xi.app', 'www.the-xi.app'];

function allowedHosts(): string[] {
  const hosts = [...XI_HOSTS];
  const base = process.env.XI_API_BASE_URL;
  if (!base) return hosts;
  try {
    const host = new URL(base).hostname.toLowerCase();
    if (host && !hosts.includes(host)) hosts.push(host);
  } catch {
    // A bad override is ignored; the live XI hosts still apply.
  }
  return hosts;
}

/** True when this https URL is on The XI's own site. */
export function isXiHttpsUrl(url: string): boolean {
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:' || u.username || u.password) return false;
    return allowedHosts().includes(u.hostname.toLowerCase());
  } catch {
    return false;
  }
}

/** Appends embed=shiftup to a The XI handoff URL. Returns null when the URL is not a safe XI https link. */
export function withXiEmbed(launchUrl: string): string | null {
  if (!isXiHttpsUrl(launchUrl) || launchUrl.length > 2048) return null;
  const u = new URL(launchUrl);
  u.searchParams.set(XI_EMBED_PARAM, XI_EMBED_VALUE);
  return u.toString();
}
