import Link from 'next/link';
import { Band, Wrap, Display, Eyebrow, Lede, Btn, PhotoSlot, Reveal, Crease } from '../..';
import { PILLAR_LINKS } from '@/lib/marketing/routes';
import './system.css';

// Beliefs carried over word for word from the previous About page.
const BELIEFS: Array<[string, string]> = [
  ['Cricket first', 'Before we build anything we ask one thing: does it make playing or running cricket easier? If not, it waits.'],
  ['Small clubs first', 'We build for the club with 40 members and one person running the admin, not for the county academies that already have full-time staff.'],
  ['Listening to clubs', 'We are talking to clubs now, and what they tell us decides what we build next.'],
  ['Actually useful', 'If a feature does not save someone some time, it does not ship.'],
  ['Privacy by default', 'Your club\u2019s data belongs to your club. We do not sell it.'],
  ['Plain pricing', 'Club plans from \u00a329.99 a month, set up with you. Players start on Free (\u00a30).'],
];
const COLOURS: Record<string, string> = { analysis: '#FBBF24', academy: '#2DD4BF', wellness: '#F472B6', community: '#60A5FA' };
const ARROW = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;

export function AboutView() {
  return (
    <>
      <Band tone="carbon" pad="none" className="pg-hero">
        <Crease slice className="pg-hero-art" stroke="rgba(245,244,239,.45)" />
        <Wrap>
          <Eyebrow>About SHIFTUP</Eyebrow>
          <div className="pg-head">
            <Display as="h1" size="l">Made by people who play on Saturdays.</Display>
            <div>
              <Lede>SHIFTUP gives every player four pillars to get better with: Player Analysis, Community, Wellness and Academy. Clubs get a dashboard to look after all four for their players. Scores are earned by taking part.</Lede>
              <div style={{ marginTop: 28 }}><Btn href="/our-story">Read our story</Btn></div>
            </div>
          </div>
        </Wrap>
      </Band>

      <Band tone="ivory">
        <Wrap>
          <div className="pub-grid pub-align-start">
            <div className="pub-span-4">
              <Eyebrow>What we believe</Eyebrow>
              <Display size="h2">Six working rules.</Display>
              <p className="pub-prose" style={{ marginTop: 18 }}>These decide what gets built and what waits.</p>
            </div>
            <div className="pub-span-8 pub-start-5">
              <ul className="pg-ledger">
                {BELIEFS.map(([h, b]) => (<li key={h}><h3>{h}</h3><p>{b}</p></li>))}
              </ul>
            </div>
          </div>
        </Wrap>
      </Band>

      <Band tone="forest">
        <Wrap>
          <div className="pub-grid pub-align-center">
            <div className="pub-span-7"><PhotoSlot id="about-club-saturday" ratio="16/10" shot="A grassroots club on a Saturday" brief="Adult club cricketers at their own ground: a scorebook, tea on a trestle table, players on the boundary rope. Adults only." spec="Landscape, 3600 px wide minimum. Owner-commissioned or licensed; a written release from every identifiable person; no club crests unless the club agrees." /></div>
            <div className="pub-span-4 pub-start-9">
              <Eyebrow>The four pillars</Eyebrow>
              <Display size="h3" style={{ marginBottom: 12 }}>One account, four ways to get better.</Display>
            </div>
          </div>
          <Reveal>
            <ul className="pg-pillar-rows" style={{ marginTop: 'clamp(32px,4vw,56px)' }}>
              {PILLAR_LINKS.map((p) => (
                <li key={p.key}><Link href={p.href} style={{ ['--pc' as string]: COLOURS[p.key] }}><i aria-hidden="true" /><div><b>{p.label}</b><span>{p.note}</span></div>{ARROW}</Link></li>
              ))}
            </ul>
          </Reveal>
          <p className="pub-caption" style={{ marginTop: 32 }}>Photography credits: photographs on this site come from the Pexels free library, by aksinfo7 universe, Imtiaz Ahmed, Manoj Poosam and Riccardo Parretti. The people and places shown are not ShiftUp members or clubs and do not endorse ShiftUp.</p>
        </Wrap>
      </Band>

      <Band tone="lime">
        <Wrap>
          <div className="pg-strip">
            <div>
              <Display size="h2">Want SHIFTUP at your club?</Display>
              <p className="pub-lede" style={{ marginTop: 16 }}>We set clubs up one at a time. Tell us how yours runs today and we will show you how SHIFTUP would fit.</p>
            </div>
            <Btn href="/contact">Talk to us</Btn>
          </div>
        </Wrap>
      </Band>
    </>
  );
}
