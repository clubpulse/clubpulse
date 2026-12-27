// The frame of every Wellness page on the web: a title, the six sections as one row of links (a quick switch between
// them) and the page itself. V6: Ink page, Lime for the active section, Cream for the support card.
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Glyph } from '@/components/icons/Glyph';
import { SECTIONS, W, type SectionKey } from '@/lib/wellness/v1';

export const card = { background: '#121A36', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 16, padding: 16 } as const;
export const eyebrow = { margin: 0, fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#C6FF1A' } as const;

export function WellnessFrame({ current, children, back }: { current: SectionKey; children: ReactNode; back?: { href: string; label: string } }) {
  const active = SECTIONS.find((s) => s.key === current)!;
  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 16 }}>
      <nav aria-label="Wellness sections" className="app-hide-in-app" data-wellness-nav style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
        {SECTIONS.map((s) => {
          const on = s.key === current;
          return (
            <Link key={s.key} href={s.href} prefetch={true} aria-current={on ? 'page' : undefined} data-wellness-section={s.key}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap', padding: '8px 12px', borderRadius: 999, fontSize: 14, fontWeight: 600, textDecoration: 'none',
                background: on ? '#C6FF1A' : '#121A36', color: on ? '#0A1024' : '#fff', border: `1px solid ${on ? '#C6FF1A' : 'rgba(255,255,255,0.12)'}` }}>
              <Glyph e={s.icon} size={16} colour={on ? '#0A1024' : undefined} motion={on ? 'none' : undefined} />{s.title}
            </Link>
          );
        })}
      </nav>
      {back && <Link href={back.href} className="app-arrow-link" style={{ color: '#fff' }}>{back.label}</Link>}
      <h1 style={{ margin: 0, fontFamily: 'var(--font-bricolage, inherit)', fontWeight: 800, fontSize: 28 }}>{active.title}</h1>
      {children}
    </div>
  );
}

/** The cream card. It appears once, on Overview. */
export function SupportCard() {
  const c = W.overview.cream;
  return (
    <aside className="app-card app-cream" style={{ borderRadius: 16, padding: 16, background: '#F0E2BE', color: '#0A1024', display: 'flex', flexDirection: 'column', gap: 8 }}>
      <span style={{ ...eyebrow, color: '#0A1024' }}>{c.title}</span>
      <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>{c.body}</p>
      <Link href="/wellness/support" style={{ color: '#0A1024', fontWeight: 700 }}>{c.button}</Link>
    </aside>
  );
}
