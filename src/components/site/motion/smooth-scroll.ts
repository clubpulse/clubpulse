import type { gsap as GSAP } from 'gsap';

type Gsap = typeof GSAP;

export type SmoothScroll = { destroy: () => void };

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

function isInteractive(t: EventTarget | null): boolean {
  return t instanceof HTMLElement && (/^(input|textarea|select|button|a|summary)$/i.test(t.tagName) || t.isContentEditable);
}

/** True when the wheel is over a nested scroller (a menu, a code box) that can still move that way: leave it to the browser. */
function insideNestedScroller(t: EventTarget | null, dy: number): boolean {
  let el = t instanceof Element ? t : null;
  while (el && el !== document.body && el !== document.documentElement) {
    const s = getComputedStyle(el);
    if (/(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 1) {
      const atTop = el.scrollTop <= 0;
      const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
      if ((dy < 0 && !atTop) || (dy > 0 && !atBottom)) return true;
    }
    el = el.parentElement;
  }
  return false;
}

/**
 * Eased wheel scrolling for the document: the wheel moves a target, and the page glides to it.
 *
 * The caller only creates this on desktop marketing pages with motion allowed (see gates.ts) and destroys it the moment
 * that stops being true. It never takes over: pinch zoom, sideways scrolling, nested scrollers, form fields, the
 * scrollbar, find-in-page and anchor jumps all keep working, and destroy() puts the page back exactly as it was.
 */
export function createSmoothScroll(g: Gsap): SmoothScroll {
  const root = document.documentElement;
  const prevBehavior = root.style.scrollBehavior;
  root.style.scrollBehavior = 'auto';

  const st = { current: window.scrollY, target: window.scrollY, last: window.scrollY };
  const max = () => Math.max(0, root.scrollHeight - window.innerHeight);

  const onWheel = (e: WheelEvent) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey) return; // pinch zoom and browser zoom
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; // sideways
    if (insideNestedScroller(e.target, e.deltaY)) return;
    e.preventDefault();
    const d = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? window.innerHeight : 1);
    st.target = clamp(st.target + clamp(d, -120, 120) * 0.8, 0, max());
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || isInteractive(e.target)) return;
    const h = window.innerHeight;
    const map: Record<string, number> = { ArrowDown: 240, ArrowUp: -240, PageDown: h * 0.9, PageUp: -h * 0.9, Home: -1e9, End: 1e9 };
    const step = e.key === ' ' ? (e.shiftKey ? -h * 0.9 : h * 0.9) : map[e.key];
    if (step == null) return;
    e.preventDefault();
    st.target = clamp(st.target + step, 0, max());
  };

  // Anything else that moves the page (scrollbar drag, find-in-page, the logo's own scroll-to-top): follow it instead of fighting it.
  const onScroll = () => {
    if (Math.abs(window.scrollY - st.last) > 2) {
      st.current = st.target = st.last = window.scrollY;
    }
  };

  const onClick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const a = (e.target as Element | null)?.closest?.('a[href^="#"]') as HTMLAnchorElement | null;
    const id = a?.getAttribute('href')?.slice(1);
    if (!a || !id) return;
    const t = document.getElementById(decodeURIComponent(id));
    if (!t) return;
    e.preventDefault();
    const margin = parseFloat(getComputedStyle(t).scrollMarginTop) || 0;
    const y = clamp(t.getBoundingClientRect().top + window.scrollY - margin, 0, max());
    g.to(st, { target: y, duration: 1, ease: 'power2.inOut', overwrite: true });
    history.replaceState(null, '', `#${id}`);
  };

  const tick = (_time: number, deltaMs: number) => {
    st.target = clamp(st.target, 0, max());
    // Frame-rate independent: the same glide at 60Hz and 144Hz.
    const k = 1 - Math.pow(1 - 0.07, Math.min(deltaMs, 64) / (1000 / 60));
    const next = Math.round((st.current + (st.target - st.current) * k) * 100) / 100;
    if (Math.abs(next - st.current) > 0.005) {
      st.current = st.last = next;
      window.scrollTo(0, next);
    }
  };

  window.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('keydown', onKey);
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('click', onClick);
  g.ticker.add(tick);

  return {
    destroy() {
      g.ticker.remove(tick);
      g.killTweensOf(st);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('click', onClick);
      root.style.scrollBehavior = prevBehavior;
    },
  };
}
