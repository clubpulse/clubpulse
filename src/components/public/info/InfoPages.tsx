import Link from 'next/link';
import { Band, Cta, Eyebrow, H1, H2, Header, Lede, TextLink } from '@/components/pillars/primitives';
import { ABOUT, START, STORY } from './copy';

export function AboutPage() {
  return (
    <>
      <section id="top" data-hero="" className="pu-hero" aria-labelledby="about-h1" style={{ background: 'linear-gradient(180deg,#0A1024,#10251E)' }}>
        <div className="pl-wrap pu-hero-solo"><Eyebrow>{ABOUT.hero.eyebrow}</Eyebrow><H1 id="about-h1">{ABOUT.hero.title}</H1><Lede>{ABOUT.hero.lede}</Lede></div>
      </section>
      <Band id="values" surface="ivory" space="lg" label="what-we-believe">
        <Header title={ABOUT.values.title} id="what-we-believe" />
        <ul className="pl-three" data-a-o="">{ABOUT.values.items.map((v) => <li key={v.title} className="pl-card-light"><h3 className="pl-h3">{v.title}</h3><p>{v.text}</p></li>)}</ul>
      </Band>
      <Band id="start" surface="navy" space="lg" label="want-shiftup-at-your-club">
        <div className="pl-cta-block"><H2 id="want-shiftup-at-your-club">{ABOUT.cta.title}</H2><Lede max={52}>{ABOUT.cta.text}</Lede><div className="pl-actions"><Cta href="/contact">{ABOUT.cta.primary}</Cta><TextLink href={ABOUT.cta.secondaryHref}>{ABOUT.cta.secondary}</TextLink></div></div>
      </Band>
    </>
  );
}

export function StoryPage() {
  return (
    <>
      <section id="top" data-hero="" className="pu-hero pu-ivory-hero" aria-labelledby="story-h1">
        <div className="pl-wrap pu-hero-solo"><Eyebrow>{STORY.hero.eyebrow}</Eyebrow><H1 id="story-h1">{STORY.hero.title}</H1><Lede>{STORY.hero.lede}</Lede></div>
      </section>
      <Band id="story" surface="ivory" space="lg" label="the-story">
        <h2 className="pl-sr-only" id="the-story">The story</h2>
        {STORY.blocks.map((b) => (
          <div key={b.title} className="pu-cols" style={{ marginBottom: 48 }} data-a-o="">
            <h3 className="pl-h2" style={{ fontSize: 'clamp(28px,3.6vw,48px)' }}>{b.title}</h3>
            <div className="pu-prose">{b.paras.map((p) => <p key={p}>{p}</p>)}</div>
          </div>
        ))}
        <div className="pu-fact"><h3 className="pl-h4">{STORY.founders.title}</h3><p>{STORY.founders.text}</p></div>
      </Band>
      <Band id="start" surface="navy" space="lg" label="story-cta">
        <div className="pl-cta-block"><H2 id="story-cta">{STORY.cta.title}</H2><Lede max={52}>{STORY.cta.text}</Lede><Cta href="/contact">{STORY.cta.primary}</Cta></div>
      </Band>
    </>
  );
}

export function GetStartedPage() {
  return (
    <>
      <section id="top" data-hero="" className="pu-hero" aria-labelledby="start-h1">
        <div className="pl-wrap pu-hero-solo"><Eyebrow>{START.hero.eyebrow}</Eyebrow><H1 id="start-h1">{START.hero.title}</H1><Lede>{START.hero.lede}</Lede></div>
      </section>
      <Band id="routes" surface="ivory" space="lg" label="routes">
        <h2 className="pl-sr-only" id="routes">Ways to start</h2>
        <ul className="pu-routes" data-a-o="">
          {START.routes.map((r) => (
            <li key={r.title} className="pu-route"><h3>{r.title}</h3><p>{r.text}</p><div className="pl-actions" style={{ marginTop: 8 }}><Cta href={r.href} tone="ink">{r.cta}</Cta><TextLink href={r.more}>Learn more</TextLink></div></li>
          ))}
        </ul>
        <p style={{ marginTop: 28 }}>{START.signIn} <Link className="pl-textlink" href="/auth/sign-in">Sign in</Link></p>
      </Band>
    </>
  );
}
