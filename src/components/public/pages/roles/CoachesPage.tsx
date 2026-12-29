import { Band, Wrap, Grid, Display, Eyebrow, Lede, Btn, TextLink, PhotoSlot, Reveal } from '@/components/public';
import { Shot } from '../pillars/shared';
import { RolePlans } from './RolePlans';
import './roles.css';

// Coaches. Composition: an operations board. The coaching week laid out as a timetable, then the four coaching tools as a
// register next to the coach view. Copy is the existing Coaches content. Tool descriptions are the existing screen descriptions.

const WEEK = [
  { day: 'Monday', verb: 'Clips arrive', body: 'Players share sessions with you when they choose to.', lane: 'Students' },
  { day: 'Tuesday', verb: 'One cue', body: 'Review a clip and send one clear coaching cue.', lane: 'Reviews' },
  { day: 'Wednesday', verb: 'Assign', body: 'Pick short Academy drills that match the cue.', lane: 'Sessions' },
  { day: 'Friday', verb: 'Readiness', body: 'Check squad workload before selection.', lane: 'Students' },
];
const TOOLS = [
  { t: 'Students', b: 'See who has filmed, who needs a review and who has opted in to readiness.' },
  { t: '3D Reviews', b: 'Open a shared clip in 2D or 3D, check the ball path and send one coaching cue back.' },
  { t: 'Sessions and Pricing', b: 'Run 1-to-1 bookings and SHIFTUP small-group sessions, and set your two price sheets.' },
  { t: 'Messages and Community', b: 'Every junior thread includes the parent. Talk shop with other coaches in Community.' },
];
const LEDGER = [
  ['My Students', 'Form Guide', 'The latest mark and priority fix for every linked player, in one list.'],
  ['AI video', 'Feedback and comparisons', 'AI video feedback tools and side-by-side technique comparisons.'],
  ['Bookings', 'Club session bookings', 'List club coaching sessions and take bookings in one place.'],
  ['Safeguarding', 'Qualifications and DBS gate', 'Log qualifications. A club-verified DBS check is required to work with under-18s.'],
  ['Marketplace', 'Find and offer coaching', 'Spot players and offer coaching: contact the verified parent for U-18 players, or senior players directly. Offer paid 1-to-1 sessions and async clip reviews.'],
  ['Scores', 'Coaches earn too', 'Earn and redeem Scores in separate Scores and Redemptions tabs. 100 Scores = £1.'],
];

export function CoachesPage() {
  return (
    <>
      <Band tone="navy" pad="none" className="rl-hero">
        <Wrap>
          <div className="rl-hero-copy" style={{ paddingBottom: 'clamp(32px,4vw,56px)' }}>
            <Eyebrow>For coaches</Eyebrow>
            <Display as="h1" size="xl">Coach the fix, <em>not the spreadsheet.</em></Display>
            <Grid align="end" style={{ marginTop: 28 }}>
              <div className="pub-span-7"><Lede>Review shared clips fast, send one clear cue, assign short drills and keep squad workloads sensible.</Lede></div>
              <div className="pub-span-5"><div className="pub-btn-row"><Btn href="/auth/sign-up">Start free</Btn><Btn href="#week" variant="secondary" arrow={false}>See the coaching week</Btn></div></div>
            </Grid>
          </div>
          <Shot shot="coach-home-coach" crop={[0, 0, 1, 0.79]} priority caption="Coach home: roster size, sessions this week, clips to review and the next session" alt="Coach home showing the roster size, sessions this week, clips to review and the next session" />
        </Wrap>
      </Band>

      <Band tone="carbon" pad="none">
        <PhotoSlot id="coaches-hero-nets" ratio="21/9" shot="The coach at the net" brief="A club coach at the side of a practice net, watching a batter, with the rest of the squad warming up on the outfield behind. Adult players only, late-afternoon light." spec="Landscape, 3600 px wide minimum, cropped 21:9. Licensed or commissioned; releases for every identifiable adult; no club crests." />
      </Band>

      <Band tone="ivory" id="week">
        <Wrap>
          <div className="rl-head">
            <Eyebrow>A week with SHIFTUP</Eyebrow>
            <Display size="l">Less admin. <em>More coaching.</em></Display>
          </div>
          <Reveal>
            <div className="rl-board" role="list" aria-label="The coaching week">
              {WEEK.map((w) => (
                <article className="rl-col" role="listitem" key={w.day}>
                  <header><span>{w.day}</span></header>
                  <div className="body"><h3>{w.verb}</h3><p>{w.body}</p></div>
                  <footer>In: {w.lane}</footer>
                </article>
              ))}
            </div>
          </Reveal>
        </Wrap>
      </Band>

      <Band tone="carbon">
        <Wrap>
          <Grid align="start">
            <div className="pub-span-5">
              <Eyebrow colour="var(--pub-analysis)">Four screens for the squad</Eyebrow>
              <Display size="h2">The tools you coach with.</Display>
              <ol className="rl-tools" style={{ marginTop: 32 }}>
                {TOOLS.map((t, i) => (<li key={t.t}><span className="n">0{i + 1}</span><div><h3>{t.t}</h3><p>{t.b}</p></div></li>))}
              </ol>
            </div>
            <div className="pub-span-6 pub-start-7">
              <Shot shot="replay-3d-adult-player" crop={[0.245, 0.135, 0.68, 0.8]} alt="Three-dimensional replay of a clip: a batter at the crease with a play control and a scrubber" caption="Replay view, shown from a player account. Coaches open shared clips in the same viewer" />
            </div>
          </Grid>
        </Wrap>
      </Band>

      <Band tone="graphite">
        <Wrap>
          <div className="rl-head"><Eyebrow>What you get</Eyebrow><Display size="h2">Everything on one register.</Display></div>
          <ul className="rl-ledger">
            {LEDGER.map(([k, t, b]) => (<li key={t}><span className="k">{k}</span><h3>{t}</h3><p>{b}</p></li>))}
          </ul>
        </Wrap>
      </Band>

      <Band tone="ivory">
        <Wrap><RolePlans role="coaches" title="Coaches start at £0." /></Wrap>
      </Band>

      <Band tone="lime">
        <Wrap>
          <Grid align="end">
            <div className="pub-span-8"><Display size="l">Bring SHIFTUP to <em>your nets.</em></Display></div>
            <div className="pub-span-4"><div className="pub-btn-row"><Btn href="/auth/sign-up">Start free</Btn><TextLink href="/pricing">See pricing</TextLink></div></div>
          </Grid>
        </Wrap>
      </Band>
    </>
  );
}
