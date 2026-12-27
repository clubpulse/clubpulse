import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/auth/server';
import { getIq } from '@/lib/academy/iq-service';
import { IqHub } from '@/components/academy/iq/IqHub';

export const metadata: Metadata = { title: 'Cricket IQ | Academy' };
export const dynamic = 'force-dynamic';

export default async function CricketIqPage() {
  const user = await requireUser();
  const iq = await getIq(user.id);
  return (
    <div data-academy-screen="iq" style={{ maxWidth: 680, margin: '0 auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Inside the phone app the Academy hub above already has the tab and its segments */}
      <Link href="/academy" className="app-arrow-link app-hide-in-app" style={{ margin: 0, color: '#fff' }}>← Academy</Link>
      <header style={{ display: 'grid', gap: 6 }}>
        <h1 style={{ margin: 0, fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 28, letterSpacing: '-0.02em' }}>Cricket IQ</h1>
        <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5, color: 'rgba(255,255,255,0.78)' }}>Short reads on how the game works. One rule, one drill, one quick check.</p>
      </header>
      <IqHub completed={iq.completed} assignments={iq.assignments} />
    </div>
  );
}
