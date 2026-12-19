// Lets a native strip sit on top of a WebView page and scroll away with it.
// The page gets blank space at its top the height of the strip, and reports how far it has scrolled, so the strip
// can be moved up by exactly that much. Free of React Native imports so it can be tested on its own.

/** Script for the page: reserves `height` points at the top and posts the scroll position. Safe to run again. */
export function insetScript(height: number): string {
  const h = Math.max(0, Math.round(height));
  return `(function(){
  try {
    document.documentElement.style.setProperty('padding-top', '${h}px', 'important');
    if (!window.__shiftupScrollWatch) {
      window.__shiftupScrollWatch = true;
      var pending = false;
      var send = function () {
        pending = false;
        var y = window.pageYOffset || document.documentElement.scrollTop || 0;
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'scroll', y: y }));
      };
      window.addEventListener('scroll', function () {
        if (!pending) { pending = true; window.requestAnimationFrame(send); }
      }, { passive: true });
    }
  } catch (e) {}
  true;
})();`;
}

/** The scroll position in a WebView message, or null for any other message. */
export function parseScrollMessage(data: string): number | null {
  try {
    const message = JSON.parse(data) as { type?: unknown; y?: unknown };
    if (message?.type === 'scroll' && typeof message.y === 'number' && Number.isFinite(message.y)) return Math.max(0, message.y);
  } catch {
    // Not ours
  }
  return null;
}
