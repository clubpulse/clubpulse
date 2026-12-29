import { Band, Wrap, Display, Eyebrow, Lede, Btn, Reveal, PhotoSlot } from '../..';
import './system.css';

// Chapter copy is the existing Our story copy. The scoring fact is corrected to the live rule: 100 Scores = £1 (RC2 decision R2).
const CHAPTERS: Array<[string, string[]]> = [
  ['The problem every club knows', [
    'Availability lives in a spreadsheet, the squad in a WhatsApp thread, the scores in a scorebook and the subs in somebody\u2019s bank account. Keeping all four going falls on one or two people.',
    'We lived this every weekend. The admin was taking the fun out of it.']],
  ['Where SHIFTUP came from', [
    'The match-day admin became its own tool. SHIFTUP is the part for players, and for the clubs that want to look after them.',
    'Coach AI came when we noticed players were already filming their nets sessions, with nobody to say what to fix. Scores came from wanting to reward the people who turn up every week, not only the ones who score runs.']],
  ['From one club to many', [
    'SHIFTUP began as an internal tool for one club. We have started contacting other clubs about setting it up with them. Tea, banter and arguing about the batting order stay with the club.',
    'Every player at the club should have a way to get better, whichever XI they play in.']],
];
const FACTS: Array<[string, string]> = [['Now', 'In development, and starting to contact clubs'], ['4', 'Player pillars: Analysis, Community, Wellness, Academy'], ['100', 'Scores equal \u00a31'], ['From \u00a30', 'Player plans, starting on Free']];

export function OurStoryView() {
  return (
    <>
      <Band tone="navy" pad="none" className="pg-hero">
        <Wrap>
          <Eyebrow>Our story</Eyebrow>
          <div className="pg-head">
            <Display as="h1" size="l">It started with one club&apos;s Saturdays.</Display>
            <Lede>We set out to fix the admin at our own club. Along the way we noticed the players needed something too. That part became SHIFTUP.</Lede>
          </div>
        </Wrap>
      </Band>
      <Band tone="carbon" pad="s">
        <Wrap>
          <PhotoSlot id="our-story-clubhouse" ratio="21/9" shot="The clubhouse after a home fixture" brief="The scorebook, a kettle and a team sheet on a clubhouse table after a home fixture, with the square visible through the window. No people required." spec="Landscape, 4200 px wide minimum. Licensed or commissioned; no club crests or names; no identifiable people unless released." />
        </Wrap>
      </Band>
      <Band tone="ivory">
        <Wrap>
          <div className="pg-chapters">
            {CHAPTERS.map(([h, ps]) => (
              <Reveal key={h}>
                <article className="pg-chapter">
                  <h2>{h}</h2>
                  <div className="pub-prose">{ps.map((p) => <p key={p}>{p}</p>)}</div>
                </article>
              </Reveal>
            ))}
          </div>
        </Wrap>
      </Band>
      <Band tone="forest">
        <Wrap>
          <div className="pub-grid pub-align-start">
            <div className="pub-span-5">
              <Eyebrow>In development</Eyebrow>
              <Display size="h2">Starting to contact clubs</Display>
              <p className="pub-lede" style={{ marginTop: 20 }}>SHIFTUP is in development. We have started contacting clubs, and we set them up one at a time.</p>
            </div>
            <div className="pub-span-7 pub-start-6">
              <dl className="pg-facts">
                {FACTS.map(([v, d]) => (<div key={v}><dt>{v}</dt><dd>{d}</dd></div>))}
              </dl>
            </div>
          </div>
        </Wrap>
      </Band>
      <Band tone="lime">
        <Wrap>
          <div className="pg-strip">
            <div><Display size="h2">Want SHIFTUP at your club?</Display><p className="pub-lede" style={{ marginTop: 16 }}>We set clubs up one at a time. Tell us how yours runs today and we will show you how SHIFTUP would fit.</p></div>
            <Btn href="/contact">Talk to us</Btn>
          </div>
        </Wrap>
      </Band>
    </>
  );
}
