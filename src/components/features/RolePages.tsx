'use client';
// Players, Coaches and Parents. Copy is read from the existing site content so statements stay identical to the current product pages.
import Link from 'next/link';
import { SUSite } from '@/components/v6/site-content';
import { FeatureShell, type FxMotion } from './FeatureShell';
import { Arrow, Eyebrow } from './parts';
import { RoleDemo } from './RoleDemo';

type Step = { n: string; t: string; b: string };
type Benefit = { tag: string; t: string; b: string };
type Screen = { label: string; desc: string };
type Page = { h1a: string; h1b: string; lede: string; steps: Step[]; benefits: Benefit[]; screens: Screen[]; ctaTitle: string; priceTitle: string; bandTitle: string; appTitle: string; benefitsTitle: string; safetyTitle?: string; safetyBody?: string; photoAlt: string };
const P = (k: string) => (SUSite.pages as unknown as Record<string, Page>)[k];

function Close({ title, price }: { title: string; price: string }) {
  return (
    <div className="fx-cta" data-a-o="">
      <div><p className="fx-note" style={{ marginBottom: 16 }}>{price}</p><h2 className="fx-h2" data-a-h="">{title}</h2></div>
      <div><Link className="fx-btn" href="/auth/sign-up">Start free<Arrow /></Link><p style={{ marginTop: 20 }}><Link className="fx-link" href="/pricing">See pricing</Link></p></div>
    </div>
  );
}

/* ---------------- Players ---------------- */
const playersMotion: FxMotion = ({ root, gsap, ST, mobile }) => {
  gsap.fromTo('.pl-hero img', { scale: 1.12 }, { scale: 1, duration: 2.4, ease: 'power3.out' });
  if (!mobile) gsap.to('.pl-hero img', { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.pl-hero', start: 'top top', end: 'bottom top', scrub: true } });
  // Signature: the week. A marker runs along the rail and each day lights as it is reached.
  const days = [...root.querySelectorAll<HTMLElement>('.pl-day')];
  gsap.fromTo('.pl-rail i', { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.pl-week', start: 'top 70%', end: 'bottom 70%', scrub: true } });
  days.forEach((d) => ST.create({ trigger: d, start: 'top 72%', onEnter: () => d.setAttribute('data-on', '1'), onLeaveBack: () => d.setAttribute('data-on', '0') }));
  gsap.from('.pl-ben', { opacity: 0, y: 24, duration: 0.8, stagger: 0.1, ease: 'power3.out', scrollTrigger: { trigger: '.pl-bens', start: 'top 80%' } });
};

export function PlayersPage() {
  const p = P('players');
  return (
    <FeatureShell current="players" tone="players" motion={playersMotion}>
      <section className="fx-s fx-dark pl-hero" data-hero="">
        <img src="/site/photos/01.webp" alt={p.photoAlt} fetchPriority="high" />
        <div className="in">
          <Eyebrow>For players</Eyebrow>
          <h1 className="fx-h1" data-a-h="">{p.h1a} <span>{p.h1b}</span></h1>
          <p className="fx-lede" style={{ marginTop: 28 }} data-a-p="">{p.lede}</p>
          <div className="an-ctas"><Link className="fx-btn" href="/auth/sign-up">Start free<Arrow /></Link><a className="fx-link" href="#week">See a typical week</a></div>
        </div>
      </section>
      <section id="week" className="fx-s fx-carbon pl-week" data-in-view="0.4">
        <Eyebrow>A week with SHIFTUP</Eyebrow>
        <h2 className="fx-h2" data-a-h="">{p.bandTitle}</h2>
        <div className="pl-rail" aria-hidden="true"><i /></div>
        <ol className="pl-days">
          {p.steps.map((s, i) => (
            <li key={s.n} className="pl-day" data-on={i === 0 ? '1' : '0'}>
              <span className="n">{s.n}</span><h3 className="fx-h3">{s.t}</h3><p className="fx-body">{s.b}</p>
            </li>
          ))}
        </ol>
      </section>
      <div className="fx-dark fx-demo" id="app"><RoleDemo page="players" part="showcase" /></div>
      <section className="fx-s fx-ivory" data-in-view="0.4">
        <Eyebrow>What you get</Eyebrow>
        <h2 className="fx-h2" data-a-h="">{p.benefitsTitle}</h2>
        <div className="pl-bens">
          {p.benefits.map((b) => (<article className="pl-ben" key={b.t}><span className="fx-note">{b.tag}</span><h3 className="fx-h3">{b.t}</h3><p className="fx-body">{b.b}</p></article>))}
        </div>
      </section>
      <div className="fx-dark fx-demo" id="plans"><RoleDemo page="players" part="plans" /></div>
      <section className="fx-s fx-dark" data-in-view="0.5"><Close title={p.ctaTitle} price={p.priceTitle} /></section>
    </FeatureShell>
  );
}

/* ---------------- Coaches ---------------- */
const coachesMotion: FxMotion = ({ root, gsap, ST }) => {
  gsap.from('.co-hero .in > *', { y: 36, opacity: 0, duration: 1, stagger: 0.12, ease: 'power3.out', delay: 0.2 });
  gsap.fromTo('.co-hero figure img', { scale: 1.1 }, { scale: 1, duration: 2.2, ease: 'power3.out' });
  // Signature: a review console. Each coaching tool is listed; the active one is marked as the page scrolls.
  const rows = [...root.querySelectorAll<HTMLElement>('.co-tool')];
  rows.forEach((r) => ST.create({ trigger: r, start: 'top 60%', end: 'bottom 60%', onToggle: (s: { isActive: boolean }) => r.setAttribute('data-on', s.isActive ? '1' : '0') }));
  gsap.from('.co-week li', { opacity: 0, x: -24, duration: 0.7, stagger: 0.12, ease: 'power3.out', scrollTrigger: { trigger: '.co-week', start: 'top 80%' } });
  gsap.from('.co-ben', { opacity: 0, y: 20, duration: 0.7, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: '.co-bens', start: 'top 82%' } });
};

export function CoachesPage() {
  const p = P('coaches');
  return (
    <FeatureShell current="coaches" tone="coaches" motion={coachesMotion}>
      <section className="fx-s fx-carbon co-hero" data-hero="">
        <div className="in">
          <Eyebrow>For coaches</Eyebrow>
          <h1 className="fx-h1" data-a-h="">{p.h1a} <span>{p.h1b}</span></h1>
          <p className="fx-lede" style={{ marginTop: 28 }}>{p.lede}</p>
          <div className="an-ctas"><Link className="fx-btn" href="/auth/sign-up">Start free<Arrow /></Link></div>
        </div>
        <figure><img src="/site/media/coaches-hero.jpg" alt={p.photoAlt} fetchPriority="high" /></figure>
      </section>
      <section className="fx-s fx-dark" data-in-view="0.4">
        <Eyebrow>{p.appTitle}</Eyebrow>
        <h2 className="fx-h2" data-a-h="">The tools you coach with.</h2>
        <div className="co-tools">
          {p.screens.map((s, i) => (
            <div className="co-tool" key={s.label} data-on={i === 0 ? '1' : '0'}>
              <span className="n">0{i + 1}</span><h3 className="fx-h3">{s.label}</h3><p className="fx-body">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>
      <div className="fx-dark fx-demo" id="app"><RoleDemo page="coaches" part="showcase" /></div>
      <section className="fx-s fx-ivory" data-in-view="0.4">
        <div className="co-split">
          <div><Eyebrow>A week with SHIFTUP</Eyebrow><h2 className="fx-h2" data-a-h="">{p.bandTitle}</h2></div>
          <ol className="co-week">
            {p.steps.map((s) => (<li key={s.n}><span className="fx-note">{s.n}</span><h3 className="fx-h3">{s.t}</h3><p className="fx-body">{s.b}</p></li>))}
          </ol>
        </div>
      </section>
      <section className="fx-s fx-carbon" data-in-view="0.4">
        <Eyebrow>What you get</Eyebrow>
        <h2 className="fx-h2" data-a-h="" style={{ marginBottom: 'clamp(32px,5vw,64px)' }}>{p.benefitsTitle}</h2>
        <div className="co-bens">
          {p.benefits.map((b) => (<article className="co-ben" key={b.t}><span className="fx-note">{b.tag}</span><h3 className="fx-h3">{b.t}</h3><p className="fx-body">{b.b}</p></article>))}
        </div>
      </section>
      <div className="fx-dark fx-demo" id="plans"><RoleDemo page="coaches" part="plans" /></div>
      <section className="fx-s fx-dark" data-in-view="0.5"><Close title={p.ctaTitle} price={p.priceTitle} /></section>
    </FeatureShell>
  );
}

/* ---------------- Parents ---------------- */
const parentsMotion: FxMotion = ({ root, gsap }) => {
  gsap.from('.pa-hero .fx-h1, .pa-hero .fx-lede', { y: 30, opacity: 0, duration: 1.1, stagger: 0.15, ease: 'power3.out', delay: 0.2 });
  // Signature: the three controls settle into place. Parent approval and Private profile are on; U-18 Community stays off.
  gsap.from('.pa-ctl', { opacity: 0, y: 22, duration: 0.8, stagger: 0.14, ease: 'power3.out', scrollTrigger: { trigger: '.pa-ctls', start: 'top 78%' } });
  gsap.from('.pa-ctl[data-on="1"] .knob', { x: -18, duration: 0.7, stagger: 0.2, ease: 'power3.out', delay: 0.5, scrollTrigger: { trigger: '.pa-ctls', start: 'top 78%' } });
  gsap.from('.pa-step', { opacity: 0, y: 24, duration: 0.8, stagger: 0.12, ease: 'power3.out', scrollTrigger: { trigger: '.pa-steps', start: 'top 80%' } });
  gsap.from('.pa-ben', { opacity: 0, y: 20, duration: 0.7, stagger: 0.1, ease: 'power3.out', scrollTrigger: { trigger: '.pa-bens', start: 'top 82%' } });
  void root;
};

export function ParentsPage() {
  const p = P('parents');
  return (
    <FeatureShell current="parents" tone="parents" motion={parentsMotion}>
      <section className="fx-s fx-ivory pa-hero" data-hero="">
        <Eyebrow>For parents</Eyebrow>
        <h1 className="fx-h1" data-a-h="">{p.h1a} <span>{p.h1b}</span></h1>
        <p className="fx-lede" style={{ marginTop: 28 }}>{p.lede}</p>
        <div className="an-ctas"><Link className="fx-btn" href="/auth/sign-up">Start free<Arrow /></Link></div>
      </section>
      <section className="fx-s fx-dark" data-in-view="0.4">
        <div className="pa-safe">
          <div><Eyebrow>Safeguarding</Eyebrow><h2 className="fx-h2" data-a-h="">{p.safetyTitle}</h2><p className="fx-body" style={{ marginTop: 24 }}>{p.safetyBody}</p></div>
          <div className="pa-ctls" role="group" aria-label="Parent controls, illustrative">
            <p className="fx-note">Parent controls</p>
            {[['Parent approval', 'Required before first upload', '1'], ['U-18 Community', 'Off by default. Switch anytime.', '0'], ['Private profile', 'On by default', '1']].map(([t, s, on]) => (
              <div className="pa-ctl" key={t} data-on={on}>
                <div><b>{t}</b><span>{s}</span></div>
                <span className="trk" aria-hidden="true"><span className="knob" /></span>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="fx-s fx-ivory" data-in-view="0.4">
        <Eyebrow>A week with SHIFTUP</Eyebrow>
        <h2 className="fx-h2" data-a-h="">{p.bandTitle}</h2>
        <ol className="pa-steps">
          {p.steps.map((s, i) => (<li className="pa-step" key={s.n}><span className="num" aria-hidden="true">{i + 1}</span><div><span className="fx-note">{s.n}</span><h3 className="fx-h3">{s.t}</h3><p className="fx-body">{s.b}</p></div></li>))}
        </ol>
      </section>
      <div className="fx-forest fx-demo" id="app"><RoleDemo page="parents" part="showcase" /></div>
      <div className="fx-dark fx-demo" id="plans"><RoleDemo page="parents" part="plans" /></div>
      <section className="fx-s fx-ivory" data-in-view="0.5"><Close title={p.ctaTitle} price={p.priceTitle} /></section>
    </FeatureShell>
  );
}
