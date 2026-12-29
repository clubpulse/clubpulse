import { Band, Wrap, Display, Eyebrow, Lede, Btn, TextLink, PhotoSlot, Reveal } from '../..';
import { safeVals } from '@/components/v6/pages-logic';
import './system.css';

// Copy for the six protections is the existing copy (pages-logic.safeVals), unchanged. Roles below restate the same facts by who does what.
const ROLES: Array<[string, string]> = [
  ['Parent or guardian', 'Approves a junior account. Decides community access, which is off by default, and approves any coach outreach.'],
  ['Club admin and safeguarding officer', 'Every message to a junior routes through the verified parent or the club admin. Reports of a concern go to the club safeguarding officer and SHIFTUP Admin.'],
  ['Coach', 'Passes DBS verification before appearing in search or taking a booking. There are no private adult-to-junior chats.'],
  ['Junior player', 'Plays in age-banded spaces, separate from senior spaces. Uploaded clips stay private unless shared.'],
];

export function SafeguardingView() {
  const v = safeVals({}, () => {}) as { items: Array<{ t: string; b: string }> };
  return (
    <>
      <Band tone="forest" pad="none" className="pg-hero">
        <Wrap>
          <Eyebrow>Safeguarding</Eyebrow>
          <div className="pg-head">
            <Display as="h1" size="l">Built for juniors first.</Display>
            <div>
              <Lede>Safeguarding is on by default from day one. It is always free for parents and clubs.</Lede>
              <div className="pub-btn-row" style={{ marginTop: 28 }}>
                <Btn href="/support">Support and who to contact</Btn>
                <Btn href="/safeguarding/upload-consent" variant="secondary" arrow={false}>Upload consent</Btn>
              </div>
            </div>
          </div>
        </Wrap>
      </Band>

      <Band tone="ivory" id="protections">
        <Wrap>
          <Eyebrow>Core protections</Eyebrow>
          <Display size="h2" style={{ maxWidth: '14em', marginBottom: 'clamp(32px,4vw,56px)' }}>Six protections. All on by default.</Display>
          <ul className="pg-ledger">
            {v.items.map((it) => (
              <li key={it.t}>
                <h3>{it.t}</h3>
                <p>{it.b}</p>
              </li>
            ))}
          </ul>
        </Wrap>
      </Band>

      <Band tone="carbon">
        <Wrap>
          <div className="pub-grid pub-align-start">
            <div className="pub-span-5">
              <Eyebrow>Who is involved</Eyebrow>
              <Display size="h2">Adults reach juniors through a parent or the club.</Display>
            </div>
            <div className="pub-span-7 pub-start-6">
              <Reveal>
                <div className="pg-roles">
                  {ROLES.map(([h, b]) => (<div className="pg-role" key={h}><h3>{h}</h3><p>{b}</p></div>))}
                </div>
              </Reveal>
            </div>
          </div>
        </Wrap>
      </Band>

      <Band tone="ivory" pad="s">
        <Wrap>
          <div className="pub-grid pub-align-center">
            <div className="pub-span-6">
              <PhotoSlot id="safeguarding-nets" ratio="3/2" shot="Club nets, in daylight, with a parent watching" brief="A parent or guardian standing behind a net while a coach works with players. Adults only, or children shown from behind with no face, name or club identifier visible." spec="Landscape, 3600 px wide minimum. Licensed or commissioned. Where any junior is identifiable, a signed parent or guardian release is required; no club crests." />
            </div>
            <div className="pub-span-5 pub-start-8">
              <Eyebrow>If something worries you</Eyebrow>
              <Display size="h3" style={{ marginBottom: 16 }}>Reporting a concern is always free.</Display>
              <div className="pub-prose">
                <p>Support services and who to contact are listed on one plain page. It needs no account, and nobody at SHIFTUP sees who opens it.</p>
              </div>
              <div style={{ marginTop: 20 }}><TextLink href="/support">Support and safeguarding contacts</TextLink></div>
            </div>
          </div>
        </Wrap>
      </Band>

      <Band tone="lime" pad="m">
        <Wrap>
          <div className="pg-strip">
            <Display size="h2">Safe from the first session.</Display>
            <Btn href="/auth/sign-up">Start free</Btn>
          </div>
        </Wrap>
      </Band>
    </>
  );
}
