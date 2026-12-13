import Link from 'next/link';
import type { Metadata } from 'next';
import { SiteChrome } from '@/components/site/SiteChrome';
import { HeroIntro } from '@/components/site/HeroIntro';

export const metadata: Metadata = { title: 'Safeguarding', description: 'Built for juniors first. Safeguarding is on by default and always free for parents and clubs.' };

const ITEMS = [
  ['Verified parent approval', 'Junior accounts need verified parent sign-off. Parents control community access, which is off by default, and approve any coach outreach.', 'M16 11l2 2 4-4M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2'],
  ['No direct adult-to-child messaging', 'All communication with juniors routes through the verified parent or the club admin. There are no private adult-to-junior chats.', 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2zM9 9l6 6M15 9l-6 6'],
  ['Age-banded spaces', 'Junior spaces stay strictly age-banded and separate from senior spaces.', 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'],
  ['DBS-verified coaches only', 'Every marketplace coach passes DBS verification before they appear in search or take a booking.', 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5'],
  ['Private clips, no junior wellness pressure', 'Uploaded clips stay private unless shared. Wellness and soreness tracking are never shown on junior accounts.', 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4'],
  ['Report a concern', 'One tap, always free. Reports go to the club safeguarding officer and SHIFTUP Admin.', 'M4 22V4M4 4h13l-2 4 2 4H4'],
];

export default function SafeguardingPage() {
  return (
    <SiteChrome>
      <HeroIntro eyebrow="Safeguarding" accent="#F0E2BE" sub={<p className="su-lede">Safeguarding is on by default from day one. It is always free for parents and clubs.</p>}>
        Built for <span style={{ color: '#F0E2BE' }}>juniors first.</span>
      </HeroIntro>
      <section className="su-section">
        <div className="su-eyebrow">Core protections</div>
        <h2 className="su-h2 su-keep" style={{ marginTop: 12 }}>Six protections. All on by default.</h2>
        <div className="su-grid" style={{ marginTop: 32 }}>
          {ITEMS.map(([t, b, d]) => (
            <div key={t} className="su-card">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#F0E2BE" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
              <h3 className="su-keep" style={{ fontSize: 20, marginTop: 14 }}>{t}</h3>
              <p style={{ margin: '10px 0 0', color: 'rgba(255,255,255,.85)', fontSize: 15, lineHeight: 1.55 }}>{b}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="su-section su-center" style={{ textAlign: 'center' }}>
        <h2 className="su-h2">Safe from the first session.</h2>
        <div style={{ marginTop: 24 }}><Link href="/auth/sign-up" className="su-btn lime">Start free</Link></div>
      </section>
    </SiteChrome>
  );
}
