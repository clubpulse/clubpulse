'use client';

import { Band, Btn, Caption, Display, Eyebrow, Grid, Lede, Prose, Reveal, TextLink, Wrap } from '../../primitives';
import { useDrawOnView } from '../../graphics';
import { PhotoSlot } from '../../media';
import { PillarClose, RoleRows, Seq, Shot } from './shared';

const TEAL = 'var(--pub-academy)';

/** The three levels in the product, drawn as stations on a line. The line draws once; later stations stay in their locked state. */
function PathwayDiagram() {
  const ref = useDrawOnView<SVGSVGElement>(true);
  return (
    <svg ref={ref} className="pub-draw pp-pathway" viewBox="0 0 1200 300" role="img" aria-label="Pathway: Foundation, then Club, then Performance. Each level opens when the one before it is finished.">
      <path className="pub-stroke" pathLength={1} d="M60 120H1140" stroke="currentColor" strokeWidth="3" />
      <g className="pub-fade">
        <circle cx="150" cy="120" r="30" fill={TEAL} />
        <path d="M135 121l11 11 20-23" stroke="#101211" strokeWidth="5" fill="none" strokeLinecap="square" />
        <circle cx="600" cy="120" r="30" fill="none" stroke="currentColor" strokeWidth="3" />
        <circle cx="1050" cy="120" r="30" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="4 7" />
        <rect x="1038" y="122" width="24" height="18" fill="currentColor" /><path d="M1043 122v-8a7 7 0 0 1 14 0v8" stroke="currentColor" strokeWidth="3" fill="none" />
        <rect x="588" y="122" width="24" height="18" fill="currentColor" /><path d="M593 122v-8a7 7 0 0 1 14 0v8" stroke="currentColor" strokeWidth="3" fill="none" />
        {([['Foundation', 150, ['Start here.']], ['Club', 600, ['Opens when Foundation', 'is finished.']], ['Performance', 1050, ['Opens when Club is finished.', 'Lessons are being written.']]] as Array<[string, number, string[]]>).map(([t, x, lines]) => (
          <g key={t}>
            <text x={x} y="205" textAnchor="middle" fontSize="44" fontWeight="800" fontFamily="var(--pub-display)" fill="currentColor">{t}</text>
            {lines.map((l, k) => <text key={l} x={x} y={238 + k * 22} textAnchor="middle" fontSize="16" fontFamily="var(--pub-body)" fill="currentColor" opacity=".78">{l}</text>)}
          </g>
        ))}
      </g>
    </svg>
  );
}

function Tick() {
  return (
    <svg className="pp-tick" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="none" stroke="currentColor" strokeWidth="2.5" /><path className="pp-tick-path" pathLength={1} d="M13 25l8 8 15-17" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="square" /></svg>
  );
}

export default function AcademyPillar() {
  return (
    <>
      <Band tone="ivory" className="pp-ac-hero">
        <Wrap wide>
          <Grid align="end">
            <div className="pub-span-7">
              <Eyebrow colour="#0F766E">Academy</Eyebrow>
              <Display as="h1" size="xl">Practise <br />with <br />purpose.</Display>
            </div>
            <div className="pub-span-5">
              <Lede>Short plans matched to your Analysis priority, so every net session has a job to do. Finish plans and earn Scores.</Lede>
              <div className="pub-btn-row" style={{ marginTop: 32 }}>
                <Btn href="/auth/sign-up">Start your first plan</Btn>
                <TextLink href="#plan">How a plan works</TextLink>
              </div>
            </div>
          </Grid>
          <hr className="pub-rule" data-weight="strong" style={{ margin: 'clamp(40px,5vw,72px) 0 clamp(24px,3vw,40px)' }} />
          <Grid align="start">
            <div className="pub-span-4 pp-margin">
              <p className="pp-margin-h">In this manual</p>
              <ol>
                <li>How a plan works</li>
                <li>The pathway</li>
                <li>Coach AI</li>
                <li>Scores</li>
              </ol>
            </div>
            <div className="pub-span-8"><Reveal><Shot shot="academy-home-adult-player" crop={[0.33, 0.28, 0.51, 0.43]} alt="Academy home: a daily cricket question on playing the match situation, with the Foundation and Club levels and lessons passed in each." caption="Academy home: the daily cricket question and the levels" priority /></Reveal></div>
          </Grid>
        </Wrap>
      </Band>

      <Band tone="ivory" id="plan" pad="m" className="pp-ac-plan">
        <Wrap>
          <Grid>
            <div className="pub-span-4 pp-sticky">
              <Eyebrow colour="#0F766E">How a plan works</Eyebrow>
              <Display as="h2" size="h2">Three parts, in order.</Display>
              <Prose><p>Each part finishes before the next begins. The plan comes from your own clip, not from a generic list.</p></Prose>
            </div>
            <Seq as="ol" className="pub-span-8 pp-manual">
              <li data-i="1">
                <span className="pp-part">Part one</span>
                <h3 className="pub-display" data-size="h2">Get a plan.</h3>
                <p>The priority from Analysis becomes a short plan of two or three drills.</p>
              </li>
              <li data-i="2">
                <span className="pp-part">Part two</span>
                <h3 className="pub-display" data-size="h2">Do the drills.</h3>
                <p>Follow a clear demo at the nets or at home. Every drill has one.</p>
                <PhotoSlot id="academy-drill-nets" ratio="16/10" shot="A drill, set up at the nets" brief="A club batter working through a drill in a practice net: cones or a target on the pitch, a coach or team-mate looking on. Adults only." spec="Landscape, 2400 px wide minimum. Licensed or commissioned; releases for any identifiable adult; no club crests." className="pp-drill-photo" />
              </li>
              <li data-i="3">
                <span className="pp-part">Part three</span>
                <h3 className="pub-display" data-size="h2">Compare.</h3>
                <p>Film one over again to see whether the change is taking hold.</p>
              </li>
              <li data-i="4" className="pp-done">
                <Tick />
                <div><h3 className="pub-display" data-size="h3">Plan complete.</h3><p>A finished plan earns Scores. 100 Scores = £1.</p></div>
              </li>
            </Seq>
          </Grid>
        </Wrap>
      </Band>

      <Band tone="carbon" pad="l">
        <Wrap wide>
          <Grid align="end" style={{ marginBottom: 'clamp(32px,4vw,56px)' }}>
            <div className="pub-span-7"><Eyebrow colour={TEAL}>The pathway</Eyebrow><Display as="h2" size="l">Foundation, then Club, then Performance.</Display></div>
            <div className="pub-span-5"><Lede>Levels open in order. Each lesson has theory first, then a practical to do.</Lede></div>
          </Grid>
          <PathwayDiagram />
          <ol className="pp-pathway-list">
            <li><b>Foundation</b><span>Start here.</span></li>
            <li><b>Club</b><span>Opens when Foundation is finished.</span></li>
            <li><b>Performance</b><span>Opens when Club is finished. Lessons are being written.</span></li>
          </ol>
          <div style={{ marginTop: 'clamp(32px,4vw,64px)' }}>
            <Reveal><PhotoSlot id="academy-pathway-outfield" ratio="21/9" shot="Learning the game at the club" brief="A small group of club players taking part in a coaching session on the outfield, a coach explaining a field setting with a ball in hand. Adults only." spec="Landscape, 3600 px wide minimum, cropped 21:9. Licensed or commissioned; releases for every identifiable person; no club crests." /></Reveal>
          </div>
        </Wrap>
      </Band>

      <Band tone="navy" pad="l">
        <Wrap>
          <Grid align="center">
            <div className="pub-span-5">
              <Eyebrow colour={TEAL}>Coach AI</Eyebrow>
              <Display as="h2" size="h2">Ask what to work on.</Display>
              <Prose><p>Ask Coach AI what to work on and it points you to the right plan.</p></Prose>
            </div>
            <Seq className="pub-span-7 pp-ask">
              <p className="pp-ask-q" data-i="1">What should I work on this week?</p>
              <p className="pp-ask-a" data-i="2">One thing: your front arm. Three short Academy drills are lined up for you.</p>
              <Caption>Example question and answer. Illustrative wording, not taken from a real player.</Caption>
            </Seq>
          </Grid>
        </Wrap>
      </Band>

      <Band tone="ivory" pad="l">
        <Wrap>
          <Eyebrow colour="#0F766E">What is in Academy</Eyebrow>
          <dl className="pp-defs">
            <div><dt>Lessons</dt><dd>Theory first, then a practical to do.</dd></div>
            <div><dt>Pathways</dt><dd>Foundation, Club and Performance, opened in order.</dd></div>
            <div><dt>Daily games</dt><dd>A daily game to play between sessions.</dd></div>
            <div><dt>Practice plans</dt><dd>Matched to your Analysis priority.</dd></div>
          </dl>
          <TextLink href="/scores">How Scores work</TextLink>
        </Wrap>
      </Band>

      <Band tone="forest" pad="l">
        <Wrap>
          <Eyebrow colour={TEAL}>Who uses it</Eyebrow>
          <RoleRows items={[
            ['Players', '/roles/players', 'Work through a plan between net sessions.'],
            ['Coaches', '/roles/coaches', 'Assign short drills to match the cue you sent.'],
            ['Parents', '/roles/parents', 'See the next session and the drills that go with it.'],
          ]} />
        </Wrap>
      </Band>

      <PillarClose title="Start your first plan." text="A short plan, matched to your own clip. Free to start." />
    </>
  );
}
