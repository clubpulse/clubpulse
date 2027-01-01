import { Band, Wrap, Grid, Display, Eyebrow, Lede, Btn, TextLink, ProductFrame, ScrollStory, Reveal } from '@/components/public';
import { Shot } from '../pillars/shared';
import { scoresVals } from '@/components/v6/pages-logic';
import { RolePlans } from './RolePlans';
import './roles.css';

/* eslint-disable @typescript-eslint/no-explicit-any */
// Players. Composition: a journey spine. The week on the left, the matching product screen held on the right.
// Every statement is the existing Players copy (site-content.ts) or a description of the capture shown beside it.

/** A landscape desktop capture cropped to the part that matters (x, y, w, h as fractions of the 1920 x 1200 capture), so no screen shows a cut-off row. */
const phone = (name: string, crop: [number, number, number, number], alt: string, accent: string, tab: string) => (
  <div className="rl-phone" style={{ ['--rl-accent' as string]: accent }}>
    <p className="rl-tab" aria-label={tab} />
    <Shot shot={name} crop={crop} alt={alt} />
  </div>
);

const STEPS = [
  { label: 'Film', title: 'Film one session.', day: 'Monday', body: 'Record one net session and get your priority fix.', aside: ['Analysis', 'Phone clip analysis with one priority fix, and a 3D replay of the action. Coach AI on hand, with Net Lab early access.'], v: phone('replay-3d-adult-player', [0.24, 0.12, 0.69, 0.8], '3D replay of a clip: a batter at the crease with a play control and a scrubber', '#FBBF24', 'Analysis') },
  { label: 'Drill', title: 'Work the plan.', day: 'Wednesday', body: 'Work through a short plan matched to the fix.', aside: ['Academy', 'Lessons, pathways, daily games and practice plans matched to your fix.'], v: phone('academy-home-adult-player', [0.33, 0.13, 0.51, 0.58], 'Academy home: a daily cricket question about the match situation, with Foundation and Club levels and lessons passed', '#2DD4BF', 'Academy') },
  { label: 'Check in', title: 'Check in before you train.', day: 'Friday', body: 'Four ratings on sleep, mood, soreness and stress.', aside: ['Wellness', 'A daily check-in. Adults can opt in to share weekly averages with senior club coaches. A junior\'s verified parent or guardian can download a summary. Notes are never printed.'], v: phone('wellness-overview-adult-player', [0.24, 0.09, 0.69, 0.69], 'Wellness check-in: four ratings out of five for sleep, mood, soreness and stress', '#F472B6', 'Wellness') },
  { label: 'Play', title: 'Walk out with a plan.', day: 'Saturday', body: 'Walk out with a plan and earn Scores along the way.', aside: ['Community and Scores', 'Community Feed, Net Challenges and your Player Card. Earn and redeem Scores in separate Scores and Redemptions tabs. 100 Scores = £1.'], v: phone('community-feed-adult-player', [0.236, 0.09, 0.5, 0.37], 'The Community feed: tabs for My club, Near me, My league and Everyone, and a box to share something about your cricket', '#60A5FA', 'Community') },
  { label: 'Coaching', title: 'Book a coach when you want one.', day: 'Any day', body: 'Browse DBS-verified coaches and request 1-to-1 sessions or paid clip reviews.', aside: ['Find a coach', 'Parents approve and pay for U-18 bookings.'], v: (
    <div className="rl-phone" style={{ ['--rl-accent' as string]: '#FBBF24' }}>
      <p className="rl-tab">Coaching</p>
      <div className="rl-plate" role="group" aria-label="Find a coach">
        <b>1-to-1</b>
        <ul><li>DBS-verified coaches</li><li>Paid clip reviews</li><li>Parents approve U-18 bookings</li></ul>
      </div>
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
            <div className="rl-pl-art" role="group" aria-label="One clip, one priority fix, one practice plan">
              <Shot className="rl-pl-a" shot="video-analysis-pose-adult-player" crop={[0.435, 0.1, 0.285, 0.495]} priority alt="Pose analysis of a batting clip with head, elbow and knee angles marked" />
              <Shot className="rl-pl-b" shot="player-progress-adult-player" crop={[0.205, 0.19, 0.36, 0.27]} priority alt="Technique mark with the priority fix and a link to the last clip" />
              <Shot className="rl-pl-c" shot="academy-home-adult-player" crop={[0.335, 0.165, 0.46, 0.26]} priority alt="Academy home with a Continue button for the current practice plan" />
            </div>
          </div>
        </Wrap>
      </Band>

      <Band tone="ivory" id="week" pad="l">
        <Wrap>
          <div className="rl-head">
            <Eyebrow>A week with SHIFTUP</Eyebrow>
            <Display size="l">One clip. <em>One plan.</em></Display>
            <Lede>A player who trains between matches, with the screen you would use beside each day.</Lede>
          </div>
          <ScrollStory steps={story} />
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
