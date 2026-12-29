import { Band, Wrap, Grid, Display, Eyebrow, Lede, Btn, TextLink, PhotoSlot } from '@/components/public';
import { Shot } from '../pillars/shared';
import { RolePlans } from './RolePlans';
import './roles.css';

// Parents. Composition: trust first, long form. Controls and defaults stated before anything else, then a plain article.
// Safeguarding statements are the existing Parents copy, unchanged in meaning. Nothing here implies a parent sees more than the product shares.

const CONTROLS = [
  ['Parent approval', 'Required', 'Before the first upload'],
  ['U-18 Community', 'Off by default', 'Switch it on or off anytime'],
  ['Private profile', 'On by default', 'Clips are private and wellness sharing is off for under 18s'],
];
const NAV = [['approval', 'Approving the account'], ['community', 'Community'], ['coaches', 'Coaches'], ['progress', 'What you see'], ['concern', 'Raising a concern'], ['membership', 'Membership']];

export function ParentsPage() {
  return (
    <>
      <Band tone="ivory" pad="none" className="rl-hero">
        <Wrap>
          <div className="rl-hero-grid" style={{ alignItems: 'center' }}>
            <div className="rl-hero-copy">
              <Eyebrow>For parents</Eyebrow>
              <Display as="h1" size="l">You approve it. <em>You decide what is shared.</em></Display>
              <Lede>See what your junior is working on, approve the account and control what is shared. U-18 Community is off by default and yours to switch on.</Lede>
              <div className="pub-btn-row"><Btn href="/auth/sign-up">Start free</Btn><Btn href="/safeguarding" variant="secondary" arrow={false}>Read how safeguarding works</Btn></div>
              <p className="rl-fine">Safeguarding is always free.</p>
            </div>
            <div style={{ paddingBottom: 'clamp(40px,6vw,96px)' }}>
              <PhotoSlot id="parents-hero-club-nets" ratio="4/5" shot="Saturday morning at the club nets" brief="A club net session seen from behind the netting at the boundary, with kit bags and a parent watching from a distance. Adults or kit only; no identifiable child." spec="Portrait, 2400 px tall minimum. Licensed or commissioned; written release for any identifiable adult; no club crests." />
            </div>
          </div>
        </Wrap>
      </Band>

      <Band tone="forest" id="controls">
        <Wrap>
          <Grid align="start">
            <div className="pub-span-5">
              <Eyebrow>Safeguarding comes first</Eyebrow>
              <Display size="h2">Protective settings are on from the first sign-up.</Display>
              <dl className="rl-controls" style={{ marginTop: 40 }} aria-label="Parent controls, illustrative">
                {CONTROLS.map(([t, s, n]) => (<div key={t}><dt>{t}</dt><dd className="state">{s}<small>{n}</small></dd></div>))}
              </dl>
              <p className="pub-caption">Parent controls shown as defaults. Illustrative; the live settings are in the app.</p>
            </div>
            <div className="pub-span-7" style={{ display: 'flex', gap: 24, justifyContent: 'flex-end', alignItems: 'flex-start', flexWrap: 'wrap' }}>
              <Shot shot="my-juniors-parent" device="phone" crop={[0.0, 0.08, 1, 0.66]} style={{ flex: '1 1 220px', maxWidth: 300 }} caption="My Juniors: linked juniors and the consent status of each" alt="My Juniors list showing linked juniors and the consent status of each" />
              <Shot shot="junior-record-parent" device="phone" crop={[0.04, 0.37, 0.92, 0.53]} style={{ flex: '1 1 220px', maxWidth: 300 }} caption="A junior record: each consent is shown, and given or withdrawn, separately" alt="Consents for a junior: taking part, data processing, emergency medical treatment, and photos and video, each shown as granted or not granted" />
            </div>
          </Grid>
        </Wrap>
      </Band>

      <Band tone="ivory">
        <Wrap>
          <div className="rl-article">
            <nav className="rl-index" aria-label="On this page"><ol>{NAV.map(([id, l]) => (<li key={id}><a href={`#${id}`}>{l}</a></li>))}</ol></nav>
            <div>
              <section className="rl-section" id="approval">
                <Eyebrow>Day one</Eyebrow>
                <Display size="h2">Nothing is uploaded until you approve.</Display>
                <div className="pub-prose" style={{ marginTop: 20 }}>
                    <p>Approve the junior account before anything is uploaded. You can link your child, manage consent and change it at any time. Consent controls are always free.</p>
                    <p>Each week there is one plain-language note on what they are working on, and before nets you can see the next session and the drills that go with it.</p>
                  </div>
              </section>
              <section className="rl-section" id="community">
                <Eyebrow>Community</Eyebrow>
                <Display size="h2">Under-18 Community is off until you switch it on.</Display>
                <div className="pub-prose" style={{ marginTop: 20 }}>
                  <p>Under-18 Community is off by default. Verified parents can switch it on or off anytime, and U-18 spaces stay age-banded and separate from senior spaces.</p>
                  <p>With Community on, juniors can post training progress and earn Scores, with no direct adult-to-child messaging.</p>
                </div>
              </section>
              <section className="rl-section" id="coaches">
                <Eyebrow>Coaches</Eyebrow>
                <Display size="h2">Coaches contact you, never your child.</Display>
                <div className="pub-prose" style={{ marginTop: 20 }}>
                  <p>Browse DBS-verified coaches and request 1-to-1 sessions or paid clip reviews. You approve every booking, and coaches always contact you, never your child. A club-verified DBS check is required for any coach to work with under-18s.</p>
                  <p>Contact requests come to you to approve or decline.</p>
                </div>
              </section>
              <section className="rl-section" id="progress">
                <Eyebrow>What you see</Eyebrow>
                <Display size="h2">Progress, in plain language.</Display>
                <div className="pub-prose" style={{ marginTop: 20 }}>
                  <p>With Parent Pass you can link and manage up to three junior player profiles, with progress reports, match stats and coach feedback, and one calendar for training, fixtures and availability. Parent Pass includes coach communication oversight.</p>
                  <p>The free tier covers consent, contact approvals and reporting a concern. Wellness sharing is off by default for under 18s, and some Wellness features are age-banded and need parental consent.</p>
                </div>
              </section>
              <section className="rl-section" id="concern">
                <Eyebrow>Raising a concern</Eyebrow>
                <Display size="h2">Straight to the club safeguarding lead.</Display>
                <div className="pub-prose" style={{ marginTop: 20 }}>
                  <p>Report a concern goes directly to the club safeguarding lead and is always free. If a child is in immediate danger, call 999.</p>
                </div>
                <p className="rl-help"><TextLink href="/support">Support and helplines</TextLink> &nbsp; <TextLink href="/safeguarding">How safeguarding works</TextLink></p>
              </section>
            </div>
          </div>
        </Wrap>
      </Band>

      <Band tone="navy" id="membership">
        <Wrap><RolePlans role="parents" title="Safeguarding is always free." /></Wrap>
      </Band>

      <Band tone="lime">
        <Wrap>
          <Grid align="end">
            <div className="pub-span-8"><Display size="l">Set up a <em>junior account.</em></Display></div>
            <div className="pub-span-4"><div className="pub-btn-row"><Btn href="/auth/sign-up">Start free</Btn><TextLink href="/pricing">See pricing</TextLink></div></div>
          </Grid>
        </Wrap>
      </Band>
    </>
  );
}
