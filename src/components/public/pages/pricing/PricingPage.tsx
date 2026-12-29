/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';
// Pricing. New presentation only: the view model (pricingVals), plan slugs, links, the club saving calculator and the club
// enquiry modal (with its captcha and API call) are the existing ones, unchanged.
import { useState } from 'react';
import { pricingVals, scoresVals } from '@/components/v6/pages-logic';
import { EnquiryModal, slugFor } from '@/components/site/PricingView';
import '@/components/site/site.css';
import { Band, Wrap, Grid, Display, Eyebrow, Lede, Btn } from '@/components/public';
import './pricing.css';

const TAGS: Record<string, string> = { FLAGSHIP: 'Top plan', 'ONE FLAT FEE': 'One flat fee' }; // "Recommended" and "Most popular" are not shown: nothing supports them.

export function PricingPage({ initialTop = 'individuals' }: { initialTop?: 'clubs' | 'individuals' }) {
  const [s, setS] = useState<any>({ role: 'players', club: false, ready: true, top: initialTop });
  const [open, setOpen] = useState(false);
  const set = (p: any) => setS((o: any) => ({ ...o, ...p }));
  const v: any = pricingVals(s, set);
  const order: { n: string; t: string }[] = (scoresVals({ role: 'players' }, () => {}) as any).order;
  v.plans = v.plans.map((pl: any) => { const slug = slugFor(s.role, pl); return { ...pl, href: slug ? `/auth/sign-up?plan=${slug}` : '/auth/sign-up' }; });
  const prices = v.plans.map((p: any) => parseFloat(String(p.price).replace('£', '')) || 0);
  const top = Math.max(...prices, 1);
  return (
    <>
      <Band tone="carbon" pad="none" className="pr-hero">
        <Wrap>
          <div className="pr-hero-grid">
            <div>
              <Eyebrow>Pricing</Eyebrow>
              <Display as="h1" size="xl">Start at <em>£0.</em></Display>
              <Lede>Free to start. Paid month on month, cancel anytime. Paid upgrades are taken securely on the web through Square.</Lede>
            </div>
          </div>
          <div className="pr-types" role="tablist" aria-label="Plan type">
            {v.topTabs.map((t: any) => (<button key={t.label} role="tab" aria-selected={t.sel} onClick={t.go}>{t.label}</button>))}
          </div>
        </Wrap>
        <div style={{ height: 'clamp(40px,5vw,72px)' }} />
      </Band>

      {v.isClubs ? (
        <>
          <Band tone="forest">
            <Wrap>
              <Grid align="start">
                <div className="pub-span-6">
                  <Eyebrow>SHIFTUP Club Plans <span className="pr-soon">Coming soon</span></Eyebrow>
                  <p className="pr-from"><small>From</small><b>£29.99</b><small>/mo</small></p>
                  <Lede>For clubs and academies bringing SHIFTUP to every squad.</Lede>
                  <div className="pub-btn-row" style={{ marginTop: 32 }}>
                    <button type="button" className="pub-btn" data-variant="primary" onClick={() => setOpen(true)} style={{ cursor: 'pointer' }}>Register club interest</button>
                  </div>
                </div>
                <div className="pub-span-5 pub-start-8">
                  <h2 className="pub-sr">What clubs get</h2>
                  <ul className="pr-clubfeats">{v.clubFeatures.map((cf: any) => (<li key={cf.t}><h3>{cf.t}</h3><p>{cf.b}</p></li>))}</ul>
                </div>
              </Grid>
            </Wrap>
          </Band>
          <Band tone="ivory" pad="s">
            <Wrap><button type="button" className="pub-textlink" onClick={() => { set({ top: 'individuals' }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} style={{ background: 'none', borderTop: 0, borderLeft: 0, borderRight: 0, cursor: 'pointer', font: 'inherit', fontWeight: 600 }}>See individual plans</button></Wrap>
          </Band>
        </>
      ) : null}

      {v.isIndividuals ? (
        <>
          <Band tone="ivory" id="plans">
            <Wrap>
              <div className="pr-controls">
                <div className="pr-roles" role="tablist" aria-label="Pricing for">
                  {v.roleTabs.map((t: any) => (<button key={t.label} role="tab" aria-selected={t.sel} onClick={t.go}>{t.label}</button>))}
                </div>
                {v.showClub ? (
                  <button role="switch" aria-checked={v.clubStr} onClick={v.toggleClub} className="pr-switch">
                    <span className="trk"><span className="knob" /></span>
                    My club is on a SHIFTUP Club plan
                  </button>
                ) : null}
              </div>
              <p className="pr-note">Preview calculator. The 20% club saving is verified at sign-up through your club invite link, club code or club admin approval, and ends automatically if the club plan ends or you leave the club. It stacks with promo codes and Scores in this order: base price, minus 20% club, minus promo code, minus Scores (100 Scores = £1), never below £0.</p>
              <h2 className="pub-sr">Plans</h2>
              <div className="pr-cols" data-n={v.plans.length}>
                {v.plans.map((pl: any, i: number) => (
                  <article className="pr-col" data-tier={pl.tier} key={pl.name}>
                    <div className="pr-ladder" aria-hidden="true"><i style={{ height: `${Math.max(4, Math.round((prices[i] / top) * 100))}%` }} /></div>
                    {TAGS[pl.chip] ? <span className="pr-tag">{TAGS[pl.chip]}</span> : null}
                    <h3>{pl.name}</h3>
                    <div className="pr-px"><b>{pl.shown}</b><span>{pl.per}</span></div>
                    {s.club && pl.shown !== pl.price ? <span className="pr-was">Was {pl.price} · 20% club member saving</span> : null}
                    <p>{pl.desc}</p>
                    <ul>{pl.features.map((f: string) => (<li key={f}>{f}</li>))}</ul>
                    <Btn href={pl.href} variant={pl.tier === 'free' ? 'secondary' : 'primary'} arrow={false}>{pl.cta}</Btn>
                  </article>
                ))}
              </div>
              <ul className="pr-foot">
                {v.foot.map((f: string) => (<li key={f}>{f}</li>))}
                <li>Earn Scores as you train, coach or support. 100 Scores = £1. <a className="pub-link" href="/scores">How Scores work</a></li>
                <li>Sign up free in the app or on the web. Paid upgrades are taken on the web through Square (UK).</li>
              </ul>
              <p className="pub-caption">Bar height shows each plan&apos;s monthly price relative to the highest in this list.</p>
            </Wrap>
          </Band>
          <Band tone="navy">
            <Wrap>
              <div className="rl-head" style={{ display: 'grid', gap: 20, marginBottom: 40 }}>
                <Eyebrow>At checkout</Eyebrow>
                <Display size="h2">How the total is worked out.</Display>
              </div>
              <ol className="pr-order">{order.map((o) => (<li key={o.n}><b>{o.n}</b><span>{o.t}</span></li>))}</ol>
              <p className="pub-caption">Never below £0. 100 Scores = £1. The club saving is verified at sign-up.</p>
            </Wrap>
          </Band>
        </>
      ) : null}

      {open ? <EnquiryModal onClose={() => setOpen(false)} /> : null}
    </>
  );
}
