import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/auth/server';
import { listParentFixtures } from '@/lib/parent/fixtures';
import { ParentFixtureCard } from '@/components/parent/ParentFixtureCard';
import { cardStyle } from '@/components/community/ui';

export const metadata: Metadata = { title: 'Calendar' };

const wrap = { maxWidth: 680, margin: '0 auto', padding: 16, fontFamily: "'Inter', sans-serif" } as const;

// Parent calendar: upcoming fixtures at the clubs of verified juniors, with check-in and matchday support.
export default async function ParentCalendar() {
  const user = await requireUser();
  const rows = await listParentFixtures(user.id);
  return (
    <div style={wrap}>
      <h1 style={{ fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, fontSize: 32, letterSpacing: '-0.03em', margin: '8px 0' }}>Calendar</h1>
      <p style={{ marginTop: 0, opacity: 0.75 }}>Upcoming games and sessions at your club. Check in when you arrive, and confirm matchday support if you are helping with transport.</p>
      {rows.length === 0 ? (
        <div style={cardStyle}><p style={{ margin: 0 }}>Nothing is listed yet. Dates appear here when your club adds them.</p></div>
      ) : rows.map((f) => (
        <ParentFixtureCard key={f.id} fixture={f} />
      ))}
      <p><Link href="/small-group" style={{ color: '#C6FF1A', fontWeight: 700 }}>Small-group sessions you can book</Link></p>
    </div>
  );
}
