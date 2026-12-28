import Link from 'next/link';
import type { Metadata } from 'next';
import { ClosureShell } from '@/components/features/ClosureShell';
import { CONSENT_BOXES, ROLE_LABELS, type UploaderRole } from '@/lib/safeguarding/upload-consent';

export const metadata: Metadata = {
  title: 'Upload consent',
  description: 'The confirmations everyone makes before a clip is uploaded to SHIFTUP, and why we ask for them.',
};

const GROUPS: { role: UploaderRole; intro: string }[] = [
  { role: 'parent', intro: 'You can upload footage of your own child, and only your own child.' },
  { role: 'coach', intro: 'Coaches and club officials upload on the same terms: consent first, coaching use only.' },
  { role: 'player', intro: 'Adults can upload footage of themselves and other consenting adults.' },
];

export default function UploadConsentPage() {
  return (
    <ClosureShell current="safeguarding">
      <section className="fx-s fx-forest cl-top">
        <div className="cl-in">
          <p className="fx-eyebrow"><i />Safeguarding</p>
          <h1 className="fx-h2">Upload consent.</h1>
          <p className="fx-lede" style={{ marginTop: 20 }}>Before any clip is uploaded, you confirm a few simple things. Nothing can be uploaded or analysed until every box for your role is ticked.</p>
        </div>
      </section>
      <section className="fx-s fx-ivory">
        <p className="fx-eyebrow"><i />Why we ask</p>
        <h2 className="fx-h3">Clips often show more than one player.</h2>
        <p className="fx-lede" style={{ marginTop: 16 }}>
          Cricket is played in teams, and a clip of one batter can show a whole fielding side. So we ask every uploader to confirm who is in the footage and that the right permission is in place. Your confirmation is recorded on our servers, and every clip is subject to safeguarding review.
        </p>
        <div className="cl-trio">
          {GROUPS.map(({ role, intro }) => (
            <div key={role} className="cl-note">
              <h3 className="fx-h3" style={{ fontSize: 24 }}>{ROLE_LABELS[role]}</h3>
              <p className="fx-body" style={{ marginTop: 8 }}>{intro}</p>
              <ul>
                {CONSENT_BOXES[role].map((b) => <li key={b.key}>{b.label}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </section>
      <section className="fx-s fx-forest">
        <h2 className="fx-h3">Good to know</h2>
        <div className="cl-trio">
          <div className="cl-note"><h3 className="fx-h3" style={{ fontSize: 22 }}>Under-18 accounts</h3><p className="fx-body" style={{ marginTop: 8 }}>A junior account does not upload by itself. A parent or guardian uploads from their own account.</p></div>
          <div className="cl-note"><h3 className="fx-h3" style={{ fontSize: 22 }}>Valid for one hour</h3><p className="fx-body" style={{ marginTop: 8 }}>Once you confirm, you can add several clips. After an hour we ask again.</p></div>
          <div className="cl-note"><h3 className="fx-h3" style={{ fontSize: 22 }}>A concern about a clip?</h3><p className="fx-body" style={{ marginTop: 8 }}>Reporting is always free and one tap away. See our <Link href="/safeguarding" className="fx-link">Safeguarding Policy</Link> and <Link href="/privacy" className="fx-link">Privacy Policy</Link>.</p></div>
        </div>
      </section>
    </ClosureShell>
  );
}
