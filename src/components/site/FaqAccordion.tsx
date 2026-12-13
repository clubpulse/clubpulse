'use client';

import { useState } from 'react';

const G: [string, [string, string][]][] = [
  ['Getting started and sign-up', [
    ['Is SHIFTUP free to start?', 'Yes. Create a free account on the web or in the app. Upgrade only if and when you want more.'],
    ['Can one account have more than one role?', 'Yes. Choose Player, Coach and Parent in any combination at sign-up, and switch roles in one tap in the app.']]],
  ['Filming and 3D analysis', [
    ['What do I need to film?', 'Just your phone camera. No wearables or sensors. Prop it up side on, level at chest height, with your whole action in frame.'],
    ['What do I get back?', 'A 2D clip with a pose overlay, a 3D replay you can view from any angle, and one priority fix to work on first.'],
    ['Who can see my clips?', 'Your clips are private by default. They are only shared with coaches you choose.']]],
  ['Safeguarding and juniors', [
    ['How are junior accounts protected?', 'Junior accounts need verified parent approval. Parents decide community access, which is off by default, and approve any coach outreach.'],
    ['Can coaches message my child directly?', 'No. There is no direct adult-to-child messaging. Every message to a junior routes through the verified parent or club admin, and every coach is DBS verified.'],
    ['Do parents pay for safety controls?', 'Never. Consent, approvals and Report a Concern are always free.']]],
  ['Pricing, Club 20% and Scores', [
    ['How does billing work?', 'Paid plans are month on month through Square UK. Cancel anytime. Create your free account first, then continue to Square checkout. Your plan unlocks instantly.'],
    ['How does the Club 20% saving work?', 'It is verified at sign-up through your club invite link, club code or club admin approval, and ends if the club plan ends or you leave the club.'],
    ['Can I combine savings?', 'Yes. The verified club saving stacks with promo codes and Scores in this order: base price, minus 20% club, minus promo code, minus Scores. 500 Scores = £1, and the total never goes below £0.']]],
  ['Coaches and small-group sessions', [
    ['How do coaches set prices?', 'Coaches keep two price sheets, one for Analysis reviews and one for 1-to-1 coaching. Every price has a £10 minimum, with a suggested UK guide shown alongside.'],
    ['Who pays the 5% SHIFTUP fee?', 'By default the coach pays it. Coaches can switch any sheet to a 50 / 50 split or to the parent or player paying it.'],
    ['What are small-group sessions?', 'Fixed-price sessions listed by SHIFTUP. Spots are paid upfront and refunded in full if minimum numbers are not met.']]],
];
const ACCENTS = ['#C6FF1A', '#FBBF24', '#2DD4BF', '#F472B6', '#60A5FA'];

export function FaqAccordion() {
  const [open, setOpen] = useState<string | null>('0-0');
  return (
    <div style={{ marginTop: 56, display: 'grid', gap: 40 }}>
      {G.map(([title, qs], gi) => (
        <section key={title}>
          <h2 className="su-keep" style={{ fontSize: 22, color: ACCENTS[gi] }}>{title}</h2>
          <div style={{ marginTop: 14, display: 'grid', gap: 10 }}>
            {qs.map(([q, a], qi) => {
              const k = `${gi}-${qi}`; const on = open === k;
              return (
                <div key={k} className="su-card" style={{ padding: 0 }}>
                  <h3 style={{ margin: 0 }}>
                    <button type="button" aria-expanded={on} aria-controls={`faq-${k}`} onClick={() => setOpen(on ? null : k)}
                      style={{ all: 'unset', boxSizing: 'border-box', display: 'flex', width: '100%', minHeight: 56, alignItems: 'center', justifyContent: 'space-between', gap: 16, padding: '12px 20px', cursor: 'pointer', fontSize: 17, fontWeight: 700, textAlign: 'left' }}>
                      {q}
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={ACCENTS[gi]} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ transition: 'transform .25s', transform: on ? 'rotate(180deg)' : 'none', flex: 'none' }}><path d="M6 9l6 6 6-6" /></svg>
                    </button>
                  </h3>
                  <div id={`faq-${k}`} role="region" hidden={!on} style={{ padding: '0 20px 20px' }}><p style={{ margin: 0, color: 'rgba(255,255,255,.85)', lineHeight: 1.6 }}>{a}</p></div>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
