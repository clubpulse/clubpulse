'use client';

import { Band, Btn, Caption, Display, Eyebrow, Grid, Lede, Prose, Reveal, TextLink, Wrap } from '../../primitives';
import { PhotoSlot } from '../../media';
import { PillarClose, RoleRows, Seq, Shot } from './shared';

const BLUE = 'var(--pub-community)';

export default function CommunityPillar() {
  return (
    <>
      <Band tone="forest" className="pp-cm-hero">
        <Wrap wide>
          <Grid align="center">
            <div className="pub-span-6">
              <Eyebrow colour={BLUE}>Community</Eyebrow>
              <Display as="h1" size="xl">Better <br /><em>together.</em></Display>
              <Lede style={{ marginTop: 28 }}>A calm cricket feed for sharing progress. Senior by default, with separate age-banded U-18 spaces that parents control.</Lede>
              <div className="pub-btn-row" style={{ marginTop: 32 }}>
                <Btn href="/auth/sign-up">Join the conversation</Btn>
                <TextLink href="#safety">How it is kept safe</TextLink>
              </div>
            </div>
            <div className="pub-span-6">
              <PhotoSlot id="community-hero" ratio="4/3" />
            </div>
          </Grid>
        </Wrap>
      </Band>

      <Band tone="ivory" pad="l">
        <Wrap>
          <Seq className="pp-three">
            {[['Share', 'a session or a milestone, when you want to.'], ['Applaud', 'what a teammate has done.'], ['Reply', 'kindly, and keep it about cricket.']].map(([w, t], i) => (
              <div key={w} data-i={i + 1}><span className="pp-three-w">{w}</span><span className="pp-three-t">{t}</span></div>
            ))}
          </Seq>
          <Caption>There are no public scores and no pile-ons.</Caption>
        </Wrap>
      </Band>

      <Band tone="navy" pad="l">
        <Wrap>
          <Grid align="center">
            <div className="pub-span-5">
              <Eyebrow colour={BLUE}>The feed</Eyebrow>
              <Display as="h2" size="h2">Your club first, then wider.</Display>
              <Prose>
                <p>The feed shows posts from your club, nearby players, your league or your county. Everyone is the open senior feed.</p>
                <p>Posts and replies can be reported.</p>
              </Prose>
            </div>
            <div className="pub-span-7"><Reveal><Shot shot="community-feed-adult-player" crop={[0.24, 0.13, 0.7, 0.34]} alt="The Community feed: tabs for My club, Near me, My league and Everyone, a box to share something about your cricket, and a note explaining what each feed shows." caption="Community feed: tabs and the box to share" /></Reveal></div>
          </Grid>
        </Wrap>
      </Band>

      <Band tone="forest" id="safety" pad="l">
        <Wrap>
          <Grid style={{ marginBottom: 'clamp(32px,4vw,64px)' }}>
            <div className="pub-span-8"><Eyebrow colour={BLUE}>Who is in which space</Eyebrow><Display as="h2" size="l">Two spaces. Kept apart.</Display></div>
          </Grid>
          <dl className="pp-spaces">
            <div><dt>Senior spaces</dt><dd>For players and coaches aged 18 and over. Adult players share clips and applaud each other. Adult coaches can take part in the conversation.</dd></div>
            <div><dt>U-18 spaces</dt><dd>Separate from the senior spaces and age-banded. Off by default. A verified parent can switch them on or off at any time.</dd></div>
            <div><dt>Messaging</dt><dd>No direct adult-to-child messaging.</dd></div>
          </dl>
        </Wrap>
      </Band>

      <Band tone="carbon" pad="l">
        <Wrap>
          <Grid align="start">
            <div className="pub-span-5">
              <Eyebrow colour={BLUE}>Moderation</Eyebrow>
              <Display as="h2" size="h2">Checked before it is seen.</Display>
            </div>
            <div className="pub-span-6 pub-start-7">
              <Prose>
                <p>Posts, replies and profiles are checked before anyone else sees them, by written rules and an automated read. If the check cannot run, the text is held for the SHIFTUP team to review instead of being published.</p>
                <p>Competitive banter about a result is fine. Bullying, hate, swearing, and any attempt to move a conversation to another app are not.</p>
                <p>Reports are reviewed by SHIFTUP staff. Parents can report a concern straight to the club safeguarding lead. <TextLink href="/safeguarding">Read about safeguarding</TextLink></p>
              </Prose>
            </div>
          </Grid>
        </Wrap>
      </Band>

      <Band tone="navy" pad="l">
        <Wrap>
          <Eyebrow colour={BLUE}>Who uses it</Eyebrow>
          <RoleRows items={[
            { name: "Players", text: "Adult players share clips and applaud each other.", detail: "Share progress with other cricketers and applaud a teammate’s work.", benefits: ["Club, nearby and league feeds", "Share clips and progress"], href: "/roles/players", cta: "Explore the player experience" },
            { name: "Coaches", text: "Adult coaches can take part in the conversation.", detail: "Adult coaches can take part in the conversation in adult spaces.", benefits: ["Adult spaces only", "No direct adult-to-child messaging"], href: "/roles/coaches", cta: "Explore the coaching experience" },
            { name: "Parents", text: "Switch U-18 Community on or off at any time. It is off by default.", detail: "Verified parents control whether a junior takes part in Community. It is off by default.", benefits: ["Switch on or off at any time", "Age-banded spaces", "Separate from senior spaces"], href: "/roles/parents", cta: "Explore the parent experience" },
          ]} />
        </Wrap>
      </Band>

      <PillarClose title="Join the conversation." text="Cricket people, starting with the players you train and play with." />
    </>
  );
}
