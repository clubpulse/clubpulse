'use client';

import Link from 'next/link';
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from 'react';
import { Band, Btn, Display, Lede, Wrap } from '../../primitives';
import { fitCrop, useStageRatio } from '../../stage';
import './pillars.css';

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/**
 * A captured product screen cropped to the part that matters. `crop` is x, y, w, h as fractions of the source capture.
 * Captures are 1920x1200 (desktop) or 780x1688 (phone). Captioned as example data.
 */
export function Shot({ shot, device = 'desktop', crop, alt, caption, priority, className, style }: {
  shot: string; device?: 'desktop' | 'phone'; crop?: [number, number, number, number]; alt: string; caption?: string; priority?: boolean; className?: string; style?: CSSProperties;
}) {
  const [missing, setMissing] = useState(false);
  const src = `/site/product/${shot}-${device}.webp`;
  const [sw, sh] = device === 'phone' ? [780, 1688] : [1920, 1200];
  const stage = useStageRatio();
  const base: [number, number, number, number] = crop ?? [0, 0, 1, 1];
  // Inside a story every screen is fitted to the shared stage frame, so heights never change between stages.
  const [x, y, w, h] = stage ? fitCrop(base, [sw, sh], stage) : base;
  const ratio = stage ?? (w * sw) / (h * sh);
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
      <figcaption>{caption ? `${caption}. ` : ''}Example data.</figcaption>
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

export type RoleItem = { name: string; text: string; detail: string; benefits: string[]; href: string; cta: string };

/**
 * Role rows as an inline accordion. One row is open at a time; each opens to a short explanation, two or three benefits and an explicit link
 * to the dedicated page. Height and opacity animate for about 300ms (none under reduced motion). The rows are buttons, so Enter and Space work,
 * and the open state is exposed with aria-expanded.
 */
export function RoleRows({ items, label = 'Who it is for' }: { items: RoleItem[]; label?: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const [instant, setInstant] = useState(false);
  const base = useId();
  const key = `su-acc:${label}`;
  // Put the expanded row back after Back or Forward. It is applied before paint with the transition off, so it does not animate open.
  useIsoLayoutEffect(() => {
    try {
      const v = window.sessionStorage.getItem(key);
      const n = v === null ? NaN : Number(v);
      if (Number.isInteger(n) && n >= 0 && n < items.length) {
        setInstant(true);
        setOpen(n);
        window.requestAnimationFrame(() => window.requestAnimationFrame(() => setInstant(false)));
      }
    } catch { /* storage is optional */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const choose = (next: number | null) => {
    setOpen(next);
    try { if (next === null) window.sessionStorage.removeItem(key); else window.sessionStorage.setItem(key, String(next)); } catch { /* storage is optional */ }
  };
  return (
    <div className="pp-acc" role="group" aria-label={label} data-instant={instant || undefined}>
      {items.map((it, i) => {
        const on = open === i;
        const pid = `${base}-p${i}`;
        return (
          <div key={it.name} className="pp-acc-item" data-open={on}>
            <h3 className="pp-acc-h">
              <button type="button" className="pp-acc-btn" aria-expanded={on} aria-controls={pid} onClick={() => choose(on ? null : i)}>
                <span className="pp-role-name">{it.name}</span>
                <span className="pp-role-text">{it.text}</span>
                <span className="pp-acc-icon" aria-hidden="true" />
              </button>
            </h3>
            <div id={pid} role="region" aria-label={it.name} className="pp-acc-panel">
              <div className="pp-acc-clip">
                <div className="pp-acc-body">
                  <p className="pp-acc-detail">{it.detail}</p>
                  <ul className="pp-acc-list">{it.benefits.map((b) => <li key={b}>{b}</li>)}</ul>
                  <Link href={it.href} className="pp-acc-link" tabIndex={on ? 0 : -1}>{it.cta}<span aria-hidden="true"> &rarr;</span></Link>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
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
