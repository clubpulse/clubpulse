'use client';

import { Band, Btn, Caption, Display, Eyebrow, Grid, Lede, Prose, Reveal, TextLink, Wrap } from '../../primitives';
import { useDrawOnView } from '../../graphics';
import { useLabelSize } from '../../graphics/useLabelSize';
import { HeroVisual } from '../../HeroVisual';
import { PillarClose, RoleRows, Seq, Shot } from './shared';

const PINK = 'var(--pub-wellness)';
/** The four scales in the product, each 1 to 5 with 5 the good end. The values here are an invented example. */
const SCALES: Array<[string, number, string]> = [['Sleep', 4, 'Poor to great'], ['Mood', 4, 'Low to good'], ['Soreness', 2, 'Very sore to fresh'], ['Stress', 3, 'Very stressed to calm']];
const TREND = [3, 3, 2, 3, 4, 3, 3, 4];

function TrendLine() {
  const ref = useDrawOnView<SVGSVGElement>(true);
  const fs = useLabelSize(ref, 560);
  const w = 560; const h = 240; const px = 36; const py = 24;
  const x = (i: number) => px + (i * (w - 2 * px)) / (TREND.length - 1);
  const y = (v: number) => h - py - ((v - 1) * (h - 2 * py)) / 4;
  const d = TREND.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  return (
    <svg ref={ref} className="pub-draw pp-trend" viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Illustrative trend of a 1 to 5 scale over eight weeks, moving between 2 and 4.">
      {[1, 2, 3, 4, 5].map((v) => (
        <g key={v}><path d={`M${px} ${y(v)}H${w - px}`} stroke="currentColor" strokeWidth="1" opacity=".25" /><text x="8" y={y(v) + 5} fontSize={fs(18)} fill="currentColor" opacity=".8" fontFamily="var(--pub-body)">{v}</text></g>
      ))}
      <path className="pub-stroke" pathLength={1} fill="none" d={d} stroke={PINK} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
      {TREND.map((v, i) => <circle key={i} className="pub-fade" cx={x(i)} cy={y(v)} r="6" fill={PINK} />)}
    </svg>
  );
}

export default function WellnessPillar() {
  return (
    <>
      <Band tone="ivory" className="pp-wl-hero">
        <Wrap wide>
          <div className="pp-hero2">
            <div>
              <Eyebrow colour="#BE185D">Wellness</Eyebrow>
              <Display as="h1" size="xl">Prepare <em className="pp-pink">to perform.</em></Display>
              <Lede style={{ marginTop: 32 }}>A short check-in on sleep, mood, soreness and stress, and a calm view of how the weeks are going. Private by default. For a junior, a verified parent or guardian can download a summary.</Lede>
              <div className="pub-btn-row" style={{ marginTop: 36 }}>
                <Btn href="/auth/sign-up">Check in before you train</Btn>
                <TextLink href="#checkin">See how it works</TextLink>
              </div>
            </div>
            <HeroVisual id="wellness" />
          </div>
        </Wrap>
      </Band>

      <Band tone="carbon" id="checkin" pad="l">
        <Wrap>
          <Grid align="center">
            <div className="pub-span-5">
              <Eyebrow colour={PINK}>The check-in</Eyebrow>
              <Display as="h2" size="h2">Four taps. Five is always the good end.</Display>
              <Prose>
                <p>Sleep, mood, soreness and stress, each scored from one to five, with an optional private note. You get a plain-English line back. It is general, not medical.</p>
              </Prose>
            </div>
            <div className="pub-span-7">
              <Seq className="pp-scales">
                {SCALES.map(([name, n, range], i) => (
                  <div className="pp-scale" key={name} data-i={i + 1} role="img" aria-label={`${name}: ${n} out of 5. ${range}.`}>
                    <span className="pp-scale-name">{name}</span>
                    <span className="pp-scale-bar" aria-hidden="true">{[1, 2, 3, 4, 5].map((k) => <i key={k} data-on={k <= n ? '' : undefined} />)}</span>
                    <span className="pp-scale-range" aria-hidden="true">{range}</span>
                  </div>
                ))}
                <Caption>Illustrative example. The scores are invented.</Caption>
              </Seq>
            </div>
          </Grid>
        </Wrap>
      </Band>

      <Band tone="ivory" pad="l">
        <Wrap>
          <Grid align="center">
            <div className="pub-span-6"><TrendLine /><Caption>Illustrative trend for one scale over eight weeks. Gaps and dips are normal.</Caption></div>
            <div className="pub-span-5 pub-start-8">
              <Eyebrow colour="#BE185D">Over time</Eyebrow>
              <Display as="h2" size="h2">A calm view of the weeks.</Display>
              <Prose>
                <p>Heavy weeks are easier to spot before they turn into sore ones. The overview shows the last four weeks and the average for each scale.</p>
              </Prose>
            </div>
          </Grid>
          <Grid align="end" style={{ marginTop: 'clamp(40px,5vw,80px)' }}>
            <div className="pub-span-7"><Reveal><Shot shot="wellness-overview-adult-player" crop={[0.595, 0.215, 0.335, 0.465]} alt="A readiness trend for the last four weeks, with the average for sleep, mood, soreness and stress." caption="Four-week readiness trend" /></Reveal></div>
            <div className="pub-span-5"><Reveal delay={120}><Shot shot="wellness-overview-adult-player" crop={[0.245, 0.69, 0.685, 0.17]} alt="A support panel: need to talk to someone, with a link to Support." caption="Support is on the same screen" /></Reveal></div>
          </Grid>
        </Wrap>
      </Band>

      <Band tone="navy" pad="l">
        <Wrap>
          <Grid align="start">
            <div className="pub-span-5">
              <Eyebrow colour={PINK}>Private by default</Eyebrow>
              <Display as="h2" size="h2">Your check-in stays yours.</Display>
            </div>
            <div className="pub-span-6 pub-start-7">
              <Prose>
                <p>Adults: only you can see your check-in. If you choose, you can share weekly averages with senior club coaches. For a junior, a verified parent or guardian can download a summary of sleep, mood, soreness and stress. Coaches and clubs never see a junior&rsquo;s check-in. Notes are never printed.</p>
                <p>Wellness is not medical advice. If something persists, speak to your coach or a medical professional.</p>
              </Prose>
            </div>
          </Grid>
        </Wrap>
      </Band>

      <Band tone="forest" pad="l">
        <Wrap>
          <Grid align="start">
            <div className="pub-span-5">
              <Eyebrow colour={PINK}>Junior accounts</Eyebrow>
              <Display as="h2" size="h2">Age-appropriate, with parental consent.</Display>
            </div>
            <div className="pub-span-6 pub-start-7">
              <Prose>
                <p>Wellness for under-18s is age-appropriate and depends on parental consent and safeguarding controls. Some parts, such as the daily check-in, are limited by age.</p>
                <p>Coaches and clubs never see a junior&rsquo;s check-in. A verified parent or guardian can download a Wellness summary. Notes are never printed.</p>
                <p>Support links are open to everyone, on every account, whatever the settings. <TextLink href="/support">See support</TextLink></p>
              </Prose>
            </div>
          </Grid>
        </Wrap>
      </Band>

      <Band tone="ivory" pad="l">
        <Wrap>
          <Eyebrow colour="#BE185D">Who uses it</Eyebrow>
          <RoleRows items={[
            { name: "Players", text: "Check in before nets and train to how you feel.", detail: "A daily check-in rates sleep, mood, soreness and stress, and shows how the last few weeks have felt. Adults keep it private. A junior's verified parent or guardian can download a summary.", benefits: ["Four quick scales", "A four-week trend", "Private by default"], href: "/roles/players", cta: "Explore the player experience" },
            { name: "Coaches", text: "Support your players with simple, safe guidance.", detail: "Support your players with simple, safe guidance within the permissions each account has set.", benefits: ["Simple guidance", "Support links open to everyone"], href: "/roles/coaches", cta: "Explore the coaching experience" },
            { name: "Parents", text: "Understand how Wellness works for your junior, and what is shared.", detail: "Understand how Wellness works for your junior, and what is shared with you.", benefits: ["Parental controls", "Clear explanation of what is shared"], href: "/roles/parents", cta: "Explore the parent experience" },
          ]} />
        </Wrap>
      </Band>

      <PillarClose title="Check in before you train." text="Four short scores, and you are done." />
    </>
  );
}
