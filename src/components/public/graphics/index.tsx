'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/**
 * Original cricket line art. Plan views use pitch units (a 20.12 m pitch drawn at 25 units per metre is not claimed anywhere:
 * these are diagrams, not measurements). Every graphic is decorative unless `title` is given.
 */

type Base = { className?: string; title?: string; stroke?: string; accent?: string; draw?: boolean; slice?: boolean };
const a11y = (title?: string) => (title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true as const });

/** Adds data-draw="pre" after mount (so content is visible without JS) and flips to "in" when scrolled into view. Reduced motion: stays final. */
export function useDrawOnView<T extends Element>(enabled: boolean) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current as (T & HTMLElement) | null;
    if (!el || !enabled) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = el.getBoundingClientRect();
    if (r.top < window.innerHeight * 0.92 && r.bottom > 0) {
      el.setAttribute('data-draw', 'pre');
      const id = window.requestAnimationFrame(() => window.requestAnimationFrame(() => el.setAttribute('data-draw', 'in')));
      return () => { window.cancelAnimationFrame(id); el.removeAttribute('data-draw'); };
    }
    el.setAttribute('data-draw', 'pre');
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) { el.setAttribute('data-draw', 'in'); io.disconnect(); }
    }, { threshold: 0.25 });
    io.observe(el);
    return () => { io.disconnect(); el.removeAttribute('data-draw'); };
  }, [enabled]);
  return ref;
}

function Svg({ vb, className, title, draw, slice, children }: { vb: string; className?: string; title?: string; draw?: boolean; slice?: boolean; children: ReactNode }) {
  const ref = useDrawOnView<SVGSVGElement>(Boolean(draw));
  return (
    <svg ref={ref} viewBox={vb} className={`pub-draw ${className ?? ''}`} fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio={slice ? 'xMidYMid slice' : undefined} {...a11y(title)}>
      {title ? <title>{title}</title> : null}
      {children}
    </svg>
  );
}

/** Stumps and bails, front on. */
export function StumpsMark({ className, title, stroke = 'currentColor', accent = 'var(--pub-lime)', draw }: Base) {
  return (
    <Svg vb="0 0 120 160" className={className} title={title} draw={draw}>
      {[30, 60, 90].map((x, i) => <path key={x} className="pub-stroke" data-delay={i} pathLength={1} d={`M${x} 154V22`} stroke={stroke} strokeWidth="5" strokeLinecap="square" />)}
      <path className="pub-stroke" data-delay="1" pathLength={1} d="M24 16h30M66 16h30" stroke={accent} strokeWidth="5" strokeLinecap="square" />
      <path className="pub-fade" d="M6 154h108" stroke={stroke} strokeWidth="2" opacity=".6" />
    </Svg>
  );
}

/** Crease in plan: bowling crease, popping crease, return creases and the stump line. Wide, shallow, for section dividers and hero backgrounds. */
export function Crease({ className, title, stroke = 'currentColor', accent = 'var(--pub-lime)', draw, slice }: Base) {
  return (
    <Svg vb="0 0 600 160" className={className} title={title} draw={draw} slice={slice}>
      <path className="pub-stroke" pathLength={1} d="M0 112H600" stroke={stroke} strokeWidth="2" />
      <path className="pub-stroke" data-delay="1" pathLength={1} d="M0 40H600" stroke={stroke} strokeWidth="2" opacity=".6" />
      <path className="pub-stroke" data-delay="2" pathLength={1} d="M150 4V156M450 4V156" stroke={stroke} strokeWidth="2" opacity=".6" />
      {[290, 300, 310].map((x) => <path key={x} className="pub-fade" d={`M${x} 112V74`} stroke={accent} strokeWidth="4" />)}
    </Svg>
  );
}

/** Top down pitch plan with length bands. `children` render in the same 200x600 space (for trajectories). Bands are generic guides, not measurements. */
export function PitchPlan({ className, title, stroke = 'currentColor', accent = 'var(--pub-lime)', draw, labels = false, children }: Base & { labels?: boolean; children?: ReactNode }) {
  return (
    <Svg vb="0 0 200 600" className={className} title={title} draw={draw}>
      <rect className="pub-stroke" pathLength={1} x="50" y="20" width="100" height="560" stroke={stroke} strokeWidth="2" />
      <path className="pub-stroke" data-delay="1" pathLength={1} d="M30 70H170M30 530H170" stroke={stroke} strokeWidth="2" />
      <path className="pub-stroke" data-delay="1" pathLength={1} d="M50 96H150M50 504H150" stroke={stroke} strokeWidth="1.5" opacity=".7" />
      {[85, 100, 115].map((x) => <circle key={x} className="pub-fade" cx={x} cy="70" r="3" fill={accent} />)}
      {[85, 100, 115].map((x) => <circle key={`b${x}`} className="pub-fade" cx={x} cy="530" r="3" fill={stroke} opacity=".7" />)}
      {[200, 270, 340, 410].map((y) => <path key={y} className="pub-fade" d={`M50 ${y}H150`} stroke={stroke} strokeWidth="1" strokeDasharray="5 6" opacity=".45" />)}
      {labels ? (
        <g className="pub-fade" fill={stroke} fontSize="11" fontFamily="var(--pub-body)" opacity=".8">
          <text x="158" y="232">Short</text><text x="158" y="304">Back of a length</text><text x="158" y="374">Good length</text><text x="158" y="446">Full</text>
        </g>
      ) : null}
      {children}
    </Svg>
  );
}

/** A delivery path in PitchPlan space: release, bounce, and arrival. Pass `d` to draw a different path. Illustrative shape only. */
export function Trajectory({ className, title, stroke = 'var(--pub-lime)', draw, d = 'M92 70C92 190 104 310 112 396C118 450 108 500 98 534', bounce = [112, 396] }: Base & { d?: string; bounce?: [number, number] | null }) {
  const ref = useDrawOnView<SVGGElement>(Boolean(draw));
  return (
    <g ref={ref} className="pub-draw" {...a11y(title)}>
      <path className="pub-stroke" pathLength={1} d={d} stroke={stroke} strokeWidth="3" strokeLinecap="round" />
      {bounce ? <circle className="pub-fade" cx={bounce[0]} cy={bounce[1]} r="6" fill={stroke} /> : null}
    </g>
  );
}

/** Standalone trajectory over its own faint pitch plan, for use as a self-contained figure. */
export function TrajectoryFigure({ className, title, stroke = 'currentColor', accent = 'var(--pub-lime)', draw }: Base) {
  return (
    <PitchPlan className={className} title={title} stroke={stroke} accent={accent} draw={draw}>
      <path className="pub-stroke" data-delay="2" pathLength={1} d="M92 70C92 190 104 310 112 396C118 450 108 500 98 534" stroke={accent} strokeWidth="3" strokeLinecap="round" />
      <circle className="pub-fade" cx="112" cy="396" r="6" fill={accent} />
    </PitchPlan>
  );
}

/** Field in plan with boundary, inner ring, pitch and eight sectors. `children` render in the 400x400 space. */
export function WagonWheel({ className, title, stroke = 'currentColor', accent = 'var(--pub-lime)', draw, children }: Base & { children?: ReactNode }) {
  const lines = Array.from({ length: 8 }, (_, i) => { const t = (i * Math.PI) / 4 + Math.PI / 8; return `M200 200L${(200 + Math.cos(t) * 190).toFixed(1)} ${(200 + Math.sin(t) * 190).toFixed(1)}`; });
  return (
    <Svg vb="0 0 400 400" className={className} title={title} draw={draw}>
      <circle className="pub-stroke" pathLength={1} cx="200" cy="200" r="190" stroke={stroke} strokeWidth="2" />
      <circle className="pub-stroke" data-delay="1" pathLength={1} cx="200" cy="200" r="95" stroke={stroke} strokeWidth="1.5" strokeDasharray="4 6" opacity=".7" />
      {lines.map((d, i) => <path key={i} className="pub-fade" d={d} stroke={stroke} strokeWidth="1" opacity=".4" />)}
      <rect className="pub-fade" x="190" y="165" width="20" height="70" stroke={accent} strokeWidth="2" />
      {children}
    </Svg>
  );
}
