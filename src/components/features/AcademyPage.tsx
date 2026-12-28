'use client';
import Link from 'next/link';
import { FeatureShell, type FxMotion } from './FeatureShell';
import { Arrow, Cta, Eyebrow, Roles } from './parts';

const MODULES = [
  { k: 'Part one', t: 'Get a plan', b: 'Your fix from Analysis turns into a short plan of two or three drills.', img: '/site/photos/13.webp', alt: 'Bowling arm reaching up at the nets' },
  { k: 'Part two', t: 'Do the drills', b: 'Follow clear demos at nets or at home and tick each one off.', img: '/site/photos/14.webp', alt: 'Cricket ball beside a training cone on the outfield' },
  { k: 'Part three', t: 'Compare', b: 'Film one over again to see if the fix is taking hold.', img: '/site/photos/03.webp', alt: 'Cricket ball beside a row of training cones' },
];
const POINTS = [
  ['Matched to your fix', 'Plans come from your own clip, not a generic list.'],
  ['Minutes, not hours', 'Most drills take five minutes or less.'],
  ['Clear demos', 'Every drill has a short demo to follow.'],
  ['Earn Scores', 'Finishing a plan earns Scores. 500 Scores = £1.'],
];

const motion: FxMotion = ({ root, gsap, mobile }) => {
  // Hero: the photograph is revealed by a wipe, as a lesson card is turned over.
  gsap.fromTo('.ac-hero figure', { clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0%)', duration: 1.5, ease: 'expo.out', delay: 0.2 });
  gsap.fromTo('.ac-hero figure img', { scale: 1.25 }, { scale: 1, duration: 2, ease: 'power3.out', delay: 0.2 });
  // Signature: the plan line fills as you scroll and each part is ticked off when the line reaches it.
  gsap.fromTo('.ac-line .fill', { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.ac-line', start: 'top 62%', end: 'bottom 62%', scrub: true } });
  root.querySelectorAll<HTMLElement>('.ac-mod').forEach((m) => {
    const tick = m.querySelector('.ac-tick path'); const fig = m.querySelector('figure');
    const st = { trigger: m, start: 'top 62%' };
    if (tick) gsap.fromTo(tick, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.6, ease: 'power2.out', scrollTrigger: st });
    if (fig) gsap.fromTo(fig, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: m, start: 'top 70%' } });
  });
  gsap.from('.ac-cols > div', { opacity: 0, y: mobile ? 14 : 28, duration: 0.8, stagger: 0.1, ease: 'power3.out', scrollTrigger: { trigger: '.ac-cols', start: 'top 82%' } });
};

export default function AcademyPage() {
  return (
    <FeatureShell current="academy" tone="academy" motion={motion}>
      <section className="fx-dark ac-hero" data-hero="">
        <div className="ac-copy">
          <Eyebrow>Academy</Eyebrow>
          <h1 className="fx-h1" data-a-h="">Develop your <span>cricket skills.</span></h1>
          <p className="fx-lede" data-a-p="">Short drill plans matched to your fix, so every session at nets has a purpose. Finish plans and earn Scores.</p>
          <div><Link className="fx-btn" href="/auth/sign-up">Start your first plan<Arrow /></Link></div>
        </div>
        <figure><img src="/site/photos/03.webp" alt="Cricket ball beside a row of training cones" fetchPriority="high" /><figcaption>Academy</figcaption></figure>
      </section>

      <section className="fx-s fx-ivory" data-in-view="0.4">
        <div className="ac-plan">
          <div className="sticky">
            <Eyebrow>How a plan works</Eyebrow>
            <h2 className="fx-h2" data-a-h="">Practice with purpose.</h2>
            <p className="fx-body" style={{ marginTop: 24 }}>Three parts, in order. Each one finishes before the next begins.</p>
          </div>
          <div className="ac-line">
            <span className="fill" aria-hidden="true" />
            {MODULES.map((m) => (
              <article className="ac-mod" key={m.t}>
                <span className="ac-tick" aria-hidden="true"><svg viewBox="0 0 24 24"><path pathLength={1} d="M5 12l5 5 9-10" /></svg></span>
                <span className="k">{m.k}</span>
                <h3 className="fx-h3">{m.t}</h3>
                <p className="fx-body" style={{ marginTop: 12 }}>{m.b}</p>
                <figure><img src={m.img} alt={m.alt} loading="lazy" /></figure>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="fx-s fx-dark" data-in-view="0.4">
        <Eyebrow>Short, focused, matched</Eyebrow>
        <h2 className="fx-h2" data-a-h="" style={{ marginBottom: 'clamp(32px,5vw,72px)' }}>Drills, plans and Scores.</h2>
        <div className="ac-cols">
          {POINTS.map(([t, b]) => (<div key={t}><h3 className="fx-h3">{t}</h3><p className="fx-body">{b}</p></div>))}
        </div>
      </section>

      <section className="ac-band">
        <img src="/site/photos/16.webp" alt="Two bats and a cricket ball against the net" loading="lazy" />
        <div className="in" data-in-view="0.5">
          <Eyebrow>Coach AI</Eyebrow>
          <h2 className="fx-h2" data-a-h="" style={{ fontSize: 'clamp(32px,4.4vw,72px)' }}>Ask what to work on.</h2>
          <p className="fx-lede" style={{ marginTop: 16 }}>Ask Coach AI what to work on and it points you to the right plan.</p>
        </div>
      </section>

      <section className="fx-s fx-ivory" data-in-view="0.4">
        <Cta title="Start your first plan." text="A short plan, matched to your own clip. Free to start." />
        <Roles items={[
          ['Players', '/roles/players', 'Work through a plan between net sessions.'],
          ['Coaches', '/roles/coaches', 'Assign short drills to match the cue you sent.'],
          ['Parents', '/roles/parents', 'See the next session and the drills that go with it.'],
        ]} />
      </section>
    </FeatureShell>
  );
}
