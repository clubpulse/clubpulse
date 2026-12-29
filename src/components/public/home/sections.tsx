import Link from 'next/link';
import { Band, Btn, Display, Eyebrow, Grid, Lede, Prose, Rule, Stat, TextLink, Wrap } from '../primitives';
import { CricketFilm, PhotoSlot, ProductFrame } from '../media';
import { StumpsMark } from '../graphics';
import { Reveal, ScrollStory } from '../motion';
import { PILLAR_LINKS } from '@/lib/marketing/routes';
import { DeliveryMap, OutcomeLegend, ShotMap } from './DataGraphics';
import { Shot } from '../pages/pillars/shared';

/* ------------------------------------------------------------------ 1. Hero (navy). Hooks: [data-hero], #gl, [data-hero-symbol], [data-hero-traj], [data-a-*] */
export function HomeHero() {
  return (
    <Band tone="navy" pad="none" as="section" className="pub-hero" id="top" label="Introduction">
      <div data-hero="" style={{ display: 'contents' }}>
        <svg className="pub-hero-traj" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice" fill="none" aria-hidden="true">
          <path data-hero-traj="" pathLength={1} strokeDasharray={1} strokeDashoffset={0} d="M-40 872C300 860 640 820 1000 700C1160 646 1300 590 1480 500" stroke="rgba(198,255,26,.5)" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <Wrap wide style={{ position: 'relative' }}>
          <div className="pub-hero-grid">
            <div className="pub-hero-copy">
              <span style={{ display: 'inline-block', overflow: 'hidden', marginBottom: 20 }}>
                <span data-a-t="" className="pub-eyebrow" style={{ margin: 0 }}>From Grassroots to Greatness</span>
              </span>
              <h1 data-a-h="" className="pub-hero-title" aria-label="Professional cricket technology, built for grassroots.">
                Professional<br />
                cricket technology,<br />
                built for <em>grassroots.</em>
              </h1>
              <div data-a-l="" className="pub-rule" style={{ margin: 'clamp(20px,3vh,36px) 0 clamp(16px,2.2vh,26px)' }} />
              <p data-a-p="" data-indent="0px" className="pub-lede" style={{ maxWidth: '27em' }}>
                Film one net session at your club. See what your action and the ball did, get the one thing to fix first, and train it with short Academy drills. Free to start.
              </p>
              <span style={{ display: 'inline-block', overflow: 'hidden', padding: 4, margin: '20px 0 8px -4px' }}>
                <span data-a-t="" className="pub-btn-row" style={{ display: 'flex' }}>
                  <Btn href="/auth/sign-up">Start free</Btn>
                  <Btn href="#how" variant="secondary" arrow={false}>See how it works</Btn>
                </span>
              </span>
              <span style={{ display: 'block', overflow: 'hidden' }}>
                <span data-a-t="" className="pub-hero-meta">
                  <span>Free to start</span>
                  <span>Safeguarding on by default</span>
                  <Link href="/pricing?tab=clubs">Club plans</Link>
                </span>
              </span>
            </div>
            <div className="pub-hero-media">
              <PhotoSlot id="home-hero-match" ratio="4/5" position="50% 50%" priority />
              <div id="gl" data-a-o="" aria-hidden="true" className="pub-hero-symbol">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img data-hero-symbol="" src="/brand/symbol_colour-on-dark.svg" alt="" style={{ width: '100%', height: 'auto', display: 'block', willChange: 'transform' }} />
              </div>
            </div>
          </div>
        </Wrap>
      </div>
    </Band>
  );
}

/* ------------------------------------------------------------------ 2. Cricket as it is played (carbon): editorial photography, then a cinematic film band */
export function PlayedBand() {
  return (
    <Band tone="carbon" id="played" label="Cricket as it is played" pad="l">
      <Wrap wide>
        <Grid style={{ marginBottom: 'clamp(32px,4vw,64px)' }} align="end">
          <div className="pub-span-7">
            <Eyebrow>Grassroots cricket</Eyebrow>
            <Display as="h2" size="l">Village greens, club nets and school halls.</Display>
          </div>
          <div className="pub-span-4 pub-start-9"><Lede>Most cricket is played on a Saturday at a club, by people who never see a broadcast replay. SHIFTUP is built for them.</Lede></div>
        </Grid>
        <div className="pub-played">
          <PhotoSlot id="home-played-nets" ratio="3/2" />
          <PhotoSlot id="home-played-scorebook" ratio="15/17" />
        </div>
        <p className="pub-caption" style={{ marginTop: 16 }}>Photographs from the Pexels free library, not SHIFTUP clubs or members.</p>
      </Wrap>
    </Band>
  );
}

export function FilmBand() {
  return (
    <Band tone="carbon" id="ground" label="The same game on every ground" pad="none" className="pub-filmband">
      <CricketFilm name="ground-aerial" label="aerial film of a cricket ground" />
      <Wrap wide>
        <div className="pub-filmband-copy">
          <Eyebrow>Built for the whole game</Eyebrow>
          <Display as="h2" size="l">The same game on every ground.</Display>
          <Reveal><Lede style={{ marginTop: 24 }}>Elite cricket has had ball tracking and movement analysis for years. SHIFTUP is built to bring that kind of insight to club nets, starting with one phone and one session.</Lede></Reveal>
          <p className="pub-caption">Stock aerial footage of a cricket ground. Not a SHIFTUP club, and no partnership is implied.</p>
        </div>
      </Wrap>
    </Band>
  );
}

/* ------------------------------------------------------------------ 3. How ShiftUp works (ivory, scroll story) */
export function HowItWorks() {
  return (
    <Band tone="ivory" id="how" label="How SHIFTUP works">
      <Wrap wide>
        <Grid style={{ marginBottom: 'clamp(48px,6vw,96px)' }} align="end">
          <div className="pub-span-7">
            <Eyebrow>How SHIFTUP works</Eyebrow>
            <Display as="h2" size="l">Film it. Read it. Fix it. Practise it. Track it.</Display>
          </div>
          <div className="pub-span-4 pub-start-9"><Lede>One session on your phone becomes one clear priority, a short training plan and a record of how you improve.</Lede></div>
        </Grid>
        <ScrollStory
          steps={[
            { label: 'Record footage', title: 'Film one net session.', body: <p>Prop your phone up behind the bowler or the batter and record. One clip is enough to start. Juniors need a parent&rsquo;s approval before anything is uploaded.</p>, visual: <Shot shot="video-analysis-adult-player" crop={[0.2, 0.36, 0.78, 0.5]} alt="The Analysis screen: film or upload a clip, with recommended camera settings and filming tips" caption="Analysis: film or upload a clip" /> },
            { label: 'Review the analysis', title: 'Watch your action from any angle.', body: <p>Your action is read from the clip and rebuilt as a 3D movement replay you can turn and slow down. It is estimated from video, so it shows your pose, not a full capture of your body.</p>, visual: <ProductFrame shot="replay-3d" alt="The 3D movement replay of a batting stance on a pitch" caption="Analysis: 3D movement replay" /> },
            { label: 'Find the technical priority', title: 'Get one thing to fix first.', body: <p>Each session is boiled down to a technique mark and a single priority in plain language, so a player and a coach are looking at the same fix.</p>, visual: <Shot shot="player-progress-adult-player" crop={[0.2, 0.195, 0.775, 0.365]} alt="A technique mark of 72 with the priority fix, front foot, and recent sessions" caption="Analysis: technique mark and priority" /> },
            { label: 'Practise with Academy tools', title: 'Train it with short drills.', body: <p>Academy lessons and drill plans are matched to the fix, with demonstrations to follow at nets or at home. Tick them off as you go.</p>, visual: <Shot shot="academy-home-adult-player" crop={[0.33, 0.28, 0.51, 0.43]} alt="The Academy home screen with today&rsquo;s Cricket IQ question and the Foundation, Club and Performance levels" caption="Academy: levels and Cricket IQ" /> },
            { label: 'Track development', title: 'Film again and see the change.', body: <p>Compare sessions over the weeks. Coaches can follow progress, and parents see their junior&rsquo;s record in the same place.</p>, visual: <Shot shot="player-progress-adult-player" device="phone" crop={[0, 0.18, 1, 0.72]} style={{ maxWidth: 300 }} alt="The progress view on a phone: technique mark of 72 and recent sessions" caption="Progress over time" /> },
          ]}
        />
      </Wrap>
    </Band>
  );
}

/* ------------------------------------------------------------------ 4. Analysis (carbon): sports-data composition */
export function AnalysisBand() {
  return (
    <Band tone="carbon" id="analysis" label="Analysis" pad="l">
      <Wrap wide>
        <Grid align="center">
          <div className="pub-span-4">
            <Eyebrow colour="var(--pub-analysis)">Analysis</Eyebrow>
            <Display as="h2" size="l">Where the ball pitched, and where it went.</Display>
            <Reveal><Lede style={{ marginTop: 24 }}>Net Lab, now in development, will turn a net session into delivery and scoring maps like these: length, line and where the runs came from, readable by a coach in a minute.</Lede></Reveal>
            <Reveal delay={100}><div className="pub-btn-row" style={{ marginTop: 32 }}><Btn href="/pillars/analysis">Explore Analysis</Btn></div></Reveal>
          </div>
          <div className="pub-span-8 pub-start-5">
            <Reveal>
              <figure className="pub-datasheet">
                <div className="pub-datasheet-head"><b>Net session summary</b><span>Illustrative. Synthetic deliveries.</span></div>
                <div className="pub-datasheet-body">
                  <div><p className="pub-datasheet-title">Delivery map</p><DeliveryMap /></div>
                  <div><p className="pub-datasheet-title">Scoring map</p><ShotMap /></div>
                </div>
                <OutcomeLegend />
                <figcaption className="pub-caption">Example values drawn for this page. Right-handed batter shown, bowler at the top of the delivery map.</figcaption>
              </figure>
            </Reveal>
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
          <div className="pub-span-3 pub-start-10"><Shot shot="academy-home-adult-player" device="phone" crop={[0, 0.31, 1, 0.6]} style={{ maxWidth: 300 }} alt="The Academy home screen on a phone: today&rsquo;s Cricket IQ question and the Foundation, Club and Performance levels" caption="Academy: home" /></div>
        </Grid>
      </Wrap>
    </Band>
  );
}

/* ------------------------------------------------------------------ 5. Wellness (graphite) */
export function WellnessBand() {
  return (
    <Band tone="graphite" id="wellness" label="Wellness" pad="l">
      <Wrap wide>
        <Grid align="center">
          <div className="pub-span-5">
            <Eyebrow colour="var(--pub-wellness)">Wellness</Eyebrow>
            <Display as="h2" size="l">Performance starts within.</Display>
            <Reveal><Lede style={{ margin: '24px 0 28px' }}>A daily check-in rates four things: sleep, mood, soreness and stress. It shows you how the last few weeks have really felt, and it is private by default. A parent can see a junior&rsquo;s.</Lede></Reveal>
            <TextLink href="/pillars/wellness">Explore Wellness</TextLink>
          </div>
          <div className="pub-span-6 pub-start-7">
            <Reveal><ProductFrame shot="wellness-overview" alt="The Wellness overview with four check-in scales and a four-week readiness trend" caption="Wellness: check-in and four-week trend" /></Reveal>
          </div>
        </Grid>
      </Wrap>
    </Band>
  );
}

/* ------------------------------------------------------------------ 6. Community (forest) */
export function CommunityBand() {
  return (
    <Band tone="forest" id="community" label="Community" pad="l">
      <Wrap wide>
        <Grid align="center">
          <div className="pub-span-7"><Reveal><Shot shot="community-feed-adult-player" crop={[0.24, 0.13, 0.7, 0.34]} alt="The Community feed: tabs for My club, Near me, My league and Everyone, and a box to share something about your cricket" caption="Community: the feed" /></Reveal></div>
          <div className="pub-span-5 pub-start-8">
            <Eyebrow colour="var(--pub-community)">Community</Eyebrow>
            <Display as="h2" size="l">Better together.</Display>
            <Reveal><Lede style={{ margin: '24px 0' }}>Share progress with other cricketers and applaud a teammate&rsquo;s work. Under-18 Community is off by default. Verified parents can switch it on or off at any time, and U-18 spaces stay age-banded and separate from senior spaces.</Lede></Reveal>
            <Reveal delay={80}><Prose><p>There is no direct adult-to-child messaging.</p></Prose></Reveal>
            <div style={{ marginTop: 28 }}><TextLink href="/pillars/community">Explore Community</TextLink></div>
          </div>
        </Grid>
      </Wrap>
    </Band>
  );
}

/* ------------------------------------------------------------------ 7. Grassroots audiences (ivory) */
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
            <Eyebrow>For everyone around the game</Eyebrow>
            <Display as="h2" size="l">One place for the whole club.</Display>
            <Reveal><Lede style={{ marginTop: 24 }}>Players, coaches, parents and club officials use the same platform, each with their own view and their own controls.</Lede></Reveal>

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
          <div className="pub-span-3 pub-start-1"><Stat value="Pose" label="Body landmarks read from each frame of your clip." kind="observed" /></div>
          <div className="pub-span-3 pub-start-4"><Stat value="Path" label="Ball path and release speed worked out from the video. Estimates, not radar." kind="estimated" /></div>
          <div className="pub-span-3 pub-start-7"><Stat value="Screens" label="Example values and screens on this site use synthetic data." kind="illustrative" /></div>
          <div className="pub-span-3 pub-start-10"><Stat value="Not yet" label="Nothing is marked Validated until it has been checked against independent reference data." kind="validated" /></div>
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
  ['iPhone and Android apps', 'progress', 'In development', 'Not yet in the app stores. Use SHIFTUP in your phone browser today.'],
  ['More sports', 'planned', 'Planned', 'SHIFTUP is designed to grow across more sports over time. Cricket is the sport supported today.'],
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
          <caption className="pub-sr">SHIFTUP availability</caption>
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
          <div className="pub-span-4 pub-start-9" style={{ display: 'flex', flexDirection: 'column', gap: 20, alignItems: 'flex-start' }}>
            <p className="pub-lede">Every cricketer has a journey. Make yours count. Free to start, with safeguarding on by default.</p>
            <div className="pub-btn-row"><Btn href="/auth/sign-up">Start free</Btn><Btn href="/pricing" variant="secondary" arrow={false}>See pricing</Btn></div>
          </div>
        </Grid>
      </Wrap>
    </Band>
  );
}

export const HOME_PILLAR_LINKS = PILLAR_LINKS;
export { StumpsMark, Rule };
