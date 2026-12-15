'use client';

// Logging only, and only with ?perf=1: how long a press on any link takes to paint the next page.
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

export function NavTiming() {
  const pathname = usePathname();
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('perf') !== '1' && window.sessionStorage.getItem('perf') !== '1') return;
    window.sessionStorage.setItem('perf', '1');
    const down = (e: Event) => {
      const a = (e.target as HTMLElement | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!a) return;
      const t0 = performance.now();
      const to = a.getAttribute('href');
      requestAnimationFrame(() => requestAnimationFrame(() => console.info(`[nav] ${to} first paint after press ${Math.round(performance.now() - t0)} ms`)));
      (window as unknown as { __navStart?: { t: number; to: string | null } }).__navStart = { t: t0, to };
    };
    document.addEventListener('pointerdown', down, true);
    return () => document.removeEventListener('pointerdown', down, true);
  }, []);
  useEffect(() => {
    const start = (window as unknown as { __navStart?: { t: number; to: string | null } }).__navStart;
    if (start && window.sessionStorage.getItem('perf') === '1') {
      requestAnimationFrame(() => console.info(`[nav] ${start.to} page ready ${Math.round(performance.now() - start.t)} ms after press`));
      (window as unknown as { __navStart?: unknown }).__navStart = undefined;
    }
  }, [pathname]);
  return null;
}
