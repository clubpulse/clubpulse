// The phone's side of the Community fantasy page. Keep in step with src/lib/xi/launch-bridge.ts.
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

/** Hides The XI Fantasy card in the Community web view and sends /community/fantasy back to Community. */
export const HIDE_XI_FANTASY_JS = `(function(){
  function hide(){
    var links = document.querySelectorAll('a[href="/community/fantasy"]');
    for (var i = 0; i < links.length; i++) {
      var card = links[i].closest('.app-card');
      (card || links[i]).style.display = 'none';
    }
  }
  if (location.pathname === '/community/fantasy' || location.pathname.indexOf('/community/fantasy/') === 0) {
    location.replace('/community');
    return;
  }
  hide();
  if (window.MutationObserver) {
    new MutationObserver(hide).observe(document.documentElement, { childList: true, subtree: true });
  }
})(); true;`;
