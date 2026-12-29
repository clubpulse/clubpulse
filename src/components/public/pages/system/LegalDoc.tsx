import type { ReactNode } from 'react';
import Link from 'next/link';
import { PublicShell, Band, Wrap, Display, Eyebrow } from '../..';
type LegalSection = { heading: string; body: ReactNode };
import './system.css';

const SIBLINGS = [['/privacy', 'Privacy'], ['/terms', 'Terms'], ['/refunds', 'Refunds'], ['/scratch-card-rules', 'Scratch card rules']] as const;
const slug = (i: number) => `s${i + 1}`;

/**
 * Shared layout for the legal pages. The words of every section are passed in by the page and are not edited here:
 * this component only sets the type, the readable measure, the numbered headings and a contents list.
 */
export function LegalDoc({ title, updated, intro, sections, current }: { title: string; updated: string; intro: ReactNode; sections: LegalSection[]; current: string }) {
  return (
    <PublicShell>
      <Band tone="carbon" pad="s">
        <Wrap>
          <Eyebrow>Legal</Eyebrow>
          <Display as="h1" size="l">{title}</Display>
          <p className="pg-updated">Last updated {updated}</p>
          <nav aria-label="Legal pages" style={{ marginTop: 20, display: 'flex', flexWrap: 'wrap', gap: '4px 24px' }}>
            {SIBLINGS.map(([href, label]) => (
              <Link key={href} href={href} aria-current={href === current ? 'page' : undefined} className="pub-link" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, fontWeight: href === current ? 700 : 500 }}>{label}</Link>
            ))}
          </nav>
        </Wrap>
      </Band>
      <Band tone="ivory" pad="m">
        <Wrap>
          <div className="pg-legal">
            <nav aria-label="Contents">
              <ol className="pg-toc">
                {sections.map((s, i) => (<li key={s.heading}><a href={`#${slug(i)}`}>{i + 1}. {s.heading}</a></li>))}
              </ol>
            </nav>
            <article className="pg-doc">
              <div className="pg-intro">{intro}</div>
              {sections.map((s, i) => (
                <section className="pg-sec" id={slug(i)} key={s.heading}>
                  <h2>{i + 1}. {s.heading}</h2>
                  {s.body}
                </section>
              ))}
            </article>
          </div>
        </Wrap>
      </Band>
    </PublicShell>
  );
}
