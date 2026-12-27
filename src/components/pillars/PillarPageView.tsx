import { Glyph } from '@/components/icons/Glyph';
// One pillar's page: an animated header, every page in the pillar for this person, and what is
// still to come. Shares its look with the role pages.

import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import type { NavLink } from '@/lib/nav/menu';
import { PILLARS, type Pillar } from '@/lib/nav/pillars';

const SYNE = "'Bricolage Grotesque', sans-serif";

type Props = { pillar: Pillar; sections: Array<{ title: string | null; links: NavLink[] }>; /** Shown straight after the header, before the page links */ lead?: ReactNode;
  /** Calm layout: the lead is the page; every other page link sits in one closed "More" list, and "On the way" is hidden */ calm?: boolean;
  /** Inside the phone app the tab already names the page, so its own title block is left out */ hideHeaderInApp?: boolean };

export function PillarPageView({ pillar, sections: given, lead, calm = false, hideHeaderInApp = false }: Props) {
  const all = given.flatMap((sec) => sec.links);
  const sections = calm && lead && all.length > 0 ? [{ title: 'More', links: all }] : given;
  const colours = { '--mg-from': pillar.from, '--mg-to': pillar.to } as CSSProperties;
  // Where each section's cards start in the order they appear, so they fade in one after another
  const starts = sections.map((_, i) => sections.slice(0, i).reduce((n, sec) => n + sec.links.length, 0));
  const total = sections.reduce((n, sec) => n + sec.links.length, 0);

  return (
    <div style={{ ...colours, display: 'flex', flexDirection: 'column', gap: '18px', fontFamily: "'Inter', sans-serif" }}>
      <header className={`app-card${hideHeaderInApp ? ' app-hide-in-app' : ''}`} style={{ background: 'transparent', padding: 0, gap: '6px' }}>
        <h1 style={{ fontFamily: SYNE, fontWeight: 800, fontSize: 'clamp(28px, 5vw, 40px)', lineHeight: 1.05, overflowWrap: 'anywhere', letterSpacing: '-0.02em', margin: 0 }}>{pillar.title}</h1>
        <p style={{ margin: 0, fontSize: '15px', lineHeight: 1.5, color: 'rgba(255,255,255,0.72)', maxWidth: '640px' }}>{pillar.tagline}</p>
      </header>
      {lead}

      {sections.length === 0 && !lead && (
        <div className="app-card">
          <p style={{ margin: 0, fontSize: '15px', lineHeight: 1.6, color: 'rgba(255,255,255,0.72)' }}>
            There is nothing here for your role yet. What is on the way is listed below.
          </p>
        </div>
      )}

      {sections.map((section, at) => {
        if (section.title === 'More') {
          return (
            <details key="more" className="analysis-more mg-in" style={{ '--mg-i': starts[at] + 1, borderRadius: '16px', border: '1px solid rgba(255,255,255,0.12)', background: '#121A36' } as CSSProperties}>
              <style>{`.analysis-more > summary{list-style:none} .analysis-more > summary::-webkit-details-marker{display:none}`}</style>
              <summary style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', minHeight: '56px', padding: '14px 18px', fontWeight: 700, color: '#fff' }}>
                <span>More <span style={{ fontWeight: 500, color: 'rgba(255,255,255,0.72)' }}>{section.links.length} more tools</span></span>
                <span aria-hidden style={{ color: 'rgba(255,255,255,0.72)' }}>▾</span>
              </summary>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', padding: '0 8px 10px' }}>
                {section.links.map((link) => (
                  <Link key={link.href} href={link.href} style={{ display: 'flex', alignItems: 'center', gap: '12px', minHeight: '52px', padding: '8px 10px', borderRadius: '12px', textDecoration: 'none', color: '#fff' }}>
                    <span aria-hidden style={{ display: 'inline-grid', placeItems: 'center', width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(255,255,255,0.08)', color: '#94A3B8' }}><Glyph e={link.icon} size={18} colour="#94A3B8" motion="none" /></span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: 'block', fontSize: '14px', fontWeight: 700 }}>{link.label}</span>
                      {link.hint && <span style={{ display: 'block', fontSize: '13px', color: 'rgba(255,255,255,0.72)' }}>{link.hint}</span>}
                    </span>
                  </Link>
                ))}
              </div>
            </details>
          );
        }
        return (
        <section key={section.title ?? 'main'} aria-label={section.title ?? pillar.title}>
          {section.title && (
            <h2 className="app-section" style={{ margin: '6px 0 12px' }}>{section.title}</h2>
          )}
          <div className="app-tiles" style={{ '--tile': '#94A3B8', '--tile-border': 'rgba(255,255,255,0.12)' } as CSSProperties}>
            {section.links.map((link) => (
              <Link key={link.href} href={link.href} className="app-tile">
                <span className="app-tile-label" style={{ textTransform: 'uppercase', color: '#94A3B8' }}>
                  <span className="app-ico" aria-hidden style={{ display: 'inline-flex' }}><Glyph e={link.icon} size={18} colour="#94A3B8" motion="none" /></span>
                </span>
                <span className="app-tile-title">{link.label}</span>
                {link.hint && <span className="app-tile-sub">{link.hint}</span>}
              </Link>
            ))}
          </div>
        </section>
        );
      })}

      {!calm && pillar.soon.length > 0 && (
        <section aria-label="On the way" className="mg-in" style={{ '--mg-i': total + 1, padding: '18px', borderRadius: '16px', border: '1px dashed rgba(255,255,255,0.2)' } as CSSProperties}>
          <h2 style={{ margin: '0 0 12px', fontSize: '13px', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.72)' }}>On the way</h2>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {pillar.soon.map((item) => (
              <li key={item} style={{ fontSize: '13px', color: 'rgba(255,255,255,0.7)', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '999px', padding: '7px 13px' }}>{item}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
