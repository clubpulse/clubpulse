// The frame of every Wellness page on the web: a title and the page itself. Section switching lives in the
// shared sub-nav (Overview | Mental Skills | …). V6: Ink page, Lime accents, Cream for the support card.
import Link from 'next/link';
import type { ReactNode } from 'react';
import { SECTIONS, W, type SectionKey } from '@/lib/wellness/v1';
import '@/components/phase07/p7.css';
import '@/components/v8/v8.css';

// V8: carbon surface, square corners, a single pink rule on top (Wellness colour), no inset outline
export const card = { background: '#ffffff', color: '#101211', borderTop: '3px solid #F472B6', borderRadius: 0, padding: 20 } as const;
export const eyebrow = { margin: 0, fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontSize: 14, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#5c6560' } as const;

export function WellnessFrame({ current, children, back }: { current: SectionKey; children: ReactNode; back?: { href: string; label: string } }) {
  const active = SECTIONS.find((s) => s.key === current)!;
  return (
    <div className="wellness-page p7-wellness">
      {back && <Link href={back.href} className="app-arrow-link" style={{ color: '#101211' }}>{back.label}</Link>}
      <p className="v8-eyebrow" data-tone="lime">Wellness</p>
      <h1 className="v8-h1">{active.title}</h1>
      {children}
    </div>
  );
}

/** The cream card. It appears once, on Overview. */
export function SupportCard() {
  const c = W.overview.cream;
  return (
    <aside className="app-card app-cream" style={{ borderRadius: 0, padding: 20, background: '#F5F4EF', color: '#101211', display: 'flex', flexDirection: 'column', gap: 8 }}>
      <span style={{ ...eyebrow, color: '#101211', fontSize: 14 }}>{c.title}</span>
      <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>{c.body}</p>
      <Link href="/wellness/support" style={{ color: '#101211', fontWeight: 700, display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>{c.button}</Link>
    </aside>
  );
}
