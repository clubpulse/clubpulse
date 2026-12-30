'use client';
// Shared frame for the four public feature pages. It keeps the site's navigation, footer and the existing motion engine
// (smooth scroll, nav behaviour, split-text reveals via data-a-*), then runs a page-specific GSAP/ScrollTrigger sequence.
// Content is complete in the markup: the sequences only animate FROM a hidden state, so reduced motion and no-JS show the final page.
import { useEffect, useRef, type ReactNode } from 'react';
import { V6Nav } from '@/components/v6/V6Nav';
import { V6Footer } from '@/components/v6/V6Footer';
import { initMotion } from '@/components/v6/motion';
import '@/components/v6/v6.css';
import './feature.css';

/* eslint-disable @typescript-eslint/no-explicit-any -- gsap is loaded dynamically and typed loosely here */
export type FxCtx = { root: HTMLElement; gsap: any; ST: any; mobile: boolean };
export type FxMotion = (c: FxCtx) => void;

export function FeatureShell({ current, tone, motion, children }: { current: string; tone: string; motion: FxMotion; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current?.querySelector<HTMLElement>('[data-su-root]');
    if (!root) return;
    const engine = initMotion(root);
    let dead = false;
    let revert: (() => void) | undefined;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) {
      ref.current?.classList.add('fx-live');
      (async () => {
        const [g, s] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
        if (dead) return;
        const gsap = g.gsap ?? g.default; const ST = s.ScrollTrigger ?? s.default;
        gsap.registerPlugin(ST);
        const ctx = gsap.context(() => motion({ root, gsap, ST, mobile: window.innerWidth <= 768 }), root);
        revert = () => ctx.revert();
        requestAnimationFrame(() => ST.refresh());
      })();
    }
    return () => { dead = true; revert?.(); ref.current?.classList.remove('fx-live'); engine.destroy(); };
  }, [motion]);
  return (
    <div ref={ref} className={`v6 fx fx-${tone}`}>
      <div data-su-root="" style={{ position: 'fixed', inset: 0, background: 'var(--su-ink)' }}>
        <V6Nav current={current} />
        <div data-scrollbar="" aria-hidden="true" style={{ position: 'fixed', top: 0, right: 0, width: 12, height: '100vh', zIndex: 60, display: 'flex', justifyContent: 'flex-end' }}>
          <div data-scrollthumb="" style={{ width: 6, height: 80, marginRight: 3, borderRadius: 6, background: 'rgba(255,255,255,.7)', opacity: 0 }} />
        </div>
        <div id="scroll-container" style={{ position: 'absolute', inset: 0, overflowY: 'auto', scrollbarWidth: 'none' }}>
          <main id="top">{children}</main>
          <V6Footer />
        </div>
      </div>
    </div>
  );
}
