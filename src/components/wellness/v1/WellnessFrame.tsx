// The frame of every Wellness page on the web: a title and the page itself. Section switching lives in the
// shared sub-nav (Overview | Mental Skills | …). V6: Ink page, Lime accents, Cream for the support card.
import Link from 'next/link';
import type { ReactNode } from 'react';
import { SECTIONS, W, type SectionKey } from '@/lib/wellness/v1';
import '@/components/phase07/p7.css';

export const card = { background: '#111936', borderLeft: '3px solid #F472B6', borderRadius: 10, padding: 16, boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.08)' } as const;
export const eyebrow = { margin: 0, fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontSize: 20, fontWeight: 800, letterSpacing: '0.02em', textTransform: 'uppercase', color: '#fff' } as const;

export function WellnessFrame({ current, children, back }: { current: SectionKey; children: ReactNode; back?: { href: string; label: string } }) {
  const active = SECTIONS.find((s) => s.key === current)!;
  return (
    <div className="wellness-page p7-wellness">
      {back && <Link href={back.href} className="app-arrow-link" style={{ color: '#fff' }}>{back.label}</Link>}
      <h1 className="p7-title">{active.title}</h1>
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
      <Link href="/wellness/support" style={{ color: '#0A1024', fontWeight: 700, display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>{c.button}</Link>
    </aside>
  );
}
