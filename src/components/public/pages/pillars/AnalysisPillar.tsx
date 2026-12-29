'use client';

import { Band, Btn, Caption, Display, Eyebrow, Grid, Lede, Prose, Reveal, TextLink, Wrap } from '../../primitives';
import { useRef } from 'react';
import { useLabelSize } from '../../graphics/useLabelSize';
import { PitchMapChart, WagonWheelChart } from '../../graphics/charts';
import { PillarClose, RoleRows, Seq, Shot } from './shared';

const AMBER = 'var(--pub-analysis)';

const STAGES: Array<[string, string]> = [
  ['Record footage', 'Set the phone level and side on, with the whole action in frame. Film a net session, or upload a clip you already have.'],
  ['Review the analysis', 'SHIFTUP maps the action frame by frame and, for bowling, follows the ball. A 3D replay is available from the same clip.'],
  ['Identify technical priorities', 'You get one priority to work on first, not a list of everything. Head position, elbow height and follow-through are the kind of thing it points to.'],
  ['Practise with Academy', 'The priority links to a short Academy plan, so the next net session has a purpose.'],
  ['Track development', 'Film again. The comparison and the trend show what has moved since the last clip.'],
];

const LABELS: Array<[string, string, string]> = [
  ['observed', 'Observed', 'Read directly from your clip, such as where the ball is in each frame.'],
  ['estimated', 'Estimated', 'Worked out from what was observed: release speed, swing and the 3D replay. Guidance, not a laboratory reading.'],
  ['illustrative', 'Illustrative', 'Every screen and example on this page. Invented data that shows the layout, never a real player.'],
  ['validated', 'Validated', 'Checked against laboratory-grade measurement. Not claimed for pose feedback yet. This page will say so when that changes.'],
];

function FilmingPlan() {
  const ref = useRef<SVGSVGElement>(null);
  const fs = useLabelSize(ref, 520);
  return (
    <svg ref={ref} className="pp-film" viewBox="0 0 520 420" role="img" aria-label="Plan view: the phone stands beside the pitch, level and side on, with the bowler's whole action inside its view.">
      <rect x="196" y="20" width="128" height="380" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M180 70H340M180 350H340" stroke="currentColor" strokeWidth="2" />
      <path d="M196 98H324M196 322H324" stroke="currentColor" strokeWidth="1.5" opacity=".6" />
      {[244, 260, 276].map((x) => <circle key={x} cx={x} cy="70" r="4" fill={AMBER} />)}
      <circle cx="224" cy="150" r="9" fill="none" stroke="currentColor" strokeWidth="3" />
      <path d="M224 159V190M224 190L212 214M224 190L238 212M224 168L246 156M224 168L206 178" stroke="currentColor" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M92 214L214 140M92 214L214 290" stroke={AMBER} strokeWidth="2" strokeDasharray="6 6" />
      <rect x="70" y="200" width="26" height="28" fill={AMBER} />
      <circle cx="83" cy="214" r="6" fill="var(--band-bg)" />
      <text x="20" y={256} fontSize={fs(17)} fill="currentColor" fontFamily="var(--pub-body)">
        <tspan x="20">Phone, level</tspan><tspan x="20" dy={fs(17) * 1.25}>and side on</tspan>
      </text>
      <text x="334" y={132} fontSize={fs(17)} fill="currentColor" fontFamily="var(--pub-body)">
        <tspan x="334">Whole action</tspan><tspan x="334" dy={fs(17) * 1.25}>in frame</tspan>
      </text>
      <text x="334" y="75" fontSize={fs(16)} fill="currentColor" opacity=".7" fontFamily="var(--pub-body)">Stumps</text>
    </svg>
  );
}

export default function AnalysisPillar() {
  return (
    <>
      <Band tone="carbon" pad="none" className="pp-an-hero">
        <Wrap wide>
          <Grid align="center" className="pp-hero-grid pp-hero-grid-2">
            <div className="pub-span-5">
              <Eyebrow colour={AMBER}>Analysis</Eyebrow>
              <Display as="h1" size="l">Film the session. <em>Fix one thing.</em></Display>
              <Lede style={{ marginTop: 28 }}>Record a delivery or a shot on your phone. SHIFTUP reads the action frame by frame, shows where the ball went, and gives you one technical priority to work on first.</Lede>
              <div className="pub-btn-row" style={{ marginTop: 36 }}>
                <Btn href="/auth/sign-up">Film your first session</Btn>
                <Btn href="#workflow" variant="secondary" arrow={false}>See the five stages</Btn>
              </div>
              <Caption>Bowling and batting. Screens shown are illustrative.</Caption>
            </div>
            <div className="pub-span-7 pp-stage-wrap">
              <div className="pp-viewfinder">
                <Shot shot="net-lab-diagrams-adult-player" crop={[0.24, 0.12, 0.68, 0.86]} alt="Pitch map of ball landing spots by length and a wagon wheel of shot directions, from an analysed session." caption="Pitch map and wagon wheel from an analysed session" priority />
                <span className="pp-vf pp-vf-tl" aria-hidden="true" /><span className="pp-vf pp-vf-tr" aria-hidden="true" /><span className="pp-vf pp-vf-bl" aria-hidden="true" /><span className="pp-vf pp-vf-br" aria-hidden="true" />
              </div>
            </div>
          </Grid>
        </Wrap>
      </Band>

      <Band tone="ivory" id="workflow" pad="l">
        <Wrap>
          <Grid align="end" style={{ marginBottom: 'clamp(40px,5vw,72px)' }}>
            <div className="pub-span-7"><Eyebrow>How Analysis works</Eyebrow><Display as="h2" size="l">From footage to the next net session.</Display></div>
            <div className="pub-span-5"><Lede>Five stages, in this order. Each stage uses the one before it.</Lede></div>
          </Grid>
          <Seq as="ol" className="pp-stages">
            {STAGES.map(([t, b], i) => (
              <li key={t} data-i={i + 1}>
                <span className="pp-stage-n" aria-hidden="true">{i + 1}</span>
                <h3 className="pub-display" data-size="h3">{t}</h3>
                <p>{b}</p>
              </li>
            ))}
          </Seq>
        </Wrap>
      </Band>

      <Band tone="carbon" pad="l">
        <Wrap>
          <Grid align="center">
            <div className="pub-span-5">
              <Eyebrow colour={AMBER}>Recording</Eyebrow>
              <Display as="h2" size="h2">Set up once. Film from the side.</Display>
              <Prose>
                <p>Stand the phone level and steady, and step back until your whole body is in frame. Film in good light. The app recommends 4K at 60 frames per second where the phone allows it.</p>
                <p>For pulls, hooks and cuts, film from the side. For drives, film from the front.</p>
              </Prose>
              <Caption>A phone is the only kit needed to film. You can upload a clip you already have instead.</Caption>
            </div>
            <div className="pub-span-7"><Reveal><FilmingPlan /><Caption>Plan view, not to scale. Stand the phone beside the pitch, level and side on.</Caption></Reveal></div>
          </Grid>
        </Wrap>
      </Band>

      <Band tone="navy" pad="l">
        <Wrap wide>
          <Grid align="center">
            <div className="pub-span-4">
              <Eyebrow colour={AMBER}>Ball tracking</Eyebrow>
              <Display as="h2" size="h2">The ball, followed frame by frame.</Display>
              <Seq className="pp-notes">
                <div data-i="1"><h3 className="pub-display" data-size="h3">Bounce point</h3><p>Where the ball pitched, placed on the pitch.</p></div>
                <div data-i="2"><h3 className="pub-display" data-size="h3">Release speed and swing</h3><p>Estimated from the video. Swing is shown in video pixels, not metres, and the screen says so.</p></div>
                <div data-i="3"><h3 className="pub-display" data-size="h3">Side-on, first ten seconds</h3><p>Film from the side. The tracker reads the first ten seconds of a clip.</p></div>
              </Seq>
            </div>
            <div className="pub-span-8"><Reveal><Shot className="pp-shot-tracking" shot="pitch-map-adult-player" crop={[0.4, 0.105, 0.37, 0.635]} alt="Ball tracking result: the pitch with the bounce point and ball path, and four figures for release speed, swing, shape and bounce frame." caption="Ball tracking result" /></Reveal></div>
          </Grid>
        </Wrap>
      </Band>

      <Band tone="graphite" pad="l">
        <Wrap>
          <Grid align="center">
            <div className="pub-span-4">
              <Eyebrow colour={AMBER}>Line and length</Eyebrow>
              <Display as="h2" size="h2">See where the over went.</Display>
              <Prose>
                <p>Net Lab draws a session as a pitch map and a wagon wheel: where each delivery pitched, and where the runs went.</p>
                <p>Net Lab sessions are simulated. Use them to rehearse an over, then film the real thing.</p>
              </Prose>
            </div>
            <div className="pub-span-8">
              <Reveal>
                <figure className="pp-charts">
                  <PitchMapChart />
                  <WagonWheelChart />
                  <figcaption>Illustrative data. A pitch map and wagon wheel drawn as Net Lab draws them. Not a real player.</figcaption>
                </figure>
              </Reveal>
            </div>
          </Grid>
        </Wrap>
      </Band>

      <Band tone="ivory" pad="l">
        <Wrap>
          <Grid align="center">
            <div className="pub-span-5">
              <Eyebrow>Session on session</Eyebrow>
              <Display as="h2" size="h2">Film it again and see what has moved.</Display>
              <Seq className="pp-steps">
                <p data-i="1"><b>Film again.</b> Same set-up, same angle.</p>
                <p data-i="2"><b>Compare.</b> The new clip is set against the last one.</p>
                <p data-i="3"><b>Track.</b> The trend builds up clip by clip.</p>
              </Seq>
              <TextLink href="/pillars/academy">See the Academy plan that follows</TextLink>
            </div>
            <div className="pub-span-7"><Reveal><Shot shot="player-progress-adult-player" crop={[0.2, 0.195, 0.775, 0.365]} alt="A technique mark of 72, up 3, with the priority fix and a table of recent sessions with a mark for each." caption="Technique mark and recent sessions" /></Reveal></div>
          </Grid>
        </Wrap>
      </Band>

      <Band tone="carbon" pad="l">
        <Wrap>
          <Grid align="start">
            <div className="pub-span-5">
              <Eyebrow colour={AMBER}>Honest data</Eyebrow>
              <Display as="h2" size="h2">What each label on this site means.</Display>
              <Prose><p>Pose-based feedback is not yet biomechanically validated, and the Analysis pages never present an example as a result.</p></Prose>
            </div>
            <Seq as="dl" className="pub-span-7 pp-labels">
              {LABELS.map(([k, name, text], i) => (
                <div key={k} data-i={i + 1} data-kind={k}><dt>{name}</dt><dd>{text}</dd></div>
              ))}
            </Seq>
          </Grid>
        </Wrap>
      </Band>

      <Band tone="navy" pad="l">
        <Wrap>
          <Eyebrow colour={AMBER}>Who uses it</Eyebrow>
          <RoleRows items={[
            { name: "Players", text: "Film a session and get your one priority before the weekend.", detail: "Record batting or bowling, review technical feedback and identify what to practise next.", benefits: ["Video analysis of your own clip", "Technical feedback in plain language", "Progress tracking across sessions"], href: "/roles/players", cta: "Explore the player experience" },
            { name: "Coaches", text: "Review shared clips and send one clear cue back.", detail: "Review shared clips, identify technical priorities and follow player development.", benefits: ["Player reviews", "Coaching feedback", "Development tracking"], href: "/roles/coaches", cta: "Explore the coaching experience" },
            { name: "Parents", text: "Approve uploads and see what your junior is working on.", detail: "Manage consent and follow the development information available through a linked junior account.", benefits: ["Parental consent before upload", "Junior development", "Safeguarding controls"], href: "/roles/parents", cta: "Explore the parent experience" },
          ]} />
        </Wrap>
      </Band>

      <PillarClose title="Film your first session." text="One clip, one priority, and the Academy plan that goes with it. Free to start." />
    </>
  );
}
