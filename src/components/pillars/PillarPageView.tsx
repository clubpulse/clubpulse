import { Glyph } from '@/components/icons/Glyph';
import { AppIcon } from '@/components/app/AppIcon';
// One pillar's page: an animated header, every page in the pillar for this person, and what is
// still to come. Shares its look with the role pages.

import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import type { NavLink } from '@/lib/nav/menu';
import { PILLARS, type Pillar } from '@/lib/nav/pillars';

const SYNE = "var(--font-syne), 'Barlow Condensed', sans-serif";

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
    <div style={{ ...colours, display: 'flex', flexDirection: 'column', gap: '22px', fontFamily: "'Inter', sans-serif" }}>
      <header className={`bc-head${hideHeaderInApp ? ' app-hide-in-app' : ''}`} style={{ '--bar': pillar.from } as CSSProperties}>
        <h1 style={{ fontFamily: SYNE, fontWeight: 800, fontSize: 'clamp(36px, 6vw, 52px)', lineHeight: 1.05, overflowWrap: 'anywhere', letterSpacing: '-0.01em', margin: 0, textTransform: 'uppercase' }}>{pillar.title}</h1>
        <p style={{ margin: 0, fontSize: '15px', lineHeight: 1.5, color: 'rgba(255,255,255,0.72)', maxWidth: '640px' }}>{pillar.tagline}</p>
      </header>
      {lead}

      {sections.length === 0 && !lead && (
        <div className="bc-note">
          <p style={{ margin: 0, fontSize: '15px', lineHeight: 1.6, color: 'rgba(255,255,255,0.72)' }}>
            There is nothing here for your role yet. What is on the way is listed below.
          </p>
        </div>
      )}

      {sections.map((section, at) => {
        if (section.title === 'More') {
          return (
            <details key="more" className="analysis-more bc-more">
              <style>{`.analysis-more > summary{list-style:none} .analysis-more > summary::-webkit-details-marker{display:none} .analysis-more[open] .bc-more-chev{transform:rotate(180deg)}`}</style>
              <summary className="bc-row" style={{ cursor: 'pointer' }}>
                <span className="bc-row-main"><strong>More</strong><span className="bc-sub">{section.links.length} more tools</span></span>
                <span aria-hidden className="bc-go bc-more-chev"><AppIcon name="chevron" size={18} stroke={2.2} draw={false} /></span>
              </summary>
              <div className="bc-rows">
                {section.links.map((link) => (
                  <Link key={link.href} href={link.href} className="bc-row">
                    <span aria-hidden className="bc-ico" style={{ color: '#94A3B8' }}><Glyph e={link.icon} size={20} colour="#94A3B8" motion="none" /></span>
                    <span className="bc-row-main"><strong>{link.label}</strong>{link.hint && <span className="bc-sub">{link.hint}</span>}</span>
                    <span aria-hidden className="bc-go"><AppIcon name="chevron" size={18} stroke={2.2} draw={false} /></span>
                  </Link>
                ))}
              </div>
            </details>
          );
        }
        return (
        <section key={section.title ?? 'main'} aria-label={section.title ?? pillar.title}>
          {section.title && (
            <h2 className="bc-section-head">{section.title}</h2>
          )}
          <div className="bc-rows">
            {section.links.map((link) => (
              <Link key={link.href} href={link.href} className="bc-row">
                <span className="bc-ico" aria-hidden style={{ color: '#94A3B8' }}><Glyph e={link.icon} size={20} colour="#94A3B8" motion="none" /></span>
                <span className="bc-row-main"><strong>{link.label}</strong>{link.hint && <span className="bc-sub">{link.hint}</span>}</span>
                <span aria-hidden className="bc-go"><AppIcon name="chevron" size={18} stroke={2.2} draw={false} /></span>
              </Link>
            ))}
          </div>
        </section>
        );
      })}

      {!calm && pillar.soon.length > 0 && (
        <section aria-label="On the way" className="bc-section">
          <h2 className="bc-section-head">On the way</h2>
          <ul className="bc-rows" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {pillar.soon.map((item) => (
              <li key={item} className="bc-row" style={{ minHeight: 44, color: 'rgba(255,255,255,0.72)', fontSize: 14 }}>{item}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
