import { Band, Wrap, Grid, Display, Eyebrow, Lede, Btn, TextLink, ProductFrame, PhotoSlot, ScrollStory, Reveal } from '@/components/public';
import { Shot } from '../pillars/shared';
import { scoresVals } from '@/components/v6/pages-logic';
import { RolePlans } from './RolePlans';
import './roles.css';

/* eslint-disable @typescript-eslint/no-explicit-any */
// Players. Composition: a journey spine. The week on the left, the matching product screen held on the right.
// Every statement is the existing Players copy (site-content.ts) or a description of the capture shown beside it.

/** A phone capture cropped to the part that matters (x, y, w, h as fractions of the 780 x 1688 capture), so no screen shows a cut-off row. */
const phone = (name: string, crop: [number, number, number, number], alt: string, accent: string, tab: string) => (
  <div className="rl-phone" style={{ ['--rl-accent' as string]: accent }}>
    <p className="rl-tab">{tab}</p>
    <Shot shot={name} device="phone" crop={crop} alt={alt} />
  </div>
);

const STEPS = [
  { label: 'Film', title: 'Film one session.', day: 'Monday', body: 'Record one net session and get your priority fix.', aside: ['Analysis', 'Phone clip analysis with one priority fix, and a 3D replay of the action. Coach AI on hand, with Net Lab early access.'], v: phone('replay-3d-adult-player', [0.0, 0.1, 1, 0.52], '3D replay of a clip: a batter at the crease with a play control and a scrubber', '#FBBF24', 'Analysis') },
  { label: 'Drill', title: 'Work the plan.', day: 'Wednesday', body: 'Work through a short plan matched to the fix.', aside: ['Academy', 'Lessons, pathways, daily games and practice plans matched to your fix.'], v: phone('academy-home-adult-player', [0.03, 0.3, 0.94, 0.53], 'Academy home: a daily cricket question about the match situation, with Foundation and Club levels and lessons passed', '#2DD4BF', 'Academy') },
  { label: 'Check in', title: 'Check in before you train.', day: 'Friday', body: 'Four ratings on sleep, mood, soreness and stress.', aside: ['Wellness', 'A private daily check-in. Opt in to share weekly averages with senior club coaches. Notes are never shared.'], v: phone('wellness-overview-adult-player', [0.06, 0.1, 0.9, 0.61], 'Wellness check-in: four ratings out of five for sleep, mood, soreness and stress', '#F472B6', 'Wellness') },
  { label: 'Play', title: 'Walk out with a plan.', day: 'Saturday', body: 'Walk out with a plan and earn Scores along the way.', aside: ['Community and Scores', 'Community Feed, Net Challenges and your Player Card. Earn and redeem Scores in separate Scores and Redemptions tabs. 100 Scores = £1.'], v: phone('player-schedule-adult-player', [0.04, 0.08, 0.92, 0.5], 'Club nets and fixtures: two upcoming fixtures with availability, and a link to book a coaching session', '#60A5FA', 'Fixtures') },
  { label: 'Coaching', title: 'Book a coach when you want one.', day: 'Any day', body: 'Browse DBS-verified coaches and request 1-to-1 sessions or paid clip reviews.', aside: ['Find a coach', 'Parents approve and pay for U-18 bookings.'], v: (
    <div className="rl-phone" style={{ ['--rl-accent' as string]: '#FBBF24' }}>
      <p className="rl-tab">Coaching</p>
      <PhotoSlot id="players-coaching-nets" ratio="4/5" shot="A club coach and an adult batter at the nets" brief="A club coach and an adult batter in conversation beside a net, bat in hand, kit bags on the grass. Adults only." spec="Portrait, 2400 px tall minimum. Licensed or commissioned; model releases for both people; no club crests." />
    </div>
  ) },
];

export function PlayersPage() {
  const earn: { t: string; pts: string }[] = (scoresVals({ role: 'players' }, () => {}) as any).earn;
  const story = STEPS.map((s) => ({
    label: s.label, title: s.title,
    body: (<><p><span className="rl-day">{s.day}</span></p><p>{s.body}</p><div className="rl-aside"><b>{s.aside[0]}</b>{s.aside[1]}</div></>),
    visual: s.v,
  }));
  return (
    <>
      <Band tone="carbon" pad="none" className="rl-hero">
        <Wrap>
          <div className="rl-hero-grid">
            <div className="rl-hero-copy">
              <Eyebrow>For players</Eyebrow>
              <Display as="h1" size="xl">Your daily <em>training</em> companion.</Display>
              <Lede>One clip becomes one clear fix and a short drill plan. Check in, train and earn Scores. Free to start.</Lede>
              <div className="pub-btn-row"><Btn href="/auth/sign-up">Start free</Btn><Btn href="#week" variant="secondary" arrow={false}>See a typical week</Btn></div>
              <p className="rl-fine">Free to start. Paid plans are month on month, cancel anytime.</p>
            </div>
            <div className="rl-pl-art">
              <PhotoSlot id="players-hero-nets" ratio="4/5" shot="Club net session, evening" brief="An adult club player batting in a practice net in evening light, shot from behind the bowler's arm. Grassroots ground, no crests." spec="Portrait, 2400 px tall minimum. Licensed or commissioned; model release for the player; no club logos." />
              <ProductFrame shot="replay-3d" device="phone" priority alt="3D replay of an analysed clip on a phone" caption="3D replay on a phone" />
            </div>
          </div>
        </Wrap>
      </Band>

      <Band tone="ivory" id="week" pad="l">
        <Wrap>
          <div className="rl-head">
            <Eyebrow>A week with SHIFTUP</Eyebrow>
            <Display size="l">One clip. <em>One plan.</em></Display>
            <Lede>Five days in the life of a player who trains between matches, with the screen you would be using beside each one.</Lede>
          </div>
          <ScrollStory steps={story} indexLabel="Stage" />
        </Wrap>
      </Band>

      <Band tone="forest">
        <Wrap>
          <Grid align="end">
            <div className="pub-span-6">
              <Eyebrow>SHIFTUP Scores</Eyebrow>
              <p className="rl-big">100 Scores<br />= £1</p>
              <p className="pub-caption">Standard conversion rate. Exact points are set in the app and the plan multipliers are on the <a className="pub-link" href="/scores">Scores page</a>.</p>
            </div>
            <div className="pub-span-6 pub-start-7">
              <Reveal>
                <ul className="rl-earn">
                  {earn.map((e) => (<li key={e.t}><span>{e.t}</span><b>{e.pts}</b></li>))}
                </ul>
                <p className="pub-caption">Illustrative base values.</p>
              </Reveal>
            </div>
          </Grid>
        </Wrap>
      </Band>

      <Band tone="navy">
        <Wrap><RolePlans role="players" title="Start at £0." /></Wrap>
      </Band>

      <Band tone="lime">
        <Wrap>
          <Grid align="end">
            <div className="pub-span-8"><Display size="l">Start training with a <em>plan.</em></Display></div>
            <div className="pub-span-4"><div className="pub-btn-row"><Btn href="/auth/sign-up">Start free</Btn><TextLink href="/pricing">See pricing</TextLink></div></div>
          </Grid>
        </Wrap>
      </Band>
    </>
  );
}
