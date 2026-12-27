// The frame of every Wellness page on the web: a title and the page itself. Section switching lives in the
// shared sub-nav (Overview | Mental Skills | …). V6: Ink page, Lime accents, Cream for the support card.
import Link from 'next/link';
import type { ReactNode } from 'react';
import { SECTIONS, W, type SectionKey } from '@/lib/wellness/v1';

export const card = { background: '#111936', borderLeft: '3px solid #F472B6', borderRadius: 8, padding: 16 } as const;
export const eyebrow = { margin: 0, fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontSize: 22, fontWeight: 800, letterSpacing: '0.01em', textTransform: 'uppercase', color: '#fff' } as const;

export function WellnessFrame({ current, children, back }: { current: SectionKey; children: ReactNode; back?: { href: string; label: string } }) {
  const active = SECTIONS.find((s) => s.key === current)!;
  return (
    <div className="wellness-page">
      {back && <Link href={back.href} className="app-arrow-link" style={{ color: '#fff' }}>{back.label}</Link>}
      <h1 style={{ margin: 0, fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 40, letterSpacing: '-0.01em', lineHeight: 1.05, textTransform: 'uppercase' }}>{active.title}</h1>
      {children}
    </div>
  );
}

/** The cream card. It appears once, on Overview. */
export function SupportCard() {
  const c = W.overview.cream;
  return (
    <aside className="app-card app-cream" style={{ borderRadius: 8, padding: 16, background: '#F0E2BE', color: '#0A1024', display: 'flex', flexDirection: 'column', gap: 8 }}>
      <span style={{ ...eyebrow, color: '#0A1024', fontSize: 20 }}>{c.title}</span>
      <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>{c.body}</p>
      <Link href="/wellness/support" style={{ color: '#0A1024', fontWeight: 700 }}>{c.button}</Link>
    </aside>
  );
}
