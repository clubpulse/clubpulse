import Link from 'next/link';
import { Band, Btn, Display, Eyebrow, Grid, Lede, Prose, Rule, Stat, TextLink, Wrap } from '../primitives';
import { PhotoSlot, ProductFrame } from '../media';
import { Crease, PitchPlan, StumpsMark, Trajectory, WagonWheel } from '../graphics';
import { Reveal, ScrollStory } from '../motion';
import { PILLAR_LINKS } from '@/lib/marketing/routes';

/* ------------------------------------------------------------------ 1. Hero (navy). Hooks: [data-hero], #gl, [data-hero-symbol], [data-hero-traj], [data-a-*] */
export function HomeHero() {
  return (
    <Band tone="navy" pad="none" as="section" className="pub-hero" id="top" label="Introduction">
      <div data-hero="" style={{ display: 'contents' }}>
        <svg className="pub-hero-traj" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice" fill="none" aria-hidden="true">
          <path d="M-40 640H1480M-40 700H1480" stroke="rgba(245,244,239,.1)" strokeWidth="2" />
          <path d="M470 520V900M980 520V900" stroke="rgba(245,244,239,.07)" strokeWidth="2" />
          <path data-hero-traj="" pathLength={1} strokeDasharray={1} strokeDashoffset={0} d="M-40 820C260 760 560 640 790 470C900 390 980 330 1070 250" stroke="#C6FF1A" strokeWidth="3" strokeLinecap="round" />
          <circle cx="790" cy="470" r="9" fill="#C6FF1A" opacity=".9" />
        </svg>
        <div id="gl" data-a-o="" aria-hidden="true" className="pub-hero-symbol">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img data-hero-symbol="" src="/brand/symbol_colour-on-dark.svg" alt="" style={{ width: '100%', height: 'auto', display: 'block', willChange: 'transform' }} />
        </div>
        <Wrap wide style={{ position: 'relative' }}>
          <span style={{ display: 'inline-block', overflow: 'hidden', marginBottom: 20 }}>
            <span data-a-t="" className="pub-eyebrow" style={{ margin: 0 }}>From Grassroots to Greatness</span>
          </span>
          <h1 data-a-h="" className="pub-hero-title">
            Professional<br />
            cricket technology,<br />
            built for <em>grassroots.</em>
          </h1>
          <div data-a-l="" className="pub-rule" style={{ margin: 'clamp(20px,3vh,40px) 0 clamp(18px,2.4vh,28px)' }} />
          <Grid align="end">
            <div className="pub-span-6">
              <p data-a-p="" data-indent="0px" className="pub-lede" style={{ maxWidth: '30em' }}>
                Film one net session. See what your action and the ball did, get the one thing to fix first, and train it with short Academy drills. Free to start.
              </p>
            </div>
            <div className="pub-span-5 pub-start-8" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <span style={{ display: 'inline-block', overflow: 'hidden', padding: 4 }}>
                <span data-a-t="" className="pub-btn-row" style={{ display: 'flex' }}>
                  <Btn href="/auth/sign-up">Start free</Btn>
                  <Btn href="#how" variant="secondary" arrow={false}>See how it works</Btn>
                </span>
              </span>
              <span style={{ display: 'inline-block', overflow: 'hidden' }}>
                <span data-a-t="" className="pub-hero-meta">
                  <span>Free to start</span>
                  <span>Safeguarding on by default</span>
                  <Link href="/pricing?tab=clubs">Club plans</Link>
                </span>
              </span>
            </div>
          </Grid>
        </Wrap>
      </div>
    </Band>
  );
}

/* ------------------------------------------------------------------ 2. How ShiftUp works (ivory, scroll story) */
export function HowItWorks() {
  return (
    <Band tone="ivory" id="how" label="How ShiftUp works">
      <Wrap wide>
        <Grid style={{ marginBottom: 'clamp(48px,6vw,96px)' }} align="end">
          <div className="pub-span-7">
            <Eyebrow>How ShiftUp works</Eyebrow>
            <Display as="h2" size="l">Film it. Read it. Fix it. Practise it. Track it.</Display>
          </div>
          <div className="pub-span-4 pub-start-9"><Lede>One session on your phone becomes one clear priority, a short training plan and a record of how you improve.</Lede></div>
        </Grid>
        <ScrollStory
          steps={[
            { label: 'Record footage', title: 'Film one net session.', body: <p>Prop your phone up behind the bowler or the batter and record. One clip is enough to start. Juniors need a parent&rsquo;s approval before anything is uploaded.</p>, visual: <ProductFrame shot="video-analysis" alt="A recorded net session open in the Analysis screen" caption="Analysis: your clip" /> },
            { label: 'Review the analysis', title: 'See your action, frame by frame.', body: <p>Your action is read from the clip and drawn over it, with the ball path alongside. Slow it down, step through it and compare deliveries.</p>, visual: <ProductFrame shot="video-analysis-pose" alt="The Analysis screen showing a technique mark and recent sessions" caption="Analysis: your marks and priority" /> },
            { label: 'Find the technical priority', title: 'Get one thing to fix first.', body: <p>The session is boiled down to a single priority in plain language, so a player and a coach are looking at the same fix.</p>, visual: <ProductFrame shot="net-lab-diagrams" alt="A technique figure with joint checks, and a comparison against the last clip" caption="Analysis: technique check against your last clip" /> },
            { label: 'Practise with Academy tools', title: 'Train it with short drills.', body: <p>Academy plans are matched to the fix, with demonstrations to follow at nets or at home. Tick them off as you go.</p>, visual: <ProductFrame shot="academy-home" alt="The Academy home screen with the current plan and Cricket IQ" caption="Academy: your plan" /> },
            { label: 'Track development', title: 'Film again and see the change.', body: <p>Compare sessions over the weeks. Coaches can follow progress, and parents see their junior&rsquo;s record in the same place.</p>, visual: <ProductFrame shot="player-progress" alt="A progress screen comparing sessions" caption="Progress over time" /> },
          ]}
        />
      </Wrap>
    </Band>
  );
}

/* ------------------------------------------------------------------ 3. Analysis (carbon): trajectory plan, product overlapping */
export function AnalysisBand() {
  return (
    <Band tone="carbon" id="analysis" label="Analysis" pad="l">
      <Wrap wide>
        <Grid align="center">
          <div className="pub-span-5">
            <Eyebrow colour="var(--pub-analysis)">Analysis</Eyebrow>
            <Display as="h2" size="l">Where the ball went, and why.</Display>
            <Reveal><Lede style={{ marginTop: 24 }}>Understand more. Improve more. A phone clip becomes your action, the ball path and the single fix that matters most.</Lede></Reveal>
            <Reveal delay={100}><div className="pub-btn-row" style={{ marginTop: 32 }}><Btn href="/pillars/analysis">Explore Analysis</Btn></div></Reveal>
          </div>
          <div className="pub-span-7" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,.9fr) minmax(0,1.3fr)', gap: 'clamp(16px,3vw,40px)', alignItems: 'end' }}>
            <div style={{ color: 'var(--pub-analysis)' }}>
              <PitchPlan draw title="Illustrative pitch plan with a delivery path" accent="var(--pub-analysis)" stroke="rgba(245,244,239,.55)" labels>
                <Trajectory stroke="var(--pub-analysis)" draw />
              </PitchPlan>
              <p className="pub-caption" style={{ marginTop: 8 }}>Illustrative plan. Not a measurement.</p>
            </div>
            <ProductFrame shot="video-analysis-pose" alt="The Analysis screen showing a technique mark and recent sessions" caption="Analysis: marks and priority" />
          </div>
        </Grid>
      </Wrap>
    </Band>
  );
}

/* ------------------------------------------------------------------ 4. Academy (ivory): coaching manual */
const DRILLS = [['Shadow bowling', '10 reps'], ['Target cone', '2 overs'], ['Film and compare', '1 over']] as const;
export function AcademyBand() {
  return (
    <Band tone="ivory" id="academy" label="Academy" pad="l">
      <Wrap wide>
        <Grid>
          <div className="pub-span-4">
            <Eyebrow colour="var(--pub-academy)">Academy</Eyebrow>
            <Display as="h2" size="h2">Never stop learning.</Display>
            <Reveal><Prose><p style={{ marginTop: 20 }}>Short drill plans, matched to your fix, with demonstrations to follow at nets or at home. Coaches can assign them in one step.</p></Prose></Reveal>
            <div style={{ marginTop: 24 }}><TextLink href="/pillars/academy">Explore Academy</TextLink></div>
          </div>
          <div className="pub-span-4 pub-start-5">
            <Reveal>
              <div style={{ border: '2px solid var(--pub-ink-on-ivory)', padding: 'clamp(20px,2.4vw,32px)' }}>
                <p className="pub-eyebrow" style={{ marginBottom: 8 }}>Example plan: front arm hold</p>
                <ol style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                  {DRILLS.map(([n, d], i) => (
                    <li key={n} style={{ display: 'grid', gridTemplateColumns: '28px 1fr auto', gap: 16, alignItems: 'center', padding: '16px 0', borderTop: '1px solid var(--band-rule)' }}>
                      <span aria-hidden="true" style={{ width: 22, height: 22, border: '2px solid var(--pub-ink-on-ivory)', background: i === 0 ? 'var(--pub-academy)' : 'transparent' }} />
                      <span className="pub-display" data-size="h3">{n}</span>
                      <span style={{ fontSize: 16, color: 'var(--band-muted)' }}>{d}</span>
                    </li>
                  ))}
                </ol>
                <p className="pub-caption">Illustrative plan.</p>
              </div>
            </Reveal>
          </div>
          <div className="pub-span-3 pub-start-10"><ProductFrame shot="academy-home" device="phone" alt="The Academy home screen on a phone" caption="Academy: home" /></div>
        </Grid>
      </Wrap>
    </Band>
  );
}

/* ------------------------------------------------------------------ 5. Wellness (graphite): quiet, single column */
export function WellnessBand() {
  const bars: Array<[string, number]> = [['Sleep', 4], ['Soreness', 2], ['Energy', 3]];
  return (
    <Band tone="graphite" id="wellness" label="Wellness" pad="l">
      <Wrap>
        <div style={{ maxWidth: 820, marginInline: 'auto' }}>
          <Eyebrow colour="var(--pub-wellness)">Wellness</Eyebrow>
          <Display as="h2" size="l">Performance starts within.</Display>
          <Reveal><Lede style={{ margin: '24px 0 40px' }}>Three quick ratings before you train: sleep, soreness and energy. Your check-ins are private by default, and a parent can see a junior&rsquo;s.</Lede></Reveal>
          <Reveal>
            <div role="img" aria-label="Illustration of three five-step ratings for sleep, soreness and energy" style={{ borderTop: '1px solid var(--band-rule)' }}>
              {bars.map(([l, n]) => (
                <div key={l} style={{ display: 'grid', gridTemplateColumns: 'minmax(96px,160px) 1fr', gap: 20, alignItems: 'center', padding: '18px 0', borderBottom: '1px solid var(--band-rule)' }}>
                  <span className="pub-display" data-size="h3">{l}</span>
                  <span style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 6 }}>
                    {[1, 2, 3, 4, 5].map((i) => <i key={i} style={{ height: 10, background: i <= n ? 'var(--pub-wellness)' : 'rgba(245,244,239,.18)' }} />)}
                  </span>
                </div>
              ))}
            </div>
            <p className="pub-caption">Illustrative ratings, not data.</p>
          </Reveal>
          <div style={{ marginTop: 32 }}><TextLink href="/pillars/wellness">Explore Wellness</TextLink></div>
        </div>
      </Wrap>
    </Band>
  );
}

/* ------------------------------------------------------------------ 6. Community (forest): club culture */
export function CommunityBand() {
  return (
    <Band tone="forest" id="community" label="Community" pad="l">
      <Wrap wide>
        <Grid align="center">
          <div className="pub-span-6" style={{ color: 'rgba(245,244,239,.45)' }}>
            <WagonWheel draw title="Illustrative field plan" accent="var(--pub-community)" />
          </div>
          <div className="pub-span-5 pub-start-8">
            <Eyebrow colour="var(--pub-community)">Community</Eyebrow>
            <Display as="h2" size="l">Better together.</Display>
            <Reveal><Lede style={{ margin: '24px 0' }}>Share progress with other cricketers. Under-18 Community is off by default. Verified parents can switch it on or off at any time, and U-18 spaces stay age-banded and separate from senior spaces.</Lede></Reveal>
            <Reveal delay={80}><Prose><p>There is no direct adult-to-child messaging.</p></Prose></Reveal>
            <div style={{ marginTop: 28 }}><TextLink href="/pillars/community">Explore Community</TextLink></div>
          </div>
        </Grid>
      </Wrap>
    </Band>
  );
}

/* ------------------------------------------------------------------ 7. Grassroots editorial (ivory) */
const AUDIENCE: ReadonlyArray<readonly [string, string, string]> = [
  ['Junior players', 'Parent approval first, protective settings on from day one.', '/safeguarding'],
  ['Adult recreational players', 'Film at your own nets and train on your own schedule.', '/roles/players'],
  ['Club players', 'The same tools your teammates use, in one place.', '/roles/players'],
  ['Coaches', 'Review a shared clip and send one clear cue back.', '/roles/coaches'],
  ['Parents', 'See the week, approve the account, control what is shared.', '/roles/parents'],
  ['Clubs and academies', 'Plans for the whole club, with safeguarding built in.', '/pricing?tab=clubs'],
];
export function GrassrootsBand() {
  return (
    <Band tone="ivory" id="grassroots" label="Cricket at every level" pad="l">
      <Wrap wide>
        <Grid align="start">
          <div className="pub-span-5">
            <Eyebrow>Built for grassroots cricket</Eyebrow>
            <Display as="h2" size="l">Most cricket is played far from the TV cameras.</Display>
            <Reveal><Lede style={{ marginTop: 24 }}>Club grounds, school halls and garden nets. The tools that help professional teams review technique should be within reach there too.</Lede></Reveal>
            <div style={{ marginTop: 32 }}><PhotoSlot id="home-grassroots-nets" ratio="4/5" brief="Club net session at dusk, wide, no identifiable juniors. Needs photographer permission and model releases." /></div>
          </div>
          <div className="pub-span-6 pub-start-7">
            <ul style={{ listStyle: 'none', margin: 0, padding: 0, borderTop: '2px solid var(--pub-ink-on-ivory)' }}>
              {AUDIENCE.map(([t, b, href]) => (
                <li key={t} style={{ borderBottom: '1px solid var(--band-rule)' }}>
                  <Link href={href} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto', gap: '8px 24px', padding: '22px 0', textDecoration: 'none', alignItems: 'center' }}>
                    <span>
                      <span className="pub-display" data-size="h3" style={{ display: 'block' }}>{t}</span>
                      <span style={{ display: 'block', color: 'var(--band-muted)', marginTop: 4 }}>{b}</span>
                    </span>
                    <span aria-hidden="true" style={{ fontFamily: 'var(--pub-display)', fontSize: 28, fontWeight: 800 }}>&rarr;</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </Grid>
      </Wrap>
    </Band>
  );
}

/* ------------------------------------------------------------------ 8. Technical credibility (carbon) */
export function CredibilityBand() {
  return (
    <Band tone="carbon" id="credibility" label="How we label what we show" pad="l">
      <Wrap wide>
        <Grid style={{ marginBottom: 'clamp(40px,5vw,72px)' }} align="end">
          <div className="pub-span-7">
            <Eyebrow>Technical credibility</Eyebrow>
            <Display as="h2" size="l">We say how we know what we show.</Display>
          </div>
          <div className="pub-span-4 pub-start-9"><Lede>Phone footage has limits. Every figure and screen on this site carries one of four labels.</Lede></div>
        </Grid>
        <Grid>
          <div className="pub-span-3"><Stat value="Pose" label="Body landmarks read from each frame of your clip." kind="observed" /></div>
          <div className="pub-span-3"><Stat value="Path" label="Ball path and release speed worked out from the video. Estimates, not radar." kind="estimated" /></div>
          <div className="pub-span-3"><Stat value="Screens" label="Example values and screens on this site use synthetic data." kind="illustrative" /></div>
          <div className="pub-span-3"><Stat value="Not yet" label="Nothing is marked Validated until it has been checked against independent reference data." kind="validated" /></div>
        </Grid>
        <Reveal><Prose><p style={{ marginTop: 40 }}>The 3D replay is drawn from the same pose points as the analysis. It shows that pose; it is not a full body reconstruction.</p></Prose></Reveal>
      </Wrap>
    </Band>
  );
}

/* ------------------------------------------------------------------ 9. Availability (ivory) */
const AVAIL: ReadonlyArray<readonly [string, 'available' | 'progress' | 'planned', string, string]> = [
  ['Analysis, Academy, Wellness and Community', 'available', 'Available now', 'The four pillars, in the web app.'],
  ['Coach AI', 'available', 'Available now', 'Ask about your session in plain language.'],
  ['Scores and Cricket CV', 'available', 'Available now', 'Players, Coaches and Parents earn Scores. 100 Scores = £1 at the standard conversion rate.'],
  ['Safeguarding controls', 'available', 'Available now', 'Parent approval, age-banded spaces and reporting.'],
  ['Net Lab', 'progress', 'In development', 'Pitch maps for every delivery in your net session.'],
  ['Club plans', 'planned', 'Coming soon', 'For clubs and academies, from £29.99 a month.'],
  ['iPhone and Android apps', 'progress', 'In development', 'Not yet in the app stores. Use ShiftUp in your phone browser today.'],
  ['More sports', 'planned', 'Planned', 'ShiftUp is designed to grow across more sports over time. Cricket is the sport supported today.'],
];
export function AvailabilityBand() {
  return (
    <Band tone="ivory" id="availability" label="What is available" pad="l">
      <Wrap wide>
        <Grid style={{ marginBottom: 'clamp(32px,4vw,56px)' }} align="end">
          <div className="pub-span-7">
            <Eyebrow>What you can use today</Eyebrow>
            <Display as="h2" size="l">Available now, and what is coming.</Display>
          </div>
        </Grid>
        <table className="pub-avail">
          <caption className="pub-sr">ShiftUp availability</caption>
          <thead><tr><th scope="col">Product</th><th scope="col">Status</th><th scope="col">Detail</th></tr></thead>
          <tbody>
            {AVAIL.map(([n, s, label, d]) => (
              <tr key={n}><td>{n}</td><td><span className="pub-state" data-s={s}>{label}</span></td><td>{d}</td></tr>
            ))}
          </tbody>
        </table>
      </Wrap>
    </Band>
  );
}

/* ------------------------------------------------------------------ 10. Closing CTA (lime) */
export function ClosingBand() {
  return (
    <Band tone="lime" id="start" label="Get started" pad="l">
      <Wrap wide>
        <Grid align="end">
          <div className="pub-span-8">
            <Display as="h2" size="xl">Greatness starts here.</Display>
          </div>
          <div className="pub-span-4" style={{ display: 'flex', flexDirection: 'column', gap: 20, alignItems: 'flex-start' }}>
            <p className="pub-lede">Every cricketer has a journey. Make yours count. Free to start, with safeguarding on by default.</p>
            <div className="pub-btn-row"><Btn href="/auth/sign-up">Start free</Btn><Btn href="/pricing" variant="secondary" arrow={false}>See pricing</Btn></div>
          </div>
        </Grid>
        <div style={{ marginTop: 'clamp(40px,6vw,96px)', color: 'var(--pub-navy)', opacity: .9 }}>
          <Crease title="" />
        </div>
      </Wrap>
    </Band>
  );
}

export const HOME_PILLAR_LINKS = PILLAR_LINKS;
export { StumpsMark, Rule };
