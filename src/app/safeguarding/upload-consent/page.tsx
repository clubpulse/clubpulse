import Link from 'next/link';
import type { Metadata } from 'next';
import { SiteChrome } from '@/components/site/SiteChrome';
import { HeroIntro } from '@/components/site/HeroIntro';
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
    <SiteChrome>
      <HeroIntro eyebrow="Safeguarding" accent="#F0E2BE" sub={<p className="su-lede">Before any clip is uploaded, you confirm a few simple things. Nothing can be uploaded or analysed until every box for your role is ticked.</p>}>
        Upload <span style={{ color: '#F0E2BE' }}>consent.</span>
      </HeroIntro>
      <section className="su-section">
        <div className="su-eyebrow">Why we ask</div>
        <h2 className="su-h2 su-keep" style={{ marginTop: 12 }}>Clips often show more than one player.</h2>
        <p className="su-lede" style={{ marginTop: 12 }}>
          Cricket is played in teams, and a clip of one batter can show a whole fielding side. So we ask every uploader to confirm who is in the footage and that the right permission is in place. Your confirmation is recorded on our servers, and every clip is subject to safeguarding review.
        </p>
        <div className="su-grid" style={{ marginTop: 32 }}>
          {GROUPS.map(({ role, intro }) => (
            <div key={role} className="su-card">
              <h3 className="su-keep" style={{ fontSize: 20 }}>{ROLE_LABELS[role]}</h3>
              <p style={{ margin: '8px 0 0', color: 'rgba(255,255,255,.85)', fontSize: 15, lineHeight: 1.55 }}>{intro}</p>
              <ul style={{ margin: '12px 0 0', paddingLeft: 18, color: 'rgba(255,255,255,.85)', fontSize: 14, lineHeight: 1.55, display: 'grid', gap: 8 }}>
                {CONSENT_BOXES[role].map((b) => <li key={b.key}>{b.label}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </section>
      <section className="su-section">
        <h2 className="su-h2 su-keep">Good to know</h2>
        <div className="su-grid" style={{ marginTop: 24 }}>
          <div className="su-card"><h3 className="su-keep" style={{ fontSize: 18 }}>Under-18 accounts</h3><p style={{ margin: '8px 0 0', color: 'rgba(255,255,255,.85)', fontSize: 15 }}>A junior account does not upload by itself. A parent or guardian uploads from their own account.</p></div>
          <div className="su-card"><h3 className="su-keep" style={{ fontSize: 18 }}>Valid for one hour</h3><p style={{ margin: '8px 0 0', color: 'rgba(255,255,255,.85)', fontSize: 15 }}>Once you confirm, you can add several clips. After an hour we ask again.</p></div>
          <div className="su-card"><h3 className="su-keep" style={{ fontSize: 18 }}>A concern about a clip?</h3><p style={{ margin: '8px 0 0', color: 'rgba(255,255,255,.85)', fontSize: 15 }}>Reporting is always free and one tap away. See our <Link href="/safeguarding" style={{ color: '#C6FF1A' }}>Safeguarding Policy</Link> and <Link href="/privacy" style={{ color: '#C6FF1A' }}>Privacy Policy</Link>.</p></div>
        </div>
      </section>
    </SiteChrome>
  );
}
