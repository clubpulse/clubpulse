'use client';
import Link from 'next/link';
import { FeatureShell, type FxMotion } from './FeatureShell';
import { Arrow, Cta, Eyebrow, Roles } from './parts';

const motion: FxMotion = ({ root, gsap }) => {
  gsap.fromTo('.cm-hero .bg img', { scale: 1.15 }, { scale: 1, duration: 2.6, ease: 'power3.out' });
  gsap.to('.cm-hero .bg img', { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.cm-hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.from('.cm-post', { y: 40, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.cm-feed', start: 'top 72%' } });
  gsap.fromTo('.cm-post .pic img', { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.cm-feed', start: 'top 68%' } });
  // Signature: the age-banded lanes. The U-18 lane starts off; a parent's switch turns it on, and the two lanes stay separate throughout.
  const sw = root.querySelector<HTMLElement>('.cm-switch'); const state = root.querySelector<HTMLElement>('.cm-u18-state'); const glow = '.cm-lane[data-lane="u18"] .glow';
  gsap.from('.cm-lane', { opacity: 0, y: 30, duration: 0.9, stagger: 0.15, ease: 'power3.out', scrollTrigger: { trigger: '.cm-lanes', start: 'top 78%' } });
  gsap.from('.cm-bar', { opacity: 0, duration: 0.8, delay: 0.5, scrollTrigger: { trigger: '.cm-lanes', start: 'top 78%' } });
  if (sw && state) {
    sw.dataset.on = '0'; state.textContent = 'Off by default';
    gsap.timeline({ scrollTrigger: { trigger: '.cm-lanes', start: 'top 55%' }, delay: 0.6 })
      .call(() => { sw.dataset.on = '1'; state.textContent = 'On, switched by a verified parent'; }, [], 1.1)
      .to(glow, { opacity: 1, duration: 0.9, ease: 'power2.out' }, 1.1);
  }
  gsap.from('.cm-people li', { opacity: 0, x: -20, duration: 0.7, stagger: 0.12, ease: 'power3.out', scrollTrigger: { trigger: '.cm-people ul', start: 'top 82%' } });
  gsap.fromTo('.cm-people figure img', { scale: 1.15 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.cm-people', start: 'top bottom', end: 'bottom top', scrub: true } });
};

export default function CommunityPage() {
  return (
    <FeatureShell current="community" tone="community" motion={motion}>
      <section className="fx-s fx-forest cm-hero" data-hero="">
        <div className="bg"><img src="/site/photos/05.webp" alt="Five players walking out at sunset carrying kit bags" fetchPriority="high" /></div>
        <div className="in">
          <Eyebrow>Community</Eyebrow>
          <h1 className="fx-h1" data-a-h="">Connect <span>through cricket.</span></h1>
          <p className="fx-lede" style={{ marginTop: 28 }} data-a-p="">A calm cricket feed for sharing clips and progress. Senior by default, with separate age-banded U-18 spaces that parents control.</p>
          <div style={{ marginTop: 32 }}><Link className="fx-btn" href="/auth/sign-up">Join the conversation<Arrow /></Link></div>
        </div>
      </section>

      <section className="fx-s fx-ivory" data-in-view="0.4">
        <div className="cm-feed">
          <div>
            <Eyebrow>Share progress, not noise</Eyebrow>
            <h2 className="fx-h2" data-a-h="">Back each other.</h2>
            <p className="fx-body" style={{ marginTop: 24 }}>Post a session or a milestone when you want to. Two simple actions, Respect and Reply. No public scores, no pile-ons.</p>
          </div>
          <div className="cm-post" aria-label="Illustrative post">
            <p className="fx-note" style={{ marginBottom: 12 }}>Illustrative post</p>
            <div className="who"><i aria-hidden="true" /> Seam bowler</div>
            <div className="pic"><img src="/site/photos/06.webp" alt="Bowler in delivery stride in a floodlit net" loading="lazy" /></div>
            <p style={{ margin: '0 0 14px' }}>Posted a progress clip</p>
            <div className="acts"><span>Respect</span><span>Reply</span></div>
          </div>
        </div>
      </section>

      <section className="fx-s fx-forest" data-in-view="0.4">
        <Eyebrow>Calm by design, age-banded by default</Eyebrow>
        <h2 className="fx-h2" data-a-h="" style={{ maxWidth: '14ch' }}>Two spaces. Kept apart.</h2>
        <div className="cm-lanes" role="group" aria-label="Senior and U-18 spaces">
          <div className="cm-lane" data-lane="senior">
            <div><span className="state">Senior spaces</span><h3 className="fx-h3" style={{ marginTop: 8 }}>18+</h3></div>
            <p className="fx-body">Adult players share clips and back each other. Adult coaches can take part in the conversation.</p>
          </div>
          <div className="cm-lane" data-lane="u18">
            <span className="glow" aria-hidden="true" />
            <div style={{ position: 'relative' }}><span className="state">U-18 spaces</span><h3 className="fx-h3" style={{ marginTop: 8 }}>Age-banded</h3></div>
            <div style={{ position: 'relative' }}>
              <div className="cm-switch" data-on="0"><span className="trk" aria-hidden="true"><span className="knob" /></span><span className="cm-u18-state">Off by default</span></div>
              <p className="fx-body" style={{ marginTop: 14 }}>Off until a verified parent switches it on. A parent can switch it on or off again at any time.</p>
            </div>
          </div>
          <div className="cm-bar">No direct adult-to-child messaging</div>
        </div>
      </section>

      <section className="fx-s fx-dark" data-in-view="0.4">
        <div className="cm-people">
          <figure><img className="fx-photo" src="/site/photos/12.webp" alt="A coach resting a hand on a player's shoulder beside a kit bag" loading="lazy" /></figure>
          <div>
            <Eyebrow>Cricket people</Eyebrow>
            <h2 className="fx-h2" data-a-h="">Players you train and play with.</h2>
            <ul>
              <li>Share a clip when you want to, or a milestone worth marking.</li>
              <li>Respect and Reply keep the feed supportive.</li>
              <li>Juniors post progress and earn Scores safely.</li>
            </ul>
          </div>
        </div>
        <Roles items={[
          ['Players', '/roles/players', 'Adult players share clips and back each other.'],
          ['Coaches', '/roles/coaches', 'Adult coaches can take part in the conversation.'],
          ['Parents', '/roles/parents', 'Switch U-18 Community on or off anytime. It is off by default.'],
        ]} />
      </section>

      <section className="fx-s fx-forest" data-in-view="0.5">
        <Cta title="Join the conversation." text="Cricket people, starting with the players you train and play with." />
      </section>
    </FeatureShell>
  );
}
