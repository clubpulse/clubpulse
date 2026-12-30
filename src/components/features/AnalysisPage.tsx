'use client';
import Link from 'next/link';
import { FeatureShell, type FxMotion } from './FeatureShell';
import { Arrow, Cta, Eyebrow, Roles } from './parts';

const STEPS = [
  { n: '01', t: 'Film', b: 'Prop your phone up side on at the nets and record one session. A clean clip is the whole requirement.', img: '/site/media/how-to-film.png', alt: 'How to film: phone on a tripod, level at chest height, side on, with the whole action in frame', tag: 'Filming guide' },
  { n: '02', t: 'Read', b: 'SHIFTUP maps your action and where the ball went, frame by frame, and can turn the movement into a 3D replay.', img: '/site/media/3d-front-on.jpg', alt: '3D replay of a bowling action inside a cricket ground', tag: '3D replay' },
  { n: '03', t: 'Fix', b: 'Get one priority fix and the drills that go with it. Nothing more.', img: '/site/photos/06.webp', alt: 'Bowler in delivery stride in a floodlit net', tag: 'Priority fix' },
];
const BENEFITS = [
  ['One priority fix', 'No wall of numbers. Just the one thing to change first.'],
  ['Phone only', 'No sensors or special kit. Your phone at the nets is enough.'],
  ['Bowling and batting', 'Read your bowling action or your bat path from the same app.'],
  ['Linked to drills', 'Every fix opens a short Academy plan to work on it.'],
];

const motion: FxMotion = ({ root, gsap, ST, mobile }) => {
  const q = (s: string) => [...root.querySelectorAll<HTMLElement>(s)];
  // Hero: the footage settles into frame, the viewfinder locks on, the broadcast tag slides in.
  gsap.fromTo('.an-bg img', { scale: 1.14 }, { scale: 1, duration: 2.4, ease: 'power3.out' });
  gsap.from('.an-brackets i', { scale: 1.7, opacity: 0, duration: 0.9, stagger: 0.07, delay: 0.7, ease: 'power3.out' });
  gsap.from('.an-lower', { x: 48, opacity: 0, duration: 0.9, delay: 1.1, ease: 'power3.out' });
  if (!mobile) gsap.to('.an-bg img', { yPercent: 7, ease: 'none', scrollTrigger: { trigger: '.an-hero', start: 'top top', end: 'bottom top', scrub: true } });
  // Signature: a sticky stage. Scrolling through the three steps changes the footage and its overlay (guide, scan, fix).
  const layers = q('.an-layer'); const steps = q('.an-flow .an-step');
  let current = 0;
  const show = (i: number) => {
    if (i === current && layers[i]?.dataset.on === '1') return; current = i;
    layers.forEach((l, k) => { l.dataset.on = k === i ? '1' : '0'; });
    steps.forEach((s, k) => { s.dataset.on = k === i ? '1' : '0'; });
    if (i === 0) gsap.fromTo('.an-layer[data-i="0"] .an-tag', { x: -30, opacity: 0 }, { x: 0, opacity: 1, duration: 0.6, ease: 'power3.out' });
    if (i === 1) gsap.fromTo('.an-scan', { left: '0%', opacity: 1 }, { left: '100%', duration: 1.6, ease: 'power1.inOut', onComplete: () => { gsap.set('.an-scan', { opacity: 0 }); } });
    if (i === 2) gsap.fromTo('.an-fix', { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out', delay: 0.15 });
  };
  steps.forEach((el, i) => ST.create({ trigger: el, start: 'top 58%', onEnter: () => show(i), onLeaveBack: () => show(Math.max(0, i - 1)) }));
  // Ball path: the trace is drawn as the section scrolls into view (a labelled static demonstration, not a measurement).
  const path = root.querySelector<SVGPathElement>('.an-trace');
  if (path) gsap.fromTo(path, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: '.an-path', start: 'top 70%', end: 'center 40%', scrub: 0.6 } });
  gsap.from('.an-pt', { scale: 0, transformOrigin: '50% 50%', stagger: 0.25, duration: 0.5, ease: 'back.out(2)', scrollTrigger: { trigger: '.an-path', start: 'top 55%' } });
  gsap.from('.an-row', { opacity: 0, y: 22, duration: 0.8, stagger: 0.12, ease: 'power3.out', scrollTrigger: { trigger: '.an-rows', start: 'top 80%' } });
};

export default function AnalysisPage() {
  return (
    <FeatureShell current="analysis" tone="analysis" motion={motion}>
      <section className="fx-s fx-carbon an-hero" data-hero="">
        <div className="an-bg"><img src="/site/photos/02.webp" alt="Bowler at release in a floodlit net" fetchPriority="high" /></div>
        <div className="an-brackets" aria-hidden="true"><i /><i /><i /><i /></div>
        <div className="an-in">
          <Eyebrow>Analysis</Eyebrow>
          <h1 className="fx-h1" data-a-h="">Understand <span>your technique.</span></h1>
          <p className="fx-lede" style={{ marginTop: 28 }} data-a-p="">Film a net session on your phone. SHIFTUP reads your action and the ball path, then gives you the one thing to change first.</p>
          <div className="an-ctas">
            <Link className="fx-btn" href="/auth/sign-up">Film your first session<Arrow /></Link>
            <a className="fx-link" href="#how">See how it works</a>
          </div>
        </div>
        <div className="an-lower" aria-hidden="true"><b>Analysis</b><span>Bowling · Side on · Illustrative</span></div>
      </section>

      <section id="how" className="fx-s fx-dark" data-in-view="0.5">
        <div style={{ maxWidth: 760, marginBottom: 'clamp(40px,6vw,96px)' }}>
          <Eyebrow>From clip to fix</Eyebrow>
          <h2 className="fx-h2" data-a-h="">One clip. Three steps.</h2>
        </div>
        <div className="an-flow">
          <div className="an-stage" aria-hidden="true">
            {STEPS.map((s, i) => (
              <div key={s.n} className="an-layer" data-i={i} data-on={i === 0 ? '1' : '0'}>
                <img src={s.img} alt="" loading={i === 0 ? 'eager' : 'lazy'} />
                <div className="an-tag"><b>{s.n}</b><span>{s.tag}</span></div>
                {i === 1 && <div className="an-scan" />}
                {i === 2 && <div className="an-fix"><small>PRIORITY FIX</small><p>Keep your front arm high through release.</p></div>}
              </div>
            ))}
            <div className="an-tag" style={{ left: 'auto', right: 0, top: 0, bottom: 'auto' }}><span>Illustrative</span></div>
          </div>
          <div className="an-steps">
            {STEPS.map((s, i) => (
              <article key={s.n} className="an-step" data-on={i === 0 ? '1' : '0'}>
                <figure><img src={s.img} alt={s.alt} loading="lazy" /></figure>
                <span className="n" aria-hidden="true">{s.n}</span>
                <h3 className="fx-h3">{s.t}</h3>
                <p className="fx-body" style={{ marginTop: 12 }}>{s.b}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="fx-s fx-carbon" data-in-view="0.5">
        <div className="an-path">
          <figure>
            <img className="fx-photo" src="/site/photos/18.webp" alt="Batter playing a shot in a floodlit net" loading="lazy" />
            <svg viewBox="0 0 170 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
              <path className="an-trace" pathLength={1} d="M24 22 C 60 18, 98 40, 112 74 S 138 68, 150 58" />
              <g><circle className="an-pt" cx="24" cy="22" r="1.9" /><text x="27" y="19">RELEASE</text></g>
              <g><circle className="an-pt" cx="112" cy="74" r="1.9" /><text x="115" y="80">PITCH</text></g>
            </svg>
            <div className="an-tag"><b>Ball path</b><span>Illustrative layout, not a measurement</span></div>
          </figure>
          <div>
            <Eyebrow>What you see</Eyebrow>
            <h2 className="fx-h2" data-a-h="" style={{ fontSize: 'clamp(34px,4.4vw,72px)' }}>Your action and the ball path.</h2>
            <p className="fx-body" style={{ marginTop: 24 }}>The overlay above shows the layout of the ball path view. Your own results come from your own clip, never from a sample.</p>
          </div>
        </div>
      </section>

      <section className="fx-s fx-dark" data-in-view="0.4">
        <Eyebrow>Why it works</Eyebrow>
        <h2 className="fx-h2" data-a-h="" style={{ marginBottom: 'clamp(32px,5vw,72px)' }}>Clearer data. Faster progress.</h2>
        <div className="an-rows">
          {BENEFITS.map(([t, b], i) => (
            <div className="an-row" key={t}><span className="n">0{i + 1}</span><h3 className="fx-h3">{t}</h3><p className="fx-body">{b}</p></div>
          ))}
        </div>
        <Roles items={[
          ['Players', '/roles/players', 'Film a session and get your one fix before the weekend.'],
          ['Coaches', '/roles/coaches', 'Review shared clips and send one clear cue back.'],
          ['Parents', '/roles/parents', 'Approve uploads and see what your junior is working on.'],
        ]} />
      </section>

      <section className="fx-s fx-carbon" data-in-view="0.5">
        <Cta title="Film your first session." text="One clip, one clear fix, and the drills that go with it. Free to start." />
      </section>
    </FeatureShell>
  );
}
