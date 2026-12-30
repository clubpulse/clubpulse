'use client';
import { useState } from 'react';
import { Band, Wrap, Display, Eyebrow, Lede, Btn, Reveal } from '../..';
import { faqVals } from '@/components/v6/pages-logic';
import './system.css';

type Group = { title: string; qs: Array<{ q: string; a: string }> };
const ACCENTS = ['#101211', '#B7791F', '#0F766E', '#BE185D', '#1D4ED8'];

// Questions and answers are the existing content (pages-logic.faqVals), unchanged. One answer is open at a time; the first starts open.
export function FaqView() {
  const [open, setOpen] = useState<string | null>('0-0');
  const groups = (faqVals({ open: null }, () => {}) as { groups: Group[] }).groups;
  return (
    <>
      <Band tone="carbon" pad="s" className="pg-hero">
        <Wrap>
          <Eyebrow>FAQ</Eyebrow>
          <div className="pg-head">
            <Display as="h1" size="l">Good questions.</Display>
            <Lede>Sign-up, filming, safeguarding, pricing and coaching. Short answers, in plain English.</Lede>
          </div>
        </Wrap>
      </Band>
      <Band tone="ivory" pad="m">
        <Wrap>
          <div className="pg-faq">
            <nav aria-label="Categories">
              <ul className="pg-faq-index">
                {groups.map((g, i) => (<li key={g.title}><a href={`#faq-${i}`}>{g.title}</a></li>))}
              </ul>
            </nav>
            <div>
              {groups.map((g, gi) => (
                <section className="pg-faq-group" id={`faq-${gi}`} key={g.title} style={{ ['--gc' as string]: ACCENTS[gi % ACCENTS.length] }}>
                  <h2>{g.title}</h2>
                  {g.qs.map((q, qi) => {
                    const k = `${gi}-${qi}`; const on = open === k;
                    return (
                      <div className="pg-q" key={q.q}>
                        <h3>
                          <button type="button" aria-expanded={on} aria-controls={`faq-a-${k}`} id={`faq-q-${k}`} onClick={() => setOpen(on ? null : k)}>
                            <span>{q.q}</span>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
                          </button>
                        </h3>
                        <div className="pg-q-body" data-open={on} id={`faq-a-${k}`}>
                          <div><p>{q.a}</p></div>
                        </div>
                      </div>
                    );
                  })}
                </section>
              ))}
            </div>
          </div>
        </Wrap>
      </Band>
      <Band tone="forest" pad="m">
        <Wrap>
          <Reveal>
            <div className="pg-strip">
              <div>
                <Display size="h2">Still not sure?</Display>
                <p className="pub-lede" style={{ marginTop: 16 }}>Tell us how your club runs today and we will answer directly. We reply within 2 working days.</p>
              </div>
              <div className="pub-btn-row"><Btn href="/contact">Talk to us</Btn><Btn href="/auth/sign-up" variant="secondary" arrow={false}>Start free</Btn></div>
            </div>
          </Reveal>
        </Wrap>
      </Band>
    </>
  );
}
