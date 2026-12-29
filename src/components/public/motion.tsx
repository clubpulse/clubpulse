'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import { STAGE_RATIO, StageContext } from './stage';

/** True when the visitor asks for reduced motion. Evaluated after mount so server and client markup match. */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    (cb) => { const q = window.matchMedia('(prefers-reduced-motion: reduce)'); q.addEventListener('change', cb); return () => q.removeEventListener('change', cb); },
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    () => false,
  );
}

/**
 * Runs `setup` inside a gsap.context once the element exists, with ScrollTrigger registered, and reverts everything on unmount.
 * Nothing runs for reduced motion. Libraries load on demand so pages without motion do not pay for them.
 */
export function useGsapContext<T extends HTMLElement>(setup: (ctx: { gsap: typeof import('gsap').gsap; ScrollTrigger: typeof import('gsap/ScrollTrigger').ScrollTrigger; el: T }) => void, deps: unknown[] = []) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let ctx: { revert: () => void } | undefined;
    let dead = false;
    void Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([{ gsap }, { ScrollTrigger }]) => {
      if (dead) return;
      gsap.registerPlugin(ScrollTrigger);
      ctx = gsap.context(() => setup({ gsap, ScrollTrigger, el }), el);
    }).catch(() => { /* motion is an enhancement */ });
    return () => { dead = true; ctx?.revert(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
}

/**
 * Fades and lifts its children once as they enter the viewport. Content is visible without JavaScript and for reduced motion;
 * only elements below the fold at load are hidden, so nothing flashes. `delay` is in milliseconds.
 */
export function Reveal({ children, delay = 0, as: As = 'div', className, style }: { children: ReactNode; delay?: number; as?: 'div' | 'section' | 'li' | 'p' | 'span'; className?: string; style?: CSSProperties }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = el.getBoundingClientRect();
    if (r.top < window.innerHeight * 0.95 && r.bottom > 0) return; // already on screen: leave it alone
    el.setAttribute('data-reveal', 'pre');
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) { el.setAttribute('data-reveal', 'in'); io.disconnect(); }
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    io.observe(el);
    return () => { io.disconnect(); el.removeAttribute('data-reveal'); };
  }, []);
  const Tag = As as 'div';
  return <Tag ref={ref as React.RefObject<HTMLDivElement>} className={`pub-reveal ${className ?? ''}`.trim()} style={{ ...style, ['--rd' as string]: `${delay}ms` }}>{children}</Tag>;
}

/**
 * Moves its child up to `amount` percent (default 6, never more than 8) against the scroll. Desktop (1024px and up) only.
 * The child should be taller than the frame (use object-fit or an oversized graphic) so the edges never show.
 */
export function Parallax({ children, amount = 6, className, style }: { children: ReactNode; amount?: number; className?: string; style?: CSSProperties }) {
  const a = Math.min(8, Math.max(0, amount));
  const ref = useGsapContext<HTMLDivElement>(({ gsap, el }) => {
    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px)', () => {
      const inner = el.firstElementChild as HTMLElement | null;
      if (!inner) return;
      gsap.fromTo(inner, { yPercent: -a }, { yPercent: a, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  }, [a]);
  return <div ref={ref} className={className} style={{ overflow: 'hidden', ...style }}><div>{children}</div></div>;
}

export type StoryStep = { label: string; title: string; body: ReactNode; visual: ReactNode };

/**
 * A scroll explanation: the numbered steps scroll on the left while the matching visual stays in view on the right (1024px and up).
 * It uses sticky positioning, not pinning, so scrolling is never captured and the page keeps its natural length.
 * Below 1024px every step shows its own visual inline. The active step follows the viewport centre; tab order and the DOM stay in reading order.
 */
export function ScrollStory({ steps, id, indexLabel = 'Step' }: { steps: StoryStep[]; id?: string; indexLabel?: string }) {
  const [active, setActive] = useState(0);
  const refs = useRef<Array<HTMLElement | null>>([]);
  useEffect(() => {
    const els = refs.current.filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i)); });
    }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [steps.length]);
  return (
    <StageContext.Provider value={STAGE_RATIO}>
    <div className="pub-story" id={id}>
      <ol className="pub-story-steps" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {steps.map((s, i) => (
          <li key={s.label} ref={(el) => { refs.current[i] = el; }} data-i={i} data-active={active === i} className="pub-story-step">
            <div>
              <p className="pub-eyebrow">{s.label}</p>
              <h3 className="pub-display" data-size="h2" style={{ marginBottom: 16 }}>{s.title}</h3>
              <div className="pub-prose">{s.body}</div>
            </div>
            <div className="pub-story-visual-inline">{s.visual}</div>
          </li>
        ))}
      </ol>
      <div className="pub-story-visuals">
        <ol className="pub-story-progress" aria-label="Progress through the five stages">
          {steps.map((s, i) => <li key={s.label} data-state={i < active ? 'done' : i === active ? 'now' : 'next'} aria-current={i === active ? 'step' : undefined}><span className="pub-sr">{s.label}</span></li>)}
        </ol>
        {steps.map((s, i) => <div key={s.label} className="pub-story-visual" data-active={active === i} aria-hidden={active !== i}>{s.visual}</div>)}
      </div>
    </div>
    </StageContext.Provider>
  );
}
