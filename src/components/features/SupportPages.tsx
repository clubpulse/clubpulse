/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';
// Pricing, Scores, Safeguarding and FAQ. New presentation only: the view-model functions (pages-logic.ts), state handlers,
// plan links and the club enquiry modal are the existing ones, unchanged.
import { useState } from 'react';
import Link from 'next/link';
import { faqVals, safeVals, scoresVals, pricingVals } from '@/components/v6/pages-logic';
import { EnquiryModal, slugFor } from '@/components/site/PricingView';
import { FeatureShell, type FxMotion } from './FeatureShell';
import { Arrow, Eyebrow } from './parts';

const Tick = ({ c = 'currentColor' }: { c?: string }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>
);

/* ================= Pricing ================= */
const pricingMotion: FxMotion = ({ gsap }) => {
  gsap.from('.pr-hero .fx-h1, .pr-hero .fx-lede, .pr-seg', { y: 28, opacity: 0, duration: 1, stagger: 0.12, ease: 'power3.out', delay: 0.15 });
  gsap.from('.pr-plan', { y: 40, opacity: 0, duration: 0.9, stagger: 0.1, ease: 'power3.out', scrollTrigger: { trigger: '.pr-plans', start: 'top 85%' } });
};

export function PricingPage({ initialTop = 'individuals' }: { initialTop?: 'clubs' | 'individuals' }) {
  const [s, setS] = useState<any>({ role: 'players', club: false, ready: true, top: initialTop });
  const [open, setOpen] = useState(false);
  const set = (p: any) => setS((o: any) => ({ ...o, ...p }));
  const v: any = pricingVals(s, set);
  v.plans = v.plans.map((pl: any) => { const slug = slugFor(s.role, pl); return { ...pl, href: slug ? `/auth/sign-up?plan=${slug}` : '/auth/sign-up' }; });
  v.openClub = () => setOpen(true);
  return (
    <FeatureShell current="pricing" tone="pricing" motion={pricingMotion}>
      <section className="fx-s fx-dark pr-hero" data-hero="">
        <Eyebrow>Pricing</Eyebrow>
        <h1 className="fx-h1" data-a-h="">Start at £0.</h1>
        <p className="fx-lede" style={{ marginTop: 24 }}>Free to start. Paid month on month, cancel anytime. Paid upgrades are taken securely on the web through Square.</p>
        <div className="pr-seg" role="tablist" aria-label="Plan type">
          {v.topTabs.map((t: any) => (<button key={t.label} role="tab" aria-selected={t.sel} onClick={t.go} style={{ color: t.fg, borderBottomColor: t.line }}>{t.label}</button>))}
        </div>
      </section>
      {v.isClubs ? (
        <section className="fx-s fx-forest" data-in-view="0.4">
          <div className="pr-club">
            <div>
              <p className="fx-note">SHIFTUP Club Plans <b className="pr-soon">Coming soon</b></p>
              <p className="pr-from"><span>From</span> £29.99 <span>/mo</span></p>
              <p className="fx-lede">For clubs and academies bringing SHIFTUP to every squad.</p>
              <button type="button" className="fx-btn" onClick={v.openClub} style={{ border: 0, cursor: 'pointer', marginTop: 28 }}>Register club interest<Arrow /></button>
            </div>
            <ul className="pr-clubfeats">
              {v.clubFeatures.map((cf: any) => (<li key={cf.t}><Tick c="#C6FF1A" /><span><b>{cf.t}</b><span>{cf.b}</span></span></li>))}
            </ul>
          </div>
        </section>
      ) : null}
      {v.isIndividuals ? (
        <section className="fx-s fx-carbon" data-in-view="0.3">
          <div className="pr-controls">
            <div className="pr-roles" role="tablist" aria-label="Pricing for">
              {v.roleTabs.map((t: any) => (<button key={t.label} role="tab" aria-selected={t.sel} onClick={t.go} style={{ background: t.bg, color: t.fg }}>{t.label}</button>))}
            </div>
            {v.showClub ? (
              <button role="switch" aria-checked={v.clubStr} onClick={v.toggleClub} className="pr-switch">
                <span className="trk" style={{ background: v.trackBg }}><span className="knob" style={{ left: v.knobX, background: v.knobBg }} /></span>
                My club is on a SHIFTUP Club plan
              </button>
            ) : null}
          </div>
          <p className="fx-body pr-note">Preview calculator. The 20% club saving is verified at sign-up through your club invite link, club code or club admin approval, and ends automatically if the club plan ends or you leave the club. It stacks with promo codes and Scores in this order: base price, minus 20% club, minus promo code, minus Scores (500 Scores = £1), never below £0.</p>
          <div className="pr-plans" style={{ gridTemplateColumns: `repeat(${Math.min(v.plans.length, 4)},minmax(0,1fr))` }}>
            {v.plans.map((pl: any) => (
              <div className="pr-plan" key={pl.name} style={{ background: pl.bg, color: pl.fg, border: pl.border, boxShadow: pl.shadow }}>
                <span className="bar" style={{ background: pl.bar }} />
                <div className="hd"><span>{pl.name}</span>{pl.hasChip ? <em style={{ background: pl.chipBg, color: pl.chipFg }}>{pl.chip}</em> : null}</div>
                <div className="px"><b>{pl.shown}</b><span>{pl.per}</span></div>
                {s.club && pl.shown !== pl.price ? <span className="was">Was {pl.price} · 20% club member saving</span> : null}
                <p>{pl.desc}</p>
                <ul>{pl.features.map((f: string) => (<li key={f}><Tick c={pl.check} />{f}</li>))}</ul>
                <Link className="cta" href={pl.href}>{pl.cta}</Link>
              </div>
            ))}
          </div>
          <ul className="pr-foot">
            {v.foot.map((f: string) => (<li key={f}>{f}</li>))}
            <li>Earn Scores as you train, coach or support. 500 Scores = £1. <Link className="fx-link" href="/scores">How Scores work</Link></li>
            <li>Sign up free in the app or on the web. Paid upgrades are taken on the web through Square (UK).</li>
          </ul>
        </section>
      ) : null}
      {open ? <EnquiryModal onClose={() => setOpen(false)} /> : null}
    </FeatureShell>
  );
}

/* ================= Scores ================= */
const scoresMotion: FxMotion = ({ gsap, ST }) => {
  gsap.from('.sc-hero .fx-h1, .sc-hero .fx-lede', { y: 30, opacity: 0, duration: 1.1, stagger: 0.14, ease: 'power3.out', delay: 0.15 });
  // Statistical transition: plan multiplier bars grow to their relative length (1x to 4x) when the section is reached.
  gsap.from('.sc-bar i', { scaleX: 0, transformOrigin: 'left', duration: 1.2, stagger: 0.14, ease: 'power3.out', scrollTrigger: { trigger: '.sc-tiers', start: 'top 78%' } });
  gsap.from('.sc-tier .fig', { opacity: 0, y: 14, duration: 0.8, stagger: 0.14, scrollTrigger: { trigger: '.sc-tiers', start: 'top 78%' } });
  gsap.from('.sc-order li', { opacity: 0, x: -18, duration: 0.6, stagger: 0.12, ease: 'power3.out', scrollTrigger: { trigger: '.sc-order', start: 'top 85%' } });
  ST.refresh();
};

export function ScoresPage() {
  const [s, setS] = useState<any>({ role: 'players' });
  const v: any = scoresVals(s, (p: any) => setS((o: any) => ({ ...o, ...p })));
  return (
    <FeatureShell current="scores" tone="scores" motion={scoresMotion}>
      <section className="fx-s fx-dark sc-hero" data-hero="">
        <Eyebrow>SHIFTUP Scores</Eyebrow>
        <h1 className="fx-h1" data-a-h="">Turn every session into real savings.</h1>
        <p className="fx-lede" style={{ marginTop: 28 }}>Players, Coaches and Parents earn Scores through everyday cricket activity. 500 Scores = £1, and you can stack them with verified 20% Club savings and promo codes at Square UK checkout.</p>
      </section>
      <section className="fx-s fx-ivory" data-in-view="0.4">
        <div className="sc-earnhead">
          <h2 className="fx-h2" data-a-h="">How you earn.</h2>
          <div className="pr-roles light" role="tablist" aria-label="Earn as">
            {v.roleTabs.map((t: any) => (<button key={t.label} role="tab" aria-selected={t.sel} onClick={t.go} style={t.sel === 'true' ? { background: '#0A1024', color: '#fff' } : undefined}>{t.label}</button>))}
          </div>
        </div>
        <div className="sc-earn">
          {v.earn.map((e: any) => (
            <div className="sc-row" key={e.t}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0A1024" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={e.d} /></svg>
              <span className="t">{e.t}</span><span className="p">{e.pts}</span>
            </div>
          ))}
        </div>
        <p className="fx-note" style={{ marginTop: 20 }}>Illustrative base values. Exact points are set in the app.</p>
      </section>
      <section className="fx-s fx-carbon" data-in-view="0.4">
        <Eyebrow>Plan multipliers</Eyebrow>
        <h2 className="fx-h2" data-a-h="">What an active month earns.</h2>
        <p className="fx-lede" style={{ marginTop: 20 }}>{v.monthNote}</p>
        <div className="sc-tiers">
          {v.tiers.map((t: any) => (
            <div className="sc-tier" key={t.name}>
              <div className="top"><b>{t.name}</b><span>{t.mult}</span></div>
              <div className="sc-bar" aria-hidden="true"><i style={{ width: `${(parseInt(t.mult, 10) / 4) * 100}%` }} /></div>
              <div className="fig"><strong>{t.scores}</strong><span>Scores a month</span><span>{t.gbp} in savings</span></div>
            </div>
          ))}
        </div>
        <p className="fx-note" style={{ marginTop: 20 }}>Illustrative. Multipliers apply to Player plans.</p>
      </section>
      <section className="fx-s fx-forest" data-in-view="0.4">
        <h2 className="fx-h2" data-a-h="" style={{ marginBottom: 'clamp(32px,5vw,64px)' }}>How redemption works.</h2>
        <div className="sc-redeem">
          <div><p className="fx-note">In the app</p><h3 className="fx-h3">Two clear views.</h3><p className="fx-body" style={{ marginTop: 12 }}>Scores shows what you have earned and how. Redemptions shows what you can spend them on. One shared wallet across every role on your account.</p></div>
          <div><p className="fx-note">At Square UK checkout</p><h3 className="fx-h3">Applied instantly.</h3><p className="fx-body" style={{ marginTop: 12 }}>Use Scores on subscriptions, clip reviews or coaching sessions. They apply after the 20% Club saving and any promo code, and the total never goes below £0.</p>
            <ol className="sc-order">{v.order.map((o: any) => (<li key={o.n}><span>{o.n}</span>{o.t}</li>))}</ol>
          </div>
        </div>
      </section>
      <section className="fx-s fx-dark" data-in-view="0.5">
        <div className="fx-cta"><h2 className="fx-h2" data-a-h="">Every session counts.</h2><div><Link className="fx-btn" href="/auth/sign-up">Start earning free<Arrow /></Link></div></div>
      </section>
    </FeatureShell>
  );
}

/* ================= Safeguarding ================= */
const safeMotion: FxMotion = ({ gsap }) => {
  gsap.fromTo('.sg-hero figure', { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 1.4, ease: 'expo.out', delay: 0.2 });
  gsap.from('.sg-item', { opacity: 0, y: 28, duration: 0.8, stagger: 0.1, ease: 'power3.out', scrollTrigger: { trigger: '.sg-list', start: 'top 82%' } });
  gsap.fromTo('.sg-item .ico', { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.6, stagger: 0.1, ease: 'back.out(1.6)', scrollTrigger: { trigger: '.sg-list', start: 'top 82%' } });
};

export function SafeguardingPage() {
  const v: any = safeVals({}, () => {});
  return (
    <FeatureShell current="safeguarding" tone="safeguarding" motion={safeMotion}>
      <section className="fx-s fx-forest sg-hero" data-hero="">
        <div>
          <Eyebrow>Safeguarding</Eyebrow>
          <h1 className="fx-h1" data-a-h="">Built for juniors first.</h1>
          <p className="fx-lede" style={{ marginTop: 28 }}>Safeguarding is on by default from day one. It is always free for parents and clubs.</p>
        </div>
        <figure><img src="/site/photos/12.webp" alt="Parent and junior cricketer at the club nets in daylight" fetchPriority="high" /></figure>
      </section>
      <section className="fx-s fx-ivory" data-in-view="0.3">
        <Eyebrow>Core protections</Eyebrow>
        <h2 className="fx-h2" data-a-h="">Six protections. All on by default.</h2>
        <div className="sg-list">
          {v.items.map((it: any, i: number) => (
            <article className="sg-item" key={it.t}>
              <span className="num">0{i + 1}</span>
              <svg className="ico" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#D0112B" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={it.d} /></svg>
              <h3 className="fx-h3">{it.t}</h3><p className="fx-body">{it.b}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="fx-s fx-forest" data-in-view="0.5">
        <div className="fx-cta"><h2 className="fx-h2" data-a-h="">Safe from the first session.</h2><div><Link className="fx-btn" href="/auth/sign-up">Start free<Arrow /></Link></div></div>
      </section>
    </FeatureShell>
  );
}

/* ================= FAQ ================= */
const faqMotion: FxMotion = ({ gsap }) => {
  gsap.from('.fq-hero .fx-h1, .fq-hero .fx-lede', { y: 28, opacity: 0, duration: 1, stagger: 0.12, ease: 'power3.out', delay: 0.15 });
  gsap.from('.fq-group', { opacity: 0, y: 30, duration: 0.8, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: '.fq-groups', start: 'top 85%' } });
};

export function FaqPage() {
  const [s, setS] = useState<any>({ open: '0-0' });
  const v: any = faqVals(s, (p: any) => setS((o: any) => ({ ...o, ...p })));
  return (
    <FeatureShell current="faq" tone="faq" motion={faqMotion}>
      <section className="fx-s fx-dark fq-hero" data-hero="">
        <Eyebrow>FAQ</Eyebrow>
        <h1 className="fx-h1" data-a-h="">Good questions.</h1>
        <nav className="fq-index" aria-label="Categories">
          {v.groups.map((g: any, i: number) => (<a key={g.title} href={`#faq-${i}`}>{g.title}</a>))}
        </nav>
      </section>
      <section className="fx-s fx-ivory fq-groups">
        {v.groups.map((g: any, gi: number) => (
          <div className="fq-group" id={`faq-${gi}`} key={g.title}>
            <h2 className="fx-h3" style={{ borderTop: `3px solid ${g.qs[0]?.c}` }}>{g.title}</h2>
            <div className="fq-qs">
              {g.qs.map((q: any) => (
                <div className="fq-q" key={q.q}>
                  <button aria-expanded={q.openStr} onClick={q.go}>
                    <span>{q.q}</span>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0A1024" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ transform: `rotate(${q.rot})`, transition: 'transform .4s cubic-bezier(.16,1,.3,1)' }}><path d="M6 9l6 6 6-6" /></svg>
                  </button>
                  <div style={{ display: 'grid', gridTemplateRows: q.rows, transition: 'grid-template-rows .45s cubic-bezier(.16,1,.3,1)' }}><div style={{ overflow: 'hidden' }}><p>{q.a}</p></div></div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </section>
      <section className="fx-s fx-dark" data-in-view="0.5">
        <div className="fx-cta"><h2 className="fx-h2" data-a-h="">Ready when you are.</h2><div><Link className="fx-btn" href="/auth/sign-up">Start free<Arrow /></Link></div></div>
      </section>
    </FeatureShell>
  );
}
