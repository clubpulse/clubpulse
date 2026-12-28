'use client';

import { useMemo, useState } from 'react';
import { Band, Cta, Eyebrow, H1, H2, Lede, TextLink } from '@/components/pillars/primitives';
import { Accordion } from '../Accordion';
import { FAQ_GROUPS, type FaqGroup } from './data';
import { FAQ as C } from './copy';

const norm = (s: string) => s.toLowerCase();

export function FaqPage() {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<string>('all');
  const q = norm(query.trim());
  const visible: FaqGroup[] = useMemo(() => FAQ_GROUPS
    .filter((g) => group === 'all' || g.id === group)
    .map((g) => ({ ...g, items: g.items.filter((i) => !q || norm(`${i.q} ${i.a.join(' ')}`).includes(q)) }))
    .filter((g) => g.items.length > 0), [q, group]);
  const total = visible.reduce((n, g) => n + g.items.length, 0);

  return (
    <>
      <section id="top" data-hero="" className="pu-hero" aria-labelledby="faq-h1">
        <div className="pl-wrap pu-hero-solo">
          <Eyebrow>{C.hero.eyebrow}</Eyebrow>
          <H1 id="faq-h1">{C.hero.title}</H1>
          <Lede>{C.hero.lede}</Lede>
          <form className="pu-search" role="search" onSubmit={(e) => e.preventDefault()} style={{ marginTop: 28 }}>
            <label htmlFor="faq-search">{C.search.label}</label>
            <input id="faq-search" type="search" value={query} placeholder={C.search.placeholder} onChange={(e) => setQuery(e.target.value)} autoComplete="off" />
          </form>
          <ul className="pu-filters" aria-label="Filter by topic">
            <li><button type="button" className="pu-filter" aria-pressed={group === 'all'} onClick={() => setGroup('all')}>All topics</button></li>
            {FAQ_GROUPS.map((g) => <li key={g.id}><button type="button" className="pu-filter" aria-pressed={group === g.id} onClick={() => setGroup(g.id)}>{g.title}</button></li>)}
          </ul>
          <p className="pu-count" role="status" aria-live="polite">{total === 0 ? C.search.none : `${total} ${total === 1 ? 'question' : 'questions'} shown`}</p>
        </div>
      </section>

      <Band id="answers" surface="ivory" space="lg" label="answers">
        <h2 className="pl-sr-only" id="answers">Questions and answers</h2>
        {total === 0 ? (
          <p className="pu-empty">{C.search.empty}</p>
        ) : visible.map((g) => (
          <section key={g.id} id={g.id} className="pu-faq-group" aria-labelledby={`${g.id}-h`}>
            <h3 className="pl-h3" id={`${g.id}-h`} style={{ fontSize: 30 }}>{g.title}</h3>
            <Accordion items={g.items.map((i) => ({ id: `${g.id}-${i.id}`, question: i.q, answer: i.a.map((p) => <p key={p}>{p}</p>) }))} />
          </section>
        ))}
      </Band>

      <Band id="contact" surface="navy" space="md" label="still-have-a-question">
        <div className="pl-cta-block">
          <H2 id="still-have-a-question">{C.contact.title}</H2>
          <Lede max={52}>{C.contact.text}</Lede>
          <div className="pl-actions"><Cta href="/contact">{C.contact.button}</Cta><TextLink href="/safeguarding">{C.contact.safeguarding}</TextLink></div>
        </div>
      </Band>
    </>
  );
}
