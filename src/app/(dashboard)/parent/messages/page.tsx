import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/auth/server';
import { getParentRequests } from '@/lib/community/guardian';
import { cardStyle } from '@/components/community/ui';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Messages' };

// Parent Messages. There is no way to start a direct message with a child here, and no adult can message a child
// directly: a coach the parent has approved can, and the parent reads that conversation and can end it at any time.
export default async function ParentMessages() {
  const user = await requireUser();
  const r = await getParentRequests(user.id);
  const active = (r.success ? r.data : []).filter((q) => q.status === 'active');
  return (
    <div style={{ maxWidth: 680, margin: '0 auto', padding: 16, fontFamily: "'Inter', sans-serif" }}>
      <h1 style={{ fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, fontSize: 32, letterSpacing: '-0.03em', margin: '8px 0' }}>Messages</h1>
      <p style={{ marginTop: 0, opacity: 0.75 }}>Messages with your club and with coaches you have approved. Nobody can message a child directly without your yes.</p>
      <div style={{ ...cardStyle, marginBottom: 12 }}>
        <h2 style={{ marginTop: 0, fontSize: 18 }}>Approved coach conversations</h2>
        {active.length === 0 ? <p style={{ margin: 0, opacity: 0.8 }}>None yet. A conversation appears here once you approve a coach.</p> : active.map((q) => (
          <p key={q.id} style={{ margin: '8px 0' }}><Link href={`/parent/community/contact/${q.id}`} style={{ color: '#C6FF1A', fontWeight: 700 }}>{q.adultName} and {q.childName}</Link>. Read only. You can end it at any time.</p>
        ))}
      </div>
      <div style={cardStyle}>
        <h2 style={{ marginTop: 0, fontSize: 18 }}>Club and parents</h2>
        <p style={{ margin: 0 }}><Link href="/community/notifications" style={{ color: '#C6FF1A', fontWeight: 700 }}>Open your inbox</Link> for replies from the club and other parents.</p>
      </div>
    </div>
  );
}
