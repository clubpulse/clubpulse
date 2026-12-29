import Link from 'next/link';
import { Band, Wrap, Display, Eyebrow, Lede } from '../..';
import { CONSENT_BOXES, ROLE_LABELS, type UploaderRole } from '@/lib/safeguarding/upload-consent';
import './system.css';

const GROUPS: { role: UploaderRole; intro: string }[] = [
  { role: 'parent', intro: 'You can upload footage of your own child, and only your own child.' },
  { role: 'coach', intro: 'Coaches and club officials upload on the same terms: consent first, coaching use only.' },
  { role: 'player', intro: 'Adults can upload footage of themselves and other consenting adults.' },
];

export function UploadConsentView() {
  return (
    <>
      <Band tone="forest" pad="none" className="pg-hero">
        <Wrap>
          <Eyebrow>Safeguarding</Eyebrow>
          <div className="pg-head">
            <Display as="h1" size="l">Upload consent.</Display>
            <Lede>Before any clip is uploaded, you confirm a few simple things. Nothing can be uploaded or analysed until every box for your role is ticked.</Lede>
          </div>
        </Wrap>
      </Band>
      <Band tone="ivory">
        <Wrap>
          <div className="pub-grid pub-align-start" style={{ marginBottom: 'clamp(32px,4vw,56px)' }}>
            <div className="pub-span-5"><Eyebrow>Why we ask</Eyebrow><Display size="h2">Clips often show more than one player.</Display></div>
            <div className="pub-span-6 pub-start-7"><p className="pub-prose" style={{ fontSize: 'var(--pub-fs-lede)', lineHeight: 1.5 }}>Cricket is played in teams, and a clip of one batter can show a whole fielding side. So we ask every uploader to confirm who is in the footage and that the right permission is in place. Your confirmation is recorded on our servers, and every clip is subject to safeguarding review.</p></div>
          </div>
          <div className="pg-manual">
            {GROUPS.map(({ role, intro }) => (
              <section key={role}>
                <h3>{ROLE_LABELS[role]}</h3>
                <p>{intro}</p>
                <ul>{CONSENT_BOXES[role].map((b) => <li key={b.key}>{b.label}</li>)}</ul>
              </section>
            ))}
          </div>
        </Wrap>
      </Band>
      <Band tone="carbon" pad="m">
        <Wrap>
          <Display size="h3" style={{ marginBottom: 28 }}>Good to know</Display>
          <div className="pg-notes">
            <div><h3>Under-18 accounts</h3><p>A junior account does not upload by itself. A parent or guardian uploads from their own account.</p></div>
            <div><h3>Valid for one hour</h3><p>Once you confirm, you can add several clips. After an hour we ask again.</p></div>
            <div><h3>A concern about a clip?</h3><p>Reporting is always free and one tap away. See our <Link href="/safeguarding" className="pub-link">Safeguarding Policy</Link> and <Link href="/privacy" className="pub-link">Privacy Policy</Link>.</p></div>
          </div>
        </Wrap>
      </Band>
    </>
  );
}
