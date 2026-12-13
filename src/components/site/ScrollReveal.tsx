'use client';

import { useEffect } from 'react';

const DEFAULT = '.su-section, .su-main .su-card, .su-main .su-photo, .su-main details, .su-main [data-reveal], .su-foot';

/**
 * Calm scroll-reveal for the marketing pages: each section, card and photo rises about 16px and fades in
 * over about 600ms, lightly staggered, as it nears the screen.
 *
 * Safe by design:
 * - Nothing is hidden until this has mounted, so content is visible without JS.
 * - Anything already on screen is left alone (it is never hidden), so nothing flashes.
 * - A scroll and resize check backs up IntersectionObserver, so Safari can never leave content hidden.
 * - Reduced motion: nothing is hidden or moved.
 * - Elements inside the hero keep their own entrance and are skipped here.
 */
export function ScrollReveal({ selector = DEFAULT }: { selector?: string }) {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const root = document.querySelector('.su-site') ?? document.body;
    const pending = new Set<HTMLElement>();
    const done = new WeakSet<HTMLElement>();
    const lastIn = (el: HTMLElement) => el.getBoundingClientRect().top < window.innerHeight * 0.96;
    const seen = new Map<Element, number>();
    // For the first moments the layout may still be moving (client-rendered sections), so on-screen elements are re-checked.
    let settled = false;
    let io: IntersectionObserver | null = null;

    // Pick up anything not looked at yet. Runs on mount and again when content is added later (client-rendered sections).
    const scan = () => {
      const all = Array.from(root.querySelectorAll<HTMLElement>(selector)).filter((el) => !done.has(el) && !el.closest('.su-hero, [data-no-reveal]'));
      for (const el of all) {
        if (lastIn(el)) { if (settled) done.add(el); continue; } // already on screen: leave visible
        done.add(el);
        const parent = el.parentElement as Element;
        const n = seen.get(parent) ?? 0;
        seen.set(parent, n + 1);
        el.style.setProperty('--rv-d', `${Math.min(n, 5) * 80}ms`);
        el.classList.add('su-rv');
        pending.add(el);
        io?.observe(el);
      }
    };

    const show = (el: HTMLElement) => {
      if (!pending.delete(el)) return;
      el.classList.add('in');
      io?.unobserve(el);
    };
    const sweep = () => { for (const el of Array.from(pending)) if (lastIn(el)) show(el); };

    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver((entries) => { for (const e of entries) if (e.isIntersecting) show(e.target as HTMLElement); }, { rootMargin: '0px 0px -4% 0px', threshold: 0.01 });
    }
    scan();
    let raf = 0;
    const mo = new MutationObserver(() => { if (!raf) raf = window.requestAnimationFrame(() => { raf = 0; scan(); sweep(); }); });
    mo.observe(root, { childList: true, subtree: true });
    window.addEventListener('scroll', sweep, { passive: true });
    window.addEventListener('resize', sweep);
    const t = window.setTimeout(() => { scan(); settled = true; scan(); sweep(); }, 700);
    // If anything is somehow still hidden once the page has settled and the user has scrolled to the end, show it.
    const end = () => { if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) for (const el of Array.from(pending)) show(el); };
    window.addEventListener('scroll', end, { passive: true });
    sweep();
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('scroll', sweep);
      window.removeEventListener('resize', sweep);
      window.removeEventListener('scroll', end);
      io?.disconnect();
      mo.disconnect();
      if (raf) window.cancelAnimationFrame(raf);
      pending.forEach((el) => { el.classList.remove('su-rv'); el.style.removeProperty('--rv-d'); });
    };
  }, [selector]);
  return null;
}
