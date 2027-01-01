'use client';
import Link from 'next/link';
import { FeatureShell, type FxMotion } from './FeatureShell';
import { Arrow, Cta, Eyebrow, Roles } from './parts';

const BARS: Array<[string, string, number]> = [['Sleep', 'Good', 4], ['Soreness', 'Mild', 2], ['Energy', 'Okay', 3]];
// Illustrative week: three check-in days, as the app describes them. The other days are shown empty, not invented.
const WEEK: Array<[string, string | null, number]> = [['Mon', 'Light', 33], ['Tue', null, 0], ['Wed', 'Moderate', 66], ['Thu', null, 0], ['Fri', null, 0], ['Sat', 'High', 100], ['Sun', null, 0]];

const motion: FxMotion = ({ root, gsap }) => {
  gsap.fromTo('.wl-hero figure img', { scale: 1.12 }, { scale: 1, duration: 2.2, ease: 'power3.out' });
  gsap.from('.wl-stats div', { opacity: 0, y: 24, duration: 0.9, stagger: 0.12, ease: 'power3.out', delay: 0.5 });
  // Signature 1: the check-in bars fill one step at a time, as a player would tap them.
  const tl = gsap.timeline({ scrollTrigger: { trigger: '.wl-panel', start: 'top 72%' } });
  root.querySelectorAll<HTMLElement>('.wl-bar').forEach((bar, bi) => {
    tl.from(bar.querySelectorAll('.wl-segs i s'), { scaleX: 0, duration: 0.35, stagger: 0.16, ease: 'power2.out' }, bi * 0.5);
    tl.from(bar.querySelector('.top em'), { opacity: 0, duration: 0.4 }, bi * 0.5 + 0.5);
  });
  // Signature 2: the weekly load chart rises bar by bar.
  gsap.from('.wl-col .bar', { scaleY: 0, duration: 1.1, stagger: 0.12, ease: 'power3.out', scrollTrigger: { trigger: '.wl-plot', start: 'top 75%' } });
  gsap.from('.wl-col span', { opacity: 0, duration: 0.6, stagger: 0.08, scrollTrigger: { trigger: '.wl-plot', start: 'top 70%' } });
  gsap.from('.wl-two > div', { opacity: 0, y: 24, duration: 0.8, stagger: 0.14, ease: 'power3.out', scrollTrigger: { trigger: '.wl-two', start: 'top 85%' } });
};

export default function WellnessPage() {
  return (
    <FeatureShell current="wellness" tone="wellness" motion={motion}>
      <section className="fx-s fx-ivory" data-hero="">
        <div className="wl-hero">
          <div>
            <Eyebrow>Wellness</Eyebrow>
            <h1 className="fx-h1" data-a-h="">Prepare <em>to perform.</em></h1>
            <p className="fx-lede" style={{ marginTop: 28 }} data-a-p="">A short daily check-in on sleep, mood, soreness and stress helps you train smart and keep workloads sensible. Private by default. For a junior, a verified parent or guardian can download a summary.</p>
            <div style={{ marginTop: 32 }}><Link className="fx-btn" href="/auth/sign-up">Check in before you train<Arrow /></Link></div>
          </div>
          <figure><img src="/site/photos/04.webp" alt="Player taping a bat handle beside a water bottle" fetchPriority="high" /></figure>
        </div>
        <div className="wl-stats">
          <div><b>10</b><span>Seconds to check in</span></div>
          <div><b>4</b><span>Ratings: sleep, mood, soreness, stress</span></div>
          <div><b>5</b><span>Steps on each bar</span></div>
        </div>
      </section>

      <section className="fx-s fx-dark" data-in-view="0.4">
        <div className="wl-check">
          <div>
            <Eyebrow>A calm check-in</Eyebrow>
            <h2 className="fx-h2" data-a-h="">A short check-in before you train.</h2>
            <p className="fx-body" style={{ marginTop: 24 }}>Three quick five-step bars. Check in, see your load, and train smart: gentle prompts when a lighter session makes sense.</p>
          </div>
          <div className="wl-panel">
            <p className="fx-note">Illustrative check-in</p>
            <h3 className="fx-h3" style={{ marginTop: 8 }}>How are you feeling before training?</h3>
            {BARS.map(([l, v, n]) => (
              <div className="wl-bar" key={l}>
                <div className="top"><span>{l}</span><em>{v}</em></div>
                <div className="wl-segs" role="img" aria-label={`${l}: ${v}, ${n} of 5`}>
                  {[1, 2, 3, 4, 5].map((i) => <i key={i}>{i <= n && <s />}</i>)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="fx-s fx-ivory" data-in-view="0.4">
        <div className="wl-chart">
          <div>
            <Eyebrow>See your load</Eyebrow>
            <h2 className="fx-h2" data-a-h="">A calm weekly view.</h2>
            <p className="fx-body" style={{ marginTop: 24 }}>Heavy weeks are easy to spot before they turn into sore ones. Days without a check-in stay empty.</p>
            <p className="fx-note" style={{ marginTop: 20 }}>Illustrative week</p>
          </div>
          <div className="wl-plot" role="img" aria-label="Illustrative week: Monday light, Wednesday moderate, Saturday high. Other days have no check-in.">
            <span className="y" style={{ top: 0 }}>High</span><span className="y" style={{ top: '33%' }}>Moderate</span><span className="y" style={{ top: '66%' }}>Light</span>
            {WEEK.map(([d, label, h]) => (
              <div className="wl-col" key={d}>
                <div className={`bar${label ? '' : ' empty'}`} style={{ height: label ? `${h}%` : '6%' }} />
                <span>{d}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="fx-s fx-carbon" data-in-view="0.4">
        <Eyebrow>Simple and private</Eyebrow>
        <h2 className="fx-h2" data-a-h="" style={{ marginBottom: 'clamp(32px,5vw,64px)' }}>Your check-in stays yours.</h2>
        <div className="wl-two">
          <div><h3 className="fx-h3" style={{ color: 'var(--acc)' }}>Private by default</h3><p className="fx-body" style={{ marginTop: 12 }}>An adult&rsquo;s check-in is only for them. Coaches only see weekly averages if the adult chooses to share. Notes are never printed.</p></div>
          <div><h3 className="fx-h3" style={{ color: 'var(--acc)' }}>Junior accounts</h3><p className="fx-body" style={{ marginTop: 12 }}>A verified parent or guardian can download a summary of a junior&rsquo;s sleep, mood, soreness, stress and recovery. Notes are never printed.</p></div>
        </div>
        <p className="fx-body" style={{ marginTop: 40 }}>Wellness is not medical advice. If something persists, speak to your coach or a medical professional.</p>
      </section>

      <section className="fx-s fx-ivory" data-in-view="0.4">
        <Cta title="Check in before you train." text="Four quick ratings, and you are done." />
        <Roles items={[
          ['Players', '/roles/players', 'Check in before nets and train to how you feel.'],
          ['Coaches', '/roles/coaches', 'Support your players with simple, safe guidance.'],
          ['Parents', '/roles/parents', 'Keep an eye on your junior\u2019s workload.'],
        ]} />
      </section>
    </FeatureShell>
  );
}
