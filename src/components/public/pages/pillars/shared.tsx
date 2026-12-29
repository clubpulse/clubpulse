'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from 'react';
import { Band, Btn, Display, Lede, Wrap } from '../../primitives';
import './pillars.css';

/**
 * A captured product screen cropped to the part that matters. `crop` is x, y, w, h as fractions of the source capture.
 * Captures are 1920x1200 (desktop) or 780x1688 (phone). Always labelled as an illustrative screen with synthetic data.
 */
export function Shot({ shot, device = 'desktop', crop, alt, caption, priority, className, style }: {
  shot: string; device?: 'desktop' | 'phone'; crop?: [number, number, number, number]; alt: string; caption?: string; priority?: boolean; className?: string; style?: CSSProperties;
}) {
  const [missing, setMissing] = useState(false);
  const src = `/site/product/${shot}-${device}.webp`;
  const [sw, sh] = device === 'phone' ? [780, 1688] : [1920, 1200];
  const [x, y, w, h] = crop ?? [0, 0, 1, 1];
  const ratio = (w * sw) / (h * sh);
  return (
    <figure className={`pp-shot ${className ?? ''}`.trim()} data-device={device} style={style}>
      <div className="pp-shot-box" style={{ aspectRatio: String(ratio) }}>
        {missing ? (
          <div className="pp-shot-ph" role="img" aria-label={`${alt} (screen capture to be added)`}>Product capture to be added</div>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src} alt={alt} loading={priority ? 'eager' : 'lazy'} decoding="async" onError={() => setMissing(true)}
            style={{ width: `${100 / w}%`, left: `${(-x / w) * 100}%`, top: `${(-y / h) * 100}%` }}
          />
        )}
      </div>
      <figcaption>{caption ? `${caption}. ` : ''}Illustrative screen with synthetic data.</figcaption>
    </figure>
  );
}

/**
 * Children marked with data-i="n" enter one after another when the group scrolls into view (or at once on load if already visible).
 * Content is visible without JavaScript and under reduced motion. Runs once.
 */
export function Seq({ children, className, as: As = 'div', style, threshold = 0.25, id }: { children: ReactNode; className?: string; as?: ElementType; style?: CSSProperties; threshold?: number; id?: string }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    el.setAttribute('data-seq', 'pre');
    const go = () => el.setAttribute('data-seq', 'in');
    const r = el.getBoundingClientRect();
    if (r.top < window.innerHeight * 0.85 && r.bottom > 0) {
      const t = window.requestAnimationFrame(() => window.requestAnimationFrame(go));
      return () => { window.cancelAnimationFrame(t); el.removeAttribute('data-seq'); };
    }
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { go(); io.disconnect(); } }, { threshold });
    io.observe(el);
    return () => { io.disconnect(); el.removeAttribute('data-seq'); };
  }, [threshold]);
  return <As ref={ref} id={id} className={`pp-seq ${className ?? ''}`.trim()} style={style}>{children}</As>;
}

/** Role destinations as ruled rows: name left, sentence right. */
export function RoleRows({ items, label = 'Who it is for' }: { items: Array<[name: string, href: string, text: string]>; label?: string }) {
  return (
    <nav className="pp-roles" aria-label={label}>
      {items.map(([name, href, text]) => (
        <Link key={name} href={href} className="pp-role">
          <span className="pp-role-name">{name}</span>
          <span className="pp-role-text">{text}</span>
          <span className="pp-role-go" aria-hidden="true">Open</span>
        </Link>
      ))}
    </nav>
  );
}

/** Lime closing band shared by the four pillars. Destination and label stay the existing sign-up action. */
export function PillarClose({ title, text, note }: { title: string; text: string; note?: string }) {
  return (
    <Band tone="lime" pad="l">
      <Wrap>
        <div className="pp-close">
          <Display as="h2" size="l">{title}</Display>
          <div>
            <Lede>{text}</Lede>
            <div className="pub-btn-row" style={{ marginTop: 28 }}>
              <Btn href="/auth/sign-up">Start free</Btn>
              <Btn href="/pricing" variant="secondary" arrow={false}>See plans</Btn>
            </div>
            {note ? <p className="pub-caption">{note}</p> : null}
          </div>
        </div>
      </Wrap>
    </Band>
  );
}
