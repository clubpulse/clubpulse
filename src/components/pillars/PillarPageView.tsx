import { Glyph } from '@/components/icons/Glyph';
import { AppIcon } from '@/components/app/AppIcon';
// One pillar's page: an animated header, every page in the pillar for this person, and what is
// still to come. Shares its look with the role pages.

import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import type { NavLink } from '@/lib/nav/menu';
import { PILLARS, type Pillar } from '@/lib/nav/pillars';
import '@/components/v8/v8.css';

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
    <div style={{ ...colours, display: 'flex', flexDirection: 'column', gap: '28px', fontFamily: "'Inter', sans-serif" }}>
      <header className={`v8-mast${hideHeaderInApp ? ' app-hide-in-app' : ''}`}>
        <div className="v8-mast-copy">
          <h1 className="v8-h1">{pillar.title}</h1>
          <p className="v8-lede">{pillar.tagline}</p>
        </div>
      </header>
      {lead}

      {sections.length === 0 && !lead && (
        <div className="v8-drill">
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
              <summary className="v8-row" style={{ cursor: 'pointer' }}>
                <span aria-hidden className="v8-row-ico"><AppIcon name="arrow" size={20} stroke={1.9} draw={false} /></span><span><strong>More</strong><small>{section.links.length} more tools</small></span>
                <span aria-hidden className="v8-row-go bc-more-chev"><AppIcon name="chevron" size={18} stroke={2.2} draw={false} /></span>
              </summary>
              <div className="v8-list">
                {section.links.map((link) => (
                  <Link key={link.href} href={link.href} className="v8-row">
                    <span aria-hidden className="v8-row-ico" style={{ color: '#94A3B8' }}><Glyph e={link.icon} size={20} colour="#94A3B8" motion="none" /></span>
                    <span><strong>{link.label}</strong>{link.hint && <small>{link.hint}</small>}</span>
                    <span aria-hidden className="v8-row-go"><AppIcon name="chevron" size={18} stroke={2.2} draw={false} /></span>
                  </Link>
                ))}
              </div>
            </details>
          );
        }
        return (
        <section key={section.title ?? 'main'} aria-label={section.title ?? pillar.title}>
          {section.title && (
            <div className="v8-section-head"><h2 className="v8-eyebrow">{section.title}</h2></div>
          )}
          <div className="v8-list">
            {section.links.map((link) => (
              <Link key={link.href} href={link.href} className="v8-row">
                <span className="v8-row-ico" aria-hidden style={{ color: '#94A3B8' }}><Glyph e={link.icon} size={20} colour="#94A3B8" motion="none" /></span>
                <span><strong>{link.label}</strong>{link.hint && <small>{link.hint}</small>}</span>
                <span aria-hidden className="v8-row-go"><AppIcon name="chevron" size={18} stroke={2.2} draw={false} /></span>
              </Link>
            ))}
          </div>
        </section>
        );
      })}

      {!calm && pillar.soon.length > 0 && (
        <section aria-label="On the way" >
          <div className="v8-section-head"><h2 className="v8-eyebrow">On the way</h2></div>
          <ul className="v8-list" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {pillar.soon.map((item) => (
              <li key={item} className="v8-row" style={{ minHeight: 44, color: 'rgba(255,255,255,0.72)', fontSize: 14 }}>{item}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
